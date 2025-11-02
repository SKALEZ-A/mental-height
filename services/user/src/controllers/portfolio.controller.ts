import { Request, Response, NextFunction } from 'express';
import { PortfolioService } from '../services/portfolio.service';
import { AppError } from '../utils/errors';
import logger from '../utils/logger';

export class PortfolioController {
  private portfolioService: PortfolioService;

  constructor() {
    this.portfolioService = new PortfolioService();
  }

  getPortfolio = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId } = req.params;
      const portfolio = await this.portfolioService.getPortfolio(userId);
      
      res.json({ success: true, data: portfolio });
    } catch (error) {
      next(error);
    }
  };

  createItem = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId } = req.params;
      const itemData = req.body;
      const files = req.files as Express.Multer.File[];
      
      const item = await this.portfolioService.createItem(userId, itemData, files);
      
      logger.info(`Portfolio item created for user ${userId}`);
      res.json({ success: true, data: item });
    } catch (error) {
      next(error);
    }
  };

  updateItem = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId, itemId } = req.params;
      const updateData = req.body;
      
      const item = await this.portfolioService.updateItem(userId, itemId, updateData);
      
      logger.info(`Portfolio item ${itemId} updated for user ${userId}`);
      res.json({ success: true, data: item });
    } catch (error) {
      next(error);
    }
  };

  deleteItem = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId, itemId } = req.params;
      
      await this.portfolioService.deleteItem(userId, itemId);
      
      logger.info(`Portfolio item ${itemId} deleted for user ${userId}`);
      res.json({ success: true, message: 'Portfolio item deleted successfully' });
    } catch (error) {
      next(error);
    }
  };

  featureItem = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId, itemId } = req.params;
      const { featured } = req.body;
      
      await this.portfolioService.featureItem(userId, itemId, featured);
      
      logger.info(`Portfolio item ${itemId} featured status updated for user ${userId}`);
      res.json({ success: true, message: 'Portfolio item featured status updated' });
    } catch (error) {
      next(error);
    }
  };

  addMedia = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId, itemId } = req.params;
      const files = req.files as Express.Multer.File[];
      
      if (!files || files.length === 0) {
        throw new AppError('No media files uploaded', 400);
      }

      const mediaUrls = await this.portfolioService.addMedia(userId, itemId, files);
      
      logger.info(`Media added to portfolio item ${itemId} for user ${userId}`);
      res.json({ success: true, data: { mediaUrls } });
    } catch (error) {
      next(error);
    }
  };

  removeMedia = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId, itemId, mediaId } = req.params;
      
      await this.portfolioService.removeMedia(userId, itemId, mediaId);
      
      logger.info(`Media ${mediaId} removed from portfolio item ${itemId} for user ${userId}`);
      res.json({ success: true, message: 'Media removed successfully' });
    } catch (error) {
      next(error);
    }
  };
}
