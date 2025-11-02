export interface CreatePaymentDto {
  bookingId: string;
  amount: number;
  currency?: string;
  paymentMethod: 'stripe' | 'paypal' | 'crypto';
  paymentMethodId?: string;
  savePaymentMethod?: boolean;
}

export interface PaymentResponseDto {
  id: string;
  bookingId: string;
  amount: number;
  currency: string;
  status: string;
  paymentMethod: string;
  transactionId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface RefundDto {
  paymentId: string;
  amount?: number;
  reason: string;
}

export interface PaymentIntentDto {
  amount: number;
  currency: string;
  paymentMethod: string;
  metadata?: Record<string, any>;
}

export interface StripePaymentDto {
  paymentMethodId: string;
  amount: number;
  currency: string;
  customerId?: string;
  metadata?: Record<string, any>;
}

export interface PayPalPaymentDto {
  orderId: string;
  amount: number;
  currency: string;
}

export interface CryptoPaymentDto {
  cryptocurrency: 'BTC' | 'ETH' | 'USDT';
  amount: number;
  walletAddress: string;
}

export interface PaymentMethodDto {
  type: 'card' | 'bank_account' | 'crypto_wallet';
  details: {
    last4?: string;
    brand?: string;
    expiryMonth?: number;
    expiryYear?: number;
    bankName?: string;
    accountNumber?: string;
    walletAddress?: string;
  };
  isDefault?: boolean;
}
