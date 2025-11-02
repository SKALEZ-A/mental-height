export interface CreateBookingDto {
  serviceId: string;
  startDate: string;
  endDate: string;
  notes?: string;
  guestCount?: number;
  specialRequests?: string;
}

export interface UpdateBookingDto {
  startDate?: string;
  endDate?: string;
  notes?: string;
  status?: 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  cancellationReason?: string;
}

export interface BookingResponseDto {
  id: string;
  serviceId: string;
  customerId: string;
  providerId: string;
  status: string;
  startDate: Date;
  endDate: Date;
  totalAmount: number;
  notes?: string;
  service?: {
    id: string;
    title: string;
    price: number;
    images?: string[];
  };
  customer?: {
    id: string;
    username: string;
    firstName?: string;
    lastName?: string;
    avatar?: string;
  };
  provider?: {
    id: string;
    username: string;
    firstName?: string;
    lastName?: string;
    avatar?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface BookingSearchDto {
  status?: string;
  startDate?: string;
  endDate?: string;
  serviceId?: string;
  customerId?: string;
  providerId?: string;
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface CancelBookingDto {
  reason: string;
  refundRequested?: boolean;
}

export interface RescheduleBookingDto {
  newStartDate: string;
  newEndDate: string;
  reason?: string;
}
