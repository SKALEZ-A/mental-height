import { z } from 'zod';

export const createConversationSchema = z.object({
  body: z.object({
    participantIds: z.array(z.string().uuid()).min(1, 'At least one participant is required'),
    type: z.enum(['direct', 'group']).optional(),
    name: z.string().min(1).max(100).optional(),
    bookingId: z.string().uuid().optional(),
  }),
});

export const sendMessageSchema = z.object({
  params: z.object({
    conversationId: z.string().uuid('Invalid conversation ID'),
  }),
  body: z.object({
    content: z.string().min(1).max(10000, 'Message content must be between 1 and 10000 characters'),
    type: z.enum(['text', 'image', 'file', 'audio', 'video']).optional(),
    replyToId: z.string().uuid().optional(),
    metadata: z.record(z.any()).optional(),
  }),
});

export const updateMessageSchema = z.object({
  params: z.object({
    messageId: z.string().uuid('Invalid message ID'),
  }),
  body: z.object({
    content: z.string().min(1).max(10000),
  }),
});

export const searchMessagesSchema = z.object({
  query: z.object({
    q: z.string().min(1, 'Search query is required'),
    conversationId: z.string().uuid().optional(),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
    type: z.enum(['text', 'image', 'file', 'audio', 'video']).optional(),
    page: z.string().transform(Number).pipe(z.number().positive()).optional(),
    limit: z.string().transform(Number).pipe(z.number().positive().max(100)).optional(),
  }),
});

export type CreateConversationInput = z.infer<typeof createConversationSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type UpdateMessageInput = z.infer<typeof updateMessageSchema>;
export type SearchMessagesInput = z.infer<typeof searchMessagesSchema>;
