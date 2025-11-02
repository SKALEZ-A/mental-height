import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { rateLimitMiddleware } from '../middleware/rateLimit.middleware';
import { validationMiddleware } from '../middleware/validation.middleware';
import {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  changePasswordSchema,
  enable2FASchema,
  verify2FASchema,
  oauthCallbackSchema,
  web3LoginSchema,
  web3VerifySchema,
} from '../schemas/auth.schemas';

const router = Router();
const authController = new AuthController();

// Public routes
router.post(
  '/register',
  rateLimitMiddleware({ windowMs: 15 * 60 * 1000, max: 5 }),
  validationMiddleware(registerSchema),
  authController.register
);

router.post(
  '/login',
  rateLimitMiddleware({ windowMs: 15 * 60 * 1000, max: 10 }),
  validationMiddleware(loginSchema),
  authController.login
);

router.post(
  '/refresh-token',
  rateLimitMiddleware({ windowMs: 15 * 60 * 1000, max: 20 }),
  validationMiddleware(refreshTokenSchema),
  authController.refreshToken
);

router.post(
  '/forgot-password',
  rateLimitMiddleware({ windowMs: 15 * 60 * 1000, max: 3 }),
  validationMiddleware(forgotPasswordSchema),
  authController.forgotPassword
);

router.post(
  '/reset-password',
  rateLimitMiddleware({ windowMs: 15 * 60 * 1000, max: 5 }),
  validationMiddleware(resetPasswordSchema),
  authController.resetPassword
);

router.post(
  '/verify-email',
  rateLimitMiddleware({ windowMs: 15 * 60 * 1000, max: 10 }),
  validationMiddleware(verifyEmailSchema),
  authController.verifyEmail
);

router.post(
  '/resend-verification',
  rateLimitMiddleware({ windowMs: 15 * 60 * 1000, max: 3 }),
  authController.resendVerification
);

// OAuth routes
router.get('/oauth/:provider', authController.initiateOAuth);
router.get(
  '/oauth/:provider/callback',
  validationMiddleware(oauthCallbackSchema),
  authController.handleOAuthCallback
);

// Web3 authentication routes
router.post(
  '/web3/challenge',
  rateLimitMiddleware({ windowMs: 15 * 60 * 1000, max: 10 }),
  validationMiddleware(web3LoginSchema),
  authController.generateWeb3Challenge
);

router.post(
  '/web3/verify',
  rateLimitMiddleware({ windowMs: 15 * 60 * 1000, max: 10 }),
  validationMiddleware(web3VerifySchema),
  authController.verifyWeb3Signature
);

// Protected routes
router.post('/logout', authMiddleware, authController.logout);

router.post(
  '/change-password',
  authMiddleware,
  rateLimitMiddleware({ windowMs: 15 * 60 * 1000, max: 5 }),
  validationMiddleware(changePasswordSchema),
  authController.changePassword
);

// 2FA routes
router.post(
  '/2fa/enable',
  authMiddleware,
  validationMiddleware(enable2FASchema),
  authController.enable2FA
);

router.post(
  '/2fa/verify',
  authMiddleware,
  validationMiddleware(verify2FASchema),
  authController.verify2FA
);

router.post('/2fa/disable', authMiddleware, authController.disable2FA);

router.get('/2fa/backup-codes', authMiddleware, authController.generateBackupCodes);

// Session management
router.get('/sessions', authMiddleware, authController.getSessions);
router.delete('/sessions/:sessionId', authMiddleware, authController.revokeSession);
router.delete('/sessions', authMiddleware, authController.revokeAllSessions);

// Account management
router.get('/me', authMiddleware, authController.getCurrentUser);
router.delete('/account', authMiddleware, authController.deleteAccount);

export default router;
