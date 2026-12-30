import { publishedGreetings } from '../../services/publication';
import env from '../../config/env';
import { Router } from 'express';
import { Greeting, ShareEvent } from '../../models';
import { hasPremium } from '../../services/subscriptionService';
import { ApiError } from '../../utils/errors';
import { greetingJSON } from '../../utils/serializers';
import { requireUser } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { shareSchema } from '../../validators';
import { ok } from '../../utils/response';

const router = Router();
router.post('/greetings/:id/share', requireUser, validate(shareSchema), async (req, res, next) => {
  try {
    const greeting = await Greeting.findOne({ _id: req.params.id, ...publishedGreetings() }).populate('category').lean();
    if (!greeting) throw new ApiError(404, 'GREETING_NOT_FOUND', 'Greeting not found');
    const premium = await hasPremium(String(req.user._id));
    if ((greeting.isPremium || req.body.withPhoto) && !premium) {
      throw new ApiError(402, 'PREMIUM_REQUIRED', 'Premium subscription required');
    }
    await ShareEvent.create({
      user: req.user._id,
      greeting: greeting._id,
      action: req.body.action,
      withPhoto: Boolean(req.body.withPhoto && premium),
    });
    if (req.body.action === 'share') await Greeting.updateOne({ _id: greeting._id }, { $inc: { shareCount: 1 } });
    if (req.body.action === 'download') await Greeting.updateOne({ _id: greeting._id }, { $inc: { downloadCount: 1 } });
    const json = greetingJSON(greeting, req.lang || 'en');
    ok(res, {
      shareUrl: (env.publicBaseUrl || req.protocol + '://' + req.get('host')).replace(/\/$/, '') + '/g/' + greeting._id,
      imageUrl: json.imageUrl,
      photoUrl: premium ? req.user.photoUrl || undefined : undefined,
      name: premium ? req.user.name : undefined,
      photoPosition: json.photoPosition,
      namePosition: json.namePosition,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
