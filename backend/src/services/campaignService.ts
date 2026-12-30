import { publishedGreetings, refreshPublishedGreetings } from './publication';
import cron from 'node-cron';
import { Types } from 'mongoose';
import { Campaign, Device, Greeting, Notification, NotificationTopic, User } from '../models';
import { logger } from '../config/logger';
import { ApiError } from '../utils/errors';
import { localize } from '../utils/localize';
import { sendPushToTokens } from './fcmService';
import { notifyChanges } from './liveUpdates';
import { hasPremium } from './subscriptionService';

export async function requireTopic(key: unknown) {
  if (typeof key !== 'string' || !/^[a-z0-9_-]+$/.test(key) ||
      !await NotificationTopic.exists({ key, active: true })) {
    throw new ApiError(400, 'INVALID_TOPIC', 'Select an active notification topic');
  }
  return key;
}

async function deliver(campaign: InstanceType<typeof Campaign>) {
  const key = await requireTopic(campaign.topicKey);
  // The settings API displays a missing preference as ON. Only this topic counts.
  const audience = campaign.audience;
  const filter: Record<string, unknown> = { status: 'active', [`notificationSettings.topics.${key}`]: { $ne: false } };
  if (audience?.type === 'language') filter.language = audience.value;
  if (audience?.type === 'interest') {
    if (!Types.ObjectId.isValid(String(audience.value))) throw new ApiError(400, 'INVALID_INTEREST', 'Select a valid interest');
    filter.interests = String(audience.value);
  }
  campaign.sentCount = 0;
  campaign.pushAccepted = 0;
  campaign.pushTargets = 0;
  for await (const user of User.find(filter).select('_id language').lean().cursor()) {
    if (audience?.type === 'premium' || audience?.type === 'free') {
      if ((await hasPremium(String(user._id))) !== (audience.type === 'premium')) continue;
    }
    const lang = user.language || 'en';
    // Existing inbox entries without a pending marker predate checkpoints.
    // Do not re-send them: Firebase may already have accepted their push.
    const existing = await Notification.findOne({ campaign: campaign._id, user: user._id });
    campaign.sentCount++;
    if (existing && !existing.pushPending) {
      campaign.pushTargets += existing.pushTargets ?? 0;
      campaign.pushAccepted += existing.pushAccepted ?? 0;
      continue;
    }
    const entry = existing ?? await Notification.create({
      pushPending: true,
      user: user._id, campaign: campaign._id, title: campaign.title, body: campaign.body,
      imageUrl: campaign.imageUrl, greeting: campaign.greeting,
    });
    const devices = await Device.find({ user: user._id }).lean();
    campaign.pushTargets += devices.length;
    let accepted = 0;
    const metadata = {
      ...(campaign.imageUrl ? { imageUrl: campaign.imageUrl } : {}),
      topicKey: key, campaignId: String(campaign._id), greetingId: campaign.greeting ? String(campaign.greeting) : '',
    };
    for (const card of [false, true]) {
      const tokens = devices.filter(d => Boolean(d.notificationCard) === card).map(d => d.token);
      if (!tokens.length) continue;
      const push = await sendPushToTokens(tokens, localize(campaign.title, lang), localize(campaign.body, lang), metadata, card);
      accepted += push.sent;
    }
    campaign.pushAccepted += accepted;
    await Notification.updateOne({ _id: entry._id }, { $set: {
      pushPending: false, pushTargets: devices.length, pushAccepted: accepted,
    } });
  }
  campaign.status = 'sent';
  await campaign.save();
}

// Use wall time for worker liveness, not the scheduled publication timestamp.
function readyForDelivery(now: Date) {
  return { $or: [
    { status: 'scheduled', scheduleAt: { $lte: now } },
    { status: 'sending', updatedAt: { $lt: new Date(Date.now() - 120_000) } },
  ] };
}

export async function sendCampaign(campaign: InstanceType<typeof Campaign>, due?: Date) {
  // Claim once even if a scheduler tick overlaps another worker or Send now.
  const claimed = await Campaign.findOneAndUpdate({
    _id: campaign._id,
    ...(due ? readyForDelivery(due) : { status: { $in: ['draft', 'scheduled'] } }),
  }, { $set: { status: 'sending' } }, { new: true });
  if (!claimed) return;
  const heartbeat = setInterval(() => {
    Campaign.updateOne({ _id: claimed._id, status: 'sending' }, { $currentDate: { updatedAt: true } }, { timestamps: false })
      .catch(error => logger.error({ error, campaignId: claimed.id }, 'Campaign heartbeat failed'));
  }, 30000);
  try {
    await deliver(claimed);
    campaign.set(claimed.toObject());
  } catch (error) {
    await Campaign.updateOne({ _id: claimed._id }, { $set: { status: 'failed' } });
    throw error;
  } finally {
    clearInterval(heartbeat);
  }
}

export async function processDueNotifications(now = new Date()) {
  // Only explicitly tagged greetings create events. Edits and reactivation never resend.
  for (let i = 0; i < 50; i++) {
    const id = new Types.ObjectId();
    const greeting = await Greeting.findOneAndUpdate({
      ...publishedGreetings(now), topicKey: { $type: 'string' }, notificationCampaign: null,
    }, { $set: { notificationCampaign: id } }, { new: true, sort: { publishAt: 1 } });
    if (!greeting) break;
    try {
      await Campaign.create({
        _id: id, automatic: true, topicKey: greeting.topicKey, greeting: greeting._id,
        imageUrl: greeting.thumbUrl || greeting.imageUrl, scheduleAt: now, status: 'scheduled',
        title: { en: 'New greeting', hi: 'नई शुभकामना' },
        body: localize(greeting.title) ? greeting.title : { en: 'Open Shubh Status to view it.', hi: 'देखने के लिए शुभ स्टेटस खोलें।' },
      });
    } catch (error) {
      if (!await Campaign.exists({ _id: id })) {
        await Greeting.updateOne({ _id: greeting._id, notificationCampaign: id }, { $unset: { notificationCampaign: 1 } });
      }
      throw error;
    }
  }
  const due = await Campaign.find(readyForDelivery(now)).sort({ scheduleAt: 1 }).limit(50);
  for (const campaign of due) {
    try {
      await sendCampaign(campaign, now);
      notifyChanges();
    } catch (error) {
      logger.error({ error, campaignId: campaign.id }, 'Campaign delivery failed');
    }
  }
}

export function startCampaignScheduler() {
  let lastCheck = new Date();
  cron.schedule('* * * * *', () => {
    const now = new Date();
    refreshPublishedGreetings(lastCheck, now)
      .then(() => { if (now > lastCheck) lastCheck = now; })
      .catch(error => logger.error({ error }, 'Publication refresh failed'));
    processDueNotifications().catch(error => logger.error({ error }, 'Notification scheduler failed'));
  });
}
