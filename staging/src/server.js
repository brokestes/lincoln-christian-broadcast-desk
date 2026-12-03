import http from 'node:http';
import { simulateAssistant } from './assistant-simulation.js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { getPool, migrate } from './db.js';
import { hashPassword, verifyPassword, passwordProblem, sha, newToken, safeEqual, allowedEmails } from './auth.js';
import { importFeeds } from './import.js';
import { deskFile, DESK_CSP } from './desk.js';
import { refreshFromPublic, recentRuns, startScheduler } from './refresh.js';
import { feedStatus } from './refresh.js';
import { listOverrides, putOverride, removeOverride, coverage, ValidationError } from './overrides.js';

const FEED_ROOT = process.env.FEED_ROOT || fileURLToPath(new URL('../../', import.meta.url));
const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
const SESSION_HOURS = 12;
const MANUAL_FIELDS = ['date', 'time', 'opponent', 'site', 'venue', 'result', 'status', 'kind', 'district', 'notes'];
const SPORTS = ['football', 'boys-basketball', 'girls-basketball'];
const PUBLIC_ASSETS = { '/_staging/login.js': ['login.js', 'text/javascript'], '/_staging/staging.css': ['staging.css', 'text/css'] };
const PROTECTED_ASSETS = { '/_staging/call-sheet.js': ['call-sheet.js', 'text/javascript'], '/_staging/booth-layout.js': ['booth-layout.js', 'text/javascript'], '/_staging/booth-layout.css': ['booth-layout.css', 'text/css'], '/_staging/assistant.js': ['assistant.js', 'text/javascript'], '/_staging/data.html': ['data.html', 'text/html; charset=utf-8'], '/_staging/data.js': ['data.js', 'text/javascript'], '/_staging/notes.html': ['notes.html', 'text/html; charset=utf-8'], '/_staging/notes.js': ['notes.js', 'text/javascript'], '/_staging/banner.js': ['banner.js', 'text/javascript'] };
const assetCache = {};

class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }

function send(res, status, body, headers = {}) {
  const isObj = typeof body === 'object' && !Buffer.isBuffer(body);
  res.writeHead(status, {
    'content-type': isObj ? 'application/json' : 'text/plain',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'x-frame-options': 'DENY',
    'referrer-policy': 'no-referrer',
    'x-robots-tag': 'noindex, nofollow',
    'content-security-policy': "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    ...headers,
  });
  res.end(isObj ? JSON.stringify(body) : body);
}
async function readJson(req) {
  let size = 0; const chunks = [];
  for await (const c of req) { size += c.length; if (size > 256 * 1024) throw new HttpError(413, 'Too large'); chunks.push(c); }
  if (!chunks.length) return {};
  if (!String(req.headers['content-type'] || '').startsWith('application/json')) throw new HttpError(415, 'JSON required');
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw new HttpError(400, 'Bad JSON'); }
}
function cookies(req) {
  const out = {};
  for (const p of String(req.headers.cookie || '').split(';')) { const i = p.indexOf('='); if (i > 0) out[p.slice(0, i).trim()] = p.slice(i + 1).trim(); }
  return out;
}
const isHttps = (req) => req.headers['x-forwarded-proto'] === 'https' || process.env.COOKIE_SECURE === '1';
function sameOrigin(req) {
  const o = req.headers.origin; if (!o) return true;
  try { return new URL(o).host === req.headers.host; } catch { return false; }
}

async function getSession(req) {
  const t = cookies(req).desk_session; if (!t) return null;
  const r = await getPool().query(
    `SELECT s.csrf, u.id, u.email FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now()`, [sha(t)]);
  const row = r.rows[0];
  if (!row || !allowedEmails().includes(row.email)) return null; // allowlist is re-checked on every request
  return row;
}
async function audit(actor, action, detail) {
  await getPool().query('INSERT INTO audit_log (actor, action, detail) VALUES ($1,$2,$3)', [actor, action, detail ?? null]);
}

const effective = (g, overrides = []) => ({
  id: g.id, origin: g.origin, sport: g.sport, season: g.season, version: g.version,
  source: g.source, sourceId: g.source_id, sourceFile: g.source_file, sourceCheckedAt: g.source_checked_at,
  game: { ...(g.feed_data || {}), ...(g.manual_data || {}) },
  feed: g.feed_data, manual: g.manual_data, manualUpdatedBy: g.manual_updated_by, manualUpdatedAt: g.manual_updated_at,
  overrides,
});
function cleanManual(input) {
  const out = {};
  for (const [k, v] of Object.entries(input || {})) {
    if (!MANUAL_FIELDS.includes(k)) throw new HttpError(400, `Unknown field: ${k}`);
    if (v === null) { out[k] = null; continue; }
    if (k === 'district') { if (typeof v !== 'boolean') throw new HttpError(400, 'district must be boolean'); out[k] = v; continue; }
    if (typeof v !== 'string' || v.length > 2000) throw new HttpError(400, `Invalid ${k}`);
    if (k === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new HttpError(400, 'date must be YYYY-MM-DD');
    if (k === 'time' && v && !/^\d{2}:\d{2}$/.test(v)) throw new HttpError(400, 'time must be HH:MM');
    out[k] = v;
  }
  return out;
}
function validSeason(s) { return typeof s === 'string' && /^\d{4}-\d{2}$/.test(s); }

const loginAttempts = new Map(); // ip -> [timestamps]
function ipThrottle(ip) {
  const now = Date.now(); const a = (loginAttempts.get(ip) || []).filter((t) => now - t < 600000);
  a.push(now); loginAttempts.set(ip, a); return a.length > Number(process.env.LOGIN_IP_LIMIT || 20);
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://x');
  const path = url.pathname;
  if (req.method === 'GET' && path === '/healthz') { await getPool().query('SELECT 1'); return send(res, 200, { ok: true }); }
  const asset = (f) => (assetCache[f] ||= readFileSync(PUBLIC + f));
  if (req.method === 'GET' && PUBLIC_ASSETS[path]) { // login shell assets: contain no data
    const [f, type] = PUBLIC_ASSETS[path];
    return send(res, 200, asset(f), { 'content-type': type });
  }
  if (!path.startsWith('/api/')) {
    // Every page, script, stylesheet, image and feed file of the desk is served only to a signed-in session.
    if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'Method not allowed');
    const sess = await getSession(req);
    if (!sess) {
      const isPage = path === '/' || path.endsWith('.html');
      if (!isPage) throw new HttpError(401, 'Authentication required');
      return send(res, path === '/' ? 200 : 401, asset('login.html'), { 'content-type': 'text/html; charset=utf-8' });
    }
    if (PROTECTED_ASSETS[path]) { const [f, type] = PROTECTED_ASSETS[path]; return send(res, 200, asset(f), { 'content-type': type, 'content-security-policy': DESK_CSP }); }
    const d = await deskFile(path, FEED_ROOT);
    if (!d) throw new HttpError(404, 'Not found');
    return send(res, 200, d.body, { 'content-type': d.type, 'x-data-source': d.source, 'content-security-policy': DESK_CSP });
  }
  const mutating = req.method !== 'GET' && req.method !== 'HEAD';
  if (mutating && !sameOrigin(req)) throw new HttpError(403, 'Bad origin');
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',').pop().trim();

  if (req.method === 'POST' && (path === '/api/login' || path === '/api/setup')) {
    if (ipThrottle(ip)) throw new HttpError(429, 'Too many attempts');
    const b = await readJson(req);
    const email = String(b.email || '').trim().toLowerCase();
    const pw = String(b.password || '');
    const fail = () => send(res, 401, { error: 'Invalid credentials' });
    const pool = getPool();
    if (!allowedEmails().includes(email)) { await verifyPassword(pw, null); return fail(); }
    const u = (await pool.query('SELECT * FROM users WHERE email=$1', [email])).rows[0];
    if (!u) return fail();
    if (u.locked_until && u.locked_until > new Date()) throw new HttpError(429, 'Account temporarily locked');
    if (path === '/api/setup') {
      const tok = process.env.SETUP_TOKEN;
      const problem = passwordProblem(pw);
      if (!tok || u.password_hash || !safeEqual(b.setupToken || '', tok)) { await verifyPassword(pw, null); return fail(); }
      if (problem) throw new HttpError(400, problem);
      const r = await pool.query('UPDATE users SET password_hash=$1, password_set_at=now() WHERE id=$2 AND password_hash IS NULL', [await hashPassword(pw), u.id]);
      if (!r.rowCount) return fail();
      await audit(email, 'password-set');
    } else {
      const ok = await verifyPassword(pw, u.password_hash);
      if (!ok) {
        await pool.query(`UPDATE users SET
          locked_until = CASE WHEN failed_logins + 1 >= 5 THEN now() + interval '15 minutes' ELSE locked_until END,
          failed_logins = CASE WHEN failed_logins + 1 >= 5 THEN 0 ELSE failed_logins + 1 END WHERE id=$1`, [u.id]);
        await audit(email, 'login-failed');
        return fail();
      }
      await pool.query('UPDATE users SET failed_logins=0, locked_until=NULL WHERE id=$1', [u.id]);
    }
    const token = newToken(); const csrf = newToken();
    await pool.query('DELETE FROM sessions WHERE expires_at < now()');
    await pool.query('INSERT INTO sessions (token_hash, user_id, csrf, expires_at) VALUES ($1,$2,$3, now() + $4::int * interval \'1 hour\')', [sha(token), u.id, csrf, SESSION_HOURS]);
    await audit(email, 'login');
    return send(res, 200, { email, csrf }, {
      'set-cookie': `desk_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_HOURS * 3600}${isHttps(req) ? '; Secure' : ''}`,
    });
  }

  // Everything below requires a valid session.
  const sess = await getSession(req);
  if (!sess) throw new HttpError(401, 'Authentication required');
  if (mutating && !safeEqual(req.headers['x-csrf-token'] || '', sess.csrf)) throw new HttpError(403, 'Bad CSRF token');
  const pool = getPool();

  if (req.method === 'GET' && path === '/api/me') return send(res, 200, { email: sess.email, csrf: sess.csrf, assistant: { enabled: false } });
  if (req.method === 'POST' && path === '/api/logout') {
    await pool.query('DELETE FROM sessions WHERE token_hash=$1', [sha(cookies(req).desk_session)]);
    return send(res, 200, { ok: true }, { 'set-cookie': 'desk_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0' });
  }
  if (path === '/api/assistant' && req.method === 'POST') {
    try { return send(res, 200, simulateAssistant(await readJson(req))); }
    catch (e) { throw new HttpError(400, e.message); }
  }
  if (path === '/api/assistant') return send(res, 405, { error: 'Use POST.' });

  if (req.method === 'GET' && path === '/api/games') {
    const sport = url.searchParams.get('sport'), season = url.searchParams.get('season');
    const rows = (await pool.query('SELECT * FROM games WHERE ($1::text IS NULL OR sport=$1) AND ($2::text IS NULL OR season=$2) ORDER BY season, sport, COALESCE(manual_data->>\'date\', feed_data->>\'date\')', [sport, season])).rows;
    const ovs = (await pool.query('SELECT * FROM schedule_overrides')).rows;
    const out = rows.map((g) => {
      const e = effective(g);
      e.overrides = ovs.filter((o) => o.sport === g.sport && o.season === g.season && o.game_date.toISOString().slice(0, 10) === e.game.date).map((o) => o.payload);
      return e;
    });
    return send(res, 200, { games: out });
  }
  if (req.method === 'POST' && path === '/api/games') {
    const b = await readJson(req);
    if (!SPORTS.includes(b.sport) || !validSeason(b.season)) throw new HttpError(400, 'sport and season (e.g. 2026-27) required');
    const m = cleanManual(b.fields);
    if (!m.opponent || !m.date) throw new HttpError(400, 'opponent and date required');
    const r = await pool.query(`INSERT INTO games (origin, sport, season, source, manual_data, manual_updated_by, manual_updated_at)
      VALUES ('manual',$1,$2,'manual entry',$3,$4,now()) RETURNING *`, [b.sport, b.season, m, sess.email]);
    await pool.query('INSERT INTO game_revisions (game_id, version, manual_data, actor) VALUES ($1,1,$2,$3)', [r.rows[0].id, m, sess.email]);
    await audit(sess.email, 'game-create', { id: r.rows[0].id });
    return send(res, 201, effective(r.rows[0]));
  }
  let m;
  if ((m = path.match(/^\/api\/games\/(\d+)$/)) && req.method === 'PATCH') {
    const b = await readJson(req);
    if (!Number.isInteger(b.version)) throw new HttpError(400, 'version required');
    const patch = cleanManual(b.fields);
    const cur = (await pool.query('SELECT * FROM games WHERE id=$1', [m[1]])).rows[0];
    if (!cur) throw new HttpError(404, 'Not found');
    const merged = { ...cur.manual_data };
    for (const [k, v] of Object.entries(patch)) { if (v === null) delete merged[k]; else merged[k] = v; }
    // optimistic concurrency: stale versions are rejected, never silently overwritten
    const r = await pool.query(`UPDATE games SET manual_data=$1, manual_updated_by=$2, manual_updated_at=now(), version=version+1, updated_at=now()
      WHERE id=$3 AND version=$4 RETURNING *`, [merged, sess.email, m[1], b.version]);
    if (!r.rowCount) throw new HttpError(409, 'Stale version; reload and retry');
    await pool.query('INSERT INTO game_revisions (game_id, version, manual_data, actor) VALUES ($1,$2,$3,$4)', [m[1], r.rows[0].version, merged, sess.email]);
    await audit(sess.email, 'game-edit', { id: +m[1], fields: Object.keys(patch) });
    return send(res, 200, effective(r.rows[0]));
  }
  if (req.method === 'GET' && path === '/api/coverage') return send(res, 200, { coverage: await coverage(), feeds: await feedStatus(), note: 'Counts and ages come from imported source files; nothing is estimated.' });
  if (req.method === 'GET' && path === '/api/records') {
    const q = url.searchParams;
    const rows = (await pool.query(`SELECT id, dataset, sport, season, team, key, game_date, opponent, source, source_file, source_checked_at, status
      FROM data_records WHERE ($1::text IS NULL OR dataset=$1) AND ($2::text IS NULL OR sport=$2) ORDER BY dataset, sport, team, game_date, key LIMIT 500`, [q.get('dataset'), q.get('sport')])).rows;
    return send(res, 200, { records: rows });
  }
  if (req.method === 'GET' && path === '/api/overrides') return send(res, 200, { overrides: await listOverrides(url.searchParams.get('dataset')) });
  if (req.method === 'PUT' && path === '/api/overrides') {
    const row = await putOverride(sess.email, await readJson(req));
    await audit(sess.email, 'override-put', { id: row.id, dataset: row.dataset, version: row.version });
    return send(res, row.version === 1 ? 201 : 200, row);
  }
  if ((m = path.match(/^\/api\/overrides\/(\d+)$/)) && req.method === 'DELETE') {
    const row = await removeOverride(sess.email, m[1], Number(url.searchParams.get('version')));
    await audit(sess.email, 'override-delete', { id: row.id });
    return send(res, 200, row);
  }
  if (req.method === 'POST' && path === '/api/import') {
    const s = await importFeeds(pool, FEED_ROOT, sess.email);
    return send(res, 200, s);
  }
  if (req.method === 'POST' && path === '/api/refresh') {
    const r = await refreshFromPublic({ root: FEED_ROOT, trigger: 'manual', actor: sess.email });
    return send(res, r.status === 'busy' ? 409 : 200, r);
  }
  if (req.method === 'GET' && path === '/api/refresh/status') return send(res, 200, { runs: await recentRuns(10), intervalMinutes: Number(process.env.REFRESH_INTERVAL_MIN ?? 180) });
  throw new HttpError(404, 'Not found');
}

export function createServer() {
  return http.createServer((req, res) => {
    handle(req, res).catch((err) => {
      if (err instanceof HttpError || err instanceof ValidationError) return send(res, err.status, { error: err.message });
      console.error('error', err.message);
      send(res, 500, { error: 'Server error' });
    });
  });
}

export async function seedUsers() {
  for (const e of allowedEmails()) await getPool().query('INSERT INTO users (email) VALUES ($1) ON CONFLICT DO NOTHING', [e]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await migrate();
  await seedUsers();
  try { console.log('boot import', JSON.stringify((await importFeeds(getPool(), FEED_ROOT, 'boot')).games)); } catch (e) { console.error('boot import failed', e.message); }
  if (!allowedEmails().length) console.warn('AUTHORIZED_EMAILS is empty: nobody can sign in.');
  const port = Number(process.env.PORT || 8080);
  createServer().listen(port, '0.0.0.0', () => console.log(`staging desk listening on ${port}`));
  startScheduler(FEED_ROOT);
}
