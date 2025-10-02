import { Router } from 'express';
import { requireJwt, requireApproved } from '../middlewares/jwt';
import { requireAdmin } from '../middlewares/role';
import { pool } from '../db';
import { upload } from './upload';
import { wsHub } from '../notifications/ws';

export const flagsRouter = Router();
export const adminFlagsRouter = Router();

// Counts by status for admin badges
adminFlagsRouter.get('/counts', requireJwt, requireAdmin, async (_req, res) => {
  const [rows] = await pool.query(
    `SELECT status, COUNT(*) as count FROM flags GROUP BY status`
  );
  // @ts-ignore
  const byStatus = Object.fromEntries(rows.map(r => [r.status, Number(r.count)]));
  res.json({
    pending: (byStatus.PENDING || 0),
    approved: (byStatus.APPROVED || 0),
    rejected: (byStatus.REJECTED || 0)
  });
});

// Recent activity for current user
flagsRouter.get('/recent-activity', requireJwt, requireApproved, async (req, res) => {
  const userId = req.user!.sub;
  const limit = 8; // Fixed limit to 8 entries
  
  try {
    // Get recent flag activities for the user (only submitted flags, no duplicates)
    const [flagActivities] = await pool.query(`
      SELECT 
        'flag_submitted' as type,
        CONCAT('Flag submitted for ID: ', fr.id_number) as title,
        fl.created_at as timestamp,
        'flag' as icon,
        fl.status
      FROM flags fl
      JOIN fraudsters fr ON fr.id = fl.fraudster_id
      WHERE fl.created_by_user_id = ?
      ORDER BY fl.created_at DESC
      LIMIT ?
    `, [userId, limit]);

    // Get recent flag status changes (approved/rejected by admin) - only show if different from submission time
    const [statusChanges] = await pool.query(`
      SELECT 
        CONCAT('flag_', LOWER(fl.status)) as type,
        CONCAT('Flag ', LOWER(fl.status), ': ', fr.id_number) as title,
        fl.updated_at as timestamp,
        CASE 
          WHEN fl.status = 'APPROVED' THEN 'check_circle'
          WHEN fl.status = 'REJECTED' THEN 'cancel'
          ELSE 'schedule'
        END as icon,
        fl.status
      FROM flags fl
      JOIN fraudsters fr ON fr.id = fl.fraudster_id
      WHERE fl.created_by_user_id = ? 
        AND fl.status IN ('APPROVED', 'REJECTED')
        AND fl.updated_at > DATE_ADD(fl.created_at, INTERVAL 1 MINUTE)
      ORDER BY fl.updated_at DESC
      LIMIT ?
    `, [userId, Math.floor(limit / 2)]);

    // Combine and sort all activities, removing duplicates
    const allActivities = [
      ...(flagActivities as any[]),
      ...(statusChanges as any[])
    ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
     .slice(0, limit);

    // Format the response
    const formattedActivities = allActivities.map(activity => ({
      type: activity.type,
      title: activity.title,
      time: formatTimeAgo(activity.timestamp),
      icon: activity.icon,
      timestamp: activity.timestamp
    }));

    console.log('Recent activity for user', userId, ':', formattedActivities);
    res.json(formattedActivities);
  } catch (error) {
    console.error('Error fetching recent activity:', error);
    res.status(500).json({ error: 'Failed to fetch recent activity' });
  }
});

// Helper function to format time ago
function formatTimeAgo(dateString: string): string {
  const now = new Date();
  const date = new Date(dateString);
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
  if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)} days ago`;
  if (diffInSeconds < 31536000) return `${Math.floor(diffInSeconds / 2592000)} months ago`;
  return `${Math.floor(diffInSeconds / 31536000)} years ago`;
}

// Get detailed flag information with documents (for admin review)
flagsRouter.get('/:id/details', requireJwt, requireApproved, async (req, res) => {
  const flagId = req.params.id;
  
  try {
    // Get flag details with fraudster information
    const [flagRows] = await pool.query(`
      SELECT 
        fl.id,
        fl.reason,
        fl.status,
        fl.priority,
        fl.created_at,
        fl.updated_at,
        fr.id_number,
        fr.full_name,
        fr.phone,
        fr.email,
        fr.address,
        u.name as submitted_by_name,
        u.email as submitted_by_email
      FROM flags fl
      JOIN fraudsters fr ON fr.id = fl.fraudster_id
      LEFT JOIN users u ON u.id = fl.created_by_user_id
      WHERE fl.id = ?
    `, [flagId]);

    if (!flagRows || (flagRows as any[]).length === 0) {
      return res.status(404).json({ error: 'Flag not found' });
    }

    const flag = (flagRows as any[])[0];

    // Get documents associated with this flag
    const [documentRows] = await pool.query(`
      SELECT 
        id,
        original_filename,
        file_path,
        file_type,
        file_size,
        created_at
      FROM documents
      WHERE flag_id = ?
      ORDER BY created_at ASC
    `, [flagId]);

    // Get audit trail for this flag
    const [auditRows] = await pool.query(`
      SELECT 
        action,
        reason,
        created_at,
        u.name as user_name
      FROM flag_audit_log fal
      LEFT JOIN users u ON u.id = fal.user_id
      WHERE fal.flag_id = ?
      ORDER BY fal.created_at ASC
    `, [flagId]);

    // Format the response
    const response = {
      id: flag.id,
      idNumber: flag.id_number,
      fullName: flag.full_name,
      reason: flag.reason,
      status: flag.status,
      priority: flag.priority,
      createdAt: flag.created_at,
      updatedAt: flag.updated_at,
      submittedBy: {
        name: flag.submitted_by_name,
        email: flag.submitted_by_email
      },
      fraudsterDetails: {
        phone: flag.phone,
        email: flag.email,
        address: flag.address
      },
      documents: (documentRows as any[]) || [],
      auditTrail: (auditRows as any[]) || []
    };

    res.json(response);
  } catch (error) {
    console.error('Error fetching flag details:', error);
    res.status(500).json({ error: 'Failed to fetch flag details' });
  }
});

// Current user's flags - paginated
flagsRouter.get('/my-flags', requireJwt, requireApproved, async (req, res) => {
  const userId = req.user!.sub;
  const pageRaw = parseInt(String(req.query.page || '1'), 10) || 1;
  const limitParam = (req.query.limit ?? req.query.pageSize) as any;
  const pageSizeRaw = parseInt(String(limitParam ?? '10'), 10) || 10;
  const page = Math.max(pageRaw, 1);
  const pageSize = Math.min(Math.max(pageSizeRaw, 1), 100);
  const offset = (page - 1) * pageSize;

  const [[countRow]]: any = await pool.query(
    `SELECT COUNT(*) as total FROM flags WHERE created_by_user_id=?`,
    [userId]
  );
  const total = Number(countRow?.total || 0);

  const [rows] = await pool.query(
    `SELECT fl.id,
            fr.id_number as fraudster_id_number,
            fr.full_name as fullName,
            fl.reason,
            fl.status,
            fl.created_at
     FROM flags fl
     JOIN fraudsters fr ON fr.id = fl.fraudster_id
     WHERE fl.created_by_user_id=?
     ORDER BY fl.created_at DESC
     LIMIT ? OFFSET ?`,
    [userId, pageSize, offset]
  );

  res.json({ flags: rows, total, page, pageSize });
});

// Current user's flag counts by status
flagsRouter.get('/mine/counts', requireJwt, requireApproved, async (req, res) => {
  const userId = req.user!.sub;
  const [rows] = await pool.query(
    `SELECT status, COUNT(*) as count FROM flags WHERE created_by_user_id=? GROUP BY status`,
    [userId]
  );
  // @ts-ignore
  const byStatus = Object.fromEntries(rows.map(r => [r.status, Number(r.count)]));
  const total = Object.values(byStatus).reduce((a: number, b: any) => a + Number(b), 0);
  res.json({
    total,
    approved: byStatus.APPROVED || 0,
    pending: byStatus.PENDING || 0,
    rejected: byStatus.REJECTED || 0
  });
});

// Create flag
flagsRouter.post('/', requireJwt, requireApproved, upload.array('files', 5), async (req, res) => {
  const { idNumber, fullName, reason } = req.body || {};
  if (!idNumber || !reason) return res.status(400).json({ error: 'Missing fields' });
  await pool.query('START TRANSACTION');
  try {
    const [fsRows] = await pool.query(`SELECT id FROM fraudsters WHERE id_number=?`, [idNumber]);
    // @ts-ignore
    let fraudsterId = fsRows[0]?.id as number | undefined;
    if (!fraudsterId) {
      const [ins] = await pool.query(`INSERT INTO fraudsters (id_number, full_name) VALUES (?, ?)`, [idNumber, fullName || null]);
      // @ts-ignore
      fraudsterId = ins.insertId as number;
    }
    const [flagIns] = await pool.query(
      `INSERT INTO flags (fraudster_id, created_by_user_id, reason, status) VALUES (?, ?, ?, 'PENDING')`,
      [fraudsterId, req.user!.sub, reason]
    );
    // @ts-ignore
    const flagId = flagIns.insertId as number;
    const files = (req.files as Express.Multer.File[]) || [];
    for (const f of files) {
      // eslint-disable-next-line no-await-in-loop
      await pool.query(
        `INSERT INTO documents (flag_id, filename, mime_type, size_bytes, storage_path) VALUES (?, ?, ?, ?, ?)`,
        [flagId, f.originalname, f.mimetype, f.size, f.filename]
      );
    }
    await pool.query('COMMIT');
    res.status(201).json({ id: flagId, status: 'PENDING' });
  } catch (e) {
    await pool.query('ROLLBACK');
    throw e;
  }
});

// Admin list flags by status
adminFlagsRouter.get('/', requireJwt, requireAdmin, async (req, res) => {
  const status = (req.query.status as string) || 'PENDING';
  
  try {
    const [rows] = await pool.query(
      `SELECT fl.id, fl.reason, fl.status, fl.created_at as createdAt,
              fr.id_number as fraudster_id_number, fr.full_name as fullName,
              u.first_name as createdByFirstName, u.last_name as createdByLastName
       FROM flags fl
       JOIN fraudsters fr ON fr.id = fl.fraudster_id
       JOIN users u ON u.id = fl.created_by_user_id
       WHERE fl.status = ? ORDER BY fl.created_at DESC`,
      [status]
    );
    
    res.json({ flags: rows });
  } catch (error) {
    console.error('Error fetching admin flags:', error);
    res.status(500).json({ error: 'Failed to fetch flags' });
  }
});

// Get flag details
adminFlagsRouter.get('/:id/details', requireJwt, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  
  try {
    // Get flag details with fraudster and user information
    const [flagRows] = await pool.query(`
      SELECT 
        fl.id,
        fl.reason,
        fl.status,
        fl.rejection_reason,
        fl.created_at as createdAt,
        fl.updated_at as updatedAt,
        fr.id_number as idNumber,
        fr.full_name as fullName,
        u.first_name,
        u.last_name,
        u.email as user_email,
        u.company,
        u.location
      FROM flags fl
      JOIN fraudsters fr ON fr.id = fl.fraudster_id
      JOIN users u ON u.id = fl.created_by_user_id
      WHERE fl.id = ?
    `, [id]);

    if (!flagRows || (flagRows as any[]).length === 0) {
      return res.status(404).json({ error: 'Flag not found' });
    }

    const flag = (flagRows as any[])[0];

    // Get documents for this flag
    const [documentRows] = await pool.query(`
      SELECT 
        id,
        filename as original_filename,
        storage_path as file_path,
        mime_type as file_type,
        size_bytes as file_size,
        uploaded_at as created_at
      FROM documents
      WHERE flag_id = ?
    `, [id]);

    // Get audit trail (simplified since we don't have audit table)
    const auditRows = [];

    // Format the response
    const flagDetails = {
      id: flag.id,
      reason: flag.reason,
      status: flag.status,
      rejectionReason: flag.rejection_reason,
      createdAt: flag.createdAt,
      updatedAt: flag.updatedAt,
      idNumber: flag.idNumber,
      fullName: flag.fullName,
      fraudsterDetails: {
        phone: null,
        email: null,
        address: null
      },
      submittedBy: {
        name: `${flag.first_name} ${flag.last_name}`,
        email: flag.user_email,
        company: flag.company,
        location: flag.location
      },
      documents: (documentRows as any[]).map(doc => ({
        id: doc.id,
        original_filename: doc.original_filename,
        file_path: doc.file_path,
        file_type: doc.file_type,
        file_size: doc.file_size,
        created_at: doc.created_at
      })),
      auditTrail: []
    };

    res.json(flagDetails);
  } catch (error) {
    console.error('Error fetching flag details:', error);
    res.status(500).json({ error: 'Failed to fetch flag details' });
  }
});

// Approve flag
adminFlagsRouter.patch('/:id/approve', requireJwt, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  console.log('Approving flag:', id);
  
  // Get flag details including the user who submitted it
  const [flagRows] = await pool.query(`
    SELECT 
      fl.created_by_user_id,
      fr.id_number,
      fr.full_name
    FROM flags fl
    JOIN fraudsters fr ON fr.id = fl.fraudster_id
    WHERE fl.id = ?
  `, [id]);
  
  if (!flagRows || (flagRows as any[]).length === 0) {
    console.log('Flag not found:', id);
    return res.status(404).json({ error: 'Flag not found' });
  }
  
  const flag = (flagRows as any[])[0];
  console.log('Flag details:', flag);
  
  // Update flag status
  await pool.query(`UPDATE flags SET status='APPROVED', rejection_reason=NULL WHERE id=?`, [id]);
  console.log('Flag status updated to APPROVED');
  
  // Get all approved users
  const [users] = await pool.query(`SELECT id FROM users WHERE status='APPROVED'`);
  // @ts-ignore
  const userList = users as any[];
  
  // Create two notifications: one for the submitter, one for everyone else
  const submitterMessage = `Your flag for ${flag.full_name} (${flag.id_number}) has been approved`;
  const alertMessage = `New fraud alert: ${flag.full_name} (${flag.id_number}) has been flagged and approved`;
  
  // Create notification for the flag submitter
  const [submitterRows] = await pool.query(
    `INSERT INTO notifications (type, payload) VALUES ('FLAG_APPROVED', JSON_OBJECT(
      'flagId', ?, 
      'idNumber', ?, 
      'fullName', ?,
      'approvedAt', NOW(),
      'message', ?,
      'isSubmitter', true
    ))`,
    [id, flag.id_number, flag.full_name, submitterMessage]
  );
  
  // @ts-ignore
  const submitterNotificationId = submitterRows.insertId as number;
  
  // Create notification for all other users
  const [alertRows] = await pool.query(
    `INSERT INTO notifications (type, payload) VALUES ('NEW_FRAUD_ALERT', JSON_OBJECT(
      'flagId', ?, 
      'idNumber', ?, 
      'fullName', ?,
      'approvedAt', NOW(),
      'message', ?,
      'isSubmitter', false
    ))`,
    [id, flag.id_number, flag.full_name, alertMessage]
  );
  
  // @ts-ignore
  const alertNotificationId = alertRows.insertId as number;
  
  // Associate notifications with users
  for (const user of userList) {
    const isSubmitter = user.id === flag.created_by_user_id;
    const notificationId = isSubmitter ? submitterNotificationId : alertNotificationId;
    
    await pool.query(`INSERT INTO user_notifications (notification_id, user_id) VALUES (?, ?)`, [notificationId, user.id]);
    
    // Get payload to emit via WebSocket
    const [notif] = await pool.query(`SELECT payload FROM notifications WHERE id=?`, [notificationId]);
    // @ts-ignore
    const payload = notif[0]?.payload;
    
    // Emit to this specific user
    const notificationType = isSubmitter ? 'FLAG_APPROVED' : 'NEW_FRAUD_ALERT';
    const wsMessage = { type: notificationType, ...payload };
    console.log(`Broadcasting ${notificationType} to user ${user.id} (isSubmitter: ${isSubmitter}):`, wsMessage);
    wsHub.broadcastToUser(user.id, wsMessage);
  }
  
  console.log(`Created 2 notifications for ${userList.length} approved users (1 for submitter, 1 for others)`);
  
  res.json({ ok: true });
});

// Test endpoint to manually trigger a notification
adminFlagsRouter.post('/test-notification', requireJwt, requireAdmin, async (req, res) => {
  console.log('Testing notification for all users');
  
  const testMessage = {
    type: 'FLAG_APPROVED',
    flagId: 999,
    idNumber: 'TEST123',
    fullName: 'Test Fraudster',
    message: 'This is a test notification'
  };
  
  console.log('Sending test notification to all users:', testMessage);
  wsHub.broadcast(testMessage);
  
  res.json({ ok: true, message: 'Test notification sent to all users' });
});

// Clear all notifications endpoint
adminFlagsRouter.post('/clear-notifications', requireJwt, requireAdmin, async (req, res) => {
  try {
    // Clear all notifications and user notifications
    await pool.query('DELETE FROM user_notifications');
    await pool.query('DELETE FROM notifications');
    
    console.log('All notifications cleared');
    res.json({ ok: true, message: 'All notifications cleared' });
  } catch (error) {
    console.error('Error clearing notifications:', error);
    res.status(500).json({ error: 'Failed to clear notifications' });
  }
});

// Reject flag
adminFlagsRouter.patch('/:id/reject', requireJwt, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const reason = (req.body?.reason as string) || null;
  
  // Get flag details including the user who submitted it
  const [flagRows] = await pool.query(`
    SELECT 
      fl.created_by_user_id,
      fr.id_number,
      fr.full_name
    FROM flags fl
    JOIN fraudsters fr ON fr.id = fl.fraudster_id
    WHERE fl.id = ?
  `, [id]);
  
  if (!flagRows || (flagRows as any[]).length === 0) {
    return res.status(404).json({ error: 'Flag not found' });
  }
  
  const flag = (flagRows as any[])[0];
  
  // Update flag status
  await pool.query(`UPDATE flags SET status='REJECTED', rejection_reason=? WHERE id=?`, [reason, id]);
  
  // Create notification for the flag submitter
  const [nRows] = await pool.query(
    `INSERT INTO notifications (type, payload) VALUES ('FLAG_REJECTED', JSON_OBJECT(
      'flagId', ?, 
      'idNumber', ?, 
      'fullName', ?,
      'rejectedAt', NOW(),
      'reason', ?,
      'message', CONCAT('Your flag for ', ?, ' (', ?, ') has been rejected', IF(? IS NOT NULL, CONCAT(': ', ?), ''))
    ))`,
    [id, flag.id_number, flag.full_name, reason, flag.full_name, flag.id_number, reason, reason]
  );
  
  // @ts-ignore
  const notificationId = nRows.insertId as number;
  
  // Send notification to all approved users
  const [users] = await pool.query(`SELECT id FROM users WHERE status='APPROVED'`);
  // @ts-ignore
  const userList = users as any[];
  for (const user of userList) {
    await pool.query(`INSERT INTO user_notifications (notification_id, user_id) VALUES (?, ?)`, [notificationId, user.id]);
  }
  
  // Get payload to emit via WebSocket
  const [notif] = await pool.query(`SELECT payload FROM notifications WHERE id=?`, [notificationId]);
  // @ts-ignore
  const payload = notif[0]?.payload;
  
  // Broadcast to all connected users
  wsHub.broadcast({ type: 'FLAG_REJECTED', ...payload });
  
  res.json({ ok: true });
});


