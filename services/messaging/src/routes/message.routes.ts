import { Router } from 'express';
import { MessageController } from '../controllers/message.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { validationMiddleware } from '../middleware/validation.middleware';
import { uploadMiddleware } from '../middleware/upload.middleware';
import {
  sendMessageSchema,
  createConversationSchema,
  updateMessageSchema,
  searchMessagesSchema,
} from '../schemas/message.schemas';

const router = Router();
const messageController = new MessageController();

// All routes require authentication
router.use(authMiddleware);

// Conversation routes
router.post(
  '/conversations',
  validationMiddleware(createConversationSchema),
  messageController.createConversation
);

router.get('/conversations', messageController.getConversations);
router.get('/conversations/:conversationId', messageController.getConversationById);
router.delete('/conversations/:conversationId', messageController.deleteConversation);
router.patch('/conversations/:conversationId/archive', messageController.archiveConversation);
router.patch('/conversations/:conversationId/unarchive', messageController.unarchiveConversation);
router.patch('/conversations/:conversationId/mute', messageController.muteConversation);
router.patch('/conversations/:conversationId/unmute', messageController.unmuteConversation);

// Message routes
router.post(
  '/conversations/:conversationId/messages',
  validationMiddleware(sendMessageSchema),
  messageController.sendMessage
);

router.post(
  '/conversations/:conversationId/messages/attachment',
  uploadMiddleware.single('file'),
  messageController.sendMessageWithAttachment
);

router.get(
  '/conversations/:conversationId/messages',
  messageController.getMessages
);

router.get('/messages/:messageId', messageController.getMessageById);

router.patch(
  '/messages/:messageId',
  validationMiddleware(updateMessageSchema),
  messageController.updateMessage
);

router.delete('/messages/:messageId', messageController.deleteMessage);

router.post('/messages/:messageId/read', messageController.markAsRead);
router.post('/conversations/:conversationId/read-all', messageController.markAllAsRead);

router.post('/messages/:messageId/react', messageController.addReaction);
router.delete('/messages/:messageId/react/:reactionId', messageController.removeReaction);

// Search and filter
router.get(
  '/search',
  validationMiddleware(searchMessagesSchema),
  messageController.searchMessages
);

// Typing indicators
router.post('/conversations/:conversationId/typing', messageController.sendTypingIndicator);

// Unread count
router.get('/unread-count', messageController.getUnreadCount);

// Block/Unblock users
router.post('/users/:userId/block', messageController.blockUser);
router.post('/users/:userId/unblock', messageController.unblockUser);
router.get('/blocked-users', messageController.getBlockedUsers);

export default router;
