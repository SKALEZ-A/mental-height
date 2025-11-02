import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';
import { TokenService } from './token.service';
import { EmailService } from './email.service';
import { AuditService } from './audit.service';
import { ApiError } from '../utils/errors';
import logger from '../utils/logger';

const prisma = new PrismaClient();

export class AuthService {
  private tokenService: TokenService;
  private emailService: EmailService;
  private auditService: AuditService;

  constructor() {
    this.tokenService = new TokenService();
    this.emailService = new EmailService();
    this.auditService = new AuditService();
  }

  async register(data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    accountType: string;
    phoneNumber?: string;
  }) {
    const existingUser = await prisma.user.findUnique({
      where: { email: data.email.toLowerCase() }
    });

    if (existingUser) {
      throw new ApiError(409, 'Email already registered');
    }

    const passwordHash = await bcrypt.hash(data.password, 12);
    const verificationToken = crypto.randomBytes(32).toString('hex');

    const user = await prisma.user.create({
      data: {
        email: data.email.toLowerCase(),
        passwordHash,
        firstName: data.firstName,
        lastName: data.lastName,
        accountType: data.accountType as any,
        phoneNumber: data.phoneNumber,
        emailVerified: false
      }
    });

    // Create profile based on account type
    if (data.accountType === 'PROVIDER') {
      await prisma.serviceProviderProfile.create({
        data: {
          userId: user.id,
          serviceCategories: [],
          languages: ['en'],
          acceptsTimeCredits: true,
          insuranceVerified: false,
          backgroundCheckVerified: false
        }
      });
    } else if (data.accountType === 'CLIENT') {
      await prisma.clientProfile.create({
        data: {
          userId: user.id,
          preferredCategories: [],
          savedProviders: []
        }
      });
    }

    // Create time bank account
    await prisma.timeBankAccount.create({
      data: {
        userId: user.id,
        balance: 0,
        pendingCredits: 0,
        totalEarned: 0,
        totalSpent: 0
      }
    });

    // Create reputation score
    await prisma.reputationScore.create({
      data: {
        userId: user.id,
        overallScore: 0,
        reviewScore: 0,
        completionRate: 0,
        responseTimeScore: 0,
        verificationScore: 0,
        experienceScore: 0,
        disputeScore: 0,
        trustLevel: 'NEW',
        totalReviews: 0,
        averageRating: 0,
        blockchainRecords: []
      }
    });

    // Send verification email
    await this.emailService.sendVerificationEmail(user.email, verificationToken);

    // Audit log
    await this.auditService.log({
      userId: user.id,
      action: 'USER_REGISTERED',
      entityType: 'USER',
      entityId: user.id
    });

    const tokens = await this.tokenService.generateTokens(user.id);

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        accountType: user.accountType
      },
      tokens
    };
  }

  async login(data: {
    email: string;
    password: string;
    rememberMe?: boolean;
    ipAddress?: string;
    userAgent?: string;
  }) {
    const user = await prisma.user.findUnique({
      where: { email: data.email.toLowerCase() }
    });

    if (!user) {
      throw new ApiError(401, 'Invalid credentials');
    }

    if (user.status === 'SUSPENDED') {
      throw new ApiError(403, 'Account suspended');
    }

    if (user.status === 'DELETED') {
      throw new ApiError(403, 'Account deleted');
    }

    const isPasswordValid = await bcrypt.compare(data.password, user.passwordHash);

    if (!isPasswordValid) {
      await this.auditService.log({
        userId: user.id,
        action: 'LOGIN_FAILED',
        entityType: 'USER',
        entityId: user.id,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent
      });
      throw new ApiError(401, 'Invalid credentials');
    }

    if (user.twoFactorEnabled) {
      const tempToken = await this.tokenService.generateTempToken(user.id);
      return {
        requiresTwoFactor: true,
        tempToken
      };
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() }
    });

    await this.auditService.log({
      userId: user.id,
      action: 'LOGIN_SUCCESS',
      entityType: 'USER',
      entityId: user.id,
      ipAddress: data.ipAddress,
      userAgent: data.userAgent
    });

    const tokens = await this.tokenService.generateTokens(user.id, data.rememberMe);

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        accountType: user.accountType,
        emailVerified: user.emailVerified
      },
      tokens
    };
  }

  async verifyEmail(token: string) {
    // Implementation would verify token and update user
    const user = await prisma.user.findFirst({
      where: { 
        // Token verification logic
      }
    });

    if (!user) {
      throw new ApiError(400, 'Invalid or expired token');
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { emailVerified: true }
    });

    await this.auditService.log({
      userId: user.id,
      action: 'EMAIL_VERIFIED',
      entityType: 'USER',
      entityId: user.id
    });
  }

  async resendVerificationEmail(email: string) {
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (!user) {
      // Don't reveal if email exists
      return;
    }

    if (user.emailVerified) {
      throw new ApiError(400, 'Email already verified');
    }

    const verificationToken = crypto.randomBytes(32).toString('hex');
    await this.emailService.sendVerificationEmail(user.email, verificationToken);
  }

  async forgotPassword(email: string) {
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (!user) {
      // Don't reveal if email exists
      return;
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hour

    // Store reset token (would need additional field in schema)
    await this.emailService.sendPasswordResetEmail(user.email, resetToken);

    await this.auditService.log({
      userId: user.id,
      action: 'PASSWORD_RESET_REQUESTED',
      entityType: 'USER',
      entityId: user.id
    });
  }

  async resetPassword(token: string, newPassword: string) {
    // Verify token and get user
    const user = await prisma.user.findFirst({
      where: {
        // Token verification logic
      }
    });

    if (!user) {
      throw new ApiError(400, 'Invalid or expired token');
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);

    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash }
    });

    await this.auditService.log({
      userId: user.id,
      action: 'PASSWORD_RESET',
      entityType: 'USER',
      entityId: user.id
    });
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    const isPasswordValid = await bcrypt.compare(currentPassword, user.passwordHash);

    if (!isPasswordValid) {
      throw new ApiError(401, 'Current password is incorrect');
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);

    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash }
    });

    await this.auditService.log({
      userId,
      action: 'PASSWORD_CHANGED',
      entityType: 'USER',
      entityId: userId
    });
  }

  async validateUser(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        accountType: true,
        status: true,
        emailVerified: true
      }
    });

    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    if (user.status !== 'ACTIVE') {
      throw new ApiError(403, 'Account not active');
    }

    return user;
  }
}
