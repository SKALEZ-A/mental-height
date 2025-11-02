export enum PaymentMethod {
  CREDIT_CARD = 'CREDIT_CARD',
  DEBIT_CARD = 'DEBIT_CARD',
  PAYPAL = 'PAYPAL',
  STRIPE = 'STRIPE',
  CRYPTO = 'CRYPTO',
  BANK_TRANSFER = 'BANK_TRANSFER',
  CASH = 'CASH',
  WALLET = 'WALLET',
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
  REFUNDED = 'REFUNDED',
  PARTIALLY_REFUNDED = 'PARTIALLY_REFUNDED',
  DISPUTED = 'DISPUTED',
  HELD = 'HELD',
}

export enum TransactionType {
  PAYMENT = 'PAYMENT',
  REFUND = 'REFUND',
  PAYOUT = 'PAYOUT',
  DEPOSIT = 'DEPOSIT',
  WITHDRAWAL = 'WITHDRAWAL',
  FEE = 'FEE',
  ADJUSTMENT = 'ADJUSTMENT',
}

export enum Currency {
  USD = 'USD',
  EUR = 'EUR',
  GBP = 'GBP',
  JPY = 'JPY',
  CAD = 'CAD',
  AUD = 'AUD',
  BTC = 'BTC',
  ETH = 'ETH',
}

export interface Payment {
  id: string;
  bookingId?: string;
  userId: string;
  amount: number;
  currency: Currency;
  method: PaymentMethod;
  status: PaymentStatus;
  transactionId?: string;
  gatewayResponse?: any;
  description?: string;
  metadata?: PaymentMetadata;
  failureReason?: string;
  refundedAmount?: number;
  fees?: PaymentFees;
  createdAt: Date;
  updatedAt: Date;
  processedAt?: Date;
  completedAt?: Date;
}

export interface PaymentMetadata {
  ipAddress?: string;
  userAgent?: string;
  deviceId?: string;
  location?: {
    country: string;
    city: string;
  };
  riskScore?: number;
  fraudCheck?: boolean;
}

export interface PaymentFees {
  platformFee: number;
  processingFee: number;
  totalFees: number;
  netAmount: number;
}

export interface CreatePaymentDTO {
  bookingId?: string;
  amount: number;
  currency: Currency;
  method: PaymentMethod;
  description?: string;
  metadata?: PaymentMetadata;
}

export interface ProcessPaymentDTO {
  paymentId: string;
  paymentMethodDetails: PaymentMethodDetails;
}

export interface PaymentMethodDetails {
  type: PaymentMethod;
  cardNumber?: string;
  cardholderName?: string;
  expiryMonth?: number;
  expiryYear?: number;
  cvv?: string;
  paypalEmail?: string;
  cryptoAddress?: string;
  cryptoCurrency?: string;
  bankAccount?: BankAccountDetails;
}

export interface BankAccountDetails {
  accountNumber: string;
  routingNumber: string;
  accountHolderName: string;
  bankName: string;
}

export interface PaymentIntent {
  id: string;
  amount: number;
  currency: Currency;
  clientSecret: string;
  status: string;
  metadata?: any;
}

export interface Refund {
  id: string;
  paymentId: string;
  amount: number;
  currency: Currency;
  reason: RefundReason;
  status: PaymentStatus;
  transactionId?: string;
  createdAt: Date;
  processedAt?: Date;
}

export enum RefundReason {
  REQUESTED_BY_CUSTOMER = 'REQUESTED_BY_CUSTOMER',
  DUPLICATE = 'DUPLICATE',
  FRAUDULENT = 'FRAUDULENT',
  SERVICE_NOT_PROVIDED = 'SERVICE_NOT_PROVIDED',
  CANCELLED_BOOKING = 'CANCELLED_BOOKING',
  OTHER = 'OTHER',
}

export interface CreateRefundDTO {
  paymentId: string;
  amount: number;
  reason: RefundReason;
  description?: string;
}

export interface PaymentHistory {
  payments: Payment[];
  totalAmount: number;
  totalRefunded: number;
  totalFees: number;
  netAmount: number;
}

export interface PaymentStatistics {
  totalPayments: number;
  totalAmount: number;
  totalRefunded: number;
  totalFees: number;
  netRevenue: number;
  averageTransactionValue: number;
  paymentsByMethod: Record<PaymentMethod, number>;
  paymentsByStatus: Record<PaymentStatus, number>;
  paymentsByMonth: Array<{
    month: string;
    count: number;
    amount: number;
  }>;
}

export interface Payout {
  id: string;
  userId: string;
  amount: number;
  currency: Currency;
  method: PaymentMethod;
  status: PaymentStatus;
  destination: PayoutDestination;
  transactionId?: string;
  createdAt: Date;
  processedAt?: Date;
  completedAt?: Date;
}

export interface PayoutDestination {
  type: 'bank_account' | 'paypal' | 'crypto_wallet';
  details: any;
}

export interface CreatePayoutDTO {
  amount: number;
  currency: Currency;
  method: PaymentMethod;
  destination: PayoutDestination;
}

export interface Wallet {
  id: string;
  userId: string;
  balance: number;
  currency: Currency;
  pendingBalance: number;
  availableBalance: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface WalletTransaction {
  id: string;
  walletId: string;
  type: TransactionType;
  amount: number;
  currency: Currency;
  balance: number;
  description: string;
  referenceId?: string;
  createdAt: Date;
}

export interface Escrow {
  id: string;
  bookingId: string;
  amount: number;
  currency: Currency;
  status: 'held' | 'released' | 'refunded';
  heldAt: Date;
  releasedAt?: Date;
  refundedAt?: Date;
}
