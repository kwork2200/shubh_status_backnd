import { Router } from 'express';
import { Category } from '../../models';
import { adminDoc, adminDocs } from '../../utils/adminSerializers';
import { requireAdmin } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { categorySchema, reorderSchema } from '../../validators';
import { ApiError } from '../../utils/errors';
import { list, ok } from '../../utils/response';

const router = Router();
router.use(requireAdmin);

router.get('/', async (req, res, next) => {
  try {
    const { page = 1, limit = 100, parentId } = req.query as any;
    const filter: any = {};
    if (parentId === 'root') filter.parentId = null;
    else if (parentId) filter.parentId = parentId;
    const [items, total] = await Promise.all([
      Category.find(filter).sort({ order: 1, createdAt: 1 }).skip((Number(page) - 1) * Number(limit)).limit(Number(limit)).lean(),
      Category.countDocuments(filter),
    ]);
    list(res, adminDocs(items), Number(page), total);
  } catch (error) {
    next(error);
  }
});

router.post('/', validate(categorySchema), async (req, res, next) => {
  try {
    const max = await Category.findOne({ parentId: req.body.parentId || null }).sort({ order: -1 }).lean();
    const category = await Category.create({ ...req.body, order: req.body.order ?? ((max?.order ?? -1) + 1) });
    ok(res, adminDoc(category));
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id).lean();
    if (!category) throw new ApiError(404, 'CATEGORY_NOT_FOUND', 'Category not found');
    const children = await Category.find({ parentId: category._id }).sort({ order: 1 }).lean();
    ok(res, { ...adminDoc(category), children: adminDocs(children) });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', validate(categorySchema.partial()), async (req, res, next) => {
  try {
    const category = await Category.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    if (!category) throw new ApiError(404, 'CATEGORY_NOT_FOUND', 'Category not found');
    ok(res, adminDoc(category));
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const children = await Category.countDocuments({ parentId: req.params.id });
    if (children) throw new ApiError(400, 'CATEGORY_HAS_CHILDREN', 'Delete child categories first');
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) throw new ApiError(404, 'CATEGORY_NOT_FOUND', 'Category not found');
    ok(res, { id: String(category._id) });
  } catch (error) {
    next(error);
  }
});

router.put('/reorder', validate(reorderSchema), async (req, res, next) => {
  try {
    await Promise.all(req.body.ids.map((id: string, index: number) => Category.updateOne({ _id: id }, { $set: { order: index } })));
    ok(res, { updated: true });
  } catch (error) {
    next(error);
  }
});

export default router;
