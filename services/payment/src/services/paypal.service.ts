import axios from 'axios';
import { PrismaClient } from '@prisma/client';
import { ApiError } from '../utils/errors';
import logger from '../utils/logger';

const prisma = new PrismaClient();

export class PayPalService {
  private clientId: string;
  private clientSecret: string;
  private baseUrl: string;

  constructor() {
    this.clientId = process.env.PAYPAL_CLIENT_ID || '';
    this.clientSecret = process.env.PAYPAL_CLIENT_SECRET || '';
    this.baseUrl = process.env.PAYPAL_MODE === 'live'
      ? 'https://api-m.paypal.com'
      : 'https://api-m.sandbox.paypal.com';
  }

  private async getAccessToken(): Promise<string> {
    try {
      const auth = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64');
      
      const response = await axios.post(
        `${this.baseUrl}/v1/oauth2/token`,
        'grant_type=client_credentials',
        {
          headers: {
            'Authorization': `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded'
          }
        }
      );

      return response.data.access_token;
    } catch (error: any) {
      logger.error('PayPal authentication failed:', error);
      throw new ApiError(500, 'Failed to authenticate with PayPal');
    }
  }

  async createOrder(data: {
    bookingId: string;
    userId: string;
  }) {
    const booking = await prisma.booking.findUnique({
      where: { id: data.bookingId },
      include: {
        service: true,
        provider: true
      }
    });

    if (!booking) {
      throw new ApiError(404, 'Booking not found');
    }

    if (booking.clientId !== data.userId) {
      throw new ApiError(403, 'Unauthorized');
    }

    try {
      const accessToken = await this.getAccessToken();

      const response = await axios.post(
        `${this.baseUrl}/v2/checkout/orders`,
        {
          intent: 'CAPTURE',
          purchase_units: [{
            reference_id: booking.id,
            description: booking.service?.title || 'Service Booking',
            amount: {
              currency_code: booking.currency,
              value: booking.totalAmount.toString()
            }
          }],
          application_context: {
            brand_name: 'Local Service Exchange',
            landing_page: 'NO_PREFERENCE',
            user_action: 'PAY_NOW',
            return_url: `${process.env.FRONTEND_URL}/payment/success`,
            cancel_url: `${process.env.FRONTEND_URL}/payment/cancel`
          }
        },
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const payment = await prisma.payment.create({
        data: {
          bookingId: booking.id,
          payerId: booking.clientId,
          payeeId: booking.providerId,
          amount: booking.totalAmount,
          currency: booking.currency,
          paymentMethodType: 'PAYPAL',
          paymentProvider: 'paypal',
          transactionId: response.data.id,
          status: 'pending'
        }
      });

      logger.info(`PayPal order created: ${response.data.id}`);

      return {
        orderId: response.data.id,
        paymentId: payment.id,
        approvalUrl: response.data.links.find((link: any) => link.rel === 'approve')?.href
      };
    } catch (error: any) {
      logger.error('PayPal order creation failed:', error);
      throw new ApiError(500, 'Failed to create PayPal order');
    }
  }

  async captureOrder(orderId: string, userId: string) {
    try {
      const accessToken = await this.getAccessToken();

      const response = await axios.post(
        `${this.baseUrl}/v2/checkout/orders/${orderId}/capture`,
        {},
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const payment = await prisma.payment.findFirst({
        where: {
          transactionId: orderId,
          payerId: userId
        }
      });

      if (payment) {
        await prisma.payment.update({
          where: { id: payment.id },
          data: {
            status: 'completed',
            completedAt: new Date()
          }
        });

        await prisma.booking.update({
          where: { id: payment.bookingId },
          data: { paymentStatus: 'PAID' }
        });
      }

      logger.info(`PayPal order captured: ${orderId}`);

      return {
        orderId,
        status: response.data.status,
        captureId: response.data.purchase_units[0]?.payments?.captures[0]?.id
      };
    } catch (error: any) {
      logger.error('PayPal order capture failed:', error);
      throw new ApiError(500, 'Failed to capture PayPal order');
    }
  }

  async refundCapture(data: {
    captureId: string;
    amount?: number;
    note?: string;
  }) {
    try {
      const accessToken = await this.getAccessToken();

      const requestBody: any = {};
      if (data.amount) {
        requestBody.amount = {
          value: data.amount.toString(),
          currency_code: 'USD'
        };
      }
      if (data.note) {
        requestBody.note_to_payer = data.note;
      }

      const response = await axios.post(
        `${this.baseUrl}/v2/payments/captures/${data.captureId}/refund`,
        requestBody,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      logger.info(`PayPal refund created: ${response.data.id}`);

      return {
        refundId: response.data.id,
        status: response.data.status,
        amount: response.data.amount
      };
    } catch (error: any) {
      logger.error('PayPal refund failed:', error);
      throw new ApiError(500, 'Failed to create PayPal refund');
    }
  }

  async handleWebhook(payload: any) {
    try {
      const eventType = payload.event_type;

      logger.info(`PayPal webhook received: ${eventType}`);

      switch (eventType) {
        case 'PAYMENT.CAPTURE.COMPLETED':
          await this.handlePaymentCaptureCompleted(payload.resource);
          break;
        case 'PAYMENT.CAPTURE.DENIED':
          await this.handlePaymentCaptureDenied(payload.resource);
          break;
        case 'PAYMENT.CAPTURE.REFUNDED':
          await this.handlePaymentCaptureRefunded(payload.resource);
          break;
        default:
          logger.info(`Unhandled PayPal webhook event: ${eventType}`);
      }
    } catch (error) {
      logger.error('PayPal webhook handling failed:', error);
      throw error;
    }
  }

  private async handlePaymentCaptureCompleted(resource: any) {
    const orderId = resource.supplementary_data?.related_ids?.order_id;

    if (orderId) {
      const payment = await prisma.payment.findFirst({
        where: { transactionId: orderId }
      });

      if (payment && payment.status !== 'completed') {
        await prisma.payment.update({
          where: { id: payment.id },
          data: {
            status: 'completed',
            completedAt: new Date()
          }
        });

        await prisma.booking.update({
          where: { id: payment.bookingId },
          data: { paymentStatus: 'PAID' }
        });

        logger.info(`Payment completed via webhook: ${payment.id}`);
      }
    }
  }

  private async handlePaymentCaptureDenied(resource: any) {
    const orderId = resource.supplementary_data?.related_ids?.order_id;

    if (orderId) {
      const payment = await prisma.payment.findFirst({
        where: { transactionId: orderId }
      });

      if (payment) {
        await prisma.payment.update({
          where: { id: payment.id },
          data: { status: 'failed' }
        });

        logger.info(`Payment denied via webhook: ${payment.id}`);
      }
    }
  }

  private async handlePaymentCaptureRefunded(resource: any) {
    logger.info(`Payment refunded via webhook: ${resource.id}`);
  }

  async getOrderDetails(orderId: string) {
    try {
      const accessToken = await this.getAccessToken();

      const response = await axios.get(
        `${this.baseUrl}/v2/checkout/orders/${orderId}`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`
          }
        }
      );

      return response.data;
    } catch (error: any) {
      logger.error('Failed to get PayPal order details:', error);
      throw new ApiError(500, 'Failed to get order details');
    }
  }
}
