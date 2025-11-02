import { Router } from 'express';
import { AnalyticsController } from '../controllers/analytics.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { errorHandler } from '../middleware/error.middleware';

const router = Router();
const analyticsController = new AnalyticsController();

router.use(authMiddleware);

router.get('/overview', analyticsController.getOverview.bind(analyticsController));
router.get('/user-metrics', analyticsController.getUserMetrics.bind(analyticsController));
router.get('/service-metrics', analyticsController.getServiceMetrics.bind(analyticsController));
router.get('/booking-metrics', analyticsController.getBookingMetrics.bind(analyticsController));
router.get('/revenue-metrics', analyticsController.getRevenueMetrics.bind(analyticsController));
router.post('/track-event', analyticsController.trackEvent.bind(analyticsController));
router.get('/reports/:reportType', analyticsController.generateReport.bind(analyticsController));

router.use(errorHandler);

export default router;
