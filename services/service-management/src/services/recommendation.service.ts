import { PrismaClient } from '@prisma/client';
import { Redis } from 'ioredis';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();
const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

interface RecommendationScore {
  serviceId: string;
  score: number;
  reasons: string[];
}

export class RecommendationService {
  private readonly CACHE_TTL = 3600; // 1 hour
  private readonly MIN_SCORE_THRESHOLD = 0.3;

  async getPersonalizedRecommendations(
    userId: string,
    limit: number = 10
  ): Promise<RecommendationScore[]> {
    try {
      // Check cache
      const cacheKey = `recommendations:${userId}`;
      const cached = await redis.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      // Get user profile and history
      const userProfile = await this.getUserProfile(userId);
      const userHistory = await this.getUserHistory(userId);

      // Calculate recommendations
      const recommendations = await this.calculateRecommendations(userProfile, userHistory, limit);

      // Cache results
      await redis.setex(cacheKey, this.CACHE_TTL, JSON.stringify(recommendations));

      return recommendations;
    } catch (error) {
      logger.error('Error getting personalized recommendations:', error);
      return [];
    }
  }

  async getSimilarServices(serviceId: string, limit: number = 5): Promise<RecommendationScore[]> {
    try {
      const cacheKey = `similar:${serviceId}`;
      const cached = await redis.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      const service = await prisma.service.findUnique({
        where: { id: serviceId },
        include: {
          category: true,
          tags: true
        }
      });

      if (!service) {
        return [];
      }

      // Find similar services based on category, tags, and price range
      const similarServices = await prisma.service.findMany({
        where: {
          id: { not: serviceId },
          active: true,
          OR: [
            { categoryId: service.categoryId },
            {
              tags: {
                some: {
                  id: {
                    in: service.tags.map(t => t.id)
                  }
                }
              }
            }
          ]
        },
        include: {
          provider: true,
          reviews: true,
          tags: true
        },
        take: limit * 2
      });

      // Calculate similarity scores
      const scored = similarServices.map(s => ({
        serviceId: s.id,
        score: this.calculateSimilarityScore(service, s),
        reasons: this.getSimilarityReasons(service, s)
      }));

      // Sort and filter
      const recommendations = scored
        .filter(s => s.score >= this.MIN_SCORE_THRESHOLD)
        .sort((a, b) => b.score - a.score)
        .slice(0, limit);

      await redis.setex(cacheKey, this.CACHE_TTL, JSON.stringify(recommendations));

      return recommendations;
    } catch (error) {
      logger.error('Error getting similar services:', error);
      return [];
    }
  }

  async getTrendingServices(limit: number = 10): Promise<string[]> {
    try {
      const cacheKey = 'trending:services';
      const cached = await redis.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      // Calculate trending based on recent bookings, views, and reviews
      const recentBookings = await prisma.booking.groupBy({
        by: ['serviceId'],
        where: {
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
          }
        },
        _count: {
          id: true
        },
        orderBy: {
          _count: {
            id: 'desc'
          }
        },
        take: limit
      });

      const trendingIds = recentBookings.map(b => b.serviceId);

      await redis.setex(cacheKey, 1800, JSON.stringify(trendingIds)); // 30 min cache

      return trendingIds;
    } catch (error) {
      logger.error('Error getting trending services:', error);
      return [];
    }
  }

  async getPopularInCategory(categoryId: string, limit: number = 10): Promise<string[]> {
    try {
      const services = await prisma.service.findMany({
        where: {
          categoryId,
          active: true
        },
        include: {
          reviews: true,
          bookings: true
        },
        take: limit * 2
      });

      // Calculate popularity score
      const scored = services.map(s => ({
        id: s.id,
        score: this.calculatePopularityScore(s)
      }));

      return scored
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map(s => s.id);
    } catch (error) {
      logger.error('Error getting popular services in category:', error);
      return [];
    }
  }

  async getRecommendationsForNewUser(location?: string, limit: number = 10): Promise<string[]> {
    try {
      // For new users, recommend based on overall popularity and location
      const where: any = { active: true };
      
      if (location) {
        where.location = { contains: location };
      }

      const services = await prisma.service.findMany({
        where,
        include: {
          reviews: true,
          bookings: true
        },
        take: limit * 2
      });

      const scored = services.map(s => ({
        id: s.id,
        score: this.calculatePopularityScore(s)
      }));

      return scored
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map(s => s.id);
    } catch (error) {
      logger.error('Error getting recommendations for new user:', error);
      return [];
    }
  }

  private async getUserProfile(userId: string) {
    return await prisma.user.findUnique({
      where: { id: userId },
      include: {
        preferences: true
      }
    });
  }

  private async getUserHistory(userId: string) {
    const bookings = await prisma.booking.findMany({
      where: { userId },
      include: {
        service: {
          include: {
            category: true,
            tags: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 50
    });

    const reviews = await prisma.review.findMany({
      where: { userId },
      include: {
        service: {
          include: {
            category: true,
            tags: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 50
    });

    return { bookings, reviews };
  }

  private async calculateRecommendations(
    userProfile: any,
    userHistory: any,
    limit: number
  ): Promise<RecommendationScore[]> {
    // Extract user preferences from history
    const categoryPreferences = this.extractCategoryPreferences(userHistory);
    const tagPreferences = this.extractTagPreferences(userHistory);
    const priceRange = this.extractPriceRange(userHistory);

    // Get candidate services
    const candidates = await prisma.service.findMany({
      where: {
        active: true,
        OR: [
          { categoryId: { in: Array.from(categoryPreferences.keys()) } },
          {
            tags: {
              some: {
                id: { in: Array.from(tagPreferences.keys()) }
              }
            }
          }
        ]
      },
      include: {
        provider: true,
        reviews: true,
        tags: true,
        category: true
      },
      take: limit * 3
    });

    // Score each candidate
    const scored = candidates.map(service => {
      let score = 0;
      const reasons: string[] = [];

      // Category match
      const categoryScore = categoryPreferences.get(service.categoryId) || 0;
      score += categoryScore * 0.3;
      if (categoryScore > 0) {
        reasons.push('Matches your preferred categories');
      }

      // Tag match
      const tagScore = service.tags.reduce((sum, tag) => {
        return sum + (tagPreferences.get(tag.id) || 0);
      }, 0) / Math.max(service.tags.length, 1);
      score += tagScore * 0.2;
      if (tagScore > 0) {
        reasons.push('Similar to services you liked');
      }

      // Price range match
      if (service.price >= priceRange.min && service.price <= priceRange.max) {
        score += 0.15;
        reasons.push('Within your typical price range');
      }

      // Rating
      const avgRating = this.calculateAverageRating(service.reviews);
      score += (avgRating / 5) * 0.2;
      if (avgRating >= 4.5) {
        reasons.push('Highly rated by users');
      }

      // Popularity
      const popularityScore = this.calculatePopularityScore(service);
      score += popularityScore * 0.15;
      if (popularityScore > 0.7) {
        reasons.push('Popular in your area');
      }

      return {
        serviceId: service.id,
        score,
        reasons
      };
    });

    return scored
      .filter(s => s.score >= this.MIN_SCORE_THRESHOLD)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  private extractCategoryPreferences(history: any): Map<string, number> {
    const preferences = new Map<string, number>();
    
    history.bookings.forEach((booking: any) => {
      const categoryId = booking.service.categoryId;
      preferences.set(categoryId, (preferences.get(categoryId) || 0) + 1);
    });

    // Normalize
    const max = Math.max(...Array.from(preferences.values()));
    preferences.forEach((value, key) => {
      preferences.set(key, value / max);
    });

    return preferences;
  }

  private extractTagPreferences(history: any): Map<string, number> {
    const preferences = new Map<string, number>();
    
    history.bookings.forEach((booking: any) => {
      booking.service.tags.forEach((tag: any) => {
        preferences.set(tag.id, (preferences.get(tag.id) || 0) + 1);
      });
    });

    const max = Math.max(...Array.from(preferences.values()));
    preferences.forEach((value, key) => {
      preferences.set(key, value / max);
    });

    return preferences;
  }

  private extractPriceRange(history: any): { min: number; max: number } {
    const prices = history.bookings.map((b: any) => b.service.price);
    
    if (prices.length === 0) {
      return { min: 0, max: Infinity };
    }

    const avg = prices.reduce((sum: number, p: number) => sum + p, 0) / prices.length;
    const stdDev = Math.sqrt(
      prices.reduce((sum: number, p: number) => sum + Math.pow(p - avg, 2), 0) / prices.length
    );

    return {
      min: Math.max(0, avg - stdDev),
      max: avg + stdDev
    };
  }

  private calculateSimilarityScore(service1: any, service2: any): number {
    let score = 0;

    // Category match
    if (service1.categoryId === service2.categoryId) {
      score += 0.4;
    }

    // Tag overlap
    const tags1 = new Set(service1.tags.map((t: any) => t.id));
    const tags2 = new Set(service2.tags.map((t: any) => t.id));
    const intersection = new Set([...tags1].filter(x => tags2.has(x)));
    const union = new Set([...tags1, ...tags2]);
    const jaccardSimilarity = intersection.size / union.size;
    score += jaccardSimilarity * 0.3;

    // Price similarity
    const priceDiff = Math.abs(service1.price - service2.price);
    const priceAvg = (service1.price + service2.price) / 2;
    const priceSimilarity = 1 - Math.min(priceDiff / priceAvg, 1);
    score += priceSimilarity * 0.2;

    // Rating similarity
    const rating1 = this.calculateAverageRating(service1.reviews);
    const rating2 = this.calculateAverageRating(service2.reviews);
    const ratingSimilarity = 1 - Math.abs(rating1 - rating2) / 5;
    score += ratingSimilarity * 0.1;

    return score;
  }

  private getSimilarityReasons(service1: any, service2: any): string[] {
    const reasons: string[] = [];

    if (service1.categoryId === service2.categoryId) {
      reasons.push('Same category');
    }

    const tags1 = new Set(service1.tags.map((t: any) => t.id));
    const tags2 = new Set(service2.tags.map((t: any) => t.id));
    const commonTags = [...tags1].filter(x => tags2.has(x));
    if (commonTags.length > 0) {
      reasons.push('Similar features');
    }

    const priceDiff = Math.abs(service1.price - service2.price);
    if (priceDiff < service1.price * 0.2) {
      reasons.push('Similar price');
    }

    return reasons;
  }

  private calculatePopularityScore(service: any): number {
    const bookingCount = service.bookings?.length || 0;
    const reviewCount = service.reviews?.length || 0;
    const avgRating = this.calculateAverageRating(service.reviews);

    // Normalize and combine
    const bookingScore = Math.min(bookingCount / 100, 1) * 0.4;
    const reviewScore = Math.min(reviewCount / 50, 1) * 0.3;
    const ratingScore = (avgRating / 5) * 0.3;

    return bookingScore + reviewScore + ratingScore;
  }

  private calculateAverageRating(reviews: any[]): number {
    if (!reviews || reviews.length === 0) return 0;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return sum / reviews.length;
  }

  async invalidateUserRecommendations(userId: string): Promise<void> {
    await redis.del(`recommendations:${userId}`);
  }

  async invalidateServiceRecommendations(serviceId: string): Promise<void> {
    await redis.del(`similar:${serviceId}`);
  }
}

export default new RecommendationService();
