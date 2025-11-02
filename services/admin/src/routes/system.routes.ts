import { Router } from 'express';
import systemController from '../controllers/system.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);
router.use(authorize('SUPER_ADMIN', 'ADMIN'));

router.get('/metrics', systemController.getSystemMetrics.bind(systemController));
router.get('/audit-logs', systemController.getAuditLogs.bind(systemController));
router.get('/health-check', systemController.healthCheck.bind(systemController));

export default router;
