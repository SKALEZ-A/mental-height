import { body, param, query } from 'express-validator';

export const createBookingValidator = [
  body('serviceId').isUUID().withMessage('Invalid service ID'),
  body('providerId').isUUID().withMessage('Invalid provider ID'),
  body('date').isISO8601().withMessage('Invalid date format'),
  body('startTime').matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Invalid time format'),
  body('endTime').matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Invalid time format'),
  body('notes').optional().isString().withMessage('Notes must be a string'),
];

export const updateBookingValidator = [
  param('id').isUUID().withMessage('Invalid booking ID'),
  body('date').optional().isISO8601().withMessage('Invalid date format'),
  body('startTime').optional().matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Invalid time format'),
  body('endTime').optional().matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Invalid time format'),
  body('status').optional().isIn(['pending', 'confirmed', 'cancelled', 'completed']).withMessage('Invalid status'),
];

export const getBookingValidator = [
  param('id').isUUID().withMessage('Invalid booking ID'),
];

export const cancelBookingValidator = [
  param('id').isUUID().withMessage('Invalid booking ID'),
  body('reason').optional().isString().withMessage('Reason must be a string'),
];
