export interface CreateMessageDto {
  conversationId?: string;
  recipientId?: string;
  content: string;
  attachments?: {
    type: 'image' | 'document' | 'video';
    url: string;
    name: string;
    size: number;
  }[];
  replyToId?: string;
}

export interface MessageResponseDto {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  attachments?: {
    type: string;
    url: string;
    name: string;
    size: number;
  }[];
  replyTo?: {
    id: string;
    content: string;
    sender: {
      id: string;
      username: string;
    };
  };
  sender?: {
    id: string;
    username: string;
    firstName?: string;
    lastName?: string;
    avatar?: string;
  };
  isRead: boolean;
  isEdited: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ConversationResponseDto {
  id: string;
  participants: {
    id: string;
    username: string;
    firstName?: string;
    lastName?: string;
    avatar?: string;
    isOnline?: boolean;
  }[];
  lastMessage?: {
    id: string;
    content: string;
    senderId: string;
    createdAt: Date;
  };
  unreadCount?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface UpdateMessageDto {
  content: string;
}

export interface MessageSearchDto {
  conversationId?: string;
  query?: string;
  before?: string;
  after?: string;
  page?: number;
  pageSize?: number;
}

export interface MarkAsReadDto {
  messageIds: string[];
}

export interface CreateConversationDto {
  participantIds: string[];
  initialMessage?: string;
}
