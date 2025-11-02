export class Mutex {
  private locked: boolean = false;
  private queue: Array<() => void> = [];

  async acquire(): Promise<void> {
    if (!this.locked) {
      this.locked = true;
      return Promise.resolve();
    }

    return new Promise<void>((resolve) => {
      this.queue.push(resolve);
    });
  }

  release(): void {
    if (this.queue.length > 0) {
      const resolve = this.queue.shift()!;
      resolve();
    } else {
      this.locked = false;
    }
  }

  async execute<T>(fn: () => Promise<T>): Promise<T> {
    await this.acquire();
    try {
      return await fn();
    } finally {
      this.release();
    }
  }

  isLocked(): boolean {
    return this.locked;
  }

  queueLength(): number {
    return this.queue.length;
  }
}

export class ReadWriteLock {
  private readers: number = 0;
  private writer: boolean = false;
  private readQueue: Array<() => void> = [];
  private writeQueue: Array<() => void> = [];

  async acquireRead(): Promise<void> {
    if (!this.writer && this.writeQueue.length === 0) {
      this.readers++;
      return Promise.resolve();
    }

    return new Promise<void>((resolve) => {
      this.readQueue.push(resolve);
    });
  }

  releaseRead(): void {
    this.readers--;

    if (this.readers === 0 && this.writeQueue.length > 0) {
      this.writer = true;
      const resolve = this.writeQueue.shift()!;
      resolve();
    }
  }

  async acquireWrite(): Promise<void> {
    if (!this.writer && this.readers === 0) {
      this.writer = true;
      return Promise.resolve();
    }

    return new Promise<void>((resolve) => {
      this.writeQueue.push(resolve);
    });
  }

  releaseWrite(): void {
    this.writer = false;

    if (this.writeQueue.length > 0) {
      this.writer = true;
      const resolve = this.writeQueue.shift()!;
      resolve();
    } else {
      while (this.readQueue.length > 0) {
        this.readers++;
        const resolve = this.readQueue.shift()!;
        resolve();
      }
    }
  }
}
