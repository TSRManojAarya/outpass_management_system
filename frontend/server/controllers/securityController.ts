import { Request, Response } from 'express';
import db from '../database/init.js';

export const getAuditLogs = (req: Request, res: Response) => {
  const logs = db.prepare(`
    SELECT audit_logs.*, users.email 
    FROM audit_logs 
    LEFT JOIN users ON audit_logs.user_id = users.id 
    ORDER BY timestamp DESC LIMIT 100
  `).all();
  res.json(logs);
};
