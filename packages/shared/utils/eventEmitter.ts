import { EventEmitter as NodeEventEmitter } from 'events';

export class EventBus extends NodeEventEmitter {
  private static instance: EventBus;

  private constructor() {
    super();
    this.setMaxListeners(100);
  }

  static getInstance(): EventBus {
    if (!EventBus.instance) {
      EventBus.instance = new EventBus();
    }
    return EventBus.instance;
  }

  subscribe(event: string, handler: (...args: any[]) => void): void {
    this.on(event, handler);
  }

  unsubscribe(event: string, handler: (...args: any[]) => void): void {
    this.off(event, handler);
  }

  publish(event: string, ...args: any[]): void {
    this.emit(event, ...args);
  }

  subscribeOnce(event: string, handler: (...args: any[]) => void): void {
    this.once(event, handler);
  }

  clearEvent(event: string): void {
    this.removeAllListeners(event);
  }

  clearAll(): void {
    this.removeAllListeners();
  }

  getListenerCount(event: string): number {
    return this.listenerCount(event);
  }

  getEvents(): string[] {
    return this.eventNames() as string[];
  }
}

export const eventBus = EventBus.getInstance();
