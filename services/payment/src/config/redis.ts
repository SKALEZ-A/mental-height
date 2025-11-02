import Redis from 'ioredis';
import { logger } from '../utils/logger';

const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
  db: parseInt(process.env.REDIS_DB || '5'),
  retryStrategy: (times: number) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
};

export const redis = new Redis(redisConfig);

redis.on('connect', () => {
  logger.info('Payment service connected to Redis');
});

redis.on('error', (error) => {
  logger.error('Redis connection error:', error);
});

export const paymentLock = {
  async acquire(paymentId: string, ttl: number = 30): Promise<boolean> {
    try {
      const result = await redis.set(`lock:payment:${paymentId}`, '1', 'EX', ttl, 'NX');
      return result === 'OK';
    } catch (error) {
      logger.error('Payment lock acquire error:', error);
      return false;
    }
  },

  async release(paymentId: string): Promise<void> {
    try {
      await redis.del(`lock:payment:${paymentId}`);
    } catch (error) {
      logger.error('Payment lock release error:', error);
    }
  },
};

export const transactionCache = {
  async cache(transactionId: string, data: any, ttl: number = 3600): Promise<void> {
    try {
      await redis.setex(`transaction:${transactionId}`, ttl, JSON.stringify(data));
    } catch (error) {
      logger.error('Transaction cache error:', error);
    }
  },

  async get(transactionId: string): Promise<any> {
    try {
      const data = await redis.get(`transaction:${transactionId}`);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      logger.error('Transaction get error:', error);
      return null;
    }
  },
};
