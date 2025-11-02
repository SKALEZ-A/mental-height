import { Request, Response, NextFunction } from 'express';
import { RedisClient } from '../utils/redis';
import { logger } from '../utils/logger';
import { config } from '../config';
import crypto from 'crypto';

interface CacheOptions {
  ttl?: number;
  keyPrefix?: string;
  varyBy?: string[];
  excludeMethods?: string[];
  excludePaths?: RegExp[];
  cacheControl?: string;
}

class CacheManager {
  private redis: RedisClient;
  private defaultTTL: number;
  private enabled: boolean;

  constructor() {
    this.redis = new RedisClient();
    this.defaultTTL = config.cache.ttl;
    this.enabled = config.cache.enabled;
  }

  private generateCacheKey(req: Request, options: CacheOptions): string {
    const parts: string[] = [
      options.keyPrefix || 'cache',
      req.method,
      req.path,
    ];

    // Add query parameters
    if (Object.keys(req.query).length > 0) {
      const sortedQuery = Object.keys(req.query)
        .sort()
        .map(key => `${key}=${req.query[key]}`)
        .join('&');
      parts.push(sortedQuery);
    }

    // Add vary-by headers
    if (options.varyBy) {
      options.varyBy.forEach(header => {
        const value = req.get(header);
        if (value) {
          parts.push(`${header}:${value}`);
        }
      });
    }

    // Add user ID if authenticated
    if (req.user) {
      parts.push(`user:${req.user.id}`);
    }

    const keyString = parts.join(':');
    return crypto.createHash('md5').update(keyString).digest('hex');
  }

  private shouldCache(req: Request, options: CacheOptions): boolean {
    if (!this.enabled) return false;

    // Don't cache excluded methods
    if (options.excludeMethods?.includes(req.method)) {
      return false;
    }

    // Don't cache excluded paths
    if (options.excludePaths?.some(pattern => pattern.test(req.path))) {
      return false;
    }

    // Only cache GET and HEAD requests by default
    if (!['GET', 'HEAD'].includes(req.method)) {
      return false;
    }

    return true;
  }

  public async get(key: string): Promise<any | null> {
    try {
      const cached = await this.redis.get(key);
      if (cached) {
        return JSON.parse(cached);
      }
      return null;
    } catch (error) {
      logger.error('Cache get error:', error);
      return null;
    }
  }

  public async set(key: string, value: any, ttl?: number): Promise<void> {
    try {
      const serialized = JSON.stringify(value);
      await this.redis.setex(key, ttl || this.defaultTTL, serialized);
    } catch (error) {
      logger.error('Cache set error:', error);
    }
  }

  public async delete(key: string): Promise<void> {
    try {
      await this.redis.del(key);
    } catch (error) {
      logger.error('Cache delete error:', error);
    }
  }

  public async deletePattern(pattern: string): Promise<void> {
    try {
      const keys = await this.redis.keys(pattern);
      if (keys.length > 0) {
        await this.redis.del(...keys);
      }
    } catch (error) {
      logger.error('Cache delete pattern error:', error);
    }
  }

  public async clear(): Promise<void> {
    try {
      await this.redis.flushdb();
      logger.info('Cache cleared');
    } catch (error) {
      logger.error('Cache clear error:', error);
    }
  }

  public middleware(options: CacheOptions = {}) {
    return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      if (!this.shouldCache(req, options)) {
        next();
        return;
      }

      const cacheKey = this.generateCacheKey(req, options);

      try {
        // Try to get from cache
        const cached = await this.get(cacheKey);

        if (cached) {
          logger.debug(`Cache hit for ${req.path}`);
          res.set('X-Cache', 'HIT');
          res.set('X-Cache-Key', cacheKey);
          
          if (cached.headers) {
            Object.entries(cached.headers).forEach(([key, value]) => {
              res.set(key, value as string);
            });
          }

          res.status(cached.status || 200).json(cached.body);
          return;
        }

        logger.debug(`Cache miss for ${req.path}`);
        res.set('X-Cache', 'MISS');
        res.set('X-Cache-Key', cacheKey);

        // Store original send function
        const originalSend = res.send;
        const originalJson = res.json;

        // Override send to cache response
        res.send = function (body: any): Response {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            const cacheData = {
              status: res.statusCode,
              headers: res.getHeaders(),
              body: body,
              timestamp: Date.now(),
            };

            cacheManager.set(cacheKey, cacheData, options.ttl).catch(err => {
              logger.error('Failed to cache response:', err);
            });
          }

          return originalSend.call(this, body);
        };

        res.json = function (body: any): Response {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            const cacheData = {
              status: res.statusCode,
              headers: res.getHeaders(),
              body: body,
              timestamp: Date.now(),
            };

            cacheManager.set(cacheKey, cacheData, options.ttl).catch(err => {
              logger.error('Failed to cache response:', err);
            });
          }

          return originalJson.call(this, body);
        };

        next();
      } catch (error) {
        logger.error('Cache middleware error:', error);
        next();
      }
    };
  }
}

const cacheManager = new CacheManager();

export const cacheMiddleware = cacheManager.middleware({
  ttl: 300,
  varyBy: ['Accept-Language', 'Accept-Encoding'],
  excludeMethods: ['POST', 'PUT', 'DELETE', 'PATCH'],
  excludePaths: [/\/admin/, /\/auth/],
});

export const invalidateCache = async (pattern: string): Promise<void> => {
  await cacheManager.deletePattern(pattern);
};

export const clearCache = async (): Promise<void> => {
  await cacheManager.clear();
};

export { CacheManager, cacheManager };
