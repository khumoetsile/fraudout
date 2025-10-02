import fs from 'fs';
import path from 'path';
import { pool } from './db';

export async function runSchemaIfNeeded(): Promise<void> {
  const [rows] = await pool.query("SHOW DATABASES LIKE 'fraudout'");
  // @ts-ignore
  const exists = Array.isArray(rows) && rows.length > 0;
  if (exists) return;
  const schemaPath = path.resolve(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  const statements = sql
    .split(/;\s*\n/)
    .map((s) => s.trim())
    .filter((s) => s.length);
  for (const stmt of statements) {
    // eslint-disable-next-line no-await-in-loop
    await pool.query(stmt);
  }
}

