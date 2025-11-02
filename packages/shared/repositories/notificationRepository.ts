import { PrismaClient } from '@prisma/client';
import { BaseRepository } from './baseRepository';

export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class NotificationRepository extends BaseRepository<Notification> {
  constructor(prisma: PrismaClient) {
    super(prisma, 'notification');
  }

  async findByUser(userId: string, page: number = 1, pageSize: number = 20) {
    return this.paginate(page, pageSize, {
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });
  }

  async findUnreadByUser(userId: string, page: number = 1, pageSize: number = 20) {
    return this.paginate(page, pageSize, {
      where: { userId, isRead: false },
      orderBy: { createdAt: 'desc' }
    });
  }

  async getUnreadCount(userId: string): Promise<number> {
    return this.count({ userId, isRead: false });
  }

  async markAsRead(notificationIds: string[], userId: string): Promise<number> {
    return this.bulkUpdate(
      { id: { in: notificationIds }, userId },
      { isRead: true } as any
    );
  }

  async markAllAsRead(userId: string): Promise<number> {
    return this.bulkUpdate(
      { userId, isRead: false },
      { isRead: true } as any
    );
  }

  async deleteOldNotifications(userId: string, daysOld: number = 30): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    return this.bulkDelete({
      userId,
      createdAt: { lt: cutoffDate },
      isRead: true
    });
  }

  async findByType(userId: string, type: string, page: number = 1, pageSize: number = 20) {
    return this.paginate(page, pageSize, {
      where: { userId, type },
      orderBy: { createdAt: 'desc' }
    });
  }

  async getRecentNotifications(userId: string, limit: number = 10) {
    return this.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit
    });
  }
}
