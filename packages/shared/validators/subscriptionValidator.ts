import { z } from 'zod';

export const createSubscriptionSchema = z.object({
  planId: z.string().uuid(),
  paymentMethodId: z.string(),
  billingCycle: z.enum(['monthly', 'quarterly', 'yearly']),
  autoRenew: z.boolean().default(true),
  couponCode: z.string().optional()
});

export const updateSubscriptionSchema = z.object({
  planId: z.string().uuid().optional(),
  autoRenew: z.boolean().optional(),
  paymentMethodId: z.string().optional()
});

export const cancelSubscriptionSchema = z.object({
  reason: z.enum(['too_expensive', 'not_using', 'missing_features', 'switching_service', 'other']),
  feedback: z.string().max(500).optional(),
  cancelImmediately: z.boolean().default(false)
});

export const pauseSubscriptionSchema = z.object({
  pauseUntil: z.string().datetime(),
  reason: z.string().max(200).optional()
});

export const applyPromoCodeSchema = z.object({
  code: z.string().min(3).max(50),
  subscriptionId: z.string().uuid()
});

export type CreateSubscriptionInput = z.infer<typeof createSubscriptionSchema>;
export type UpdateSubscriptionInput = z.infer<typeof updateSubscriptionSchema>;
export type CancelSubscriptionInput = z.infer<typeof cancelSubscriptionSchema>;
export type PauseSubscriptionInput = z.infer<typeof pauseSubscriptionSchema>;
export type ApplyPromoCodeInput = z.infer<typeof applyPromoCodeSchema>;
