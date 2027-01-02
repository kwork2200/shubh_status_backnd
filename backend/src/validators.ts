import { z } from 'zod';

const localized = z.union([z.string(), z.record(z.string())]);
const localizedArray = z.union([z.array(z.string()), z.record(z.array(z.string()))]);
const objectId = z.string().regex(/^[a-fA-F0-9]{24}$/);

export const sendOtpSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  phone: z.string().min(10).max(15),
  whatsappOptIn: z.boolean().optional(),
});

export const verifyOtpSchema = z.object({
  phone: z.string().min(10).max(15),
  otp: z.string().regex(/^\d{6}$/),
});

export const refreshSchema = z.object({ refreshToken: z.string().min(20) });
export const logoutSchema = z.object({ refreshToken: z.string().min(20), deviceToken: z.string().optional() });
export const patchMeSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  language: z.string().min(2).max(10).optional(),
  interests: z.array(objectId).max(100).optional(),
  whatsappOptIn: z.boolean().optional(),
});
export const shareSchema = z.object({ action: z.enum(['share', 'download']), withPhoto: z.boolean().default(false) });
export const createSubscriptionSchema = z.object({ planId: objectId });
export const verifySubscriptionSchema = z.object({
  razorpayPaymentId: z.string().min(3),
  razorpaySubscriptionId: z.string().min(3),
  razorpaySignature: z.string().min(10),
});
export const deviceSchema = z.object({
  token: z.string().min(10),
  platform: z.enum(['android', 'ios', 'web']),
  notificationCard: z.boolean().optional(),
  appVersion: z.string().max(30).optional(),
});
export const notificationSettingsSchema = z.object({
  preferredTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  topics: z.array(z.object({ key: z.string().min(1), enabled: z.boolean() })),
});
export const notificationsReadSchema = z.object({
  ids: z.array(objectId).optional(),
  all: z.boolean().optional(),
});
export const phoneSendSchema = z.object({ phone: z.string().min(10).max(15) });
export const phoneVerifySchema = z.object({ phone: z.string().min(10).max(15), otp: z.string().regex(/^\d{6}$/) });

export const adminLoginSchema = z.object({ email: z.string().email(), password: z.string().min(6) });
export const adminCreateSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().email(),
  password: z.string().min(8).max(100),
  role: z.enum(['super_admin', 'editor']).default('editor'),
  active: z.boolean().default(true),
});
export const adminUpdateSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  email: z.string().email().optional(),
  password: z.string().min(8).max(100).optional(),
  role: z.enum(['super_admin', 'editor']).optional(),
  active: z.boolean().optional(),
});

export const categorySchema = z.object({
  name: localized,
  parentId: objectId.nullable().optional(),
  imageUrl: z.string().nullable().optional(),
  showInInterests: z.boolean().optional(),
  order: z.number().int().min(0).optional(),
  active: z.boolean().optional(),
});
export const reorderSchema = z.object({ ids: z.array(objectId).min(1) });

export const greetingSchema = z.object({
  title: localized,
  category: objectId,
  language: z.string().min(2).max(10),
  imageUrl: z.string().min(1).optional(),
  thumbUrl: z.string().nullable().optional(),
  isPremium: z.boolean().optional(),
  photoPosition: z.object({ x: z.number(), y: z.number(), size: z.number().optional() }).partial().optional(),
  namePosition: z.object({ x: z.number(), y: z.number() }).partial().optional(),
  publishAt: z.string().datetime().nullable().optional(),
  active: z.boolean().optional(),
});

export const planSchema = z.object({
  name: localized,
  period: z.enum(['monthly', 'yearly', 'lifetime']),
  price: z.number().min(0),
  currency: z.string().length(3).default('INR'),
  trialDays: z.number().int().min(0).default(0),
  benefits: localizedArray,
  razorpayPlanId: z.string().nullable().optional(),
  revenueCatProductId: z.string().trim().max(200).nullable().optional(),
  active: z.boolean().optional(),
});

export const campaignSchema = z.object({
  topicKey: z.string().regex(/^[a-z0-9_-]+$/),
  title: localized,
  body: localized,
  imageUrl: z.string().trim().max(2048).refine(value => {
    if (/^\/uploads\/[a-zA-Z0-9_/-]+\.[a-zA-Z0-9]+$/.test(value)) return true;
    try {
      const url = new URL(value);
      return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password;
    } catch { return false; }
  }, 'Use a direct image URL').nullable().optional(),
  greetingId: objectId.nullable().optional(),
  audience: z.object({ type: z.enum(['all', 'free', 'premium', 'language', 'interest']), value: z.any().optional() }).optional(),
  scheduleAt: z.string().datetime().nullable().optional(),
  status: z.enum(['draft', 'scheduled']).optional(),
  sendNow: z.boolean().optional(),
});

export const pageSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  language: z.string().min(2).max(10).default('en'),
  title: z.string().min(1),
  body: z.string().default(''),
});
export const languageSchema = z.object({ code: z.string().regex(/^[a-z]{2}(-[A-Z]{2})?$/), nativeName: z.string().min(1), active: z.boolean().optional(), order: z.number().int().optional() });
export const settingsSchema = z.object({
  profileMenu: z.array(z.any()).optional(),
  support: z.array(z.any()).optional(),
  policies: z.array(z.any()).optional(),
  minAppVersion: z.string().optional(),
  forceUpdate: z.boolean().optional(),
  rateAppAfterShares: z.number().int().min(0).optional(),
  trialBanner: localized.optional(),
});
export const topicSchema = z.object({ key: z.string().regex(/^[a-z0-9_-]+$/), name: localized, order: z.number().int().optional(), active: z.boolean().optional() });
export const stringSchema = z.object({ key: z.string().regex(/^[a-z0-9_.:-]+$/), values: z.record(z.string()), active: z.boolean().optional() });
export const adminUserCreateSchema = z.object({
  name: z.string().trim().min(1).max(80),
  phone: z.string().min(10).max(15),
  language: z.string().default('en'),
  interests: z.array(objectId).default([]),
  premiumUntil: z.string().datetime().nullable().optional(),
});
export const adminUserUpdateSchema = adminUserCreateSchema.partial().extend({ photoUrl: z.string().nullable().optional() });
export const adminUserStatusSchema = z.object({ status: z.enum(['active', 'blocked']) });
export const adminPremiumSchema = z.object({ expiresAt: z.string().datetime() });

export type SendOtpInput = z.infer<typeof sendOtpSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
