import Redis from 'ioredis';
import { logger } from '../utils/logger';

const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
  db: parseInt(process.env.REDIS_DB || '3'),
  retryStrategy: (times: number) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
};

export const redis = new Redis(redisConfig);
export const redisPub = new Redis(redisConfig);
export const redisSub = new Redis(redisConfig);

redis.on('connect', () => {
  logger.info('Messaging service connected to Redis');
});

redis.on('error', (error) => {
  logger.error('Redis connection error:', error);
});

export const messageCache = {
  async cacheMessage(conversationId: string, message: any): Promise<void> {
    try {
      const key = `messages:${conversationId}`;
      await redis.lpush(key, JSON.stringify(message));
      await redis.ltrim(key, 0, 99);
      await redis.expire(key, 3600);
    } catch (error) {
      logger.error('Message cache error:', error);
    }
  },

  async getMessages(conversationId: string): Promise<any[]> {
    try {
      const key = `messages:${conversationId}`;
      const messages = await redis.lrange(key, 0, -1);
      return messages.map(msg => JSON.parse(msg));
    } catch (error) {
      logger.error('Get cached messages error:', error);
      return [];
    }
  },
};

export const presenceManager = {
  async setOnline(userId: string): Promise<void> {
    try {
      await redis.setex(`presence:${userId}`, 300, 'online');
      await redis.sadd('online_users', userId);
    } catch (error) {
      logger.error('Set online error:', error);
    }
  },

  async setOffline(userId: string): Promise<void> {
    try {
      await redis.del(`presence:${userId}`);
      await redis.srem('online_users', userId);
    } catch (error) {
      logger.error('Set offline error:', error);
    }
  },

  async isOnline(userId: string): Promise<boolean> {
    try {
      const exists = await redis.exists(`presence:${userId}`);
      return exists === 1;
    } catch (error) {
      logger.error('Check online error:', error);
      return false;
    }
  },
};
