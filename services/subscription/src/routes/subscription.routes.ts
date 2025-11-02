import { Router } from 'express';
import { SubscriptionController } from '../controllers/subscription.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();
const subscriptionController = new SubscriptionController();

router.post(
  '/',
  authMiddleware,
  subscriptionController.createSubscription.bind(subscriptionController)
);

router.get(
  '/',
  authMiddleware,
  subscriptionController.getUserSubscriptions.bind(subscriptionController)
);

router.get(
  '/:id',
  authMiddleware,
  subscriptionController.getSubscription.bind(subscriptionController)
);

router.patch(
  '/:id',
  authMiddleware,
  subscriptionController.updateSubscription.bind(subscriptionController)
);

router.post(
  '/:id/cancel',
  authMiddleware,
  subscriptionController.cancelSubscription.bind(subscriptionController)
);

router.post(
  '/:id/pause',
  authMiddleware,
  subscriptionController.pauseSubscription.bind(subscriptionController)
);

router.post(
  '/:id/resume',
  authMiddleware,
  subscriptionController.resumeSubscription.bind(subscriptionController)
);

router.get(
  '/plans/available',
  subscriptionController.getAvailablePlans.bind(subscriptionController)
);

export default router;
