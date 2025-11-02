import { createClient, RedisClientType } from 'redis';
import { logger } from '../utils/logger';

class RedisConfig {
  private client: RedisClientType | null = null;

  async connect(): Promise<void> {
    try {
      this.client = createClient({
        url: process.env.REDIS_URL || 'redis://localhost:6379',
        password: process.env.REDIS_PASSWORD,
      });

      this.client.on('error', (err) => logger.error(`Redis Error: ${err}`));
      this.client.on('connect', () => logger.info('Redis connected'));
      this.client.on('disconnect', () => logger.warn('Redis disconnected'));

      await this.client.connect();
    } catch (error) {
      logger.error(`Failed to connect to Redis: ${error}`);
      throw error;
    }
  }

  getClient(): RedisClientType {
    if (!this.client) {
      throw new Error('Redis client not initialized');
    }
    return this.client;
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.quit();
      this.client = null;
    }
  }
}

export const redisConfig = new RedisConfig();
