export enum MessageType {
  TEXT = 'TEXT',
  IMAGE = 'IMAGE',
  VIDEO = 'VIDEO',
  AUDIO = 'AUDIO',
  FILE = 'FILE',
  LOCATION = 'LOCATION',
  SYSTEM = 'SYSTEM',
}

export enum MessageStatus {
  SENT = 'SENT',
  DELIVERED = 'DELIVERED',
  READ = 'READ',
  FAILED = 'FAILED',
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  recipientId: string;
  type: MessageType;
  content: string;
  metadata?: MessageMetadata;
  attachments?: MessageAttachment[];
  status: MessageStatus;
  isEncrypted: boolean;
  isEdited: boolean;
  isDeleted: boolean;
  replyToId?: string;
  reactions?: MessageReaction[];
  createdAt: Date;
  updatedAt: Date;
  deliveredAt?: Date;
  readAt?: Date;
}

export interface MessageMetadata {
  location?: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  duration?: number;
  fileSize?: number;
  mimeType?: string;
  thumbnail?: string;
  dimensions?: {
    width: number;
    height: number;
  };
}

export interface MessageAttachment {
  id: string;
  type: 'image' | 'video' | 'audio' | 'file';
  url: string;
  filename: string;
  size: number;
  mimeType: string;
  thumbnail?: string;
}

export interface MessageReaction {
  userId: string;
  emoji: string;
  createdAt: Date;
}

export interface CreateMessageDTO {
  conversationId: string;
  recipientId: string;
  type: MessageType;
  content: string;
  metadata?: MessageMetadata;
  attachments?: MessageAttachment[];
  replyToId?: string;
}

export interface UpdateMessageDTO {
  content?: string;
  metadata?: MessageMetadata;
}

export interface MessageFilter {
  conversationId?: string;
  senderId?: string;
  recipientId?: string;
  type?: MessageType;
  status?: MessageStatus;
  isDeleted?: boolean;
  startDate?: Date;
  endDate?: Date;
}

export interface MessageSearchQuery {
  query: string;
  conversationId?: string;
  userId?: string;
  type?: MessageType;
  limit?: number;
  offset?: number;
}

export interface MessageNotification {
  messageId: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  content: string;
  type: MessageType;
  timestamp: Date;
}

export interface TypingIndicator {
  conversationId: string;
  userId: string;
  isTyping: boolean;
}

export interface MessageDeliveryReceipt {
  messageId: string;
  userId: string;
  status: MessageStatus;
  timestamp: Date;
}

export interface MessageReadReceipt {
  messageId: string;
  userId: string;
  readAt: Date;
}
