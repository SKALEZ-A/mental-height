import { prisma } from '../config/database';
import { redis } from '../config/redis';
import { logger } from '../utils/logger';

interface ServiceAnalytics {
  views: number;
  uniqueViews: number;
  bookings: number;
  completedBookings: number;
  cancelledBookings: number;
  revenue: number;
  averageRating: number;
  reviewCount: number;
  conversionRate: number;
  popularTimes: Record<string, number>;
  topLocations: Array<{ location: string; count: number }>;
}

interface PerformanceMetrics {
  responseTime: number;
  acceptanceRate: number;
  completionRate: number;
  cancellationRate: number;
  averageBookingValue: number;
  repeatCustomerRate: number;
}

export class AnalyticsService {
  async trackServiceView(serviceId: string, userId?: string): Promise<void> {
    try {
      const today = new Date().toISOString().split('T')[0];
      const viewKey = `analytics:views:${serviceId}:${today}`;
      const uniqueViewKey = `analytics:unique_views:${serviceId}:${today}`;

      await redis.incr(viewKey);
      await redis.expire(viewKey, 86400 * 30); // Keep for 30 days

      if (userId) {
        const userViewKey = `${uniqueViewKey}:${userId}`;
        const exists = await redis.exists(userViewKey);
        
        if (!exists) {
          await redis.incr(uniqueViewKey);
          await redis.setex(userViewKey, 86400 * 30, '1');
        }
      }

      // Store in database for long-term analytics
      await prisma.serviceView.create({
        data: {
          serviceId,
          userId,
          viewedAt: new Date(),
        },
      });
    } catch (error) {
      logger.error('Failed to track service view:', error);
    }
  }

  async getServiceAnalytics(
    serviceId: string,
    startDate: Date,
    endDate: Date
  ): Promise<ServiceAnalytics> {
    try {
      const [
        views,
        uniqueViews,
        bookings,
        completedBookings,
        cancelledBookings,
        revenue,
        ratings,
        popularTimes,
        topLocations,
      ] = await Promise.all([
        this.getViewCount(serviceId, startDate, endDate),
        this.getUniqueViewCount(serviceId, startDate, endDate),
        this.getBookingCount(serviceId, startDate, endDate),
        this.getCompletedBookingCount(serviceId, startDate, endDate),
        this.getCancelledBookingCount(serviceId, startDate, endDate),
        this.getRevenue(serviceId, startDate, endDate),
        this.getRatings(serviceId),
        this.getPopularTimes(serviceId, startDate, endDate),
        this.getTopLocations(serviceId, startDate, endDate),
      ]);

      const conversionRate = views > 0 ? (bookings / views) * 100 : 0;

      return {
        views,
        uniqueViews,
        bookings,
        completedBookings,
        cancelledBookings,
        revenue,
        averageRating: ratings.average,
        reviewCount: ratings.count,
        conversionRate,
        popularTimes,
        topLocations,
      };
    } catch (error) {
      logger.error('Failed to get service analytics:', error);
      throw error;
    }
  }

  async getServicePerformance(
    serviceId: string,
    startDate: Date,
    endDate: Date
  ): Promise<PerformanceMetrics> {
    try {
      const [
        responseTime,
        acceptanceRate,
        completionRate,
        cancellationRate,
        averageBookingValue,
        repeatCustomerRate,
      ] = await Promise.all([
        this.getAverageResponseTime(serviceId, startDate, endDate),
        this.getAcceptanceRate(serviceId, startDate, endDate),
        this.getCompletionRate(serviceId, startDate, endDate),
        this.getCancellationRate(serviceId, startDate, endDate),
        this.getAverageBookingValue(serviceId, startDate, endDate),
        this.getRepeatCustomerRate(serviceId, startDate, endDate),
      ]);

      return {
        responseTime,
        acceptanceRate,
        completionRate,
        cancellationRate,
        averageBookingValue,
        repeatCustomerRate,
      };
    } catch (error) {
      logger.error('Failed to get service performance:', error);
      throw error;
    }
  }

  private async getViewCount(
    serviceId: string,
    startDate: Date,
    endDate: Date
  ): Promise<number> {
    const count = await prisma.serviceView.count({
      where: {
        serviceId,
        viewedAt: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    return count;
  }

  private async getUniqueViewCount(
    serviceId: string,
    startDate: Date,
    endDate: Date
  ): Promise<number> {
    const result = await prisma.serviceView.groupBy({
      by: ['userId'],
      where: {
        serviceId,
        viewedAt: {
          gte: startDate,
          lte: endDate,
        },
        userId: {
          not: null,
        },
      },
    });

    return result.length;
  }

  private async getBookingCount(
    serviceId: string,
    startDate: Date,
    endDate: Date
  ): Promise<number> {
    const count = await prisma.booking.count({
      where: {
        serviceId,
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    return count;
  }

  private async getCompletedBookingCount(
    serviceId: string,
    startDate: Date,
    endDate: Date
  ): Promise<number> {
    const count = await prisma.booking.count({
      where: {
        serviceId,
        status: 'completed',
        completedAt: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    return count;
  }

  private async getCancelledBookingCount(
    serviceId: string,
    startDate: Date,
    endDate: Date
  ): Promise<number> {
    const count = await prisma.booking.count({
      where: {
        serviceId,
        status: 'cancelled',
        cancelledAt: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    return count;
  }

  private async getRevenue(
    serviceId: string,
    startDate: Date,
    endDate: Date
  ): Promise<number> {
    const result = await prisma.payment.aggregate({
      where: {
        booking: {
          serviceId,
        },
        status: 'completed',
        completedAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      _sum: {
        amount: true,
      },
    });

    return result._sum.amount || 0;
  }

  private async getRatings(serviceId: string): Promise<{ average: number; count: number }> {
    const result = await prisma.review.aggregate({
      where: { serviceId },
      _avg: { rating: true },
      _count: { rating: true },
    });

    return {
      average: result._avg.rating || 0,
      count: result._count.rating,
    };
  }

  private async getPopularTimes(
    serviceId: string,
    startDate: Date,
    endDate: Date
  ): Promise<Record<string, number>> {
    const bookings = await prisma.booking.findMany({
      where: {
        serviceId,
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
        status: {
          in: ['confirmed', 'completed'],
        },
      },
      select: {
        startTime: true,
      },
    });

    const hourCounts: Record<string, number> = {};

    bookings.forEach((booking) => {
      const hour = booking.startTime.getHours();
      const key = `${hour}:00`;
      hourCounts[key] = (hourCounts[key] || 0) + 1;
    });

    return hourCounts;
  }

  private async getTopLocations(
    serviceId: string,
    startDate: Date,
    endDate: Date
  ): Promise<Array<{ location: string; count: number }>> {
    const bookings = await prisma.booking.groupBy({
      by: ['location'],
      where: {
        serviceId,
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      _count: {
        location: true,
      },
      orderBy: {
        _count: {
          location: 'desc',
        },
      },
      take: 10,
    });

    return bookings.map((booking) => ({
      location: JSON.stringify(booking.location),
      count: booking._count.location,
    }));
  }

  private async getAverageResponseTime(
    serviceId: string,
    startDate: Date,
    endDate: Date
  ): Promise<number> {
    const bookings = await prisma.booking.findMany({
      where: {
        serviceId,
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
        status: {
          in: ['confirmed', 'rejected'],
        },
        respondedAt: {
          not: null,
        },
      },
      select: {
        createdAt: true,
        respondedAt: true,
      },
    });

    if (bookings.length === 0) return 0;

    const totalResponseTime = bookings.reduce((sum, booking) => {
      const responseTime = booking.respondedAt!.getTime() - booking.createdAt.getTime();
      return sum + responseTime;
    }, 0);

    return totalResponseTime / bookings.length / 1000 / 60; // Convert to minutes
  }

  private async getAcceptanceRate(
    serviceId: string,
    startDate: Date,
    endDate: Date
  ): Promise<number> {
    const [total, accepted] = await Promise.all([
      prisma.booking.count({
        where: {
          serviceId,
          createdAt: {
            gte: startDate,
            lte: endDate,
          },
          status: {
            in: ['confirmed', 'rejected'],
          },
        },
      }),
      prisma.booking.count({
        where: {
          serviceId,
          createdAt: {
            gte: startDate,
            lte: endDate,
          },
          status: 'confirmed',
        },
      }),
    ]);

    return total > 0 ? (accepted / total) * 100 : 0;
  }

  private async getCompletionRate(
    serviceId: string,
    startDate: Date,
    endDate: Date
  ): Promise<number> {
    const [total, completed] = await Promise.all([
      prisma.booking.count({
        where: {
          serviceId,
          createdAt: {
            gte: startDate,
            lte: endDate,
          },
          status: {
            in: ['completed', 'cancelled'],
          },
        },
      }),
      prisma.booking.count({
        where: {
          serviceId,
          createdAt: {
            gte: startDate,
            lte: endDate,
          },
          status: 'completed',
        },
      }),
    ]);

    return total > 0 ? (completed / total) * 100 : 0;
  }

  private async getCancellationRate(
    serviceId: string,
    startDate: Date,
    endDate: Date
  ): Promise<number> {
    const [total, cancelled] = await Promise.all([
      prisma.booking.count({
        where: {
          serviceId,
          createdAt: {
            gte: startDate,
            lte: endDate,
          },
        },
      }),
      prisma.booking.count({
        where: {
          serviceId,
          createdAt: {
            gte: startDate,
            lte: endDate,
          },
          status: 'cancelled',
        },
      }),
    ]);

    return total > 0 ? (cancelled / total) * 100 : 0;
  }

  private async getAverageBookingValue(
    serviceId: string,
    startDate: Date,
    endDate: Date
  ): Promise<number> {
    const result = await prisma.payment.aggregate({
      where: {
        booking: {
          serviceId,
        },
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
        status: 'completed',
      },
      _avg: {
        amount: true,
      },
    });

    return result._avg.amount || 0;
  }

  private async getRepeatCustomerRate(
    serviceId: string,
    startDate: Date,
    endDate: Date
  ): Promise<number> {
    const customers = await prisma.booking.groupBy({
      by: ['customerId'],
      where: {
        serviceId,
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
        status: 'completed',
      },
      _count: {
        customerId: true,
      },
    });

    const repeatCustomers = customers.filter((c) => c._count.customerId > 1).length;
    const totalCustomers = customers.length;

    return totalCustomers > 0 ? (repeatCustomers / totalCustomers) * 100 : 0;
  }

  async trackServiceClick(serviceId: string, userId?: string): Promise<void> {
    try {
      await prisma.serviceClick.create({
        data: {
          serviceId,
          userId,
          clickedAt: new Date(),
        },
      });
    } catch (error) {
      logger.error('Failed to track service click:', error);
    }
  }

  async getProviderAnalytics(
    providerId: string,
    startDate: Date,
    endDate: Date
  ): Promise<any> {
    try {
      const services = await prisma.service.findMany({
        where: { providerId },
        select: { id: true },
      });

      const serviceIds = services.map((s) => s.id);

      const [
        totalViews,
        totalBookings,
        totalRevenue,
        averageRating,
        topServices,
      ] = await Promise.all([
        prisma.serviceView.count({
          where: {
            serviceId: { in: serviceIds },
            viewedAt: {
              gte: startDate,
              lte: endDate,
            },
          },
        }),
        prisma.booking.count({
          where: {
            serviceId: { in: serviceIds },
            createdAt: {
              gte: startDate,
              lte: endDate,
            },
          },
        }),
        prisma.payment.aggregate({
          where: {
            booking: {
              serviceId: { in: serviceIds },
            },
            status: 'completed',
            completedAt: {
              gte: startDate,
              lte: endDate,
            },
          },
          _sum: {
            amount: true,
          },
        }),
        prisma.review.aggregate({
          where: {
            serviceId: { in: serviceIds },
          },
          _avg: {
            rating: true,
          },
        }),
        this.getTopServices(serviceIds, startDate, endDate),
      ]);

      return {
        totalViews,
        totalBookings,
        totalRevenue: totalRevenue._sum.amount || 0,
        averageRating: averageRating._avg.rating || 0,
        topServices,
      };
    } catch (error) {
      logger.error('Failed to get provider analytics:', error);
      throw error;
    }
  }

  private async getTopServices(
    serviceIds: string[],
    startDate: Date,
    endDate: Date
  ): Promise<any[]> {
    const bookings = await prisma.booking.groupBy({
      by: ['serviceId'],
      where: {
        serviceId: { in: serviceIds },
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      _count: {
        serviceId: true,
      },
      orderBy: {
        _count: {
          serviceId: 'desc',
        },
      },
      take: 5,
    });

    const services = await prisma.service.findMany({
      where: {
        id: { in: bookings.map((b) => b.serviceId) },
      },
      select: {
        id: true,
        title: true,
      },
    });

    return bookings.map((booking) => {
      const service = services.find((s) => s.id === booking.serviceId);
      return {
        serviceId: booking.serviceId,
        serviceName: service?.title || 'Unknown',
        bookingCount: booking._count.serviceId,
      };
    });
  }
}
