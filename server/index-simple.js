// Simple cPanel-compatible version with hardcoded config
require('express-async-errors');
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const mysql = require('mysql2/promise');

const app = express();

// Hardcoded configuration for cPanel
const config = {
  envName: "production",
  server: {
    port: 8080,
    origin: "https://fraudout.khumo.co.bw",
    jwtSecret: "WqE-3z;R@w78fqrH-production-secret-key-2024",
    uploadsDir: "./uploads"
  },
  db: {
    client: "mysql2",
    host: "localhost",
    port: 3306,
    user: "khumocob_fraudout",
    password: "WqE-3z;R@w78fqrH",
    database: "khumocob_fraudout"
  },
  frontend: {
    apiBaseUrl: "https://fraudback.khumo.co.bw/api",
    wsUrl: "wss://fraudback.khumo.co.bw"
  }
};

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
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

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

const pool = mysql.createPool(dbConfig);

// JWT middleware
const requireJwt = (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }
  
  try {
    const decoded = jwt.verify(token, config.server.jwtSecret);
    req.user = decoded;
    next();
  } catch (error) {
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

// Auth routes
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const [rows] = await pool.execute(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );
    
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const user = rows[0];
    const validPassword = await bcrypt.compare(password, user.password);
    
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

// Fraudsters search
app.get('/api/fraudsters/search', requireJwt, requireApproved, async (req, res) => {
  try {
    const { q, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;
    
    let query = `
      SELECT DISTINCT f.id_number, f.first_name, f.last_name, f.date_of_birth, f.phone_number,
             COUNT(fl.id) as total_flags,
             COUNT(CASE WHEN fl.status = 'APPROVED' THEN 1 END) as approved_flags
      FROM fraudsters f
      LEFT JOIN flags fl ON f.id_number = fl.fraudster_id_number
      WHERE fl.status = 'APPROVED'
    `;
    
    const params = [];
    
    if (q) {
      query += ` AND (f.id_number LIKE ? OR f.first_name LIKE ? OR f.last_name LIKE ? OR f.phone_number LIKE ?)`;
      const searchTerm = `%${q}%`;
      params.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }
    
    query += ` GROUP BY f.id_number, f.first_name, f.last_name, f.date_of_birth, f.phone_number
               ORDER BY approved_flags DESC, f.first_name ASC
               LIMIT ? OFFSET ?`;
    
    params.push(parseInt(limit), parseInt(offset));
    
    const [rows] = await pool.execute(query, params);
    
    // Get total count
    let countQuery = `
      SELECT COUNT(DISTINCT f.id_number) as total
      FROM fraudsters f
      LEFT JOIN flags fl ON f.id_number = fl.fraudster_id_number
      WHERE fl.status = 'APPROVED'
    `;
    
    const countParams = [];
    if (q) {
      countQuery += ` AND (f.id_number LIKE ? OR f.first_name LIKE ? OR f.last_name LIKE ? OR f.phone_number LIKE ?)`;
      const searchTerm = `%${q}%`;
      countParams.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }
    
    const [countRows] = await pool.execute(countQuery, countParams);
    const total = countRows[0].total;
    
    res.json({
      fraudsters: rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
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
      LEFT JOIN users u ON fl.user_id = u.id
      WHERE fl.fraudster_id_number = ? AND fl.status = 'APPROVED'
      ORDER BY fl.created_at DESC
    `, [idNumber]);
    
    fraudster.flags = flagRows;
    
    res.json(fraudster);
  } catch (error) {
    console.error('Fraudster details error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Admin routes
app.get('/api/admin/flags/counts', requireJwt, requireAdmin, async (req, res) => {
  try {
    const [rows] = await pool.execute(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'PENDING' THEN 1 END) as pending,
        COUNT(CASE WHEN status = 'APPROVED' THEN 1 END) as approved,
        COUNT(CASE WHEN status = 'REJECTED' THEN 1 END) as rejected
      FROM flags
    `);
    
    res.json(rows[0]);
  } catch (error) {
    console.error('Flags count error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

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

// Start server
const PORT = process.env.PORT || config.server.port || 8080;
app.listen(PORT, () => {
  console.log(`🚀 FraudOut Backend running on port ${PORT}`);
  console.log(`📊 Environment: ${config.envName}`);
  console.log(`🔗 CORS enabled for: ${config.server.origin}`);
});
