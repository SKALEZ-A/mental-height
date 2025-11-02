import { getDatabase } from '../config/database';
import { getRedis } from '../config/redis';
import { logger } from '../utils/logger';

export class AnalyticsService {
  private db = getDatabase();
  private redis = getRedis();

  async trackEvent(
    userId: string,
    eventType: string,
    metadata?: Record<string, any>
  ): Promise<void> {
    try {
      await this.db.analyticsEvent.create({
        data: {
          userId,
          eventType,
          metadata,
          timestamp: new Date(),
        },
      });

      await this.redis.incr(`analytics:event:${eventType}:count`);
      logger.info(`Event tracked: ${eventType} for user ${userId}`);
    } catch (error) {
      logger.error('Error tracking event:', error);
    }
  }

  async getUserStats(userId: string): Promise<any> {
    try {
      const cacheKey = `analytics:user:${userId}:stats`;
      const cached = await this.redis.get(cacheKey);

      if (cached) {
        return JSON.parse(cached);
      }

      const stats = {
        totalBookings: await this.db.booking.count({ where: { userId } }),
        completedBookings: await this.db.booking.count({
          where: { userId, status: 'COMPLETED' },
        }),
        totalSpent: await this.db.payment.aggregate({
          where: { userId },
          _sum: { amount: true },
        }),
        averageRating: await this.db.review.aggregate({
          where: { reviewerId: userId },
          _avg: { rating: true },
        }),
      };

      await this.redis.setex(cacheKey, 300, JSON.stringify(stats));
      return stats;
    } catch (error) {
      logger.error('Error getting user stats:', error);
      throw error;
    }
  }

  async getProviderStats(providerId: string): Promise<any> {
    try {
      const cacheKey = `analytics:provider:${providerId}:stats`;
      const cached = await this.redis.get(cacheKey);

      if (cached) {
        return JSON.parse(cached);
      }

      const stats = {
        totalServices: await this.db.service.count({ where: { providerId } }),
        totalBookings: await this.db.booking.count({ where: { providerId } }),
        completedBookings: await this.db.booking.count({
          where: { providerId, status: 'COMPLETED' },
        }),
        totalRevenue: await this.db.payment.aggregate({
          where: { providerId },
          _sum: { amount: true },
        }),
        averageRating: await this.db.review.aggregate({
          where: { providerId },
          _avg: { rating: true },
        }),
        totalReviews: await this.db.review.count({ where: { providerId } }),
      };

      await this.redis.setex(cacheKey, 300, JSON.stringify(stats));
      return stats;
    } catch (error) {
      logger.error('Error getting provider stats:', error);
      throw error;
    }
  }

  async getSystemMetrics(): Promise<any> {
    try {
      const cacheKey = 'analytics:system:metrics';
      const cached = await this.redis.get(cacheKey);

      if (cached) {
        return JSON.parse(cached);
      }

      const metrics = {
        totalUsers: await this.db.user.count(),
        activeUsers: await this.db.user.count({ where: { isActive: true } }),
        totalServices: await this.db.service.count(),
        activeServices: await this.db.service.count({ where: { status: 'ACTIVE' } }),
        totalBookings: await this.db.booking.count(),
        completedBookings: await this.db.booking.count({ where: { status: 'COMPLETED' } }),
        totalRevenue: await this.db.payment.aggregate({ _sum: { amount: true } }),
        averageRating: await this.db.review.aggregate({ _avg: { rating: true } }),
      };

      await this.redis.setex(cacheKey, 600, JSON.stringify(metrics));
      return metrics;
    } catch (error) {
      logger.error('Error getting system metrics:', error);
      throw error;
    }
  }
}

export default new AnalyticsService();
