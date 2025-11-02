export interface CreateReviewDto {
  bookingId: string;
  serviceId: string;
  providerId: string;
  rating: number;
  comment: string;
  images?: string[];
  categories?: {
    communication?: number;
    quality?: number;
    value?: number;
    professionalism?: number;
  };
}

export interface UpdateReviewDto {
  rating?: number;
  comment?: string;
  images?: string[];
  categories?: {
    communication?: number;
    quality?: number;
    value?: number;
    professionalism?: number;
  };
}

export interface ReviewResponseDto {
  id: string;
  bookingId: string;
  serviceId: string;
  customerId: string;
  providerId: string;
  rating: number;
  comment: string;
  images?: string[];
  categories?: {
    communication?: number;
    quality?: number;
    value?: number;
    professionalism?: number;
  };
  customer?: {
    id: string;
    username: string;
    firstName?: string;
    lastName?: string;
    avatar?: string;
  };
  service?: {
    id: string;
    title: string;
  };
  helpfulCount?: number;
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ReviewSearchDto {
  serviceId?: string;
  providerId?: string;
  customerId?: string;
  minRating?: number;
  maxRating?: number;
  isVerified?: boolean;
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface MarkReviewHelpfulDto {
  reviewId: string;
  helpful: boolean;
}

export interface ReportReviewDto {
  reviewId: string;
  reason: string;
  details?: string;
}
