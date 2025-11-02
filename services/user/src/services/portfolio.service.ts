import { PrismaClient } from '@prisma/client';
import { AppError } from '../utils/errors';
import { S3Service } from './s3.service';
import { CacheService } from './cache.service';
import { EventEmitter } from '../utils/eventEmitter';
import sharp from 'sharp';

const prisma = new PrismaClient();

export class PortfolioService {
  private s3Service: S3Service;
  private cacheService: CacheService;
  private eventEmitter: EventEmitter;

  constructor() {
    this.s3Service = new S3Service();
    this.cacheService = new CacheService();
    this.eventEmitter = new EventEmitter();
  }

  async getPortfolio(userId: string): Promise<any> {
    const cacheKey = `portfolio:${userId}`;
    const cached = await this.cacheService.get(cacheKey);
    
    if (cached) {
      return JSON.parse(cached);
    }

    const portfolioItems = await prisma.portfolioItem.findMany({
      where: { providerId: userId },
      orderBy: [
        { featured: 'desc' },
        { completionDate: 'desc' }
      ]
    });

    await this.cacheService.set(cacheKey, JSON.stringify(portfolioItems), 600);

    return portfolioItems;
  }

  async createItem(userId: string, itemData: any, files?: Express.Multer.File[]): Promise<any> {
    const images: string[] = [];
    const videos: string[] = [];

    if (files && files.length > 0) {
      for (const file of files) {
        if (file.mimetype.startsWith('image/')) {
          const processedImage = await sharp(file.buffer)
            .resize(1200, 800, { fit: 'inside', withoutEnlargement: true })
            .jpeg({ quality: 85 })
            .toBuffer();

          const fileName = `portfolio/${userId}/${Date.now()}_${file.originalname}`;
          const imageUrl = await this.s3Service.uploadFile(fileName, processedImage, 'image/jpeg');
          images.push(imageUrl);
        } else if (file.mimetype.startsWith('video/')) {
          const fileName = `portfolio/${userId}/${Date.now()}_${file.originalname}`;
          const videoUrl = await this.s3Service.uploadFile(fileName, file.buffer, file.mimetype);
          videos.push(videoUrl);
        }
      }
    }

    const portfolioItem = await prisma.portfolioItem.create({
      data: {
        providerId: userId,
        title: itemData.title,
        description: itemData.description,
        category: itemData.category,
        completionDate: new Date(itemData.completionDate),
        clientTestimonial: itemData.clientTestimonial,
        featured: itemData.featured || false,
        images,
        videos
      }
    });

    await this.cacheService.delete(`portfolio:${userId}`);
    
    this.eventEmitter.emit('portfolio.item_created', { userId, itemId: portfolioItem.id });

    return portfolioItem;
  }

  async updateItem(userId: string, itemId: string, updateData: any): Promise<any> {
    const item = await prisma.portfolioItem.findFirst({
      where: {
        id: itemId,
        providerId: userId
      }
    });

    if (!item) {
      throw new AppError('Portfolio item not found', 404);
    }

    const updatedItem = await prisma.portfolioItem.update({
      where: { id: itemId },
      data: updateData
    });

    await this.cacheService.delete(`portfolio:${userId}`);
    
    this.eventEmitter.emit('portfolio.item_updated', { userId, itemId });

    return updatedItem;
  }

  async deleteItem(userId: string, itemId: string): Promise<void> {
    const item = await prisma.portfolioItem.findFirst({
      where: {
        id: itemId,
        providerId: userId
      }
    });

    if (!item) {
      throw new AppError('Portfolio item not found', 404);
    }

    // Delete associated media from S3
    for (const imageUrl of item.images) {
      await this.s3Service.deleteFile(imageUrl);
    }

    for (const videoUrl of item.videos) {
      await this.s3Service.deleteFile(videoUrl);
    }

    await prisma.portfolioItem.delete({
      where: { id: itemId }
    });

    await this.cacheService.delete(`portfolio:${userId}`);
    
    this.eventEmitter.emit('portfolio.item_deleted', { userId, itemId });
  }

  async featureItem(userId: string, itemId: string, featured: boolean): Promise<void> {
    const item = await prisma.portfolioItem.findFirst({
      where: {
        id: itemId,
        providerId: userId
      }
    });

    if (!item) {
      throw new AppError('Portfolio item not found', 404);
    }

    await prisma.portfolioItem.update({
      where: { id: itemId },
      data: { featured }
    });

    await this.cacheService.delete(`portfolio:${userId}`);
    
    this.eventEmitter.emit('portfolio.item_featured', { userId, itemId, featured });
  }

  async addMedia(userId: string, itemId: string, files: Express.Multer.File[]): Promise<string[]> {
    const item = await prisma.portfolioItem.findFirst({
      where: {
        id: itemId,
        providerId: userId
      }
    });

    if (!item) {
      throw new AppError('Portfolio item not found', 404);
    }

    const mediaUrls: string[] = [];

    for (const file of files) {
      if (file.mimetype.startsWith('image/')) {
        const processedImage = await sharp(file.buffer)
          .resize(1200, 800, { fit: 'inside', withoutEnlargement: true })
          .jpeg({ quality: 85 })
          .toBuffer();

        const fileName = `portfolio/${userId}/${Date.now()}_${file.originalname}`;
        const imageUrl = await this.s3Service.uploadFile(fileName, processedImage, 'image/jpeg');
        mediaUrls.push(imageUrl);
        
        await prisma.portfolioItem.update({
          where: { id: itemId },
          data: {
            images: {
              push: imageUrl
            }
          }
        });
      } else if (file.mimetype.startsWith('video/')) {
        const fileName = `portfolio/${userId}/${Date.now()}_${file.originalname}`;
        const videoUrl = await this.s3Service.uploadFile(fileName, file.buffer, file.mimetype);
        mediaUrls.push(videoUrl);
        
        await prisma.portfolioItem.update({
          where: { id: itemId },
          data: {
            videos: {
              push: videoUrl
            }
          }
        });
      }
    }

    await this.cacheService.delete(`portfolio:${userId}`);
    
    this.eventEmitter.emit('portfolio.media_added', { userId, itemId, mediaUrls });

    return mediaUrls;
  }

  async removeMedia(userId: string, itemId: string, mediaUrl: string): Promise<void> {
    const item = await prisma.portfolioItem.findFirst({
      where: {
        id: itemId,
        providerId: userId
      }
    });

    if (!item) {
      throw new AppError('Portfolio item not found', 404);
    }

    const isImage = item.images.includes(mediaUrl);
    const isVideo = item.videos.includes(mediaUrl);

    if (!isImage && !isVideo) {
      throw new AppError('Media not found in portfolio item', 404);
    }

    await this.s3Service.deleteFile(mediaUrl);

    if (isImage) {
      await prisma.portfolioItem.update({
        where: { id: itemId },
        data: {
          images: item.images.filter(url => url !== mediaUrl)
        }
      });
    } else {
      await prisma.portfolioItem.update({
        where: { id: itemId },
        data: {
          videos: item.videos.filter(url => url !== mediaUrl)
        }
      });
    }

    await this.cacheService.delete(`portfolio:${userId}`);
    
    this.eventEmitter.emit('portfolio.media_removed', { userId, itemId, mediaUrl });
  }
}
