import { PrismaClient } from '@prisma/client';
import { Redis } from 'ioredis';
import { logger } from '../utils/logger';
import { NotificationError } from '../utils/errors';

const prisma = new PrismaClient();
const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

export enum NotificationType {
  BOOKING_CONFIRMED = 'BOOKING_CONFIRMED',
  BOOKING_CANCELLED = 'BOOKING_CANCELLED',
  BOOKING_REMINDER = 'BOOKING_REMINDER',
  PAYMENT_RECEIVED = 'PAYMENT_RECEIVED',
  PAYMENT_FAILED = 'PAYMENT_FAILED',
  MESSAGE_RECEIVED = 'MESSAGE_RECEIVED',
  REVIEW_RECEIVED = 'REVIEW_RECEIVED',
  SERVICE_APPROVED = 'SERVICE_APPROVED',
  SERVICE_REJECTED = 'SERVICE_REJECTED',
  PROFILE_VERIFIED = 'PROFILE_VERIFIED',
  SYSTEM_ALERT = 'SYSTEM_ALERT'
}

export enum NotificationChannel {
  EMAIL = 'EMAIL',
  SMS = 'SMS',
  PUSH = 'PUSH',
  IN_APP = 'IN_APP'
}

interface NotificationPayload {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, any>;
  channels: NotificationChannel[];
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  scheduledFor?: Date;
}

export class NotificationService {
  async createNotification(payload: NotificationPayload) {
    try {
      const notification = await prisma.notification.create({
        data: {
          userId: payload.userId,
          type: payload.type,
          title: payload.title,
          message: payload.message,
          data: payload.data || {},
          priority: payload.priority || 'medium',
          scheduledFor: payload.scheduledFor,
          read: false
        }
      });

      // Send through requested channels
      await this.sendThroughChannels(notification, payload.channels);

      // Cache for quick retrieval
      await this.cacheNotification(notification);

      logger.info(`Notification created: ${notification.id}`);
      return notification;
    } catch (error) {
      logger.error('Error creating notification:', error);
      throw new NotificationError('Failed to create notification');
    }
  }

  async sendThroughChannels(notification: any, channels: NotificationChannel[]) {
    const promises = channels.map(channel => {
      switch (channel) {
        case NotificationChannel.EMAIL:
          return this.sendEmail(notification);
        case NotificationChannel.SMS:
          return this.sendSMS(notification);
        case NotificationChannel.PUSH:
          return this.sendPush(notification);
        case NotificationChannel.IN_APP:
          return this.sendInApp(notification);
        default:
          return Promise.resolve();
      }
    });

    await Promise.allSettled(promises);
  }

  async sendEmail(notification: any) {
    // Email sending logic
    logger.info(`Sending email notification: ${notification.id}`);
  }

  async sendSMS(notification: any) {
    // SMS sending logic
    logger.info(`Sending SMS notification: ${notification.id}`);
  }

  async sendPush(notification: any) {
    // Push notification logic
    logger.info(`Sending push notification: ${notification.id}`);
  }

  async sendInApp(notification: any) {
    // In-app notification logic
    await redis.publish(`notifications:${notification.userId}`, JSON.stringify(notification));
  }

  async getUserNotifications(userId: string, options: { limit?: number; offset?: number; unreadOnly?: boolean }) {
    const where: any = { userId };
    if (options.unreadOnly) {
      where.read = false;
    }

    const notifications = await prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: options.limit || 20,
      skip: options.offset || 0
    });

    return notifications;
  }

  async markAsRead(notificationId: string, userId: string) {
    const notification = await prisma.notification.updateMany({
      where: { id: notificationId, userId },
      data: { read: true, readAt: new Date() }
    });

    await this.invalidateCache(userId);
    return notification;
  }

  async markAllAsRead(userId: string) {
    await prisma.notification.updateMany({
      where: { userId, read: false },
      data: { read: true, readAt: new Date() }
    });

    await this.invalidateCache(userId);
  }

  async deleteNotification(notificationId: string, userId: string) {
    await prisma.notification.deleteMany({
      where: { id: notificationId, userId }
    });

    await this.invalidateCache(userId);
  }

  async getUnreadCount(userId: string): Promise<number> {
    const cacheKey = `unread_count:${userId}`;
    const cached = await redis.get(cacheKey);

    if (cached) {
      return parseInt(cached, 10);
    }

    const count = await prisma.notification.count({
      where: { userId, read: false }
    });

    await redis.setex(cacheKey, 300, count.toString());
    return count;
  }

  async scheduleNotification(payload: NotificationPayload) {
    if (!payload.scheduledFor) {
      throw new NotificationError('Scheduled time is required');
    }

    const notification = await this.createNotification(payload);
    
    // Add to scheduled queue
    const delay = payload.scheduledFor.getTime() - Date.now();
    await redis.zadd('scheduled_notifications', delay, notification.id);

    return notification;
  }

  async processScheduledNotifications() {
    const now = Date.now();
    const notifications = await redis.zrangebyscore('scheduled_notifications', 0, now);

    for (const notificationId of notifications) {
      const notification = await prisma.notification.findUnique({
        where: { id: notificationId }
      });

      if (notification) {
        await this.sendThroughChannels(notification, [NotificationChannel.IN_APP]);
        await redis.zrem('scheduled_notifications', notificationId);
      }
    }
  }

  private async cacheNotification(notification: any) {
    const cacheKey = `notification:${notification.id}`;
    await redis.setex(cacheKey, 3600, JSON.stringify(notification));
  }

  private async invalidateCache(userId: string) {
    await redis.del(`unread_count:${userId}`);
  }

  async getNotificationPreferences(userId: string) {
    return await prisma.notificationPreferences.findUnique({
      where: { userId }
    });
  }

  async updateNotificationPreferences(userId: string, preferences: any) {
    return await prisma.notificationPreferences.upsert({
      where: { userId },
      update: preferences,
      create: { userId, ...preferences }
    });
  }
}

export default new NotificationService();
