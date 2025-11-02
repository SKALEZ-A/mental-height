import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { logger } from './utils/logger';
import messageRoutes from './routes/message.routes';
import realtimeService from './services/realtime.service';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST']
  }
});

const PORT = process.env.PORT || 3004;

// Middleware
app.use(helmet());
app.use(cors());
app.use(compression());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'messaging-service' });
});

// Routes
app.use('/api/messages', messageRoutes);

// WebSocket connection
io.on('connection', (socket) => {
  logger.info(`Client connected: ${socket.id}`);

  socket.on('join', (conversationId: string) => {
    socket.join(conversationId);
    logger.info(`Socket ${socket.id} joined conversation ${conversationId}`);
  });

  socket.on('leave', (conversationId: string) => {
    socket.leave(conversationId);
    logger.info(`Socket ${socket.id} left conversation ${conversationId}`);
  });

  socket.on('typing', (data: { conversationId: string; userId: string }) => {
    socket.to(data.conversationId).emit('user-typing', data);
  });

  socket.on('stop-typing', (data: { conversationId: string; userId: string }) => {
    socket.to(data.conversationId).emit('user-stop-typing', data);
  });

  socket.on('disconnect', () => {
    logger.info(`Client disconnected: ${socket.id}`);
  });
});

// Initialize realtime service with socket.io
realtimeService.initialize(io);

// Start server
httpServer.listen(PORT, () => {
  logger.info(`Messaging service listening on port ${PORT}`);
});

export default app;
