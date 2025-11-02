import { Request, Response, NextFunction } from 'express';
import userManagementService from '../services/userManagement.service';
import adminService from '../services/admin.service';
import { logger } from '../utils/logger';

export class UserManagementController {
  async getAllUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const filters = {
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 20,
        search: req.query.search as string,
        status: req.query.status as string,
      };

      const result = await userManagementService.getAllUsers(filters);

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      logger.error('Error in getAllUsers:', error);
      next(error);
    }
  }

  async getUserDetails(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = req.params;
      const user = await userManagementService.getUserDetails(userId);

      res.json({
        success: true,
        data: user,
      });
    } catch (error) {
      logger.error('Error in getUserDetails:', error);
      next(error);
    }
  }

  async suspendUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = req.params;
      const { reason } = req.body;

      await userManagementService.suspendUser(userId, reason);

      await adminService.logAudit({
        adminId: req.admin!.adminId,
        action: 'SUSPEND_USER',
        resource: 'user',
        resourceId: userId,
        changes: { reason },
      });

      res.json({
        success: true,
        message: 'User suspended successfully',
      });
    } catch (error) {
      logger.error('Error in suspendUser:', error);
      next(error);
    }
  }

  async activateUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = req.params;

      await userManagementService.activateUser(userId);

      await adminService.logAudit({
        adminId: req.admin!.adminId,
        action: 'ACTIVATE_USER',
        resource: 'user',
        resourceId: userId,
      });

      res.json({
        success: true,
        message: 'User activated successfully',
      });
    } catch (error) {
      logger.error('Error in activateUser:', error);
      next(error);
    }
  }

  async deleteUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = req.params;

      await userManagementService.deleteUser(userId);

      await adminService.logAudit({
        adminId: req.admin!.adminId,
        action: 'DELETE_USER',
        resource: 'user',
        resourceId: userId,
      });

      res.json({
        success: true,
        message: 'User deleted successfully',
      });
    } catch (error) {
      logger.error('Error in deleteUser:', error);
      next(error);
    }
  }
}

export default new UserManagementController();
