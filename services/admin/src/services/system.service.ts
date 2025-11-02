import { getDatabase } from '../config/database';
import { getRedis } from '../config/redis';
import { logger } from '../utils/logger';

export class SystemService {
  private db = getDatabase();
  private redis = getRedis();

  async getSystemMetrics(): Promise<any> {
    try {
      const [
        totalUsers,
        activeUsers,
        totalServices,
        activeServices,
        totalBookings,
        completedBookings,
        totalRevenue,
      ] = await Promise.all([
        this.db.user.count(),
        this.db.user.count({ where: { isActive: true } }),
        this.db.service.count(),
        this.db.service.count({ where: { status: 'ACTIVE' } }),
        this.db.booking.count(),
        this.db.booking.count({ where: { status: 'COMPLETED' } }),
        this.db.payment.aggregate({ _sum: { amount: true } }),
      ]);

      return {
        users: {
          total: totalUsers,
          active: activeUsers,
        },
        services: {
          total: totalServices,
          active: activeServices,
        },
        bookings: {
          total: totalBookings,
          completed: completedBookings,
        },
        revenue: {
          total: totalRevenue._sum.amount || 0,
        },
      };
    } catch (error) {
      logger.error('Error getting system metrics:', error);
      throw error;
    }
  }

  async getAuditLogs(filters: any): Promise<any> {
    try {
      const page = filters.page || 1;
      const limit = filters.limit || 50;
      const skip = (page - 1) * limit;

      const where: any = {};

      if (filters.adminId) where.adminId = filters.adminId;
      if (filters.action) where.action = filters.action;
      if (filters.resource) where.resource = filters.resource;

      const [logs, total] = await Promise.all([
        this.db.auditLog.findMany({
          where,
          skip,
          take: limit,
          orderBy: { timestamp: 'desc' },
        }),
        this.db.auditLog.count({ where }),
      ]);

      return {
        logs,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      logger.error('Error getting audit logs:', error);
      throw error;
    }
  }

  async healthCheck(): Promise<any> {
    try {
      const dbHealth = await this.checkDatabaseHealth();
      const redisHealth = await this.checkRedisHealth();

      return {
        status: dbHealth && redisHealth ? 'healthy' : 'unhealthy',
        database: dbHealth ? 'connected' : 'disconnected',
        redis: redisHealth ? 'connected' : 'disconnected',
        timestamp: new Date(),
      };
    } catch (error) {
      logger.error('Error in health check:', error);
      return {
        status: 'unhealthy',
        error: error.message,
        timestamp: new Date(),
      };
    }
  }

  private async checkDatabaseHealth(): Promise<boolean> {
    try {
      await this.db.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }

  private async checkRedisHealth(): Promise<boolean> {
    try {
      await this.redis.ping();
      return true;
    } catch {
      return false;
    }
  }
}

export default new SystemService();
