import { PrismaClient } from '@prisma/client';
import { AppError } from '../utils/errors';
import { S3Service } from './s3.service';
import { CacheService } from './cache.service';
import { EventEmitter } from '../utils/eventEmitter';
import sharp from 'sharp';

const prisma = new PrismaClient();

export class ProfileService {
  private s3Service: S3Service;
  private cacheService: CacheService;
  private eventEmitter: EventEmitter;

  constructor() {
    this.s3Service = new S3Service();
    this.cacheService = new CacheService();
    this.eventEmitter = new EventEmitter();
  }

  async getProfile(userId: string): Promise<any> {
    const cacheKey = `profile:${userId}`;
    const cached = await this.cacheService.get(cacheKey);
    
    if (cached) {
      return JSON.parse(cached);
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        providerProfile: {
          include: {
            portfolioItems: true,
            skills: true,
            certifications: true
          }
        },
        clientProfile: true,
        businessAccount: {
          include: {
            teamMembers: true
          }
        },
        reputationScore: true
      }
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    const profile = {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phoneNumber: user.phoneNumber,
      accountType: user.accountType,
      emailVerified: user.emailVerified,
      phoneVerified: user.phoneVerified,
      status: user.status,
      createdAt: user.createdAt,
      providerProfile: user.providerProfile,
      clientProfile: user.clientProfile,
      businessAccount: user.businessAccount,
      reputationScore: user.reputationScore
    };

    await this.cacheService.set(cacheKey, JSON.stringify(profile), 300);

    return profile;
  }

  async updateProfile(userId: string, updateData: any): Promise<any> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { accountType: true }
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    if (user.accountType === 'PROVIDER' && updateData.providerProfile) {
      await prisma.serviceProviderProfile.upsert({
        where: { userId },
        update: updateData.providerProfile,
        create: {
          userId,
          ...updateData.providerProfile
        }
      });
    }

    if (user.accountType === 'CLIENT' && updateData.clientProfile) {
      await prisma.clientProfile.upsert({
        where: { userId },
        update: updateData.clientProfile,
        create: {
          userId,
          ...updateData.clientProfile
        }
      });
    }

    await this.cacheService.delete(`profile:${userId}`);
    
    this.eventEmitter.emit('profile.updated', { userId, updateData });

    return this.getProfile(userId);
  }

  async uploadAvatar(userId: string, file: Express.Multer.File): Promise<string> {
    const processedImage = await sharp(file.buffer)
      .resize(400, 400, { fit: 'cover' })
      .jpeg({ quality: 90 })
      .toBuffer();

    const fileName = `avatars/${userId}/${Date.now()}.jpg`;
    const avatarUrl = await this.s3Service.uploadFile(fileName, processedImage, 'image/jpeg');

    await this.cacheService.delete(`profile:${userId}`);
    
    this.eventEmitter.emit('profile.avatar_uploaded', { userId, avatarUrl });

    return avatarUrl;
  }

  async getAvailability(userId: string): Promise<any> {
    const profile = await prisma.serviceProviderProfile.findUnique({
      where: { userId }
    });

    if (!profile) {
      throw new AppError('Provider profile not found', 404);
    }

    return {
      userId,
      availability: {
        // Availability data would be stored in a separate table or JSON field
        // This is a simplified version
      }
    };
  }

  async updateAvailability(userId: string, availabilityData: any): Promise<any> {
    const profile = await prisma.serviceProviderProfile.findUnique({
      where: { userId }
    });

    if (!profile) {
      throw new AppError('Provider profile not found', 404);
    }

    // Update availability logic here
    // This would typically involve updating a separate availability table

    await this.cacheService.delete(`profile:${userId}`);
    
    this.eventEmitter.emit('profile.availability_updated', { userId, availabilityData });

    return { userId, availability: availabilityData };
  }

  async addSkill(userId: string, skillData: any): Promise<any> {
    const skill = await prisma.skill.create({
      data: {
        providerId: userId,
        ...skillData
      }
    });

    await this.cacheService.delete(`profile:${userId}`);
    
    this.eventEmitter.emit('profile.skill_added', { userId, skillId: skill.id });

    return skill;
  }

  async removeSkill(userId: string, skillId: string): Promise<void> {
    const skill = await prisma.skill.findFirst({
      where: {
        id: skillId,
        providerId: userId
      }
    });

    if (!skill) {
      throw new AppError('Skill not found', 404);
    }

    await prisma.skill.delete({
      where: { id: skillId }
    });

    await this.cacheService.delete(`profile:${userId}`);
    
    this.eventEmitter.emit('profile.skill_removed', { userId, skillId });
  }

  async addCertification(userId: string, certData: any, file: Express.Multer.File): Promise<any> {
    const fileName = `certifications/${userId}/${Date.now()}_${file.originalname}`;
    const documentUrl = await this.s3Service.uploadFile(fileName, file.buffer, file.mimetype);

    const certification = await prisma.certification.create({
      data: {
        providerId: userId,
        ...certData,
        documentUrl
      }
    });

    await this.cacheService.delete(`profile:${userId}`);
    
    this.eventEmitter.emit('profile.certification_added', { userId, certificationId: certification.id });

    return certification;
  }

  async removeCertification(userId: string, certId: string): Promise<void> {
    const certification = await prisma.certification.findFirst({
      where: {
        id: certId,
        providerId: userId
      }
    });

    if (!certification) {
      throw new AppError('Certification not found', 404);
    }

    await prisma.certification.delete({
      where: { id: certId }
    });

    await this.cacheService.delete(`profile:${userId}`);
    
    this.eventEmitter.emit('profile.certification_removed', { userId, certId });
  }

  async getPreferences(userId: string): Promise<any> {
    const clientProfile = await prisma.clientProfile.findUnique({
      where: { userId }
    });

    if (!clientProfile) {
      throw new AppError('Client profile not found', 404);
    }

    return {
      preferredCategories: clientProfile.preferredCategories,
      savedProviders: clientProfile.savedProviders,
      preferredPaymentMethod: clientProfile.preferredPaymentMethod
    };
  }

  async updatePreferences(userId: string, preferencesData: any): Promise<any> {
    const clientProfile = await prisma.clientProfile.upsert({
      where: { userId },
      update: preferencesData,
      create: {
        userId,
        ...preferencesData
      }
    });

    await this.cacheService.delete(`profile:${userId}`);
    
    this.eventEmitter.emit('profile.preferences_updated', { userId, preferencesData });

    return clientProfile;
  }
}
