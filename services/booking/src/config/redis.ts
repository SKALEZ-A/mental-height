import Redis from 'ioredis';
import { logger } from '../utils/logger';

const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
  db: parseInt(process.env.REDIS_DB || '6'),
  retryStrategy: (times: number) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
};

export const redis = new Redis(redisConfig);

redis.on('connect', () => {
  logger.info('Booking service connected to Redis');
});

redis.on('error', (error) => {
  logger.error('Redis connection error:', error);
});

export const bookingLock = {
  async acquire(serviceId: string, timeSlot: string, ttl: number = 30): Promise<boolean> {
    try {
      const key = `lock:booking:${serviceId}:${timeSlot}`;
      const result = await redis.set(key, '1', 'EX', ttl, 'NX');
      return result === 'OK';
    } catch (error) {
      logger.error('Booking lock acquire error:', error);
      return false;
    }
  },

  async release(serviceId: string, timeSlot: string): Promise<void> {
    try {
      const key = `lock:booking:${serviceId}:${timeSlot}`;
      await redis.del(key);
    } catch (error) {
      logger.error('Booking lock release error:', error);
    }
  },
};

export const availabilityCache = {
  async cache(serviceId: string, date: string, slots: any[], ttl: number = 1800): Promise<void> {
    try {
      const key = `availability:${serviceId}:${date}`;
      await redis.setex(key, ttl, JSON.stringify(slots));
    } catch (error) {
      logger.error('Availability cache error:', error);
    }
  },

  async get(serviceId: string, date: string): Promise<any[]> {
    try {
      const key = `availability:${serviceId}:${date}`;
      const data = await redis.get(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      logger.error('Availability get error:', error);
      return null;
    }
  },

  async invalidate(serviceId: string, date: string): Promise<void> {
    try {
      const key = `availability:${serviceId}:${date}`;
      await redis.del(key);
    } catch (error) {
      logger.error('Availability invalidate error:', error);
    }
  },
};
