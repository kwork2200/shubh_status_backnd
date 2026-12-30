import { Router } from 'express';
import bcrypt from 'bcrypt';
import { Admin } from '../../models';
import { signAccessToken } from '../../services/authService';
import { ApiError } from '../../utils/errors';
import { requireAdmin } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { adminLoginSchema } from '../../validators';
import { ok } from '../../utils/response';

const router = Router();

function adminJSON(admin: any) {
  return { id: String(admin._id), name: admin.name, email: admin.email, role: admin.role };
}

router.post('/login', validate(adminLoginSchema), async (req, res, next) => {
  try {
    const admin = await Admin.findOne({ email: req.body.email.toLowerCase(), active: true });
    if (!admin || !(await bcrypt.compare(req.body.password, admin.passwordHash))) {
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }
    const token = signAccessToken({ sub: String(admin._id), type: 'admin', role: admin.role });
    ok(res, { token, admin: adminJSON(admin) });
  } catch (error) {
    next(error);
  }
});

router.post('/logout', requireAdmin, async (_req, res) => {
  ok(res, { loggedOut: true });
});

router.get('/me', requireAdmin, async (req, res) => {
  ok(res, adminJSON(req.admin));
});

export default router;
