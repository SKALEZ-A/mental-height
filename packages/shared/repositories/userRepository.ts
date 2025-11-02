import { PrismaClient } from '@prisma/client';
import { BaseRepository } from './baseRepository';

export interface User {
  id: string;
  email: string;
  username: string;
  role: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class UserRepository extends BaseRepository<User> {
  constructor(prisma: PrismaClient) {
    super(prisma, 'user');
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.findOne({ email });
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.findOne({ username });
  }

  async findActiveUsers(page: number = 1, pageSize: number = 10) {
    return this.paginate(page, pageSize, {
      where: { isActive: true },
      orderBy: { createdAt: 'desc' }
    });
  }

  async findByRole(role: string) {
    return this.findMany({
      where: { role },
      orderBy: { createdAt: 'desc' }
    });
  }

  async updateLastLogin(userId: string): Promise<User> {
    return this.update(userId, { lastLoginAt: new Date() } as any);
  }

  async deactivateUser(userId: string): Promise<User> {
    return this.update(userId, { isActive: false } as any);
  }

  async activateUser(userId: string): Promise<User> {
    return this.update(userId, { isActive: true } as any);
  }

  async searchUsers(query: string, page: number = 1, pageSize: number = 10) {
    return this.paginate(page, pageSize, {
      where: {
        OR: [
          { email: { contains: query, mode: 'insensitive' } },
          { username: { contains: query, mode: 'insensitive' } },
          { firstName: { contains: query, mode: 'insensitive' } },
          { lastName: { contains: query, mode: 'insensitive' } }
        ]
      }
    });
  }

  async getUserStats(userId: string) {
    const user = await this.findById(userId, {
      _count: {
        select: {
          bookings: true,
          services: true,
          reviews: true,
          messages: true
        }
      }
    });
    return user;
  }
}
