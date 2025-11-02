import { Request, Response, NextFunction } from 'express';
import { ProfileService } from '../services/profile.service';
import { AppError } from '../utils/errors';
import logger from '../utils/logger';

export class ProfileController {
  private profileService: ProfileService;

  constructor() {
    this.profileService = new ProfileService();
  }

  getProfile = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId } = req.params;
      const profile = await this.profileService.getProfile(userId);
      
      if (!profile) {
        throw new AppError('Profile not found', 404);
      }

      res.json({ success: true, data: profile });
    } catch (error) {
      next(error);
    }
  };

  updateProfile = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId } = req.params;
      const updateData = req.body;
      
      const profile = await this.profileService.updateProfile(userId, updateData);
      
      logger.info(`Profile updated for user ${userId}`);
      res.json({ success: true, data: profile });
    } catch (error) {
      next(error);
    }
  };

  uploadAvatar = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId } = req.params;
      const file = req.file;
      
      if (!file) {
        throw new AppError('No file uploaded', 400);
      }

      const avatarUrl = await this.profileService.uploadAvatar(userId, file);
      
      logger.info(`Avatar uploaded for user ${userId}`);
      res.json({ success: true, data: { avatarUrl } });
    } catch (error) {
      next(error);
    }
  };

  getAvailability = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId } = req.params;
      const availability = await this.profileService.getAvailability(userId);
      
      res.json({ success: true, data: availability });
    } catch (error) {
      next(error);
    }
  };

  updateAvailability = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId } = req.params;
      const availabilityData = req.body;
      
      const availability = await this.profileService.updateAvailability(userId, availabilityData);
      
      logger.info(`Availability updated for user ${userId}`);
      res.json({ success: true, data: availability });
    } catch (error) {
      next(error);
    }
  };

  addSkill = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId } = req.params;
      const skillData = req.body;
      
      const skill = await this.profileService.addSkill(userId, skillData);
      
      logger.info(`Skill added for user ${userId}`);
      res.json({ success: true, data: skill });
    } catch (error) {
      next(error);
    }
  };

  removeSkill = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId, skillId } = req.params;
      
      await this.profileService.removeSkill(userId, skillId);
      
      logger.info(`Skill ${skillId} removed for user ${userId}`);
      res.json({ success: true, message: 'Skill removed successfully' });
    } catch (error) {
      next(error);
    }
  };

  addCertification = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId } = req.params;
      const certData = req.body;
      const file = req.file;
      
      if (!file) {
        throw new AppError('Certification document required', 400);
      }

      const certification = await this.profileService.addCertification(userId, certData, file);
      
      logger.info(`Certification added for user ${userId}`);
      res.json({ success: true, data: certification });
    } catch (error) {
      next(error);
    }
  };

  removeCertification = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId, certId } = req.params;
      
      await this.profileService.removeCertification(userId, certId);
      
      logger.info(`Certification ${certId} removed for user ${userId}`);
      res.json({ success: true, message: 'Certification removed successfully' });
    } catch (error) {
      next(error);
    }
  };

  getPreferences = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId } = req.params;
      const preferences = await this.profileService.getPreferences(userId);
      
      res.json({ success: true, data: preferences });
    } catch (error) {
      next(error);
    }
  };

  updatePreferences = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId } = req.params;
      const preferencesData = req.body;
      
      const preferences = await this.profileService.updatePreferences(userId, preferencesData);
      
      logger.info(`Preferences updated for user ${userId}`);
      res.json({ success: true, data: preferences });
    } catch (error) {
      next(error);
    }
  };
}
