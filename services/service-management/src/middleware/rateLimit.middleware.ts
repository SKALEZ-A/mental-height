import { Request, Response, NextFunction } from 'express';
import { Redis } from 'ioredis';
import { RateLimitError } from '../utils/errors';
import { logger } from '../utils/logger';

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
  keyGenerator?: (req: Request) => string;
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
}

export const rateLimit = (options: RateLimitOptions) => {
  const {
    windowMs,
    maxRequests,
    keyGenerator = defaultKeyGenerator,
    skipSuccessfulRequests = false,
    skipFailedRequests = false
  } = options;

  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const key = `ratelimit:${keyGenerator(req)}`;
      const current = await redis.incr(key);

      if (current === 1) {
        await redis.pexpire(key, windowMs);
      }

      const ttl = await redis.pttl(key);
      const remaining = Math.max(0, maxRequests - current);

      res.setHeader('X-RateLimit-Limit', maxRequests.toString());
      res.setHeader('X-RateLimit-Remaining', remaining.toString());
      res.setHeader('X-RateLimit-Reset', new Date(Date.now() + ttl).toISOString());

      if (current > maxRequests) {
        const retryAfter = Math.ceil(ttl / 1000);
        res.setHeader('Retry-After', retryAfter.toString());
        
        logger.warn(`Rate limit exceeded for ${key}`);
        throw new RateLimitError('Too many requests', retryAfter);
      }

      // Handle skip options
      if (skipSuccessfulRequests || skipFailedRequests) {
        const originalSend = res.send;
        res.send = function (data: any) {
          const statusCode = res.statusCode;
          const shouldSkip =
            (skipSuccessfulRequests && statusCode < 400) ||
            (skipFailedRequests && statusCode >= 400);

          if (shouldSkip) {
            redis.decr(key).catch(err => logger.error('Error decrementing rate limit:', err));
          }

          return originalSend.call(this, data);
        };
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

export const strictRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 100
});

export const apiRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 60
});

export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 5,
  skipSuccessfulRequests: true
});

export const uploadRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  maxRequests: 10
});

function defaultKeyGenerator(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

export const userBasedRateLimit = (options: Omit<RateLimitOptions, 'keyGenerator'>) => {
  return rateLimit({
    ...options,
    keyGenerator: (req: Request) => {
      const user = (req as any).user;
      return user ? `user:${user.id}` : `ip:${req.ip}`;
    }
  });
};

export const endpointRateLimit = (options: Omit<RateLimitOptions, 'keyGenerator'>) => {
  return rateLimit({
    ...options,
    keyGenerator: (req: Request) => {
      const user = (req as any).user;
      const userId = user ? user.id : req.ip;
      return `${userId}:${req.path}`;
    }
  });
};

export const dynamicRateLimit = (
  getRateLimitConfig: (req: Request) => { windowMs: number; maxRequests: number }
) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const config = getRateLimitConfig(req);
    return rateLimit(config)(req, res, next);
  };
};

export const slidingWindowRateLimit = (options: RateLimitOptions) => {
  const { windowMs, maxRequests, keyGenerator = defaultKeyGenerator } = options;

  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const key = `ratelimit:sliding:${keyGenerator(req)}`;
      const now = Date.now();
      const windowStart = now - windowMs;

      // Remove old entries
      await redis.zremrangebyscore(key, 0, windowStart);

      // Count requests in window
      const count = await redis.zcard(key);

      if (count >= maxRequests) {
        const oldestEntry = await redis.zrange(key, 0, 0, 'WITHSCORES');
        const retryAfter = oldestEntry.length > 0
          ? Math.ceil((parseInt(oldestEntry[1]) + windowMs - now) / 1000)
          : Math.ceil(windowMs / 1000);

        res.setHeader('Retry-After', retryAfter.toString());
        throw new RateLimitError('Too many requests', retryAfter);
      }

      // Add current request
      await redis.zadd(key, now, `${now}-${Math.random()}`);
      await redis.pexpire(key, windowMs);

      const remaining = Math.max(0, maxRequests - count - 1);
      res.setHeader('X-RateLimit-Limit', maxRequests.toString());
      res.setHeader('X-RateLimit-Remaining', remaining.toString());

      next();
    } catch (error) {
      next(error);
    }
  };
};

export const tokenBucketRateLimit = (options: {
  capacity: number;
  refillRate: number;
  refillInterval: number;
  keyGenerator?: (req: Request) => string;
}) => {
  const { capacity, refillRate, refillInterval, keyGenerator = defaultKeyGenerator } = options;

  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const key = `ratelimit:bucket:${keyGenerator(req)}`;
      const now = Date.now();

      const bucket = await redis.hgetall(key);
      let tokens = parseFloat(bucket.tokens || capacity.toString());
      let lastRefill = parseInt(bucket.lastRefill || now.toString());

      // Refill tokens
      const timePassed = now - lastRefill;
      const refills = Math.floor(timePassed / refillInterval);
      if (refills > 0) {
        tokens = Math.min(capacity, tokens + refills * refillRate);
        lastRefill = now;
      }

      if (tokens < 1) {
        const waitTime = Math.ceil((refillInterval - (now - lastRefill)) / 1000);
        res.setHeader('Retry-After', waitTime.toString());
        throw new RateLimitError('Rate limit exceeded', waitTime);
      }

      // Consume token
      tokens -= 1;

      await redis.hset(key, 'tokens', tokens.toString(), 'lastRefill', lastRefill.toString());
      await redis.expire(key, Math.ceil(refillInterval * capacity / refillRate / 1000));

      res.setHeader('X-RateLimit-Limit', capacity.toString());
      res.setHeader('X-RateLimit-Remaining', Math.floor(tokens).toString());

      next();
    } catch (error) {
      next(error);
    }
  };
};
