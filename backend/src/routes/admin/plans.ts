import { Router } from 'express';
import { Plan } from '../../models';
import { adminDoc, adminDocs } from '../../utils/adminSerializers';
import { ApiError } from '../../utils/errors';
import { requireAdmin } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { planSchema } from '../../validators';
import { list, ok } from '../../utils/response';

const router = Router();
router.use(requireAdmin);

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const [items, total] = await Promise.all([
      Plan.find().sort({ period: 1, price: 1 }).skip((page - 1) * limit).limit(limit).lean(),
      Plan.countDocuments(),
    ]);
    list(res, adminDocs(items), page, total);
  } catch (error) {
    next(error);
  }
});

router.post('/', validate(planSchema), async (req, res, next) => {
  try {
    const plan = await Plan.create(req.body);
    ok(res, adminDoc(plan.toObject()));
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', validate(planSchema.partial()), async (req, res, next) => {
  try {
    const plan = await Plan.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    if (!plan) throw new ApiError(404, 'PLAN_NOT_FOUND', 'Plan not found');
    ok(res, adminDoc(plan.toObject()));
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const plan = await Plan.findByIdAndDelete(req.params.id);
    if (!plan) throw new ApiError(404, 'PLAN_NOT_FOUND', 'Plan not found');
    ok(res, { id: String(plan._id) });
  } catch (error) {
    next(error);
  }
});

export default router;
