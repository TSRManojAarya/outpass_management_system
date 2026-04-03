import { Router } from 'express';
import { getDepartments, createDepartment, deleteDepartment } from '../controllers/departmentController.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticateToken, getDepartments);
router.post('/', authenticateToken, requireRole(['ADMIN']), createDepartment);
router.delete('/:id', authenticateToken, requireRole(['ADMIN']), deleteDepartment);

export default router;
