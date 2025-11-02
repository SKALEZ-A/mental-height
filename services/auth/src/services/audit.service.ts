import { getDatabase } from '../config/database';
import { logger } from '../utils/logger';

export enum AuditAction {
  LOGIN = 'LOGIN',
  LOGOUT = 'LOGOUT',
  REGISTER = 'REGISTER',
  PASSWORD_CHANGE = 'PASSWORD_CHANGE',
  PASSWORD_RESET = 'PASSWORD_RESET',
  EMAIL_VERIFY = 'EMAIL_VERIFY',
  TWO_FACTOR_ENABLE = 'TWO_FACTOR_ENABLE',
  TWO_FACTOR_DISABLE = 'TWO_FACTOR_DISABLE',
  OAUTH_LINK = 'OAUTH_LINK',
  OAUTH_UNLINK = 'OAUTH_UNLINK',
  ACCOUNT_DELETE = 'ACCOUNT_DELETE',
  SUSPICIOUS_ACTIVITY = 'SUSPICIOUS_ACTIVITY',
}

interface AuditLogData {
  userId?: string;
  action: AuditAction;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, any>;
  success: boolean;
  errorMessage?: string;
}

export class AuditService {
  private db = getDatabase();

  async log(data: AuditLogData): Promise<void> {
    try {
      await this.db.auditLog.create({
        data: {
          userId: data.userId,
          action: data.action,
          ipAddress: data.ipAddress,
          userAgent: data.userAgent,
          metadata: data.metadata,
          success: data.success,
          errorMessage: data.errorMessage,
          timestamp: new Date(),
        },
      });

      logger.info('Audit log created', {
        action: data.action,
        userId: data.userId,
        success: data.success,
      });
    } catch (error) {
      logger.error('Failed to create audit log:', error);
    }
  }

  async getUserLogs(userId: string, limit: number = 50): Promise<any[]> {
    try {
      return await this.db.auditLog.findMany({
        where: { userId },
        orderBy: { timestamp: 'desc' },
        take: limit,
      });
    } catch (error) {
      logger.error('Failed to get user audit logs:', error);
      return [];
    }
  }

  async getRecentFailedLogins(userId: string, minutes: number = 30): Promise<number> {
    try {
      const since = new Date(Date.now() - minutes * 60 * 1000);
      
      const count = await this.db.auditLog.count({
        where: {
          userId,
          action: AuditAction.LOGIN,
          success: false,
          timestamp: { gte: since },
        },
      });

      return count;
    } catch (error) {
      logger.error('Failed to get failed login count:', error);
      return 0;
    }
  }

  async getSuspiciousActivity(hours: number = 24): Promise<any[]> {
    try {
      const since = new Date(Date.now() - hours * 60 * 60 * 1000);
      
      return await this.db.auditLog.findMany({
        where: {
          OR: [
            { action: AuditAction.SUSPICIOUS_ACTIVITY },
            {
              action: AuditAction.LOGIN,
              success: false,
            },
          ],
          timestamp: { gte: since },
        },
        orderBy: { timestamp: 'desc' },
      });
    } catch (error) {
      logger.error('Failed to get suspicious activity:', error);
      return [];
    }
  }

  async cleanOldLogs(daysToKeep: number = 90): Promise<number> {
    try {
      const cutoffDate = new Date(Date.now() - daysToKeep * 24 * 60 * 60 * 1000);
      
      const result = await this.db.auditLog.deleteMany({
        where: {
          timestamp: { lt: cutoffDate },
        },
      });

      logger.info(`Cleaned ${result.count} old audit logs`);
      return result.count;
    } catch (error) {
      logger.error('Failed to clean old audit logs:', error);
      return 0;
    }
  }
}

export default new AuditService();
