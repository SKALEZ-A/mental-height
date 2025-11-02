import prisma from '../config/database';
import Stripe from 'stripe';
import { CreateSubscriptionInput, UpdateSubscriptionInput } from '@local-service-exchange/shared/validators/subscriptionValidator';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2023-10-16'
});

export class SubscriptionService {
  async createSubscription(userId: string, data: CreateSubscriptionInput) {
    const plan = await prisma.subscriptionPlan.findUnique({
      where: { id: data.planId }
    });

    if (!plan) {
      throw new Error('Subscription plan not found');
    }

    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      throw new Error('User not found');
    }

    let stripeCustomerId = user.stripeCustomerId;

    if (!stripeCustomerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: { userId }
      });
      stripeCustomerId = customer.id;

      await prisma.user.update({
        where: { id: userId },
        data: { stripeCustomerId }
      });
    }

    const stripeSubscription = await stripe.subscriptions.create({
      customer: stripeCustomerId,
      items: [{ price: plan.stripePriceId }],
      payment_behavior: 'default_incomplete',
      payment_settings: { save_default_payment_method: 'on_subscription' },
      expand: ['latest_invoice.payment_intent']
    });

    const subscription = await prisma.subscription.create({
      data: {
        userId,
        planId: data.planId,
        stripeSubscriptionId: stripeSubscription.id,
        status: 'active',
        billingCycle: data.billingCycle,
        autoRenew: data.autoRenew,
        currentPeriodStart: new Date(stripeSubscription.current_period_start * 1000),
        currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000)
      },
      include: { plan: true }
    });

    return subscription;
  }

  async getSubscriptionById(subscriptionId: string, userId: string) {
    const subscription = await prisma.subscription.findUnique({
      where: { id: subscriptionId },
      include: { plan: true, user: true }
    });

    if (!subscription) {
      throw new Error('Subscription not found');
    }

    if (subscription.userId !== userId) {
      throw new Error('Unauthorized to view this subscription');
    }

    return subscription;
  }

  async getUserSubscriptions(userId: string) {
    const subscriptions = await prisma.subscription.findMany({
      where: { userId },
      include: { plan: true },
      orderBy: { createdAt: 'desc' }
    });

    return subscriptions;
  }

  async updateSubscription(subscriptionId: string, userId: string, data: UpdateSubscriptionInput) {
    const subscription = await this.getSubscriptionById(subscriptionId, userId);

    const updateData: any = {};

    if (data.planId) {
      const newPlan = await prisma.subscriptionPlan.findUnique({
        where: { id: data.planId }
      });

      if (!newPlan) {
        throw new Error('New subscription plan not found');
      }

      const stripeSubscription = await stripe.subscriptions.retrieve(subscription.stripeSubscriptionId);
      
      await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
        items: [{
          id: stripeSubscription.items.data[0].id,
          price: newPlan.stripePriceId
        }]
      });

      updateData.planId = data.planId;
    }

    if (data.autoRenew !== undefined) {
      updateData.autoRenew = data.autoRenew;
      
      await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
        cancel_at_period_end: !data.autoRenew
      });
    }

    const updated = await prisma.subscription.update({
      where: { id: subscriptionId },
      data: updateData,
      include: { plan: true }
    });

    return updated;
  }

  async cancelSubscription(subscriptionId: string, userId: string, reason: string, cancelImmediately: boolean = false) {
    const subscription = await this.getSubscriptionById(subscriptionId, userId);

    if (cancelImmediately) {
      await stripe.subscriptions.cancel(subscription.stripeSubscriptionId);
    } else {
      await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
        cancel_at_period_end: true
      });
    }

    const updated = await prisma.subscription.update({
      where: { id: subscriptionId },
      data: {
        status: cancelImmediately ? 'cancelled' : 'cancelling',
        cancellationReason: reason,
        cancelledAt: cancelImmediately ? new Date() : null
      },
      include: { plan: true }
    });

    return updated;
  }

  async pauseSubscription(subscriptionId: string, userId: string, pauseUntil: Date) {
    const subscription = await this.getSubscriptionById(subscriptionId, userId);

    await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
      pause_collection: {
        behavior: 'void',
        resumes_at: Math.floor(pauseUntil.getTime() / 1000)
      }
    });

    const updated = await prisma.subscription.update({
      where: { id: subscriptionId },
      data: {
        status: 'paused',
        pausedUntil: pauseUntil
      },
      include: { plan: true }
    });

    return updated;
  }

  async resumeSubscription(subscriptionId: string, userId: string) {
    const subscription = await this.getSubscriptionById(subscriptionId, userId);

    await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
      pause_collection: null
    });

    const updated = await prisma.subscription.update({
      where: { id: subscriptionId },
      data: {
        status: 'active',
        pausedUntil: null
      },
      include: { plan: true }
    });

    return updated;
  }

  async getAvailablePlans() {
    const plans = await prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      orderBy: { price: 'asc' }
    });

    return plans;
  }
}
