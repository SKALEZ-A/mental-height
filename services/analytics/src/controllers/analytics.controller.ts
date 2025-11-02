import { Request, Response, NextFunction } from 'express';
import analyticsService from '../services/analytics.service';
import { logger } from '../utils/logger';

export class AnalyticsController {
  async trackEvent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { eventType, metadata } = req.body;
      const userId = req.user!.userId;

      await analyticsService.trackEvent(userId, eventType, metadata);

      res.json({
        success: true,
        message: 'Event tracked successfully',
      });
    } catch (error) {
      logger.error('Error in trackEvent:', error);
      next(error);
    }
  }

  async getUserStats(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.params.userId || req.user!.userId;
      const stats = await analyticsService.getUserStats(userId);

      res.json({
        success: true,
        data: stats,
      });
    } catch (error) {
      logger.error('Error in getUserStats:', error);
      next(error);
    }
  }

  async getProviderStats(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { providerId } = req.params;
      const stats = await analyticsService.getProviderStats(providerId);

      res.json({
        success: true,
        data: stats,
      });
    } catch (error) {
      logger.error('Error in getProviderStats:', error);
      next(error);
    }
  }

  async getSystemMetrics(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const metrics = await analyticsService.getSystemMetrics();

      res.json({
        success: true,
        data: metrics,
      });
    } catch (error) {
      logger.error('Error in getSystemMetrics:', error);
      next(error);
    }
  }
}

export default new AnalyticsController();
