import { PrismaClient } from '@prisma/client';
import { BaseRepository } from './baseRepository';

export interface Service {
  id: string;
  title: string;
  description: string;
  providerId: string;
  category: string;
  price: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class ServiceRepository extends BaseRepository<Service> {
  constructor(prisma: PrismaClient) {
    super(prisma, 'service');
  }

  async findByProvider(providerId: string, page: number = 1, pageSize: number = 10) {
    return this.paginate(page, pageSize, {
      where: { providerId },
      orderBy: { createdAt: 'desc' }
    });
  }

  async findByCategory(category: string, page: number = 1, pageSize: number = 10) {
    return this.paginate(page, pageSize, {
      where: { category, isActive: true },
      orderBy: { createdAt: 'desc' }
    });
  }

  async findActiveServices(page: number = 1, pageSize: number = 10) {
    return this.paginate(page, pageSize, {
      where: { isActive: true },
      orderBy: { createdAt: 'desc' }
    });
  }

  async searchServices(query: string, filters: any = {}, page: number = 1, pageSize: number = 10) {
    const where: any = {
      isActive: true,
      OR: [
        { title: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } }
      ]
    };

    if (filters.category) {
      where.category = filters.category;
    }

    if (filters.minPrice !== undefined) {
      where.price = { ...where.price, gte: filters.minPrice };
    }

    if (filters.maxPrice !== undefined) {
      where.price = { ...where.price, lte: filters.maxPrice };
    }

    return this.paginate(page, pageSize, { where, orderBy: { createdAt: 'desc' } });
  }

  async findNearby(latitude: number, longitude: number, radiusKm: number, page: number = 1, pageSize: number = 10) {
    // This would require PostGIS or similar for actual geo queries
    // Simplified version here
    return this.paginate(page, pageSize, {
      where: { isActive: true },
      orderBy: { createdAt: 'desc' }
    });
  }

  async getTopRatedServices(limit: number = 10) {
    return this.findMany({
      where: { isActive: true },
      orderBy: { averageRating: 'desc' },
      take: limit
    });
  }

  async getServiceStats(serviceId: string) {
    const service = await this.findById(serviceId, {
      _count: {
        select: {
          bookings: true,
          reviews: true
        }
      }
    });
    return service;
  }
}
