import { Router } from 'express';
import { NotificationTopic } from '../../models';
import { adminDoc, adminDocs } from '../../utils/adminSerializers';
import { ApiError } from '../../utils/errors';
import { requireAdmin } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { topicSchema } from '../../validators';
import { list, ok } from '../../utils/response';

const router = Router();
router.use(requireAdmin);

router.get('/', async (_req, res, next) => {
  try {
    const topics = await NotificationTopic.find().sort({ order: 1 }).lean();
    list(res, adminDocs(topics), 1, topics.length);
  } catch (error) {
    next(error);
  }
});

router.post('/', validate(topicSchema), async (req, res, next) => {
  try {
    const topic = await NotificationTopic.create(req.body);
    ok(res, adminDoc(topic.toObject()));
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', validate(topicSchema.partial()), async (req, res, next) => {
  try {
    const current = await NotificationTopic.findById(req.params.id);
    if (!current) throw new ApiError(404, 'TOPIC_NOT_FOUND', 'Topic not found');
    if (req.body.key !== undefined && req.body.key !== current.key) {
      throw new ApiError(409, 'TOPIC_KEY_FIXED', 'Topic key is permanent; edit its name instead');
    }
    delete req.body.key;
    const topic = await NotificationTopic.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    if (!topic) throw new ApiError(404, 'TOPIC_NOT_FOUND', 'Topic not found');
    ok(res, adminDoc(topic.toObject()));
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const topic = await NotificationTopic.findByIdAndDelete(req.params.id);
    if (!topic) throw new ApiError(404, 'TOPIC_NOT_FOUND', 'Topic not found');
    ok(res, { id: String(topic._id) });
  } catch (error) {
    next(error);
  }
});

export default router;
