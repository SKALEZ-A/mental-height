import { getDatabase } from '../config/database';
import { logger } from '../utils/logger';
import { AppError } from '../utils/errors';

export class UserManagementService {
  private db = getDatabase();

  async getAllUsers(filters?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
  }): Promise<any> {
    try {
      const page = filters?.page || 1;
      const limit = filters?.limit || 20;
      const skip = (page - 1) * limit;

      const where: any = {};

      if (filters?.search) {
        where.OR = [
          { email: { contains: filters.search, mode: 'insensitive' } },
          { name: { contains: filters.search, mode: 'insensitive' } },
        ];
      }

      if (filters?.status) {
        where.isActive = filters.status === 'active';
      }

      const [users, total] = await Promise.all([
        this.db.user.findMany({
          where,
          skip,
          take: limit,
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
            isActive: true,
            emailVerified: true,
            createdAt: true,
            lastLogin: true,
          },
        }),
        this.db.user.count({ where }),
      ]);

      return {
        users,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      logger.error('Error getting users:', error);
      throw error;
    }
  }

  async getUserDetails(userId: string): Promise<any> {
    try {
      const user = await this.db.user.findUnique({
        where: { id: userId },
        include: {
          profile: true,
          services: true,
          bookings: true,
          reviews: true,
        },
      });

      if (!user) {
        throw new AppError('User not found', 404, 'USER_NOT_FOUND');
      }

      return user;
    } catch (error) {
      logger.error('Error getting user details:', error);
      throw error;
    }
  }

  async suspendUser(userId: string, reason: string): Promise<void> {
    try {
      await this.db.user.update({
        where: { id: userId },
        data: {
          isActive: false,
          suspensionReason: reason,
          suspendedAt: new Date(),
        },
      });

      logger.info(`User suspended: ${userId}`);
    } catch (error) {
      logger.error('Error suspending user:', error);
      throw error;
    }
  }

  async activateUser(userId: string): Promise<void> {
    try {
      await this.db.user.update({
        where: { id: userId },
        data: {
          isActive: true,
          suspensionReason: null,
          suspendedAt: null,
        },
      });

      logger.info(`User activated: ${userId}`);
    } catch (error) {
      logger.error('Error activating user:', error);
      throw error;
    }
  }

  async deleteUser(userId: string): Promise<void> {
    try {
      await this.db.user.delete({
        where: { id: userId },
      });

      logger.info(`User deleted: ${userId}`);
    } catch (error) {
      logger.error('Error deleting user:', error);
      throw error;
    }
  }
}

export default new UserManagementService();
