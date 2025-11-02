/**
 * Singleton pattern implementation with lazy initialization and thread safety
 */

export interface SingletonOptions {
  lazy?: boolean;
  destroyable?: boolean;
}

const instances = new Map<string, any>();
const locks = new Map<string, Promise<any>>();

export function Singleton(options: SingletonOptions = {}) {
  return function <T extends { new(...args: any[]): {} }>(constructor: T) {
    const className = constructor.name;
    
    return class extends constructor {
      constructor(...args: any[]) {
        if (instances.has(className)) {
          return instances.get(className);
        }
        
        super(...args);
        instances.set(className, this);
      }

      static getInstance(...args: any[]): InstanceType<T> {
        if (!instances.has(className)) {
          if (locks.has(className)) {
            return locks.get(className);
          }

          const instancePromise = Promise.resolve(new constructor(...args));
          locks.set(className, instancePromise);
          
          instancePromise.then(() => {
            locks.delete(className);
          });

          return instances.get(className);
        }
        
        return instances.get(className);
      }

      static hasInstance(): boolean {
        return instances.has(className);
      }

      static destroyInstance(): void {
        if (options.destroyable !== false) {
          instances.delete(className);
          locks.delete(className);
        }
      }
    };
  };
}

export class SingletonRegistry {
  private static registry = new Map<string, any>();

  static register<T>(key: string, instance: T): void {
    if (this.registry.has(key)) {
      throw new Error(`Singleton with key "${key}" already registered`);
    }
    this.registry.set(key, instance);
  }

  static get<T>(key: string): T | undefined {
    return this.registry.get(key);
  }

  static has(key: string): boolean {
    return this.registry.has(key);
  }

  static unregister(key: string): boolean {
    return this.registry.delete(key);
  }

  static clear(): void {
    this.registry.clear();
  }

  static keys(): string[] {
    return Array.from(this.registry.keys());
  }
}

export class LazySingleton<T> {
  private instance: T | null = null;
  private factory: () => T;
  private initializing: Promise<T> | null = null;

  constructor(factory: () => T) {
    this.factory = factory;
  }

  getInstance(): T {
    if (this.instance !== null) {
      return this.instance;
    }

    if (this.initializing !== null) {
      throw new Error('Singleton is currently initializing');
    }

    this.instance = this.factory();
    return this.instance;
  }

  async getInstanceAsync(): Promise<T> {
    if (this.instance !== null) {
      return this.instance;
    }

    if (this.initializing !== null) {
      return this.initializing;
    }

    this.initializing = Promise.resolve(this.factory());
    this.instance = await this.initializing;
    this.initializing = null;

    return this.instance;
  }

  hasInstance(): boolean {
    return this.instance !== null;
  }

  reset(): void {
    this.instance = null;
    this.initializing = null;
  }
}

export class AsyncSingleton<T> {
  private instance: T | null = null;
  private factory: () => Promise<T>;
  private initializing: Promise<T> | null = null;

  constructor(factory: () => Promise<T>) {
    this.factory = factory;
  }

  async getInstance(): Promise<T> {
    if (this.instance !== null) {
      return this.instance;
    }

    if (this.initializing !== null) {
      return this.initializing;
    }

    this.initializing = this.factory();
    
    try {
      this.instance = await this.initializing;
      return this.instance;
    } finally {
      this.initializing = null;
    }
  }

  hasInstance(): boolean {
    return this.instance !== null;
  }

  isInitializing(): boolean {
    return this.initializing !== null;
  }

  reset(): void {
    this.instance = null;
    this.initializing = null;
  }
}

export function createSingleton<T>(factory: () => T): LazySingleton<T> {
  return new LazySingleton(factory);
}

export function createAsyncSingleton<T>(factory: () => Promise<T>): AsyncSingleton<T> {
  return new AsyncSingleton(factory);
}
