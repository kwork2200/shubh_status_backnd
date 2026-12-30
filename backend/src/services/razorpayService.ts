import crypto from 'crypto';
import Razorpay from 'razorpay';
import env from '../config/env';
import { Plan } from '../models';
import { ApiError } from '../utils/errors';
import { logger } from '../config/logger';

let client: Razorpay | null = null;

function razorpayClient(): Razorpay {
  if (!env.razorpay.keyId || !env.razorpay.keySecret) {
    throw new ApiError(503, 'RAZORPAY_NOT_CONFIGURED', 'Razorpay is not configured');
  }
  if (!client) client = new Razorpay({ key_id: env.razorpay.keyId, key_secret: env.razorpay.keySecret });
  return client;
}

export async function createSubscriptionForPlan(planId: string, userId: string) {
  const plan = await Plan.findById(planId);
  if (!plan || !plan.active) throw new ApiError(404, 'PLAN_NOT_FOUND', 'Plan not found');
  if (env.razorpay.keyId && env.razorpay.keySecret && plan.razorpayPlanId) {
    const subscription = await razorpayClient().subscriptions.create({
      plan_id: plan.razorpayPlanId,
      total_count: plan.period === 'yearly' ? 1 : 12,
      quantity: 1,
      customer_notify: 1,
      notes: { userId: String(userId), planId: String(plan._id) },
    });
    return {
      razorpaySubscriptionId: subscription.id,
      razorpayKeyId: env.razorpay.keyId,
      amount: plan.price * 100,
      currency: plan.currency,
    };
  }
  if (env.nodeEnv === 'production') throw new ApiError(503, 'RAZORPAY_NOT_CONFIGURED', 'Razorpay plan is not configured');
  return {
    razorpaySubscriptionId: `sub_dev_${Date.now()}`,
    razorpayKeyId: env.razorpay.keyId || 'rzp_test_dev',
    amount: plan.price * 100,
    currency: plan.currency,
  };
}

export function verifyPaymentSignature(paymentId: string, subscriptionId: string, signature: string): boolean {
  const secret = env.razorpay.keySecret;
  if (!secret) {
    if (env.nodeEnv !== 'production') {
      logger.warn('Razorpay secret missing; signature verification skipped in development');
      return true;
    }
    return false;
  }
  const expected = crypto.createHmac('sha256', secret).update(`${paymentId}|${subscriptionId}`).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}

export function verifyWebhookSignature(rawBody: Buffer, signature: string): boolean {
  const secret = env.razorpay.webhookSecret || env.razorpay.keySecret;
  if (!secret) {
    if (env.nodeEnv !== 'production') {
      logger.warn('Razorpay webhook secret missing; verification skipped in development');
      return true;
    }
    return false;
  }
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}
