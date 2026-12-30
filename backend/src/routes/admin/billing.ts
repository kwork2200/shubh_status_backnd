import { Router } from 'express';
import { Payment, Subscription, User } from '../../models';
import { paymentAdminJSON } from '../../services/subscriptionService';
import { requireAdmin, requireRole } from '../../middleware/auth';
import { list, ok } from '../../utils/response';

const router = Router();
router.use(requireAdmin);

router.get('/subscriptions', async (req, res, next) => {
  try {
    await Subscription.updateMany(
      { status: { $in: ['trial', 'active', 'cancelled'] }, expiresAt: { $ne: null, $lte: new Date() } },
      { $set: { status: 'expired' } },
    );
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const filter: any = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.search) {
      const users = await User.find({ $or: [{ name: new RegExp(String(req.query.search), 'i') }, { phone: new RegExp(String(req.query.search), 'i') }] }).select('_id').lean();
      filter.user = { $in: users.map((u) => u._id) };
    }
    const [items, total] = await Promise.all([
      Subscription.find(filter).populate('user plan').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Subscription.countDocuments(filter),
    ]);
    list(res, items.map((sub: any) => ({
      id: String(sub._id),
      user: sub.user ? { id: String(sub.user._id || sub.user), name: sub.user.name, phone: sub.user.phone, status: sub.user.status || 'active' } : undefined,
      plan: sub.plan ? { id: String(sub.plan._id || sub.plan), name: sub.plan.name, period: sub.plan.period, price: sub.plan.price } : undefined,
      status: sub.status,
      source: sub.source,
      startedAt: sub.startedAt,
      expiresAt: sub.expiresAt,
    })), page, total);
  } catch (error) {
    next(error);
  }
});

router.get('/payments', requireRole('super_admin'), async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const filter: any = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.search) {
      const users = await User.find({ $or: [{ name: new RegExp(String(req.query.search), 'i') }, { phone: new RegExp(String(req.query.search), 'i') }] }).select('_id').lean();
      filter.user = { $in: users.map((u) => u._id) };
    }
    const [items, total] = await Promise.all([
      Payment.find(filter).populate('user').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Payment.countDocuments(filter),
    ]);
    list(res, items.map(paymentAdminJSON), page, total);
  } catch (error) {
    next(error);
  }
});

export default router;
