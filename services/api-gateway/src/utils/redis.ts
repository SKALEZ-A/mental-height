import { createClient, RedisClientType } from 'redis';
import { config } from '../config';
import { logger } from './logger';

export class RedisClient {
  private client: RedisClientType | null = null;
  private isConnected: boolean = false;

  constructor() {
    this.connect();
  }

  private async connect(): Promise<void> {
    try {
      this.client = createClient({
        socket: {
          host: config.redis.host,
          port: config.redis.port,
        },
        password: config.redis.password,
        database: config.redis.db,
      });

      this.client.on('error', (err) => {
        logger.error('Redis Client Error:', err);
        this.isConnected = false;
      });

      this.client.on('connect', () => {
        logger.info('Redis Client Connected');
        this.isConnected = true;
      });

      this.client.on('disconnect', () => {
        logger.warn('Redis Client Disconnected');
        this.isConnected = false;
      });

      await this.client.connect();
    } catch (error) {
      logger.error('Failed to connect to Redis:', error);
      this.isConnected = false;
    }
  }

  public async get(key: string): Promise<string | null> {
    if (!this.client || !this.isConnected) {
      logger.warn('Redis not connected, skipping get operation');
      return null;
    }

    try {
      return await this.client.get(key);
    } catch (error) {
      logger.error('Redis get error:', error);
      return null;
    }
  }

  public async set(key: string, value: string, ttl?: number): Promise<void> {
    if (!this.client || !this.isConnected) {
      logger.warn('Redis not connected, skipping set operation');
      return;
    }

    try {
      if (ttl) {
        await this.client.setEx(key, ttl, value);
      } else {
        await this.client.set(key, value);
      }
    } catch (error) {
      logger.error('Redis set error:', error);
    }
  }

  public async setex(key: string, seconds: number, value: string): Promise<void> {
    return this.set(key, value, seconds);
  }

  public async del(...keys: string[]): Promise<void> {
    if (!this.client || !this.isConnected) {
      logger.warn('Redis not connected, skipping del operation');
      return;
    }

    try {
      await this.client.del(keys);
    } catch (error) {
      logger.error('Redis del error:', error);
    }
  }

  public async exists(key: string): Promise<boolean> {
    if (!this.client || !this.isConnected) {
      return false;
    }

    try {
      const result = await this.client.exists(key);
      return result === 1;
    } catch (error) {
      logger.error('Redis exists error:', error);
      return false;
    }
  }

  public async keys(pattern: string): Promise<string[]> {
    if (!this.client || !this.isConnected) {
      return [];
    }

    try {
      return await this.client.keys(pattern);
    } catch (error) {
      logger.error('Redis keys error:', error);
      return [];
    }
  }

  public async incr(key: string): Promise<number> {
    if (!this.client || !this.isConnected) {
      return 0;
    }

    try {
      return await this.client.incr(key);
    } catch (error) {
      logger.error('Redis incr error:', error);
      return 0;
    }
  }

  public async decr(key: string): Promise<number> {
    if (!this.client || !this.isConnected) {
      return 0;
    }

    try {
      return await this.client.decr(key);
    } catch (error) {
      logger.error('Redis decr error:', error);
      return 0;
    }
  }

  public async expire(key: string, seconds: number): Promise<void> {
    if (!this.client || !this.isConnected) {
      return;
    }

    try {
      await this.client.expire(key, seconds);
    } catch (error) {
      logger.error('Redis expire error:', error);
    }
  }

  public async ttl(key: string): Promise<number> {
    if (!this.client || !this.isConnected) {
      return -1;
    }

    try {
      return await this.client.ttl(key);
    } catch (error) {
      logger.error('Redis ttl error:', error);
      return -1;
    }
  }

  public async hset(key: string, field: string, value: string): Promise<void> {
    if (!this.client || !this.isConnected) {
      return;
    }

    try {
      await this.client.hSet(key, field, value);
    } catch (error) {
      logger.error('Redis hset error:', error);
    }
  }

  public async hget(key: string, field: string): Promise<string | null> {
    if (!this.client || !this.isConnected) {
      return null;
    }

    try {
      return await this.client.hGet(key, field);
    } catch (error) {
      logger.error('Redis hget error:', error);
      return null;
    }
  }

  public async hgetall(key: string): Promise<Record<string, string>> {
    if (!this.client || !this.isConnected) {
      return {};
    }

    try {
      return await this.client.hGetAll(key);
    } catch (error) {
      logger.error('Redis hgetall error:', error);
      return {};
    }
  }

  public async hdel(key: string, ...fields: string[]): Promise<void> {
    if (!this.client || !this.isConnected) {
      return;
    }

    try {
      await this.client.hDel(key, fields);
    } catch (error) {
      logger.error('Redis hdel error:', error);
    }
  }

  public async lpush(key: string, ...values: string[]): Promise<void> {
    if (!this.client || !this.isConnected) {
      return;
    }

    try {
      await this.client.lPush(key, values);
    } catch (error) {
      logger.error('Redis lpush error:', error);
    }
  }

  public async rpush(key: string, ...values: string[]): Promise<void> {
    if (!this.client || !this.isConnected) {
      return;
    }

    try {
      await this.client.rPush(key, values);
    } catch (error) {
      logger.error('Redis rpush error:', error);
    }
  }

  public async lpop(key: string): Promise<string | null> {
    if (!this.client || !this.isConnected) {
      return null;
    }

    try {
      return await this.client.lPop(key);
    } catch (error) {
      logger.error('Redis lpop error:', error);
      return null;
    }
  }

  public async rpop(key: string): Promise<string | null> {
    if (!this.client || !this.isConnected) {
      return null;
    }

    try {
      return await this.client.rPop(key);
    } catch (error) {
      logger.error('Redis rpop error:', error);
      return null;
    }
  }

  public async lrange(key: string, start: number, stop: number): Promise<string[]> {
    if (!this.client || !this.isConnected) {
      return [];
    }

    try {
      return await this.client.lRange(key, start, stop);
    } catch (error) {
      logger.error('Redis lrange error:', error);
      return [];
    }
  }

  public async sadd(key: string, ...members: string[]): Promise<void> {
    if (!this.client || !this.isConnected) {
      return;
    }

    try {
      await this.client.sAdd(key, members);
    } catch (error) {
      logger.error('Redis sadd error:', error);
    }
  }

  public async smembers(key: string): Promise<string[]> {
    if (!this.client || !this.isConnected) {
      return [];
    }

    try {
      return await this.client.sMembers(key);
    } catch (error) {
      logger.error('Redis smembers error:', error);
      return [];
    }
  }

  public async sismember(key: string, member: string): Promise<boolean> {
    if (!this.client || !this.isConnected) {
      return false;
    }

    try {
      return await this.client.sIsMember(key, member);
    } catch (error) {
      logger.error('Redis sismember error:', error);
      return false;
    }
  }

  public async srem(key: string, ...members: string[]): Promise<void> {
    if (!this.client || !this.isConnected) {
      return;
    }

    try {
      await this.client.sRem(key, members);
    } catch (error) {
      logger.error('Redis srem error:', error);
    }
  }

  public async flushdb(): Promise<void> {
    if (!this.client || !this.isConnected) {
      return;
    }

    try {
      await this.client.flushDb();
    } catch (error) {
      logger.error('Redis flushdb error:', error);
    }
  }

  public async disconnect(): Promise<void> {
    if (this.client && this.isConnected) {
      await this.client.disconnect();
      this.isConnected = false;
      logger.info('Redis Client Disconnected');
    }
  }

  public getConnectionStatus(): boolean {
    return this.isConnected;
  }
}
