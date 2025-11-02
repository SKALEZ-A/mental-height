import { Redis } from 'ioredis';
import { logger } from '../utils/logger';

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

export class CacheService {
  private readonly DEFAULT_TTL = 3600; // 1 hour
  private readonly KEY_PREFIX = 'cache:';

  async get<T>(key: string): Promise<T | null> {
    try {
      const data = await redis.get(this.getKey(key));
      if (!data) return null;
      return JSON.parse(data) as T;
    } catch (error) {
      logger.error('Cache get error:', error);
      return null;
    }
  }

  async set(key: string, value: any, ttl: number = this.DEFAULT_TTL): Promise<void> {
    try {
      await redis.setex(this.getKey(key), ttl, JSON.stringify(value));
    } catch (error) {
      logger.error('Cache set error:', error);
    }
  }

  async del(key: string): Promise<void> {
    try {
      await redis.del(this.getKey(key));
    } catch (error) {
      logger.error('Cache delete error:', error);
    }
  }

  async delPattern(pattern: string): Promise<void> {
    try {
      const keys = await redis.keys(this.getKey(pattern));
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } catch (error) {
      logger.error('Cache delete pattern error:', error);
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      const result = await redis.exists(this.getKey(key));
      return result === 1;
    } catch (error) {
      logger.error('Cache exists error:', error);
      return false;
    }
  }

  async increment(key: string, amount: number = 1): Promise<number> {
    try {
      return await redis.incrby(this.getKey(key), amount);
    } catch (error) {
      logger.error('Cache increment error:', error);
      return 0;
    }
  }

  async decrement(key: string, amount: number = 1): Promise<number> {
    try {
      return await redis.decrby(this.getKey(key), amount);
    } catch (error) {
      logger.error('Cache decrement error:', error);
      return 0;
    }
  }

  async getOrSet<T>(
    key: string,
    factory: () => Promise<T>,
    ttl: number = this.DEFAULT_TTL
  ): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null) {
      return cached;
    }

    const value = await factory();
    await this.set(key, value, ttl);
    return value;
  }

  async mget<T>(keys: string[]): Promise<(T | null)[]> {
    try {
      const prefixedKeys = keys.map(k => this.getKey(k));
      const values = await redis.mget(...prefixedKeys);
      return values.map(v => v ? JSON.parse(v) as T : null);
    } catch (error) {
      logger.error('Cache mget error:', error);
      return keys.map(() => null);
    }
  }

  async mset(entries: Array<{ key: string; value: any; ttl?: number }>): Promise<void> {
    try {
      const pipeline = redis.pipeline();
      entries.forEach(({ key, value, ttl }) => {
        const prefixedKey = this.getKey(key);
        if (ttl) {
          pipeline.setex(prefixedKey, ttl, JSON.stringify(value));
        } else {
          pipeline.set(prefixedKey, JSON.stringify(value));
        }
      });
      await pipeline.exec();
    } catch (error) {
      logger.error('Cache mset error:', error);
    }
  }

  async expire(key: string, ttl: number): Promise<void> {
    try {
      await redis.expire(this.getKey(key), ttl);
    } catch (error) {
      logger.error('Cache expire error:', error);
    }
  }

  async ttl(key: string): Promise<number> {
    try {
      return await redis.ttl(this.getKey(key));
    } catch (error) {
      logger.error('Cache ttl error:', error);
      return -1;
    }
  }

  async flush(): Promise<void> {
    try {
      const keys = await redis.keys(this.getKey('*'));
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } catch (error) {
      logger.error('Cache flush error:', error);
    }
  }

  async hget(key: string, field: string): Promise<string | null> {
    try {
      return await redis.hget(this.getKey(key), field);
    } catch (error) {
      logger.error('Cache hget error:', error);
      return null;
    }
  }

  async hset(key: string, field: string, value: string): Promise<void> {
    try {
      await redis.hset(this.getKey(key), field, value);
    } catch (error) {
      logger.error('Cache hset error:', error);
    }
  }

  async hgetall(key: string): Promise<Record<string, string>> {
    try {
      return await redis.hgetall(this.getKey(key));
    } catch (error) {
      logger.error('Cache hgetall error:', error);
      return {};
    }
  }

  async hdel(key: string, ...fields: string[]): Promise<void> {
    try {
      await redis.hdel(this.getKey(key), ...fields);
    } catch (error) {
      logger.error('Cache hdel error:', error);
    }
  }

  async lpush(key: string, ...values: string[]): Promise<void> {
    try {
      await redis.lpush(this.getKey(key), ...values);
    } catch (error) {
      logger.error('Cache lpush error:', error);
    }
  }

  async rpush(key: string, ...values: string[]): Promise<void> {
    try {
      await redis.rpush(this.getKey(key), ...values);
    } catch (error) {
      logger.error('Cache rpush error:', error);
    }
  }

  async lrange(key: string, start: number, stop: number): Promise<string[]> {
    try {
      return await redis.lrange(this.getKey(key), start, stop);
    } catch (error) {
      logger.error('Cache lrange error:', error);
      return [];
    }
  }

  async sadd(key: string, ...members: string[]): Promise<void> {
    try {
      await redis.sadd(this.getKey(key), ...members);
    } catch (error) {
      logger.error('Cache sadd error:', error);
    }
  }

  async smembers(key: string): Promise<string[]> {
    try {
      return await redis.smembers(this.getKey(key));
    } catch (error) {
      logger.error('Cache smembers error:', error);
      return [];
    }
  }

  async sismember(key: string, member: string): Promise<boolean> {
    try {
      const result = await redis.sismember(this.getKey(key), member);
      return result === 1;
    } catch (error) {
      logger.error('Cache sismember error:', error);
      return false;
    }
  }

  async zadd(key: string, score: number, member: string): Promise<void> {
    try {
      await redis.zadd(this.getKey(key), score, member);
    } catch (error) {
      logger.error('Cache zadd error:', error);
    }
  }

  async zrange(key: string, start: number, stop: number): Promise<string[]> {
    try {
      return await redis.zrange(this.getKey(key), start, stop);
    } catch (error) {
      logger.error('Cache zrange error:', error);
      return [];
    }
  }

  async zrangebyscore(key: string, min: number, max: number): Promise<string[]> {
    try {
      return await redis.zrangebyscore(this.getKey(key), min, max);
    } catch (error) {
      logger.error('Cache zrangebyscore error:', error);
      return [];
    }
  }

  private getKey(key: string): string {
    return `${this.KEY_PREFIX}${key}`;
  }

  async getStats(): Promise<{
    keys: number;
    memory: string;
    hits: number;
    misses: number;
  }> {
    try {
      const info = await redis.info('stats');
      const keys = await redis.dbsize();
      
      return {
        keys,
        memory: '0',
        hits: 0,
        misses: 0
      };
    } catch (error) {
      logger.error('Cache stats error:', error);
      return { keys: 0, memory: '0', hits: 0, misses: 0 };
    }
  }
}

export default new CacheService();
