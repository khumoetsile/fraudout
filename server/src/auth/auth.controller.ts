import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { pool } from '../db';
import { config } from '../config';

export async function register(req: Request, res: Response) {
  const { firstName, lastName, email, password, company, location, phone } = req.body || {};
  if (!firstName || !lastName || !email || !password || !company || !location) {
    return res.status(400).json({ error: 'Missing fields' });
  }
  const hash = await bcrypt.hash(password, 10);
  try {
    const [result] = await pool.query(
      `INSERT INTO users (first_name,last_name,email,password_hash,company,location,phone,role,status)
       VALUES (?,?,?,?,?,?,?,'USER','PENDING')`,
      [firstName, lastName, email, hash, company, location, phone || null]
    );
    // @ts-ignore
    const id = result.insertId as number;
    return res.status(201).json({ id, status: 'PENDING' });
  } catch (e: any) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Email already registered' });
    throw e;
  }
}

export async function login(req: Request, res: Response) {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Missing credentials' });
  const [rows] = await pool.query(`SELECT id, password_hash, role, status, first_name, last_name FROM users WHERE email=?`, [email]);
  // @ts-ignore
  const user = rows[0];
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
  const token = jwt.sign({ sub: user.id, role: user.role, status: user.status }, config.server.jwtSecret, { expiresIn: '7d' });
  return res.json({ token, user: { id: user.id, firstName: user.first_name, lastName: user.last_name, role: user.role, status: user.status } });
}

export async function me(req: Request, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const [rows] = await pool.query(`SELECT id, first_name, last_name, email, company, location, phone, role, status FROM users WHERE id=?`, [req.user.sub]);
  // @ts-ignore
  const user = rows[0];
  if (!user) return res.status(404).json({ error: 'Not found' });
  return res.json({ user });
}

