export enum ServiceStatus {
  DRAFT = 'DRAFT',
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  SUSPENDED = 'SUSPENDED',
  ARCHIVED = 'ARCHIVED',
}

export enum ServiceCategory {
  HOME_SERVICES = 'HOME_SERVICES',
  PROFESSIONAL_SERVICES = 'PROFESSIONAL_SERVICES',
  PERSONAL_CARE = 'PERSONAL_CARE',
  EDUCATION = 'EDUCATION',
  HEALTH_WELLNESS = 'HEALTH_WELLNESS',
  EVENTS = 'EVENTS',
  AUTOMOTIVE = 'AUTOMOTIVE',
  TECHNOLOGY = 'TECHNOLOGY',
  CREATIVE = 'CREATIVE',
  OTHER = 'OTHER',
}

export enum PricingType {
  FIXED = 'FIXED',
  HOURLY = 'HOURLY',
  DAILY = 'DAILY',
  CUSTOM = 'CUSTOM',
}

export interface Service {
  id: string;
  providerId: string;
  title: string;
  description: string;
  category: ServiceCategory;
  subcategory?: string;
  status: ServiceStatus;
  pricing: ServicePricing;
  duration: number;
  location: ServiceLocation;
  availability: ServiceAvailability;
  images: string[];
  tags: string[];
  requirements?: string[];
  cancellationPolicy?: CancellationPolicy;
  rating: number;
  reviewCount: number;
  bookingCount: number;
  featured: boolean;
  verified: boolean;
  metadata?: ServiceMetadata;
  createdAt: Date;
  updatedAt: Date;
}

export interface ServicePricing {
  type: PricingType;
  basePrice: number;
  currency: string;
  minPrice?: number;
  maxPrice?: number;
  deposit?: number;
  additionalFees?: AdditionalFee[];
  discounts?: Discount[];
}

export interface AdditionalFee {
  name: string;
  amount: number;
  type: 'fixed' | 'percentage';
  required: boolean;
}

export interface Discount {
  name: string;
  type: 'percentage' | 'fixed';
  value: number;
  code?: string;
  validFrom?: Date;
  validUntil?: Date;
  minBookingAmount?: number;
  maxUses?: number;
  usedCount: number;
}

export interface ServiceLocation {
  type: 'provider' | 'customer' | 'both' | 'online';
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  coordinates?: {
    latitude: number;
    longitude: number;
  };
  serviceRadius?: number;
  travelFee?: number;
}

export interface ServiceAvailability {
  schedule: WeeklySchedule;
  exceptions?: DateException[];
  advanceBooking: {
    min: number;
    max: number;
    unit: 'hours' | 'days' | 'weeks';
  };
  bufferTime?: number;
  maxBookingsPerDay?: number;
}

export interface WeeklySchedule {
  monday?: DaySchedule;
  tuesday?: DaySchedule;
  wednesday?: DaySchedule;
  thursday?: DaySchedule;
  friday?: DaySchedule;
  saturday?: DaySchedule;
  sunday?: DaySchedule;
}

export interface DaySchedule {
  available: boolean;
  slots: TimeSlot[];
}

export interface TimeSlot {
  startTime: string;
  endTime: string;
}

export interface DateException {
  date: Date;
  available: boolean;
  reason?: string;
  slots?: TimeSlot[];
}

export interface CancellationPolicy {
  allowCancellation: boolean;
  refundPolicy: RefundPolicy[];
  noShowFee?: number;
}

export interface RefundPolicy {
  hoursBeforeService: number;
  refundPercentage: number;
}

export interface ServiceMetadata {
  views: number;
  favorites: number;
  lastBookedAt?: Date;
  popularityScore: number;
  qualityScore: number;
  responseTime?: number;
  completionRate?: number;
}

export interface CreateServiceDTO {
  title: string;
  description: string;
  category: ServiceCategory;
  subcategory?: string;
  pricing: ServicePricing;
  duration: number;
  location: ServiceLocation;
  availability: ServiceAvailability;
  images?: string[];
  tags?: string[];
  requirements?: string[];
  cancellationPolicy?: CancellationPolicy;
}

export interface UpdateServiceDTO {
  title?: string;
  description?: string;
  category?: ServiceCategory;
  subcategory?: string;
  status?: ServiceStatus;
  pricing?: ServicePricing;
  duration?: number;
  location?: ServiceLocation;
  availability?: ServiceAvailability;
  images?: string[];
  tags?: string[];
  requirements?: string[];
  cancellationPolicy?: CancellationPolicy;
}

export interface ServiceFilter {
  category?: ServiceCategory;
  subcategory?: string;
  status?: ServiceStatus;
  providerId?: string;
  minPrice?: number;
  maxPrice?: number;
  location?: {
    latitude: number;
    longitude: number;
    radius: number;
  };
  rating?: number;
  featured?: boolean;
  verified?: boolean;
  tags?: string[];
  availability?: {
    date: Date;
    time?: string;
  };
}

export interface ServiceSearchQuery {
  query: string;
  category?: ServiceCategory;
  location?: {
    latitude: number;
    longitude: number;
    radius: number;
  };
  minPrice?: number;
  maxPrice?: number;
  rating?: number;
  sortBy?: 'relevance' | 'price' | 'rating' | 'popularity' | 'distance';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export interface ServiceStatistics {
  totalServices: number;
  activeServices: number;
  totalBookings: number;
  totalRevenue: number;
  averageRating: number;
  totalReviews: number;
  viewCount: number;
  favoriteCount: number;
  conversionRate: number;
  servicesByCategory: Record<ServiceCategory, number>;
  topServices: Array<{
    serviceId: string;
    title: string;
    bookings: number;
    revenue: number;
  }>;
}

export interface ServiceRecommendation {
  serviceId: string;
  score: number;
  reason: string;
}
