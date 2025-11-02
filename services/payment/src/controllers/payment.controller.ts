import { Request, Response, NextFunction } from 'express';
import { PaymentService } from '../services/payment.service';
import { StripeService } from '../services/stripe.service';
import { PayPalService } from '../services/paypal.service';
import { CryptoService } from '../services/crypto.service';
import { EscrowService } from '../services/escrow.service';
import { RefundService } from '../services/refund.service';
import { ApiError } from '../utils/errors';
import logger from '../utils/logger';

export class PaymentController {
  private paymentService: PaymentService;
  private stripeService: StripeService;
  private paypalService: PayPalService;
  private cryptoService: CryptoService;
  private escrowService: EscrowService;
  private refundService: RefundService;

  constructor() {
    this.paymentService = new PaymentService();
    this.stripeService = new StripeService();
    this.paypalService = new PayPalService();
    this.cryptoService = new CryptoService();
    this.escrowService = new EscrowService();
    this.refundService = new RefundService();
  }

  createPaymentIntent = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { bookingId, paymentMethod } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      const result = await this.paymentService.createPaymentIntent({
        bookingId,
        paymentMethod,
        userId
      });

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  };

  confirmPayment = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { paymentId, paymentMethodId } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      const result = await this.paymentService.confirmPayment({
        paymentId,
        paymentMethodId,
        userId
      });

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  };

  getPayment = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { paymentId } = req.params;
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      const payment = await this.paymentService.getPayment(paymentId, userId);

      res.json({
        success: true,
        data: payment
      });
    } catch (error) {
      next(error);
    }
  };

  getUserPayments = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;
      const { page = 1, limit = 20, type } = req.query;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      const payments = await this.paymentService.getUserPayments({
        userId,
        page: Number(page),
        limit: Number(limit),
        type: type as string
      });

      res.json({
        success: true,
        data: payments
      });
    } catch (error) {
      next(error);
    }
  };

  createStripePaymentMethod = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { token, type } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      const paymentMethod = await this.stripeService.createPaymentMethod({
        userId,
        token,
        type
      });

      res.json({
        success: true,
        data: paymentMethod
      });
    } catch (error) {
      next(error);
    }
  };

  getPaymentMethods = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      const paymentMethods = await this.paymentService.getPaymentMethods(userId);

      res.json({
        success: true,
        data: paymentMethods
      });
    } catch (error) {
      next(error);
    }
  };

  deletePaymentMethod = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { methodId } = req.params;
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      await this.paymentService.deletePaymentMethod(methodId, userId);

      res.json({
        success: true,
        message: 'Payment method deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  createPayPalOrder = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { bookingId } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      const order = await this.paypalService.createOrder({
        bookingId,
        userId
      });

      res.json({
        success: true,
        data: order
      });
    } catch (error) {
      next(error);
    }
  };

  capturePayPalOrder = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { orderId } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      const result = await this.paypalService.captureOrder(orderId, userId);

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  };

  createCryptoPayment = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { bookingId, cryptocurrency } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      const payment = await this.cryptoService.createPayment({
        bookingId,
        cryptocurrency,
        userId
      });

      res.json({
        success: true,
        data: payment
      });
    } catch (error) {
      next(error);
    }
  };

  verifyCryptoPayment = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { paymentId, transactionHash } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      const result = await this.cryptoService.verifyPayment({
        paymentId,
        transactionHash,
        userId
      });

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  };

  createEscrow = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { bookingId, milestones } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      const escrow = await this.escrowService.createEscrow({
        bookingId,
        milestones,
        userId
      });

      res.json({
        success: true,
        data: escrow
      });
    } catch (error) {
      next(error);
    }
  };

  fundEscrow = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { escrowId, paymentMethodId } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      const result = await this.escrowService.fundEscrow({
        escrowId,
        paymentMethodId,
        userId
      });

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  };

  releaseEscrow = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { escrowId, milestoneId } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      const result = await this.escrowService.releaseFunds({
        escrowId,
        milestoneId,
        userId
      });

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  };

  requestRefund = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { paymentId, reason, amount } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      const refund = await this.refundService.requestRefund({
        paymentId,
        reason,
        amount,
        userId
      });

      res.json({
        success: true,
        data: refund
      });
    } catch (error) {
      next(error);
    }
  };

  processRefund = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { refundId, approved } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      const result = await this.refundService.processRefund({
        refundId,
        approved,
        userId
      });

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  };

  getTransactionHistory = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;
      const { startDate, endDate, page = 1, limit = 50 } = req.query;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      const history = await this.paymentService.getTransactionHistory({
        userId,
        startDate: startDate ? new Date(startDate as string) : undefined,
        endDate: endDate ? new Date(endDate as string) : undefined,
        page: Number(page),
        limit: Number(limit)
      });

      res.json({
        success: true,
        data: history
      });
    } catch (error) {
      next(error);
    }
  };

  getPaymentAnalytics = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;
      const { period = '30d' } = req.query;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      const analytics = await this.paymentService.getPaymentAnalytics({
        userId,
        period: period as string
      });

      res.json({
        success: true,
        data: analytics
      });
    } catch (error) {
      next(error);
    }
  };

  webhookStripe = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const signature = req.headers['stripe-signature'] as string;
      
      await this.stripeService.handleWebhook(req.body, signature);

      res.json({ received: true });
    } catch (error) {
      next(error);
    }
  };

  webhookPayPal = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await this.paypalService.handleWebhook(req.body);

      res.json({ received: true });
    } catch (error) {
      next(error);
    }
  };
}
