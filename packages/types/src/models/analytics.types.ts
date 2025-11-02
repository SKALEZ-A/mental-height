export enum AnalyticsEventType {
  PAGE_VIEW = 'PAGE_VIEW',
  USER_SIGNUP = 'USER_SIGNUP',
  USER_LOGIN = 'USER_LOGIN',
  SERVICE_VIEW = 'SERVICE_VIEW',
  SERVICE_SEARCH = 'SERVICE_SEARCH',
  BOOKING_CREATED = 'BOOKING_CREATED',
  BOOKING_COMPLETED = 'BOOKING_COMPLETED',
  BOOKING_CANCELLED = 'BOOKING_CANCELLED',
  PAYMENT_INITIATED = 'PAYMENT_INITIATED',
  PAYMENT_COMPLETED = 'PAYMENT_COMPLETED',
  PAYMENT_FAILED = 'PAYMENT_FAILED',
  MESSAGE_SENT = 'MESSAGE_SENT',
  REVIEW_CREATED = 'REVIEW_CREATED',
  PROFILE_UPDATED = 'PROFILE_UPDATED',
  SERVICE_CREATED = 'SERVICE_CREATED',
  SERVICE_UPDATED = 'SERVICE_UPDATED',
  SEARCH_PERFORMED = 'SEARCH_PERFORMED',
  FILTER_APPLIED = 'FILTER_APPLIED',
  SHARE_ACTION = 'SHARE_ACTION',
  FAVORITE_ADDED = 'FAVORITE_ADDED',
  FAVORITE_REMOVED = 'FAVORITE_REMOVED'
}

export interface AnalyticsEvent {
  id: string;
  type: AnalyticsEventType;
  userId?: string;
  sessionId: string;
  properties: Record<string, any>;
  metadata: {
    userAgent: string;
    ip: string;
    country?: string;
    city?: string;
    device: string;
    browser: string;
    os: string;
    referrer?: string;
  };
  timestamp: Date;
}

export interface UserAnalytics {
  userId: string;
  totalSessions: number;
  totalPageViews: number;
  totalBookings: number;
  totalSpent: number;
  averageSessionDuration: number;
  lastActive: Date;
  signupDate: Date;
  lifetimeValue: number;
  engagementScore: number;
}

export interface ServiceAnalytics {
  serviceId: string;
  views: number;
  uniqueViews: number;
  bookings: number;
  completedBookings: number;
  cancelledBookings: number;
  revenue: number;
  averageRating: number;
  totalReviews: number;
  conversionRate: number;
  popularityScore: number;
}

export interface PlatformAnalytics {
  totalUsers: number;
  activeUsers: number;
  newUsers: number;
  totalServices: number;
  activeServices: number;
  totalBookings: number;
  completedBookings: number;
  totalRevenue: number;
  averageBookingValue: number;
  userRetentionRate: number;
  serviceGrowthRate: number;
  revenueGrowthRate: number;
}

export interface TimeSeriesData {
  timestamp: Date;
  value: number;
  label?: string;
}

export interface CategoryAnalytics {
  category: string;
  serviceCount: number;
  bookingCount: number;
  revenue: number;
  averageRating: number;
  growthRate: number;
}

export interface GeographicAnalytics {
  country: string;
  city?: string;
  userCount: number;
  serviceCount: number;
  bookingCount: number;
  revenue: number;
}

export interface ConversionFunnel {
  stage: string;
  count: number;
  conversionRate: number;
  dropoffRate: number;
}

export interface CohortAnalysis {
  cohort: string;
  period: string;
  userCount: number;
  retentionRate: number;
  revenue: number;
  averageLifetimeValue: number;
}

export interface SearchAnalytics {
  query: string;
  count: number;
  resultsCount: number;
  clickThroughRate: number;
  conversionRate: number;
}

export interface PerformanceMetrics {
  endpoint: string;
  method: string;
  averageResponseTime: number;
  p95ResponseTime: number;
  p99ResponseTime: number;
  requestCount: number;
  errorRate: number;
  successRate: number;
}

export interface RevenueAnalytics {
  period: string;
  totalRevenue: number;
  platformFee: number;
  providerEarnings: number;
  refunds: number;
  netRevenue: number;
  transactionCount: number;
  averageTransactionValue: number;
}

export interface UserBehaviorAnalytics {
  userId: string;
  sessionCount: number;
  averageSessionDuration: number;
  pagesPerSession: number;
  bounceRate: number;
  mostViewedServices: string[];
  mostSearchedTerms: string[];
  preferredCategories: string[];
  devicePreference: string;
  timeOfDayPreference: string;
}

export interface ProviderAnalytics {
  providerId: string;
  totalServices: number;
  activeServices: number;
  totalBookings: number;
  completedBookings: number;
  cancellationRate: number;
  averageRating: number;
  totalReviews: number;
  totalEarnings: number;
  averageResponseTime: number;
  completionRate: number;
  repeatCustomerRate: number;
}

export interface MarketingAnalytics {
  campaign: string;
  channel: string;
  impressions: number;
  clicks: number;
  conversions: number;
  cost: number;
  revenue: number;
  roi: number;
  ctr: number;
  cpc: number;
  cpa: number;
}

export interface AnalyticsQuery {
  startDate: Date;
  endDate: Date;
  granularity?: 'hour' | 'day' | 'week' | 'month';
  filters?: Record<string, any>;
  groupBy?: string[];
  metrics?: string[];
}

export interface AnalyticsDashboard {
  overview: PlatformAnalytics;
  timeSeries: TimeSeriesData[];
  topServices: ServiceAnalytics[];
  topProviders: ProviderAnalytics[];
  categoryBreakdown: CategoryAnalytics[];
  geographicDistribution: GeographicAnalytics[];
  conversionFunnel: ConversionFunnel[];
  recentActivity: AnalyticsEvent[];
}
