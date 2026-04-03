import Database from 'better-sqlite3';
import path from 'path';
import bcrypt from 'bcryptjs';

const dbPath = path.resolve('database.sqlite');
const db = new Database(dbPath);

export function initializeDatabase() {
  // Users Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT CHECK(role IN ('ADMIN', 'STAFF', 'SECURITY', 'STUDENT')) NOT NULL,
      is_active BOOLEAN DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Departments Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS departments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      code TEXT UNIQUE NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Profiles Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS profiles (
      user_id INTEGER PRIMARY KEY,
      full_name TEXT NOT NULL,
      student_id TEXT,
      department_id INTEGER,
      status TEXT CHECK(status IN ('ACTIVE', 'SUSPENDED', 'GRADUATED')) DEFAULT 'ACTIVE',
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (department_id) REFERENCES departments(id)
    )
  `);

  // Add department_id column if it doesn't exist (for existing databases)
  try {
    db.exec('ALTER TABLE profiles ADD COLUMN department_id INTEGER REFERENCES departments(id)');
  } catch (error) {
    // Column likely already exists
  }

  // Audit Logs Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      action TEXT NOT NULL,
      resource TEXT,
      ip_address TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Passes Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS passes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      reason TEXT NOT NULL,
      destination TEXT NOT NULL,
      start_time DATETIME NOT NULL,
      end_time DATETIME NOT NULL,
      status TEXT CHECK(status IN ('PENDING', 'APPROVED', 'REJECTED', 'EXPIRED', 'COMPLETED')) DEFAULT 'PENDING',
      approved_by INTEGER,
      rejection_reason TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (approved_by) REFERENCES users(id)
    )
  `);

  // Seed Admin User if not exists
  const adminExists = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@school.edu');
  if (!adminExists) {
    // Password: 'admin'
    const hash = bcrypt.hashSync('admin', 10);
    db.prepare(`
      INSERT INTO users (email, password_hash, role) 
      VALUES ('admin@school.edu', ?, 'ADMIN')
    `).run(hash);
  }

  const staffExists = db.prepare('SELECT id FROM users WHERE email = ?').get('staff@school.edu');
  if (!staffExists) {
    // Password: 'staff'
    const hash = bcrypt.hashSync('staff', 10);
    db.prepare(`
      INSERT INTO users (email, password_hash, role) 
      VALUES ('staff@school.edu', ?, 'STAFF')
    `).run(hash);
  }

  // Seed Security User
  const securityExists = db.prepare('SELECT id FROM users WHERE email = ?').get('security@school.edu');
  if (!securityExists) {
    const hash = bcrypt.hashSync('security', 10);
    db.prepare(`
      INSERT INTO users (email, password_hash, role) 
      VALUES ('security@school.edu', ?, 'SECURITY')
    `).run(hash);
  }

  // Seed Departments
  let cseId;
  const cseExists = db.prepare('SELECT id FROM departments WHERE code = ?').get('CSE');
  if (!cseExists) {
    const info = db.prepare("INSERT INTO departments (name, code) VALUES ('Computer Science', 'CSE')").run();
    cseId = info.lastInsertRowid;
  } else {
    cseId = cseExists.id;
  }

  // Seed Student User
  const studentExists = db.prepare('SELECT id FROM users WHERE email = ?').get('student@school.edu');
  if (!studentExists) {
    const hash = bcrypt.hashSync('student', 10);
    const info = db.prepare(`
      INSERT INTO users (email, password_hash, role) 
      VALUES ('student@school.edu', ?, 'STUDENT')
    `).run(hash);
    
    // Create Student Profile
    db.prepare(`
      INSERT INTO profiles (user_id, full_name, student_id, department_id, status)
      VALUES (?, 'John Student', 'STU001', ?, 'ACTIVE')
    `).run(info.lastInsertRowid, cseId);

    // Create a sample pending pass
    const now = new Date();
    const startTime = new Date(now.getTime() + 3600000).toISOString(); // 1 hour from now
    const endTime = new Date(now.getTime() + 7200000).toISOString();   // 2 hours from now
    
    db.prepare(`
      INSERT INTO passes (user_id, reason, destination, start_time, end_time, status)
      VALUES (?, 'Medical checkup', 'City Hospital', ?, ?, 'PENDING')
    `).run(info.lastInsertRowid, startTime, endTime);
  }
}

export default db;
