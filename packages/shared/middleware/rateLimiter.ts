import { Request, Response, NextFunction } from 'express';
import Redis from 'ioredis';

interface RateLimiterOptions {
  windowMs: number;
  maxRequests: number;
  message?: string;
  keyGenerator?: (req: Request) => string;
}

export class RateLimiter {
  private redis: Redis;
  private options: RateLimiterOptions;

  constructor(redis: Redis, options: RateLimiterOptions) {
    this.redis = redis;
    this.options = {
      message: 'Too many requests, please try again later',
      keyGenerator: (req) => req.ip || 'unknown',
      ...options,
    };
  }

  middleware() {
    return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const key = `rate_limit:${this.options.keyGenerator!(req)}`;
        const current = await this.redis.incr(key);

        if (current === 1) {
          await this.redis.expire(key, Math.ceil(this.options.windowMs / 1000));
        }

        const ttl = await this.redis.ttl(key);

        res.setHeader('X-RateLimit-Limit', this.options.maxRequests.toString());
        res.setHeader('X-RateLimit-Remaining', Math.max(0, this.options.maxRequests - current).toString());
        res.setHeader('X-RateLimit-Reset', (Date.now() + ttl * 1000).toString());

        if (current > this.options.maxRequests) {
          res.status(429).json({
            success: false,
            error: {
              message: this.options.message,
              retryAfter: ttl,
            },
          });
          return;
        }

        next();
      } catch (error) {
        next(error);
      }
    };
  }
}

export const createRateLimiter = (redis: Redis, options: RateLimiterOptions) => {
  return new RateLimiter(redis, options);
};
