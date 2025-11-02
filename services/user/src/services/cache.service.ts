import { redis } from '../config/redis';
import { logger } from '../utils/logger';

export class CacheService {
  private readonly defaultTTL = 3600; // 1 hour

  async get<T>(key: string): Promise<T | null> {
    try {
      const data = await redis.get(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      logger.error(`Cache get error for key ${key}:`, error);
      return null;
    }
  }

  async set(key: string, value: any, ttl: number = this.defaultTTL): Promise<void> {
    try {
      await redis.setex(key, ttl, JSON.stringify(value));
    } catch (error) {
      logger.error(`Cache set error for key ${key}:`, error);
    }
  }

  async del(key: string): Promise<void> {
    try {
      await redis.del(key);
    } catch (error) {
      logger.error(`Cache delete error for key ${key}:`, error);
    }
  }

  async delPattern(pattern: string): Promise<void> {
    try {
      const keys = await redis.keys(pattern);
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } catch (error) {
      logger.error(`Cache delete pattern error for pattern ${pattern}:`, error);
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      const result = await redis.exists(key);
      return result === 1;
    } catch (error) {
      logger.error(`Cache exists error for key ${key}:`, error);
      return false;
    }
  }

  async expire(key: string, ttl: number): Promise<void> {
    try {
      await redis.expire(key, ttl);
    } catch (error) {
      logger.error(`Cache expire error for key ${key}:`, error);
    }
  }

  async increment(key: string, value: number = 1): Promise<number> {
    try {
      return await redis.incrby(key, value);
    } catch (error) {
      logger.error(`Cache increment error for key ${key}:`, error);
      return 0;
    }
  }

  async decrement(key: string, value: number = 1): Promise<number> {
    try {
      return await redis.decrby(key, value);
    } catch (error) {
      logger.error(`Cache decrement error for key ${key}:`, error);
      return 0;
    }
  }

  async cacheUser(userId: string, user: any): Promise<void> {
    await this.set(`user:${userId}`, user, 3600);
  }

  async getCachedUser(userId: string): Promise<any> {
    return this.get(`user:${userId}`);
  }

  async invalidateUser(userId: string): Promise<void> {
    await this.del(`user:${userId}`);
  }

  async cacheProfile(userId: string, profile: any): Promise<void> {
    await this.set(`profile:${userId}`, profile, 3600);
  }

  async getCachedProfile(userId: string): Promise<any> {
    return this.get(`profile:${userId}`);
  }

  async invalidateProfile(userId: string): Promise<void> {
    await this.del(`profile:${userId}`);
  }

  async cacheSearchResults(query: string, results: any): Promise<void> {
    await this.set(`search:${query}`, results, 1800);
  }

  async getCachedSearchResults(query: string): Promise<any> {
    return this.get(`search:${query}`);
  }

  async invalidateSearchCache(): Promise<void> {
    await this.delPattern('search:*');
  }
}

export const cacheService = new CacheService();
