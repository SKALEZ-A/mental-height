import { PrismaClient } from '@prisma/client';
import { BaseRepository } from './baseRepository';

export interface Booking {
  id: string;
  serviceId: string;
  customerId: string;
  providerId: string;
  status: string;
  startDate: Date;
  endDate: Date;
  totalAmount: number;
  createdAt: Date;
  updatedAt: Date;
}

export class BookingRepository extends BaseRepository<Booking> {
  constructor(prisma: PrismaClient) {
    super(prisma, 'booking');
  }

  async findByCustomer(customerId: string, page: number = 1, pageSize: number = 10) {
    return this.paginate(page, pageSize, {
      where: { customerId },
      orderBy: { createdAt: 'desc' },
      include: { service: true, provider: true }
    });
  }

  async findByProvider(providerId: string, page: number = 1, pageSize: number = 10) {
    return this.paginate(page, pageSize, {
      where: { providerId },
      orderBy: { createdAt: 'desc' },
      include: { service: true, customer: true }
    });
  }

  async findByService(serviceId: string, page: number = 1, pageSize: number = 10) {
    return this.paginate(page, pageSize, {
      where: { serviceId },
      orderBy: { createdAt: 'desc' }
    });
  }

  async findByStatus(status: string, page: number = 1, pageSize: number = 10) {
    return this.paginate(page, pageSize, {
      where: { status },
      orderBy: { createdAt: 'desc' }
    });
  }

  async findUpcoming(userId: string, userType: 'customer' | 'provider') {
    const where: any = {
      startDate: { gte: new Date() },
      status: { in: ['confirmed', 'pending'] }
    };

    if (userType === 'customer') {
      where.customerId = userId;
    } else {
      where.providerId = userId;
    }

    return this.findMany({
      where,
      orderBy: { startDate: 'asc' }
    });
  }

  async findPast(userId: string, userType: 'customer' | 'provider', page: number = 1, pageSize: number = 10) {
    const where: any = {
      endDate: { lt: new Date() },
      status: 'completed'
    };

    if (userType === 'customer') {
      where.customerId = userId;
    } else {
      where.providerId = userId;
    }

    return this.paginate(page, pageSize, {
      where,
      orderBy: { endDate: 'desc' }
    });
  }

  async checkAvailability(serviceId: string, startDate: Date, endDate: Date): Promise<boolean> {
    const conflicting = await this.count({
      serviceId,
      status: { in: ['confirmed', 'pending'] },
      OR: [
        {
          AND: [
            { startDate: { lte: startDate } },
            { endDate: { gte: startDate } }
          ]
        },
        {
          AND: [
            { startDate: { lte: endDate } },
            { endDate: { gte: endDate } }
          ]
        },
        {
          AND: [
            { startDate: { gte: startDate } },
            { endDate: { lte: endDate } }
          ]
        }
      ]
    });

    return conflicting === 0;
  }

  async getBookingStats(userId: string, userType: 'customer' | 'provider') {
    const where: any = userType === 'customer' ? { customerId: userId } : { providerId: userId };

    const [total, completed, cancelled, pending] = await Promise.all([
      this.count(where),
      this.count({ ...where, status: 'completed' }),
      this.count({ ...where, status: 'cancelled' }),
      this.count({ ...where, status: 'pending' })
    ]);

    return { total, completed, cancelled, pending };
  }
}
