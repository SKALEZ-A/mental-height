import { EventBus, Event } from './EventBus';
import { EventStore } from './EventStore';
import { logger } from '../utils/logger';

export interface ProcessorConfig {
  batchSize: number;
  processingInterval: number;
  maxConcurrency: number;
  enableProjections: boolean;
}

export interface Projection {
  name: string;
  eventTypes: string[];
  handler: (event: Event, state: any) => Promise<any>;
  initialState: any;
}

export class EventProcessor {
  private eventBus: EventBus;
  private eventStore: EventStore;
  private config: ProcessorConfig;
  private projections: Map<string, Projection> = new Map();
  private projectionStates: Map<string, any> = new Map();
  private processing: boolean = false;
  private processingInterval: NodeJS.Timeout | null = null;
  private lastProcessedTimestamp: number = 0;

  constructor(
    eventBus: EventBus,
    eventStore: EventStore,
    config?: Partial<ProcessorConfig>
  ) {
    this.eventBus = eventBus;
    this.eventStore = eventStore;
    this.config = {
      batchSize: config?.batchSize || 100,
      processingInterval: config?.processingInterval || 1000,
      maxConcurrency: config?.maxConcurrency || 10,
      enableProjections: config?.enableProjections !== false,
    };
  }

  public registerProjection(projection: Projection): void {
    this.projections.set(projection.name, projection);
    this.projectionStates.set(projection.name, projection.initialState);

    // Subscribe to relevant events
    projection.eventTypes.forEach(eventType => {
      this.eventBus.subscribe(eventType, async (event: Event) => {
        await this.processProjection(projection.name, event);
      });
    });

    logger.info(`Projection registered: ${projection.name}`);
  }

  private async processProjection(projectionName: string, event: Event): Promise<void> {
    const projection = this.projections.get(projectionName);
    if (!projection) return;

    try {
      const currentState = this.projectionStates.get(projectionName);
      const newState = await projection.handler(event, currentState);
      this.projectionStates.set(projectionName, newState);

      logger.debug(`Projection ${projectionName} updated for event ${event.type}`);
    } catch (error) {
      logger.error(`Error processing projection ${projectionName}:`, error);
    }
  }

  public getProjectionState(projectionName: string): any {
    return this.projectionStates.get(projectionName);
  }

  public async rebuildProjection(projectionName: string): Promise<void> {
    const projection = this.projections.get(projectionName);
    if (!projection) {
      throw new Error(`Projection ${projectionName} not found`);
    }

    logger.info(`Rebuilding projection: ${projectionName}`);

    // Reset state
    this.projectionStates.set(projectionName, projection.initialState);

    // Get all relevant events
    const events: Event[] = [];
    for (const eventType of projection.eventTypes) {
      const typeEvents = await this.eventStore.getByType(eventType);
      events.push(...typeEvents);
    }

    // Sort by timestamp
    events.sort((a, b) => a.metadata.timestamp - b.metadata.timestamp);

    // Process all events
    for (const event of events) {
      await this.processProjection(projectionName, event);
    }

    logger.info(`Projection ${projectionName} rebuilt with ${events.length} events`);
  }

  public async rebuildAllProjections(): Promise<void> {
    for (const projectionName of this.projections.keys()) {
      await this.rebuildProjection(projectionName);
    }
  }

  public start(): void {
    if (this.processing) {
      logger.warn('Event processor already running');
      return;
    }

    this.processing = true;
    this.processingInterval = setInterval(
      () => this.processEvents(),
      this.config.processingInterval
    );

    logger.info('Event processor started');
  }

  public stop(): void {
    if (!this.processing) {
      logger.warn('Event processor not running');
      return;
    }

    this.processing = false;
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
      this.processingInterval = null;
    }

    logger.info('Event processor stopped');
  }

  private async processEvents(): Promise<void> {
    try {
      const events = await this.eventStore.query({
        fromTimestamp: this.lastProcessedTimestamp,
        limit: this.config.batchSize,
      });

      if (events.length === 0) return;

      // Process events in batches
      const batches = this.chunkArray(events, this.config.maxConcurrency);

      for (const batch of batches) {
        await Promise.all(batch.map(event => this.processEvent(event)));
      }

      // Update last processed timestamp
      this.lastProcessedTimestamp = events[events.length - 1].metadata.timestamp;

      logger.debug(`Processed ${events.length} events`);
    } catch (error) {
      logger.error('Error processing events:', error);
    }
  }

  private async processEvent(event: Event): Promise<void> {
    // Custom event processing logic can be added here
    // For now, projections are handled via subscriptions
  }

  private chunkArray<T>(array: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  }

  public getStats(): {
    processing: boolean;
    lastProcessedTimestamp: number;
    projectionsCount: number;
    projections: string[];
  } {
    return {
      processing: this.processing,
      lastProcessedTimestamp: this.lastProcessedTimestamp,
      projectionsCount: this.projections.size,
      projections: Array.from(this.projections.keys()),
    };
  }
}
