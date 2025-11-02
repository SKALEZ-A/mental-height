import { z } from 'zod';

export const createServiceSchema = z.object({
  body: z.object({
    title: z.string().min(5).max(200, 'Title must be between 5 and 200 characters'),
    description: z.string().min(50).max(5000, 'Description must be between 50 and 5000 characters'),
    categoryId: z.string().uuid('Invalid category ID'),
    subcategoryId: z.string().uuid('Invalid subcategory ID').optional(),
    pricing: z.object({
      type: z.enum(['fixed', 'hourly', 'custom']),
      amount: z.number().positive('Amount must be positive'),
      currency: z.string().length(3, 'Currency must be 3 characters'),
      minAmount: z.number().positive().optional(),
      maxAmount: z.number().positive().optional(),
    }),
    duration: z.object({
      value: z.number().positive('Duration must be positive'),
      unit: z.enum(['minutes', 'hours', 'days']),
    }).optional(),
    location: z.object({
      type: z.enum(['remote', 'on_site', 'hybrid']),
      address: z.string().optional(),
      city: z.string().optional(),
      state: z.string().optional(),
      country: z.string(),
      zipCode: z.string().optional(),
      coordinates: z.object({
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
      }).optional(),
      serviceRadius: z.number().positive().optional(),
    }),
    tags: z.array(z.string()).max(20, 'Maximum 20 tags allowed').optional(),
    requirements: z.array(z.string()).optional(),
    deliverables: z.array(z.string()).optional(),
    faqs: z.array(z.object({
      question: z.string().min(10).max(500),
      answer: z.string().min(10).max(2000),
    })).optional(),
    customFields: z.record(z.any()).optional(),
  }),
});

export const updateServiceSchema = z.object({
  params: z.object({
    serviceId: z.string().uuid('Invalid service ID'),
  }),
  body: z.object({
    title: z.string().min(5).max(200).optional(),
    description: z.string().min(50).max(5000).optional(),
    categoryId: z.string().uuid().optional(),
    subcategoryId: z.string().uuid().optional(),
    pricing: z.object({
      type: z.enum(['fixed', 'hourly', 'custom']),
      amount: z.number().positive(),
      currency: z.string().length(3),
      minAmount: z.number().positive().optional(),
      maxAmount: z.number().positive().optional(),
    }).optional(),
    duration: z.object({
      value: z.number().positive(),
      unit: z.enum(['minutes', 'hours', 'days']),
    }).optional(),
    location: z.object({
      type: z.enum(['remote', 'on_site', 'hybrid']),
      address: z.string().optional(),
      city: z.string().optional(),
      state: z.string().optional(),
      country: z.string(),
      zipCode: z.string().optional(),
      coordinates: z.object({
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
      }).optional(),
      serviceRadius: z.number().positive().optional(),
    }).optional(),
    tags: z.array(z.string()).max(20).optional(),
    requirements: z.array(z.string()).optional(),
    deliverables: z.array(z.string()).optional(),
    faqs: z.array(z.object({
      question: z.string().min(10).max(500),
      answer: z.string().min(10).max(2000),
    })).optional(),
    customFields: z.record(z.any()).optional(),
  }),
});

export const searchServicesSchema = z.object({
  query: z.object({
    q: z.string().optional(),
    categoryId: z.string().uuid().optional(),
    subcategoryId: z.string().uuid().optional(),
    minPrice: z.string().transform(Number).pipe(z.number().positive()).optional(),
    maxPrice: z.string().transform(Number).pipe(z.number().positive()).optional(),
    locationType: z.enum(['remote', 'on_site', 'hybrid']).optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    country: z.string().optional(),
    latitude: z.string().transform(Number).pipe(z.number().min(-90).max(90)).optional(),
    longitude: z.string().transform(Number).pipe(z.number().min(-180).max(180)).optional(),
    radius: z.string().transform(Number).pipe(z.number().positive()).optional(),
    tags: z.string().optional(), // Comma-separated
    sortBy: z.enum(['relevance', 'price_asc', 'price_desc', 'rating', 'popular', 'newest']).optional(),
    page: z.string().transform(Number).pipe(z.number().positive()).optional(),
    limit: z.string().transform(Number).pipe(z.number().positive().max(100)).optional(),
  }),
});

export const addServiceImageSchema = z.object({
  params: z.object({
    serviceId: z.string().uuid('Invalid service ID'),
  }),
  body: z.object({
    isPrimary: z.boolean().optional(),
    caption: z.string().max(200).optional(),
  }),
});

export const updatePricingSchema = z.object({
  params: z.object({
    serviceId: z.string().uuid('Invalid service ID'),
  }),
  body: z.object({
    type: z.enum(['fixed', 'hourly', 'custom']),
    amount: z.number().positive('Amount must be positive'),
    currency: z.string().length(3, 'Currency must be 3 characters'),
    minAmount: z.number().positive().optional(),
    maxAmount: z.number().positive().optional(),
  }),
});

export type CreateServiceInput = z.infer<typeof createServiceSchema>;
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;
export type SearchServicesInput = z.infer<typeof searchServicesSchema>;
export type AddServiceImageInput = z.infer<typeof addServiceImageSchema>;
export type UpdatePricingInput = z.infer<typeof updatePricingSchema>;
