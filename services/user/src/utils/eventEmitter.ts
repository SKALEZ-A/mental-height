import { EventEmitter } from 'events';
import { logger } from './logger';

class UserEventEmitter extends EventEmitter {
  constructor() {
    super();
    this.setMaxListeners(20);
  }

  emitUserCreated(userId: string, userData: any): void {
    logger.info(`User created event: ${userId}`);
    this.emit('user:created', { userId, userData, timestamp: new Date() });
  }

  emitUserUpdated(userId: string, changes: any): void {
    logger.info(`User updated event: ${userId}`);
    this.emit('user:updated', { userId, changes, timestamp: new Date() });
  }

  emitUserDeleted(userId: string): void {
    logger.info(`User deleted event: ${userId}`);
    this.emit('user:deleted', { userId, timestamp: new Date() });
  }

  emitProfileUpdated(userId: string, profileData: any): void {
    logger.info(`Profile updated event: ${userId}`);
    this.emit('profile:updated', { userId, profileData, timestamp: new Date() });
  }

  emitAvatarUploaded(userId: string, avatarUrl: string): void {
    logger.info(`Avatar uploaded event: ${userId}`);
    this.emit('avatar:uploaded', { userId, avatarUrl, timestamp: new Date() });
  }
}

export const userEvents = new UserEventEmitter();
