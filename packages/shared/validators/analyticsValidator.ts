import { z } from 'zod';

export const trackEventSchema = z.object({
  eventName: z.string().min(1).max(100),
  userId: z.string().uuid().optional(),
  sessionId: z.string().optional(),
  properties: z.record(z.any()).optional(),
  timestamp: z.string().datetime().optional()
});

export const getAnalyticsSchema = z.object({
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  metrics: z.array(z.enum([
    'revenue', 'bookings', 'users', 'services', 'conversion_rate',
    'avg_booking_value', 'retention_rate', 'churn_rate'
  ])),
  groupBy: z.enum(['day', 'week', 'month']).optional(),
  filters: z.object({
    serviceCategory: z.string().optional(),
    userType: z.enum(['provider', 'customer']).optional(),
    region: z.string().optional()
  }).optional()
});

export const getUserBehaviorSchema = z.object({
  userId: z.string().uuid(),
  timeframe: z.enum(['7d', '30d', '90d', '1y']),
  includeEvents: z.boolean().default(true)
});

export const getFunnelAnalyticsSchema = z.object({
  funnelType: z.enum(['signup', 'booking', 'payment']),
  startDate: z.string().datetime(),
  endDate: z.string().datetime()
});

export type TrackEventInput = z.infer<typeof trackEventSchema>;
export type GetAnalyticsInput = z.infer<typeof getAnalyticsSchema>;
export type GetUserBehaviorInput = z.infer<typeof getUserBehaviorSchema>;
export type GetFunnelAnalyticsInput = z.infer<typeof getFunnelAnalyticsSchema>;
