import { Request, Response } from 'express';
import db from '../database/init.js';

export const getDepartments = (req: Request, res: Response) => {
  try {
    const departments = db.prepare('SELECT * FROM departments ORDER BY name').all();
    res.json(departments);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const createDepartment = (req: Request, res: Response) => {
  const { name, code } = req.body;

  if (!name || !code) {
    return res.status(400).json({ message: 'Name and Code are required' });
  }

  try {
    const stmt = db.prepare('INSERT INTO departments (name, code) VALUES (?, ?)');
    const info = stmt.run(name, code);
    res.status(201).json({ id: info.lastInsertRowid, name, code });
  } catch (error: any) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ message: 'Department name or code already exists' });
    }
    res.status(400).json({ message: error.message });
  }
};

export const deleteDepartment = (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    // Check if any users are assigned to this department
    const userCount = db.prepare('SELECT COUNT(*) as count FROM profiles WHERE department_id = ?').get(id) as { count: number };
    
    if (userCount.count > 0) {
      return res.status(400).json({ message: 'Cannot delete department with assigned users' });
    }

    const info = db.prepare('DELETE FROM departments WHERE id = ?').run(id);

    if (info.changes === 0) return res.status(404).json({ message: 'Department not found' });

    res.json({ message: 'Department deleted successfully' });
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
};
