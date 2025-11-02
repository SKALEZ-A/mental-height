import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

class DatabaseConfig {
  private prisma: PrismaClient | null = null;

  async connect(): Promise<void> {
    try {
      this.prisma = new PrismaClient({
        log: ['query', 'error', 'warn'],
      });

      await this.prisma.$connect();
      logger.info('Database connected successfully');
    } catch (error) {
      logger.error(`Failed to connect to database: ${error}`);
      throw error;
    }
  }

  getClient(): PrismaClient {
    if (!this.prisma) {
      throw new Error('Database client not initialized');
    }
    return this.prisma;
  }

  async disconnect(): Promise<void> {
    if (this.prisma) {
      await this.prisma.$disconnect();
      this.prisma = null;
      logger.info('Database disconnected');
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      if (!this.prisma) return false;
      await this.prisma.$queryRaw`SELECT 1`;
      return true;
    } catch (error) {
      logger.error(`Database health check failed: ${error}`);
      return false;
    }
  }
}

export const databaseConfig = new DatabaseConfig();
