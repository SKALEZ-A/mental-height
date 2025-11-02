import Redis from 'ioredis';
import { logger } from '../utils/logger';

const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
  db: parseInt(process.env.REDIS_DB || '2'),
  retryStrategy: (times: number) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
  lazyConnect: false,
};

export const redis = new Redis(redisConfig);

redis.on('connect', () => {
  logger.info('Auth service connected to Redis');
});

redis.on('error', (error) => {
  logger.error('Redis connection error:', error);
});

export const sessionStore = {
  async set(sessionId: string, data: any, ttl: number = 86400): Promise<void> {
    try {
      await redis.setex(`session:${sessionId}`, ttl, JSON.stringify(data));
    } catch (error) {
      logger.error('Session store error:', error);
      throw error;
    }
  },

  async get(sessionId: string): Promise<any> {
    try {
      const data = await redis.get(`session:${sessionId}`);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      logger.error('Session get error:', error);
      return null;
    }
  },

  async delete(sessionId: string): Promise<void> {
    try {
      await redis.del(`session:${sessionId}`);
    } catch (error) {
      logger.error('Session delete error:', error);
    }
  },

  async extend(sessionId: string, ttl: number = 86400): Promise<void> {
    try {
      await redis.expire(`session:${sessionId}`, ttl);
    } catch (error) {
      logger.error('Session extend error:', error);
    }
  },
};

export const tokenBlacklist = {
  async add(token: string, ttl: number): Promise<void> {
    try {
      await redis.setex(`blacklist:${token}`, ttl, '1');
    } catch (error) {
      logger.error('Token blacklist add error:', error);
    }
  },

  async check(token: string): Promise<boolean> {
    try {
      const exists = await redis.exists(`blacklist:${token}`);
      return exists === 1;
    } catch (error) {
      logger.error('Token blacklist check error:', error);
      return false;
    }
  },
};
