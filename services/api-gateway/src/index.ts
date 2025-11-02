import express, { Application, Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import { createProxyMiddleware } from 'http-proxy-middleware';
import rateLimit from 'express-rate-limit';
import { logger } from './utils/logger';
import { errorHandler } from './middleware/errorHandler';
import { requestLogger } from './middleware/requestLogger';
import { authMiddleware } from './middleware/auth';
import { circuitBreaker } from './middleware/circuitBreaker';
import { loadBalancer } from './middleware/loadBalancer';
import { cacheMiddleware } from './middleware/cache';
import { metricsMiddleware } from './middleware/metrics';
import { tracingMiddleware } from './middleware/tracing';
import { config } from './config';

const app: Application = express();
const PORT = config.port || 3000;

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
}));

app.use(cors({
  origin: config.corsOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID']
}));

app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Custom middleware
app.use(requestLogger);
app.use(tracingMiddleware);
app.use(metricsMiddleware);

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', limiter);

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: config.environment
  });
});

// Service routes with circuit breaker and load balancing
const serviceRoutes = [
  { path: '/api/auth', target: config.services.auth, auth: false },
  { path: '/api/users', target: config.services.user, auth: true },
  { path: '/api/services', target: config.services.serviceManagement, auth: true },
  { path: '/api/bookings', target: config.services.booking, auth: true },
  { path: '/api/payments', target: config.services.payment, auth: true },
  { path: '/api/reviews', target: config.services.review, auth: true },
  { path: '/api/messages', target: config.services.messaging, auth: true },
  { path: '/api/notifications', target: config.services.notification, auth: true },
  { path: '/api/analytics', target: config.services.analytics, auth: true },
  { path: '/api/admin', target: config.services.admin, auth: true },
  { path: '/api/subscriptions', target: config.services.subscription, auth: true },
  { path: '/api/disputes', target: config.services.dispute, auth: true },
];

serviceRoutes.forEach(route => {
  const middleware = [
    ...(route.auth ? [authMiddleware] : []),
    cacheMiddleware,
    circuitBreaker(route.target),
    loadBalancer(route.target),
    createProxyMiddleware({
      target: route.target,
      changeOrigin: true,
      pathRewrite: {
        [`^${route.path}`]: '',
      },
      onProxyReq: (proxyReq, req: any) => {
        if (req.user) {
          proxyReq.setHeader('X-User-ID', req.user.id);
          proxyReq.setHeader('X-User-Role', req.user.role);
        }
        proxyReq.setHeader('X-Request-ID', req.id);
      },
      onError: (err, req, res) => {
        logger.error('Proxy error:', err);
        res.status(502).json({
          error: 'Bad Gateway',
          message: 'Service temporarily unavailable'
        });
      }
    })
  ];

  app.use(route.path, ...middleware);
});

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({
    error: 'Not Found',
    message: 'The requested resource was not found',
    path: req.path
  });
});

// Error handler
app.use(errorHandler);

// Graceful shutdown
const server = app.listen(PORT, () => {
  logger.info(`API Gateway running on port ${PORT}`);
  logger.info(`Environment: ${config.environment}`);
});

process.on('SIGTERM', () => {
  logger.info('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT signal received: closing HTTP server');
  server.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
});

export default app;
