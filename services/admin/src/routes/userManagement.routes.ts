import { Router } from 'express';
import userManagementController from '../controllers/userManagement.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);
router.use(authorize('SUPER_ADMIN', 'ADMIN', 'MODERATOR'));

router.get('/', userManagementController.getAllUsers.bind(userManagementController));
router.get('/:userId', userManagementController.getUserDetails.bind(userManagementController));
router.post('/:userId/suspend', userManagementController.suspendUser.bind(userManagementController));
router.post('/:userId/activate', userManagementController.activateUser.bind(userManagementController));
router.delete('/:userId', authorize('SUPER_ADMIN'), userManagementController.deleteUser.bind(userManagementController));

export default router;
