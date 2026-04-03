import { Router } from 'express';
import { getPasses, createPass, updatePassStatus } from '../controllers/passController.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticateToken, requireRole(['ADMIN', 'STAFF', 'SECURITY']), getPasses);
router.post('/', authenticateToken, requireRole(['ADMIN', 'STAFF', 'STUDENT']), createPass);
router.patch('/:id/status', authenticateToken, requireRole(['ADMIN', 'STAFF', 'SECURITY']), updatePassStatus);

export default router;
