import { Router } from 'express';
import { getUsers, createUser, updateUser, deleteUser, changePassword } from '../controllers/userController.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticateToken, requireRole(['ADMIN', 'STAFF']), getUsers);
router.post('/', authenticateToken, requireRole(['ADMIN', 'STAFF']), createUser);
router.patch('/:id', authenticateToken, requireRole(['ADMIN', 'STAFF']), updateUser);
router.patch('/:id/password', authenticateToken, requireRole(['ADMIN', 'STAFF']), changePassword);
router.delete('/:id', authenticateToken, requireRole(['ADMIN', 'STAFF']), deleteUser);

export default router;
