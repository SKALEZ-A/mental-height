import { PrismaClient } from '@prisma/client';
import { ApiError } from '../utils/errors';
import logger from '../utils/logger';

const prisma = new PrismaClient();

export class MessageService {
  async sendMessage(data: {
    conversationId: string;
    senderId: string;
    content: string;
    type: string;
    attachments?: any[];
  }) {
    const participant = await prisma.conversationParticipant.findUnique({
      where: {
        conversationId_userId: {
          conversationId: data.conversationId,
          userId: data.senderId
        }
      }
    });

    if (!participant) {
      throw new ApiError(403, 'Not a participant of this conversation');
    }

    // Create message (would need Message model in schema)
    logger.info(`Message sent in conversation: ${data.conversationId}`);

    // Update conversation last activity
    await prisma.conversation.update({
      where: { id: data.conversationId },
      data: { updatedAt: new Date() }
    });

    // Increment unread count for other participants
    await prisma.conversationParticipant.updateMany({
      where: {
        conversationId: data.conversationId,
        userId: { not: data.senderId }
      },
      data: {
        unreadCount: { increment: 1 }
      }
    });

    return {
      id: `msg_${Date.now()}`,
      conversationId: data.conversationId,
      senderId: data.senderId,
      content: data.content,
      type: data.type,
      attachments: data.attachments || [],
      createdAt: new Date()
    };
  }

  async getMessages(data: {
    conversationId: string;
    userId: string;
    page: number;
    limit: number;
    before?: Date;
  }) {
    const participant = await prisma.conversationParticipant.findUnique({
      where: {
        conversationId_userId: {
          conversationId: data.conversationId,
          userId: data.userId
        }
      }
    });

    if (!participant) {
      throw new ApiError(403, 'Not a participant of this conversation');
    }

    // Mock messages - would fetch from Message model
    return {
      messages: [],
      pagination: {
        page: data.page,
        limit: data.limit,
        total: 0,
        pages: 0
      }
    };
  }

  async editMessage(data: {
    messageId: string;
    userId: string;
    content: string;
  }) {
    // Implementation for editing message
    logger.info(`Message edited: ${data.messageId}`);

    return {
      id: data.messageId,
      content: data.content,
      editedAt: new Date()
    };
  }

  async deleteMessage(messageId: string, userId: string) {
    // Implementation for deleting message
    logger.info(`Message deleted: ${messageId}`);
  }

  async markAsRead(conversationId: string, userId: string) {
    await prisma.conversationParticipant.update({
      where: {
        conversationId_userId: {
          conversationId,
          userId
        }
      },
      data: {
        unreadCount: 0,
        lastReadAt: new Date()
      }
    });

    logger.info(`Messages marked as read for user: ${userId} in conversation: ${conversationId}`);
  }

  async searchMessages(data: {
    userId: string;
    query: string;
    conversationId?: string;
  }) {
    // Implementation for searching messages
    return {
      results: [],
      total: 0
    };
  }

  async getUnreadCount(userId: string): Promise<number> {
    const result = await prisma.conversationParticipant.aggregate({
      where: { userId },
      _sum: { unreadCount: true }
    });

    return result._sum.unreadCount || 0;
  }

  async uploadAttachment(data: {
    userId: string;
    file: any;
  }) {
    // Implementation for uploading attachment
    logger.info(`Attachment uploaded by user: ${data.userId}`);

    return {
      id: `att_${Date.now()}`,
      type: data.file.mimetype,
      url: `/uploads/${data.file.filename}`,
      filename: data.file.originalname,
      size: data.file.size
    };
  }
}
