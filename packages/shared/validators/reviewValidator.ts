import { body, param } from 'express-validator';

export const createReviewValidator = [
  body('bookingId').isUUID().withMessage('Invalid booking ID'),
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('comment').notEmpty().withMessage('Comment is required'),
  body('comment').isLength({ min: 10, max: 1000 }).withMessage('Comment must be between 10 and 1000 characters'),
];

export const updateReviewValidator = [
  param('id').isUUID().withMessage('Invalid review ID'),
  body('rating').optional().isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('comment').optional().notEmpty().withMessage('Comment cannot be empty'),
  body('comment').optional().isLength({ min: 10, max: 1000 }).withMessage('Comment must be between 10 and 1000 characters'),
];

export const getReviewValidator = [
  param('id').isUUID().withMessage('Invalid review ID'),
];

export const reportReviewValidator = [
  param('id').isUUID().withMessage('Invalid review ID'),
  body('reason').notEmpty().withMessage('Reason is required'),
  body('description').optional().isString().withMessage('Description must be a string'),
];
