import { PrismaClient } from '@prisma/client';
import { BaseRepository } from './baseRepository';

export interface AnalyticsEvent {
  id: string;
  userId?: string;
  sessionId?: string;
  eventName: string;
  properties: any;
  timestamp: Date;
  createdAt: Date;
}

export class AnalyticsRepository extends BaseRepository<AnalyticsEvent> {
  constructor(prisma: PrismaClient) {
    super(prisma, 'analyticsEvent');
  }

  async trackEvent(data: Partial<AnalyticsEvent>) {
    return this.create({
      ...data,
      timestamp: data.timestamp || new Date()
    });
  }

  async getEventsByUser(userId: string, startDate?: Date, endDate?: Date) {
    const where: any = { userId };

    if (startDate) {
      where.timestamp = { ...where.timestamp, gte: startDate };
    }

    if (endDate) {
      where.timestamp = { ...where.timestamp, lte: endDate };
    }

    return this.findMany({
      where,
      orderBy: { timestamp: 'desc' }
    });
  }

  async getEventsByName(eventName: string, startDate?: Date, endDate?: Date) {
    const where: any = { eventName };

    if (startDate) {
      where.timestamp = { ...where.timestamp, gte: startDate };
    }

    if (endDate) {
      where.timestamp = { ...where.timestamp, lte: endDate };
    }

    return this.findMany({
      where,
      orderBy: { timestamp: 'desc' }
    });
  }

  async getEventCount(eventName: string, startDate?: Date, endDate?: Date): Promise<number> {
    const where: any = { eventName };

    if (startDate) {
      where.timestamp = { ...where.timestamp, gte: startDate };
    }

    if (endDate) {
      where.timestamp = { ...where.timestamp, lte: endDate };
    }

    return this.count(where);
  }

  async getUniqueUsers(startDate?: Date, endDate?: Date): Promise<number> {
    const where: any = { userId: { not: null } };

    if (startDate) {
      where.timestamp = { ...where.timestamp, gte: startDate };
    }

    if (endDate) {
      where.timestamp = { ...where.timestamp, lte: endDate };
    }

    const events = await this.findMany({ where });
    const uniqueUsers = new Set(events.map(e => e.userId).filter(Boolean));

    return uniqueUsers.size;
  }

  async getTopEvents(limit: number = 10, startDate?: Date, endDate?: Date) {
    const where: any = {};

    if (startDate) {
      where.timestamp = { ...where.timestamp, gte: startDate };
    }

    if (endDate) {
      where.timestamp = { ...where.timestamp, lte: endDate };
    }

    const events = await this.findMany({ where });
    const eventCounts = new Map<string, number>();

    events.forEach(event => {
      const count = eventCounts.get(event.eventName) || 0;
      eventCounts.set(event.eventName, count + 1);
    });

    return Array.from(eventCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([eventName, count]) => ({ eventName, count }));
  }

  async deleteOldEvents(daysOld: number = 90): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    return this.bulkDelete({
      timestamp: { lt: cutoffDate }
    });
  }
}
