export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  permissions: Permission[];
  isActive: boolean;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export enum AdminRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  ADMIN = 'ADMIN',
  MODERATOR = 'MODERATOR',
  SUPPORT = 'SUPPORT',
}

export enum Permission {
  MANAGE_USERS = 'MANAGE_USERS',
  MANAGE_SERVICES = 'MANAGE_SERVICES',
  MANAGE_BOOKINGS = 'MANAGE_BOOKINGS',
  MANAGE_PAYMENTS = 'MANAGE_PAYMENTS',
  MANAGE_REVIEWS = 'MANAGE_REVIEWS',
  MANAGE_REPORTS = 'MANAGE_REPORTS',
  VIEW_ANALYTICS = 'VIEW_ANALYTICS',
  MANAGE_SETTINGS = 'MANAGE_SETTINGS',
  MANAGE_ADMINS = 'MANAGE_ADMINS',
}

export interface SystemMetrics {
  totalUsers: number;
  activeUsers: number;
  totalServices: number;
  activeServices: number;
  totalBookings: number;
  completedBookings: number;
  totalRevenue: number;
  averageRating: number;
}

export interface AuditLog {
  id: string;
  adminId: string;
  action: string;
  resource: string;
  resourceId?: string;
  changes?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  timestamp: Date;
}
