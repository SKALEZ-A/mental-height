import { Request, Response, NextFunction } from 'express';
import { redisClient } from '../config/redis';
import { ApiError } from '../utils/errors';

interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
  keyGenerator?: (req: Request) => string;
}

const createRateLimiter = (options: RateLimitOptions) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const key = options.keyGenerator 
        ? options.keyGenerator(req)
        : `ratelimit:${req.ip}`;

      const current = await redisClient.incr(key);

      if (current === 1) {
        await redisClient.expire(key, Math.ceil(options.windowMs / 1000));
      }

      const ttl = await redisClient.ttl(key);

      res.setHeader('X-RateLimit-Limit', options.maxRequests);
      res.setHeader('X-RateLimit-Remaining', Math.max(0, options.maxRequests - current));
      res.setHeader('X-RateLimit-Reset', Date.now() + ttl * 1000);

      if (current > options.maxRequests) {
        throw new ApiError(429, 'Too many requests, please try again later');
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

export const rateLimiter = {
  standard: createRateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 100
  }),

  strict: createRateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 5
  }),

  auth: createRateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 10,
    keyGenerator: (req) => `auth:${req.ip}:${req.body.email || ''}`
  }),

  api: createRateLimiter({
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 60
  })
};
