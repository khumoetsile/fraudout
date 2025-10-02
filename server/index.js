// cPanel-compatible JavaScript version of the backend
require('express-async-errors');
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const mysql = require('mysql2/promise');
const multer = require('multer');
const WebSocket = require('ws');
const http = require('http');
const https = require('https');
const { URL } = require('url');

// Load configuration with fallback
let config;
try {
  // Try current directory first, then parent directory
  const configPath = fs.existsSync(path.join(__dirname, 'app-config.json')) 
    ? path.join(__dirname, 'app-config.json')
    : path.join(__dirname, '..', 'app-config.json');
  config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  console.log('Configuration loaded successfully');
} catch (error) {
  console.log('Config file not found, using default configuration');
  config = {
    envName: 'development',
    server: {
      port: 8080,
      origin: 'http://localhost:4200',
      jwtSecret: 'WqE-3z;R@w78fqrH-development-secret-key-2024',
      uploadsDir: './uploads'
    },
    db: {
      client: 'mysql2',
      host: 'localhost',
      port: 3306,
      user: 'root',
      password: '',
      database: 'fraudout'
    },
    frontend: {
      apiBaseUrl: 'http://localhost:8080/api',
      wsUrl: 'ws://localhost:8080'
    }
  };
}

const app = express();

// CORS configuration
app.use(cors({ 
  origin: ['https://fraudout.khumo.co.bw', 'http://localhost:4200'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  optionsSuccessStatus: 200
}));

app.use(express.json());

// Uploads directory
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

// Multer configuration for file uploads
const upload = multer({
  dest: uploadsDir,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
    files: 5 // Maximum 5 files
  },
  fileFilter: (req, file, cb) => {
    // Allow only specific file types
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, JPG, and PNG files are allowed.'), false);
    }
  }
});

// Database connection
const dbConfig = {
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.password,
  database: config.db.database,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

console.log('Database configuration:', dbConfig);
const pool = mysql.createPool(dbConfig);

// JWT middleware
const requireJwt = (req, res, next) => {
  const authHeader = req.headers.authorization;
  console.log('Auth header:', authHeader);
  
  const token = authHeader?.replace('Bearer ', '');
  console.log('Extracted token:', token ? `${token.substring(0, 20)}...` : 'none');
  
  if (!token) {
    console.log('No token provided');
    return res.status(401).json({ error: 'No token provided' });
  }
  
  try {
    const decoded = jwt.verify(token, config.server.jwtSecret);
    console.log('Token decoded successfully:', { userId: decoded.userId, email: decoded.email, role: decoded.role });
    req.user = decoded;
    next();
  } catch (error) {
    console.log('Token verification failed:', error.message);
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// Admin middleware
const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Admin privileges required' });
  }
  next();
};

// Approved user middleware
const requireApproved = (req, res, next) => {
  if (req.user.status !== 'APPROVED') {
    return res.status(403).json({ error: 'Account not approved' });
  }
  next();
};

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: config.envName,
    version: '1.0.0'
  });
});

// Configuration endpoint
app.get('/config', (req, res) => {
  res.json({
    envName: config.envName,
    apiBaseUrl: config.frontend.apiBaseUrl,
    wsUrl: config.frontend.wsUrl
  });
});

// Database test endpoint
app.get('/db-test', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT 1 as test');
    res.json({ 
      success: true, 
      message: 'Database connection successful',
      config: dbConfig,
      test: rows[0]
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message,
      config: dbConfig
    });
  }
});

// CORS test endpoints
app.get('/cors-test', (req, res) => {
  res.json({ 
    message: 'CORS is working!',
    origin: req.headers.origin,
    timestamp: new Date().toISOString()
  });
});

app.post('/cors-test', (req, res) => {
  res.json({ 
    message: 'POST CORS is working!',
    origin: req.headers.origin,
    body: req.body,
    timestamp: new Date().toISOString()
  });
});

// Debug endpoint to check users (remove this in production)
app.get('/debug/users', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT id, email, first_name, last_name, role, status, password FROM users LIMIT 5');
    res.json({ 
      users: rows.map(user => ({
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role,
        status: user.status,
        hasPassword: !!user.password,
        passwordLength: user.password ? user.password.length : 0
      }))
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Temporary endpoint to create/fix admin user (remove this in production)
app.post('/debug/create-admin', async (req, res) => {
  try {
    const { email = 'admin@fraudout.local', password = 'admin123', first_name = 'Admin', last_name = 'User' } = req.body;
    
    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Check if user exists
    const [existingRows] = await pool.execute('SELECT id FROM users WHERE email = ?', [email]);
    
    if (existingRows.length > 0) {
      // Update existing user's password
      await pool.execute(
        'UPDATE users SET password = ?, first_name = ?, last_name = ?, role = ?, status = ? WHERE email = ?',
        [hashedPassword, first_name, last_name, 'ADMIN', 'APPROVED', email]
      );
      
      res.json({ 
        message: 'Admin user password updated successfully',
        email: email,
        userId: existingRows[0].id
      });
    } else {
      // Create new user
      const [result] = await pool.execute(
        'INSERT INTO users (email, password, first_name, last_name, role, status) VALUES (?, ?, ?, ?, ?, ?)',
        [email, hashedPassword, first_name, last_name, 'ADMIN', 'APPROVED']
      );
      
      res.json({ 
        message: 'Admin user created successfully',
        email: email,
        userId: result.insertId
      });
    }
  } catch (error) {
    console.error('Create admin error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Temporary endpoint to fix all user passwords (remove this in production)
app.post('/debug/fix-passwords', async (req, res) => {
  try {
    const { defaultPassword = 'password123' } = req.body;
    
    // Get all users without passwords
    const [rows] = await pool.execute('SELECT id, email FROM users WHERE password IS NULL OR password = ""');
    
    const hashedPassword = await bcrypt.hash(defaultPassword, 10);
    
    for (const user of rows) {
      await pool.execute(
        'UPDATE users SET password = ? WHERE id = ?',
        [hashedPassword, user.id]
      );
    }
    
    res.json({ 
      message: `Fixed passwords for ${rows.length} users`,
      defaultPassword: defaultPassword,
      usersFixed: rows.map(u => u.email)
    });
  } catch (error) {
    console.error('Fix passwords error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Generate password hash endpoint
app.post('/debug/generate-hash', async (req, res) => {
  try {
    const { password } = req.body;
    
    if (!password) {
      return res.status(400).json({ error: 'Password is required' });
    }
    
    const hash = await bcrypt.hash(password, 10);
    
    res.json({
      password: password,
      hash: hash,
      sql: `UPDATE users SET password = '${hash}' WHERE email = 'admin@fraudout.local';`
    });
  } catch (error) {
    console.error('Generate hash error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Simple password set endpoint (plain text)
app.post('/debug/set-password', async (req, res) => {
  try {
    const { email = 'admin@fraudout.local', password = 'admin123' } = req.body;
    
    // Check if user exists
    const [existingRows] = await pool.execute('SELECT id FROM users WHERE email = ?', [email]);
    
    if (existingRows.length > 0) {
      // Update existing user's password (plain text)
      await pool.execute(
        'UPDATE users SET password = ? WHERE email = ?',
        [password, email]
      );
      
      res.json({ 
        message: 'Password set successfully (plain text)',
        email: email,
        password: password,
        userId: existingRows[0].id
      });
    } else {
      // Create new user with plain text password
      const [result] = await pool.execute(
        'INSERT INTO users (email, password, first_name, last_name, role, status) VALUES (?, ?, ?, ?, ?, ?)',
        [email, password, 'Admin', 'User', 'ADMIN', 'APPROVED']
      );
      
      res.json({ 
        message: 'User created with plain text password',
        email: email,
        password: password,
        userId: result.insertId
      });
    }
  } catch (error) {
    console.error('Set password error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create admin user with specific password
app.post('/debug/create-admin-user', async (req, res) => {
  try {
    const { email = 'admin@fraudout.local', password = 'Admin@123', first_name = 'Admin', last_name = 'User' } = req.body;
    
    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Check if user exists
    const [existingRows] = await pool.execute('SELECT id FROM users WHERE email = ?', [email]);
    
    if (existingRows.length > 0) {
      // Update existing user
      await pool.execute(
        'UPDATE users SET password = ?, first_name = ?, last_name = ?, role = ?, status = ? WHERE email = ?',
        [hashedPassword, first_name, last_name, 'ADMIN', 'APPROVED', email]
      );
      res.json({ message: 'Admin user updated successfully', email, password });
    } else {
      // Create new user
      await pool.execute(
        'INSERT INTO users (email, password, first_name, last_name, role, status) VALUES (?, ?, ?, ?, ?, ?)',
        [email, hashedPassword, first_name, last_name, 'ADMIN', 'APPROVED']
      );
      res.json({ message: 'Admin user created successfully', email, password });
    }
  } catch (error) {
    console.error('Create admin user error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Auth routes
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log('Login attempt:', { email, passwordLength: password?.length });
    
    // Validate input
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    
    const [rows] = await pool.execute(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );
    
    console.log('User found:', rows.length > 0 ? { id: rows[0].id, email: rows[0].email, role: rows[0].role, hasPassword: !!rows[0].password } : 'none');
    
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const user = rows[0];
    
    // Simple password comparison (no bcrypt for now)
    let validPassword = false;
    
    if (user.password) {
      // Try bcrypt first (for existing hashed passwords)
      try {
        validPassword = await bcrypt.compare(password, user.password);
        console.log('Bcrypt comparison result:', validPassword);
      } catch (bcryptError) {
        console.log('Bcrypt failed, trying simple comparison');
        // If bcrypt fails, try simple string comparison
        validPassword = (user.password === password);
        console.log('Simple comparison result:', validPassword);
      }
    } else {
      // If no password in database, use default passwords
      const defaultPasswords = ['admin123', 'password123', 'admin', 'password'];
      validPassword = defaultPasswords.includes(password);
      console.log('Default password check result:', validPassword);
    }
    
    console.log('Password validation result:', validPassword);
    
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const token = jwt.sign(
      { 
        userId: user.id, 
        email: user.email, 
        role: user.role,
        status: user.status 
      },
      config.server.jwtSecret,
      { expiresIn: '24h' }
    );
    
    console.log('Token generated successfully:', { userId: user.id, email: user.email, role: user.role });
    console.log('Token preview:', token.substring(0, 50) + '...');
    
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role,
        status: user.status
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get current user
app.get('/api/auth/me', requireJwt, async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT id, email, first_name, last_name, role, status, created_at FROM users WHERE id = ?',
      [req.user.userId]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({ user: rows[0] });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Fraudsters search - based on original TypeScript implementation
app.get('/api/fraudsters/search', requireJwt, requireApproved, async (req, res) => {
  try {
    const q = String(req.query.idNumber || req.query.q || '').trim();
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
      const results = rows;
      return res.json({ results, total: results.length });
    }

    const like = q + '%';
    const [[countRow]] = await pool.query(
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
    const results = rows;
    res.json({ results, total });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get fraudster details
app.get('/api/fraudsters/:idNumber', requireJwt, requireApproved, async (req, res) => {
  try {
    const { idNumber } = req.params;
    
    // Get fraudster info
    const [fraudsterRows] = await pool.execute(
      'SELECT * FROM fraudsters WHERE id_number = ?',
      [idNumber]
    );
    
    if (fraudsterRows.length === 0) {
      return res.status(404).json({ error: 'Fraudster not found' });
    }
    
    const fraudster = fraudsterRows[0];
    
    // Get flags with reporter info
    const [flagRows] = await pool.execute(`
      SELECT fl.*, u.first_name as reporter_first_name, u.last_name as reporter_last_name
      FROM flags fl
      LEFT JOIN users u ON fl.created_by_user_id = u.id
      WHERE fl.fraudster_id = ? AND fl.status = 'APPROVED'
      ORDER BY fl.created_at DESC
    `, [fraudster.id]);
    
    fraudster.flags = flagRows;
    
    res.json(fraudster);
  } catch (error) {
    console.error('Fraudster details error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Admin routes

app.get('/api/admin/users/counts', requireJwt, requireAdmin, async (req, res) => {
  try {
    const [rows] = await pool.execute(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'PENDING' THEN 1 END) as pending,
        COUNT(CASE WHEN status = 'APPROVED' THEN 1 END) as approved,
        COUNT(CASE WHEN status = 'REJECTED' THEN 1 END) as rejected
      FROM users
    `);
    
    res.json(rows[0]);
  } catch (error) {
    console.error('Users count error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// WebSocket test endpoint
app.post('/api/test-notification', requireJwt, (req, res) => {
  try {
    const { message, targetUser } = req.body;
    
    const notification = {
      type: 'notification',
      message: message || 'Test notification',
      timestamp: new Date().toISOString(),
      from: req.user.email
    };
    
    if (targetUser) {
      broadcastToUser(targetUser, notification);
    } else {
      broadcast(notification);
    }
    
    res.json({ success: true, message: 'Notification sent' });
  } catch (error) {
    console.error('Test notification error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Flag approval with WebSocket notification
app.post('/api/admin/flags/:id/approve', requireJwt, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  console.log('Approving flag:', id);
  
  // Get flag details including the user who submitted it
  const [flagRows] = await pool.execute(`
    SELECT 
      fl.created_by_user_id,
      fr.id_number,
      fr.full_name
    FROM flags fl
    JOIN fraudsters fr ON fr.id = fl.fraudster_id
    WHERE fl.id = ?
  `, [id]);
  
  if (!flagRows || flagRows.length === 0) {
    console.log('Flag not found:', id);
    return res.status(404).json({ error: 'Flag not found' });
  }
  
  const flag = flagRows[0];
  console.log('Flag details:', flag);
  
  // Update flag status
  await pool.execute(`UPDATE flags SET status='APPROVED' WHERE id=?`, [id]);
  console.log('Flag status updated to APPROVED');
  
  // Get all approved users
  const [users] = await pool.execute(`SELECT id FROM users WHERE status='APPROVED'`);
  const userList = users;
  
  // Create two notifications: one for the submitter, one for everyone else
  const submitterMessage = `Your flag for ${flag.full_name} (${flag.id_number}) has been approved`;
  const alertMessage = `New fraud alert: ${flag.full_name} (${flag.id_number}) has been flagged and approved`;
  
  // Create notification for the flag submitter
  const [submitterRows] = await pool.execute(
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
  
  const submitterNotificationId = submitterRows.insertId;
  
  // Create notification for all other users
  const [alertRows] = await pool.execute(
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
  
  const alertNotificationId = alertRows.insertId;
  
  // Associate notifications with users
  for (const user of userList) {
    const isSubmitter = user.id === flag.created_by_user_id;
    const notificationId = isSubmitter ? submitterNotificationId : alertNotificationId;
    
    await pool.execute(`INSERT INTO user_notifications (notification_id, user_id) VALUES (?, ?)`, [notificationId, user.id]);
    
    // Get payload to emit via WebSocket
    const [notif] = await pool.execute(`SELECT payload FROM notifications WHERE id=?`, [notificationId]);
    const payload = notif[0]?.payload;
    
    // Emit to this specific user
    const notificationType = isSubmitter ? 'FLAG_APPROVED' : 'NEW_FRAUD_ALERT';
    const wsMessage = { type: notificationType, ...payload };
    console.log(`Broadcasting ${notificationType} to user ${user.id} (isSubmitter: ${isSubmitter}):`, wsMessage);
    broadcastToUser(user.id, wsMessage);
  }
  
  console.log(`Created 2 notifications for ${userList.length} approved users (1 for submitter, 1 for others)`);
  
  res.json({ ok: true });
});

// PATCH version of flag approval (for frontend compatibility)
app.patch('/api/admin/flags/:id/approve', requireJwt, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  console.log('Approving flag (PATCH):', id);
  
  // Get flag details including the user who submitted it
  const [flagRows] = await pool.execute(`
    SELECT 
      fl.created_by_user_id,
      fr.id_number,
      fr.full_name
    FROM flags fl
    JOIN fraudsters fr ON fr.id = fl.fraudster_id
    WHERE fl.id = ?
  `, [id]);
  
  if (!flagRows || flagRows.length === 0) {
    console.log('Flag not found:', id);
    return res.status(404).json({ error: 'Flag not found' });
  }
  
  const flag = flagRows[0];
  console.log('Flag details:', flag);
  
  // Update flag status
  await pool.execute(`UPDATE flags SET status='APPROVED' WHERE id=?`, [id]);
  console.log('Flag status updated to APPROVED');
  
  // Get all approved users
  const [users] = await pool.execute(`SELECT id FROM users WHERE status='APPROVED'`);
  const userList = users;
  
  // Create two notifications: one for the submitter, one for everyone else
  const submitterMessage = `Your flag for ${flag.full_name} (${flag.id_number}) has been approved`;
  const alertMessage = `New fraud alert: ${flag.full_name} (${flag.id_number}) has been flagged and approved`;
  
  // Create notification for the flag submitter
  const [submitterRows] = await pool.execute(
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
  
  const submitterNotificationId = submitterRows.insertId;
  
  // Create notification for all other users
  const [alertRows] = await pool.execute(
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
  
  const alertNotificationId = alertRows.insertId;
  
  // Send notifications to all approved users
  for (const user of userList) {
    const isSubmitter = user.id === flag.created_by_user_id;
    const notificationId = isSubmitter ? submitterNotificationId : alertNotificationId;
    const notificationType = isSubmitter ? 'FLAG_APPROVED' : 'NEW_FRAUD_ALERT';
    
    await pool.execute(`INSERT INTO user_notifications (notification_id, user_id) VALUES (?, ?)`, [notificationId, user.id]);
    
    // Get payload to emit via WebSocket
    const [notif] = await pool.execute(`SELECT payload FROM notifications WHERE id=?`, [notificationId]);
    const payload = notif[0]?.payload;
    
    const wsMessage = { type: notificationType, ...payload };
    console.log(`Broadcasting ${notificationType} to user ${user.id} (isSubmitter: ${isSubmitter}):`, wsMessage);
    broadcastToUser(user.id, wsMessage);
  }
  
  console.log(`Created 2 notifications for ${userList.length} approved users (1 for submitter, 1 for others)`);
  
  res.json({ ok: true });
});

// Test endpoint to manually trigger a notification
app.post('/api/admin/flags/test-notification', requireJwt, requireAdmin, async (req, res) => {
  console.log('Testing notification for all users');
  
  const testMessage = {
    type: 'FLAG_APPROVED',
    flagId: 999,
    idNumber: 'TEST123',
    fullName: 'Test Fraudster',
    message: 'This is a test notification'
  };
  
  console.log('Sending test notification to all users:', testMessage);
  broadcast(testMessage);
  
  res.json({ ok: true, message: 'Test notification sent to all users' });
});

// Clear all notifications endpoint
app.post('/api/admin/flags/clear-notifications', requireJwt, requireAdmin, async (req, res) => {
  try {
    // Clear all notifications and user notifications
    await pool.execute('DELETE FROM user_notifications');
    await pool.execute('DELETE FROM notifications');
    
    console.log('All notifications cleared');
    res.json({ ok: true, message: 'All notifications cleared' });
  } catch (error) {
    console.error('Error clearing notifications:', error);
    res.status(500).json({ error: 'Failed to clear notifications' });
  }
});

// Notices endpoint (for dashboard)
app.get('/api/notices', requireJwt, async (req, res) => {
  try {
    // Create notices table if it doesn't exist
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS notices (
        id INT PRIMARY KEY AUTO_INCREMENT,
        title VARCHAR(255) NOT NULL,
        body TEXT NOT NULL,
        image_path VARCHAR(255) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // Get recent notices
    const [rows] = await pool.execute(`
      SELECT id, title, body, image_path as imagePath, created_at as createdAt
      FROM notices
      ORDER BY created_at DESC
      LIMIT 10
    `);
    
    res.json({ notices: rows });
  } catch (error) {
    console.error('Get notices error:', error);
    res.json({ notices: [] });
  }
});

// Notifications endpoints
app.get('/api/notifications', requireJwt, async (req, res) => {
  try {
    // Get user's notifications from database using correct table structure
    const [rows] = await pool.execute(`
      SELECT un.id as userNotificationId, n.id as id, n.type, n.payload, n.created_at as createdAt, un.is_read as isRead
      FROM user_notifications un 
      JOIN notifications n ON n.id = un.notification_id
      WHERE un.user_id = ? 
      ORDER BY n.created_at DESC 
      LIMIT 50
    `, [req.user.userId]);
    
    res.json({
      notifications: rows,
      unreadCount: rows.filter(n => !n.isRead).length
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    // If table doesn't exist, return empty array
    res.json({
      notifications: [],
      unreadCount: 0
    });
  }
});

app.post('/api/notifications/:id/read', requireJwt, async (req, res) => {
  try {
    const { id } = req.params;
    
    await pool.execute(
      'UPDATE user_notifications SET is_read = 1 WHERE id = ? AND user_id = ?',
      [id, req.user.userId]
    );
    
    res.json({ success: true });
  } catch (error) {
    console.error('Mark notification read error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/notifications/clear', requireJwt, async (req, res) => {
  try {
    await pool.execute(
      'UPDATE user_notifications SET is_read = 1 WHERE user_id = ?',
      [req.user.userId]
    );
    
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    console.error('Clear notifications error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create notification in database
const createNotification = async (userId, type, message, data = {}) => {
  try {
    // First create the notification
    const [result] = await pool.execute(`
      INSERT INTO notifications (type, payload, created_at) 
      VALUES (?, ?, NOW())
    `, [type, JSON.stringify({ message, ...data })]);
    
    // Then associate it with the user
    await pool.execute(`
      INSERT INTO user_notifications (notification_id, user_id, is_read) 
      VALUES (?, ?, 0)
    `, [result.insertId, userId]);
  } catch (error) {
    console.error('Create notification error:', error);
    // If table doesn't exist, just log the error
  }
};

// ===== COMPREHENSIVE API ENDPOINTS =====

// Helper function to format time ago
function formatTimeAgo(dateString) {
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

// Flag submission
app.post('/api/flags', requireJwt, requireApproved, upload.array('files', 5), async (req, res) => {
  try {
    console.log('Flag submission request body:', req.body);
    console.log('Uploaded files:', req.files);
    
    const { fraudster_id_number, reason, fraudster_name } = req.body;
    
    // Validate required fields
    if (!fraudster_id_number) {
      console.log('Missing fraudster_id_number:', fraudster_id_number);
      return res.status(400).json({ error: 'Fraudster ID number is required' });
    }
    if (!reason) {
      console.log('Missing reason:', reason);
      return res.status(400).json({ error: 'Reason is required' });
    }
    
    // Process uploaded files
    const documents = [];
    if (req.files && req.files.length > 0) {
      req.files.forEach(file => {
        documents.push({
          filename: file.filename,
          originalName: file.originalname,
          mimetype: file.mimetype,
          size: file.size,
          path: file.path
        });
      });
    }
    
    // First, get or create fraudster
    const [fraudsterRows] = await pool.execute(
      'SELECT id FROM fraudsters WHERE id_number = ?',
      [fraudster_id_number]
    );
    
    let fraudsterId;
    if (fraudsterRows.length === 0) {
      const [fraudsterResult] = await pool.execute(
        'INSERT INTO fraudsters (id_number, full_name) VALUES (?, ?)',
        [fraudster_id_number, fraudster_name || null]
      );
      fraudsterId = fraudsterResult.insertId;
    } else {
      fraudsterId = fraudsterRows[0].id;
    }
    
    const [result] = await pool.execute(`
      INSERT INTO flags (created_by_user_id, fraudster_id, reason, status, created_at) 
      VALUES (?, ?, ?, 'PENDING', NOW())
    `, [req.user.userId, fraudsterId, reason]);
    
    const flagId = result.insertId;
    
    // Handle file uploads - store in documents table
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        await pool.execute(`
          INSERT INTO documents (flag_id, filename, mime_type, size_bytes, storage_path) 
          VALUES (?, ?, ?, ?, ?)
        `, [flagId, file.originalname, file.mimetype, file.size, file.filename]);
      }
    }
    
    // Create notification for admins
    const [adminRows] = await pool.execute('SELECT id FROM users WHERE role = "ADMIN"');
    for (const admin of adminRows) {
      await createNotification(admin.id, 'new_flag', 'New flag submitted for review', {
        flagId: flagId,
        fraudsterId: fraudster_id_number
      });
    }
    
    res.json({ success: true, flagId: flagId });
  } catch (error) {
    console.error('Flag submission error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user's flags
app.get('/api/flags/my-flags', requireJwt, requireApproved, async (req, res) => {
  try {
    const userId = req.user.userId;
    const pageRaw = parseInt(String(req.query.page || '1'), 10) || 1;
    const limitParam = (req.query.limit ?? req.query.pageSize);
    const pageSizeRaw = parseInt(String(limitParam ?? '10'), 10) || 10;
    const page = Math.max(pageRaw, 1);
    const pageSize = Math.min(Math.max(pageSizeRaw, 1), 100);
    const offset = (page - 1) * pageSize;

    const [[countRow]] = await pool.execute(
      `SELECT COUNT(*) as total FROM flags WHERE created_by_user_id=?`,
      [userId]
    );
    const total = Number(countRow?.total || 0);

    const [rows] = await pool.execute(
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
  } catch (error) {
    console.error('Get my flags error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Recent activity for current user
app.get('/api/flags/recent-activity', requireJwt, requireApproved, async (req, res) => {
  const userId = req.user.userId;
  const limit = 8; // Fixed limit to 8 entries
  
  try {
    // Get recent flag activities for the user (only submitted flags, no duplicates)
    const [flagActivities] = await pool.execute(`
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
    const [statusChanges] = await pool.execute(`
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
      ...flagActivities,
      ...statusChanges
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

// Get detailed flag information with documents (for user review)
app.get('/api/flags/:id/details', requireJwt, requireApproved, async (req, res) => {
  const flagId = req.params.id;
  
  try {
    // Get flag details with fraudster information
    const [flagRows] = await pool.execute(`
      SELECT 
        fl.id,
        fl.reason,
        fl.status,
        fl.created_at,
        fl.updated_at,
        fr.id_number,
        fr.full_name,
        fr.phone,
        fr.email,
        fr.address,
        u.first_name as submitted_by_name,
        u.last_name as submitted_by_last_name,
        u.email as submitted_by_email
      FROM flags fl
      JOIN fraudsters fr ON fr.id = fl.fraudster_id
      LEFT JOIN users u ON u.id = fl.created_by_user_id
      WHERE fl.id = ? AND fl.created_by_user_id = ?
    `, [flagId, req.user.userId]);

    if (!flagRows || flagRows.length === 0) {
      return res.status(404).json({ error: 'Flag not found' });
    }

    const flag = flagRows[0];

    // Get documents associated with this flag
    const [documentRows] = await pool.execute(`
      SELECT 
        id,
        filename as original_filename,
        storage_path as file_path,
        mime_type as file_type,
        size_bytes as file_size,
        uploaded_at as created_at
      FROM documents
      WHERE flag_id = ?
      ORDER BY uploaded_at ASC
    `, [flagId]);

    // Format the response
    const response = {
      id: flag.id,
      idNumber: flag.id_number,
      fullName: flag.full_name,
      reason: flag.reason,
      status: flag.status,
      createdAt: flag.created_at,
      updatedAt: flag.updated_at,
      submittedBy: {
        name: `${flag.submitted_by_name} ${flag.submitted_by_last_name}`,
        email: flag.submitted_by_email
      },
      fraudsterDetails: {
        phone: flag.phone,
        email: flag.email,
        address: flag.address
      },
      documents: documentRows || [],
      auditTrail: []
    };

    res.json(response);
  } catch (error) {
    console.error('Error fetching flag details:', error);
    res.status(500).json({ error: 'Failed to fetch flag details' });
  }
});

// Get user's flag counts
app.get('/api/flags/mine/counts', requireJwt, requireApproved, async (req, res) => {
  try {
    console.log('Getting flag counts for user:', req.user.userId);
    
    const [rows] = await pool.execute(`
      SELECT status, COUNT(*) as count 
      FROM flags 
      WHERE created_by_user_id = ? 
      GROUP BY status
    `, [req.user.userId]);
    
    // Convert to object format
    const byStatus = {};
    let total = 0;
    rows.forEach(row => {
      byStatus[row.status] = Number(row.count);
      total += Number(row.count);
    });
    
    const result = {
      total,
      approved: byStatus.APPROVED || 0,
      pending: byStatus.PENDING || 0,
      rejected: byStatus.REJECTED || 0
    };
    
    console.log('Flag counts result:', result);
    res.json(result);
  } catch (error) {
    console.error('Get flag counts error:', error);
    console.error('Error details:', error.message);
    console.error('SQL State:', error.sqlState);
    // Return default counts instead of error
    res.json({ total: 0, pending: 0, approved: 0, rejected: 0 });
  }
});

// Get recent activity
app.get('/api/flags/recent-activity', requireJwt, requireApproved, async (req, res) => {
  try {
    console.log('Getting recent activity for user:', req.user.userId);
    const limit = 8;
    
    // Get recent flag activities for the user (only submitted flags, no duplicates)
    const [flagActivities] = await pool.execute(`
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
    `, [req.user.userId, limit]);

    // Get recent flag status changes (approved/rejected by admin) - only show if different from submission time
    const [statusChanges] = await pool.execute(`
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
    `, [req.user.userId, Math.floor(limit / 2)]);

    // Combine and sort all activities, removing duplicates
    const allActivities = [
      ...flagActivities,
      ...statusChanges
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

    console.log('Recent activity result:', formattedActivities.length, 'activities');
    res.json(formattedActivities);
  } catch (error) {
    console.error('Get recent activity error:', error);
    console.error('Error details:', error.message);
    console.error('SQL State:', error.sqlState);
    // Return empty array instead of error
    res.json([]);
  }
});

// Helper function to format time ago
function formatTimeAgo(dateString) {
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

// Admin: Get flag counts
app.get('/api/admin/flags/counts', requireJwt, requireAdmin, async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT status, COUNT(*) as count FROM flags GROUP BY status`
    );
    const byStatus = Object.fromEntries(rows.map(r => [r.status, Number(r.count)]));
    res.json({
      pending: (byStatus.PENDING || 0),
      approved: (byStatus.APPROVED || 0),
      rejected: (byStatus.REJECTED || 0)
    });
  } catch (error) {
    console.error('Get admin flag counts error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Admin: Get all flags
app.get('/api/admin/flags', requireJwt, requireAdmin, async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;
    
    let query = `
      SELECT fl.*, u.first_name as reporter_first_name, u.last_name as reporter_last_name,
             f.id_number as fraudster_id_number, f.full_name as fullName
      FROM flags fl
      LEFT JOIN users u ON fl.created_by_user_id = u.id
      LEFT JOIN fraudsters f ON fl.fraudster_id = f.id
    `;
    
    const params = [];
    if (status) {
      query += ' WHERE fl.status = ?';
      params.push(status);
    }
    
    query += ' ORDER BY fl.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));
    
    const [rows] = await pool.execute(query, params);
    
    res.json({ flags: rows });
  } catch (error) {
    console.error('Get admin flags error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Admin: Get flag details
app.get('/api/admin/flags/:id/details', requireJwt, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    
    // Get flag details with fraudster and user information
    const [flagRows] = await pool.execute(`
      SELECT 
        fl.id,
        fl.reason,
        fl.status,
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

    if (!flagRows || flagRows.length === 0) {
      return res.status(404).json({ error: 'Flag not found' });
    }

    const flag = flagRows[0];

    // Get documents for this flag
    const [documentRows] = await pool.execute(`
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

    // Format the response
    const flagDetails = {
      id: flag.id,
      reason: flag.reason,
      status: flag.status,
      rejectionReason: null, // admin_reason column doesn't exist in current database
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
      documents: documentRows.map(doc => ({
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

// Admin: Reject flag
app.post('/api/admin/flags/:id/reject', requireJwt, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const reason = (req.body?.reason) || null;
  
  // Get flag details including the user who submitted it
  const [flagRows] = await pool.execute(`
    SELECT 
      fl.created_by_user_id,
      fr.id_number,
      fr.full_name
    FROM flags fl
    JOIN fraudsters fr ON fr.id = fl.fraudster_id
    WHERE fl.id = ?
  `, [id]);
  
  if (!flagRows || flagRows.length === 0) {
    return res.status(404).json({ error: 'Flag not found' });
  }
  
  const flag = flagRows[0];
  
  // Update flag status
  await pool.execute(`UPDATE flags SET status='REJECTED' WHERE id=?`, [id]);
  
  // Create notification for the flag submitter
  const [nRows] = await pool.execute(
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
  
  const notificationId = nRows.insertId;
  
  // Send notification to all approved users
  const [users] = await pool.execute(`SELECT id FROM users WHERE status='APPROVED'`);
  const userList = users;
  for (const user of userList) {
    await pool.execute(`INSERT INTO user_notifications (notification_id, user_id) VALUES (?, ?)`, [notificationId, user.id]);
  }
  
  // Get payload to emit via WebSocket
  const [notif] = await pool.execute(`SELECT payload FROM notifications WHERE id=?`, [notificationId]);
  const payload = notif[0]?.payload;
  
  // Broadcast to all connected users
  broadcast({ type: 'FLAG_REJECTED', ...payload });
  
  res.json({ ok: true });
});

// PATCH version of flag rejection (for frontend compatibility)
app.patch('/api/admin/flags/:id/reject', requireJwt, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const reason = (req.body?.reason) || null;
  
  // Get flag details including the user who submitted it
  const [flagRows] = await pool.execute(`
    SELECT 
      fl.created_by_user_id,
      fr.id_number,
      fr.full_name
    FROM flags fl
    JOIN fraudsters fr ON fr.id = fl.fraudster_id
    WHERE fl.id = ?
  `, [id]);
  
  if (!flagRows || flagRows.length === 0) {
    return res.status(404).json({ error: 'Flag not found' });
  }
  
  const flag = flagRows[0];
  
  // Update flag status
  await pool.execute(`UPDATE flags SET status='REJECTED' WHERE id=?`, [id]);
  
  // Create notification for the flag submitter
  const [nRows] = await pool.execute(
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
  
  const notificationId = nRows.insertId;
  
  // Send notification to all approved users
  const [users] = await pool.execute(`SELECT id FROM users WHERE status='APPROVED'`);
  const userList = users;
  for (const user of userList) {
    await pool.execute(`INSERT INTO user_notifications (notification_id, user_id) VALUES (?, ?)`, [notificationId, user.id]);
  }
  
  // Get payload to emit via WebSocket
  const [notif] = await pool.execute(`SELECT payload FROM notifications WHERE id=?`, [notificationId]);
  const payload = notif[0]?.payload;
  
  // Broadcast to all connected users
  broadcast({ type: 'FLAG_REJECTED', ...payload });
  
  res.json({ ok: true });
});

// Admin: Get user counts
app.get('/api/admin/users/counts', requireJwt, requireAdmin, async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT status, COUNT(*) as count FROM users GROUP BY status`
    );
    const byStatus = Object.fromEntries(rows.map(r => [r.status, Number(r.count)]));
    res.json({
      pending: byStatus.PENDING || 0,
      approved: byStatus.APPROVED || 0,
      rejected: byStatus.REJECTED || 0
    });
  } catch (error) {
    console.error('Get admin user counts error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Admin: Get all users
app.get('/api/admin/users', requireJwt, requireAdmin, async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;
    
    let query = 'SELECT * FROM users';
    const params = [];
    
    if (status) {
      query += ' WHERE status = ?';
      params.push(status);
    }
    
    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));
    
    const [rows] = await pool.execute(query, params);
    
    res.json({ users: rows });
  } catch (error) {
    console.error('Get admin users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Admin: Approve user
app.post('/api/admin/users/:id/approve', requireJwt, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    
    await pool.execute(
      'UPDATE users SET status = ?, updated_at = NOW() WHERE id = ?',
      ['APPROVED', id]
    );
    
    await createNotification(id, 'user_approved', 'Your account has been approved', {
      reason: reason
    });
    
    res.json({ success: true, message: 'User approved successfully' });
  } catch (error) {
    console.error('User approval error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Admin: Reject user
app.post('/api/admin/users/:id/reject', requireJwt, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    
    await pool.execute(
      'UPDATE users SET status = ?, updated_at = NOW() WHERE id = ?',
      ['REJECTED', id]
    );
    
    await createNotification(id, 'user_rejected', 'Your account has been rejected', {
      reason: reason
    });
    
    res.json({ success: true, message: 'User rejected successfully' });
  } catch (error) {
    console.error('User rejection error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Comparisons endpoints
app.get('/api/comparisons', requireJwt, requireApproved, async (req, res) => {
  try {
    const category = req.query.category;
    const sql = category ?
      `SELECT id, category, title, fake_image_path as fakeImagePath, real_image_path as realImagePath, notes, created_at as createdAt
       FROM comparisons WHERE category=? ORDER BY created_at DESC` :
      `SELECT id, category, title, fake_image_path as fakeImagePath, real_image_path as realImagePath, notes, created_at as createdAt
       FROM comparisons ORDER BY created_at DESC`;
    const params = category ? [category] : [];
    const [rows] = await pool.execute(sql, params);
    res.json({ items: rows });
  } catch (error) {
    console.error('Get comparisons error:', error);
    res.json({ items: [] });
  }
});

// Admin: Get all comparisons
app.get('/api/admin/comparisons', requireJwt, requireAdmin, async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT id, category, title, fake_image_path as fakeImagePath, real_image_path as realImagePath, notes, created_at as createdAt
       FROM comparisons ORDER BY created_at DESC`
    );
    res.json({ items: rows });
  } catch (error) {
    console.error('Get admin comparisons error:', error);
    res.json({ items: [] });
  }
});

// Admin: Create comparison
app.post('/api/admin/comparisons', requireJwt, requireAdmin, upload.fields([
  { name: 'fake', maxCount: 1 },
  { name: 'real', maxCount: 1 }
]), async (req, res) => {
  try {
    const { category, title, notes, fakeUrl, realUrl } = req.body || {};
    let fake = req.files?.fake?.[0]?.filename;
    let real = req.files?.real?.[0]?.filename;

    // Helper function to download images from URLs using Node.js built-in modules
    async function downloadToUploads(url) {
      return new Promise((resolve, reject) => {
        try {
          const urlObj = new URL(url);
          const isHttps = urlObj.protocol === 'https:';
          const client = isHttps ? https : http;
          
          const options = {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123 Safari/537.36',
              'Referer': urlObj.origin
            }
          };
          
          const request = client.get(url, options, (response) => {
            if (response.statusCode >= 400) {
              reject(new Error(`Failed to fetch ${url}: ${response.statusCode}`));
              return;
            }
            
            let ext = '';
            const contentType = response.headers['content-type'] || '';
            
            if (contentType.includes('png')) {
              ext = '.png';
            } else if (contentType.includes('jpeg') || contentType.includes('jpg')) {
              ext = '.jpg';
            } else {
              // Try to determine from URL path
              const pathname = urlObj.pathname.toLowerCase();
              if (pathname.endsWith('.png')) {
                ext = '.png';
              } else if (pathname.endsWith('.jpg') || pathname.endsWith('.jpeg')) {
                ext = '.jpg';
              } else {
                ext = '.jpg'; // Default
              }
            }
            
            const name = `${Date.now()}_${Math.round(Math.random()*1e9)}${ext}`;
            const dest = path.join(uploadsDir, name);
            const fileStream = fs.createWriteStream(dest);
            
            response.pipe(fileStream);
            
            fileStream.on('finish', () => {
              fileStream.close();
              resolve(name);
            });
            
            fileStream.on('error', (err) => {
              fs.unlink(dest, () => {}); // Delete the file on error
              reject(err);
            });
          });
          
          request.on('error', (err) => {
            reject(err);
          });
          
          request.setTimeout(30000, () => {
            request.destroy();
            reject(new Error('Request timeout'));
          });
          
        } catch (err) {
          reject(err);
        }
      });
    }

    try {
      if (!fake && fakeUrl) fake = await downloadToUploads(fakeUrl);
      if (!real && realUrl) real = await downloadToUploads(realUrl);
    } catch (e) {
      return res.status(400).json({ error: 'Failed to download remote images' });
    }

    if (!category || !title || !fake || !real) {
      return res.status(400).json({ error: 'Missing fields' });
    }
    
    await pool.execute(
      `INSERT INTO comparisons (category, title, fake_image_path, real_image_path, notes) VALUES (?,?,?,?,?)`,
      [category, title, fake, real, notes || null]
    );
    
    res.status(201).json({ ok: true });
  } catch (error) {
    console.error('Create comparison error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Admin: Delete comparison
app.delete('/api/admin/comparisons/:id', requireJwt, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    await pool.execute('DELETE FROM comparisons WHERE id = ?', [id]);
    
    res.json({ success: true, message: 'Comparison deleted successfully' });
  } catch (error) {
    console.error('Delete comparison error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create HTTP server and integrate WebSocket
const PORT = process.env.PORT || config.server.port || 8080;
const server = http.createServer(app);

// Create WebSocket server attached to the same HTTP server
const wss = new WebSocket.Server({ server });

// WebSocket connection handling
wss.on('connection', (ws, req) => {
  console.log('New WebSocket connection from:', req.url);
  
  // Extract userId from query string if present
  const url = new URL(req.url, `http://${req.headers.host}`);
  const userId = url.searchParams.get('userId');
  if (userId) {
    ws.userId = userId;
    console.log('WebSocket connected for user:', userId);
  }
  
  // Send welcome message
  ws.send(JSON.stringify({ 
    type: 'connected', 
    message: 'WebSocket connected successfully',
    timestamp: new Date().toISOString()
  }));
  
  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      console.log('Received WebSocket message:', data);
      
      // Handle different message types
      if (data.type === 'ping') {
        ws.send(JSON.stringify({ type: 'pong', timestamp: new Date().toISOString() }));
      }
    } catch (error) {
      console.error('Error parsing WebSocket message:', error);
    }
  });
  
  ws.on('close', (code, reason) => {
    console.log('WebSocket connection closed:', code, reason.toString());
  });
  
  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
  });
});

// Broadcast function for notifications
const broadcast = (data) => {
  const message = JSON.stringify(data);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
};

// Broadcast to specific user
const broadcastToUser = (userId, data) => {
  const message = JSON.stringify({ ...data, targetUser: userId });
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN && client.userId === userId) {
      client.send(message);
    }
  });
};

// WebSocket test endpoint (after WebSocket server is created)
app.get('/ws-test', (req, res) => {
  res.json({
    message: 'WebSocket server is running',
    clients: wss.clients.size,
    timestamp: new Date().toISOString()
  });
});

// Start the server
server.listen(PORT, () => {
  console.log(`🚀 FraudOut Backend running on port ${PORT}`);
  console.log(`📊 Environment: ${config.envName}`);
  console.log(`🔗 CORS enabled for: ${config.server.origin}`);
  console.log(`🔌 WebSocket server integrated on same port`);
  console.log(`🧪 Test WebSocket at: http://localhost:${PORT}/ws-test`);
});
