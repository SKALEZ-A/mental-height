export enum ReviewStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  FLAGGED = 'FLAGGED',
}

export interface Review {
  id: string;
  bookingId: string;
  serviceId: string;
  providerId: string;
  customerId: string;
  rating: number;
  title?: string;
  comment: string;
  status: ReviewStatus;
  helpful: number;
  notHelpful: number;
  response?: ReviewResponse;
  images?: string[];
  verified: boolean;
  flagged: boolean;
  flagReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ReviewResponse {
  comment: string;
  createdAt: Date;
  updatedAt?: Date;
}

export interface CreateReviewDTO {
  bookingId: string;
  serviceId: string;
  providerId: string;
  rating: number;
  title?: string;
  comment: string;
  images?: string[];
}

export interface UpdateReviewDTO {
  rating?: number;
  title?: string;
  comment?: string;
  images?: string[];
}

export interface ReviewFilter {
  serviceId?: string;
  providerId?: string;
  customerId?: string;
  rating?: number;
  status?: ReviewStatus;
  verified?: boolean;
  flagged?: boolean;
  startDate?: Date;
  endDate?: Date;
}

export interface ReviewStatistics {
  totalReviews: number;
  averageRating: number;
  ratingDistribution: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };
  verifiedReviews: number;
  reviewsWithResponse: number;
}
