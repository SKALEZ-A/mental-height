export interface Conversation {
  id: string;
  participants: string[];
  type: ConversationType;
  lastMessage?: Message;
  lastMessageAt?: Date;
  unreadCount: Record<string, number>;
  metadata?: ConversationMetadata;
  createdAt: Date;
  updatedAt: Date;
}

export enum ConversationType {
  DIRECT = 'DIRECT',
  GROUP = 'GROUP',
  SUPPORT = 'SUPPORT',
}

export interface ConversationMetadata {
  bookingId?: string;
  serviceId?: string;
  title?: string;
  avatar?: string;
  archived?: boolean;
  muted?: boolean;
  pinned?: boolean;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  type: MessageType;
  attachments?: Attachment[];
  replyTo?: string;
  reactions?: MessageReaction[];
  isEdited: boolean;
  isDeleted: boolean;
  readBy: string[];
  deliveredTo: string[];
  metadata?: MessageMetadata;
  createdAt: Date;
  updatedAt: Date;
}

export enum MessageType {
  TEXT = 'TEXT',
  IMAGE = 'IMAGE',
  FILE = 'FILE',
  AUDIO = 'AUDIO',
  VIDEO = 'VIDEO',
  LOCATION = 'LOCATION',
  SYSTEM = 'SYSTEM',
}

export interface Attachment {
  id: string;
  type: string;
  url: string;
  name: string;
  size: number;
  mimeType: string;
  thumbnail?: string;
}

export interface MessageReaction {
  emoji: string;
  userId: string;
  createdAt: Date;
}

export interface MessageMetadata {
  encrypted?: boolean;
  translated?: boolean;
  originalLanguage?: string;
  moderated?: boolean;
}
