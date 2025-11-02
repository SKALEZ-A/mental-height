/**
 * Factory pattern implementation for object creation
 */

export interface Factory<T> {
  create(...args: any[]): T;
}

export abstract class AbstractFactory<T> implements Factory<T> {
  abstract create(...args: any[]): T;

  protected validate(...args: any[]): void {
    // Override in subclasses for validation
  }

  protected preCreate(...args: any[]): void {
    // Override in subclasses for pre-creation logic
  }

  protected postCreate(instance: T): T {
    return instance;
  }
}

export class FactoryRegistry<T> {
  private factories = new Map<string, Factory<T>>();

  register(key: string, factory: Factory<T>): void {
    this.factories.set(key, factory);
  }

  unregister(key: string): boolean {
    return this.factories.delete(key);
  }

  get(key: string): Factory<T> | undefined {
    return this.factories.get(key);
  }

  has(key: string): boolean {
    return this.factories.has(key);
  }

  create(key: string, ...args: any[]): T {
    const factory = this.factories.get(key);
    if (!factory) {
      throw new Error(`Factory not found for key: ${key}`);
    }
    return factory.create(...args);
  }

  list(): string[] {
    return Array.from(this.factories.keys());
  }

  clear(): void {
    this.factories.clear();
  }
}

export class ConditionalFactory<T> {
  private factories: Array<{
    condition: (...args: any[]) => boolean;
    factory: Factory<T>;
  }> = [];
  private defaultFactory: Factory<T> | null = null;

  addFactory(condition: (...args: any[]) => boolean, factory: Factory<T>): void {
    this.factories.push({ condition, factory });
  }

  setDefault(factory: Factory<T>): void {
    this.defaultFactory = factory;
  }

  create(...args: any[]): T {
    for (const { condition, factory } of this.factories) {
      if (condition(...args)) {
        return factory.create(...args);
      }
    }

    if (this.defaultFactory) {
      return this.defaultFactory.create(...args);
    }

    throw new Error('No matching factory found and no default factory set');
  }
}

export class PooledFactory<T> {
  private pool: T[] = [];
  private factory: Factory<T>;
  private maxPoolSize: number;
  private reset?: (instance: T) => void;

  constructor(
    factory: Factory<T>,
    maxPoolSize: number = 10,
    reset?: (instance: T) => void
  ) {
    this.factory = factory;
    this.maxPoolSize = maxPoolSize;
    this.reset = reset;
  }

  acquire(...args: any[]): T {
    if (this.pool.length > 0) {
      const instance = this.pool.pop()!;
      if (this.reset) {
        this.reset(instance);
      }
      return instance;
    }

    return this.factory.create(...args);
  }

  release(instance: T): void {
    if (this.pool.length < this.maxPoolSize) {
      this.pool.push(instance);
    }
  }

  clear(): void {
    this.pool = [];
  }

  getPoolSize(): number {
    return this.pool.length;
  }
}

export class CachingFactory<T> {
  private cache = new Map<string, T>();
  private factory: Factory<T>;
  private keyGenerator: (...args: any[]) => string;

  constructor(
    factory: Factory<T>,
    keyGenerator: (...args: any[]) => string = (...args) => JSON.stringify(args)
  ) {
    this.factory = factory;
    this.keyGenerator = keyGenerator;
  }

  create(...args: any[]): T {
    const key = this.keyGenerator(...args);

    if (this.cache.has(key)) {
      return this.cache.get(key)!;
    }

    const instance = this.factory.create(...args);
    this.cache.set(key, instance);

    return instance;
  }

  clearCache(): void {
    this.cache.clear();
  }

  getCacheSize(): number {
    return this.cache.size;
  }

  invalidate(...args: any[]): boolean {
    const key = this.keyGenerator(...args);
    return this.cache.delete(key);
  }
}

export class LazyFactory<T> {
  private instance: T | null = null;
  private factory: Factory<T>;
  private args: any[];

  constructor(factory: Factory<T>, ...args: any[]) {
    this.factory = factory;
    this.args = args;
  }

  get(): T {
    if (this.instance === null) {
      this.instance = this.factory.create(...this.args);
    }
    return this.instance;
  }

  reset(): void {
    this.instance = null;
  }

  isInitialized(): boolean {
    return this.instance !== null;
  }
}

export function createFactory<T>(creator: (...args: any[]) => T): Factory<T> {
  return {
    create: creator
  };
}

export function createFactoryRegistry<T>(): FactoryRegistry<T> {
  return new FactoryRegistry<T>();
}
