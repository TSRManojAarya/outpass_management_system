import { Request, Response } from 'express';
import db from '../database/init.js';
import bcrypt from 'bcryptjs';

export const getUsers = (req: Request, res: Response) => {
  const requestUser = (req as any).user;
  const { role, department_id } = req.query;

  let query = `
    SELECT u.id, u.email, u.role, u.is_active, u.created_at, p.full_name, p.department_id, d.name as department_name
    FROM users u 
    LEFT JOIN profiles p ON u.id = p.user_id
    LEFT JOIN departments d ON p.department_id = d.id
  `;
  const params = [];
  const conditions = [];

  if (requestUser.role === 'STAFF') {
    const staffProfile = db.prepare('SELECT department_id FROM profiles WHERE user_id = ?').get(requestUser.id) as any;
    
    if (staffProfile && staffProfile.department_id) {
      conditions.push('p.department_id = ?');
      params.push(staffProfile.department_id);
      conditions.push("u.role = 'STUDENT'");
    } else {
      return res.json([]); // Staff has no department, so no students to show
    }
  } else if (requestUser.role === 'ADMIN') {
    if (role && role !== 'ALL') {
      conditions.push('u.role = ?');
      params.push(role);
    }
    if (department_id && department_id !== 'ALL') {
      conditions.push('p.department_id = ?');
      params.push(department_id);
    }
  }

  if (conditions.length > 0) {
    query += ` WHERE ${conditions.join(' AND ')}`;
  }

  const users = db.prepare(query).all(...params);
  res.json(users);
};

export const createUser = async (req: Request, res: Response) => {
  let { email, password, role, fullName, departmentId } = req.body;
  const requestUser = (req as any).user;

  // Staff can only create students in their own department
  if (requestUser.role === 'STAFF') {
    const staffProfile = db.prepare('SELECT department_id FROM profiles WHERE user_id = ?').get(requestUser.id) as any;
    
    if (!staffProfile || !staffProfile.department_id) {
      return res.status(400).json({ message: 'You must belong to a department to create students' });
    }

    role = 'STUDENT';
    departmentId = staffProfile.department_id;
  }
  
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const insertUser = db.prepare('INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)');
    const info = insertUser.run(email, hashedPassword, role);
    
    if (fullName || departmentId) {
      db.prepare('INSERT INTO profiles (user_id, full_name, department_id) VALUES (?, ?, ?)').run(info.lastInsertRowid, fullName || '', departmentId || null);
    }

    res.status(201).json({ id: info.lastInsertRowid, email, role });
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
};

export const updateUser = (req: Request, res: Response) => {
  const { id } = req.params;
  const { email, role, is_active, fullName, departmentId } = req.body;
  const requestUser = (req as any).user;

  // Permission check for STAFF
  if (requestUser.role === 'STAFF') {
    // Can only update own profile or students in their department
    if (parseInt(id) !== requestUser.id) {
      const staffProfile = db.prepare('SELECT department_id FROM profiles WHERE user_id = ?').get(requestUser.id) as any;
      if (!staffProfile || !staffProfile.department_id) {
        return res.status(403).json({ message: 'You do not belong to a department' });
      }

      const targetUser = db.prepare(`
        SELECT u.role, p.department_id 
        FROM users u 
        LEFT JOIN profiles p ON u.id = p.user_id 
        WHERE u.id = ?
      `).get(id) as any;

      if (!targetUser) return res.status(404).json({ message: 'User not found' });

      if (targetUser.role !== 'STUDENT' || targetUser.department_id !== staffProfile.department_id) {
        return res.status(403).json({ message: 'You can only manage students in your department' });
      }

      // Staff cannot change role or department of students (they are fixed to student/dept)
      if (role && role !== 'STUDENT') return res.status(403).json({ message: 'Cannot change student role' });
      if (departmentId && parseInt(departmentId) !== staffProfile.department_id) return res.status(403).json({ message: 'Cannot move student to another department' });
    }
  }

  try {
    const updates = [];
    const params = [];

    if (email) {
      updates.push('email = ?');
      params.push(email);
    }
    if (role && requestUser.role === 'ADMIN') { // Only ADMIN can change roles freely
      updates.push('role = ?');
      params.push(role);
    }
    if (is_active !== undefined) {
      updates.push('is_active = ?');
      params.push(is_active ? 1 : 0);
    }

    if (updates.length > 0) {
      params.push(id);
      const stmt = db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`);
      stmt.run(...params);
    }

    if (fullName !== undefined || departmentId !== undefined) {
      // Check if profile exists
      const profile = db.prepare('SELECT user_id FROM profiles WHERE user_id = ?').get(id);
      
      if (profile) {
        const profileUpdates = [];
        const profileParams = [];
        
        if (fullName !== undefined) {
          profileUpdates.push('full_name = ?');
          profileParams.push(fullName);
        }
        if (departmentId !== undefined && (requestUser.role === 'ADMIN' || requestUser.role === 'STAFF')) {
           // Staff can only set departmentId if creating/updating student in their dept (checked above)
           // But wait, if staff updates student, departmentId should remain same.
           // If admin updates, they can change it.
           if (requestUser.role === 'ADMIN' || (requestUser.role === 'STAFF' && parseInt(departmentId) === (db.prepare('SELECT department_id FROM profiles WHERE user_id = ?').get(requestUser.id) as any).department_id)) {
              profileUpdates.push('department_id = ?');
              profileParams.push(departmentId);
           }
        }
        
        if (profileUpdates.length > 0) {
          profileParams.push(id);
          db.prepare(`UPDATE profiles SET ${profileUpdates.join(', ')} WHERE user_id = ?`).run(...profileParams);
        }
      } else {
        db.prepare('INSERT INTO profiles (user_id, full_name, department_id) VALUES (?, ?, ?)').run(id, fullName || '', departmentId || null);
      }
    }

    res.json({ message: 'User updated successfully' });
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
};

export const changePassword = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { password } = req.body;
  const requestUser = (req as any).user;

  if (!password) {
    return res.status(400).json({ message: 'Password is required' });
  }

  // Permission check
  if (requestUser.role !== 'ADMIN') {
    if (parseInt(id) !== requestUser.id) {
      // Not own password
      if (requestUser.role === 'STAFF') {
         // Check if target is student in department
         const staffProfile = db.prepare('SELECT department_id FROM profiles WHERE user_id = ?').get(requestUser.id) as any;
         if (!staffProfile || !staffProfile.department_id) {
            return res.status(403).json({ message: 'You do not belong to a department' });
         }

         const targetUser = db.prepare(`
            SELECT u.role, p.department_id 
            FROM users u 
            LEFT JOIN profiles p ON u.id = p.user_id 
            WHERE u.id = ?
         `).get(id) as any;

         if (!targetUser || targetUser.role !== 'STUDENT' || targetUser.department_id !== staffProfile.department_id) {
            return res.status(403).json({ message: 'You can only change passwords for students in your department' });
         }
      } else {
         return res.status(403).json({ message: 'Insufficient permissions' });
      }
    }
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const info = db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashedPassword, id);

    if (info.changes === 0) return res.status(404).json({ message: 'User not found' });

    res.json({ message: 'Password updated successfully' });
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteUser = (req: Request, res: Response) => {
  const { id } = req.params;
  const requestUser = (req as any).user;

  // Permission check
  if (requestUser.role !== 'ADMIN') {
    if (requestUser.role === 'STAFF') {
       const staffProfile = db.prepare('SELECT department_id FROM profiles WHERE user_id = ?').get(requestUser.id) as any;
       if (!staffProfile || !staffProfile.department_id) {
          return res.status(403).json({ message: 'You do not belong to a department' });
       }

       const targetUser = db.prepare(`
          SELECT u.role, p.department_id 
          FROM users u 
          LEFT JOIN profiles p ON u.id = p.user_id 
          WHERE u.id = ?
       `).get(id) as any;

       if (!targetUser || targetUser.role !== 'STUDENT' || targetUser.department_id !== staffProfile.department_id) {
          return res.status(403).json({ message: 'You can only delete students in your department' });
       }
    } else {
       return res.status(403).json({ message: 'Insufficient permissions' });
    }
  }

  try {
    // Delete passes first (foreign key constraint)
    db.prepare('DELETE FROM passes WHERE user_id = ? OR approved_by = ?').run(id, id);

    // Delete profile first (foreign key constraint)
    db.prepare('DELETE FROM profiles WHERE user_id = ?').run(id);
    
    // Delete audit logs
    db.prepare('DELETE FROM audit_logs WHERE user_id = ?').run(id);

    const info = db.prepare('DELETE FROM users WHERE id = ?').run(id);

    if (info.changes === 0) return res.status(404).json({ message: 'User not found' });

    res.json({ message: 'User deleted successfully' });
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
};
