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
    const search = String(req.query.search || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = search ? { $or: ['name', 'phone', 'email'].map(field => ({ [field]: new RegExp(search, 'i') })) } : {};
    const filters: Record<string, unknown> = {};
    if (req.query.status) filters.status = req.query.status;
    if (req.query.source) filters.source = req.query.source;
    const [result] = await User.aggregate([
      { $match: match },
      { $sort: { createdAt: -1, _id: -1 } },
      { $lookup: { from: Subscription.collection.name, localField: '_id', foreignField: 'user',
        pipeline: [{ $sort: { createdAt: -1, _id: -1 } }, { $limit: 1 }], as: 'subscriptions' } },
      { $set: { sub: { $first: '$subscriptions' } } },
      { $project: { user: { id: '$_id', name: '$name', phone: '$phone', status: '$status' },
        status: { $ifNull: ['$sub.status', 'none'] }, source: '$sub.source', planId: '$sub.plan',
        productId: '$sub.revenueCatProductId', store: '$sub.revenueCatStore',
        willRenew: { $cond: [{ $eq: ['$sub.status', 'expired'] }, false, '$sub.willRenew'] },
        startedAt: '$sub.startedAt', expiresAt: '$sub.expiresAt' } },
      { $match: filters },
      { $facet: { count: [{ $count: 'total' }], items: [{ $skip: (page - 1) * limit }, { $limit: limit },
        { $lookup: { from: 'plans', localField: 'planId', foreignField: '_id', as: 'plans' } },
        { $set: { plan: { $first: '$plans' }, id: '$_id' } }, { $unset: ['plans', 'planId'] }] } },
    ]);
    list(res, result.items, page, result.count[0]?.total || 0);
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
    if (req.query.source) filter.source = req.query.source;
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
