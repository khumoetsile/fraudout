import { Router } from 'express';
import { requireAdmin, } from '../middlewares/role';
import { requireJwt } from '../middlewares/jwt';
import { pool } from '../db';

export const usersRouter = Router();

// Counts by status for admin dashboard/badges
usersRouter.get('/counts', requireJwt, requireAdmin, async (_req, res) => {
  const [rows] = await pool.query(
    `SELECT status, COUNT(*) as count FROM users GROUP BY status`
  );
  // @ts-ignore
  const byStatus = Object.fromEntries(rows.map(r => [r.status, Number(r.count)]));
  res.json({
    pending: byStatus.PENDING || 0,
    approved: byStatus.APPROVED || 0,
    rejected: byStatus.REJECTED || 0
  });
});

usersRouter.get('/', requireJwt, requireAdmin, async (req, res) => {
  const status = (req.query.status as string) || 'PENDING';
  const [rows] = await pool.query(
    `SELECT id, first_name, last_name, email, company, location, phone, role, status, rejection_reason, created_at
     FROM users WHERE status = ? ORDER BY created_at DESC`,
    [status]
  );
  res.json({ users: rows });
});

usersRouter.patch('/:id/approve', requireJwt, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  await pool.query(`UPDATE users SET status='APPROVED', rejection_reason=NULL WHERE id=?`, [id]);
  res.json({ ok: true });
});

usersRouter.patch('/:id/reject', requireJwt, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const reason = (req.body?.reason as string) || null;
  await pool.query(`UPDATE users SET status='REJECTED', rejection_reason=? WHERE id=?`, [reason, id]);
  res.json({ ok: true });
});

