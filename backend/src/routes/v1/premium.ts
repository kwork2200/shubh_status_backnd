import { Router } from 'express';
import { Plan, Subscription } from '../../models';
import { activateSubscription, cancelSubscription, subscriptionForUser } from '../../services/subscriptionService';
import { createSubscriptionForPlan, verifyPaymentSignature } from '../../services/razorpayService';
import { ApiError } from '../../utils/errors';
import { requireUser } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { createSubscriptionSchema, verifySubscriptionSchema } from '../../validators';
import { ok } from '../../utils/response';
import { planJSON, subscriptionJSON } from '../../utils/serializers';
import { syncRevenueCatCustomer } from '../../services/revenueCatService';

const router = Router();

router.get('/plans', async (req, res, next) => {
  try {
    const plans = await Plan.find({ active: true }).sort({ period: 1, price: 1 }).lean();
    ok(res, plans.map((p) => planJSON(p, req.lang || 'en')));
  } catch (error) {
    next(error);
  }
});

router.post('/subscriptions', requireUser, validate(createSubscriptionSchema), async (req, res, next) => {
  try {
    const result = await createSubscriptionForPlan(req.body.planId, String(req.user._id));
    await Subscription.findOneAndUpdate(
      { user: req.user._id, razorpaySubscriptionId: result.razorpaySubscriptionId },
      { $set: { plan: req.body.planId, status: 'none', source: 'razorpay', startedAt: null, expiresAt: null } },
      { upsert: true, setDefaultsOnInsert: true }
    );
    ok(res, result);
  } catch (error) {
    next(error);
  }
});

router.post('/subscriptions/verify', requireUser, validate(verifySubscriptionSchema), async (req, res, next) => {
  try {
    const valid = verifyPaymentSignature(req.body.razorpayPaymentId, req.body.razorpaySubscriptionId, req.body.razorpaySignature);
    if (!valid) throw new ApiError(400, 'INVALID_SIGNATURE', 'Invalid Razorpay signature');
    let subscription = await Subscription.findOne({ razorpaySubscriptionId: req.body.razorpaySubscriptionId, user: req.user._id }).populate('plan');
    const planId = subscription?.plan ? String(subscription.plan._id || subscription.plan) : req.body.planId;
    const plan = planId ? await Plan.findById(planId) : null;
    if (!plan) throw new ApiError(404, 'PLAN_NOT_FOUND', 'Plan not found');
    const activated = await activateSubscription({
      userId: String(req.user._id),
      planId: String(plan._id),
      status: 'active',
      source: 'razorpay',
      razorpaySubscriptionId: req.body.razorpaySubscriptionId,
      razorpayPaymentId: req.body.razorpayPaymentId,
      amount: plan.price,
      currency: plan.currency,
    });
    ok(res, subscriptionJSON(activated, req.lang || 'en'));
  } catch (error) {
    next(error);
  }
});

router.get('/subscriptions/me', requireUser, async (req, res, next) => {
  try {
    ok(res, await subscriptionForUser(String(req.user._id), req.lang || 'en'));
  } catch (error) {
    next(error);
  }
});

router.post('/subscriptions/revenuecat/sync', requireUser, async (req, res, next) => {
  try {
    // The App User ID comes only from the verified Shubh Status session, never the request body.
    ok(res, await syncRevenueCatCustomer(String(req.user._id)));
  } catch (error) {
    next(error);
  }
});

router.post('/subscriptions/cancel', requireUser, async (req, res, next) => {
  try {
    ok(res, await cancelSubscription(String(req.user._id)));
  } catch (error) {
    next(error);
  }
});

export default router;
