export class ResourcePool<T> {
  private available: T[] = [];
  private inUse: Set<T> = new Set();
  private factory: () => Promise<T>;
  private destroyer: (resource: T) => Promise<void>;
  private maxSize: number;
  private minSize: number;

  constructor(
    factory: () => Promise<T>,
    destroyer: (resource: T) => Promise<void>,
    options: { maxSize?: number; minSize?: number } = {}
  ) {
    this.factory = factory;
    this.destroyer = destroyer;
    this.maxSize = options.maxSize || 10;
    this.minSize = options.minSize || 2;
  }

  async initialize(): Promise<void> {
    const promises = Array(this.minSize).fill(null).map(() => this.createResource());
    await Promise.all(promises);
  }

  private async createResource(): Promise<T> {
    const resource = await this.factory();
    this.available.push(resource);
    return resource;
  }

  async acquire(): Promise<T> {
    if (this.available.length > 0) {
      const resource = this.available.pop()!;
      this.inUse.add(resource);
      return resource;
    }

    if (this.inUse.size < this.maxSize) {
      const resource = await this.factory();
      this.inUse.add(resource);
      return resource;
    }

    return new Promise((resolve) => {
      const checkInterval = setInterval(() => {
        if (this.available.length > 0) {
          clearInterval(checkInterval);
          const resource = this.available.pop()!;
          this.inUse.add(resource);
          resolve(resource);
        }
      }, 100);
    });
  }

  async release(resource: T): Promise<void> {
    if (this.inUse.has(resource)) {
      this.inUse.delete(resource);
      this.available.push(resource);
    }
  }

  async drain(): Promise<void> {
    const allResources = [...this.available, ...Array.from(this.inUse)];
    await Promise.all(allResources.map(r => this.destroyer(r)));
    this.available = [];
    this.inUse.clear();
  }

  getStats(): { available: number; inUse: number; total: number } {
    return {
      available: this.available.length,
      inUse: this.inUse.size,
      total: this.available.length + this.inUse.size,
    };
  }
}
