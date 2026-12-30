import { Router } from 'express';
import { Greeting, Payment, ShareEvent, Subscription, User } from '../../models';
import { requireAdmin } from '../../middleware/auth';
import { ok } from '../../utils/response';

const router = Router();
router.use(requireAdmin);

router.get(['/', '/stats'], async (_req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const [totalUsers, newToday, activePremium, trials, revenueAgg, shares, downloads, signupsAgg, topGreetings] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ createdAt: { $gte: today } }),
      Subscription.countDocuments({ status: { $in: ['trial', 'active'] }, expiresAt: { $gt: new Date() } }),
      Subscription.countDocuments({ status: 'trial', expiresAt: { $gt: new Date() } }),
      Payment.aggregate([{ $match: { status: 'paid', createdAt: { $gte: monthStart } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      ShareEvent.countDocuments({ action: 'share' }),
      ShareEvent.countDocuments({ action: 'download' }),
      User.aggregate([{ $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }, { $limit: 30 }]),
      Greeting.aggregate([{ $project: { id: '$_id', title: '$title', shares: { $ifNull: ['$shareCount', 0] } } }, { $sort: { shares: -1 } }, { $limit: 5 }]),
    ]);
    ok(res, {
      totalUsers,
      newToday,
      activePremium,
      trials,
      revenueMonth: revenueAgg[0]?.total || 0,
      shares,
      downloads,
      signups: signupsAgg.map((s: any) => ({ date: s._id, count: s.count })),
      topGreetings: topGreetings.map((g: any) => ({ id: String(g.id), title: g.title, shares: g.shares })),
    });
  } catch (error) {
    next(error);
  }
});

export default router;
