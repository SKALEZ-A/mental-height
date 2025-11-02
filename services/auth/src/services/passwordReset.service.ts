import { PrismaClient } from '@prisma/client';
import { Redis } from 'ioredis';
import crypto from 'crypto';
import { logger } from '../utils/logger';
import emailService from './email.service';
import securityService from './security.service';

const prisma = new PrismaClient();
const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

export class PasswordResetService {
  private readonly RESET_TOKEN_EXPIRY = 3600; // 1 hour
  private readonly MAX_RESET_ATTEMPTS = 3;

  async initiatePasswordReset(email: string): Promise<void> {
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      // Don't reveal if user exists
      logger.info(`Password reset attempted for non-existent email: ${email}`);
      return;
    }

    // Check if too many reset attempts
    const attemptsKey = `reset_attempts:${email}`;
    const attempts = await redis.incr(attemptsKey);
    await redis.expire(attemptsKey, 3600);

    if (attempts > this.MAX_RESET_ATTEMPTS) {
      logger.warn(`Too many password reset attempts for: ${email}`);
      throw new Error('Too many reset attempts. Please try again later.');
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    // Store hashed token in Redis
    const tokenKey = `reset_token:${hashedToken}`;
    await redis.setex(tokenKey, this.RESET_TOKEN_EXPIRY, user.id);

    // Send reset email
    await emailService.sendPasswordResetEmail(user.email, resetToken);

    logger.info(`Password reset initiated for user: ${user.id}`);
  }

  async validateResetToken(token: string): Promise<string | null> {
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const tokenKey = `reset_token:${hashedToken}`;
    
    const userId = await redis.get(tokenKey);
    return userId;
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const userId = await this.validateResetToken(token);

    if (!userId) {
      throw new Error('Invalid or expired reset token');
    }

    // Validate password strength
    const validation = await securityService.validatePasswordStrength(newPassword);
    if (!validation.valid) {
      throw new Error(`Password validation failed: ${validation.errors.join(', ')}`);
    }

    // Hash new password
    const hashedPassword = await securityService.hashPassword(newPassword);

    // Update user password
    await prisma.user.update({
      where: { id: userId },
      data: {
        password: hashedPassword,
        passwordChangedAt: new Date()
      }
    });

    // Invalidate reset token
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    await redis.del(`reset_token:${hashedToken}`);

    // Invalidate all existing sessions
    await this.invalidateAllUserSessions(userId);

    // Send confirmation email
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (user) {
      await emailService.sendPasswordChangedEmail(user.email);
    }

    logger.info(`Password reset completed for user: ${userId}`);
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const user = await prisma.user.findUnique({ where: { id: userId } });

    if (!user) {
      throw new Error('User not found');
    }

    // Verify current password
    const isValid = await securityService.comparePassword(currentPassword, user.password);
    if (!isValid) {
      await securityService.recordLoginAttempt(user.email, false);
      throw new Error('Current password is incorrect');
    }

    // Validate new password strength
    const validation = await securityService.validatePasswordStrength(newPassword);
    if (!validation.valid) {
      throw new Error(`Password validation failed: ${validation.errors.join(', ')}`);
    }

    // Check if new password is same as current
    const isSamePassword = await securityService.comparePassword(newPassword, user.password);
    if (isSamePassword) {
      throw new Error('New password must be different from current password');
    }

    // Hash new password
    const hashedPassword = await securityService.hashPassword(newPassword);

    // Update password
    await prisma.user.update({
      where: { id: userId },
      data: {
        password: hashedPassword,
        passwordChangedAt: new Date()
      }
    });

    // Send confirmation email
    await emailService.sendPasswordChangedEmail(user.email);

    logger.info(`Password changed for user: ${userId}`);
  }

  private async invalidateAllUserSessions(userId: string): Promise<void> {
    const sessionKeys = await redis.keys(`session:${userId}:*`);
    if (sessionKeys.length > 0) {
      await redis.del(...sessionKeys);
    }
  }

  async getPasswordHistory(userId: string, limit: number = 5): Promise<Date[]> {
    const historyKey = `password_history:${userId}`;
    const history = await redis.lrange(historyKey, 0, limit - 1);
    return history.map(timestamp => new Date(parseInt(timestamp)));
  }

  async addToPasswordHistory(userId: string, passwordHash: string): Promise<void> {
    const historyKey = `password_history:${userId}`;
    await redis.lpush(historyKey, Date.now().toString());
    await redis.ltrim(historyKey, 0, 4); // Keep last 5 passwords
  }
}

export default new PasswordResetService();
