import { z } from 'zod';

export const createBookingSchema = z.object({
  body: z.object({
    serviceId: z.string().uuid('Invalid service ID'),
    startTime: z.string().datetime('Invalid start time format'),
    endTime: z.string().datetime('Invalid end time format'),
    notes: z.string().max(500, 'Notes must be at most 500 characters').optional(),
    participants: z.number().int().positive('Participants must be a positive number').optional(),
    location: z.string().max(200).optional(),
    customFields: z.record(z.any()).optional()
  }).refine(
    data => new Date(data.endTime) > new Date(data.startTime),
    { message: 'End time must be after start time', path: ['endTime'] }
  )
});

export const updateBookingSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid booking ID')
  }),
  body: z.object({
    startTime: z.string().datetime().optional(),
    endTime: z.string().datetime().optional(),
    notes: z.string().max(500).optional(),
    participants: z.number().int().positive().optional(),
    location: z.string().max(200).optional(),
    customFields: z.record(z.any()).optional()
  })
});

export const getBookingsSchema = z.object({
  query: z.object({
    page: z.string().transform(Number).pipe(z.number().int().positive()).optional(),
    limit: z.string().transform(Number).pipe(z.number().int().positive().max(100)).optional(),
    status: z.enum(['pending', 'confirmed', 'completed', 'cancelled']).optional(),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
    serviceId: z.string().uuid().optional(),
    providerId: z.string().uuid().optional()
  })
});

export const cancelBookingSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid booking ID')
  }),
  body: z.object({
    reason: z.string().min(10, 'Cancellation reason must be at least 10 characters').max(500, 'Cancellation reason must be at most 500 characters'),
    refundRequested: z.boolean().optional()
  })
});

export const rescheduleBookingSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid booking ID')
  }),
  body: z.object({
    startTime: z.string().datetime('Invalid start time format'),
    endTime: z.string().datetime('Invalid end time format'),
    reason: z.string().max(500).optional()
  }).refine(
    data => new Date(data.endTime) > new Date(data.startTime),
    { message: 'End time must be after start time', path: ['endTime'] }
  )
});

export const confirmBookingSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid booking ID')
  })
});

export const completeBookingSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid booking ID')
  }),
  body: z.object({
    notes: z.string().max(1000).optional(),
    actualDuration: z.number().positive().optional()
  })
});

export const getAvailabilitySchema = z.object({
  params: z.object({
    serviceId: z.string().uuid('Invalid service ID')
  }),
  query: z.object({
    startDate: z.string().datetime('Invalid start date format'),
    endDate: z.string().datetime('Invalid end date format'),
    duration: z.string().transform(Number).pipe(z.number().positive()).optional()
  })
});
