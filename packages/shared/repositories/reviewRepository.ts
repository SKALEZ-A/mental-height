import { PrismaClient } from '@prisma/client';
import { BaseRepository } from './baseRepository';

export interface Review {
  id: string;
  bookingId: string;
  serviceId: string;
  customerId: string;
  providerId: string;
  rating: number;
  comment: string;
  createdAt: Date;
  updatedAt: Date;
}

export class ReviewRepository extends BaseRepository<Review> {
  constructor(prisma: PrismaClient) {
    super(prisma, 'review');
  }

  async findByService(serviceId: string, page: number = 1, pageSize: number = 10) {
    return this.paginate(page, pageSize, {
      where: { serviceId },
      orderBy: { createdAt: 'desc' },
      include: { customer: true }
    });
  }

  async findByProvider(providerId: string, page: number = 1, pageSize: number = 10) {
    return this.paginate(page, pageSize, {
      where: { providerId },
      orderBy: { createdAt: 'desc' },
      include: { customer: true, service: true }
    });
  }

  async findByCustomer(customerId: string, page: number = 1, pageSize: number = 10) {
    return this.paginate(page, pageSize, {
      where: { customerId },
      orderBy: { createdAt: 'desc' },
      include: { service: true, provider: true }
    });
  }

  async getAverageRating(serviceId: string): Promise<number> {
    const result = await this.getModel().aggregate({
      where: { serviceId },
      _avg: { rating: true }
    });
    return result._avg.rating || 0;
  }

  async getProviderAverageRating(providerId: string): Promise<number> {
    const result = await this.getModel().aggregate({
      where: { providerId },
      _avg: { rating: true }
    });
    return result._avg.rating || 0;
  }

  async getRatingDistribution(serviceId: string) {
    const reviews = await this.findMany({ where: { serviceId } });
    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    
    reviews.forEach(review => {
      distribution[review.rating as keyof typeof distribution]++;
    });

    return distribution;
  }

  async findTopRatedServices(limit: number = 10) {
    const services = await this.prisma.$queryRaw`
      SELECT service_id, AVG(rating) as avg_rating, COUNT(*) as review_count
      FROM reviews
      GROUP BY service_id
      HAVING COUNT(*) >= 5
      ORDER BY avg_rating DESC, review_count DESC
      LIMIT ${limit}
    `;
    return services;
  }

  async hasUserReviewed(customerId: string, serviceId: string): Promise<boolean> {
    return this.exists({ customerId, serviceId });
  }

  async getRecentReviews(limit: number = 10) {
    return this.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: { customer: true, service: true }
    });
  }
}
