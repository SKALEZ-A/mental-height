import { PrismaClient } from '@prisma/client';
import { ApiError } from '../utils/errors';
import logger from '../utils/logger';

const prisma = new PrismaClient();

export class PaymentService {
  async createPaymentIntent(data: {
    bookingId: string;
    paymentMethod: string;
    userId: string;
  }) {
    const booking = await prisma.booking.findUnique({
      where: { id: data.bookingId },
      include: {
        client: true,
        provider: true
      }
    });

    if (!booking) {
      throw new ApiError(404, 'Booking not found');
    }

    if (booking.clientId !== data.userId) {
      throw new ApiError(403, 'Unauthorized');
    }

    if (booking.paymentStatus === 'PAID') {
      throw new ApiError(400, 'Booking already paid');
    }

    const platformFee = booking.totalAmount * 0.05; // 5% platform fee
    const processingFee = booking.totalAmount * 0.029 + 0.30; // Stripe-like fees
    const netAmount = booking.totalAmount - platformFee - processingFee;

    const payment = await prisma.payment.create({
      data: {
        bookingId: booking.id,
        payerId: booking.clientId,
        payeeId: booking.providerId,
        amount: booking.totalAmount,
        currency: booking.currency,
        paymentMethodType: data.paymentMethod as any,
        status: 'pending',
        platformFee,
        processingFee,
        netAmount
      }
    });

    logger.info(`Payment intent created: ${payment.id}`);

    return {
      paymentId: payment.id,
      amount: payment.amount,
      currency: payment.currency,
      clientSecret: `pi_${payment.id}_secret_${Date.now()}`
    };
  }

  async confirmPayment(data: {
    paymentId: string;
    paymentMethodId: string;
    userId: string;
  }) {
    const payment = await prisma.payment.findUnique({
      where: { id: data.paymentId },
      include: { booking: true }
    });

    if (!payment) {
      throw new ApiError(404, 'Payment not found');
    }

    if (payment.payerId !== data.userId) {
      throw new ApiError(403, 'Unauthorized');
    }

    if (payment.status === 'completed') {
      throw new ApiError(400, 'Payment already completed');
    }

    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'completed',
        completedAt: new Date(),
        transactionId: `txn_${Date.now()}`
      }
    });

    await prisma.booking.update({
      where: { id: payment.bookingId },
      data: { paymentStatus: 'PAID' }
    });

    logger.info(`Payment confirmed: ${payment.id}`);

    return {
      paymentId: payment.id,
      status: 'completed',
      transactionId: `txn_${Date.now()}`
    };
  }

  async getPayment(paymentId: string, userId: string) {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        booking: true,
        payer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        payee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    if (!payment) {
      throw new ApiError(404, 'Payment not found');
    }

    if (payment.payerId !== userId && payment.payeeId !== userId) {
      throw new ApiError(403, 'Unauthorized');
    }

    return payment;
  }

  async getUserPayments(data: {
    userId: string;
    page: number;
    limit: number;
    type?: string;
  }) {
    const where: any = {
      OR: [
        { payerId: data.userId },
        { payeeId: data.userId }
      ]
    };

    if (data.type === 'sent') {
      where.OR = [{ payerId: data.userId }];
    } else if (data.type === 'received') {
      where.OR = [{ payeeId: data.userId }];
    }

    const [payments, total] = await Promise.all([
      prisma.payment.findMany({
        where,
        include: {
          booking: {
            select: {
              id: true,
              scheduledDate: true,
              service: {
                select: {
                  title: true
                }
              }
            }
          },
          payer: {
            select: {
              id: true,
              firstName: true,
              lastName: true
            }
          },
          payee: {
            select: {
              id: true,
              firstName: true,
              lastName: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip: (data.page - 1) * data.limit,
        take: data.limit
      }),
      prisma.payment.count({ where })
    ]);

    return {
      payments,
      pagination: {
        page: data.page,
        limit: data.limit,
        total,
        pages: Math.ceil(total / data.limit)
      }
    };
  }

  async getPaymentMethods(userId: string) {
    // This would typically fetch from Stripe or other payment provider
    return [];
  }

  async deletePaymentMethod(methodId: string, userId: string) {
    // Implementation for deleting payment method
    logger.info(`Payment method deleted: ${methodId} for user: ${userId}`);
  }

  async getTransactionHistory(data: {
    userId: string;
    startDate?: Date;
    endDate?: Date;
    page: number;
    limit: number;
  }) {
    const where: any = {
      OR: [
        { payerId: data.userId },
        { payeeId: data.userId }
      ]
    };

    if (data.startDate || data.endDate) {
      where.createdAt = {};
      if (data.startDate) where.createdAt.gte = data.startDate;
      if (data.endDate) where.createdAt.lte = data.endDate;
    }

    const [transactions, total] = await Promise.all([
      prisma.payment.findMany({
        where,
        include: {
          booking: {
            select: {
              id: true,
              scheduledDate: true
            }
          },
          payer: {
            select: {
              id: true,
              firstName: true,
              lastName: true
            }
          },
          payee: {
            select: {
              id: true,
              firstName: true,
              lastName: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip: (data.page - 1) * data.limit,
        take: data.limit
      }),
      prisma.payment.count({ where })
    ]);

    return {
      transactions,
      pagination: {
        page: data.page,
        limit: data.limit,
        total,
        pages: Math.ceil(total / data.limit)
      }
    };
  }

  async getPaymentAnalytics(data: {
    userId: string;
    period: string;
  }) {
    const days = data.period === '7d' ? 7 : data.period === '30d' ? 30 : 90;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const payments = await prisma.payment.findMany({
      where: {
        OR: [
          { payerId: data.userId },
          { payeeId: data.userId }
        ],
        createdAt: { gte: startDate },
        status: 'completed'
      }
    });

    const sent = payments.filter(p => p.payerId === data.userId);
    const received = payments.filter(p => p.payeeId === data.userId);

    const totalSent = sent.reduce((sum, p) => sum + Number(p.amount), 0);
    const totalReceived = received.reduce((sum, p) => sum + Number(p.amount), 0);
    const totalFees = payments.reduce((sum, p) => sum + Number(p.platformFee || 0) + Number(p.processingFee || 0), 0);

    return {
      period: data.period,
      totalSent,
      totalReceived,
      totalFees,
      transactionCount: payments.length,
      sentCount: sent.length,
      receivedCount: received.length,
      averageTransaction: payments.length > 0 ? (totalSent + totalReceived) / payments.length : 0
    };
  }
}
