/**
 * Proxy pattern utilities for object access control and lazy loading
 */

export interface ProxyHandler<T extends object> {
  get?(target: T, property: string | symbol, receiver: any): any;
  set?(target: T, property: string | symbol, value: any, receiver: any): boolean;
  has?(target: T, property: string | symbol): boolean;
  deleteProperty?(target: T, property: string | symbol): boolean;
  apply?(target: T, thisArg: any, argumentsList: any[]): any;
}

export class VirtualProxy<T extends object> {
  private realSubject: T | null = null;
  private factory: () => T;
  private proxy: T;

  constructor(factory: () => T) {
    this.factory = factory;
    
    this.proxy = new Proxy({} as T, {
      get: (target, property) => {
        if (!this.realSubject) {
          this.realSubject = this.factory();
        }
        return (this.realSubject as any)[property];
      },
      set: (target, property, value) => {
        if (!this.realSubject) {
          this.realSubject = this.factory();
        }
        (this.realSubject as any)[property] = value;
        return true;
      }
    });
  }

  getProxy(): T {
    return this.proxy;
  }

  isInitialized(): boolean {
    return this.realSubject !== null;
  }
}

export class ProtectionProxy<T extends object> {
  private subject: T;
  private accessControl: (property: string | symbol, operation: 'get' | 'set' | 'delete') => boolean;
  private proxy: T;

  constructor(
    subject: T,
    accessControl: (property: string | symbol, operation: 'get' | 'set' | 'delete') => boolean
  ) {
    this.subject = subject;
    this.accessControl = accessControl;

    this.proxy = new Proxy(subject, {
      get: (target, property) => {
        if (!this.accessControl(property, 'get')) {
          throw new Error(`Access denied: Cannot read property "${String(property)}"`);
        }
        return (target as any)[property];
      },
      set: (target, property, value) => {
        if (!this.accessControl(property, 'set')) {
          throw new Error(`Access denied: Cannot write property "${String(property)}"`);
        }
        (target as any)[property] = value;
        return true;
      },
      deleteProperty: (target, property) => {
        if (!this.accessControl(property, 'delete')) {
          throw new Error(`Access denied: Cannot delete property "${String(property)}"`);
        }
        delete (target as any)[property];
        return true;
      }
    });
  }

  getProxy(): T {
    return this.proxy;
  }
}

export class LoggingProxy<T extends object> {
  private subject: T;
  private logger: (operation: string, property: string | symbol, value?: any) => void;
  private proxy: T;

  constructor(
    subject: T,
    logger: (operation: string, property: string | symbol, value?: any) => void
  ) {
    this.subject = subject;
    this.logger = logger;

    this.proxy = new Proxy(subject, {
      get: (target, property) => {
        this.logger('get', property);
        return (target as any)[property];
      },
      set: (target, property, value) => {
        this.logger('set', property, value);
        (target as any)[property] = value;
        return true;
      },
      deleteProperty: (target, property) => {
        this.logger('delete', property);
        delete (target as any)[property];
        return true;
      }
    });
  }

  getProxy(): T {
    return this.proxy;
  }
}

export class CachingProxy<T extends object> {
  private subject: T;
  private cache = new Map<string | symbol, any>();
  private ttl: number;
  private timestamps = new Map<string | symbol, number>();
  private proxy: T;

  constructor(subject: T, ttl: number = 60000) {
    this.subject = subject;
    this.ttl = ttl;

    this.proxy = new Proxy(subject, {
      get: (target, property) => {
        const now = Date.now();
        const timestamp = this.timestamps.get(property);

        if (this.cache.has(property) && timestamp && now - timestamp < this.ttl) {
          return this.cache.get(property);
        }

        const value = (target as any)[property];
        
        if (typeof value !== 'function') {
          this.cache.set(property, value);
          this.timestamps.set(property, now);
        }

        return value;
      },
      set: (target, property, value) => {
        (target as any)[property] = value;
        this.cache.delete(property);
        this.timestamps.delete(property);
        return true;
      }
    });
  }

  getProxy(): T {
    return this.proxy;
  }

  clearCache(): void {
    this.cache.clear();
    this.timestamps.clear();
  }

  invalidate(property: string | symbol): void {
    this.cache.delete(property);
    this.timestamps.delete(property);
  }
}

export class ValidationProxy<T extends object> {
  private subject: T;
  private validators: Map<string | symbol, (value: any) => boolean>;
  private proxy: T;

  constructor(subject: T, validators: Map<string | symbol, (value: any) => boolean> = new Map()) {
    this.subject = subject;
    this.validators = validators;

    this.proxy = new Proxy(subject, {
      set: (target, property, value) => {
        const validator = this.validators.get(property);
        
        if (validator && !validator(value)) {
          throw new Error(`Validation failed for property "${String(property)}"`);
        }

        (target as any)[property] = value;
        return true;
      }
    });
  }

  getProxy(): T {
    return this.proxy;
  }

  addValidator(property: string | symbol, validator: (value: any) => boolean): void {
    this.validators.set(property, validator);
  }

  removeValidator(property: string | symbol): void {
    this.validators.delete(property);
  }
}

export class RemoteProxy<T extends object> {
  private cache = new Map<string | symbol, any>();
  private fetcher: (property: string | symbol) => Promise<any>;
  private proxy: T;

  constructor(fetcher: (property: string | symbol) => Promise<any>) {
    this.fetcher = fetcher;

    this.proxy = new Proxy({} as T, {
      get: (target, property) => {
        if (this.cache.has(property)) {
          return this.cache.get(property);
        }

        return this.fetcher(property).then(value => {
          this.cache.set(property, value);
          return value;
        });
      }
    });
  }

  getProxy(): T {
    return this.proxy;
  }

  prefetch(properties: (string | symbol)[]): Promise<void[]> {
    return Promise.all(
      properties.map(prop => 
        this.fetcher(prop).then(value => {
          this.cache.set(prop, value);
        })
      )
    );
  }

  clearCache(): void {
    this.cache.clear();
  }
}

export function createVirtualProxy<T extends object>(factory: () => T): T {
  return new VirtualProxy(factory).getProxy();
}

export function createProtectionProxy<T extends object>(
  subject: T,
  accessControl: (property: string | symbol, operation: 'get' | 'set' | 'delete') => boolean
): T {
  return new ProtectionProxy(subject, accessControl).getProxy();
}

export function createLoggingProxy<T extends object>(
  subject: T,
  logger: (operation: string, property: string | symbol, value?: any) => void
): T {
  return new LoggingProxy(subject, logger).getProxy();
}

export function createCachingProxy<T extends object>(subject: T, ttl?: number): T {
  return new CachingProxy(subject, ttl).getProxy();
}

export function createValidationProxy<T extends object>(
  subject: T,
  validators?: Map<string | symbol, (value: any) => boolean>
): T {
  return new ValidationProxy(subject, validators).getProxy();
}
