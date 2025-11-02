import { Request, Response, NextFunction } from 'express';
import { ServiceManagementService } from '../services/serviceManagement.service';
import { AppError } from '../utils/errors';
import logger from '../utils/logger';

export class ServiceController {
  private serviceManagementService: ServiceManagementService;

  constructor() {
    this.serviceManagementService = new ServiceManagementService();
  }

  createService = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const serviceData = req.body;
      const files = req.files as Express.Multer.File[];
      const providerId = (req as any).user.id;

      const service = await this.serviceManagementService.createService(providerId, serviceData, files);

      logger.info(`Service created: ${service.id} by provider ${providerId}`);
      res.status(201).json({ success: true, data: service });
    } catch (error) {
      next(error);
    }
  };

  getServices = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page = 1, limit = 20, category, minPrice, maxPrice, location, radius } = req.query;

      const filters = {
        category: category as string,
        minPrice: minPrice ? Number(minPrice) : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        location: location as string,
        radius: radius ? Number(radius) : undefined
      };

      const result = await this.serviceManagementService.getServices({
        page: Number(page),
        limit: Number(limit),
        filters
      });

      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  };

  getServiceById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const service = await this.serviceManagementService.getServiceById(id);

      if (!service) {
        throw new AppError('Service not found', 404);
      }

      // Increment view count
      await this.serviceManagementService.incrementViewCount(id);

      res.json({ success: true, data: service });
    } catch (error) {
      next(error);
    }
  };

  updateService = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const updateData = req.body;
      const userId = (req as any).user.id;

      const service = await this.serviceManagementService.updateService(id, userId, updateData);

      logger.info(`Service updated: ${id}`);
      res.json({ success: true, data: service });
    } catch (error) {
      next(error);
    }
  };

  deleteService = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = (req as any).user.id;

      await this.serviceManagementService.deleteService(id, userId);

      logger.info(`Service deleted: ${id}`);
      res.json({ success: true, message: 'Service deleted successfully' });
    } catch (error) {
      next(error);
    }
  };

  activateService = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = (req as any).user.id;

      await this.serviceManagementService.activateService(id, userId);

      logger.info(`Service activated: ${id}`);
      res.json({ success: true, message: 'Service activated successfully' });
    } catch (error) {
      next(error);
    }
  };

  deactivateService = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = (req as any).user.id;

      await this.serviceManagementService.deactivateService(id, userId);

      logger.info(`Service deactivated: ${id}`);
      res.json({ success: true, message: 'Service deactivated successfully' });
    } catch (error) {
      next(error);
    }
  };

  featureService = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const { featured } = req.body;
      const userId = (req as any).user.id;

      await this.serviceManagementService.featureService(id, userId, featured);

      logger.info(`Service featured status updated: ${id}`);
      res.json({ success: true, message: 'Service featured status updated' });
    } catch (error) {
      next(error);
    }
  };

  getServiceStats = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const stats = await this.serviceManagementService.getServiceStats(id);

      res.json({ success: true, data: stats });
    } catch (error) {
      next(error);
    }
  };

  addMedia = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const files = req.files as Express.Multer.File[];
      const userId = (req as any).user.id;

      if (!files || files.length === 0) {
        throw new AppError('No media files uploaded', 400);
      }

      const mediaUrls = await this.serviceManagementService.addMedia(id, userId, files);

      logger.info(`Media added to service: ${id}`);
      res.json({ success: true, data: { mediaUrls } });
    } catch (error) {
      next(error);
    }
  };

  removeMedia = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id, mediaId } = req.params;
      const userId = (req as any).user.id;

      await this.serviceManagementService.removeMedia(id, userId, mediaId);

      logger.info(`Media removed from service: ${id}`);
      res.json({ success: true, message: 'Media removed successfully' });
    } catch (error) {
      next(error);
    }
  };

  getProviderServices = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { providerId } = req.params;
      const { page = 1, limit = 20, active } = req.query;

      const services = await this.serviceManagementService.getProviderServices(providerId, {
        page: Number(page),
        limit: Number(limit),
        active: active === 'true'
      });

      res.json({ success: true, data: services });
    } catch (error) {
      next(error);
    }
  };

  getServicesByCategory = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { category } = req.params;
      const { page = 1, limit = 20 } = req.query;

      const services = await this.serviceManagementService.getServicesByCategory(category, {
        page: Number(page),
        limit: Number(limit)
      });

      res.json({ success: true, data: services });
    } catch (error) {
      next(error);
    }
  };
}
