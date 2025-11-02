import { Request, Response, NextFunction } from 'express';
import { SubscriptionService } from '../services/subscription.service';
import { createSubscriptionSchema, updateSubscriptionSchema } from '@local-service-exchange/shared/validators/subscriptionValidator';

const subscriptionService = new SubscriptionService();

export class SubscriptionController {
  async createSubscription(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      const validatedData = createSubscriptionSchema.parse(req.body);
      
      const subscription = await subscriptionService.createSubscription(userId, validatedData);
      
      res.status(201).json({
        success: true,
        data: subscription
      });
    } catch (error) {
      next(error);
    }
  }

  async getSubscription(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;
      
      const subscription = await subscriptionService.getSubscriptionById(id, userId);
      
      res.json({
        success: true,
        data: subscription
      });
    } catch (error) {
      next(error);
    }
  }

  async getUserSubscriptions(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      
      const subscriptions = await subscriptionService.getUserSubscriptions(userId);
      
      res.json({
        success: true,
        data: subscriptions
      });
    } catch (error) {
      next(error);
    }
  }

  async updateSubscription(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;
      const validatedData = updateSubscriptionSchema.parse(req.body);
      
      const subscription = await subscriptionService.updateSubscription(id, userId, validatedData);
      
      res.json({
        success: true,
        data: subscription
      });
    } catch (error) {
      next(error);
    }
  }

  async cancelSubscription(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;
      const { reason, cancelImmediately } = req.body;
      
      const subscription = await subscriptionService.cancelSubscription(id, userId, reason, cancelImmediately);
      
      res.json({
        success: true,
        data: subscription
      });
    } catch (error) {
      next(error);
    }
  }

  async pauseSubscription(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;
      const { pauseUntil } = req.body;
      
      const subscription = await subscriptionService.pauseSubscription(id, userId, new Date(pauseUntil));
      
      res.json({
        success: true,
        data: subscription
      });
    } catch (error) {
      next(error);
    }
  }

  async resumeSubscription(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;
      
      const subscription = await subscriptionService.resumeSubscription(id, userId);
      
      res.json({
        success: true,
        data: subscription
      });
    } catch (error) {
      next(error);
    }
  }

  async getAvailablePlans(req: Request, res: Response, next: NextFunction) {
    try {
      const plans = await subscriptionService.getAvailablePlans();
      
      res.json({
        success: true,
        data: plans
      });
    } catch (error) {
      next(error);
    }
  }
}
