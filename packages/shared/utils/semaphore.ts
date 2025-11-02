/**
 * Semaphore utility for controlling concurrent access to resources
 * Provides advanced concurrency control with priority queues and timeouts
 */

export interface SemaphoreOptions {
  maxConcurrent?: number;
  timeout?: number;
  priority?: boolean;
}

export interface AcquireOptions {
  priority?: number;
  timeout?: number;
  signal?: AbortSignal;
}

interface QueueItem {
  resolve: (release: () => void) => void;
  reject: (error: Error) => void;
  priority: number;
  timestamp: number;
  timeoutId?: NodeJS.Timeout;
}

export class Semaphore {
  private maxConcurrent: number;
  private currentCount: number = 0;
  private queue: QueueItem[] = [];
  private defaultTimeout: number;
  private usePriority: boolean;

  constructor(options: SemaphoreOptions = {}) {
    this.maxConcurrent = options.maxConcurrent || 1;
    this.defaultTimeout = options.timeout || 0;
    this.usePriority = options.priority || false;
  }

  async acquire(options: AcquireOptions = {}): Promise<() => void> {
    if (this.currentCount < this.maxConcurrent) {
      this.currentCount++;
      return this.createReleaseFunction();
    }

    return new Promise<() => void>((resolve, reject) => {
      const priority = options.priority || 0;
      const timeout = options.timeout || this.defaultTimeout;
      
      const queueItem: QueueItem = {
        resolve,
        reject,
        priority,
        timestamp: Date.now()
      };

      if (timeout > 0) {
        queueItem.timeoutId = setTimeout(() => {
          const index = this.queue.indexOf(queueItem);
          if (index !== -1) {
            this.queue.splice(index, 1);
            reject(new Error('Semaphore acquire timeout'));
          }
        }, timeout);
      }

      if (options.signal) {
        options.signal.addEventListener('abort', () => {
          const index = this.queue.indexOf(queueItem);
          if (index !== -1) {
            this.queue.splice(index, 1);
            if (queueItem.timeoutId) {
              clearTimeout(queueItem.timeoutId);
            }
            reject(new Error('Semaphore acquire aborted'));
          }
        });
      }

      this.queue.push(queueItem);
      
      if (this.usePriority) {
        this.queue.sort((a, b) => {
          if (a.priority !== b.priority) {
            return b.priority - a.priority;
          }
          return a.timestamp - b.timestamp;
        });
      }
    });
  }

  private createReleaseFunction(): () => void {
    let released = false;
    
    return () => {
      if (released) {
        return;
      }
      
      released = true;
      this.currentCount--;
      this.processQueue();
    };
  }

  private processQueue(): void {
    if (this.queue.length === 0 || this.currentCount >= this.maxConcurrent) {
      return;
    }

    const queueItem = this.queue.shift();
    if (!queueItem) {
      return;
    }

    if (queueItem.timeoutId) {
      clearTimeout(queueItem.timeoutId);
    }

    this.currentCount++;
    queueItem.resolve(this.createReleaseFunction());
  }

  async runExclusive<T>(fn: () => Promise<T>, options?: AcquireOptions): Promise<T> {
    const release = await this.acquire(options);
    try {
      return await fn();
    } finally {
      release();
    }
  }

  getAvailableSlots(): number {
    return Math.max(0, this.maxConcurrent - this.currentCount);
  }

  getQueueLength(): number {
    return this.queue.length;
  }

  isLocked(): boolean {
    return this.currentCount >= this.maxConcurrent;
  }

  drain(): Promise<void> {
    return new Promise((resolve) => {
      const checkDrained = () => {
        if (this.currentCount === 0 && this.queue.length === 0) {
          resolve();
        } else {
          setTimeout(checkDrained, 10);
        }
      };
      checkDrained();
    });
  }

  clear(): void {
    this.queue.forEach(item => {
      if (item.timeoutId) {
        clearTimeout(item.timeoutId);
      }
      item.reject(new Error('Semaphore cleared'));
    });
    this.queue = [];
  }
}

export class CountingSemaphore extends Semaphore {
  private permits: number;

  constructor(permits: number, options: SemaphoreOptions = {}) {
    super({ ...options, maxConcurrent: permits });
    this.permits = permits;
  }

  getAvailablePermits(): number {
    return this.getAvailableSlots();
  }

  tryAcquire(): (() => void) | null {
    if (this.getAvailableSlots() > 0) {
      const release = this.createReleaseFunction();
      return release;
    }
    return null;
  }

  private createReleaseFunction(): () => void {
    return super['createReleaseFunction']();
  }
}

export class BinarySemaphore extends Semaphore {
  constructor(options: Omit<SemaphoreOptions, 'maxConcurrent'> = {}) {
    super({ ...options, maxConcurrent: 1 });
  }
}

export function createSemaphore(maxConcurrent: number = 1): Semaphore {
  return new Semaphore({ maxConcurrent });
}

export function createPrioritySemaphore(maxConcurrent: number = 1): Semaphore {
  return new Semaphore({ maxConcurrent, priority: true });
}
