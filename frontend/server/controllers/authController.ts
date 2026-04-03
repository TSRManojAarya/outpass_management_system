import { Request, Response } from 'express';
import db from '../database/init.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-key';

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;
  
  const user = db.prepare(`
    SELECT u.*, p.full_name, p.department_id 
    FROM users u 
    LEFT JOIN profiles p ON u.id = p.user_id 
    WHERE u.email = ?
  `).get(email) as any;

  if (!user) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const validPassword = await bcrypt.compare(password, user.password_hash);
  if (!validPassword) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }
  
  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role, full_name: user.full_name, department_id: user.department_id }, 
    JWT_SECRET, 
    { expiresIn: '1h' }
  );
  
  // Log login attempt
  db.prepare('INSERT INTO audit_logs (user_id, action, ip_address) VALUES (?, ?, ?)').run(user.id, 'LOGIN', req.ip);

  res.json({ token, user: { id: user.id, email: user.email, role: user.role, full_name: user.full_name, department_id: user.department_id } });
};

export const me = (req: Request, res: Response) => {
  const user = (req as any).user;
  // Fetch latest profile info
  const profile = db.prepare('SELECT full_name, department_id FROM profiles WHERE user_id = ?').get(user.id) as any;
  
  res.json({ ...user, full_name: profile?.full_name, department_id: profile?.department_id });
};
