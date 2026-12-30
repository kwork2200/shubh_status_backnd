import { Router } from 'express';
import { UiString } from '../../models';
import { adminDoc, adminDocs } from '../../utils/adminSerializers';
import { ApiError } from '../../utils/errors';
import { requireAdmin } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { stringSchema } from '../../validators';
import { list, ok } from '../../utils/response';

const router = Router();
router.use(requireAdmin);

router.get('/', async (req, res, next) => {
  try {
    const filter: any = {};
    if (req.query.search) filter.key = new RegExp(String(req.query.search), 'i');
    const items = await UiString.find(filter).sort({ key: 1 }).lean();
    list(res, adminDocs(items), 1, items.length);
  } catch (error) {
    next(error);
  }
});

router.post('/', validate(stringSchema), async (req, res, next) => {
  try {
    const doc = await UiString.create(req.body);
    ok(res, adminDoc(doc.toObject()));
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', validate(stringSchema.partial()), async (req, res, next) => {
  try {
    const doc = await UiString.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    if (!doc) throw new ApiError(404, 'STRING_NOT_FOUND', 'String not found');
    ok(res, adminDoc(doc.toObject()));
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const doc = await UiString.findByIdAndDelete(req.params.id);
    if (!doc) throw new ApiError(404, 'STRING_NOT_FOUND', 'String not found');
    ok(res, { id: String(doc._id) });
  } catch (error) {
    next(error);
  }
});

export default router;
