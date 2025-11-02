// User Types
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  accountType: 'CLIENT' | 'PROVIDER' | 'BUSINESS' | 'ADMIN';
  emailVerified: boolean;
  phoneVerified: boolean;
  twoFactorEnabled: boolean;
  web3Address?: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'DELETED';
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt?: Date;
}

export interface ServiceProviderProfile {
  userId: string;
  bio?: string;
  tagline?: string;
  serviceCategories: string[];
  hourlyRate?: number;
  currency: string;
  serviceRadius?: number;
  yearsOfExperience?: number;
  languages: string[];
  responseTime?: number;
  completionRate?: number;
  acceptsTimeCredits: boolean;
  insuranceVerified: boolean;
  backgroundCheckVerified: boolean;
}

// Service Types
export interface Service {
  id: string;
  providerId: string;
  title: string;
  description: string;
  category: string;
  subcategory?: string;
  tags: string[];
  pricingType: 'HOURLY' | 'FIXED' | 'PACKAGE' | 'SUBSCRIPTION';
  basePrice: number;
  currency: string;
  timeCreditsAccepted: boolean;
  duration?: number;
  locationType: 'ON_SITE' | 'REMOTE' | 'BOTH';
  latitude?: number;
  longitude?: number;
  images: string[];
  featured: boolean;
  active: boolean;
  viewCount: number;
  bookingCount: number;
  createdAt: Date;
  updatedAt: Date;
}

// Booking Types
export interface Booking {
  id: string;
  serviceId?: string;
  serviceRequestId?: string;
  clientId: string;
  providerId: string;
  status: BookingStatus;
  scheduledDate: Date;
  duration: number;
  locationType?: 'ON_SITE' | 'REMOTE' | 'BOTH';
  locationAddress?: string;
  latitude?: number;
  longitude?: number;
  basePrice: number;
  discountAmount: number;
  timeCredits: number;
  totalAmount: number;
  currency: string;
  paymentStatus: 'PENDING' | 'PAID' | 'REFUNDED';
  confirmationCode: string;
  createdAt: Date;
  updatedAt: Date;
}

export type BookingStatus = 
  | 'PENDING'
  | 'CONFIRMED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW'
  | 'DISPUTED';

// Payment Types
export interface Payment {
  id: string;
  bookingId: string;
  payerId: string;
  payeeId: string;
  amount: number;
  currency: string;
  paymentMethodType: PaymentMethodType;
  paymentProvider?: string;
  transactionId?: string;
  status: PaymentStatus;
  platformFee?: number;
  processingFee?: number;
  netAmount?: number;
  createdAt: Date;
  completedAt?: Date;
}

export type PaymentMethodType = 
  | 'CREDIT_CARD'
  | 'DEBIT_CARD'
  | 'BANK_ACCOUNT'
  | 'PAYPAL'
  | 'CRYPTO';

export type PaymentStatus = 
  | 'PENDING'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'FAILED'
  | 'REFUNDED';

// Review Types
export interface Review {
  id: string;
  bookingId: string;
  reviewerId: string;
  revieweeId: string;
  reviewerType: 'CLIENT' | 'PROVIDER';
  overallRating: number;
  qualityRating?: number;
  punctualityRating?: number;
  communicationRating?: number;
  valueRating?: number;
  comment?: string;
  photos: string[];
  videos: string[];
  verifiedPurchase: boolean;
  helpfulCount: number;
  notHelpfulCount: number;
  status: ReviewStatus;
  createdAt: Date;
  updatedAt: Date;
}

export type ReviewStatus = 'PENDING' | 'PUBLISHED' | 'FLAGGED' | 'REMOVED';

// Reputation Types
export interface ReputationScore {
  userId: string;
  overallScore: number;
  reviewScore: number;
  completionRate: number;
  responseTimeScore: number;
  verificationScore: number;
  experienceScore: number;
  disputeScore: number;
  trustLevel: TrustLevel;
  totalReviews: number;
  averageRating: number;
  blockchainRecords: string[];
  lastUpdated: Date;
}

export type TrustLevel = 'NEW' | 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';

// Time Banking Types
export interface TimeBankAccount {
  userId: string;
  balance: number;
  pendingCredits: number;
  totalEarned: number;
  totalSpent: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface TimeCreditTransaction {
  id: string;
  fromUserId?: string;
  toUserId?: string;
  amount: number;
  type: TimeCreditTransactionType;
  bookingId?: string;
  description?: string;
  status: TimeCreditTransactionStatus;
  expiresAt?: Date;
  createdAt: Date;
  completedAt?: Date;
}

export type TimeCreditTransactionType = 'EARN' | 'SPEND' | 'TRANSFER' | 'ADJUSTMENT';
export type TimeCreditTransactionStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REVERSED';

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: ApiError;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
  };
}

export interface ApiError {
  code: string;
  message: string;
  details?: any;
  timestamp: string;
  requestId: string;
  path: string;
}

// Search Types
export interface SearchQuery {
  q?: string;
  category?: string;
  location?: Location;
  radius?: number;
  priceMin?: number;
  priceMax?: number;
  minRating?: number;
  availableOnly?: boolean;
  sortBy?: 'relevance' | 'rating' | 'price_low' | 'price_high' | 'distance' | 'popular';
  offset?: number;
  limit?: number;
}

export interface SearchResults<T = any> {
  total: number;
  results: T[];
  facets?: {
    categories?: Array<{ key: string; count: number }>;
    priceRanges?: Array<{ key: string; count: number }>;
    ratings?: Array<{ key: string; count: number }>;
  };
  took: number;
}

export interface Location {
  lat: number;
  lon: number;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  zipCode?: string;
}

// Matching Types
export interface MatchingRequest {
  serviceRequestId: string;
  clientId: string;
  category: string;
  location: Location;
  budget: { min: number; max: number };
  preferredDates: Array<{ start: Date; end: Date }>;
  requirements: string[];
}

export interface MatchScore {
  providerId: string;
  overallScore: number;
  factors: {
    locationScore: number;
    skillScore: number;
    availabilityScore: number;
    priceScore: number;
    reputationScore: number;
    experienceScore: number;
    responseTimeScore: number;
  };
  reasoning: string;
  estimatedPrice: number;
  confidence: number;
}

// Notification Types
export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: Record<string, any>;
  channels: NotificationChannel[];
  priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  read: boolean;
  delivered: boolean;
  scheduledFor?: Date;
  expiresAt?: Date;
  createdAt: Date;
  readAt?: Date;
}

export type NotificationType =
  | 'BOOKING_CONFIRMED'
  | 'BOOKING_REMINDER'
  | 'BOOKING_CANCELLED'
  | 'MESSAGE_RECEIVED'
  | 'PAYMENT_RECEIVED'
  | 'REVIEW_RECEIVED'
  | 'SERVICE_REQUEST_BID'
  | 'TIME_CREDIT_RECEIVED'
  | 'VERIFICATION_COMPLETE'
  | 'DISPUTE_UPDATE';

export type NotificationChannel = 'PUSH' | 'EMAIL' | 'SMS' | 'IN_APP';

// Fraud Detection Types
export interface FraudAnalysis {
  id: string;
  entityType: 'TRANSACTION' | 'USER' | 'REVIEW' | 'BOOKING';
  entityId: string;
  riskScore: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  indicators: FraudIndicator[];
  recommendation: 'APPROVE' | 'REVIEW' | 'BLOCK';
  confidence: number;
  analyzedAt: Date;
}

export interface FraudIndicator {
  type: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  description: string;
  evidence: any;
}

// Escrow Types
export interface EscrowAccount {
  id: string;
  bookingId: string;
  clientId: string;
  providerId: string;
  amount: number;
  currency: string;
  status: EscrowStatus;
  smartContractAddress?: string;
  blockchainTxHash?: string;
  autoReleaseDays: number;
  requiresApproval: boolean;
  createdAt: Date;
  fundedAt?: Date;
  releasedAt?: Date;
}

export type EscrowStatus = 'CREATED' | 'FUNDED' | 'RELEASED' | 'REFUNDED' | 'DISPUTED';

export interface EscrowMilestone {
  id: string;
  escrowId: string;
  description: string;
  amount: number;
  percentage?: number;
  dueDate?: Date;
  status: MilestoneStatus;
  completedAt?: Date;
  approvedAt?: Date;
  releasedAt?: Date;
}

export type MilestoneStatus = 'PENDING' | 'COMPLETED' | 'APPROVED' | 'RELEASED';

// Dispute Types
export interface Dispute {
  id: string;
  bookingId: string;
  raisedById: string;
  againstUserId: string;
  category?: string;
  description: string;
  evidence: string[];
  desiredOutcome?: string;
  status: DisputeStatus;
  resolution?: string;
  resolvedById?: string;
  createdAt: Date;
  resolvedAt?: Date;
}

export type DisputeStatus = 'OPEN' | 'INVESTIGATING' | 'MEDIATION' | 'RESOLVED' | 'CLOSED';

// Message Types
export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  type: 'TEXT' | 'IMAGE' | 'VIDEO' | 'FILE' | 'SYSTEM';
  attachments: Attachment[];
  translatedContent?: Record<string, string>;
  readBy: string[];
  editedAt?: Date;
  deletedAt?: Date;
  createdAt: Date;
}

export interface Attachment {
  id: string;
  type: 'IMAGE' | 'VIDEO' | 'DOCUMENT' | 'AUDIO';
  url: string;
  filename: string;
  size: number;
  mimeType: string;
  thumbnail?: string;
}

// Event Types
export interface Event<T = any> {
  id: string;
  type: string;
  timestamp: Date;
  data: T;
  metadata?: Record<string, any>;
}

// Configuration Types
export interface SystemConfig {
  platformFeePercentage: number;
  minBookingAmount: number;
  maxBookingAmount: number;
  cancellationFeePercentage: number;
  timeCreditExchangeRate: number;
  featuredListingPrice: number;
  maintenanceMode: boolean;
  allowNewRegistrations: boolean;
  requireEmailVerification: boolean;
  requirePhoneVerification: boolean;
}
