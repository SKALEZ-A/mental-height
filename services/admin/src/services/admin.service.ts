import { getDatabase } from '../config/database';
import { logger } from '../utils/logger';
import bcrypt from 'bcrypt';
import { AppError } from '../utils/errors';

export class AdminService {
  private db = getDatabase();

  async createAdmin(data: {
    email: string;
    password: string;
    name: string;
    role: string;
  }): Promise<any> {
    try {
      const existingAdmin = await this.db.adminUser.findUnique({
        where: { email: data.email },
      });

      if (existingAdmin) {
        throw new AppError('Admin already exists', 409, 'ADMIN_EXISTS');
      }

      const hashedPassword = await bcrypt.hash(data.password, 10);

      const admin = await this.db.adminUser.create({
        data: {
          ...data,
          password: hashedPassword,
          isActive: true,
        },
      });

      logger.info(`Admin created: ${admin.email}`);
      return admin;
    } catch (error) {
      logger.error('Error creating admin:', error);
      throw error;
    }
  }

  async getAdmins(): Promise<any[]> {
    try {
      return await this.db.adminUser.findMany({
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
          lastLogin: true,
          createdAt: true,
        },
      });
    } catch (error) {
      logger.error('Error getting admins:', error);
      throw error;
    }
  }

  async updateAdmin(adminId: string, data: any): Promise<any> {
    try {
      const admin = await this.db.adminUser.update({
        where: { id: adminId },
        data,
      });

      logger.info(`Admin updated: ${adminId}`);
      return admin;
    } catch (error) {
      logger.error('Error updating admin:', error);
      throw error;
    }
  }

  async deleteAdmin(adminId: string): Promise<void> {
    try {
      await this.db.adminUser.delete({
        where: { id: adminId },
      });

      logger.info(`Admin deleted: ${adminId}`);
    } catch (error) {
      logger.error('Error deleting admin:', error);
      throw error;
    }
  }

  async logAudit(data: {
    adminId: string;
    action: string;
    resource: string;
    resourceId?: string;
    changes?: any;
  }): Promise<void> {
    try {
      await this.db.auditLog.create({
        data: {
          ...data,
          timestamp: new Date(),
        },
      });
    } catch (error) {
      logger.error('Error logging audit:', error);
    }
  }
}

export default new AdminService();
