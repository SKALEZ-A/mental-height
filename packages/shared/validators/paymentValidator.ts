import { body, param } from 'express-validator';

export const createPaymentValidator = [
  body('bookingId').isUUID().withMessage('Invalid booking ID'),
  body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
  body('currency').isIn(['USD', 'EUR', 'GBP']).withMessage('Invalid currency'),
  body('paymentMethod').isIn(['card', 'paypal', 'crypto']).withMessage('Invalid payment method'),
];

export const processPaymentValidator = [
  param('id').isUUID().withMessage('Invalid payment ID'),
  body('paymentToken').notEmpty().withMessage('Payment token is required'),
];

export const refundPaymentValidator = [
  param('id').isUUID().withMessage('Invalid payment ID'),
  body('amount').optional().isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
  body('reason').notEmpty().withMessage('Reason is required'),
];

export const getPaymentValidator = [
  param('id').isUUID().withMessage('Invalid payment ID'),
];
