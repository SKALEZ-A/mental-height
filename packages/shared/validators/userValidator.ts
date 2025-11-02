import { z } from 'zod';

export const createUserSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    username: z
      .string()
      .min(3, 'Username must be at least 3 characters')
      .max(30, 'Username must not exceed 30 characters')
      .regex(/^[a-zA-Z0-9_-]+$/, 'Username can only contain letters, numbers, underscores, and hyphens'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
      .regex(/[0-9]/, 'Password must contain at least one number')
      .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character'),
    role: z.enum(['CUSTOMER', 'PROVIDER']).optional(),
    profile: z.object({
      firstName: z.string().min(1, 'First name is required'),
      lastName: z.string().min(1, 'Last name is required'),
      phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number').optional(),
    }),
  }),
});

export const updateUserSchema = z.object({
  body: z.object({
    username: z
      .string()
      .min(3, 'Username must be at least 3 characters')
      .max(30, 'Username must not exceed 30 characters')
      .regex(/^[a-zA-Z0-9_-]+$/, 'Username can only contain letters, numbers, underscores, and hyphens')
      .optional(),
    profile: z
      .object({
        firstName: z.string().min(1, 'First name is required').optional(),
        lastName: z.string().min(1, 'Last name is required').optional(),
        displayName: z.string().optional(),
        bio: z.string().max(500, 'Bio must not exceed 500 characters').optional(),
        phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number').optional(),
        dateOfBirth: z.string().datetime().optional(),
        gender: z.enum(['male', 'female', 'other', 'prefer_not_to_say']).optional(),
        address: z
          .object({
            street: z.string(),
            city: z.string(),
            state: z.string(),
            zipCode: z.string(),
            country: z.string(),
          })
          .optional(),
        languages: z.array(z.string()).optional(),
        timezone: z.string().optional(),
      })
      .optional(),
    settings: z
      .object({
        notifications: z
          .object({
            email: z
              .object({
                enabled: z.boolean(),
                bookings: z.boolean(),
                messages: z.boolean(),
                reviews: z.boolean(),
                promotions: z.boolean(),
                newsletter: z.boolean(),
              })
              .optional(),
            push: z
              .object({
                enabled: z.boolean(),
                bookings: z.boolean(),
                messages: z.boolean(),
                reviews: z.boolean(),
              })
              .optional(),
            sms: z
              .object({
                enabled: z.boolean(),
                bookings: z.boolean(),
                reminders: z.boolean(),
              })
              .optional(),
          })
          .optional(),
        privacy: z
          .object({
            profileVisibility: z.enum(['public', 'private', 'connections']).optional(),
            showEmail: z.boolean().optional(),
            showPhone: z.boolean().optional(),
            showLocation: z.boolean().optional(),
            allowMessages: z.enum(['everyone', 'connections', 'none']).optional(),
            allowReviews: z.boolean().optional(),
          })
          .optional(),
        preferences: z
          .object({
            language: z.string().optional(),
            currency: z.string().optional(),
            theme: z.enum(['light', 'dark', 'auto']).optional(),
            dateFormat: z.string().optional(),
            timeFormat: z.enum(['12h', '24h']).optional(),
          })
          .optional(),
      })
      .optional(),
  }),
});

export const updatePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
      .regex(/[0-9]/, 'Password must contain at least one number')
      .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character'),
  }),
});

export const userIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid user ID'),
  }),
});

export const userSearchSchema = z.object({
  query: z.object({
    query: z.string().optional(),
    role: z.enum(['CUSTOMER', 'PROVIDER', 'ADMIN', 'MODERATOR']).optional(),
    status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED', 'BANNED', 'PENDING_VERIFICATION']).optional(),
    verified: z.string().transform(val => val === 'true').optional(),
    page: z.string().transform(val => parseInt(val, 10)).optional(),
    limit: z.string().transform(val => parseInt(val, 10)).optional(),
  }),
});
