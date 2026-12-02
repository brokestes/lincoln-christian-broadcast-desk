import pg from 'pg';
import { readFileSync } from 'node:fs';
const { Pool } = pg;
let pool;
export function getPool() {
  if (!pool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL is not set');
    const ssl = process.env.PGSSL === 'require' ? { rejectUnauthorized: false } : undefined;
    pool = new Pool({ connectionString: url, max: 5, ssl });
  }
  return pool;
}
export async function migrate() {
  const sql = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
  await getPool().query(sql);
}
export async function closePool() { if (pool) { await pool.end(); pool = null; } }
