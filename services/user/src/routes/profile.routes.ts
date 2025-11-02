import { Router } from 'express';
import { ProfileController } from '../controllers/profile.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validation.middleware';
import { profileSchemas } from '../schemas/profile.schemas';
import { upload } from '../middleware/upload.middleware';

const router = Router();
const profileController = new ProfileController();

router.get('/:userId', authenticate, profileController.getProfile);
router.put('/:userId', authenticate, validateRequest(profileSchemas.updateProfile), profileController.updateProfile);
router.post('/:userId/avatar', authenticate, upload.single('avatar'), profileController.uploadAvatar);
router.get('/:userId/availability', authenticate, profileController.getAvailability);
router.put('/:userId/availability', authenticate, validateRequest(profileSchemas.updateAvailability), profileController.updateAvailability);
router.post('/:userId/skills', authenticate, validateRequest(profileSchemas.addSkill), profileController.addSkill);
router.delete('/:userId/skills/:skillId', authenticate, profileController.removeSkill);
router.post('/:userId/certifications', authenticate, upload.single('document'), profileController.addCertification);
router.delete('/:userId/certifications/:certId', authenticate, profileController.removeCertification);
router.get('/:userId/preferences', authenticate, profileController.getPreferences);
router.put('/:userId/preferences', authenticate, validateRequest(profileSchemas.updatePreferences), profileController.updatePreferences);

export { router as profileRouter };
