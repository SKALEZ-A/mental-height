import { z } from 'zod';

export const paymentSchemas = {
  createIntent: z.object({
    body: z.object({
      bookingId: z.string().uuid('Invalid booking ID'),
      paymentMethod: z.enum(['CREDIT_CARD', 'DEBIT_CARD', 'BANK_ACCOUNT', 'PAYPAL', 'CRYPTO'])
    })
  }),

  confirmPayment: z.object({
    body: z.object({
      paymentId: z.string().uuid('Invalid payment ID'),
      paymentMethodId: z.string().min(1, 'Payment method ID is required')
    })
  }),

  createEscrow: z.object({
    body: z.object({
      bookingId: z.string().uuid('Invalid booking ID'),
      milestones: z.array(z.object({
        description: z.string().min(1, 'Description is required'),
        amount: z.number().positive('Amount must be positive'),
        percentage: z.number().min(0).max(100).optional(),
        dueDate: z.string().datetime().optional()
      })).optional()
    })
  }),

  fundEscrow: z.object({
    body: z.object({
      escrowId: z.string().uuid('Invalid escrow ID'),
      paymentMethodId: z.string().min(1, 'Payment method ID is required')
    })
  }),

  releaseEscrow: z.object({
    body: z.object({
      escrowId: z.string().uuid('Invalid escrow ID'),
      milestoneId: z.string().uuid().optional()
    })
  }),

  requestRefund: z.object({
    body: z.object({
      paymentId: z.string().uuid('Invalid payment ID'),
      reason: z.string().min(10, 'Reason must be at least 10 characters'),
      amount: z.number().positive().optional()
    })
  })
};
