import { Router } from 'express';
import { uploadSingle } from '../../middleware/upload';
import { saveImage } from '../../services/storageService';
import { Campaign } from '../../models';
import { sendCampaign, requireTopic } from '../../services/campaignService';
import { adminDoc, adminDocs } from '../../utils/adminSerializers';
import { ApiError } from '../../utils/errors';
import { requireAdmin } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { campaignSchema } from '../../validators';
import { list, ok } from '../../utils/response';

const router = Router();
router.use(requireAdmin);

function campaignData(body: any) {
  const data: Record<string, any> = {};
  if (body.topicKey !== undefined) data.topicKey = body.topicKey;
  if (body.title !== undefined) data.title = body.title;
  if (body.body !== undefined) data.body = body.body;
  if (body.imageUrl !== undefined) data.imageUrl = body.imageUrl;
  if (body.greetingId !== undefined) data.greeting = body.greetingId;
  if (body.audience !== undefined) data.audience = body.audience;
  if (body.scheduleAt !== undefined) data.scheduleAt = body.scheduleAt ? new Date(body.scheduleAt) : null;
  if (body.status !== undefined) data.status = body.status;
  if (body.sendNow) {
    data.status = 'draft';
    data.scheduleAt = null;
  } else if (data.scheduleAt && data.scheduleAt.getTime() <= Date.now()) {
    throw new ApiError(400, 'PAST_SCHEDULE', 'Choose a future time or select Send now');
  }
  return data;
}

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const filter: any = {};
    if (req.query.status) filter.status = req.query.status;
    const [items, total] = await Promise.all([
      Campaign.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Campaign.countDocuments(filter),
    ]);
    list(res, adminDocs(items), page, total);
  } catch (error) {
    next(error);
  }
});

router.post('/image', uploadSingle('image'), async (req, res, next) => {
  try {
    ok(res, { imageUrl: await saveImage(req.file, 'campaign') });
  } catch (error) {
    next(error);
  }
});

router.post('/', validate(campaignSchema), async (req, res, next) => {
  try {
    const data = campaignData(req.body);
    await requireTopic(data.topicKey);
    data.createdBy = req.admin._id;
    if (!data.status) data.status = data.scheduleAt && new Date(data.scheduleAt).getTime() > Date.now() ? 'scheduled' : 'draft';
    const campaign = await Campaign.create(data);
    if (req.body.sendNow) await sendCampaign(campaign);
    ok(res, adminDoc(campaign.toObject()));
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', validate(campaignSchema.partial()), async (req, res, next) => {
  try {
    const campaign = await Campaign.findById(req.params.id);
    if (!campaign) throw new ApiError(404, 'CAMPAIGN_NOT_FOUND', 'Campaign not found');
    if (campaign.automatic || campaign.status === 'sent' || campaign.status === 'sending') throw new ApiError(400, 'CAMPAIGN_SENT', 'Sent campaigns cannot be edited');
    const data = campaignData(req.body);
    await requireTopic(data.topicKey ?? campaign.topicKey);
    if (!data.status && data.scheduleAt !== undefined) data.status = data.scheduleAt ? 'scheduled' : 'draft';
    const updated = await Campaign.findOneAndUpdate(
      { _id: campaign._id, status: campaign.status }, { $set: data }, { new: true }
    );
    if (!updated) throw new ApiError(409, 'CAMPAIGN_CHANGED', 'Campaign changed. Please refresh.');
    if (req.body.sendNow) await sendCampaign(updated);
    ok(res, adminDoc(updated.toObject()));
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const campaign = await Campaign.findByIdAndDelete(req.params.id);
    if (!campaign) throw new ApiError(404, 'CAMPAIGN_NOT_FOUND', 'Campaign not found');
    ok(res, { id: String(campaign._id) });
  } catch (error) {
    next(error);
  }
});

export default router;
