export enum UserRole {
  CUSTOMER = 'CUSTOMER',
  PROVIDER = 'PROVIDER',
  ADMIN = 'ADMIN',
  MODERATOR = 'MODERATOR',
}

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  SUSPENDED = 'SUSPENDED',
  BANNED = 'BANNED',
  PENDING_VERIFICATION = 'PENDING_VERIFICATION',
}

export enum VerificationStatus {
  UNVERIFIED = 'UNVERIFIED',
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  REJECTED = 'REJECTED',
}

export interface User {
  id: string;
  email: string;
  username: string;
  role: UserRole;
  status: UserStatus;
  profile: UserProfile;
  settings: UserSettings;
  verification: UserVerification;
  statistics: UserStatistics;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt?: Date;
}

export interface UserProfile {
  firstName: string;
  lastName: string;
  displayName?: string;
  avatar?: string;
  bio?: string;
  phone?: string;
  dateOfBirth?: Date;
  gender?: 'male' | 'female' | 'other' | 'prefer_not_to_say';
  address?: Address;
  languages?: string[];
  timezone?: string;
  socialLinks?: SocialLinks;
}

export interface Address {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  coordinates?: {
    latitude: number;
    longitude: number;
  };
}

export interface SocialLinks {
  facebook?: string;
  twitter?: string;
  instagram?: string;
  linkedin?: string;
  website?: string;
}

export interface UserSettings {
  notifications: NotificationSettings;
  privacy: PrivacySettings;
  preferences: UserPreferences;
}

export interface NotificationSettings {
  email: {
    enabled: boolean;
    bookings: boolean;
    messages: boolean;
    reviews: boolean;
    promotions: boolean;
    newsletter: boolean;
  };
  push: {
    enabled: boolean;
    bookings: boolean;
    messages: boolean;
    reviews: boolean;
  };
  sms: {
    enabled: boolean;
    bookings: boolean;
    reminders: boolean;
  };
}

export interface PrivacySettings {
  profileVisibility: 'public' | 'private' | 'connections';
  showEmail: boolean;
  showPhone: boolean;
  showLocation: boolean;
  allowMessages: 'everyone' | 'connections' | 'none';
  allowReviews: boolean;
}

export interface UserPreferences {
  language: string;
  currency: string;
  theme: 'light' | 'dark' | 'auto';
  dateFormat: string;
  timeFormat: '12h' | '24h';
}

export interface UserVerification {
  email: VerificationStatus;
  phone: VerificationStatus;
  identity: VerificationStatus;
  background: VerificationStatus;
  documents?: VerificationDocument[];
}

export interface VerificationDocument {
  id: string;
  type: 'id_card' | 'passport' | 'drivers_license' | 'business_license' | 'other';
  url: string;
  status: VerificationStatus;
  uploadedAt: Date;
  verifiedAt?: Date;
  rejectionReason?: string;
}

export interface UserStatistics {
  totalBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  totalSpent: number;
  totalEarned: number;
  averageRating: number;
  totalReviews: number;
  responseRate?: number;
  responseTime?: number;
  completionRate?: number;
}

export interface CreateUserDTO {
  email: string;
  username: string;
  password: string;
  role: UserRole;
  profile: {
    firstName: string;
    lastName: string;
    phone?: string;
  };
}

export interface UpdateUserDTO {
  username?: string;
  profile?: Partial<UserProfile>;
  settings?: Partial<UserSettings>;
}

export interface UpdatePasswordDTO {
  currentPassword: string;
  newPassword: string;
}

export interface UserFilter {
  role?: UserRole;
  status?: UserStatus;
  verificationStatus?: VerificationStatus;
  search?: string;
  createdAfter?: Date;
  createdBefore?: Date;
}

export interface UserSearchQuery {
  query: string;
  role?: UserRole;
  location?: {
    latitude: number;
    longitude: number;
    radius: number;
  };
  skills?: string[];
  rating?: number;
  verified?: boolean;
  limit?: number;
  offset?: number;
}

export interface ProviderProfile extends UserProfile {
  businessName?: string;
  businessType?: string;
  yearsOfExperience?: number;
  skills: string[];
  certifications: Certification[];
  portfolio: PortfolioItem[];
  serviceAreas: string[];
  insurance?: InsuranceInfo;
}

export interface Certification {
  id: string;
  name: string;
  issuer: string;
  issueDate: Date;
  expiryDate?: Date;
  credentialId?: string;
  url?: string;
}

export interface PortfolioItem {
  id: string;
  title: string;
  description: string;
  images: string[];
  completedAt: Date;
  category?: string;
}

export interface InsuranceInfo {
  provider: string;
  policyNumber: string;
  coverage: number;
  expiryDate: Date;
  documentUrl?: string;
}

export interface UserActivity {
  id: string;
  userId: string;
  type: string;
  action: string;
  metadata?: any;
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
}

export interface UserSession {
  id: string;
  userId: string;
  token: string;
  refreshToken?: string;
  ipAddress: string;
  userAgent: string;
  expiresAt: Date;
  createdAt: Date;
  lastActivityAt: Date;
}

export interface UserConnection {
  id: string;
  userId: string;
  connectedUserId: string;
  status: 'pending' | 'accepted' | 'blocked';
  createdAt: Date;
  acceptedAt?: Date;
}

export interface UserBlock {
  id: string;
  userId: string;
  blockedUserId: string;
  reason?: string;
  createdAt: Date;
}
