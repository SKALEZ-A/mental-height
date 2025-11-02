import Redis from 'ioredis';
import { logger } from '../utils/logger';

const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
  db: parseInt(process.env.REDIS_DB || '7'),
  retryStrategy: (times: number) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
};

export const redis = new Redis(redisConfig);

redis.on('connect', () => {
  logger.info('Review service connected to Redis');
});

redis.on('error', (error) => {
  logger.error('Redis connection error:', error);
});

export const reviewCache = {
  async cacheReview(reviewId: string, review: any, ttl: number = 3600): Promise<void> {
    try {
      await redis.setex(`review:${reviewId}`, ttl, JSON.stringify(review));
    } catch (error) {
      logger.error('Review cache error:', error);
    }
  },

  async getReview(reviewId: string): Promise<any> {
    try {
      const data = await redis.get(`review:${reviewId}`);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      logger.error('Get review cache error:', error);
      return null;
    }
  },

  async invalidateReview(reviewId: string): Promise<void> {
    try {
      await redis.del(`review:${reviewId}`);
    } catch (error) {
      logger.error('Invalidate review cache error:', error);
    }
  },

  async cacheServiceReviews(serviceId: string, reviews: any[], ttl: number = 1800): Promise<void> {
    try {
      await redis.setex(`service:${serviceId}:reviews`, ttl, JSON.stringify(reviews));
    } catch (error) {
      logger.error('Service reviews cache error:', error);
    }
  },

  async getServiceReviews(serviceId: string): Promise<any[]> {
    try {
      const data = await redis.get(`service:${serviceId}:reviews`);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      logger.error('Get service reviews cache error:', error);
      return null;
    }
  },

  async invalidateServiceReviews(serviceId: string): Promise<void> {
    try {
      await redis.del(`service:${serviceId}:reviews`);
    } catch (error) {
      logger.error('Invalidate service reviews cache error:', error);
    }
  },
};

export const ratingCache = {
  async cacheAverageRating(serviceId: string, rating: number, ttl: number = 3600): Promise<void> {
    try {
      await redis.setex(`service:${serviceId}:rating`, ttl, rating.toString());
    } catch (error) {
      logger.error('Rating cache error:', error);
    }
  },

  async getAverageRating(serviceId: string): Promise<number | null> {
    try {
      const data = await redis.get(`service:${serviceId}:rating`);
      return data ? parseFloat(data) : null;
    } catch (error) {
      logger.error('Get rating cache error:', error);
      return null;
    }
  },

  async invalidateRating(serviceId: string): Promise<void> {
    try {
      await redis.del(`service:${serviceId}:rating`);
    } catch (error) {
      logger.error('Invalidate rating cache error:', error);
    }
  },
};
