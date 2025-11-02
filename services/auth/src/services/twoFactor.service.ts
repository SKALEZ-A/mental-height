import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import { PrismaClient } from '@prisma/client';
import { TokenService } from './token.service';
import { ApiError } from '../utils/errors';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

export class TwoFactorService {
  private tokenService: TokenService;

  constructor() {
    this.tokenService = new TokenService();
  }

  async enable(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    if (user.twoFactorEnabled) {
      throw new ApiError(400, 'Two-factor authentication is already enabled');
    }

    const secret = speakeasy.generateSecret({
      name: `LocalServiceExchange (${user.email})`,
      length: 32
    });

    const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url!);

    // Store secret temporarily (would need additional field in schema)
    await prisma.user.update({
      where: { id: userId },
      data: { twoFactorSecret: secret.base32 }
    });

    return {
      secret: secret.base32,
      qrCode: qrCodeUrl,
      backupCodes: this.generateBackupCodes()
    };
  }

  async verify(tempToken: string, code: string) {
    const userId = await this.tokenService.verifyTempToken(tempToken);

    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user || !user.twoFactorSecret) {
      throw new ApiError(400, 'Two-factor setup not found');
    }

    const isValid = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token: code,
      window: 2
    });

    if (!isValid) {
      throw new ApiError(401, 'Invalid verification code');
    }

    await prisma.user.update({
      where: { id: userId },
      data: { 
        twoFactorEnabled: true,
        lastLoginAt: new Date()
      }
    });

    const tokens = await this.tokenService.generateTokens(userId);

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

  async disable(userId: string, password: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordValid) {
      throw new ApiError(401, 'Invalid password');
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        twoFactorEnabled: false,
        twoFactorSecret: null
      }
    });
  }

  async verifyCode(userId: string, code: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user || !user.twoFactorSecret) {
      return false;
    }

    return speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token: code,
      window: 2
    });
  }

  private generateBackupCodes(): string[] {
    const codes: string[] = [];
    for (let i = 0; i < 10; i++) {
      const code = Math.random().toString(36).substring(2, 10).toUpperCase();
      codes.push(code);
    }
    return codes;
  }
}
