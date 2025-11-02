import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { redisClient } from '../config/redis';
import { ApiError } from '../utils/errors';

interface TokenPayload {
  userId: string;
  type: 'access' | 'refresh' | 'temp';
  iat?: number;
  exp?: number;
}

export class TokenService {
  private accessTokenSecret: string;
  private refreshTokenSecret: string;
  private accessTokenExpiry: string;
  private refreshTokenExpiry: string;

  constructor() {
    this.accessTokenSecret = process.env.ACCESS_TOKEN_SECRET || 'access-secret';
    this.refreshTokenSecret = process.env.REFRESH_TOKEN_SECRET || 'refresh-secret';
    this.accessTokenExpiry = process.env.ACCESS_TOKEN_EXPIRY || '15m';
    this.refreshTokenExpiry = process.env.REFRESH_TOKEN_EXPIRY || '7d';
  }

  async generateTokens(userId: string, rememberMe: boolean = false) {
    const accessToken = this.generateAccessToken(userId);
    const refreshToken = this.generateRefreshToken(userId);

    const refreshExpiry = rememberMe ? 30 * 24 * 60 * 60 : 7 * 24 * 60 * 60; // 30 days or 7 days

    await redisClient.setEx(
      `refresh:${userId}:${refreshToken}`,
      refreshExpiry,
      JSON.stringify({ userId, createdAt: new Date().toISOString() })
    );

    return {
      accessToken,
      refreshToken,
      expiresIn: this.accessTokenExpiry
    };
  }

  generateAccessToken(userId: string): string {
    return jwt.sign(
      { userId, type: 'access' } as TokenPayload,
      this.accessTokenSecret,
      { expiresIn: this.accessTokenExpiry }
    );
  }

  generateRefreshToken(userId: string): string {
    return jwt.sign(
      { userId, type: 'refresh' } as TokenPayload,
      this.refreshTokenSecret,
      { expiresIn: this.refreshTokenExpiry }
    );
  }

  async generateTempToken(userId: string): Promise<string> {
    const tempToken = crypto.randomBytes(32).toString('hex');
    
    await redisClient.setEx(
      `temp:${tempToken}`,
      300, // 5 minutes
      userId
    );

    return tempToken;
  }

  async verifyAccessToken(token: string): Promise<TokenPayload> {
    try {
      const payload = jwt.verify(token, this.accessTokenSecret) as TokenPayload;
      
      if (payload.type !== 'access') {
        throw new ApiError(401, 'Invalid token type');
      }

      const isRevoked = await this.isTokenRevoked(token);
      if (isRevoked) {
        throw new ApiError(401, 'Token has been revoked');
      }

      return payload;
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        throw new ApiError(401, 'Invalid token');
      }
      if (error instanceof jwt.TokenExpiredError) {
        throw new ApiError(401, 'Token expired');
      }
      throw error;
    }
  }

  async verifyRefreshToken(token: string): Promise<TokenPayload> {
    try {
      const payload = jwt.verify(token, this.refreshTokenSecret) as TokenPayload;
      
      if (payload.type !== 'refresh') {
        throw new ApiError(401, 'Invalid token type');
      }

      const storedToken = await redisClient.get(`refresh:${payload.userId}:${token}`);
      if (!storedToken) {
        throw new ApiError(401, 'Refresh token not found or expired');
      }

      return payload;
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        throw new ApiError(401, 'Invalid refresh token');
      }
      if (error instanceof jwt.TokenExpiredError) {
        throw new ApiError(401, 'Refresh token expired');
      }
      throw error;
    }
  }

  async verifyTempToken(token: string): Promise<string> {
    const userId = await redisClient.get(`temp:${token}`);
    
    if (!userId) {
      throw new ApiError(401, 'Invalid or expired temporary token');
    }

    return userId;
  }

  async refreshAccessToken(refreshToken: string) {
    const payload = await this.verifyRefreshToken(refreshToken);
    
    const newAccessToken = this.generateAccessToken(payload.userId);

    return {
      accessToken: newAccessToken,
      expiresIn: this.accessTokenExpiry
    };
  }

  async revokeToken(token: string) {
    try {
      const payload = jwt.decode(token) as TokenPayload;
      
      if (!payload || !payload.exp) {
        return;
      }

      const ttl = payload.exp - Math.floor(Date.now() / 1000);
      
      if (ttl > 0) {
        await redisClient.setEx(`revoked:${token}`, ttl, '1');
      }
    } catch (error) {
      // Ignore errors when revoking
    }
  }

  async revokeRefreshToken(userId: string, refreshToken: string) {
    await redisClient.del(`refresh:${userId}:${refreshToken}`);
  }

  async revokeAllUserTokens(userId: string) {
    const keys = await redisClient.keys(`refresh:${userId}:*`);
    
    if (keys.length > 0) {
      await redisClient.del(keys);
    }
  }

  async isTokenRevoked(token: string): Promise<boolean> {
    const revoked = await redisClient.get(`revoked:${token}`);
    return revoked === '1';
  }

  decodeToken(token: string): TokenPayload | null {
    try {
      return jwt.decode(token) as TokenPayload;
    } catch {
      return null;
    }
  }
}
