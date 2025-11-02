import Stripe from 'stripe';
import { PrismaClient } from '@prisma/client';
import { ApiError } from '../utils/errors';
import logger from '../utils/logger';

const prisma = new PrismaClient();

export class StripeService {
  private stripe: Stripe;

  constructor() {
    this.stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
      apiVersion: '2023-10-16'
    });
  }

  async createPaymentMethod(data: {
    userId: string;
    token: string;
    type: string;
  }) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: data.userId }
      });

      if (!user) {
        throw new ApiError(404, 'User not found');
      }

      let customerId = user.web3Address; // Assuming we store Stripe customer ID here

      if (!customerId) {
        const customer = await this.stripe.customers.create({
          email: user.email,
          name: `${user.firstName} ${user.lastName}`,
          metadata: {
            userId: user.id
          }
        });
        customerId = customer.id;

        await prisma.user.update({
          where: { id: user.id },
          data: { web3Address: customerId }
        });
      }

      const paymentMethod = await this.stripe.paymentMethods.attach(data.token, {
        customer: customerId
      });

      logger.info(`Payment method created for user: ${data.userId}`);

      return {
        id: paymentMethod.id,
        type: paymentMethod.type,
        card: paymentMethod.card ? {
          brand: paymentMethod.card.brand,
          last4: paymentMethod.card.last4,
          expMonth: paymentMethod.card.exp_month,
          expYear: paymentMethod.card.exp_year
        } : null
      };
    } catch (error: any) {
      logger.error('Stripe payment method creation failed:', error);
      throw new ApiError(500, error.message || 'Failed to create payment method');
    }
  }

  async createPaymentIntent(data: {
    amount: number;
    currency: string;
    customerId: string;
    paymentMethodId: string;
    metadata?: Record<string, string>;
  }) {
    try {
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: Math.round(data.amount * 100), // Convert to cents
        currency: data.currency.toLowerCase(),
        customer: data.customerId,
        payment_method: data.paymentMethodId,
        confirm: true,
        metadata: data.metadata,
        automatic_payment_methods: {
          enabled: true,
          allow_redirects: 'never'
        }
      });

      return {
        id: paymentIntent.id,
        status: paymentIntent.status,
        clientSecret: paymentIntent.client_secret
      };
    } catch (error: any) {
      logger.error('Stripe payment intent creation failed:', error);
      throw new ApiError(500, error.message || 'Failed to create payment intent');
    }
  }

  async confirmPaymentIntent(paymentIntentId: string) {
    try {
      const paymentIntent = await this.stripe.paymentIntents.confirm(paymentIntentId);

      return {
        id: paymentIntent.id,
        status: paymentIntent.status
      };
    } catch (error: any) {
      logger.error('Stripe payment confirmation failed:', error);
      throw new ApiError(500, error.message || 'Failed to confirm payment');
    }
  }

  async createRefund(data: {
    paymentIntentId: string;
    amount?: number;
    reason?: string;
  }) {
    try {
      const refund = await this.stripe.refunds.create({
        payment_intent: data.paymentIntentId,
        amount: data.amount ? Math.round(data.amount * 100) : undefined,
        reason: data.reason as any
      });

      return {
        id: refund.id,
        status: refund.status,
        amount: refund.amount / 100
      };
    } catch (error: any) {
      logger.error('Stripe refund creation failed:', error);
      throw new ApiError(500, error.message || 'Failed to create refund');
    }
  }

  async createPayout(data: {
    amount: number;
    currency: string;
    destination: string;
    metadata?: Record<string, string>;
  }) {
    try {
      const payout = await this.stripe.payouts.create({
        amount: Math.round(data.amount * 100),
        currency: data.currency.toLowerCase(),
        destination: data.destination,
        metadata: data.metadata
      });

      return {
        id: payout.id,
        status: payout.status,
        amount: payout.amount / 100
      };
    } catch (error: any) {
      logger.error('Stripe payout creation failed:', error);
      throw new ApiError(500, error.message || 'Failed to create payout');
    }
  }

  async createConnectedAccount(data: {
    email: string;
    country: string;
    type: 'express' | 'standard';
  }) {
    try {
      const account = await this.stripe.accounts.create({
        type: data.type,
        country: data.country,
        email: data.email,
        capabilities: {
          card_payments: { requested: true },
          transfers: { requested: true }
        }
      });

      return {
        id: account.id,
        type: account.type
      };
    } catch (error: any) {
      logger.error('Stripe connected account creation failed:', error);
      throw new ApiError(500, error.message || 'Failed to create connected account');
    }
  }

  async createAccountLink(accountId: string, refreshUrl: string, returnUrl: string) {
    try {
      const accountLink = await this.stripe.accountLinks.create({
        account: accountId,
        refresh_url: refreshUrl,
        return_url: returnUrl,
        type: 'account_onboarding'
      });

      return {
        url: accountLink.url
      };
    } catch (error: any) {
      logger.error('Stripe account link creation failed:', error);
      throw new ApiError(500, error.message || 'Failed to create account link');
    }
  }

  async handleWebhook(payload: any, signature: string) {
    try {
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';
      const event = this.stripe.webhooks.constructEvent(payload, signature, webhookSecret);

      logger.info(`Stripe webhook received: ${event.type}`);

      switch (event.type) {
        case 'payment_intent.succeeded':
          await this.handlePaymentIntentSucceeded(event.data.object as Stripe.PaymentIntent);
          break;
        case 'payment_intent.payment_failed':
          await this.handlePaymentIntentFailed(event.data.object as Stripe.PaymentIntent);
          break;
        case 'charge.refunded':
          await this.handleChargeRefunded(event.data.object as Stripe.Charge);
          break;
        case 'payout.paid':
          await this.handlePayoutPaid(event.data.object as Stripe.Payout);
          break;
        case 'payout.failed':
          await this.handlePayoutFailed(event.data.object as Stripe.Payout);
          break;
        default:
          logger.info(`Unhandled webhook event type: ${event.type}`);
      }
    } catch (error: any) {
      logger.error('Stripe webhook handling failed:', error);
      throw new ApiError(400, 'Webhook signature verification failed');
    }
  }

  private async handlePaymentIntentSucceeded(paymentIntent: Stripe.PaymentIntent) {
    const paymentId = paymentIntent.metadata.paymentId;

    if (paymentId) {
      await prisma.payment.update({
        where: { id: paymentId },
        data: {
          status: 'completed',
          transactionId: paymentIntent.id,
          completedAt: new Date()
        }
      });

      logger.info(`Payment succeeded: ${paymentId}`);
    }
  }

  private async handlePaymentIntentFailed(paymentIntent: Stripe.PaymentIntent) {
    const paymentId = paymentIntent.metadata.paymentId;

    if (paymentId) {
      await prisma.payment.update({
        where: { id: paymentId },
        data: {
          status: 'failed'
        }
      });

      logger.info(`Payment failed: ${paymentId}`);
    }
  }

  private async handleChargeRefunded(charge: Stripe.Charge) {
    logger.info(`Charge refunded: ${charge.id}`);
  }

  private async handlePayoutPaid(payout: Stripe.Payout) {
    logger.info(`Payout paid: ${payout.id}`);
  }

  private async handlePayoutFailed(payout: Stripe.Payout) {
    logger.error(`Payout failed: ${payout.id}`);
  }

  async getBalance() {
    try {
      const balance = await this.stripe.balance.retrieve();

      return {
        available: balance.available.map(b => ({
          amount: b.amount / 100,
          currency: b.currency
        })),
        pending: balance.pending.map(b => ({
          amount: b.amount / 100,
          currency: b.currency
        }))
      };
    } catch (error: any) {
      logger.error('Failed to retrieve Stripe balance:', error);
      throw new ApiError(500, 'Failed to retrieve balance');
    }
  }
}
