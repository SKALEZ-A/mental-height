import { prisma } from '../config/database';
import { cacheService } from '../config/redis';
import { logger } from '../utils/logger';
import { NotFoundError, ForbiddenError, ValidationError, ConflictError } from '../utils/errors';

interface CreateReviewData {
  rating: number;
  title: string;
  comment: string;
  pros?: string[];
  cons?: string[];
  images?: string[];
}

interface UpdateReviewData {
  rating?: number;
  title?: string;
  comment?: string;
  pros?: string[];
  cons?: string[];
  images?: string[];
}

interface ReviewFilters {
  page: number;
  limit: number;
  sortBy?: string;
  rating?: number;
}

export class ReviewService {
  private readonly CACHE_TTL = 300; // 5 minutes

  async createReview(
    userId: string,
    bookingId: string,
    data: CreateReviewData
  ): Promise<any> {
    // Verify booking exists and belongs to user
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        service: true,
      },
    });

    if (!booking) {
      throw new NotFoundError('Booking not found');
    }

    if (booking.customerId !== userId) {
      throw new ForbiddenError('You can only review your own bookings');
    }

    if (booking.status !== 'completed') {
      throw new ValidationError('You can only review completed bookings');
    }

    // Check if review already exists
    const existingReview = await prisma.review.findFirst({
      where: {
        bookingId,
        customerId: userId,
      },
    });

    if (existingReview) {
      throw new ConflictError('You have already reviewed this booking');
    }

    // Create review
    const review = await prisma.review.create({
      data: {
        ...data,
        bookingId,
        customerId: userId,
        serviceId: booking.serviceId,
        providerId: booking.providerId,
      },
      include: {
        customer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
        service: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    // Update service average rating
    await this.updateServiceRating(booking.serviceId);

    // Update provider average rating
    await this.updateProviderRating(booking.providerId);

    // Invalidate caches
    await this.invalidateReviewCaches(booking.serviceId, booking.providerId);

    logger.info(`Review created: ${review.id} for booking ${bookingId}`);

    return review;
  }

  async updateReview(
    reviewId: string,
    userId: string,
    data: UpdateReviewData
  ): Promise<any> {
    const review = await prisma.review.findUnique({
      where: { id: reviewId },
    });

    if (!review) {
      throw new NotFoundError('Review not found');
    }

    if (review.customerId !== userId) {
      throw new ForbiddenError('You can only update your own reviews');
    }

    // Check if review is within edit window (e.g., 7 days)
    const daysSinceCreation = Math.floor(
      (Date.now() - review.createdAt.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (daysSinceCreation > 7) {
      throw new ValidationError('Reviews can only be edited within 7 days of creation');
    }

    const updatedReview = await prisma.review.update({
      where: { id: reviewId },
      data: {
        ...data,
        updatedAt: new Date(),
      },
      include: {
        customer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
        service: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    // Update ratings if rating changed
    if (data.rating && data.rating !== review.rating) {
      await this.updateServiceRating(review.serviceId);
      await this.updateProviderRating(review.providerId);
    }

    await this.invalidateReviewCaches(review.serviceId, review.providerId);

    logger.info(`Review updated: ${reviewId}`);

    return updatedReview;
  }

  async deleteReview(reviewId: string, userId: string): Promise<void> {
    const review = await prisma.review.findUnique({
      where: { id: reviewId },
    });

    if (!review) {
      throw new NotFoundError('Review not found');
    }

    if (review.customerId !== userId) {
      throw new ForbiddenError('You can only delete your own reviews');
    }

    await prisma.review.delete({
      where: { id: reviewId },
    });

    // Update ratings
    await this.updateServiceRating(review.serviceId);
    await this.updateProviderRating(review.providerId);

    await this.invalidateReviewCaches(review.serviceId, review.providerId);

    logger.info(`Review deleted: ${reviewId}`);
  }

  async getReviewById(reviewId: string): Promise<any> {
    const review = await prisma.review.findUnique({
      where: { id: reviewId },
      include: {
        customer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
        service: {
          select: {
            id: true,
            title: true,
          },
        },
        provider: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        _count: {
          select: {
            helpfulMarks: true,
          },
        },
      },
    });

    if (!review) {
      throw new NotFoundError('Review not found');
    }

    return review;
  }

  async getServiceReviews(
    serviceId: string,
    filters: ReviewFilters
  ): Promise<any> {
    const { page, limit, sortBy = 'recent', rating } = filters;
    const skip = (page - 1) * limit;

    const where: any = {
      serviceId,
      deletedAt: null,
    };

    if (rating) {
      where.rating = rating;
    }

    let orderBy: any = {};
    switch (sortBy) {
      case 'recent':
        orderBy = { createdAt: 'desc' };
        break;
      case 'oldest':
        orderBy = { createdAt: 'asc' };
        break;
      case 'highest':
        orderBy = { rating: 'desc' };
        break;
      case 'lowest':
        orderBy = { rating: 'asc' };
        break;
      case 'helpful':
        orderBy = { helpfulCount: 'desc' };
        break;
      default:
        orderBy = { createdAt: 'desc' };
    }

    const [reviews, total, stats] = await Promise.all([
      prisma.review.findMany({
        where,
        include: {
          customer: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              avatar: true,
            },
          },
          _count: {
            select: {
              helpfulMarks: true,
            },
          },
        },
        orderBy,
        skip,
        take: limit,
      }),
      prisma.review.count({ where }),
      this.getReviewStats(serviceId),
    ]);

    return {
      reviews,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      stats,
    };
  }

  async getProviderReviews(
    providerId: string,
    filters: ReviewFilters
  ): Promise<any> {
    const { page, limit, sortBy = 'recent' } = filters;
    const skip = (page - 1) * limit;

    const where: any = {
      providerId,
      deletedAt: null,
    };

    let orderBy: any = {};
    switch (sortBy) {
      case 'recent':
        orderBy = { createdAt: 'desc' };
        break;
      case 'highest':
        orderBy = { rating: 'desc' };
        break;
      case 'lowest':
        orderBy = { rating: 'asc' };
        break;
      default:
        orderBy = { createdAt: 'desc' };
    }

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        include: {
          customer: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              avatar: true,
            },
          },
          service: {
            select: {
              id: true,
              title: true,
            },
          },
          _count: {
            select: {
              helpfulMarks: true,
            },
          },
        },
        orderBy,
        skip,
        take: limit,
      }),
      prisma.review.count({ where }),
    ]);

    // Calculate provider stats
    const avgRating = await prisma.review.aggregate({
      where: { providerId },
      _avg: { rating: true },
      _count: { rating: true },
    });

    return {
      reviews,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      stats: {
        averageRating: avgRating._avg.rating || 0,
        totalReviews: avgRating._count.rating,
      },
    };
  }

  async getUserReviews(
    userId: string,
    filters: { page: number; limit: number }
  ): Promise<any> {
    const { page, limit } = filters;
    const skip = (page - 1) * limit;

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where: {
          customerId: userId,
          deletedAt: null,
        },
        include: {
          service: {
            select: {
              id: true,
              title: true,
            },
          },
          provider: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.review.count({
        where: {
          customerId: userId,
          deletedAt: null,
        },
      }),
    ]);

    return {
      reviews,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async addReviewResponse(
    reviewId: string,
    userId: string,
    response: string
  ): Promise<any> {
    const review = await prisma.review.findUnique({
      where: { id: reviewId },
    });

    if (!review) {
      throw new NotFoundError('Review not found');
    }

    if (review.providerId !== userId) {
      throw new ForbiddenError('Only the service provider can respond to reviews');
    }

    if (review.providerResponse) {
      throw new ConflictError('You have already responded to this review');
    }

    const updatedReview = await prisma.review.update({
      where: { id: reviewId },
      data: {
        providerResponse: response,
        providerResponseAt: new Date(),
      },
      include: {
        customer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
        service: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    await this.invalidateReviewCaches(review.serviceId, review.providerId);

    logger.info(`Provider response added to review: ${reviewId}`);

    return updatedReview;
  }

  async markReviewHelpful(reviewId: string, userId: string): Promise<void> {
    const review = await prisma.review.findUnique({
      where: { id: reviewId },
    });

    if (!review) {
      throw new NotFoundError('Review not found');
    }

    // Check if already marked
    const existing = await prisma.reviewHelpfulMark.findUnique({
      where: {
        reviewId_userId: {
          reviewId,
          userId,
        },
      },
    });

    if (existing) {
      throw new ConflictError('You have already marked this review as helpful');
    }

    await prisma.reviewHelpfulMark.create({
      data: {
        reviewId,
        userId,
      },
    });

    // Update helpful count
    await prisma.review.update({
      where: { id: reviewId },
      data: {
        helpfulCount: {
          increment: 1,
        },
      },
    });

    await this.invalidateReviewCaches(review.serviceId, review.providerId);
  }

  async unmarkReviewHelpful(reviewId: string, userId: string): Promise<void> {
    const review = await prisma.review.findUnique({
      where: { id: reviewId },
    });

    if (!review) {
      throw new NotFoundError('Review not found');
    }

    await prisma.reviewHelpfulMark.delete({
      where: {
        reviewId_userId: {
          reviewId,
          userId,
        },
      },
    });

    // Update helpful count
    await prisma.review.update({
      where: { id: reviewId },
      data: {
        helpfulCount: {
          decrement: 1,
        },
      },
    });

    await this.invalidateReviewCaches(review.serviceId, review.providerId);
  }

  async reportReview(
    reviewId: string,
    userId: string,
    reason: string,
    details?: string
  ): Promise<void> {
    const review = await prisma.review.findUnique({
      where: { id: reviewId },
    });

    if (!review) {
      throw new NotFoundError('Review not found');
    }

    await prisma.reviewReport.create({
      data: {
        reviewId,
        reporterId: userId,
        reason,
        details,
      },
    });

    logger.info(`Review reported: ${reviewId} by user ${userId}`);
  }

  async getReviewStats(serviceId: string): Promise<any> {
    const cacheKey = `review:stats:${serviceId}`;
    
    const cached = await cacheService.get(cacheKey);
    if (cached) {
      return cached;
    }

    const [avgRating, ratingDistribution] = await Promise.all([
      prisma.review.aggregate({
        where: { serviceId },
        _avg: { rating: true },
        _count: { rating: true },
      }),
      prisma.review.groupBy({
        by: ['rating'],
        where: { serviceId },
        _count: { rating: true },
      }),
    ]);

    const distribution: Record<number, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };

    ratingDistribution.forEach((item) => {
      distribution[item.rating] = item._count.rating;
    });

    const stats = {
      averageRating: avgRating._avg.rating || 0,
      totalReviews: avgRating._count.rating,
      distribution,
    };

    await cacheService.set(cacheKey, stats, this.CACHE_TTL);

    return stats;
  }

  private async updateServiceRating(serviceId: string): Promise<void> {
    const avgRating = await prisma.review.aggregate({
      where: { serviceId },
      _avg: { rating: true },
      _count: { rating: true },
    });

    await prisma.service.update({
      where: { id: serviceId },
      data: {
        averageRating: avgRating._avg.rating || 0,
        reviewCount: avgRating._count.rating,
      },
    });
  }

  private async updateProviderRating(providerId: string): Promise<void> {
    const avgRating = await prisma.review.aggregate({
      where: { providerId },
      _avg: { rating: true },
      _count: { rating: true },
    });

    await prisma.providerProfile.update({
      where: { userId: providerId },
      data: {
        averageRating: avgRating._avg.rating || 0,
        reviewCount: avgRating._count.rating,
      },
    });
  }

  private async invalidateReviewCaches(serviceId: string, providerId: string): Promise<void> {
    await Promise.all([
      cacheService.del(`review:stats:${serviceId}`),
      cacheService.del(`service:${serviceId}`),
      cacheService.delPattern(`services:*`),
    ]);
  }
}
