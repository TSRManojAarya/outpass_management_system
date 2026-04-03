import { Router } from 'express';
import authRoutes from './auth.js';
import userRoutes from './users.js';
import securityRoutes from './security.js';
import passRoutes from './passes.js';
import departmentRoutes from './departments.js';
import dashboardRoutes from './dashboard.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/security', securityRoutes);
router.use('/passes', passRoutes);
router.use('/departments', departmentRoutes);
router.use('/dashboard', dashboardRoutes);

export default router;
