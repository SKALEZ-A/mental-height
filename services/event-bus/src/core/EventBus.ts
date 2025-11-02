import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';
import { logger } from '../utils/logger';
import { EventStore } from './EventStore';

export interface Event {
  id: string;
  type: string;
  aggregateId: string;
  aggregateType: string;
  payload: any;
  metadata: {
    timestamp: number;
    userId?: string;
    correlationId?: string;
    causationId?: string;
    version: number;
  };
}

export interface EventHandler {
  eventType: string;
  handler: (event: Event) => Promise<void>;
  retryPolicy?: RetryPolicy;
}

export interface RetryPolicy {
  maxRetries: number;
  backoffMs: number;
  exponentialBackoff: boolean;
}

export class EventBus extends EventEmitter {
  private handlers: Map<string, EventHandler[]> = new Map();
  private deadLetterQueue: Event[] = [];
  private eventStore: EventStore;
  private processing: boolean = false;

  constructor(eventStore: EventStore) {
    super();
    this.eventStore = eventStore;
    this.setMaxListeners(100); // Increase max listeners
  }

  public async publish(event: Event): Promise<void> {
    try {
      // Store event
      await this.eventStore.append(event);

      // Emit event
      this.emit(event.type, event);
      this.emit('*', event); // Wildcard for all events

      logger.info(`Event published: ${event.type}`, {
        eventId: event.id,
        aggregateId: event.aggregateId,
        aggregateType: event.aggregateType,
      });
    } catch (error) {
      logger.error('Failed to publish event:', error);
      throw error;
    }
  }

  public async publishBatch(events: Event[]): Promise<void> {
    try {
      // Store events
      await this.eventStore.appendBatch(events);

      // Emit events
      for (const event of events) {
        this.emit(event.type, event);
        this.emit('*', event);
      }

      logger.info(`Batch of ${events.length} events published`);
    } catch (error) {
      logger.error('Failed to publish batch:', error);
      throw error;
    }
  }

  public subscribe(eventType: string, handler: (event: Event) => Promise<void>, retryPolicy?: RetryPolicy): void {
    const eventHandler: EventHandler = {
      eventType,
      handler,
      retryPolicy: retryPolicy || {
        maxRetries: 3,
        backoffMs: 1000,
        exponentialBackoff: true,
      },
    };

    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, []);
    }

    this.handlers.get(eventType)!.push(eventHandler);

    // Register event listener
    this.on(eventType, async (event: Event) => {
      await this.handleEvent(event, eventHandler);
    });

    logger.info(`Subscribed to event: ${eventType}`);
  }

  public subscribeAll(handler: (event: Event) => Promise<void>, retryPolicy?: RetryPolicy): void {
    const eventHandler: EventHandler = {
      eventType: '*',
      handler,
      retryPolicy: retryPolicy || {
        maxRetries: 3,
        backoffMs: 1000,
        exponentialBackoff: true,
      },
    };

    if (!this.handlers.has('*')) {
      this.handlers.set('*', []);
    }

    this.handlers.get('*')!.push(eventHandler);

    this.on('*', async (event: Event) => {
      await this.handleEvent(event, eventHandler);
    });

    logger.info('Subscribed to all events');
  }

  private async handleEvent(event: Event, eventHandler: EventHandler): Promise<void> {
    let retries = 0;
    const maxRetries = eventHandler.retryPolicy?.maxRetries || 3;
    const backoffMs = eventHandler.retryPolicy?.backoffMs || 1000;
    const exponentialBackoff = eventHandler.retryPolicy?.exponentialBackoff || true;

    while (retries <= maxRetries) {
      try {
        await eventHandler.handler(event);
        return; // Success
      } catch (error) {
        retries++;
        logger.error(`Error handling event ${event.type} (attempt ${retries}/${maxRetries}):`, error);

        if (retries > maxRetries) {
          // Move to dead letter queue
          this.deadLetterQueue.push(event);
          logger.error(`Event ${event.id} moved to dead letter queue after ${maxRetries} retries`);
          return;
        }

        // Calculate backoff
        const delay = exponentialBackoff
          ? backoffMs * Math.pow(2, retries - 1)
          : backoffMs;

        // Wait before retry
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  public unsubscribe(eventType: string, handler: (event: Event) => Promise<void>): void {
    const handlers = this.handlers.get(eventType);
    if (handlers) {
      const index = handlers.findIndex(h => h.handler === handler);
      if (index !== -1) {
        handlers.splice(index, 1);
        this.removeListener(eventType, handler);
        logger.info(`Unsubscribed from event: ${eventType}`);
      }
    }
  }

  public getDeadLetterQueue(): Event[] {
    return [...this.deadLetterQueue];
  }

  public clearDeadLetterQueue(): void {
    this.deadLetterQueue = [];
    logger.info('Dead letter queue cleared');
  }

  public async replayEvent(eventId: string): Promise<void> {
    const event = await this.eventStore.getById(eventId);
    if (event) {
      await this.publish(event);
      logger.info(`Event ${eventId} replayed`);
    } else {
      throw new Error(`Event ${eventId} not found`);
    }
  }

  public async replayEvents(aggregateId: string, fromVersion?: number): Promise<void> {
    const events = await this.eventStore.getByAggregateId(aggregateId, fromVersion);
    for (const event of events) {
      await this.publish(event);
    }
    logger.info(`Replayed ${events.length} events for aggregate ${aggregateId}`);
  }

  public getHandlers(): Map<string, EventHandler[]> {
    return new Map(this.handlers);
  }

  public getStats(): {
    totalHandlers: number;
    handlersByType: Record<string, number>;
    deadLetterQueueSize: number;
  } {
    const handlersByType: Record<string, number> = {};
    let totalHandlers = 0;

    this.handlers.forEach((handlers, eventType) => {
      handlersByType[eventType] = handlers.length;
      totalHandlers += handlers.length;
    });

    return {
      totalHandlers,
      handlersByType,
      deadLetterQueueSize: this.deadLetterQueue.length,
    };
  }

  public async disconnect(): Promise<void> {
    this.removeAllListeners();
    this.handlers.clear();
    logger.info('Event bus disconnected');
  }
}

export const createEvent = (
  type: string,
  aggregateId: string,
  aggregateType: string,
  payload: any,
  metadata?: Partial<Event['metadata']>
): Event => {
  return {
    id: uuidv4(),
    type,
    aggregateId,
    aggregateType,
    payload,
    metadata: {
      timestamp: Date.now(),
      version: metadata?.version || 1,
      ...metadata,
    },
  };
};
