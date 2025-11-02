import { createClient, RedisClientType } from 'redis';

export interface CacheConfig {
  host: string;
  port: number;
  password?: string;
  db?: number;
  ttl?: number;
}

export class CacheService {
  private client: RedisClientType | null = null;
  private defaultTTL: number;
  private isConnected: boolean = false;

  constructor(config: CacheConfig) {
    this.defaultTTL = config.ttl || 3600;
    this.connect(config);
  }

  private async connect(config: CacheConfig): Promise<void> {
    try {
      this.client = createClient({
        socket: {
          host: config.host,
          port: config.port,
        },
        password: config.password,
        database: config.db || 0,
      });

      this.client.on('error', (err) => {
        console.error('Redis Client Error:', err);
        this.isConnected = false;
      });

      this.client.on('connect', () => {
        console.log('Redis Client Connected');
        this.isConnected = true;
      });

      await this.client.connect();
    } catch (error) {
      console.error('Failed to connect to Redis:', error);
    }
  }

  public async get<T>(key: string): Promise<T | null> {
    if (!this.client || !this.isConnected) return null;

    try {
      const value = await this.client.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.error('Cache get error:', error);
      return null;
    }
  }

  public async set(key: string, value: any, ttl?: number): Promise<void> {
    if (!this.client || !this.isConnected) return;

    try {
      const serialized = JSON.stringify(value);
      await this.client.setEx(key, ttl || this.defaultTTL, serialized);
    } catch (error) {
      console.error('Cache set error:', error);
    }
  }

  public async del(key: string): Promise<void> {
    if (!this.client || !this.isConnected) return;

    try {
      await this.client.del(key);
    } catch (error) {
      console.error('Cache delete error:', error);
    }
  }

  public async exists(key: string): Promise<boolean> {
    if (!this.client || !this.isConnected) return false;

    try {
      const result = await this.client.exists(key);
      return result === 1;
    } catch (error) {
      console.error('Cache exists error:', error);
      return false;
    }
  }

  public async keys(pattern: string): Promise<string[]> {
    if (!this.client || !this.isConnected) return [];

    try {
      return await this.client.keys(pattern);
    } catch (error) {
      console.error('Cache keys error:', error);
      return [];
    }
  }

  public async mget<T>(keys: string[]): Promise<(T | null)[]> {
    if (!this.client || !this.isConnected) return [];

    try {
      const values = await this.client.mGet(keys);
      return values.map(v => v ? JSON.parse(v) : null);
    } catch (error) {
      console.error('Cache mget error:', error);
      return [];
    }
  }

  public async mset(entries: Record<string, any>, ttl?: number): Promise<void> {
    if (!this.client || !this.isConnected) return;

    try {
      const pipeline = this.client.multi();
      
      Object.entries(entries).forEach(([key, value]) => {
        const serialized = JSON.stringify(value);
        pipeline.setEx(key, ttl || this.defaultTTL, serialized);
      });

      await pipeline.exec();
    } catch (error) {
      console.error('Cache mset error:', error);
    }
  }

  public async incr(key: string): Promise<number> {
    if (!this.client || !this.isConnected) return 0;

    try {
      return await this.client.incr(key);
    } catch (error) {
      console.error('Cache incr error:', error);
      return 0;
    }
  }

  public async decr(key: string): Promise<number> {
    if (!this.client || !this.isConnected) return 0;

    try {
      return await this.client.decr(key);
    } catch (error) {
      console.error('Cache decr error:', error);
      return 0;
    }
  }

  public async expire(key: string, seconds: number): Promise<void> {
    if (!this.client || !this.isConnected) return;

    try {
      await this.client.expire(key, seconds);
    } catch (error) {
      console.error('Cache expire error:', error);
    }
  }

  public async ttl(key: string): Promise<number> {
    if (!this.client || !this.isConnected) return -1;

    try {
      return await this.client.ttl(key);
    } catch (error) {
      console.error('Cache ttl error:', error);
      return -1;
    }
  }

  public async flush(): Promise<void> {
    if (!this.client || !this.isConnected) return;

    try {
      await this.client.flushDb();
    } catch (error) {
      console.error('Cache flush error:', error);
    }
  }

  public async disconnect(): Promise<void> {
    if (this.client && this.isConnected) {
      await this.client.disconnect();
      this.isConnected = false;
    }
  }

  public getConnectionStatus(): boolean {
    return this.isConnected;
  }

  // Cache decorators
  public static cacheable(ttl?: number) {
    return function (
      target: any,
      propertyKey: string,
      descriptor: PropertyDescriptor
    ) {
      const originalMethod = descriptor.value;

      descriptor.value = async function (...args: any[]) {
        const cacheService: CacheService = this.cacheService;
        if (!cacheService) {
          return originalMethod.apply(this, args);
        }

        const cacheKey = `${target.constructor.name}:${propertyKey}:${JSON.stringify(args)}`;
        const cached = await cacheService.get(cacheKey);

        if (cached !== null) {
          return cached;
        }

        const result = await originalMethod.apply(this, args);
        await cacheService.set(cacheKey, result, ttl);

        return result;
      };

      return descriptor;
    };
  }

  public static cacheEvict(pattern?: string) {
    return function (
      target: any,
      propertyKey: string,
      descriptor: PropertyDescriptor
    ) {
      const originalMethod = descriptor.value;

      descriptor.value = async function (...args: any[]) {
        const result = await originalMethod.apply(this, args);

        const cacheService: CacheService = this.cacheService;
        if (cacheService) {
          const evictPattern = pattern || `${target.constructor.name}:*`;
          const keys = await cacheService.keys(evictPattern);
          
          for (const key of keys) {
            await cacheService.del(key);
          }
        }

        return result;
      };

      return descriptor;
    };
  }
}
