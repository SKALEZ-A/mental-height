import { Request, Response, NextFunction } from 'express';
import { UserService } from '../services/user.service';
import { AppError } from '../utils/errors';
import logger from '../utils/logger';

export class UserController {
  private userService: UserService;

  constructor() {
    this.userService = new UserService();
  }

  getUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const user = await this.userService.getUserById(id);
      
      if (!user) {
        throw new AppError('User not found', 404);
      }

      res.json({ success: true, data: user });
    } catch (error) {
      next(error);
    }
  };

  updateUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const updateData = req.body;
      
      const user = await this.userService.updateUser(id, updateData);
      
      logger.info(`User ${id} updated successfully`);
      res.json({ success: true, data: user });
    } catch (error) {
      next(error);
    }
  };

  deleteUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      
      await this.userService.deleteUser(id);
      
      logger.info(`User ${id} deleted successfully`);
      res.json({ success: true, message: 'User deleted successfully' });
    } catch (error) {
      next(error);
    }
  };

  getUserStats = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const stats = await this.userService.getUserStats(id);
      
      res.json({ success: true, data: stats });
    } catch (error) {
      next(error);
    }
  };

  getUserActivity = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const { page = 1, limit = 20 } = req.query;
      
      const activity = await this.userService.getUserActivity(id, {
        page: Number(page),
        limit: Number(limit)
      });
      
      res.json({ success: true, data: activity });
    } catch (error) {
      next(error);
    }
  };

  suspendUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const { reason, duration } = req.body;
      
      await this.userService.suspendUser(id, reason, duration);
      
      logger.warn(`User ${id} suspended: ${reason}`);
      res.json({ success: true, message: 'User suspended successfully' });
    } catch (error) {
      next(error);
    }
  };

  unsuspendUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      
      await this.userService.unsuspendUser(id);
      
      logger.info(`User ${id} unsuspended`);
      res.json({ success: true, message: 'User unsuspended successfully' });
    } catch (error) {
      next(error);
    }
  };

  getVerificationStatus = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const status = await this.userService.getVerificationStatus(id);
      
      res.json({ success: true, data: status });
    } catch (error) {
      next(error);
    }
  };

  verifyEmail = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const { token } = req.body;
      
      await this.userService.verifyEmail(id, token);
      
      logger.info(`Email verified for user ${id}`);
      res.json({ success: true, message: 'Email verified successfully' });
    } catch (error) {
      next(error);
    }
  };

  verifyPhone = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const { code } = req.body;
      
      await this.userService.verifyPhone(id, code);
      
      logger.info(`Phone verified for user ${id}`);
      res.json({ success: true, message: 'Phone verified successfully' });
    } catch (error) {
      next(error);
    }
  };

  searchUsers = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { query, accountType, status, page = 1, limit = 20 } = req.query;
      
      const results = await this.userService.searchUsers({
        query: query as string,
        accountType: accountType as string,
        status: status as string,
        page: Number(page),
        limit: Number(limit)
      });
      
      res.json({ success: true, data: results });
    } catch (error) {
      next(error);
    }
  };
}
