import { pool } from './db';
import bcrypt from 'bcrypt';
import fs from 'fs';
import path from 'path';

async function seed() {
  console.log('Seeding demo data...');
  // Ensure tables exist by running schema (idempotent)
  const schemaPath = path.resolve(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  const statements = sql
    .split(/;\s*\n/)
    .map((s) => s.trim())
    .filter((s) => s.length);
  for (const stmt of statements) {
    // eslint-disable-next-line no-await-in-loop
    await pool.query(stmt);
  }
  const pass = await bcrypt.hash('User@123', 10);
  const adminPass = await bcrypt.hash('Admin@123', 10);
  // create demo users
  await pool.query(`
    INSERT INTO users (first_name,last_name,email,password_hash,company,location,role,status)
    VALUES
    ('Demo','Admin','admin@fraudout.local',?,'FraudOut','HQ','ADMIN','APPROVED'),
    ('Jane','Doe','jane@example.com',?,'Acme','Gaborone','USER','APPROVED'),
    ('John','Smith','john@example.com',?,'Acme','Gaborone','USER','APPROVED')
    ON DUPLICATE KEY UPDATE
      password_hash=VALUES(password_hash),
      role=VALUES(role),
      status=VALUES(status);
  `, [adminPass, pass, pass]);

  // fraudsters + flags
  const [fr] = await pool.query(`SELECT id FROM fraudsters WHERE id_number='1234567890'`);
  // @ts-ignore
  let fid = fr[0]?.id as number | undefined;
  if (!fid) {
    const [ins] = await pool.query(`INSERT INTO fraudsters (id_number, full_name) VALUES ('1234567890','Alice Fraudster')`);
    // @ts-ignore
    fid = ins.insertId as number;
  }
  // find user ids
  const [users] = await pool.query(`SELECT id FROM users WHERE email IN ('jane@example.com','john@example.com')`);
  // @ts-ignore
  const uids = users.map(u => u.id);
  for (const uid of uids) {
    await pool.query(`INSERT INTO flags (fraudster_id, created_by_user_id, reason, status) VALUES (?,?,?, 'APPROVED')`, [fid, uid, 'Demo reason']);
  }
  
  // Create some pending flags for testing
  const [pendingUsers] = await pool.query(`SELECT id FROM users WHERE email IN ('jane@example.com','john@example.com')`);
  // @ts-ignore
  const pendingUids = pendingUsers.map(u => u.id);
  
  // Create additional fraudsters for pending flags
  const [fr2] = await pool.query(`SELECT id FROM fraudsters WHERE id_number='9876543210'`);
  // @ts-ignore
  let fid2 = fr2[0]?.id as number | undefined;
  if (!fid2) {
    const [ins2] = await pool.query(`INSERT INTO fraudsters (id_number, full_name) VALUES ('9876543210','Bob Scammer')`);
    // @ts-ignore
    fid2 = ins2.insertId as number;
  }
  
  const [fr3] = await pool.query(`SELECT id FROM fraudsters WHERE id_number='5555555555'`);
  // @ts-ignore
  let fid3 = fr3[0]?.id as number | undefined;
  if (!fid3) {
    const [ins3] = await pool.query(`INSERT INTO fraudsters (id_number, full_name) VALUES ('5555555555','Charlie Fraud')`);
    // @ts-ignore
    fid3 = ins3.insertId as number;
  }
  
  // Create pending flags
  await pool.query(`INSERT INTO flags (fraudster_id, created_by_user_id, reason, status) VALUES (?,?,?, 'PENDING')`, [fid2, pendingUids[0], 'Suspicious activity reported']);
  await pool.query(`INSERT INTO flags (fraudster_id, created_by_user_id, reason, status) VALUES (?,?,?, 'PENDING')`, [fid3, pendingUids[1], 'Fraudulent transaction detected']);
  console.log('Seed complete.');
  // Ensure at least one safety notice
  await pool.query(`CREATE TABLE IF NOT EXISTS notices (
    id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    image_path VARCHAR(255) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);
  // Comparisons table and sample row
  await pool.query(`CREATE TABLE IF NOT EXISTS comparisons (
    id INT PRIMARY KEY AUTO_INCREMENT,
    category VARCHAR(100) NOT NULL,
    title VARCHAR(255) NOT NULL,
    fake_image_path VARCHAR(255) NOT NULL,
    real_image_path VARCHAR(255) NOT NULL,
    notes TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);
  const sampleFake = 'https://payslips-plus.co.uk/wp-content/uploads/2020/06/fake-payslip-sample-1.jpg';
  const sampleReal = 'https://payslips-plus.co.uk/wp-content/uploads/2020/06/payslip-sample-1.jpg';
  await pool.query(
    `INSERT INTO comparisons (category, title, fake_image_path, real_image_path, notes)
     VALUES ('Payslip','Payslip authenticity example', ?, ?, 'Look for misaligned totals, incorrect NI number format, and inconsistent fonts.')
     ON DUPLICATE KEY UPDATE title=title`,
    [sampleFake, sampleReal]
  );
  await pool.query(`INSERT INTO notices (title, body)
    VALUES ('Protect Your Identity', 'Never share your ID number or OTP codes with unknown callers.'),
           ('Verify Before You Pay', 'Always verify bank account details via an official channel before transferring money.')
    ON DUPLICATE KEY UPDATE title=title`);
  process.exit(0);
}

seed().catch((e) => { console.error(e); process.exit(1); });


