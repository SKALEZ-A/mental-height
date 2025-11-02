import { z } from 'zod';

export const createNotificationSchema = z.object({
  body: z.object({
    userId: z.string().uuid(),
    type: z.enum([
      'BOOKING_CONFIRMED',
      'BOOKING_CANCELLED',
      'BOOKING_REMINDER',
      'PAYMENT_RECEIVED',
      'PAYMENT_FAILED',
      'MESSAGE_RECEIVED',
      'REVIEW_RECEIVED',
      'SERVICE_APPROVED',
      'SERVICE_REJECTED',
      'PROFILE_VERIFIED',
      'SYSTEM_ALERT'
    ]),
    title: z.string().min(1).max(200),
    message: z.string().min(1).max(1000),
    data: z.record(z.any()).optional(),
    channels: z.array(z.enum(['EMAIL', 'SMS', 'PUSH', 'IN_APP'])),
    priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
    scheduledFor: z.string().datetime().optional()
  })
});

export const getNotificationsSchema = z.object({
  query: z.object({
    limit: z.string().transform(Number).optional(),
    offset: z.string().transform(Number).optional(),
    unreadOnly: z.string().transform(val => val === 'true').optional()
  })
});

export const markAsReadSchema = z.object({
  params: z.object({
    id: z.string().uuid()
  })
});

export const updatePreferencesSchema = z.object({
  body: z.object({
    emailEnabled: z.boolean().optional(),
    smsEnabled: z.boolean().optional(),
    pushEnabled: z.boolean().optional(),
    inAppEnabled: z.boolean().optional(),
    bookingNotifications: z.boolean().optional(),
    paymentNotifications: z.boolean().optional(),
    messageNotifications: z.boolean().optional(),
    reviewNotifications: z.boolean().optional(),
    marketingNotifications: z.boolean().optional()
  })
});
