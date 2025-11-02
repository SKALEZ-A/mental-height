import { z } from 'zod';

export const profileSchemas = {
  updateProfile: z.object({
    body: z.object({
      providerProfile: z.object({
        bio: z.string().max(1000).optional(),
        tagline: z.string().max(200).optional(),
        serviceCategories: z.array(z.string()).optional(),
        hourlyRate: z.number().positive().optional(),
        currency: z.string().length(3).optional(),
        serviceRadius: z.number().positive().max(100).optional(),
        yearsOfExperience: z.number().nonnegative().optional(),
        languages: z.array(z.string()).optional(),
        acceptsTimeCredits: z.boolean().optional()
      }).optional(),
      clientProfile: z.object({
        preferredCategories: z.array(z.string()).optional(),
        savedProviders: z.array(z.string()).optional(),
        preferredPaymentMethod: z.string().optional()
      }).optional()
    })
  }),

  updateAvailability: z.object({
    body: z.object({
      timezone: z.string(),
      recurringSchedule: z.object({
        monday: z.array(z.object({
          start: z.string(),
          end: z.string()
        })).optional(),
        tuesday: z.array(z.object({
          start: z.string(),
          end: z.string()
        })).optional(),
        wednesday: z.array(z.object({
          start: z.string(),
          end: z.string()
        })).optional(),
        thursday: z.array(z.object({
          start: z.string(),
          end: z.string()
        })).optional(),
        friday: z.array(z.object({
          start: z.string(),
          end: z.string()
        })).optional(),
        saturday: z.array(z.object({
          start: z.string(),
          end: z.string()
        })).optional(),
        sunday: z.array(z.object({
          start: z.string(),
          end: z.string()
        })).optional()
      }),
      exceptions: z.array(z.object({
        date: z.string(),
        available: z.boolean(),
        timeSlots: z.array(z.object({
          start: z.string(),
          end: z.string()
        })).optional()
      })).optional(),
      blackoutDates: z.array(z.string()).optional()
    })
  }),

  addSkill: z.object({
    body: z.object({
      name: z.string().min(1).max(100),
      category: z.string().min(1).max(50),
      level: z.enum(['beginner', 'intermediate', 'advanced', 'expert']),
      yearsOfExperience: z.number().nonnegative()
    })
  }),

  addCertification: z.object({
    body: z.object({
      name: z.string().min(1).max(200),
      issuingOrganization: z.string().min(1).max(200),
      issueDate: z.string(),
      expiryDate: z.string().optional(),
      credentialId: z.string().min(1).max(100),
      credentialUrl: z.string().url().optional()
    })
  }),

  updatePreferences: z.object({
    body: z.object({
      preferredCategories: z.array(z.string()).optional(),
      savedProviders: z.array(z.string()).optional(),
      preferredPaymentMethod: z.string().optional(),
      notificationPreferences: z.object({
        email: z.boolean().optional(),
        sms: z.boolean().optional(),
        push: z.boolean().optional(),
        bookingReminders: z.boolean().optional(),
        messageNotifications: z.boolean().optional(),
        promotionalEmails: z.boolean().optional()
      }).optional()
    })
  })
};
