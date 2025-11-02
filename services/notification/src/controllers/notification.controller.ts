import { Request, Response, NextFunction } from 'express';
import { NotificationService } from '../services/notification.service';
import { EmailService } from '../services/email.service';
import { PushNotificationService } from '../services/push.service';
import { SMSService } from '../services/sms.service';
import { logger } from '../utils/logger';

export class NotificationController {
  private notificationService: NotificationService;
  private emailService: EmailService;
  private pushService: PushNotificationService;
  private smsService: SMSService;

  constructor() {
    this.notificationService = new NotificationService();
    this.emailService = new EmailService();
    this.pushService = new PushNotificationService();
    this.smsService = new SMSService();
  }

  sendNotification = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const notificationData = req.body;

      const notification = await this.notificationService.sendNotification(notificationData);

      res.status(201).json({
        success: true,
        message: 'Notification sent successfully',
        data: notification,
      });
    } catch (error) {
      next(error);
    }
  };

  getNotifications = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user!.userId;
      const { page = 1, limit = 20, unreadOnly = false } = req.query;

      const result = await this.notificationService.getUserNotifications(
        userId,
        {
          page: Number(page),
          limit: Number(limit),
          unreadOnly: unreadOnly === 'true',
        }
      );

      res.json({
        success: true,
        data: result.notifications,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  };

  getNotificationById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { notificationId } = req.params;
      const userId = req.user!.userId;

      const notification = await this.notificationService.getNotificationById(
        notificationId,
        userId
      );

      res.json({
        success: true,
        data: notification,
      });
    } catch (error) {
      next(error);
    }
  };

  markAsRead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { notificationId } = req.params;
      const userId = req.user!.userId;

      await this.notificationService.markAsRead(notificationId, userId);

      res.json({
        success: true,
        message: 'Notification marked as read',
      });
    } catch (error) {
      next(error);
    }
  };

  markAllAsRead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user!.userId;

      await this.notificationService.markAllAsRead(userId);

      res.json({
        success: true,
        message: 'All notifications marked as read',
      });
    } catch (error) {
      next(error);
    }
  };

  deleteNotification = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { notificationId } = req.params;
      const userId = req.user!.userId;

      await this.notificationService.deleteNotification(notificationId, userId);

      res.json({
        success: true,
        message: 'Notification deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  deleteAllNotifications = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user!.userId;

      await this.notificationService.deleteAllNotifications(userId);

      res.json({
        success: true,
        message: 'All notifications deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  getUnreadCount = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user!.userId;

      const count = await this.notificationService.getUnreadCount(userId);

      res.json({
        success: true,
        data: { count },
      });
    } catch (error) {
      next(error);
    }
  };

  updatePreferences = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user!.userId;
      const preferences = req.body;

      const updated = await this.notificationService.updatePreferences(userId, preferences);

      res.json({
        success: true,
        message: 'Notification preferences updated successfully',
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  };

  getPreferences = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user!.userId;

      const preferences = await this.notificationService.getPreferences(userId);

      res.json({
        success: true,
        data: preferences,
      });
    } catch (error) {
      next(error);
    }
  };

  registerPushToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user!.userId;
      const { token, platform } = req.body;

      await this.pushService.registerToken(userId, token, platform);

      res.json({
        success: true,
        message: 'Push token registered successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  unregisterPushToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user!.userId;
      const { token } = req.body;

      await this.pushService.unregisterToken(userId, token);

      res.json({
        success: true,
        message: 'Push token unregistered successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  testNotification = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user!.userId;
      const { channel } = req.body;

      await this.notificationService.sendTestNotification(userId, channel);

      res.json({
        success: true,
        message: 'Test notification sent successfully',
      });
    } catch (error) {
      next(error);
    }
  };
}
