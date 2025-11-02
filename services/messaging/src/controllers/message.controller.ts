import { Request, Response, NextFunction } from 'express';
import { MessageService } from '../services/message.service';
import { ConversationService } from '../services/conversation.service';
import { RealTimeService } from '../services/realtime.service';
import { TranslationService } from '../services/translation.service';
import { ModerationService } from '../services/moderation.service';
import { ApiError } from '../utils/errors';
import logger from '../utils/logger';

export class MessageController {
  private messageService: MessageService;
  private conversationService: ConversationService;
  private realTimeService: RealTimeService;
  private translationService: TranslationService;
  private moderationService: ModerationService;

  constructor() {
    this.messageService = new MessageService();
    this.conversationService = new ConversationService();
    this.realTimeService = new RealTimeService();
    this.translationService = new TranslationService();
    this.moderationService = new ModerationService();
  }

  sendMessage = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { conversationId, content, type, attachments } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      // Moderate content
      const moderationResult = await this.moderationService.moderateContent(content);
      
      if (moderationResult.blocked) {
        throw new ApiError(400, 'Message contains inappropriate content');
      }

      const message = await this.messageService.sendMessage({
        conversationId,
        senderId: userId,
        content: moderationResult.filteredContent || content,
        type,
        attachments
      });

      // Send real-time notification
      await this.realTimeService.broadcastMessage(conversationId, message);

      res.json({
        success: true,
        data: message
      });
    } catch (error) {
      next(error);
    }
  };

  getMessages = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { conversationId } = req.params;
      const { page = 1, limit = 50, before } = req.query;
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      const messages = await this.messageService.getMessages({
        conversationId,
        userId,
        page: Number(page),
        limit: Number(limit),
        before: before ? new Date(before as string) : undefined
      });

      res.json({
        success: true,
        data: messages
      });
    } catch (error) {
      next(error);
    }
  };

  editMessage = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { messageId } = req.params;
      const { content } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      const message = await this.messageService.editMessage({
        messageId,
        userId,
        content
      });

      await this.realTimeService.broadcastMessageUpdate(message.conversationId, message);

      res.json({
        success: true,
        data: message
      });
    } catch (error) {
      next(error);
    }
  };

  deleteMessage = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { messageId } = req.params;
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      await this.messageService.deleteMessage(messageId, userId);

      res.json({
        success: true,
        message: 'Message deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  markAsRead = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { conversationId } = req.params;
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      await this.messageService.markAsRead(conversationId, userId);

      res.json({
        success: true,
        message: 'Messages marked as read'
      });
    } catch (error) {
      next(error);
    }
  };

  translateMessage = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { messageId } = req.params;
      const { targetLanguage } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      const translation = await this.translationService.translateMessage({
        messageId,
        targetLanguage,
        userId
      });

      res.json({
        success: true,
        data: translation
      });
    } catch (error) {
      next(error);
    }
  };

  createConversation = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { participantIds, type, bookingId } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      const conversation = await this.conversationService.createConversation({
        creatorId: userId,
        participantIds: [...participantIds, userId],
        type,
        bookingId
      });

      res.json({
        success: true,
        data: conversation
      });
    } catch (error) {
      next(error);
    }
  };

  getConversations = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;
      const { page = 1, limit = 20 } = req.query;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      const conversations = await this.conversationService.getUserConversations({
        userId,
        page: Number(page),
        limit: Number(limit)
      });

      res.json({
        success: true,
        data: conversations
      });
    } catch (error) {
      next(error);
    }
  };

  getConversation = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { conversationId } = req.params;
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      const conversation = await this.conversationService.getConversation(conversationId, userId);

      res.json({
        success: true,
        data: conversation
      });
    } catch (error) {
      next(error);
    }
  };

  addParticipant = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { conversationId } = req.params;
      const { userId: newUserId } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      await this.conversationService.addParticipant({
        conversationId,
        userId: newUserId,
        addedBy: userId
      });

      res.json({
        success: true,
        message: 'Participant added successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  removeParticipant = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { conversationId, userId: removeUserId } = req.params;
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      await this.conversationService.removeParticipant({
        conversationId,
        userId: removeUserId,
        removedBy: userId
      });

      res.json({
        success: true,
        message: 'Participant removed successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  searchMessages = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { query, conversationId } = req.query;
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      const results = await this.messageService.searchMessages({
        userId,
        query: query as string,
        conversationId: conversationId as string
      });

      res.json({
        success: true,
        data: results
      });
    } catch (error) {
      next(error);
    }
  };

  getUnreadCount = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      const count = await this.messageService.getUnreadCount(userId);

      res.json({
        success: true,
        data: { unreadCount: count }
      });
    } catch (error) {
      next(error);
    }
  };

  uploadAttachment = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;
      const file = req.file;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      if (!file) {
        throw new ApiError(400, 'No file uploaded');
      }

      const attachment = await this.messageService.uploadAttachment({
        userId,
        file
      });

      res.json({
        success: true,
        data: attachment
      });
    } catch (error) {
      next(error);
    }
  };
}
