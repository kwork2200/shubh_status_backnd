import { Router } from 'express';
import { Settings } from '../../models';
import { adminDoc } from '../../utils/adminSerializers';
import { requireAdmin, requireRole } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { settingsSchema } from '../../validators';
import { ok } from '../../utils/response';

const router = Router();
router.use(requireAdmin, requireRole('super_admin'));

const defaults = {
  key: 'app',
  profileMenu: [],
  support: [],
  policies: [],
  minAppVersion: '1.0.0',
  forceUpdate: false,
  rateAppAfterShares: 3,
  trialBanner: { en: '', hi: '' },
};

router.get('/', async (_req, res, next) => {
  try {
    const settings = await Settings.findOne({ key: 'app' }).lean();
    ok(res, adminDoc({ ...defaults, ...(settings || {}) }));
  } catch (error) {
    next(error);
  }
});

router.put('/', validate(settingsSchema), async (req, res, next) => {
  try {
    const settings = await Settings.findOneAndUpdate({ key: 'app' }, { $set: req.body }, { new: true, upsert: true });
    ok(res, adminDoc(settings.toObject()));
  } catch (error) {
    next(error);
  }
});

export default router;
