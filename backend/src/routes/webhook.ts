import { Router } from 'express';
import { Payment, Plan, Subscription } from '../models';
import { activateSubscription } from '../services/subscriptionService';
import { verifyWebhookSignature } from '../services/razorpayService';
import { ok } from '../utils/response';
import { ApiError } from '../utils/errors';
import { logger } from '../config/logger';
import { processRevenueCatWebhook, verifyRevenueCatWebhookAuthorization } from '../services/revenueCatService';

const router = Router();

router.post('/revenuecat', async (req, res, next) => {
  try {
    const authorization = String(req.headers.authorization || '');
    if (!verifyRevenueCatWebhookAuthorization(authorization)) {
      throw new ApiError(401, 'INVALID_REVENUECAT_WEBHOOK', 'Invalid RevenueCat webhook authorization');
    }
    const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body || {}));
    const payload = JSON.parse(raw.toString('utf8'));
    const result = await processRevenueCatWebhook(payload);
    logger.info({ event: payload?.event?.type, eventId: payload?.event?.id, ...result }, 'RevenueCat webhook processed');
    ok(res, { received: true, ...result });
  } catch (error) {
    next(error);
  }
});

router.post('/razorpay', async (req, res, next) => {
  try {
    const signature = String(req.headers['x-razorpay-signature'] || '');
    const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body || {}));
    if (!verifyWebhookSignature(raw, signature)) throw new ApiError(400, 'INVALID_SIGNATURE', 'Invalid webhook signature');
    const event = JSON.parse(raw.toString('utf8')) as any;
    const eventId = String(req.headers['x-razorpay-event-id'] || event.id || `${event.event}:${event.payload?.payment?.entity?.id || Date.now()}`);
    const paymentEntity = event.payload?.payment?.entity || {};
    const subscriptionEntity = event.payload?.subscription?.entity || {};
    const razorpayPaymentId = paymentEntity.id || subscriptionEntity.id || null;
    const razorpaySubscriptionId = paymentEntity.subscription_id || subscriptionEntity.id || null;

    if (['subscription.charged', 'subscription.activated', 'payment.captured'].includes(event.event) && razorpaySubscriptionId) {
      const subscription = await Subscription.findOne({ razorpaySubscriptionId }).populate('plan');
      if (subscription && subscription.status !== 'active') {
        const plan = subscription.plan as any;
        await activateSubscription({
          userId: String(subscription.user),
          planId: plan?._id ? String(plan._id) : undefined,
          status: 'active',
          source: 'razorpay',
          razorpaySubscriptionId,
          razorpayPaymentId: razorpayPaymentId || undefined,
          amount: paymentEntity.amount ? paymentEntity.amount / 100 : plan?.price,
          currency: paymentEntity.currency || plan?.currency || 'INR',
        });
      }
      if (razorpayPaymentId) {
        await Payment.updateOne(
          { razorpayPaymentId },
          { $set: { status: 'paid', razorpaySubscriptionId, method: paymentEntity.method || null } }
        );
      }
    }
    logger.info({ event: event.event, eventId }, 'Razorpay webhook processed');
    ok(res, { received: true });
  } catch (error) {
    next(error);
  }
});

export default router;
