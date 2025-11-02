import { Router } from 'express';
import { AdminController } from '../controllers/admin.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { errorHandler } from '../middleware/error.middleware';

const router = Router();
const adminController = new AdminController();

router.use(authMiddleware);

router.get('/dashboard', adminController.getDashboard.bind(adminController));
router.get('/stats', adminController.getStats.bind(adminController));
router.post('/actions/suspend-user', adminController.suspendUser.bind(adminController));
router.post('/actions/activate-user', adminController.activateUser.bind(adminController));
router.get('/audit-logs', adminController.getAuditLogs.bind(adminController));
router.get('/reports', adminController.generateReports.bind(adminController));

router.use(errorHandler);

export default router;
