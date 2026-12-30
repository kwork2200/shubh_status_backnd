import { Router } from 'express';
import { Page } from '../../models';
import { adminDoc, adminDocs } from '../../utils/adminSerializers';
import { ApiError } from '../../utils/errors';
import { requireAdmin } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { pageSchema } from '../../validators';
import { list, ok } from '../../utils/response';

const router = Router();
router.use(requireAdmin);

router.get('/', async (req, res, next) => {
  try {
    const filter: any = {};
    if (req.query.slug) filter.slug = req.query.slug;
    if (req.query.language) filter.language = req.query.language;
    const items = await Page.find(filter).sort({ slug: 1, language: 1 }).lean();
    list(res, adminDocs(items), 1, items.length);
  } catch (error) {
    next(error);
  }
});

router.post('/', validate(pageSchema), async (req, res, next) => {
  try {
    const exists = await Page.findOne({ slug: req.body.slug, language: req.body.language });
    if (exists) throw new ApiError(409, 'PAGE_EXISTS', 'A page with this slug already exists');
    const page = await Page.create(req.body);
    ok(res, adminDoc(page.toObject()));
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', validate(pageSchema.partial()), async (req, res, next) => {
  try {
    const page = await Page.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    if (!page) throw new ApiError(404, 'PAGE_NOT_FOUND', 'Page not found');
    ok(res, adminDoc(page.toObject()));
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const page = await Page.findByIdAndDelete(req.params.id);
    if (!page) throw new ApiError(404, 'PAGE_NOT_FOUND', 'Page not found');
    ok(res, { id: String(page._id) });
  } catch (error) {
    next(error);
  }
});

export default router;
