import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { Redis } from 'ioredis';
import { logger } from '../utils/logger';

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

export class SecurityService {
  private readonly MAX_LOGIN_ATTEMPTS = 5;
  private readonly LOCKOUT_DURATION = 15 * 60; // 15 minutes
  private readonly SUSPICIOUS_ACTIVITY_THRESHOLD = 10;

  async hashPassword(password: string): Promise<string> {
    const salt = await bcrypt.genSalt(12);
    return bcrypt.hash(password, salt);
  }

  async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  generateSecureToken(length: number = 32): string {
    return crypto.randomBytes(length).toString('hex');
  }

  generateOTP(length: number = 6): string {
    const digits = '0123456789';
    let otp = '';
    for (let i = 0; i < length; i++) {
      otp += digits[Math.floor(Math.random() * digits.length)];
    }
    return otp;
  }

  async recordLoginAttempt(identifier: string, success: boolean): Promise<void> {
    const key = `login_attempts:${identifier}`;
    
    if (success) {
      await redis.del(key);
      return;
    }

    const attempts = await redis.incr(key);
    await redis.expire(key, this.LOCKOUT_DURATION);

    if (attempts >= this.MAX_LOGIN_ATTEMPTS) {
      await this.lockAccount(identifier);
      logger.warn(`Account locked due to multiple failed attempts: ${identifier}`);
    }
  }

  async isAccountLocked(identifier: string): Promise<boolean> {
    const locked = await redis.get(`account_locked:${identifier}`);
    return locked === '1';
  }

  async lockAccount(identifier: string): Promise<void> {
    await redis.setex(`account_locked:${identifier}`, this.LOCKOUT_DURATION, '1');
  }

  async unlockAccount(identifier: string): Promise<void> {
    await redis.del(`account_locked:${identifier}`);
    await redis.del(`login_attempts:${identifier}`);
  }

  async detectSuspiciousActivity(userId: string, activityType: string): Promise<boolean> {
    const key = `suspicious_activity:${userId}:${activityType}`;
    const count = await redis.incr(key);
    await redis.expire(key, 3600); // 1 hour window

    if (count >= this.SUSPICIOUS_ACTIVITY_THRESHOLD) {
      logger.warn(`Suspicious activity detected for user ${userId}: ${activityType}`);
      return true;
    }

    return false;
  }

  async validatePasswordStrength(password: string): Promise<{ valid: boolean; errors: string[] }> {
    const errors: string[] = [];

    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long');
    }

    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (!/[0-9]/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }

    // Check against common passwords
    const commonPasswords = ['password', '12345678', 'qwerty', 'abc123', 'password123'];
    if (commonPasswords.includes(password.toLowerCase())) {
      errors.push('Password is too common');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  async encryptData(data: string, key: string): Promise<string> {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(key, 'hex'), iv);
    let encrypted = cipher.update(data, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return iv.toString('hex') + ':' + encrypted;
  }

  async decryptData(encryptedData: string, key: string): Promise<string> {
    const parts = encryptedData.split(':');
    const iv = Buffer.from(parts[0], 'hex');
    const encrypted = parts[1];
    const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(key, 'hex'), iv);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }

  generateCSRFToken(): string {
    return this.generateSecureToken(32);
  }

  async validateCSRFToken(token: string, sessionId: string): Promise<boolean> {
    const storedToken = await redis.get(`csrf:${sessionId}`);
    return storedToken === token;
  }

  async storeCSRFToken(token: string, sessionId: string): Promise<void> {
    await redis.setex(`csrf:${sessionId}`, 3600, token);
  }

  sanitizeInput(input: string): string {
    return input
      .replace(/[<>]/g, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+=/gi, '')
      .trim();
  }

  async checkIPReputation(ip: string): Promise<{ safe: boolean; reason?: string }> {
    const blacklistKey = `ip_blacklist:${ip}`;
    const blacklisted = await redis.get(blacklistKey);

    if (blacklisted) {
      return { safe: false, reason: 'IP is blacklisted' };
    }

    // Check rate limiting
    const requestKey = `ip_requests:${ip}`;
    const requests = await redis.incr(requestKey);
    await redis.expire(requestKey, 60);

    if (requests > 100) {
      await redis.setex(blacklistKey, 3600, '1');
      return { safe: false, reason: 'Too many requests' };
    }

    return { safe: true };
  }

  async logSecurityEvent(event: {
    userId?: string;
    type: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    details: any;
    ip?: string;
  }): Promise<void> {
    const logEntry = {
      ...event,
      timestamp: new Date().toISOString()
    };

    await redis.lpush('security_events', JSON.stringify(logEntry));
    await redis.ltrim('security_events', 0, 9999); // Keep last 10000 events

    if (event.severity === 'high' || event.severity === 'critical') {
      logger.error('Security event:', logEntry);
    } else {
      logger.warn('Security event:', logEntry);
    }
  }
}

export default new SecurityService();
