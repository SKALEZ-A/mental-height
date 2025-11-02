import { getRedis } from '../config/redis';
import { logger } from '../utils/logger';
import { AppError } from '../utils/errors';
import crypto from 'crypto';

interface SessionData {
  userId: string;
  email: string;
  role: string;
  deviceId?: string;
  ipAddress?: string;
  userAgent?: string;
  createdAt: number;
  lastActivity: number;
}

export class SessionService {
  private redis = getRedis();
  private readonly SESSION_PREFIX = 'session:';
  private readonly USER_SESSIONS_PREFIX = 'user:sessions:';
  private readonly SESSION_TTL = 7 * 24 * 60 * 60; // 7 days

  async createSession(
    userId: string,
    email: string,
    role: string,
    metadata?: {
      deviceId?: string;
      ipAddress?: string;
      userAgent?: string;
    }
  ): Promise<string> {
    try {
      const sessionId = crypto.randomBytes(32).toString('hex');
      const now = Date.now();

      const sessionData: SessionData = {
        userId,
        email,
        role,
        deviceId: metadata?.deviceId,
        ipAddress: metadata?.ipAddress,
        userAgent: metadata?.userAgent,
        createdAt: now,
        lastActivity: now,
      };

      await this.redis.setex(
        `${this.SESSION_PREFIX}${sessionId}`,
        this.SESSION_TTL,
        JSON.stringify(sessionData)
      );

      await this.redis.sadd(`${this.USER_SESSIONS_PREFIX}${userId}`, sessionId);
      await this.redis.expire(`${this.USER_SESSIONS_PREFIX}${userId}`, this.SESSION_TTL);

      logger.info(`Session created for user ${userId}`);
      return sessionId;
    } catch (error) {
      logger.error('Error creating session:', error);
      throw new AppError('Failed to create session', 500, 'SESSION_CREATE_ERROR');
    }
  }

  async getSession(sessionId: string): Promise<SessionData | null> {
    try {
      const data = await this.redis.get(`${this.SESSION_PREFIX}${sessionId}`);
      if (!data) return null;

      const sessionData: SessionData = JSON.parse(data);
      
      // Update last activity
      sessionData.lastActivity = Date.now();
      await this.redis.setex(
        `${this.SESSION_PREFIX}${sessionId}`,
        this.SESSION_TTL,
        JSON.stringify(sessionData)
      );

      return sessionData;
    } catch (error) {
      logger.error('Error getting session:', error);
      return null;
    }
  }

  async deleteSession(sessionId: string): Promise<void> {
    try {
      const sessionData = await this.getSession(sessionId);
      if (sessionData) {
        await this.redis.srem(
          `${this.USER_SESSIONS_PREFIX}${sessionData.userId}`,
          sessionId
        );
      }

      await this.redis.del(`${this.SESSION_PREFIX}${sessionId}`);
      logger.info(`Session ${sessionId} deleted`);
    } catch (error) {
      logger.error('Error deleting session:', error);
      throw new AppError('Failed to delete session', 500, 'SESSION_DELETE_ERROR');
    }
  }

  async deleteAllUserSessions(userId: string): Promise<void> {
    try {
      const sessionIds = await this.redis.smembers(`${this.USER_SESSIONS_PREFIX}${userId}`);
      
      if (sessionIds.length > 0) {
        const pipeline = this.redis.pipeline();
        sessionIds.forEach(sessionId => {
          pipeline.del(`${this.SESSION_PREFIX}${sessionId}`);
        });
        await pipeline.exec();
      }

      await this.redis.del(`${this.USER_SESSIONS_PREFIX}${userId}`);
      logger.info(`All sessions deleted for user ${userId}`);
    } catch (error) {
      logger.error('Error deleting user sessions:', error);
      throw new AppError('Failed to delete user sessions', 500, 'USER_SESSIONS_DELETE_ERROR');
    }
  }

  async getUserSessions(userId: string): Promise<SessionData[]> {
    try {
      const sessionIds = await this.redis.smembers(`${this.USER_SESSIONS_PREFIX}${userId}`);
      const sessions: SessionData[] = [];

      for (const sessionId of sessionIds) {
        const data = await this.redis.get(`${this.SESSION_PREFIX}${sessionId}`);
        if (data) {
          sessions.push(JSON.parse(data));
        }
      }

      return sessions;
    } catch (error) {
      logger.error('Error getting user sessions:', error);
      return [];
    }
  }

  async extendSession(sessionId: string): Promise<void> {
    try {
      const ttl = await this.redis.ttl(`${this.SESSION_PREFIX}${sessionId}`);
      if (ttl > 0) {
        await this.redis.expire(`${this.SESSION_PREFIX}${sessionId}`, this.SESSION_TTL);
      }
    } catch (error) {
      logger.error('Error extending session:', error);
    }
  }
}

export default new SessionService();
