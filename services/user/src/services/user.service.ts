import { PrismaClient, User, UserStatus, AccountType } from '@prisma/client';
import { AppError } from '../utils/errors';
import { CacheService } from './cache.service';
import { EventEmitter } from '../utils/eventEmitter';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

export class UserService {
  private cacheService: CacheService;
  private eventEmitter: EventEmitter;

  constructor() {
    this.cacheService = new CacheService();
    this.eventEmitter = new EventEmitter();
  }

  async getUserById(userId: string): Promise<Partial<User> | null> {
    const cacheKey = `user:${userId}`;
    const cached = await this.cacheService.get(cacheKey);
    
    if (cached) {
      return JSON.parse(cached);
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phoneNumber: true,
        accountType: true,
        emailVerified: true,
        phoneVerified: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        lastLoginAt: true,
        providerProfile: true,
        clientProfile: true,
        businessAccount: true
      }
    });

    if (user) {
      await this.cacheService.set(cacheKey, JSON.stringify(user), 300);
    }

    return user;
  }

  async updateUser(userId: string, updateData: Partial<User>): Promise<User> {
    const allowedFields = ['firstName', 'lastName', 'phoneNumber'];
    const filteredData: any = {};

    for (const field of allowedFields) {
      if (updateData[field as keyof User] !== undefined) {
        filteredData[field] = updateData[field as keyof User];
      }
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: filteredData
    });

    await this.cacheService.delete(`user:${userId}`);
    
    this.eventEmitter.emit('user.updated', { userId, updateData: filteredData });

    return user;
  }

  async deleteUser(userId: string): Promise<void> {
    await prisma.user.update({
      where: { id: userId },
      data: {
        status: UserStatus.DELETED,
        email: `deleted_${userId}@deleted.com`
      }
    });

    await this.cacheService.delete(`user:${userId}`);
    
    this.eventEmitter.emit('user.deleted', { userId });
  }

  async getUserStats(userId: string): Promise<any> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        servicesProvided: { where: { active: true } },
        bookingsAsProvider: true,
        bookingsAsClient: true,
        reviewsReceived: true,
        reputationScore: true
      }
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    const completedBookingsAsProvider = user.bookingsAsProvider.filter(
      b => b.status === 'COMPLETED'
    ).length;

    const completedBookingsAsClient = user.bookingsAsClient.filter(
      b => b.status === 'COMPLETED'
    ).length;

    const averageRating = user.reviewsReceived.length > 0
      ? user.reviewsReceived.reduce((sum, r) => sum + Number(r.overallRating), 0) / user.reviewsReceived.length
      : 0;

    return {
      totalServices: user.servicesProvided.length,
      completedBookingsAsProvider,
      completedBookingsAsClient,
      totalReviews: user.reviewsReceived.length,
      averageRating: averageRating.toFixed(2),
      reputationScore: user.reputationScore?.overallScore || 0,
      trustLevel: user.reputationScore?.trustLevel || 'NEW',
      memberSince: user.createdAt
    };
  }

  async getUserActivity(userId: string, options: { page: number; limit: number }): Promise<any> {
    const { page, limit } = options;
    const skip = (page - 1) * limit;

    const activities = await prisma.auditLog.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit
    });

    const total = await prisma.auditLog.count({
      where: { userId }
    });

    return {
      activities,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  async suspendUser(userId: string, reason: string, durationDays?: number): Promise<void> {
    const suspendedUntil = durationDays
      ? new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000)
      : null;

    await prisma.user.update({
      where: { id: userId },
      data: {
        status: UserStatus.SUSPENDED,
        suspendedUntil,
        suspensionReason: reason
      }
    });

    await this.cacheService.delete(`user:${userId}`);
    
    this.eventEmitter.emit('user.suspended', { userId, reason, suspendedUntil });
  }

  async unsuspendUser(userId: string): Promise<void> {
    await prisma.user.update({
      where: { id: userId },
      data: {
        status: UserStatus.ACTIVE,
        suspendedUntil: null,
        suspensionReason: null
      }
    });

    await this.cacheService.delete(`user:${userId}`);
    
    this.eventEmitter.emit('user.unsuspended', { userId });
  }

  async getVerificationStatus(userId: string): Promise<any> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        emailVerified: true,
        phoneVerified: true,
        providerProfile: {
          select: {
            insuranceVerified: true,
            backgroundCheckVerified: true,
            certifications: {
              where: { verified: true }
            }
          }
        }
      }
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    return {
      emailVerified: user.emailVerified,
      phoneVerified: user.phoneVerified,
      insuranceVerified: user.providerProfile?.insuranceVerified || false,
      backgroundCheckVerified: user.providerProfile?.backgroundCheckVerified || false,
      verifiedCertifications: user.providerProfile?.certifications.length || 0
    };
  }

  async verifyEmail(userId: string, token: string): Promise<void> {
    const storedToken = await this.cacheService.get(`email_verification:${userId}`);
    
    if (!storedToken || storedToken !== token) {
      throw new AppError('Invalid or expired verification token', 400);
    }

    await prisma.user.update({
      where: { id: userId },
      data: { emailVerified: true }
    });

    await this.cacheService.delete(`email_verification:${userId}`);
    await this.cacheService.delete(`user:${userId}`);
    
    this.eventEmitter.emit('user.email_verified', { userId });
  }

  async verifyPhone(userId: string, code: string): Promise<void> {
    const storedCode = await this.cacheService.get(`phone_verification:${userId}`);
    
    if (!storedCode || storedCode !== code) {
      throw new AppError('Invalid or expired verification code', 400);
    }

    await prisma.user.update({
      where: { id: userId },
      data: { phoneVerified: true }
    });

    await this.cacheService.delete(`phone_verification:${userId}`);
    await this.cacheService.delete(`user:${userId}`);
    
    this.eventEmitter.emit('user.phone_verified', { userId });
  }

  async searchUsers(params: {
    query?: string;
    accountType?: string;
    status?: string;
    page: number;
    limit: number;
  }): Promise<any> {
    const { query, accountType, status, page, limit } = params;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (query) {
      where.OR = [
        { firstName: { contains: query, mode: 'insensitive' } },
        { lastName: { contains: query, mode: 'insensitive' } },
        { email: { contains: query, mode: 'insensitive' } }
      ];
    }

    if (accountType) {
      where.accountType = accountType as AccountType;
    }

    if (status) {
      where.status = status as UserStatus;
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          accountType: true,
          status: true,
          createdAt: true,
          reputationScore: {
            select: {
              overallScore: true,
              trustLevel: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.user.count({ where })
    ]);

    return {
      users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    const isValidPassword = await bcrypt.compare(currentPassword, user.passwordHash);
    
    if (!isValidPassword) {
      throw new AppError('Current password is incorrect', 400);
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: hashedPassword }
    });

    this.eventEmitter.emit('user.password_changed', { userId });
  }

  async updateLastLogin(userId: string): Promise<void> {
    await prisma.user.update({
      where: { id: userId },
      data: { lastLoginAt: new Date() }
    });

    await this.cacheService.delete(`user:${userId}`);
  }
}
