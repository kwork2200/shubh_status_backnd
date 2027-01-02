import { Types } from 'mongoose';
import { localize, localizeArray } from './localize';

export function idOf(value: unknown): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (value instanceof Types.ObjectId) return value.toString();
  if (typeof value === 'object' && value !== null && '_id' in value) return String((value as { _id: unknown })._id);
  return String(value);
}

export function userJSON(user: any, lang = 'en', subscription?: any) {
  return {
    id: idOf(user?._id || user?.id),
    name: user?.name,
    phone: user?.phone,
    linkedLogins: {
      truecaller: user?.truecallerId ? user.phone : undefined,
      google: user?.googleId ? user.googleEmail || user.email || 'Google' : undefined,
      facebook: user?.facebookId ? user.facebookEmail || 'Facebook' : undefined,
    },
    email: user?.email || undefined,
    greetingPhotoUrl: user?.greetingPhotoUrl || null,
    photoUrl: user?.photoUrl || undefined,
    greetingPhotos: user?.greetingPhotos instanceof Map ? Object.fromEntries(user.greetingPhotos) : user?.greetingPhotos || {},
    language: user?.language || 'en',
    interests: (user?.interests || []).map(idOf),
    whatsappOptIn: Boolean(user?.whatsappOptIn),
    status: user?.status || 'active',
    premium: subscription && typeof subscription === 'object' && 'isPremium' in subscription ? subscription : subscriptionJSON(subscription, lang),
    createdAt: user?.createdAt,
  };
}

export function subscriptionJSON(subscription: any, _lang = 'en') {
  if (!subscription) {
    return { isPremium: false, status: 'none' };
  }
  const now = Date.now();
  const expiresAt = subscription.expiresAt ? new Date(subscription.expiresAt) : null;
  const active = ['trial', 'active', 'cancelled'].includes(subscription.status) && (!expiresAt || expiresAt.getTime() > now);
  return {
    isPremium: active,
    status: subscription.status || 'none',
    planId: subscription.plan ? idOf(subscription.plan) : undefined,
    trialEndsAt: subscription.status === 'trial' ? subscription.expiresAt : undefined,
    expiresAt: subscription.expiresAt || undefined,
    source: subscription.source || undefined,
    productId: subscription.revenueCatProductId || undefined,
    store: subscription.revenueCatStore || undefined,
    willRenew: subscription.willRenew ?? undefined,
    entitlementId: subscription.revenueCatEntitlementId || undefined,
  };
}

export function categoryJSON(category: any, lang = 'en', children: any[] = []): any {
  return {
    id: idOf(category?._id || category?.id),
    name: localize(category?.name, lang),
    parentId: category?.parentId ? idOf(category.parentId) : undefined,
    imageUrl: category?.imageUrl || undefined,
    showInInterests: Boolean(category?.showInInterests),
    order: category?.order ?? 0,
    active: Boolean(category?.active),
    children: children.map((child) => categoryJSON(child, lang)),
  };
}

export function greetingJSON(greeting: any, lang = 'en'): any {
  const category = greeting?.category;
  return {
    id: idOf(greeting?._id || greeting?.id),
    title: localize(greeting?.title, lang),
    category: category ? { id: idOf(category._id || category.id || category), name: localize(category.name, lang) } : undefined,
    language: greeting?.language,
    mediaType: greeting?.mediaType || 'image',
    videoUrl: greeting?.videoUrl || undefined,
    imageUrl: greeting?.imageUrl,
    thumbUrl: greeting?.thumbUrl || undefined,
    isPremium: Boolean(greeting?.isPremium),
    photoPosition: greeting?.photoPosition || { x: 50, y: 50, size: 28 },
    namePosition: greeting?.namePosition || { x: 50, y: 78 },
    publishAt: greeting?.publishAt || undefined,
    active: Boolean(greeting?.active),
  };
}

export function planJSON(plan: any, lang = 'en') {
  return {
    id: idOf(plan?._id || plan?.id),
    name: localize(plan?.name, lang),
    period: plan?.period,
    price: plan?.price,
    currency: plan?.currency || 'INR',
    trialDays: plan?.trialDays ?? 0,
    benefits: localizeArray(plan?.benefits, lang),
    razorpayPlanId: plan?.razorpayPlanId || undefined,
    revenueCatProductId: plan?.revenueCatProductId || undefined,
    active: Boolean(plan?.active),
  };
}

export function paymentJSON(payment: any) {
  const user = payment?.user;
  return {
    id: idOf(payment?._id || payment?.id),
    user: user ? { id: idOf(user._id || user.id), name: user.name, phone: user.phone } : undefined,
    amount: payment?.amount,
    currency: payment?.currency || 'INR',
    status: payment?.status,
    razorpayPaymentId: payment?.razorpayPaymentId || undefined,
    source: payment?.source || 'razorpay',
    revenueCatTransactionId: payment?.revenueCatTransactionId || undefined,
    productId: payment?.revenueCatProductId || undefined,
    store: payment?.store || undefined,
    createdAt: payment?.createdAt,
  };
}

export function deviceJSON(device: any) {
  return {
    id: idOf(device?._id || device?.id),
    platform: device?.platform,
    appVersion: device?.appVersion || undefined,
    lastSeenAt: device?.lastSeenAt,
  };
}

export function notificationJSON(notification: any, lang = 'en') {
  return {
    id: idOf(notification?._id || notification?.id),
    title: localize(notification?.title, lang),
    body: localize(notification?.body, lang),
    imageUrl: notification?.imageUrl || undefined,
    greetingId: notification?.greeting ? idOf(notification.greeting) : undefined,
    read: Boolean(notification?.read),
    createdAt: notification?.createdAt,
  };
}

export function pageJSON(page: any) {
  return {
    id: idOf(page?._id || page?.id),
    slug: page?.slug,
    language: page?.language,
    title: page?.title,
    body: page?.body,
    updatedAt: page?.updatedAt,
  };
}

export function topicJSON(topic: any, lang = 'en') {
  return {
    id: idOf(topic?._id || topic?.id),
    key: topic?.key,
    name: localize(topic?.name, lang),
    order: topic?.order ?? 0,
    active: Boolean(topic?.active),
  };
}

export function campaignJSON(campaign: any, lang = 'en') {
  return {
    id: idOf(campaign?._id || campaign?.id),
    title: localize(campaign?.title, lang),
    body: localize(campaign?.body, lang),
    imageUrl: campaign?.imageUrl || undefined,
    greetingId: campaign?.greeting ? idOf(campaign.greeting) : undefined,
    audience: campaign?.audience || { type: 'all' },
    scheduleAt: campaign?.scheduleAt || undefined,
    status: campaign?.status,
    sentCount: campaign?.sentCount || 0,
  };
}
