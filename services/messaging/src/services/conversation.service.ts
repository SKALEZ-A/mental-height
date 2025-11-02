import { PrismaClient } from '@prisma/client';
import { ApiError } from '../utils/errors';
import logger from '../utils/logger';

const prisma = new PrismaClient();

export class ConversationService {
  async createConversation(data: {
    creatorId: string;
    participantIds: string[];
    type: string;
    bookingId?: string;
  }) {
    if (data.participantIds.length < 2) {
      throw new ApiError(400, 'At least 2 participants required');
    }

    // Check if direct conversation already exists
    if (data.type === 'DIRECT' && data.participantIds.length === 2) {
      const existing = await this.findExistingDirectConversation(data.participantIds);
      if (existing) {
        return existing;
      }
    }

    const conversation = await prisma.conversation.create({
      data: {
        type: data.type as any,
        bookingId: data.bookingId,
        participants: {
          create: data.participantIds.map(userId => ({
            userId,
            unreadCount: 0
          }))
        }
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true
              }
            }
          }
        }
      }
    });

    logger.info(`Conversation created: ${conversation.id}`);

    return conversation;
  }

  async getUserConversations(data: {
    userId: string;
    page: number;
    limit: number;
  }) {
    const [conversations, total] = await Promise.all([
      prisma.conversation.findMany({
        where: {
          participants: {
            some: { userId: data.userId }
          }
        },
        include: {
          participants: {
            include: {
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true
                }
              }
            }
          }
        },
        orderBy: { updatedAt: 'desc' },
        skip: (data.page - 1) * data.limit,
        take: data.limit
      }),
      prisma.conversation.count({
        where: {
          participants: {
            some: { userId: data.userId }
          }
        }
      })
    ]);

    return {
      conversations,
      pagination: {
        page: data.page,
        limit: data.limit,
        total,
        pages: Math.ceil(total / data.limit)
      }
    };
  }

  async getConversation(conversationId: string, userId: string) {
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true
              }
            }
          }
        }
      }
    });

    if (!conversation) {
      throw new ApiError(404, 'Conversation not found');
    }

    const isParticipant = conversation.participants.some(p => p.userId === userId);

    if (!isParticipant) {
      throw new ApiError(403, 'Not a participant of this conversation');
    }

    return conversation;
  }

  async addParticipant(data: {
    conversationId: string;
    userId: string;
    addedBy: string;
  }) {
    const conversation = await prisma.conversation.findUnique({
      where: { id: data.conversationId },
      include: {
        participants: true
      }
    });

    if (!conversation) {
      throw new ApiError(404, 'Conversation not found');
    }

    if (conversation.type === 'DIRECT') {
      throw new ApiError(400, 'Cannot add participants to direct conversations');
    }

    const isAdderParticipant = conversation.participants.some(p => p.userId === data.addedBy);

    if (!isAdderParticipant) {
      throw new ApiError(403, 'Not authorized to add participants');
    }

    const alreadyParticipant = conversation.participants.some(p => p.userId === data.userId);

    if (alreadyParticipant) {
      throw new ApiError(400, 'User is already a participant');
    }

    await prisma.conversationParticipant.create({
      data: {
        conversationId: data.conversationId,
        userId: data.userId,
        unreadCount: 0
      }
    });

    logger.info(`Participant added to conversation: ${data.conversationId}`);
  }

  async removeParticipant(data: {
    conversationId: string;
    userId: string;
    removedBy: string;
  }) {
    const conversation = await prisma.conversation.findUnique({
      where: { id: data.conversationId },
      include: {
        participants: true
      }
    });

    if (!conversation) {
      throw new ApiError(404, 'Conversation not found');
    }

    if (conversation.type === 'DIRECT') {
      throw new ApiError(400, 'Cannot remove participants from direct conversations');
    }

    const isRemoverParticipant = conversation.participants.some(p => p.userId === data.removedBy);

    if (!isRemoverParticipant && data.userId !== data.removedBy) {
      throw new ApiError(403, 'Not authorized to remove participants');
    }

    await prisma.conversationParticipant.delete({
      where: {
        conversationId_userId: {
          conversationId: data.conversationId,
          userId: data.userId
        }
      }
    });

    logger.info(`Participant removed from conversation: ${data.conversationId}`);
  }

  private async findExistingDirectConversation(participantIds: string[]) {
    const conversations = await prisma.conversation.findMany({
      where: {
        type: 'DIRECT',
        participants: {
          every: {
            userId: { in: participantIds }
          }
        }
      },
      include: {
        participants: true
      }
    });

    return conversations.find(c => 
      c.participants.length === 2 &&
      c.participants.every(p => participantIds.includes(p.userId))
    );
  }
}
