import { Router } from 'express';
import { PortfolioController } from '../controllers/portfolio.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validation.middleware';
import { portfolioSchemas } from '../schemas/portfolio.schemas';
import { upload } from '../middleware/upload.middleware';

const router = Router();
const portfolioController = new PortfolioController();

router.get('/:userId', authenticate, portfolioController.getPortfolio);
router.post('/:userId', authenticate, upload.array('media', 10), validateRequest(portfolioSchemas.createItem), portfolioController.createItem);
router.put('/:userId/:itemId', authenticate, validateRequest(portfolioSchemas.updateItem), portfolioController.updateItem);
router.delete('/:userId/:itemId', authenticate, portfolioController.deleteItem);
router.post('/:userId/:itemId/feature', authenticate, portfolioController.featureItem);
router.post('/:userId/:itemId/media', authenticate, upload.array('media', 5), portfolioController.addMedia);
router.delete('/:userId/:itemId/media/:mediaId', authenticate, portfolioController.removeMedia);

export { router as portfolioRouter };
