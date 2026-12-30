import { Router } from 'express';
import authRoutes from './auth';
import contentRoutes from './content';
import meRoutes from './me';
import notificationRoutes from './notifications';
import premiumRoutes from './premium';
import shareRoutes from './share';

const router = Router();

router.use('/auth', authRoutes);
router.use('/me', meRoutes);
router.use('/', contentRoutes);
router.use('/', shareRoutes);
router.use('/', premiumRoutes);
router.use('/', notificationRoutes);

export default router;
