import { Router } from 'express';
import { Device, Payment, Session, Subscription, User } from '../../models';
import { audit } from '../../services/auditService';
import { deleteStoredImage } from '../../services/storageService';
import { manualPremium, subscriptionForUser } from '../../services/subscriptionService';
import { ApiError } from '../../utils/errors';
import { normalizeIndianPhone } from '../../utils/phone';
import { deviceJSON, idOf, paymentJSON, subscriptionJSON, userJSON } from '../../utils/serializers';
import { requireAdmin } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { adminPremiumSchema, adminUserCreateSchema, adminUserStatusSchema, adminUserUpdateSchema } from '../../validators';
import { list, ok } from '../../utils/response';
import { Category, Greeting } from '../../models';

const router = Router();
router.use(requireAdmin);

function pageParams(query: any) {
  return { page: Math.max(1, Number(query.page) || 1), limit: Math.min(100, Math.max(1, Number(query.limit) || 20)) };
}

router.get('/', async (req, res, next) => {
  try {
    const { page, limit } = pageParams(req.query);
    const filter: any = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.search) {
      const search = new RegExp(String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: search }, { phone: search }, { email: search }];
    }
    let userIdsForPlan: any[] | null = null;
    if (req.query.plan) {
      const subs = await Subscription.find({ plan: req.query.plan }).select('user').lean();
      userIdsForPlan = subs.map((s) => s.user);
      filter._id = { $in: userIdsForPlan };
    }
    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      User.countDocuments(filter),
    ]);
    const userIds = users.map((u) => u._id);
    const subs = await Subscription.find({ user: { $in: userIds } }).sort({ createdAt: -1 }).lean();
    const subMap = new Map<string, any>();
    for (const sub of subs) {
      const key = String(sub.user);
      if (!subMap.has(key)) subMap.set(key, sub);
    }
    list(res, users.map((u) => userJSON(u, 'en', subMap.get(String(u._id)))), page, total);
  } catch (error) {
    next(error);
  }
});

router.post('/', validate(adminUserCreateSchema), async (req, res, next) => {
  try {
    const phone = normalizeIndianPhone(req.body.phone);
    const exists = await User.findOne({ phone });
    if (exists) throw new ApiError(409, 'PHONE_TAKEN', 'Phone number already registered');
    if (req.body.interests?.length) {
      const count = await Category.countDocuments({ _id: { $in: req.body.interests }, active: true });
      if (count !== req.body.interests.length) throw new ApiError(400, 'INVALID_INTERESTS', 'Invalid interests');
    }
    const user = await User.create({
      name: req.body.name,
      phone,
      language: req.body.language || 'en',
      interests: req.body.interests || [],
      whatsappOptIn: false,
      status: 'active',
    });
    let premium;
    if (req.body.premiumUntil) {
      const sub = await manualPremium(String(user._id), new Date(req.body.premiumUntil));
      premium = subscriptionJSON(sub, 'en');
    } else {
      premium = await subscriptionForUser(String(user._id), 'en');
    }
    await audit(String(req.admin._id), 'create', 'user', user._id, { phone });
    ok(res, userJSON(user, 'en', premium));
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).lean();
    if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'User not found');
    const [subscription, payments, devices] = await Promise.all([
      subscriptionForUser(String(user._id), 'en'),
      Payment.find({ user: user._id }).sort({ createdAt: -1 }).limit(50).lean(),
      Device.find({ user: user._id }).sort({ lastSeenAt: -1 }).lean(),
    ]);
    const info = userJSON(user, 'en', subscription);
    const posts = await Greeting.find({ _id: { $in: Object.keys(info.greetingPhotos) } }).select('title imageUrl').lean();
    ok(res, { user: info, posts, payments: payments.map(paymentJSON), devices: devices.map(deviceJSON) });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', validate(adminUserUpdateSchema), async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'User not found');
    if (req.body.name !== undefined) user.name = req.body.name;
    if (req.body.language !== undefined) user.language = req.body.language;
    if (req.body.interests !== undefined) user.interests = req.body.interests;
    if (req.body.photoUrl !== undefined) user.photoUrl = req.body.photoUrl;
    if (req.body.phone !== undefined) {
      const phone = normalizeIndianPhone(req.body.phone);
      const exists = await User.findOne({ phone, _id: { $ne: user._id } });
      if (exists) throw new ApiError(409, 'PHONE_TAKEN', 'Phone number already registered');
      if (user.phone !== phone) user.truecallerId = undefined;
      user.phone = phone;
    }
    await user.save();
    const premium = await subscriptionForUser(String(user._id), 'en');
    ok(res, userJSON(user, 'en', premium));
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'User not found');
    await Session.updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
    await Device.deleteMany({ user: user._id });
    await deleteStoredImage(user.photoUrl);
    await deleteStoredImage(user.greetingPhotoUrl);
    for (const url of user.greetingPhotos.values()) await deleteStoredImage(url);
    await Payment.updateMany({ user: user._id }, { $set: { anonymized: true } });
    await User.findByIdAndDelete(user._id);
    await audit(String(req.admin._id), 'delete', 'user', user._id);
    ok(res, { id: String(user._id) });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id/status', validate(adminUserStatusSchema), async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { $set: { status: req.body.status } }, { new: true });
    if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'User not found');
    if (req.body.status === 'blocked') await Session.updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
    const premium = await subscriptionForUser(String(user._id), 'en');
    ok(res, userJSON(user, 'en', premium));
  } catch (error) {
    next(error);
  }
});

router.post('/:id/premium', validate(adminPremiumSchema), async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'User not found');
    const sub = await manualPremium(String(user._id), new Date(req.body.expiresAt));
    ok(res, subscriptionJSON(sub, 'en'));
  } catch (error) {
    next(error);
  }
});

router.delete('/:id/premium', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'User not found');
    const sub = await Subscription.findOneAndUpdate({ user: user._id }, { $set: { status: 'expired', expiresAt: new Date() } }, { new: true, upsert: true });
    ok(res, subscriptionJSON(sub, 'en'));
  } catch (error) {
    next(error);
  }
});

export default router;
