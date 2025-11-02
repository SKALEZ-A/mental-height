export interface AnalyticsEvent {
  userId?: string;
  event: string;
  properties?: Record<string, any>;
  timestamp: Date;
}

export class AnalyticsService {
  private events: AnalyticsEvent[] = [];
  private maxEvents: number = 10000;

  trackEvent(event: string, userId?: string, properties?: Record<string, any>): void {
    const analyticsEvent: AnalyticsEvent = {
      userId,
      event,
      properties,
      timestamp: new Date(),
    };

    this.events.push(analyticsEvent);

    if (this.events.length > this.maxEvents) {
      this.events.shift();
    }
  }

  getEvents(filters?: {
    userId?: string;
    event?: string;
    startDate?: Date;
    endDate?: Date;
  }): AnalyticsEvent[] {
    let filtered = this.events;

    if (filters?.userId) {
      filtered = filtered.filter(e => e.userId === filters.userId);
    }

    if (filters?.event) {
      filtered = filtered.filter(e => e.event === filters.event);
    }

    if (filters?.startDate) {
      filtered = filtered.filter(e => e.timestamp >= filters.startDate!);
    }

    if (filters?.endDate) {
      filtered = filtered.filter(e => e.timestamp <= filters.endDate!);
    }

    return filtered;
  }

  getEventCount(event: string, timeWindowMs?: number): number {
    let events = this.events.filter(e => e.event === event);

    if (timeWindowMs) {
      const cutoffTime = Date.now() - timeWindowMs;
      events = events.filter(e => e.timestamp.getTime() >= cutoffTime);
    }

    return events.length;
  }

  getUserActivity(userId: string, timeWindowMs?: number): AnalyticsEvent[] {
    let events = this.events.filter(e => e.userId === userId);

    if (timeWindowMs) {
      const cutoffTime = Date.now() - timeWindowMs;
      events = events.filter(e => e.timestamp.getTime() >= cutoffTime);
    }

    return events;
  }

  getTopEvents(limit: number = 10): Array<{ event: string; count: number }> {
    const eventCounts = new Map<string, number>();

    for (const event of this.events) {
      const count = eventCounts.get(event.event) || 0;
      eventCounts.set(event.event, count + 1);
    }

    return Array.from(eventCounts.entries())
      .map(([event, count]) => ({ event, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit);
  }

  clearEvents(): void {
    this.events = [];
  }
}

export const analyticsService = new AnalyticsService();
