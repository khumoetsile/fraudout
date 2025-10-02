import { Router } from 'express';
import { requireJwt, requireApproved } from '../middlewares/jwt';
import { pool } from '../db';

export const fraudRouter = Router();

fraudRouter.get('/search', requireJwt, requireApproved, async (req, res) => {
  const q = String(req.query.idNumber || '').trim();
  const mode = String(req.query.mode || 'startsWith');
  const page = Math.max(parseInt(String(req.query.page || '0'), 10) || 0, 0);
  const pageSizeRaw = Math.max(parseInt(String(req.query.pageSize || '10'), 10) || 10, 1);
  const pageSize = Math.min(pageSizeRaw, 100);
  if (!q) return res.json({ results: [], total: 0 });

  if (mode === 'exact') {
    const [rows] = await pool.query(
      `SELECT f.id, f.id_number as idNumber, f.full_name as fullName,
              (SELECT MAX(created_at) FROM flags WHERE fraudster_id=f.id) AS lastFlaggedAt,
              (SELECT COUNT(*) FROM flags WHERE fraudster_id=f.id AND status='APPROVED') AS count
       FROM fraudsters f
       WHERE f.id_number = ?
         AND EXISTS (SELECT 1 FROM flags WHERE fraudster_id=f.id AND status='APPROVED')
       LIMIT 1`,
      [q]
    );
    // @ts-ignore
    const results = rows as any[];
    return res.json({ results, total: results.length });
  }

  const like = q + '%';
  const [[countRow]]: any = await pool.query(
    `SELECT COUNT(*) as total FROM fraudsters f
     WHERE f.id_number LIKE ?
       AND EXISTS (SELECT 1 FROM flags WHERE fraudster_id=f.id AND status='APPROVED')`,
    [like]
  );
  const total = Number(countRow?.total || 0);
  const offset = page * pageSize;
  const [rows] = await pool.query(
    `SELECT f.id, f.id_number as idNumber, f.full_name as fullName,
            (SELECT MAX(created_at) FROM flags WHERE fraudster_id=f.id) AS lastFlaggedAt,
            (SELECT COUNT(*) FROM flags WHERE fraudster_id=f.id AND status='APPROVED') AS count
     FROM fraudsters f
     WHERE f.id_number LIKE ?
       AND EXISTS (SELECT 1 FROM flags WHERE fraudster_id=f.id AND status='APPROVED')
     ORDER BY f.id_number ASC
     LIMIT ? OFFSET ?`,
    [like, pageSize, offset]
  );
  // @ts-ignore
  const results = rows as any[];
  res.json({ results, total });
});

fraudRouter.get('/:idNumber', requireJwt, requireApproved, async (req, res) => {
  const idNumber = req.params.idNumber;
  const [rows] = await pool.query(`SELECT id, id_number as idNumber, full_name as fullName FROM fraudsters WHERE id_number=?`, [idNumber]);
  // @ts-ignore
  const fraudster = rows[0];
  if (!fraudster) return res.status(404).json({ error: 'Not found' });

  // Enforce visibility only when at least one APPROVED flag exists
  const [[hasApproved]]: any = await pool.query(
    `SELECT EXISTS(SELECT 1 FROM flags WHERE fraudster_id=? AND status='APPROVED') as ok`,
    [fraudster.id]
  );
  if (!hasApproved?.ok) return res.status(404).json({ error: 'Not found' });

  const [flagsRows] = await pool.query(
    `SELECT fl.id, fl.reason, fl.status, fl.created_at as created_at,
            u.first_name as user_first_name, u.last_name as user_last_name
     FROM flags fl JOIN users u ON u.id = fl.created_by_user_id
     WHERE fl.fraudster_id=? ORDER BY fl.created_at DESC`,
    [fraudster.id]
  );
  // @ts-ignore
  const flags: any[] = flagsRows as any[];
  const flagIds = flags.map(f => f.id);

  if (flagIds.length > 0) {
    const [docRows] = await pool.query(
      `SELECT flag_id as flagId, filename as name, mime_type as type, size_bytes as size, storage_path as path
       FROM documents WHERE flag_id IN (${flagIds.map(() => '?').join(',')})`,
      flagIds
    );
    // @ts-ignore
    const docs: any[] = docRows as any[];
    const byFlag: Record<number, any[]> = {};
    for (const d of docs) {
      if (!byFlag[d.flagId]) byFlag[d.flagId] = [];
      byFlag[d.flagId].push({ name: d.name, type: d.type, size: d.size, path: d.path });
    }
    flags.forEach(f => { f.documents = byFlag[f.id] || []; });
  }

  res.json({ fraudster, flags });
});

