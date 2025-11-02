import { Router } from 'express';
import { UserController } from '../controllers/user.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validation.middleware';
import { userSchemas } from '../schemas/user.schemas';

const router = Router();
const userController = new UserController();

router.get('/:id', authenticate, userController.getUser);
router.put('/:id', authenticate, validateRequest(userSchemas.updateUser), userController.updateUser);
router.delete('/:id', authenticate, userController.deleteUser);
router.get('/:id/stats', authenticate, userController.getUserStats);
router.get('/:id/activity', authenticate, userController.getUserActivity);
router.post('/:id/suspend', authenticate, userController.suspendUser);
router.post('/:id/unsuspend', authenticate, userController.unsuspendUser);
router.get('/:id/verification-status', authenticate, userController.getVerificationStatus);
router.post('/:id/verify-email', authenticate, userController.verifyEmail);
router.post('/:id/verify-phone', authenticate, userController.verifyPhone);
router.get('/search', authenticate, userController.searchUsers);

export { router as userRouter };
