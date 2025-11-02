import { Router } from 'express';
import { PaymentController } from '../controllers/payment.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validation.middleware';
import { paymentSchemas } from '../schemas/payment.schemas';

const router = Router();
const paymentController = new PaymentController();

// Payment intents
router.post('/intent', authenticate, validateRequest(paymentSchemas.createIntent), paymentController.createPaymentIntent);
router.post('/confirm', authenticate, validateRequest(paymentSchemas.confirmPayment), paymentController.confirmPayment);

// Payment management
router.get('/:paymentId', authenticate, paymentController.getPayment);
router.get('/', authenticate, paymentController.getUserPayments);

// Payment methods
router.post('/methods/stripe', authenticate, paymentController.createStripePaymentMethod);
router.get('/methods', authenticate, paymentController.getPaymentMethods);
router.delete('/methods/:methodId', authenticate, paymentController.deletePaymentMethod);

// PayPal
router.post('/paypal/orders', authenticate, paymentController.createPayPalOrder);
router.post('/paypal/capture', authenticate, paymentController.capturePayPalOrder);

// Cryptocurrency
router.post('/crypto', authenticate, paymentController.createCryptoPayment);
router.post('/crypto/verify', authenticate, paymentController.verifyCryptoPayment);

// Escrow
router.post('/escrow', authenticate, paymentController.createEscrow);
router.post('/escrow/fund', authenticate, paymentController.fundEscrow);
router.post('/escrow/release', authenticate, paymentController.releaseEscrow);

// Refunds
router.post('/refunds', authenticate, paymentController.requestRefund);
router.post('/refunds/process', authenticate, paymentController.processRefund);

// Analytics
router.get('/history/transactions', authenticate, paymentController.getTransactionHistory);
router.get('/analytics', authenticate, paymentController.getPaymentAnalytics);

// Webhooks
router.post('/webhooks/stripe', paymentController.webhookStripe);
router.post('/webhooks/paypal', paymentController.webhookPayPal);

export default router;
