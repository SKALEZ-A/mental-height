import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

let prisma: PrismaClient;

export const initializeDatabase = (): PrismaClient => {
  if (!prisma) {
    prisma = new PrismaClient({
      log: [
        { level: 'query', emit: 'event' },
        { level: 'error', emit: 'stdout' },
        { level: 'warn', emit: 'stdout' },
      ],
      errorFormat: 'pretty',
    });

    prisma.$on('query' as never, (e: any) => {
      logger.debug('Query: ' + e.query);
      logger.debug('Duration: ' + e.duration + 'ms');
    });

    prisma.$connect()
      .then(() => logger.info('Messaging database connected'))
      .catch((error) => {
        logger.error('Messaging database connection failed:', error);
        process.exit(1);
      });
  }

  return prisma;
};

export const closeDatabase = async (): Promise<void> => {
  if (prisma) {
    await prisma.$disconnect();
    logger.info('Messaging database disconnected');
  }
};

export const getDatabase = (): PrismaClient => {
  if (!prisma) {
    return initializeDatabase();
  }
  return prisma;
};

export default getDatabase;
