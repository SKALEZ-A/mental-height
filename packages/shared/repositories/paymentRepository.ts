import { PrismaClient } from '@prisma/client';
import { BaseRepository } from './baseRepository';

export interface Payment {
  id: string;
  bookingId: string;
  amount: number;
  currency: string;
  status: string;
  paymentMethod: string;
  transactionId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export class PaymentRepository extends BaseRepository<Payment> {
  constructor(prisma: PrismaClient) {
    super(prisma, 'payment');
  }

  async findByBooking(bookingId: string) {
    return this.findMany({
      where: { bookingId },
      orderBy: { createdAt: 'desc' }
    });
  }

  async findByUser(userId: string, page: number = 1, pageSize: number = 10) {
    return this.paginate(page, pageSize, {
      where: {
        booking: {
          OR: [
            { customerId: userId },
            { providerId: userId }
          ]
        }
      },
      orderBy: { createdAt: 'desc' },
      include: { booking: true }
    });
  }

  async findByStatus(status: string, page: number = 1, pageSize: number = 10) {
    return this.paginate(page, pageSize, {
      where: { status },
      orderBy: { createdAt: 'desc' }
    });
  }

  async findByTransactionId(transactionId: string): Promise<Payment | null> {
    return this.findOne({ transactionId });
  }

  async getTotalRevenue(providerId: string, startDate?: Date, endDate?: Date): Promise<number> {
    const where: any = {
      booking: { providerId },
      status: 'completed'
    };

    if (startDate) {
      where.createdAt = { ...where.createdAt, gte: startDate };
    }

    if (endDate) {
      where.createdAt = { ...where.createdAt, lte: endDate };
    }

    const result = await this.getModel().aggregate({
      where,
      _sum: { amount: true }
    });

    return result._sum.amount || 0;
  }

  async getPaymentStats(userId: string, userType: 'customer' | 'provider') {
    const where: any = {
      booking: userType === 'customer' ? { customerId: userId } : { providerId: userId }
    };

    const [total, completed, pending, failed] = await Promise.all([
      this.count(where),
      this.count({ ...where, status: 'completed' }),
      this.count({ ...where, status: 'pending' }),
      this.count({ ...where, status: 'failed' })
    ]);

    const totalAmount = await this.getModel().aggregate({
      where: { ...where, status: 'completed' },
      _sum: { amount: true }
    });

    return {
      total,
      completed,
      pending,
      failed,
      totalAmount: totalAmount._sum.amount || 0
    };
  }

  async getRecentPayments(limit: number = 10) {
    return this.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: { booking: { include: { service: true, customer: true } } }
    });
  }
}
