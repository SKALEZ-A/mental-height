import { Request, Response } from 'express';
import { AdminService } from '../services/admin.service';
import { ResponseBuilder } from '../../../packages/shared/utils/apiResponse';

export class AdminController {
  private adminService: AdminService;

  constructor() {
    this.adminService = new AdminService();
  }

  async getDashboard(req: Request, res: Response): Promise<void> {
    try {
      const dashboard = await this.adminService.getDashboardData();
      res.json(ResponseBuilder.success(dashboard));
    } catch (error: any) {
      res.status(500).json(ResponseBuilder.error(error.message));
    }
  }

  async getStats(req: Request, res: Response): Promise<void> {
    try {
      const stats = await this.adminService.getSystemStats();
      res.json(ResponseBuilder.success(stats));
    } catch (error: any) {
      res.status(500).json(ResponseBuilder.error(error.message));
    }
  }

  async bulkUpdate(req: Request, res: Response): Promise<void> {
    try {
      const result = await this.adminService.performBulkUpdate(req.body);
      res.json(ResponseBuilder.success(result));
    } catch (error: any) {
      res.status(500).json(ResponseBuilder.error(error.message));
    }
  }

  async exportData(req: Request, res: Response): Promise<void> {
    try {
      const data = await this.adminService.exportData(req.body);
      res.json(ResponseBuilder.success(data));
    } catch (error: any) {
      res.status(500).json(ResponseBuilder.error(error.message));
    }
  }

  async importData(req: Request, res: Response): Promise<void> {
    try {
      const result = await this.adminService.importData(req.body);
      res.json(ResponseBuilder.success(result));
    } catch (error: any) {
      res.status(500).json(ResponseBuilder.error(error.message));
    }
  }

  async getAuditLogs(req: Request, res: Response): Promise<void> {
    try {
      const logs = await this.adminService.getAuditLogs(req.query);
      res.json(ResponseBuilder.success(logs));
    } catch (error: any) {
      res.status(500).json(ResponseBuilder.error(error.message));
    }
  }

  async getSystemHealth(req: Request, res: Response): Promise<void> {
    try {
      const health = await this.adminService.checkSystemHealth();
      res.json(ResponseBuilder.success(health));
    } catch (error: any) {
      res.status(500).json(ResponseBuilder.error(error.message));
    }
  }

  async toggleMaintenanceMode(req: Request, res: Response): Promise<void> {
    try {
      const result = await this.adminService.toggleMaintenanceMode(req.body.enabled);
      res.json(ResponseBuilder.success(result));
    } catch (error: any) {
      res.status(500).json(ResponseBuilder.error(error.message));
    }
  }

  async generateReports(req: Request, res: Response): Promise<void> {
    try {
      const report = await this.adminService.generateReport(req.query);
      res.json(ResponseBuilder.success(report));
    } catch (error: any) {
      res.status(500).json(ResponseBuilder.error(error.message));
    }
  }

  async broadcastNotification(req: Request, res: Response): Promise<void> {
    try {
      const result = await this.adminService.broadcastNotification(req.body);
      res.json(ResponseBuilder.success(result));
    } catch (error: any) {
      res.status(500).json(ResponseBuilder.error(error.message));
    }
  }
}
