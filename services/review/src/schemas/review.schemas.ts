import { z } from 'zod';

export const createReviewSchema = z.object({
  body: z.object({
    serviceId: z.string().uuid('Invalid service ID'),
    bookingId: z.string().uuid('Invalid booking ID'),
    rating: z.number().int().min(1, 'Rating must be at least 1').max(5, 'Rating must be at most 5'),
    title: z.string().min(5, 'Title must be at least 5 characters').max(100, 'Title must be at most 100 characters'),
    comment: z.string().min(20, 'Comment must be at least 20 characters').max(2000, 'Comment must be at most 2000 characters'),
    pros: z.array(z.string()).optional(),
    cons: z.array(z.string()).optional(),
    wouldRecommend: z.boolean().optional(),
    images: z.array(z.string().url()).max(5, 'Maximum 5 images allowed').optional()
  })
});

export const updateReviewSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid review ID')
  }),
  body: z.object({
    rating: z.number().int().min(1).max(5).optional(),
    title: z.string().min(5).max(100).optional(),
    comment: z.string().min(20).max(2000).optional(),
    pros: z.array(z.string()).optional(),
    cons: z.array(z.string()).optional(),
    wouldRecommend: z.boolean().optional(),
    images: z.array(z.string().url()).max(5).optional()
  })
});

export const getReviewsSchema = z.object({
  params: z.object({
    serviceId: z.string().uuid('Invalid service ID').optional(),
    userId: z.string().uuid('Invalid user ID').optional()
  }),
  query: z.object({
    page: z.string().transform(Number).pipe(z.number().int().positive()).optional(),
    limit: z.string().transform(Number).pipe(z.number().int().positive().max(100)).optional(),
    sortBy: z.enum(['rating', 'date', 'helpful']).optional(),
    order: z.enum(['asc', 'desc']).optional(),
    minRating: z.string().transform(Number).pipe(z.number().int().min(1).max(5)).optional(),
    maxRating: z.string().transform(Number).pipe(z.number().int().min(1).max(5)).optional(),
    verified: z.string().transform(val => val === 'true').optional()
  })
});

export const respondToReviewSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid review ID')
  }),
  body: z.object({
    response: z.string().min(10, 'Response must be at least 10 characters').max(1000, 'Response must be at most 1000 characters')
  })
});

export const reportReviewSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid review ID')
  }),
  body: z.object({
    reason: z.enum([
      'spam',
      'inappropriate',
      'fake',
      'offensive',
      'misleading',
      'other'
    ]),
    details: z.string().min(10).max(500).optional()
  })
});

export const markHelpfulSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid review ID')
  })
});
