import { Router } from 'express';
import { ServiceController } from '../controllers/service.controller';
import { authMiddleware, requireRole } from '../middleware/auth.middleware';
import { validationMiddleware } from '../middleware/validation.middleware';
import { uploadMiddleware } from '../middleware/upload.middleware';
import {
  createServiceSchema,
  updateServiceSchema,
  searchServicesSchema,
  addServiceImageSchema,
  updatePricingSchema,
} from '../schemas/service.schemas';

const router = Router();
const serviceController = new ServiceController();

// Public routes
router.get(
  '/search',
  validationMiddleware(searchServicesSchema),
  serviceController.searchServices
);

router.get('/categories', serviceController.getCategories);
router.get('/featured', serviceController.getFeaturedServices);
router.get('/popular', serviceController.getPopularServices);
router.get('/nearby', serviceController.getNearbyServices);
router.get('/:serviceId', serviceController.getServiceById);
router.get('/:serviceId/reviews', serviceController.getServiceReviews);
router.get('/:serviceId/availability', serviceController.getServiceAvailability);

// Protected routes - require authentication
router.use(authMiddleware);

router.post(
  '/',
  requireRole('provider', 'admin'),
  validationMiddleware(createServiceSchema),
  serviceController.createService
);

router.get('/my/services', serviceController.getMyServices);

router.patch(
  '/:serviceId',
  requireRole('provider', 'admin'),
  validationMiddleware(updateServiceSchema),
  serviceController.updateService
);

router.delete(
  '/:serviceId',
  requireRole('provider', 'admin'),
  serviceController.deleteService
);

router.post(
  '/:serviceId/images',
  requireRole('provider', 'admin'),
  uploadMiddleware.array('images', 10),
  validationMiddleware(addServiceImageSchema),
  serviceController.addServiceImages
);

router.delete(
  '/:serviceId/images/:imageId',
  requireRole('provider', 'admin'),
  serviceController.deleteServiceImage
);

router.patch(
  '/:serviceId/pricing',
  requireRole('provider', 'admin'),
  validationMiddleware(updatePricingSchema),
  serviceController.updatePricing
);

router.post(
  '/:serviceId/publish',
  requireRole('provider', 'admin'),
  serviceController.publishService
);

router.post(
  '/:serviceId/unpublish',
  requireRole('provider', 'admin'),
  serviceController.unpublishService
);

router.post(
  '/:serviceId/duplicate',
  requireRole('provider', 'admin'),
  serviceController.duplicateService
);

// Admin only routes
router.post(
  '/:serviceId/feature',
  requireRole('admin'),
  serviceController.featureService
);

router.post(
  '/:serviceId/unfeature',
  requireRole('admin'),
  serviceController.unfeatureService
);

router.post(
  '/:serviceId/approve',
  requireRole('admin'),
  serviceController.approveService
);

router.post(
  '/:serviceId/reject',
  requireRole('admin'),
  serviceController.rejectService
);

// Analytics routes
router.get('/:serviceId/analytics', serviceController.getServiceAnalytics);
router.get('/:serviceId/performance', serviceController.getServicePerformance);

export default router;
