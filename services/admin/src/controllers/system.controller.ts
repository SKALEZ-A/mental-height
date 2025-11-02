import { Request, Response, NextFunction } from 'express';
import systemService from '../services/system.service';
import { logger } from '../utils/logger';

export class SystemController {
  async getSystemMetrics(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const metrics = await systemService.getSystemMetrics();

      res.json({
        success: true,
        data: metrics,
      });
    } catch (error) {
      logger.error('Error in getSystemMetrics:', error);
      next(error);
    }
  }

  async getAuditLogs(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const filters = {
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 50,
        adminId: req.query.adminId as string,
        action: req.query.action as string,
        resource: req.query.resource as string,
      };

      const logs = await systemService.getAuditLogs(filters);

      res.json({
        success: true,
        data: logs,
      });
    } catch (error) {
      logger.error('Error in getAuditLogs:', error);
      next(error);
    }
  }

  async healthCheck(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const health = await systemService.healthCheck();

      res.json({
        success: true,
        data: health,
      });
    } catch (error) {
      logger.error('Error in healthCheck:', error);
      next(error);
    }
  }
}

export default new SystemController();
