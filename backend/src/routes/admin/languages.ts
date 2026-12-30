import { Router } from 'express';
import { Language } from '../../models';
import { adminDoc, adminDocs } from '../../utils/adminSerializers';
import { ApiError } from '../../utils/errors';
import { requireAdmin } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { languageSchema } from '../../validators';
import { list, ok } from '../../utils/response';

const router = Router();
router.use(requireAdmin);

router.get('/', async (req, res, next) => {
  try {
    const items = await Language.find().sort({ order: 1, code: 1 }).lean();
    list(res, adminDocs(items), 1, items.length);
  } catch (error) {
    next(error);
  }
});

router.post('/', validate(languageSchema), async (req, res, next) => {
  try {
    const language = await Language.create(req.body);
    ok(res, adminDoc(language.toObject()));
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', validate(languageSchema.partial()), async (req, res, next) => {
  try {
    const language = await Language.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    if (!language) throw new ApiError(404, 'LANGUAGE_NOT_FOUND', 'Language not found');
    ok(res, adminDoc(language.toObject()));
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const language = await Language.findByIdAndDelete(req.params.id);
    if (!language) throw new ApiError(404, 'LANGUAGE_NOT_FOUND', 'Language not found');
    ok(res, { id: String(language._id) });
  } catch (error) {
    next(error);
  }
});

export default router;
