import { Server as SocketIOServer } from 'socket.io';
import { createServer } from 'http';
import logger from '../utils/logger';

export class RealTimeService {
  private io: SocketIOServer | null = null;
  private userSockets: Map<string, Set<string>> = new Map();

  initialize(httpServer: any) {
    this.io = new SocketIOServer(httpServer, {
      cors: {
        origin: process.env.FRONTEND_URL || 'http://localhost:3000',
        credentials: true
      }
    });

    this.io.on('connection', (socket) => {
      logger.info(`Socket connected: ${socket.id}`);

      socket.on('authenticate', (data: { userId: string }) => {
        if (!this.userSockets.has(data.userId)) {
          this.userSockets.set(data.userId, new Set());
        }
        this.userSockets.get(data.userId)?.add(socket.id);
        
        socket.join(`user:${data.userId}`);
        logger.info(`User authenticated: ${data.userId}`);
      });

      socket.on('join_conversation', (conversationId: string) => {
        socket.join(`conversation:${conversationId}`);
        logger.info(`Socket ${socket.id} joined conversation: ${conversationId}`);
      });

      socket.on('leave_conversation', (conversationId: string) => {
        socket.leave(`conversation:${conversationId}`);
        logger.info(`Socket ${socket.id} left conversation: ${conversationId}`);
      });

      socket.on('typing_start', (data: { conversationId: string; userId: string }) => {
        socket.to(`conversation:${data.conversationId}`).emit('user_typing', {
          userId: data.userId,
          conversationId: data.conversationId
        });
      });

      socket.on('typing_stop', (data: { conversationId: string; userId: string }) => {
        socket.to(`conversation:${data.conversationId}`).emit('user_stopped_typing', {
          userId: data.userId,
          conversationId: data.conversationId
        });
      });

      socket.on('disconnect', () => {
        for (const [userId, sockets] of this.userSockets.entries()) {
          if (sockets.has(socket.id)) {
            sockets.delete(socket.id);
            if (sockets.size === 0) {
              this.userSockets.delete(userId);
            }
            break;
          }
        }
        logger.info(`Socket disconnected: ${socket.id}`);
      });
    });
  }

  async broadcastMessage(conversationId: string, message: any) {
    if (!this.io) return;

    this.io.to(`conversation:${conversationId}`).emit('new_message', message);
    logger.info(`Message broadcasted to conversation: ${conversationId}`);
  }

  async broadcastMessageUpdate(conversationId: string, message: any) {
    if (!this.io) return;

    this.io.to(`conversation:${conversationId}`).emit('message_updated', message);
  }

  async broadcastMessageDelete(conversationId: string, messageId: string) {
    if (!this.io) return;

    this.io.to(`conversation:${conversationId}`).emit('message_deleted', { messageId });
  }

  async notifyUser(userId: string, event: string, data: any) {
    if (!this.io) return;

    this.io.to(`user:${userId}`).emit(event, data);
  }

  async notifyUsers(userIds: string[], event: string, data: any) {
    if (!this.io) return;

    for (const userId of userIds) {
      this.io.to(`user:${userId}`).emit(event, data);
    }
  }

  isUserOnline(userId: string): boolean {
    return this.userSockets.has(userId) && (this.userSockets.get(userId)?.size || 0) > 0;
  }

  getOnlineUsers(): string[] {
    return Array.from(this.userSockets.keys());
  }

  getUserSocketCount(userId: string): number {
    return this.userSockets.get(userId)?.size || 0;
  }
}
