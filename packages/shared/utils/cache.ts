import { createClient, RedisClientType } from 'redis';

export class CacheManager {
  private client: RedisClientType | null = null;
  private defaultTTL: number = 3600;

  async connect(url?: string): Promise<void> {
    this.client = createClient({
      url: url || process.env.REDIS_URL || 'redis://localhost:6379'
    });

    this.client.on('error', (err) => console.error('Redis Client Error', err));
    await this.client.connect();
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.client) throw new Error('Cache client not connected');
    const value = await this.client.get(key);
    return value ? JSON.parse(value) : null;
  }

  async set(key: string, value: any, ttl?: number): Promise<void> {
    if (!this.client) throw new Error('Cache client not connected');
    const serialized = JSON.stringify(value);
    await this.client.setEx(key, ttl || this.defaultTTL, serialized);
  }

  async delete(key: string): Promise<void> {
    if (!this.client) throw new Error('Cache client not connected');
    await this.client.del(key);
  }

  async deletePattern(pattern: string): Promise<void> {
    if (!this.client) throw new Error('Cache client not connected');
    const keys = await this.client.keys(pattern);
    if (keys.length > 0) {
      await this.client.del(keys);
    }
  }

  async exists(key: string): Promise<boolean> {
    if (!this.client) throw new Error('Cache client not connected');
    const result = await this.client.exists(key);
    return result === 1;
  }

  async increment(key: string, amount: number = 1): Promise<number> {
    if (!this.client) throw new Error('Cache client not connected');
    return await this.client.incrBy(key, amount);
  }

  async decrement(key: string, amount: number = 1): Promise<number> {
    if (!this.client) throw new Error('Cache client not connected');
    return await this.client.decrBy(key, amount);
  }

  async expire(key: string, ttl: number): Promise<void> {
    if (!this.client) throw new Error('Cache client not connected');
    await this.client.expire(key, ttl);
  }

  async ttl(key: string): Promise<number> {
    if (!this.client) throw new Error('Cache client not connected');
    return await this.client.ttl(key);
  }

  async flush(): Promise<void> {
    if (!this.client) throw new Error('Cache client not connected');
    await this.client.flushAll();
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.quit();
      this.client = null;
    }
  }
}

export const cacheManager = new CacheManager();
