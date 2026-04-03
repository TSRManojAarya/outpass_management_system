import { Request, Response } from 'express';
import db from '../database/init.js';

export const getPasses = (req: Request, res: Response) => {
  const { status } = req.query;
  const user = (req as any).user;

  let query = `
    SELECT 
      p.*, 
      u.email, 
      pr.full_name, 
      pr.student_id, 
      d.name as department_name, 
      pr.department_id,
      apr.full_name as approved_by_name
    FROM passes p
    JOIN users u ON p.user_id = u.id
    LEFT JOIN profiles pr ON u.id = pr.user_id
    LEFT JOIN departments d ON pr.department_id = d.id
    LEFT JOIN profiles apr ON p.approved_by = apr.user_id
  `;
  const params = [];
  const conditions = [];

  if (status && status !== 'ALL') {
    conditions.push('p.status = ?');
    params.push(status);
  }

  // Filter for STAFF: Only show passes from students in their department
  if (user.role === 'STAFF') {
    const staffProfile = db.prepare('SELECT department_id FROM profiles WHERE user_id = ?').get(user.id) as any;
    if (staffProfile && staffProfile.department_id) {
      conditions.push('pr.department_id = ?');
      params.push(staffProfile.department_id);
    } else {
      return res.json([]);
    }
  } else if (user.role === 'STUDENT') {
    // Filter for STUDENT: Only show their own passes
    conditions.push('p.user_id = ?');
    params.push(user.id);
  }

  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }

  query += ' ORDER BY p.created_at DESC';

  try {
    const passes = db.prepare(query).all(...params);
    res.json(passes);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const createPass = (req: Request, res: Response) => {
  let { userId, reason, destination, startTime, endTime } = req.body;
  const user = (req as any).user;

  // If student, force userId to be their own
  if (user.role === 'STUDENT') {
    userId = user.id;
  }
  
  // Validate required fields
  if (!userId || !reason || !destination || !startTime || !endTime) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  try {
    const stmt = db.prepare(`
      INSERT INTO passes (user_id, reason, destination, start_time, end_time)
      VALUES (?, ?, ?, ?, ?)
    `);
    const info = stmt.run(userId, reason, destination, startTime, endTime);
    res.status(201).json({ id: info.lastInsertRowid, message: 'Pass request created' });
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
};

export const updatePassStatus = (req: Request, res: Response) => {
  const { id } = req.params;
  const { status, rejectionReason } = req.body;
  const approvedBy = (req as any).user?.id;

  console.log(`Updating pass ${id} to ${status} by user ${approvedBy}`);

  if (!['APPROVED', 'REJECTED', 'COMPLETED'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }

  try {
    const stmt = db.prepare(`
      UPDATE passes 
      SET status = ?, approved_by = ?, rejection_reason = ?
      WHERE id = ?
    `);
    const info = stmt.run(status, approvedBy, rejectionReason || null, id);

    if (info.changes === 0) return res.status(404).json({ message: 'Pass not found' });

    // Log the action
    db.prepare('INSERT INTO audit_logs (user_id, action, resource, ip_address) VALUES (?, ?, ?, ?)')
      .run(approvedBy, `PASS_${status}`, `Pass ID: ${id}`, req.ip);

    res.json({ message: `Pass ${status.toLowerCase()} successfully` });
  } catch (error: any) {
    console.error('Error updating pass:', error);
    res.status(400).json({ message: error.message });
  }
};
