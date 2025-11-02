import { Router } from 'express';
import { DisputeController } from '../controllers/dispute.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { validationMiddleware } from '../middleware/validation.middleware';

const router = Router();
const disputeController = new DisputeController();

router.post(
  '/',
  authMiddleware,
  disputeController.createDispute.bind(disputeController)
);

router.get(
  '/',
  authMiddleware,
  disputeController.getUserDisputes.bind(disputeController)
);

router.get(
  '/:id',
  authMiddleware,
  disputeController.getDispute.bind(disputeController)
);

router.patch(
  '/:id',
  authMiddleware,
  disputeController.updateDispute.bind(disputeController)
);

router.post(
  '/:id/messages',
  authMiddleware,
  disputeController.addMessage.bind(disputeController)
);

router.post(
  '/:id/escalate',
  authMiddleware,
  disputeController.escalateDispute.bind(disputeController)
);

router.post(
  '/:id/resolve',
  authMiddleware,
  disputeController.resolveDispute.bind(disputeController)
);

export default router;
