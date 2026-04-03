import { Router } from 'express';
import { getAuditLogs } from '../controllers/securityController.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/logs', authenticateToken, requireRole(['ADMIN', 'SECURITY']), getAuditLogs);

export default router;
