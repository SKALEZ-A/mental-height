export interface CreateServiceDto {
  title: string;
  description: string;
  category: string;
  subcategory?: string;
  price: number;
  priceType: 'fixed' | 'hourly' | 'daily';
  duration?: number;
  location?: {
    address?: string;
    city?: string;
    state?: string;
    country?: string;
    zipCode?: string;
    latitude?: number;
    longitude?: number;
  };
  images?: string[];
  tags?: string[];
  availability?: {
    monday?: { start: string; end: string }[];
    tuesday?: { start: string; end: string }[];
    wednesday?: { start: string; end: string }[];
    thursday?: { start: string; end: string }[];
    friday?: { start: string; end: string }[];
    saturday?: { start: string; end: string }[];
    sunday?: { start: string; end: string }[];
  };
}

export interface UpdateServiceDto {
  title?: string;
  description?: string;
  category?: string;
  subcategory?: string;
  price?: number;
  priceType?: 'fixed' | 'hourly' | 'daily';
  duration?: number;
  location?: {
    address?: string;
    city?: string;
    state?: string;
    country?: string;
    zipCode?: string;
    latitude?: number;
    longitude?: number;
  };
  images?: string[];
  tags?: string[];
  isActive?: boolean;
  availability?: {
    monday?: { start: string; end: string }[];
    tuesday?: { start: string; end: string }[];
    wednesday?: { start: string; end: string }[];
    thursday?: { start: string; end: string }[];
    friday?: { start: string; end: string }[];
    saturday?: { start: string; end: string }[];
    sunday?: { start: string; end: string }[];
  };
}

export interface ServiceResponseDto {
  id: string;
  title: string;
  description: string;
  category: string;
  subcategory?: string;
  price: number;
  priceType: string;
  duration?: number;
  providerId: string;
  provider?: {
    id: string;
    username: string;
    firstName?: string;
    lastName?: string;
    avatar?: string;
    averageRating?: number;
  };
  location?: {
    address?: string;
    city?: string;
    state?: string;
    country?: string;
    zipCode?: string;
  };
  images?: string[];
  tags?: string[];
  averageRating?: number;
  totalReviews?: number;
  totalBookings?: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ServiceSearchDto {
  query?: string;
  category?: string;
  subcategory?: string;
  minPrice?: number;
  maxPrice?: number;
  priceType?: string;
  location?: {
    latitude?: number;
    longitude?: number;
    radius?: number;
  };
  tags?: string[];
  minRating?: number;
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}
