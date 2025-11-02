import { z } from 'zod';

export const createDisputeSchema = z.object({
  bookingId: z.string().uuid(),
  reason: z.enum(['service_not_provided', 'quality_issue', 'payment_issue', 'other']),
  description: z.string().min(20).max(2000),
  evidence: z.array(z.object({
    type: z.enum(['image', 'document', 'video']),
    url: z.string().url(),
    description: z.string().optional()
  })).optional(),
  requestedResolution: z.enum(['refund', 'partial_refund', 'service_redo', 'other']),
  amount: z.number().positive().optional()
});

export const updateDisputeSchema = z.object({
  status: z.enum(['open', 'under_review', 'resolved', 'closed']).optional(),
  resolution: z.string().min(10).max(1000).optional(),
  resolutionType: z.enum(['refund_issued', 'service_completed', 'compromise', 'dismissed']).optional(),
  adminNotes: z.string().max(2000).optional()
});

export const addDisputeMessageSchema = z.object({
  message: z.string().min(1).max(1000),
  attachments: z.array(z.string().url()).optional()
});

export const escalateDisputeSchema = z.object({
  reason: z.string().min(20).max(500),
  priority: z.enum(['low', 'medium', 'high', 'urgent'])
});

export type CreateDisputeInput = z.infer<typeof createDisputeSchema>;
export type UpdateDisputeInput = z.infer<typeof updateDisputeSchema>;
export type AddDisputeMessageInput = z.infer<typeof addDisputeMessageSchema>;
export type EscalateDisputeInput = z.infer<typeof escalateDisputeSchema>;
