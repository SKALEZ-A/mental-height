import { z } from 'zod';

export const portfolioSchemas = {
  createItem: z.object({
    body: z.object({
      title: z.string().min(1).max(200),
      description: z.string().min(10).max(2000),
      category: z.string().min(1).max(50),
      completionDate: z.string(),
      clientTestimonial: z.string().max(500).optional(),
      featured: z.boolean().optional()
    })
  }),

  updateItem: z.object({
    body: z.object({
      title: z.string().min(1).max(200).optional(),
      description: z.string().min(10).max(2000).optional(),
      category: z.string().min(1).max(50).optional(),
      completionDate: z.string().optional(),
      clientTestimonial: z.string().max(500).optional(),
      featured: z.boolean().optional()
    })
  }),

  featureItem: z.object({
    body: z.object({
      featured: z.boolean()
    })
  })
};
