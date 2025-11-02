export interface Subscription {
  id: string;
  userId: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
  canceledAt?: Date;
  trialStart?: Date;
  trialEnd?: Date;
  paymentMethodId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export enum SubscriptionPlan {
  FREE = 'FREE',
  BASIC = 'BASIC',
  PREMIUM = 'PREMIUM',
  PROFESSIONAL = 'PROFESSIONAL',
  ENTERPRISE = 'ENTERPRISE',
}

export enum SubscriptionStatus {
  ACTIVE = 'ACTIVE',
  TRIALING = 'TRIALING',
  PAST_DUE = 'PAST_DUE',
  CANCELED = 'CANCELED',
  UNPAID = 'UNPAID',
}

export interface PlanFeatures {
  maxServices: number;
  maxBookingsPerMonth: number;
  commissionRate: number;
  prioritySupport: boolean;
  advancedAnalytics: boolean;
  customBranding: boolean;
  apiAccess: boolean;
  multipleLocations: boolean;
}

export const PLAN_FEATURES: Record<SubscriptionPlan, PlanFeatures> = {
  [SubscriptionPlan.FREE]: {
    maxServices: 3,
    maxBookingsPerMonth: 10,
    commissionRate: 0.15,
    prioritySupport: false,
    advancedAnalytics: false,
    customBranding: false,
    apiAccess: false,
    multipleLocations: false,
  },
  [SubscriptionPlan.BASIC]: {
    maxServices: 10,
    maxBookingsPerMonth: 50,
    commissionRate: 0.12,
    prioritySupport: false,
    advancedAnalytics: false,
    customBranding: false,
    apiAccess: false,
    multipleLocations: false,
  },
  [SubscriptionPlan.PREMIUM]: {
    maxServices: 50,
    maxBookingsPerMonth: 200,
    commissionRate: 0.10,
    prioritySupport: true,
    advancedAnalytics: true,
    customBranding: true,
    apiAccess: false,
    multipleLocations: true,
  },
  [SubscriptionPlan.PROFESSIONAL]: {
    maxServices: -1,
    maxBookingsPerMonth: -1,
    commissionRate: 0.08,
    prioritySupport: true,
    advancedAnalytics: true,
    customBranding: true,
    apiAccess: true,
    multipleLocations: true,
  },
  [SubscriptionPlan.ENTERPRISE]: {
    maxServices: -1,
    maxBookingsPerMonth: -1,
    commissionRate: 0.05,
    prioritySupport: true,
    advancedAnalytics: true,
    customBranding: true,
    apiAccess: true,
    multipleLocations: true,
  },
};
