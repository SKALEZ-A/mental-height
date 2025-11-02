import Redis from 'ioredis';
import { logger } from '../utils/logger';

const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
  db: parseInt(process.env.REDIS_DB || '4'),
  retryStrategy: (times: number) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
};

export const redis = new Redis(redisConfig);

redis.on('connect', () => {
  logger.info('Notification service connected to Redis');
});

redis.on('error', (error) => {
  logger.error('Redis connection error:', error);
});

export const notificationQueue = {
  async enqueue(notification: any): Promise<void> {
    try {
      await redis.lpush('notification_queue', JSON.stringify(notification));
    } catch (error) {
      logger.error('Notification enqueue error:', error);
    }
  },

  async dequeue(): Promise<any> {
    try {
      const data = await redis.rpop('notification_queue');
      return data ? JSON.parse(data) : null;
    } catch (error) {
      logger.error('Notification dequeue error:', error);
      return null;
    }
  },

  async getQueueLength(): Promise<number> {
    try {
      return await redis.llen('notification_queue');
    } catch (error) {
      logger.error('Get queue length error:', error);
      return 0;
    }
  },
};
