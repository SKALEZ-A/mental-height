import { z } from 'zod';

export const userSchemas = {
  updateUser: z.object({
    body: z.object({
      firstName: z.string().min(1).max(50).optional(),
      lastName: z.string().min(1).max(50).optional(),
      phoneNumber: z.string().regex(/^\+?[1-9]\d{1,14}$/).optional()
    })
  }),

  searchUsers: z.object({
    query: z.object({
      query: z.string().optional(),
      accountType: z.enum(['CLIENT', 'PROVIDER', 'BUSINESS', 'ADMIN']).optional(),
      status: z.enum(['ACTIVE', 'SUSPENDED', 'DELETED']).optional(),
      page: z.string().transform(Number).optional(),
      limit: z.string().transform(Number).optional()
    })
  }),

  suspendUser: z.object({
    body: z.object({
      reason: z.string().min(10).max(500),
      duration: z.number().positive().optional()
    })
  }),

  verifyEmail: z.object({
    body: z.object({
      token: z.string().min(1)
    })
  }),

  verifyPhone: z.object({
    body: z.object({
      code: z.string().length(6)
    })
  }),

  changePassword: z.object({
    body: z.object({
      currentPassword: z.string().min(8),
      newPassword: z.string()
        .min(8)
        .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, 
          'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character')
    })
  })
};
