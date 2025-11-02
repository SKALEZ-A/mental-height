import { Server as HTTPServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { logger } from './logger';

export interface WebSocketConfig {
  cors?: {
    origin: string | string[];
    credentials?: boolean;
  };
  pingTimeout?: number;
  pingInterval?: number;
}

export interface WebSocketMessage {
  event: string;
  data: any;
  room?: string;
}

export type MessageHandler = (socket: Socket, data: any) => void | Promise<void>;

export class WebSocketService {
  private io: SocketIOServer;
  private handlers: Map<string, MessageHandler[]>;
  private rooms: Map<string, Set<string>>;

  constructor(server: HTTPServer, config: WebSocketConfig = {}) {
    this.io = new SocketIOServer(server, {
      cors: config.cors || {
        origin: '*',
        credentials: true,
      },
      pingTimeout: config.pingTimeout || 60000,
      pingInterval: config.pingInterval || 25000,
    });

    this.handlers = new Map();
    this.rooms = new Map();
    this.setupConnectionHandlers();
  }

  private setupConnectionHandlers(): void {
    this.io.on('connection', (socket: Socket) => {
      logger.info(`Client connected: ${socket.id}`);

      socket.on('disconnect', (reason) => {
        logger.info(`Client disconnected: ${socket.id}, reason: ${reason}`);
        this.handleDisconnect(socket);
      });

      socket.on('error', (error) => {
        logger.error(`Socket error for ${socket.id}:`, error);
      });

      this.setupCustomHandlers(socket);
    });
  }

  private setupCustomHandlers(socket: Socket): void {
    this.handlers.forEach((handlers, event) => {
      socket.on(event, async (data) => {
        try {
          for (const handler of handlers) {
            await handler(socket, data);
          }
        } catch (error) {
          logger.error(`Error handling event ${event}:`, error);
          socket.emit('error', { event, error: 'Internal server error' });
        }
      });
    });
  }

  on(event: string, handler: MessageHandler): void {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, []);
    }
    this.handlers.get(event)!.push(handler);
  }

  off(event: string, handler?: MessageHandler): void {
    if (!handler) {
      this.handlers.delete(event);
      return;
    }

    const handlers = this.handlers.get(event);
    if (handlers) {
      const index = handlers.indexOf(handler);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
  }

  emit(event: string, data: any, room?: string): void {
    if (room) {
      this.io.to(room).emit(event, data);
    } else {
      this.io.emit(event, data);
    }
  }

  emitToSocket(socketId: string, event: string, data: any): void {
    this.io.to(socketId).emit(event, data);
  }

  joinRoom(socket: Socket, room: string): void {
    socket.join(room);
    
    if (!this.rooms.has(room)) {
      this.rooms.set(room, new Set());
    }
    this.rooms.get(room)!.add(socket.id);
    
    logger.info(`Socket ${socket.id} joined room ${room}`);
  }

  leaveRoom(socket: Socket, room: string): void {
    socket.leave(room);
    
    const roomSockets = this.rooms.get(room);
    if (roomSockets) {
      roomSockets.delete(socket.id);
      if (roomSockets.size === 0) {
        this.rooms.delete(room);
      }
    }
    
    logger.info(`Socket ${socket.id} left room ${room}`);
  }

  getRoomSockets(room: string): string[] {
    return Array.from(this.rooms.get(room) || []);
  }

  getRoomCount(room: string): number {
    return this.rooms.get(room)?.size || 0;
  }

  getAllRooms(): string[] {
    return Array.from(this.rooms.keys());
  }

  private handleDisconnect(socket: Socket): void {
    this.rooms.forEach((sockets, room) => {
      if (sockets.has(socket.id)) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          this.rooms.delete(room);
        }
      }
    });
  }

  broadcast(event: string, data: any, excludeSocket?: string): void {
    if (excludeSocket) {
      this.io.except(excludeSocket).emit(event, data);
    } else {
      this.io.emit(event, data);
    }
  }

  broadcastToRoom(room: string, event: string, data: any, excludeSocket?: string): void {
    if (excludeSocket) {
      this.io.to(room).except(excludeSocket).emit(event, data);
    } else {
      this.io.to(room).emit(event, data);
    }
  }

  getConnectedSockets(): string[] {
    return Array.from(this.io.sockets.sockets.keys());
  }

  getSocketCount(): number {
    return this.io.sockets.sockets.size;
  }

  disconnectSocket(socketId: string): void {
    const socket = this.io.sockets.sockets.get(socketId);
    if (socket) {
      socket.disconnect(true);
    }
  }

  disconnectAll(): void {
    this.io.disconnectSockets(true);
  }

  setSocketData(socket: Socket, key: string, value: any): void {
    socket.data[key] = value;
  }

  getSocketData(socket: Socket, key: string): any {
    return socket.data[key];
  }

  authenticateSocket(socket: Socket, userId: string): void {
    this.setSocketData(socket, 'userId', userId);
    this.setSocketData(socket, 'authenticated', true);
  }

  isSocketAuthenticated(socket: Socket): boolean {
    return this.getSocketData(socket, 'authenticated') === true;
  }

  getSocketUserId(socket: Socket): string | undefined {
    return this.getSocketData(socket, 'userId');
  }

  close(): void {
    this.io.close();
    logger.info('WebSocket server closed');
  }
}

export const createWebSocketService = (server: HTTPServer, config?: WebSocketConfig): WebSocketService => {
  return new WebSocketService(server, config);
};

export default WebSocketService;
