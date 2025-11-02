export type MediatorHandler<T = any> = (data: T) => void | Promise<void>;

export class Mediator {
  private handlers: Map<string, MediatorHandler[]> = new Map();

  register(event: string, handler: MediatorHandler): void {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, []);
    }
    this.handlers.get(event)!.push(handler);
  }

  unregister(event: string, handler: MediatorHandler): void {
    const handlers = this.handlers.get(event);
    if (handlers) {
      const index = handlers.indexOf(handler);
      if (index !== -1) {
        handlers.splice(index, 1);
      }
    }
  }

  async send<T>(event: string, data: T): Promise<void> {
    const handlers = this.handlers.get(event);
    if (handlers) {
      await Promise.all(handlers.map(handler => handler(data)));
    }
  }

  sendSync<T>(event: string, data: T): void {
    const handlers = this.handlers.get(event);
    if (handlers) {
      handlers.forEach(handler => handler(data));
    }
  }

  clear(event?: string): void {
    if (event) {
      this.handlers.delete(event);
    } else {
      this.handlers.clear();
    }
  }

  getHandlerCount(event: string): number {
    return this.handlers.get(event)?.length || 0;
  }

  hasHandlers(event: string): boolean {
    return this.getHandlerCount(event) > 0;
  }
}

export const mediator = new Mediator();
