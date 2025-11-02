import { PrismaClient } from '@prisma/client';
import { BaseRepository } from './baseRepository';

export interface Conversation {
  id: string;
  createdAt: Date;
  updatedAt: Date;
}

export class ConversationRepository extends BaseRepository<Conversation> {
  constructor(prisma: PrismaClient) {
    super(prisma, 'conversation');
  }

  async findByUser(userId: string, page: number = 1, pageSize: number = 20) {
    return this.paginate(page, pageSize, {
      where: {
        participants: {
          some: { id: userId }
        }
      },
      orderBy: { updatedAt: 'desc' },
      include: {
        participants: true,
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      }
    });
  }

  async findByParticipants(participantIds: string[]): Promise<Conversation | null> {
    const conversations = await this.findMany({
      where: {
        participants: {
          every: {
            id: { in: participantIds }
          }
        }
      },
      include: { participants: true }
    });

    return conversations.find(conv => 
      conv.participants.length === participantIds.length &&
      conv.participants.every(p => participantIds.includes(p.id))
    ) || null;
  }

  async createWithParticipants(participantIds: string[]) {
    return this.getModel().create({
      data: {
        participants: {
          connect: participantIds.map(id => ({ id }))
        }
      },
      include: { participants: true }
    });
  }

  async addParticipant(conversationId: string, userId: string) {
    return this.getModel().update({
      where: { id: conversationId },
      data: {
        participants: {
          connect: { id: userId }
        }
      },
      include: { participants: true }
    });
  }

  async removeParticipant(conversationId: string, userId: string) {
    return this.getModel().update({
      where: { id: conversationId },
      data: {
        participants: {
          disconnect: { id: userId }
        }
      },
      include: { participants: true }
    });
  }

  async getUnreadConversationsCount(userId: string): Promise<number> {
    const conversations = await this.findMany({
      where: {
        participants: {
          some: { id: userId }
        },
        messages: {
          some: {
            senderId: { not: userId },
            isRead: false
          }
        }
      }
    });

    return conversations.length;
  }

  async updateLastActivity(conversationId: string) {
    return this.update(conversationId, { updatedAt: new Date() } as any);
  }
}
