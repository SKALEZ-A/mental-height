import { PrismaClient } from '@prisma/client';
import { BaseRepository } from './baseRepository';

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class MessageRepository extends BaseRepository<Message> {
  constructor(prisma: PrismaClient) {
    super(prisma, 'message');
  }

  async findByConversation(conversationId: string, page: number = 1, pageSize: number = 50) {
    return this.paginate(page, pageSize, {
      where: { conversationId },
      orderBy: { createdAt: 'desc' },
      include: { sender: true }
    });
  }

  async findUnreadMessages(userId: string) {
    return this.findMany({
      where: {
        conversation: {
          participants: {
            some: { id: userId }
          }
        },
        senderId: { not: userId },
        isRead: false
      },
      orderBy: { createdAt: 'desc' },
      include: { sender: true, conversation: true }
    });
  }

  async markAsRead(messageIds: string[], userId: string): Promise<number> {
    const result = await this.bulkUpdate(
      {
        id: { in: messageIds },
        conversation: {
          participants: {
            some: { id: userId }
          }
        }
      },
      { isRead: true } as any
    );

    return result;
  }

  async getUnreadCount(userId: string): Promise<number> {
    return this.count({
      conversation: {
        participants: {
          some: { id: userId }
        }
      },
      senderId: { not: userId },
      isRead: false
    });
  }

  async searchMessages(conversationId: string, query: string, page: number = 1, pageSize: number = 20) {
    return this.paginate(page, pageSize, {
      where: {
        conversationId,
        content: {
          contains: query,
          mode: 'insensitive'
        }
      },
      orderBy: { createdAt: 'desc' },
      include: { sender: true }
    });
  }

  async getRecentMessages(userId: string, limit: number = 10) {
    return this.findMany({
      where: {
        conversation: {
          participants: {
            some: { id: userId }
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: { sender: true, conversation: true }
    });
  }

  async deleteConversationMessages(conversationId: string): Promise<number> {
    return this.bulkDelete({ conversationId });
  }
}
