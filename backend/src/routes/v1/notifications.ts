import { Router } from 'express';
import { Device, Notification, NotificationTopic } from '../../models';
import { deviceJSON, notificationJSON, topicJSON } from '../../utils/serializers';
import { requireUser } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { deviceSchema, notificationSettingsSchema, notificationsReadSchema } from '../../validators';
import { list, ok } from '../../utils/response';

const router = Router();

router.post('/devices', requireUser, validate(deviceSchema), async (req, res, next) => {
  try {
    const device = await Device.findOneAndUpdate(
      { user: req.user._id, token: req.body.token },
      { $set: { platform: req.body.platform, notificationCard: req.body.platform === 'android' && req.body.notificationCard === true, appVersion: req.body.appVersion || null, lastSeenAt: new Date() } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    // A phone switching accounts must not receive the previous user's topics.
    await Device.deleteMany({ token: req.body.token, user: { $ne: req.user._id } });
    ok(res, { registered: true, device: deviceJSON(device) });
  } catch (error) {
    next(error);
  }
});

router.get('/me/notification-settings', requireUser, async (req, res, next) => {
  try {
    const topics = await NotificationTopic.find({ active: true }).sort({ order: 1 }).lean();
    const settings = (req.user.notificationSettings || {}) as any;
    const topicMap = settings.topics instanceof Map ? Object.fromEntries(settings.topics) : settings.topics || {};
    ok(res, {
      preferredTime: settings.preferredTime || '07:00',
      topics: topics.map((topic) => ({ key: topic.key, name: topicJSON(topic, req.lang || 'en').name, enabled: topicMap[topic.key] !== false })),
    });
  } catch (error) {
    next(error);
  }
});

router.put('/me/notification-settings', requireUser, validate(notificationSettingsSchema), async (req, res, next) => {
  try {
    const map: Record<string, boolean> = {};
    for (const item of req.body.topics) map[item.key] = item.enabled;
    req.user.set('notificationSettings', { preferredTime: req.body.preferredTime, topics: map });
    await req.user.save();
    const topics = await NotificationTopic.find({ active: true }).sort({ order: 1 }).lean();
    ok(res, {
      preferredTime: req.body.preferredTime,
      topics: topics.map((topic) => ({ key: topic.key, name: topicJSON(topic, req.lang || 'en').name, enabled: map[topic.key] !== false })),
    });
  } catch (error) {
    next(error);
  }
});

router.get('/notifications', requireUser, async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const filter = { user: req.user._id };
    const [items, total] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Notification.countDocuments(filter),
    ]);
    list(res, items.map((n) => notificationJSON(n, req.lang || 'en')), page, total);
  } catch (error) {
    next(error);
  }
});

router.post('/notifications/read', requireUser, validate(notificationsReadSchema), async (req, res, next) => {
  try {
    const filter: any = { user: req.user._id, read: false };
    if (req.body.all) {
      // no extra filter
    } else if (req.body.ids?.length) {
      filter._id = { $in: req.body.ids };
    } else {
      ok(res, { unreadCount: await Notification.countDocuments({ user: req.user._id, read: false }) });
      return;
    }
    await Notification.updateMany(filter, { $set: { read: true } });
    const unreadCount = await Notification.countDocuments({ user: req.user._id, read: false });
    ok(res, { unreadCount });
  } catch (error) {
    next(error);
  }
});

export default router;
