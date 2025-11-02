import { Router } from 'express';
import { NotificationController } from '../controllers/notification.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { validationMiddleware } from '../middleware/validation.middleware';
import { errorHandler } from '../middleware/error.middleware';

const router = Router();
const notificationController = new NotificationController();

router.use(authMiddleware);

router.get('/', notificationController.getNotifications.bind(notificationController));
router.get('/unread', notificationController.getUnreadNotifications.bind(notificationController));
router.get('/:id', notificationController.getNotificationById.bind(notificationController));
router.patch('/:id/read', notificationController.markAsRead.bind(notificationController));
router.patch('/read-all', notificationController.markAllAsRead.bind(notificationController));
router.delete('/:id', notificationController.deleteNotification.bind(notificationController));
router.get('/preferences', notificationController.getPreferences.bind(notificationController));
router.put('/preferences', validationMiddleware, notificationController.updatePreferences.bind(notificationController));

router.use(errorHandler);

export default router;
