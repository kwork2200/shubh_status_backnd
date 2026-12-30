import { Router } from 'express';
import { Greeting } from '../../models';
import { requireTopic } from '../../services/campaignService';
import { saveImage, saveGreeting } from '../../services/storageService';
import { ApiError } from '../../utils/errors';
import { adminDoc, adminDocs } from '../../utils/adminSerializers';
import { requireAdmin } from '../../middleware/auth';
import { uploadMany, uploadGreeting } from '../../middleware/upload';
import { list, ok } from '../../utils/response';

const router = Router();
router.use(requireAdmin);

function parseLocalized(value: any, fallback = '') {
  if (value == null) return { en: fallback, hi: fallback };
  if (typeof value === 'object') return { en: value.en || fallback, hi: value.hi || value.en || fallback };
  try {
    const parsed = JSON.parse(value);
    if (parsed && typeof parsed === 'object') return { en: parsed.en || fallback, hi: parsed.hi || parsed.en || fallback };
  } catch {}
  return { en: String(value), hi: String(value) };
}

function parsePosition(value: any, fallback: any) {
  if (!value) return fallback;
  try {
    const parsed = typeof value === 'string' ? JSON.parse(value) : value;
    return { ...fallback, ...(parsed || {}) };
  } catch {
    return fallback;
  }
}

async function greetingBody(body: any, file?: Express.Multer.File) {
  const data: Record<string, any> = {};
  if (body.topicKey !== undefined) {
    data.topicKey = body.topicKey || null;
    if (data.topicKey) await requireTopic(data.topicKey);
  }
  if (body.title !== undefined) data.title = parseLocalized(body.title);
  if (body.category !== undefined || body.categoryId !== undefined) data.category = body.category || body.categoryId;
  if (body.language !== undefined) data.language = body.language || 'en';
  if (body.isPremium !== undefined) data.isPremium = body.isPremium === true || body.isPremium === 'true';
  if (body.photoPosition !== undefined) data.photoPosition = parsePosition(body.photoPosition, { x: 50, y: 50, size: 28 });
  if (body.namePosition !== undefined) data.namePosition = parsePosition(body.namePosition, { x: 50, y: 78 });
  if (body.publishAt !== undefined) {
    const date = body.publishAt ? new Date(body.publishAt) : null;
    if (date && !Number.isFinite(date.getTime())) throw new ApiError(400, 'INVALID_PUBLISH_AT', 'Invalid publication date');
    data.publishAt = date;
  }
  if (body.active !== undefined) data.active = body.active === true || body.active === 'true';
  if (!file && body.imageUrl !== undefined) data.imageUrl = body.imageUrl;
  return data;
}

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const filter: any = {};
    if (req.query.category) filter.category = req.query.category;
    if (req.query.language) filter.language = req.query.language;
    if (req.query.active !== undefined) filter.active = req.query.active === 'true';
    if (req.query.search) {
      const search = new RegExp(String(req.query.search), 'i');
      filter.$or = [{ 'title.en': search }, { 'title.hi': search }];
    }
    const [items, total] = await Promise.all([
      Greeting.find(filter).populate('category').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Greeting.countDocuments(filter),
    ]);
    list(res, adminDocs(items), page, total);
  } catch (error) {
    next(error);
  }
});

router.post('/', uploadGreeting, async (req, res, next) => {
  try {
    if (!req.file && !req.body.imageUrl) throw new ApiError(400, 'IMAGE_REQUIRED', 'Image is required');
    const data = await greetingBody(req.body, req.file);
    data.language ??= 'en';
    if (!data.title || !data.category) throw new ApiError(400, 'VALIDATION_ERROR', 'Title and category are required');
    if (req.file) {
      Object.assign(data, await saveGreeting(req.file));
    }
    const greeting = await Greeting.create(data);
    const populated = await Greeting.findById(greeting._id).populate('category').lean();
    ok(res, adminDoc(populated));
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const greeting = await Greeting.findById(req.params.id).populate('category').lean();
    if (!greeting) throw new ApiError(404, 'GREETING_NOT_FOUND', 'Greeting not found');
    ok(res, adminDoc(greeting));
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', uploadGreeting, async (req, res, next) => {
  try {
    const greeting = await Greeting.findById(req.params.id);
    if (!greeting) throw new ApiError(404, 'GREETING_NOT_FOUND', 'Greeting not found');
    const data = await greetingBody(req.body, req.file);
    if (greeting.notificationCampaign && data.topicKey !== undefined && data.topicKey !== greeting.topicKey) {
      throw new ApiError(409, 'EVENT_SENT', 'This greeting already triggered a notification');
    }
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) (greeting as any)[key] = value;
    }
    if (req.file) {
      greeting.set(await saveGreeting(req.file));
    }
    await greeting.save();
    const populated = await Greeting.findById(greeting._id).populate('category').lean();
    ok(res, adminDoc(populated));
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const greeting = await Greeting.findByIdAndDelete(req.params.id);
    if (!greeting) throw new ApiError(404, 'GREETING_NOT_FOUND', 'Greeting not found');
    ok(res, { id: String(greeting._id) });
  } catch (error) {
    next(error);
  }
});

router.post('/bulk', uploadMany('images', 20), async (req, res, next) => {
  try {
    const files = (req.files as Express.Multer.File[]) || [];
    if (!files.length) throw new ApiError(400, 'IMAGES_REQUIRED', 'At least one image is required');
    if (req.body.topicKey) await requireTopic(req.body.topicKey);
    const created: string[] = [];
    const failed: { file: string; reason: string }[] = [];
    for (const file of files) {
      try {
        const imageUrl = await saveImage(file, 'greeting');
        const greeting = await Greeting.create({
          title: parseLocalized(req.body.title, file.originalname.replace(/\.[^.]+$/, '')),
          topicKey: req.body.topicKey || null,
          category: req.body.categoryId,
          language: req.body.language || 'en',
          imageUrl,
          thumbUrl: imageUrl,
          isPremium: req.body.isPremium === true || req.body.isPremium === 'true',
          active: true,
        });
        created.push(String(greeting._id));
      } catch (error) {
        failed.push({ file: file.originalname, reason: error instanceof Error ? error.message : 'Upload failed' });
      }
    }
    ok(res, { created: created.length, failed });
  } catch (error) {
    next(error);
  }
});

export default router;
