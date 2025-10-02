import { Router } from 'express';
import { requireJwt } from '../middlewares/jwt';
import { pool } from '../db';

export const notificationsRouter = Router();

notificationsRouter.get('/', requireJwt, async (req, res) => {
  const [rows] = await pool.query(
    `SELECT un.id as userNotificationId, n.id as id, n.type, n.payload, n.created_at as createdAt, un.is_read as isRead
     FROM user_notifications un JOIN notifications n ON n.id = un.notification_id
     WHERE un.user_id = ? ORDER BY n.created_at DESC LIMIT 50`,
    [req.user!.sub]
  );
  res.json({ notifications: rows });
});

notificationsRouter.post('/:userNotificationId/read', requireJwt, async (req, res) => {
  const id = Number(req.params.userNotificationId);
  await pool.query(`UPDATE user_notifications SET is_read=1 WHERE id=? AND user_id=?`, [id, req.user!.sub]);
  res.json({ ok: true });
});

