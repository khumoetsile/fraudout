import { Router } from 'express';
import { requireAdmin } from '../middlewares/role';
import { requireApproved, requireJwt } from '../middlewares/jwt';
import { pool } from '../db';
import { upload } from '../flags/upload';

export const noticesRouter = Router();
export const adminNoticesRouter = Router();

// Ensure table exists at runtime (lightweight idempotent)
async function ensureNoticesTable(): Promise<void> {
  await pool.query(`CREATE TABLE IF NOT EXISTS notices (
    id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    image_path VARCHAR(255) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);
}

// fire-and-forget initialization
// eslint-disable-next-line @typescript-eslint/no-floating-promises
ensureNoticesTable();

// Public for approved users - list recent tips/notices
noticesRouter.get('/', requireJwt, requireApproved, async (_req, res) => {
  await ensureNoticesTable();
  const [rows] = await pool.query(
    `SELECT id, title, body, image_path as imagePath, created_at as createdAt
     FROM notices
     ORDER BY created_at DESC
     LIMIT 10`
  );
  res.json({ notices: rows });
});

// Admin create a notice
adminNoticesRouter.post('/', requireJwt, requireAdmin, upload.single('image'), async (req, res) => {
  await ensureNoticesTable();
  const { title, body } = req.body || {};
  if (!title || !body) return res.status(400).json({ error: 'Missing title or body' });
  const imagePath = (req.file && req.file.filename) || null;
  const [r] = await pool.query(`INSERT INTO notices (title, body, image_path) VALUES (?, ?, ?)`, [title, body, imagePath]);
  // @ts-ignore
  const id = r.insertId as number;
  res.status(201).json({ id });
});

// Admin list/manage notices
adminNoticesRouter.get('/', requireJwt, requireAdmin, async (_req, res) => {
  await ensureNoticesTable();
  const [rows] = await pool.query(
    `SELECT id, title, body, image_path as imagePath, created_at as createdAt FROM notices ORDER BY created_at DESC`
  );
  res.json({ notices: rows });
});

// Admin delete notice
adminNoticesRouter.delete('/:id', requireJwt, requireAdmin, async (req, res) => {
  await ensureNoticesTable();
  const id = Number(req.params.id);
  await pool.query(`DELETE FROM notices WHERE id=?`, [id]);
  res.json({ ok: true });
});


