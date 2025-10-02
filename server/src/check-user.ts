import { pool } from './db';
import bcrypt from 'bcrypt';

async function check(email: string, password: string) {
  const [rows] = await pool.query(`SELECT id,email,password_hash,role,status FROM users WHERE email=?`, [email]);
  // @ts-ignore
  const u = rows[0];
  if (!u) {
    console.log('No user for', email);
    return;
  }
  const ok = await bcrypt.compare(password, u.password_hash);
  console.log({ email: u.email, role: u.role, status: u.status, passwordMatches: ok });
}

Promise.resolve()
  .then(async () => {
    await check('jane@example.com', 'User@123');
    await check('john@example.com', 'User@123');
    await check('admin@fraudout.local', 'Admin@123');
    process.exit(0);
  })
  .catch((e) => { console.error(e); process.exit(1); });


