import { prisma } from '../config/database';
import { cacheService } from '../config/redis';
import { logger } from '../utils/logger';
import { NotFoundError, ForbiddenError, ValidationError } from '../utils/errors';
import { SearchService } from './search.service';
import { AnalyticsService } from './analytics.service';

interface CreateServiceData {
  title: string;
  description: string;
  categoryId: string;
  subcategoryId?: string;
  pricing: any;
  duration?: any;
  location: any;
  tags?: string[];
  requirements?: string[];
  deliverables?: string[];
  faqs?: any[];
  customFields?: Record<string, any>;
}

interface UpdateServiceData extends Partial<CreateServiceData> {}

interface SearchFilters {
  q?: string;
  categoryId?: string;
  subcategoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  locationType?: string;
  city?: string;
  state?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  radius?: number;
  tags?: string[];
  sortBy?: string;
  page?: number;
  limit?: number;
}

export class ServiceService {
  private searchService: SearchService;
  private analyticsService: AnalyticsService;
  private readonly CACHE_TTL = 300; // 5 minutes

  constructor() {
    this.searchService = new SearchService();
    this.analyticsService = new AnalyticsService();
  }

  async createService(userId: string, data: CreateServiceData): Promise<any> {
    // Verify user is a provider
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { providerProfile: true },
    });

    if (!user?.providerProfile) {
      throw new ForbiddenError('Only providers can create services');
    }

    // Validate category exists
    const category = await prisma.category.findUnique({
      where: { id: data.categoryId },
    });

    if (!category) {
      throw new NotFoundError('Category not found');
    }

    // Create service
    const service = await prisma.service.create({
      data: {
        ...data,
        providerId: userId,
        status: 'draft',
        tags: data.tags || [],
        requirements: data.requirements || [],
        deliverables: data.deliverables || [],
        faqs: data.faqs || [],
      },
      include: {
        category: true,
        subcategory: true,
        provider: {
          include: {
            providerProfile: true,
          },
        },
      },
    });

    // Index in search engine
    await this.searchService.indexService(service);

    logger.info(`Service created: ${service.id} by user ${userId}`);

    return service;
  }

  async updateService(
    serviceId: string,
    userId: string,
    data: UpdateServiceData
  ): Promise<any> {
    const service = await this.getServiceById(serviceId);

    if (service.providerId !== userId) {
      throw new ForbiddenError('You can only update your own services');
    }

    const updatedService = await prisma.service.update({
      where: { id: serviceId },
      data: {
        ...data,
        updatedAt: new Date(),
      },
      include: {
        category: true,
        subcategory: true,
        provider: {
          include: {
            providerProfile: true,
          },
        },
      },
    });

    // Update search index
    await this.searchService.indexService(updatedService);

    // Invalidate cache
    await this.invalidateServiceCache(serviceId);

    logger.info(`Service updated: ${serviceId}`);

    return updatedService;
  }

  async deleteService(serviceId: string, userId: string): Promise<void> {
    const service = await this.getServiceById(serviceId);

    if (service.providerId !== userId) {
      throw new ForbiddenError('You can only delete your own services');
    }

    // Check for active bookings
    const activeBookings = await prisma.booking.count({
      where: {
        serviceId,
        status: {
          in: ['pending', 'confirmed', 'in_progress'],
        },
      },
    });

    if (activeBookings > 0) {
      throw new ValidationError(
        'Cannot delete service with active bookings'
      );
    }

    await prisma.service.update({
      where: { id: serviceId },
      data: {
        status: 'deleted',
        deletedAt: new Date(),
      },
    });

    // Remove from search index
    await this.searchService.removeService(serviceId);

    // Invalidate cache
    await this.invalidateServiceCache(serviceId);

    logger.info(`Service deleted: ${serviceId}`);
  }

  async getServiceById(serviceId: string): Promise<any> {
    const cacheKey = `service:${serviceId}`;
    
    const cached = await cacheService.get(cacheKey);
    if (cached) {
      return cached;
    }

    const service = await prisma.service.findUnique({
      where: { id: serviceId },
      include: {
        category: true,
        subcategory: true,
        provider: {
          include: {
            providerProfile: true,
          },
        },
        images: {
          orderBy: { order: 'asc' },
        },
        reviews: {
          take: 5,
          orderBy: { createdAt: 'desc' },
          include: {
            customer: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                avatar: true,
              },
            },
          },
        },
        _count: {
          select: {
            reviews: true,
            bookings: true,
          },
        },
      },
    });

    if (!service || service.status === 'deleted') {
      throw new NotFoundError('Service not found');
    }

    // Calculate average rating
    const avgRating = await prisma.review.aggregate({
      where: { serviceId },
      _avg: { rating: true },
    });

    const enrichedService = {
      ...service,
      averageRating: avgRating._avg.rating || 0,
    };

    await cacheService.set(cacheKey, enrichedService, this.CACHE_TTL);

    // Track view
    await this.analyticsService.trackServiceView(serviceId);

    return enrichedService;
  }

  async searchServices(filters: SearchFilters): Promise<any> {
    const {
      q,
      categoryId,
      subcategoryId,
      minPrice,
      maxPrice,
      locationType,
      city,
      state,
      country,
      latitude,
      longitude,
      radius,
      tags,
      sortBy = 'relevance',
      page = 1,
      limit = 20,
    } = filters;

    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {
      status: 'published',
      deletedAt: null,
    };

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (subcategoryId) {
      where.subcategoryId = subcategoryId;
    }

    if (minPrice || maxPrice) {
      where.pricing = {
        path: ['amount'],
        ...(minPrice && { gte: minPrice }),
        ...(maxPrice && { lte: maxPrice }),
      };
    }

    if (locationType) {
      where.location = {
        path: ['type'],
        equals: locationType,
      };
    }

    if (city) {
      where.location = {
        ...where.location,
        path: ['city'],
        equals: city,
      };
    }

    if (state) {
      where.location = {
        ...where.location,
        path: ['state'],
        equals: state,
      };
    }

    if (country) {
      where.location = {
        ...where.location,
        path: ['country'],
        equals: country,
      };
    }

    if (tags && tags.length > 0) {
      where.tags = {
        hasSome: tags,
      };
    }

    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { tags: { hasSome: [q] } },
      ];
    }

    // Build order by clause
    let orderBy: any = {};
    switch (sortBy) {
      case 'price_asc':
        orderBy = { 'pricing.amount': 'asc' };
        break;
      case 'price_desc':
        orderBy = { 'pricing.amount': 'desc' };
        break;
      case 'rating':
        orderBy = { averageRating: 'desc' };
        break;
      case 'popular':
        orderBy = { bookingsCount: 'desc' };
        break;
      case 'newest':
        orderBy = { createdAt: 'desc' };
        break;
      default:
        orderBy = { relevanceScore: 'desc' };
    }

    // Execute query
    const [services, total] = await Promise.all([
      prisma.service.findMany({
        where,
        include: {
          category: true,
          subcategory: true,
          provider: {
            include: {
              providerProfile: true,
            },
          },
          images: {
            where: { isPrimary: true },
            take: 1,
          },
          _count: {
            select: {
              reviews: true,
              bookings: true,
            },
          },
        },
        orderBy,
        skip,
        take: limit,
      }),
      prisma.service.count({ where }),
    ]);

    // Calculate average ratings
    const enrichedServices = await Promise.all(
      services.map(async (service) => {
        const avgRating = await prisma.review.aggregate({
          where: { serviceId: service.id },
          _avg: { rating: true },
        });

        return {
          ...service,
          averageRating: avgRating._avg.rating || 0,
        };
      })
    );

    return {
      services: enrichedServices,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async publishService(serviceId: string, userId: string): Promise<any> {
    const service = await this.getServiceById(serviceId);

    if (service.providerId !== userId) {
      throw new ForbiddenError('You can only publish your own services');
    }

    if (service.status === 'published') {
      throw new ValidationError('Service is already published');
    }

    // Validate service has required data
    if (!service.images || service.images.length === 0) {
      throw new ValidationError('Service must have at least one image');
    }

    const updatedService = await prisma.service.update({
      where: { id: serviceId },
      data: {
        status: 'published',
        publishedAt: new Date(),
      },
    });

    await this.searchService.indexService(updatedService);
    await this.invalidateServiceCache(serviceId);

    logger.info(`Service published: ${serviceId}`);

    return updatedService;
  }

  async unpublishService(serviceId: string, userId: string): Promise<any> {
    const service = await this.getServiceById(serviceId);

    if (service.providerId !== userId) {
      throw new ForbiddenError('You can only unpublish your own services');
    }

    const updatedService = await prisma.service.update({
      where: { id: serviceId },
      data: {
        status: 'draft',
      },
    });

    await this.searchService.removeService(serviceId);
    await this.invalidateServiceCache(serviceId);

    logger.info(`Service unpublished: ${serviceId}`);

    return updatedService;
  }

  async getFeaturedServices(limit: number = 10): Promise<any[]> {
    const cacheKey = `services:featured:${limit}`;
    
    const cached = await cacheService.get(cacheKey);
    if (cached) {
      return cached;
    }

    const services = await prisma.service.findMany({
      where: {
        status: 'published',
        isFeatured: true,
        deletedAt: null,
      },
      include: {
        category: true,
        provider: {
          include: {
            providerProfile: true,
          },
        },
        images: {
          where: { isPrimary: true },
          take: 1,
        },
      },
      orderBy: { featuredAt: 'desc' },
      take: limit,
    });

    await cacheService.set(cacheKey, services, 600); // Cache for 10 minutes

    return services;
  }

  async getPopularServices(limit: number = 10): Promise<any[]> {
    const cacheKey = `services:popular:${limit}`;
    
    const cached = await cacheService.get(cacheKey);
    if (cached) {
      return cached;
    }

    const services = await prisma.service.findMany({
      where: {
        status: 'published',
        deletedAt: null,
      },
      include: {
        category: true,
        provider: {
          include: {
            providerProfile: true,
          },
        },
        images: {
          where: { isPrimary: true },
          take: 1,
        },
        _count: {
          select: {
            bookings: true,
            reviews: true,
          },
        },
      },
      orderBy: [
        { bookingsCount: 'desc' },
        { averageRating: 'desc' },
      ],
      take: limit,
    });

    await cacheService.set(cacheKey, services, 600);

    return services;
  }

  private async invalidateServiceCache(serviceId: string): Promise<void> {
    await cacheService.del(`service:${serviceId}`);
    await cacheService.delPattern('services:*');
  }
}
