import { Router } from 'express';
import adsRoutes from './ads';
import authRoutes from './auth';
import dashboardRoutes from './dashboard';
import userRoutes from './users';
import categoryRoutes from './categories';
import greetingRoutes from './greetings';
import planRoutes from './plans';
import billingRoutes from './billing';
import campaignRoutes from './campaigns';
import pageRoutes from './pages';
import languageRoutes from './languages';
import settingsRoutes from './settings';
import adminRoutes from './admins';
import topicRoutes from './topics';
import stringRoutes from './strings';

const router = Router();

router.use('/auth', authRoutes);
router.use('/ads', adsRoutes);
router.use('/stats', dashboardRoutes);
router.use('/users', userRoutes);
router.use('/categories', categoryRoutes);
router.use('/greetings', greetingRoutes);
router.use('/plans', planRoutes);
router.use('/', billingRoutes);
router.use('/campaigns', campaignRoutes);
router.use('/pages', pageRoutes);
router.use('/languages', languageRoutes);
router.use('/settings', settingsRoutes);
router.use('/admins', adminRoutes);
router.use('/notification-topics', topicRoutes);
router.use('/strings', stringRoutes);

export default router;
