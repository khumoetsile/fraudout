import { Router } from 'express';
import { requireApproved, requireJwt } from '../middlewares/jwt';
import { requireAdmin } from '../middlewares/role';
import { pool } from '../db';
import { upload } from '../flags/upload';
import { uploadsDirAbs } from '../config';
import axios from 'axios';
import fs from 'fs';
import path from 'path';

export const comparisonsRouter = Router();
export const adminComparisonsRouter = Router();

async function ensureTable() {
  await pool.query(`CREATE TABLE IF NOT EXISTS comparisons (
    id INT PRIMARY KEY AUTO_INCREMENT,
    category VARCHAR(100) NOT NULL,
    title VARCHAR(255) NOT NULL,
    fake_image_path VARCHAR(255) NOT NULL,
    real_image_path VARCHAR(255) NOT NULL,
    notes TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);
}

// Public list for approved users
comparisonsRouter.get('/', requireJwt, requireApproved, async (req, res) => {
  await ensureTable();
  const category = (req.query.category as string) || undefined;
  const sql = category ?
    `SELECT id, category, title, fake_image_path as fakeImagePath, real_image_path as realImagePath, notes, created_at as createdAt
     FROM comparisons WHERE category=? ORDER BY created_at DESC` :
    `SELECT id, category, title, fake_image_path as fakeImagePath, real_image_path as realImagePath, notes, created_at as createdAt
     FROM comparisons ORDER BY created_at DESC`;
  const params = category ? [category] : [];
  const [rows] = await pool.query(sql, params);
  res.json({ items: rows });
});

// Admin create
adminComparisonsRouter.post('/', requireJwt, requireAdmin, upload.fields([
  { name: 'fake', maxCount: 1 },
  { name: 'real', maxCount: 1 }
]), async (req, res) => {
  await ensureTable();
  const { category, title, notes, fakeUrl, realUrl } = req.body || {};
  let fake = (req.files as any)?.fake?.[0]?.filename as string | undefined;
  let real = (req.files as any)?.real?.[0]?.filename as string | undefined;

  async function downloadToUploads(url: string): Promise<string> {
    const referer = (() => { try { return new URL(url).origin; } catch { return undefined; } })();
    const response = await axios.get(url, {
      responseType: 'stream',
      validateStatus: () => true,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123 Safari/537.36',
        ...(referer ? { Referer: referer } : {})
      }
    });
    if (response.status >= 400) throw new Error(`Failed to fetch ${url}`);
    let ext = (response.headers['content-type'] || '').includes('png') ? '.png' : '';
    if (!ext) {
      try {
        const p = new URL(url).pathname.toLowerCase();
        if (p.endsWith('.png')) ext = '.png';
        else if (p.endsWith('.jpg') || p.endsWith('.jpeg')) ext = '.jpg';
      } catch {}
    }
    if (!ext) ext = '.jpg';
    const name = `${Date.now()}_${Math.round(Math.random()*1e9)}${ext}`;
    const dest = path.join(uploadsDirAbs, name);
    await new Promise<void>((resolve, reject) => {
      const stream = fs.createWriteStream(dest);
      (response.data as fs.ReadStream).pipe(stream);
      stream.on('finish', () => resolve());
      stream.on('error', reject);
    });
    return name;
  }

  try {
    if (!fake && fakeUrl) fake = await downloadToUploads(fakeUrl);
    if (!real && realUrl) real = await downloadToUploads(realUrl);
  } catch (e) {
    return res.status(400).json({ error: 'Failed to download remote images' });
  }

  if (!category || !title || !fake || !real) return res.status(400).json({ error: 'Missing fields' });
  await pool.query(
    `INSERT INTO comparisons (category, title, fake_image_path, real_image_path, notes) VALUES (?,?,?,?,?)`,
    [category, title, fake, real, notes || null]
  );
  res.status(201).json({ ok: true });
});

// Admin list
adminComparisonsRouter.get('/', requireJwt, requireAdmin, async (_req, res) => {
  await ensureTable();
  const [rows] = await pool.query(
    `SELECT id, category, title, fake_image_path as fakeImagePath, real_image_path as realImagePath, notes, created_at as createdAt
     FROM comparisons ORDER BY created_at DESC`
  );
  res.json({ items: rows });
});

// Admin delete
adminComparisonsRouter.delete('/:id', requireJwt, requireAdmin, async (req, res) => {
  await ensureTable();
  const id = Number(req.params.id);
  await pool.query(`DELETE FROM comparisons WHERE id=?`, [id]);
  res.json({ ok: true });
});

// Admin fix - re-download URLs to local files
adminComparisonsRouter.post('/fix/:id', requireJwt, requireAdmin, async (req, res) => {
  await ensureTable();
  const id = Number(req.params.id);
  
  async function downloadToUploads(url: string): Promise<string> {
    const referer = (() => { try { return new URL(url).origin; } catch { return undefined; } })();
    const response = await axios.get(url, {
      responseType: 'stream',
      validateStatus: () => true,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123 Safari/537.36',
        ...(referer ? { Referer: referer } : {})
      }
    });
    if (response.status >= 400) throw new Error(`Failed to fetch ${url}`);
    let ext = (response.headers['content-type'] || '').includes('png') ? '.png' : '';
    if (!ext) {
      try {
        const p = new URL(url).pathname.toLowerCase();
        if (p.endsWith('.png')) ext = '.png';
        else if (p.endsWith('.jpg') || p.endsWith('.jpeg')) ext = '.jpg';
      } catch {}
    }
    if (!ext) ext = '.jpg';
    const filename = `${Date.now()}-${Math.floor(Math.random() * 1000000000)}${ext}`;
    const filepath = path.join(uploadsDirAbs, filename);
    const writer = fs.createWriteStream(filepath);
    response.data.pipe(writer);
    return new Promise((resolve, reject) => {
      writer.on('finish', () => resolve(filename));
      writer.on('error', reject);
    });
  }
  
  try {
    const [rows] = await pool.query('SELECT * FROM comparisons WHERE id=?', [id]) as any;
    if (!rows || rows.length === 0) return res.status(404).json({ error: 'Comparison not found' });
    
    const comparison = rows[0];
    let fakePath = comparison.fake_image_path;
    let realPath = comparison.real_image_path;
    
    // Download fake image if it's a URL
    if (fakePath.startsWith('http')) {
      fakePath = await downloadToUploads(fakePath);
    }
    
    // Download real image if it's a URL
    if (realPath.startsWith('http')) {
      realPath = await downloadToUploads(realPath);
    }
    
    // Update database with local paths
    await pool.query(
      'UPDATE comparisons SET fake_image_path=?, real_image_path=? WHERE id=?',
      [fakePath, realPath, id]
    );
    
    res.json({ success: true, fakePath, realPath });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});


