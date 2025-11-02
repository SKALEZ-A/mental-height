import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: parseInt(process.env.GATEWAY_PORT || '3000', 10),
  environment: process.env.NODE_ENV || 'development',
  corsOrigins: process.env.CORS_ORIGINS?.split(',') || ['http://localhost:3000'],
  
  jwt: {
    secret: process.env.JWT_SECRET || 'your-secret-key',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
  },

  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD,
    db: parseInt(process.env.REDIS_DB || '0', 10),
  },

  services: {
    auth: process.env.AUTH_SERVICE_URL || 'http://localhost:3001',
    user: process.env.USER_SERVICE_URL || 'http://localhost:3002',
    serviceManagement: process.env.SERVICE_MANAGEMENT_URL || 'http://localhost:3003',
    booking: process.env.BOOKING_SERVICE_URL || 'http://localhost:3004',
    payment: process.env.PAYMENT_SERVICE_URL || 'http://localhost:3005',
    review: process.env.REVIEW_SERVICE_URL || 'http://localhost:3006',
    messaging: process.env.MESSAGING_SERVICE_URL || 'http://localhost:3007',
    notification: process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3008',
    analytics: process.env.ANALYTICS_SERVICE_URL || 'http://localhost:3009',
    admin: process.env.ADMIN_SERVICE_URL || 'http://localhost:3010',
    subscription: process.env.SUBSCRIPTION_SERVICE_URL || 'http://localhost:3011',
    dispute: process.env.DISPUTE_SERVICE_URL || 'http://localhost:3012',
  },

  circuitBreaker: {
    failureThreshold: parseInt(process.env.CB_FAILURE_THRESHOLD || '5', 10),
    successThreshold: parseInt(process.env.CB_SUCCESS_THRESHOLD || '2', 10),
    timeout: parseInt(process.env.CB_TIMEOUT || '10000', 10),
    resetTimeout: parseInt(process.env.CB_RESET_TIMEOUT || '30000', 10),
  },

  cache: {
    ttl: parseInt(process.env.CACHE_TTL || '300', 10),
    enabled: process.env.CACHE_ENABLED === 'true',
  },

  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW || '900000', 10),
    max: parseInt(process.env.RATE_LIMIT_MAX || '100', 10),
  },

  logging: {
    level: process.env.LOG_LEVEL || 'info',
    format: process.env.LOG_FORMAT || 'json',
  },

  metrics: {
    enabled: process.env.METRICS_ENABLED === 'true',
    port: parseInt(process.env.METRICS_PORT || '9090', 10),
  },

  tracing: {
    enabled: process.env.TRACING_ENABLED === 'true',
    serviceName: 'api-gateway',
    samplingRate: parseFloat(process.env.TRACING_SAMPLING_RATE || '0.1'),
  },
};
