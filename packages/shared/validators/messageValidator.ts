import { body, param } from 'express-validator';

export const sendMessageValidator = [
  body('conversationId').isUUID().withMessage('Invalid conversation ID'),
  body('content').notEmpty().withMessage('Message content is required'),
  body('content').isLength({ max: 5000 }).withMessage('Message content too long'),
  body('attachments').optional().isArray().withMessage('Attachments must be an array'),
];

export const createConversationValidator = [
  body('participantIds').isArray({ min: 2 }).withMessage('At least 2 participants required'),
  body('participantIds.*').isUUID().withMessage('Invalid participant ID'),
  body('title').optional().isString().withMessage('Title must be a string'),
];

export const getMessageValidator = [
  param('id').isUUID().withMessage('Invalid message ID'),
];

export const deleteMessageValidator = [
  param('id').isUUID().withMessage('Invalid message ID'),
];
