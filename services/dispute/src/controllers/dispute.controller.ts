import { Request, Response, NextFunction } from 'express';
import { DisputeService } from '../services/dispute.service';
import { createDisputeSchema, updateDisputeSchema } from '@local-service-exchange/shared/validators/disputeValidator';

const disputeService = new DisputeService();

export class DisputeController {
  async createDispute(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      const validatedData = createDisputeSchema.parse(req.body);
      
      const dispute = await disputeService.createDispute(userId, validatedData);
      
      res.status(201).json({
        success: true,
        data: dispute
      });
    } catch (error) {
      next(error);
    }
  }

  async getDispute(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;
      
      const dispute = await disputeService.getDisputeById(id, userId);
      
      res.json({
        success: true,
        data: dispute
      });
    } catch (error) {
      next(error);
    }
  }

  async getUserDisputes(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      const { page = 1, pageSize = 10, status } = req.query;
      
      const disputes = await disputeService.getUserDisputes(
        userId,
        Number(page),
        Number(pageSize),
        status as string
      );
      
      res.json({
        success: true,
        data: disputes
      });
    } catch (error) {
      next(error);
    }
  }

  async updateDispute(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;
      const validatedData = updateDisputeSchema.parse(req.body);
      
      const dispute = await disputeService.updateDispute(id, userId, validatedData);
      
      res.json({
        success: true,
        data: dispute
      });
    } catch (error) {
      next(error);
    }
  }

  async addMessage(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;
      const { message, attachments } = req.body;
      
      const result = await disputeService.addMessage(id, userId, message, attachments);
      
      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async escalateDispute(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;
      const { reason, priority } = req.body;
      
      const dispute = await disputeService.escalateDispute(id, userId, reason, priority);
      
      res.json({
        success: true,
        data: dispute
      });
    } catch (error) {
      next(error);
    }
  }

  async resolveDispute(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const adminId = req.user?.id;
      const { resolution, resolutionType } = req.body;
      
      const dispute = await disputeService.resolveDispute(id, adminId, resolution, resolutionType);
      
      res.json({
        success: true,
        data: dispute
      });
    } catch (error) {
      next(error);
    }
  }
}
