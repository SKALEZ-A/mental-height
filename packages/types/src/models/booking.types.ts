export enum BookingStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  REJECTED = 'REJECTED',
  NO_SHOW = 'NO_SHOW',
}

export enum BookingPaymentStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
  PARTIALLY_PAID = 'PARTIALLY_PAID',
  REFUNDED = 'REFUNDED',
  FAILED = 'FAILED',
}

export enum CancellationReason {
  USER_REQUEST = 'USER_REQUEST',
  PROVIDER_UNAVAILABLE = 'PROVIDER_UNAVAILABLE',
  WEATHER = 'WEATHER',
  EMERGENCY = 'EMERGENCY',
  DUPLICATE = 'DUPLICATE',
  OTHER = 'OTHER',
}

export interface Booking {
  id: string;
  serviceId: string;
  providerId: string;
  customerId: string;
  status: BookingStatus;
  paymentStatus: BookingPaymentStatus;
  scheduledDate: Date;
  scheduledTime: string;
  duration: number;
  location?: BookingLocation;
  price: number;
  currency: string;
  deposit?: number;
  notes?: string;
  customerNotes?: string;
  providerNotes?: string;
  cancellationReason?: CancellationReason;
  cancellationDetails?: string;
  cancelledBy?: string;
  cancelledAt?: Date;
  confirmedAt?: Date;
  startedAt?: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface BookingLocation {
  type: 'provider' | 'customer' | 'custom';
  address: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  coordinates?: {
    latitude: number;
    longitude: number;
  };
  instructions?: string;
}

export interface CreateBookingDTO {
  serviceId: string;
  providerId: string;
  scheduledDate: Date;
  scheduledTime: string;
  duration: number;
  location?: BookingLocation;
  notes?: string;
  customerNotes?: string;
}

export interface UpdateBookingDTO {
  scheduledDate?: Date;
  scheduledTime?: string;
  duration?: number;
  location?: BookingLocation;
  notes?: string;
  customerNotes?: string;
  providerNotes?: string;
}

export interface BookingFilter {
  serviceId?: string;
  providerId?: string;
  customerId?: string;
  status?: BookingStatus | BookingStatus[];
  paymentStatus?: BookingPaymentStatus;
  startDate?: Date;
  endDate?: Date;
  minPrice?: number;
  maxPrice?: number;
}

export interface BookingAvailability {
  date: Date;
  slots: TimeSlot[];
}

export interface TimeSlot {
  startTime: string;
  endTime: string;
  available: boolean;
  price?: number;
}

export interface BookingConfirmation {
  bookingId: string;
  confirmationCode: string;
  service: {
    id: string;
    name: string;
    description: string;
  };
  provider: {
    id: string;
    name: string;
    email: string;
    phone: string;
  };
  customer: {
    id: string;
    name: string;
    email: string;
    phone: string;
  };
  scheduledDate: Date;
  scheduledTime: string;
  duration: number;
  location: BookingLocation;
  price: number;
  currency: string;
}

export interface BookingReminder {
  bookingId: string;
  type: 'email' | 'sms' | 'push';
  scheduledFor: Date;
  sent: boolean;
  sentAt?: Date;
}

export interface BookingStatistics {
  totalBookings: number;
  pendingBookings: number;
  confirmedBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  totalRevenue: number;
  averageBookingValue: number;
  bookingsByStatus: Record<BookingStatus, number>;
  bookingsByMonth: Array<{
    month: string;
    count: number;
    revenue: number;
  }>;
}

export interface RescheduleBookingDTO {
  bookingId: string;
  newDate: Date;
  newTime: string;
  reason?: string;
}

export interface CancelBookingDTO {
  bookingId: string;
  reason: CancellationReason;
  details?: string;
}
