import { Payment, Plan, RevenueCatWebhookEvent, Subscription, User } from '../models';
import env from '../config/env';
import { ApiError } from '../utils/errors';
import { subscriptionJSON } from '../utils/serializers';

type RevenueCatSubscriberResponse = {
  subscriber?: {
    entitlements?: Record<string, any>;
    subscriptions?: Record<string, any>;
  };
};

function dateFromMs(value: unknown): Date | null {
  const ms = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(ms) && ms > 0 ? new Date(ms) : null;
}

function configured() {
  if (!env.revenueCat.secretApiKey) {
    throw new ApiError(503, 'REVENUECAT_NOT_CONFIGURED', 'RevenueCat server API is not configured');
  }
}

export async function syncRevenueCatCustomer(userId: string) {
  configured();
  const response = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(userId)}`, {
    headers: { Authorization: `Bearer ${env.revenueCat.secretApiKey}`, Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    throw new ApiError(502, 'REVENUECAT_SYNC_FAILED', `RevenueCat subscriber lookup failed (${response.status})`);
  }
  const body = await response.json() as RevenueCatSubscriberResponse;
  const subscriber = body.subscriber;
  const entitlement = subscriber?.entitlements?.[env.revenueCat.entitlementId];
  const existing = await Subscription.findOne({ user: userId, source: 'revenuecat' });
  if (!entitlement) {
    if (existing) {
      existing.status = 'expired';
      existing.expiresAt = new Date();
      existing.willRenew = false;
      await existing.save();
      return subscriptionJSON(existing, 'en');
    }
    return subscriptionJSON(await Subscription.findOne({ user: userId }).sort({ createdAt: -1 }).populate('plan'), 'en');
  }

  const productId = String(entitlement.product_identifier || '');
  const storeSub = productId ? subscriber?.subscriptions?.[productId] : undefined;
  const expiresAt = entitlement.expires_date ? new Date(entitlement.expires_date) : null;
  const isExpired = expiresAt != null && expiresAt.getTime() <= Date.now();
  const status = isExpired ? 'expired'
    : storeSub?.period_type === 'trial' ? 'trial'
      : storeSub?.unsubscribe_detected_at ? 'cancelled' : 'active';
  const plan = productId ? await Plan.findOne({ revenueCatProductId: ['monthly', 'yearly'].includes(productId) ? { $in: [productId, 'premium:' + productId] } : productId }) : null;
  const update = {
    plan: plan?._id || null,
    status,
    source: 'revenuecat',
    revenueCatAppUserId: userId,
    revenueCatProductId: productId || null,
    revenueCatTransactionId: existing?.revenueCatTransactionId || null,
    revenueCatStore: storeSub?.store || null,
    revenueCatEntitlementId: env.revenueCat.entitlementId,
    willRenew: plan?.period === 'lifetime' ? false : status === 'active' || status === 'trial',
    startedAt: entitlement.purchase_date ? new Date(entitlement.purchase_date) : new Date(),
    expiresAt,
    cancelledAt: storeSub?.unsubscribe_detected_at ? new Date(storeSub.unsubscribe_detected_at) : null,
  };
  const subscription = await Subscription.findOneAndUpdate(
    { user: userId },
    { $set: update },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  ).populate('plan');
  return subscriptionJSON(subscription, 'en');
}

function webhookUserId(event: any): string | null {
  const id = String(event?.app_user_id || '');
  return /^[a-f\d]{24}$/i.test(id) ? id : null;
}

export async function processRevenueCatWebhook(payload: any) {
  const event = payload?.event;
  if (!event?.id || !event?.type) throw new ApiError(400, 'INVALID_REVENUECAT_EVENT', 'RevenueCat event is missing id or type');
  let record = await RevenueCatWebhookEvent.findOne({ eventId: String(event.id) });
  if (record?.processedAt) return { duplicate: true };
  if (!record) {
    try {
      record = await RevenueCatWebhookEvent.create({ eventId: String(event.id), type: String(event.type) });
    } catch (error: any) {
      if (error?.code !== 11000) throw error;
      record = await RevenueCatWebhookEvent.findOne({ eventId: String(event.id) });
      if (record?.processedAt) return { duplicate: true };
      if (!record) throw error;
    }
  }

  const userId = webhookUserId(event);
  if (!userId || !await User.exists({ _id: userId })) {
    record.processedAt = new Date();
    await record.save();
    return { ignored: true };
  }
  const type = String(event.type).toUpperCase();
  const productId = event.product_id ? String(event.product_id) : '';
  const entitlementIds = Array.isArray(event.entitlement_ids) ? event.entitlement_ids.map(String) : [];
  const plan = productId ? await Plan.findOne({ revenueCatProductId: ['monthly', 'yearly'].includes(productId) ? { $in: [productId, 'premium:' + productId] } : productId }) : null;
  const belongsToPremium = entitlementIds.includes(env.revenueCat.entitlementId) || Boolean(plan);
  if (!belongsToPremium) {
    record.processedAt = new Date();
    await record.save();
    return { ignored: true };
  }

  const expiration = dateFromMs(event.expiration_at_ms);
  const graceExpiration = dateFromMs(event.grace_period_expiration_at_ms);
  const effectiveExpiration = type === 'BILLING_ISSUE' && graceExpiration ? graceExpiration : expiration;
  const expired = ['EXPIRATION', 'REFUND'].includes(type) || (effectiveExpiration != null && effectiveExpiration.getTime() <= Date.now());
  const cancellation = type === 'CANCELLATION';
  const status = expired ? 'expired' : cancellation ? 'cancelled'
    : event.period_type === 'TRIAL' ? 'trial' : 'active';
  const update: Record<string, unknown> = {
    plan: plan?._id || null,
    status,
    source: 'revenuecat',
    revenueCatAppUserId: userId,
    revenueCatProductId: productId || null,
    revenueCatTransactionId: event.original_transaction_id || event.transaction_id || null,
    revenueCatStore: event.store || null,
    revenueCatEntitlementId: env.revenueCat.entitlementId,
    willRenew: !expired && !cancellation,
    expiresAt: effectiveExpiration,
  };
  if (event.purchased_at_ms) update.startedAt = dateFromMs(event.purchased_at_ms);
  if (cancellation) update.cancelledAt = dateFromMs(event.event_timestamp_ms) || new Date();
  if (expired) update.cancelledAt = dateFromMs(event.event_timestamp_ms) || new Date();
  await Subscription.findOneAndUpdate({ user: userId }, { $set: update }, { upsert: true, new: true, setDefaultsOnInsert: true });

  const transactionId = event.transaction_id ? String(event.transaction_id) : '';
  if (type === 'REFUND' && transactionId) {
    await Payment.updateOne(
      { revenueCatTransactionId: transactionId },
      { $set: { status: 'refunded' } },
    );
  }
  const price = typeof event.price === 'number' ? event.price : null;
  if (transactionId && price != null && price >= 0 && ['INITIAL_PURCHASE', 'RENEWAL', 'NON_RENEWING_PURCHASE', 'PRODUCT_CHANGE'].includes(type)) {
    await Payment.updateOne(
      { revenueCatTransactionId: transactionId },
      { $setOnInsert: {
        user: userId,
        amount: price,
        currency: String(event.currency || 'USD').toUpperCase(),
        status: 'paid',
        source: 'revenuecat',
        revenueCatTransactionId: transactionId,
        revenueCatProductId: productId || null,
        store: event.store || null,
      } },
      { upsert: true },
    );
  }
  record.processedAt = new Date();
  await record.save();
  return { processed: true };
}

export function verifyRevenueCatWebhookAuthorization(value: string) {
  return Boolean(env.revenueCat.webhookAuthorization) && value === env.revenueCat.webhookAuthorization;
}
