import { Request, Response } from 'express';
import db from '../database/init.js';

export const getDashboardStats = (req: Request, res: Response) => {
  const user = (req as any).user;

  try {
    let stats: any = {};
    let recentActivity: any[] = [];

    if (user.role === 'ADMIN' || user.role === 'SECURITY') {
      // Global Stats
      const userCounts = db.prepare(`
        SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN role = 'STUDENT' THEN 1 ELSE 0 END) as students,
          SUM(CASE WHEN role = 'STAFF' THEN 1 ELSE 0 END) as staff
        FROM users
      `).get() as any;

      const activePasses = db.prepare(`
        SELECT COUNT(*) as count 
        FROM passes 
        WHERE status = 'APPROVED' AND end_time > datetime('now')
      `).get() as any;

      const pendingPasses = db.prepare(`
        SELECT COUNT(*) as count 
        FROM passes 
        WHERE status = 'PENDING'
      `).get() as any;

      const completedPasses = db.prepare(`
        SELECT COUNT(*) as count 
        FROM passes 
        WHERE status = 'COMPLETED' AND date(created_at) = date('now')
      `).get() as any;

      stats = {
        totalUsers: userCounts.total,
        totalStudents: userCounts.students,
        totalStaff: userCounts.staff,
        activePasses: activePasses.count,
        pendingPasses: pendingPasses.count,
        completedPasses: completedPasses.count
      };

      // Recent Audit Logs
      recentActivity = db.prepare(`
        SELECT al.action, al.timestamp, u.email, al.ip_address, 'Success' as status
        FROM audit_logs al
        LEFT JOIN users u ON al.user_id = u.id
        ORDER BY al.timestamp DESC
        LIMIT 5
      `).all();

    } else if (user.role === 'STAFF') {
      // Department Stats
      const staffProfile = db.prepare('SELECT department_id FROM profiles WHERE user_id = ?').get(user.id) as any;

      if (!staffProfile || !staffProfile.department_id) {
        return res.status(400).json({ message: 'Staff member not assigned to a department' });
      }

      const deptId = staffProfile.department_id;

      const studentCount = db.prepare(`
        SELECT COUNT(*) as count
        FROM profiles
        WHERE department_id = ?
      `).get(deptId) as any;

      const activePasses = db.prepare(`
        SELECT COUNT(p.id) as count
        FROM passes p
        JOIN profiles pr ON p.user_id = pr.user_id
        WHERE pr.department_id = ? AND p.status = 'APPROVED' AND p.end_time > datetime('now')
      `).get(deptId) as any;

      const pendingPasses = db.prepare(`
        SELECT COUNT(p.id) as count
        FROM passes p
        JOIN profiles pr ON p.user_id = pr.user_id
        WHERE pr.department_id = ? AND p.status = 'PENDING'
      `).get(deptId) as any;

      const rejectedPasses = db.prepare(`
        SELECT COUNT(p.id) as count
        FROM passes p
        JOIN profiles pr ON p.user_id = pr.user_id
        WHERE pr.department_id = ? AND p.status = 'REJECTED'
      `).get(deptId) as any;

      const completedPasses = db.prepare(`
        SELECT COUNT(p.id) as count
        FROM passes p
        JOIN profiles pr ON p.user_id = pr.user_id
        WHERE pr.department_id = ? AND p.status = 'COMPLETED'
      `).get(deptId) as any;

      stats = {
        totalStudents: studentCount.count,
        activePasses: activePasses.count,
        pendingPasses: pendingPasses.count,
        rejectedPasses: rejectedPasses.count,
        completedPasses: completedPasses.count
      };

      // Recent Activity: Actions by dept staff OR actions on dept students
      recentActivity = db.prepare(`
        SELECT al.action, al.timestamp, u.email, al.ip_address, 'Success' as status, al.resource
        FROM audit_logs al
        JOIN users u ON al.user_id = u.id
        LEFT JOIN profiles p ON u.id = p.user_id
        WHERE p.department_id = ? 
        OR al.resource LIKE 'Pass ID: %' AND EXISTS (
          SELECT 1 FROM passes ps 
          JOIN profiles spr ON ps.user_id = spr.user_id 
          WHERE 'Pass ID: ' || ps.id = al.resource AND spr.department_id = ?
        )
        ORDER BY al.timestamp DESC
        LIMIT 10
      `).all(deptId, deptId);
    } else if (user.role === 'STUDENT') {
      // Student Stats
      const totalPasses = db.prepare('SELECT COUNT(*) as count FROM passes WHERE user_id = ?').get(user.id) as any;
      
      const activePasses = db.prepare(`
        SELECT COUNT(*) as count 
        FROM passes 
        WHERE user_id = ? AND status = 'APPROVED' AND end_time > datetime('now')
      `).get(user.id) as any;

      const pendingPasses = db.prepare(`
        SELECT COUNT(*) as count 
        FROM passes 
        WHERE user_id = ? AND status = 'PENDING'
      `).get(user.id) as any;

      const rejectedPasses = db.prepare(`
        SELECT COUNT(*) as count 
        FROM passes 
        WHERE user_id = ? AND status = 'REJECTED'
      `).get(user.id) as any;

      stats = {
        totalPasses: totalPasses.count,
        activePasses: activePasses.count,
        pendingPasses: pendingPasses.count,
        rejectedPasses: rejectedPasses.count
      };

      // Recent Activity (Their own pass history)
      recentActivity = db.prepare(`
        SELECT 
          'Pass Request' as action, 
          created_at as timestamp, 
          destination || ' (' || status || ')' as details,
          '127.0.0.1' as ip_address, -- Placeholder as we don't track IP for pass creation yet
          status
        FROM passes
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT 5
      `).all(user.id);

    } else {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({ stats, recentActivity });
  } catch (error: any) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ message: 'Failed to fetch dashboard stats' });
  }
};
