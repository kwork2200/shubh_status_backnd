import { Router } from 'express';
import bcrypt from 'bcrypt';
import { Admin } from '../../models';
import { adminDoc, adminDocs } from '../../utils/adminSerializers';
import { audit } from '../../services/auditService';
import { ApiError } from '../../utils/errors';
import { requireAdmin, requireRole } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { adminCreateSchema, adminUpdateSchema } from '../../validators';
import { list, ok } from '../../utils/response';

const router = Router();
router.use(requireAdmin, requireRole('super_admin'));

router.get('/', async (_req, res, next) => {
  try {
    const admins = await Admin.find().sort({ createdAt: 1 }).lean();
    list(res, adminDocs(admins), 1, admins.length);
  } catch (error) {
    next(error);
  }
});

router.post('/', validate(adminCreateSchema), async (req, res, next) => {
  try {
    const exists = await Admin.findOne({ email: req.body.email.toLowerCase() });
    if (exists) throw new ApiError(409, 'EMAIL_TAKEN', 'Email already registered');
    const passwordHash = await bcrypt.hash(req.body.password, 12);
    const admin = await Admin.create({ ...req.body, email: req.body.email.toLowerCase(), passwordHash });
    await audit(String(req.admin._id), 'create', 'admin', admin._id, { email: admin.email });
    ok(res, adminDoc(admin.toObject()));
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', validate(adminUpdateSchema), async (req, res, next) => {
  try {
    const admin = await Admin.findById(req.params.id);
    if (!admin) throw new ApiError(404, 'ADMIN_NOT_FOUND', 'Admin not found');
    if (req.body.name !== undefined) admin.name = req.body.name;
    if (req.body.email !== undefined) admin.email = req.body.email.toLowerCase();
    if (req.body.role !== undefined) admin.role = req.body.role;
    if (req.body.active !== undefined) admin.active = req.body.active;
    if (req.body.password) admin.passwordHash = await bcrypt.hash(req.body.password, 12);
    await admin.save();
    ok(res, adminDoc(admin.toObject()));
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    if (String(req.params.id) === String(req.admin._id)) throw new ApiError(400, 'CANNOT_DELETE_SELF', 'Cannot delete your own admin account');
    const admin = await Admin.findByIdAndDelete(req.params.id);
    if (!admin) throw new ApiError(404, 'ADMIN_NOT_FOUND', 'Admin not found');
    ok(res, { id: String(admin._id) });
  } catch (error) {
    next(error);
  }
});

export default router;
