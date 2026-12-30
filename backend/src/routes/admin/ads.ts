import { Router } from 'express';
import { z } from 'zod';
import { Settings } from '../../models';
import { requireAdmin } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { ok } from '../../utils/response';

const router = Router();
router.use(requireAdmin);
const empty = { enabled: false, title: '', text: '', button: '', link: '' };
const ad = z.object({
  enabled: z.boolean(),
  title: z.string().trim().max(60),
  text: z.string().trim().max(120),
  button: z.string().trim().max(18),
  link: z.string().trim().max(2048),
}).superRefine((value, ctx) => {
  if (!value.enabled) return;
  for (const field of ['title','text','button'] as const) {
    if (!value[field]) ctx.addIssue({ code: 'custom', path: [field], message: 'Required to show the ad' });
  }
  try {
    const url = new URL(value.link);
    if (!['https:', 'http:'].includes(url.protocol) || !url.hostname || url.username || url.password) throw new Error();
  } catch {
    ctx.addIssue({ code: 'custom', path: ['link'], message: 'Enter a full http or https web address' });
  }
});

router.get('/', async (_req, res, next) => {
  try {
    const settings = await Settings.findOne({ key: 'app' }).select('homeAd').lean();
    ok(res, { ...empty, ...settings?.homeAd });
  } catch (error) { next(error); }
});

router.put('/', validate(ad), async (req, res, next) => {
  try {
    const settings = await Settings.findOneAndUpdate({ key: 'app' }, { $set: { homeAd: req.body } },
      { upsert: true, new: true });
    ok(res, settings.homeAd);
  } catch (error) { next(error); }
});
export default router;
