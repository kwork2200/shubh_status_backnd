import { Payment, Plan, Subscription } from '../models';
import { idOf, subscriptionJSON } from '../utils/serializers';
import { ApiError } from '../utils/errors';

function periodMs(period: string) {
  return period === 'yearly' ? 365 * 24 * 60 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000;
}

export async function getLatestSubscription(userId: string) {
  let subscription = await Subscription.findOne({ user: userId }).sort({ createdAt: -1 }).populate('plan');
  if (!subscription) {
    subscription = await Subscription.create({ user: userId, status: 'none' });
  }
  const expiresAt = subscription.expiresAt ? new Date(subscription.expiresAt) : null;
  if (expiresAt && expiresAt.getTime() < Date.now() && ['trial', 'active', 'cancelled'].includes(subscription.status)) {
    subscription.status = 'expired';
    await subscription.save();
  }
  return subscription;
}

export async function subscriptionForUser(userId: string, lang = 'en') {
  const subscription = await getLatestSubscription(userId);
  return subscriptionJSON(subscription, lang);
}

export async function hasPremium(userId: string): Promise<boolean> {
  const subscription = await getLatestSubscription(userId);
  const json = subscriptionJSON(subscription);
  return Boolean(json.isPremium);
}

export async function activateSubscription(input: {
  userId: string;
  planId?: string;
  status?: 'trial' | 'active';
  source?: 'razorpay' | 'revenuecat' | 'manual' | 'trial';
  razorpaySubscriptionId?: string;
  razorpayPaymentId?: string;
  expiresAt?: Date;
  amount?: number;
  currency?: string;
}) {
  const plan = input.planId ? await Plan.findById(input.planId) : null;
  const now = new Date();
  let expiresAt = input.expiresAt || null;
  let status = input.status || 'active';
  if (!expiresAt && plan) {
    const duration = periodMs(plan.period);
    const trialDays = plan.trialDays || 0;
    const previousPaid = await Payment.exists({ user: input.userId, status: 'paid' });
    if (trialDays > 0 && !previousPaid && status !== 'active') {
      status = 'trial';
      expiresAt = new Date(now.getTime() + trialDays * 24 * 60 * 60 * 1000);
    } else {
      expiresAt = new Date(now.getTime() + duration);
    }
  }
  if (!expiresAt) expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const subscription = await Subscription.findOneAndUpdate(
    { user: input.userId },
    {
      $set: {
        plan: plan?._id || null,
        status,
        source: input.source || 'razorpay',
        razorpaySubscriptionId: input.razorpaySubscriptionId || null,
        razorpayPaymentId: input.razorpayPaymentId || null,
        startedAt: now,
        expiresAt,
        cancelledAt: null,
      },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  ).populate('plan');
  if (input.amount != null) {
    await Payment.create({
      user: input.userId,
      subscription: subscription._id,
      amount: input.amount,
      currency: input.currency || 'INR',
      status: 'paid',
      razorpayPaymentId: input.razorpayPaymentId || null,
      razorpaySubscriptionId: input.razorpaySubscriptionId || null,
    });
  }
  return subscription;
}

export async function manualPremium(userId: string, expiresAt: Date) {
  if (!Number.isFinite(expiresAt.getTime()) || expiresAt.getTime() <= Date.now()) {
    throw new ApiError(400, 'INVALID_EXPIRY', 'Premium expiry must be in the future');
  }
  return activateSubscription({ userId, status: 'active', source: 'manual', expiresAt });
}

export async function cancelSubscription(userId: string) {
  const subscription = await getLatestSubscription(userId);
  subscription.status = 'cancelled';
  subscription.cancelledAt = new Date();
  await subscription.save();
  return subscriptionJSON(subscription);
}

export function paymentAdminJSON(payment: any) {
  return {
    id: idOf(payment?._id || payment?.id),
    user: payment?.user ? { id: idOf(payment.user._id || payment.user.id), name: payment.user.name, phone: payment.user.phone } : undefined,
    amount: payment?.amount,
    currency: payment?.currency || 'INR',
    status: payment?.status,
    source: payment?.source || 'razorpay',
    razorpayPaymentId: payment?.razorpayPaymentId || undefined,
    revenueCatTransactionId: payment?.revenueCatTransactionId || undefined,
    productId: payment?.revenueCatProductId || undefined,
    store: payment?.store || undefined,
    createdAt: payment?.createdAt,
  };
}
