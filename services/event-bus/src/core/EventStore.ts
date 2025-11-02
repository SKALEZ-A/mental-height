import { Event } from './EventBus';
import { logger } from '../utils/logger';

export interface EventQuery {
  aggregateId?: string;
  aggregateType?: string;
  eventType?: string;
  fromTimestamp?: number;
  toTimestamp?: number;
  fromVersion?: number;
  toVersion?: number;
  limit?: number;
  offset?: number;
}

export interface Snapshot {
  aggregateId: string;
  aggregateType: string;
  version: number;
  state: any;
  timestamp: number;
}

export class EventStore {
  private events: Map<string, Event> = new Map();
  private aggregateEvents: Map<string, Event[]> = new Map();
  private snapshots: Map<string, Snapshot> = new Map();
  private eventsByType: Map<string, Event[]> = new Map();

  public async append(event: Event): Promise<void> {
    try {
      // Store event by ID
      this.events.set(event.id, event);

      // Store event by aggregate
      if (!this.aggregateEvents.has(event.aggregateId)) {
        this.aggregateEvents.set(event.aggregateId, []);
      }
      this.aggregateEvents.get(event.aggregateId)!.push(event);

      // Store event by type
      if (!this.eventsByType.has(event.type)) {
        this.eventsByType.set(event.type, []);
      }
      this.eventsByType.get(event.type)!.push(event);

      logger.debug(`Event stored: ${event.id}`);
    } catch (error) {
      logger.error('Failed to append event:', error);
      throw error;
    }
  }

  public async appendBatch(events: Event[]): Promise<void> {
    try {
      for (const event of events) {
        await this.append(event);
      }
      logger.debug(`Batch of ${events.length} events stored`);
    } catch (error) {
      logger.error('Failed to append batch:', error);
      throw error;
    }
  }

  public async getById(eventId: string): Promise<Event | null> {
    return this.events.get(eventId) || null;
  }

  public async getByAggregateId(aggregateId: string, fromVersion?: number): Promise<Event[]> {
    const events = this.aggregateEvents.get(aggregateId) || [];
    
    if (fromVersion !== undefined) {
      return events.filter(e => e.metadata.version >= fromVersion);
    }
    
    return events;
  }

  public async getByType(eventType: string, limit?: number): Promise<Event[]> {
    const events = this.eventsByType.get(eventType) || [];
    
    if (limit) {
      return events.slice(-limit);
    }
    
    return events;
  }

  public async query(query: EventQuery): Promise<Event[]> {
    let results = Array.from(this.events.values());

    if (query.aggregateId) {
      results = results.filter(e => e.aggregateId === query.aggregateId);
    }

    if (query.aggregateType) {
      results = results.filter(e => e.aggregateType === query.aggregateType);
    }

    if (query.eventType) {
      results = results.filter(e => e.type === query.eventType);
    }

    if (query.fromTimestamp) {
      results = results.filter(e => e.metadata.timestamp >= query.fromTimestamp!);
    }

    if (query.toTimestamp) {
      results = results.filter(e => e.metadata.timestamp <= query.toTimestamp!);
    }

    if (query.fromVersion) {
      results = results.filter(e => e.metadata.version >= query.fromVersion!);
    }

    if (query.toVersion) {
      results = results.filter(e => e.metadata.version <= query.toVersion!);
    }

    // Sort by timestamp
    results.sort((a, b) => a.metadata.timestamp - b.metadata.timestamp);

    // Apply pagination
    if (query.offset) {
      results = results.slice(query.offset);
    }

    if (query.limit) {
      results = results.slice(0, query.limit);
    }

    return results;
  }

  public async saveSnapshot(snapshot: Snapshot): Promise<void> {
    const key = `${snapshot.aggregateId}:${snapshot.version}`;
    this.snapshots.set(key, snapshot);
    logger.debug(`Snapshot saved for aggregate ${snapshot.aggregateId} at version ${snapshot.version}`);
  }

  public async getSnapshot(aggregateId: string, version?: number): Promise<Snapshot | null> {
    if (version !== undefined) {
      const key = `${aggregateId}:${version}`;
      return this.snapshots.get(key) || null;
    }

    // Get latest snapshot
    const snapshots = Array.from(this.snapshots.values())
      .filter(s => s.aggregateId === aggregateId)
      .sort((a, b) => b.version - a.version);

    return snapshots[0] || null;
  }

  public async getLatestVersion(aggregateId: string): Promise<number> {
    const events = this.aggregateEvents.get(aggregateId) || [];
    if (events.length === 0) return 0;
    
    return Math.max(...events.map(e => e.metadata.version));
  }

  public async getAllEvents(limit?: number, offset?: number): Promise<Event[]> {
    let events = Array.from(this.events.values());
    events.sort((a, b) => a.metadata.timestamp - b.metadata.timestamp);

    if (offset) {
      events = events.slice(offset);
    }

    if (limit) {
      events = events.slice(0, limit);
    }

    return events;
  }

  public async getEventCount(): Promise<number> {
    return this.events.size;
  }

  public async getAggregateCount(): Promise<number> {
    return this.aggregateEvents.size;
  }

  public async getEventTypeCount(): Promise<Record<string, number>> {
    const counts: Record<string, number> = {};
    
    this.eventsByType.forEach((events, type) => {
      counts[type] = events.length;
    });

    return counts;
  }

  public async getStats(): Promise<{
    totalEvents: number;
    totalAggregates: number;
    totalSnapshots: number;
    eventsByType: Record<string, number>;
    oldestEvent?: Event;
    newestEvent?: Event;
  }> {
    const events = Array.from(this.events.values());
    events.sort((a, b) => a.metadata.timestamp - b.metadata.timestamp);

    return {
      totalEvents: this.events.size,
      totalAggregates: this.aggregateEvents.size,
      totalSnapshots: this.snapshots.size,
      eventsByType: await this.getEventTypeCount(),
      oldestEvent: events[0],
      newestEvent: events[events.length - 1],
    };
  }

  public async clear(): Promise<void> {
    this.events.clear();
    this.aggregateEvents.clear();
    this.snapshots.clear();
    this.eventsByType.clear();
    logger.info('Event store cleared');
  }

  public async deleteAggregate(aggregateId: string): Promise<void> {
    const events = this.aggregateEvents.get(aggregateId) || [];
    
    // Remove events from main store
    events.forEach(event => {
      this.events.delete(event.id);
      
      // Remove from type index
      const typeEvents = this.eventsByType.get(event.type);
      if (typeEvents) {
        const index = typeEvents.findIndex(e => e.id === event.id);
        if (index !== -1) {
          typeEvents.splice(index, 1);
        }
      }
    });

    // Remove aggregate events
    this.aggregateEvents.delete(aggregateId);

    // Remove snapshots
    const snapshotsToDelete: string[] = [];
    this.snapshots.forEach((snapshot, key) => {
      if (snapshot.aggregateId === aggregateId) {
        snapshotsToDelete.push(key);
      }
    });
    snapshotsToDelete.forEach(key => this.snapshots.delete(key));

    logger.info(`Deleted aggregate ${aggregateId} and ${events.length} events`);
  }

  public async pruneEvents(beforeTimestamp: number): Promise<number> {
    let prunedCount = 0;
    const eventsToDelete: string[] = [];

    this.events.forEach((event, id) => {
      if (event.metadata.timestamp < beforeTimestamp) {
        eventsToDelete.push(id);
      }
    });

    eventsToDelete.forEach(id => {
      const event = this.events.get(id);
      if (event) {
        this.events.delete(id);

        // Remove from aggregate events
        const aggEvents = this.aggregateEvents.get(event.aggregateId);
        if (aggEvents) {
          const index = aggEvents.findIndex(e => e.id === id);
          if (index !== -1) {
            aggEvents.splice(index, 1);
          }
        }

        // Remove from type events
        const typeEvents = this.eventsByType.get(event.type);
        if (typeEvents) {
          const index = typeEvents.findIndex(e => e.id === id);
          if (index !== -1) {
            typeEvents.splice(index, 1);
          }
        }

        prunedCount++;
      }
    });

    logger.info(`Pruned ${prunedCount} events before timestamp ${beforeTimestamp}`);
    return prunedCount;
  }
}
