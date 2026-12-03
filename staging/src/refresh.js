// Safe refresh of the desk's public feed files from the public GitHub repository's main branch.
// Server-side only, read-only, no credentials. Browsers never contact GitHub.
// Each file is fetched, validated, compared with what is already stored by its own source
// timestamp, and only imported when it is strictly newer and sane. Anything else is recorded
// and the stored data is kept. Hand-entered data is never touched (import only writes imported tables).
import { readFileSync, writeFileSync, mkdtempSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { getPool } from './db.js';
import { importFeeds } from './import.js';

const REPO = 'brokestes/lincoln-christian-broadcast-desk';
const maxBytes = 15 * 1024 * 1024;
const FEED_FILES = ['schedule-feed.json', 'football-feed.json', 'weekly-highlights.json', 'third-party-feed.json', 'schedule-overrides.json'];
const BASELINE = [...FEED_FILES, 'basketball-data.js', 'broadcast-data.js', 'school-history.js'];
const LOCK_KEY = 7340001;

export const rawBase = () => process.env.REFRESH_RAW_BASE || `https://raw.githubusercontent.com/${REPO}/main/`;
export const apiBase = () => process.env.REFRESH_API_BASE || `https://api.github.com/repos/${REPO}/`;

export const feedTimestamp = (j) => {
  const t = j && (j.generatedAt || j.checkedAt);
  return t && !Number.isNaN(Date.parse(t)) ? new Date(t) : null;
};
const sha256 = (b) => createHash('sha256').update(b).digest('hex');
const isDate = (s) => typeof s === 'string' && /^20\d{2}-\d{2}-\d{2}$/.test(s);
const count = (a) => (Array.isArray(a) ? a.length : 0);

// Structural checks per file. Returns a reason string when the file must be rejected.
export function validateFeed(file, j, stored) {
  if (!j || typeof j !== 'object' || Array.isArray(j)) return 'not a JSON object';
  if (file === 'schedule-feed.json') {
    if (!j.sports || typeof j.sports !== 'object') return 'missing sports';
    for (const [sport, b] of Object.entries(j.sports)) {
      if (!Array.isArray(b.events)) return `${sport}: events missing`;
      const ids = new Set();
      for (const e of b.events) {
        if (!e || typeof e.id !== 'string' || typeof e.opponent !== 'string' || !isDate(e.date)) return `${sport}: malformed event`;
        if (ids.has(e.id)) return `${sport}: duplicate event id`;
        ids.add(e.id);
      }
      const prev = stored?.sports?.[sport];
      if (prev && count(prev.events) > 0 && b.events.length === 0) return `${sport}: would replace ${prev.events.length} games with none`;
    }
    for (const sport of Object.keys(stored?.sports || {})) if (!j.sports[sport]) return `${sport}: sport dropped from feed`;
  } else if (file === 'football-feed.json') {
    if (!j.teams || typeof j.teams !== 'object' || !j.officialSchedule || !Array.isArray(j.officialSchedule.events)) return 'missing teams or officialSchedule';
    if (stored?.teams && Object.keys(j.teams).length < Object.keys(stored.teams).length) return 'fewer teams than stored data';
  } else if (file === 'weekly-highlights.json') {
    if (!Array.isArray(j.entries)) return 'missing entries';
    if (j.entries.some((e) => !e || !isDate(e.gameDate) || typeof e.opponent !== 'string' || !e.sport)) return 'malformed research entry';
    if (stored && count(j.entries) < count(stored.entries)) return 'fewer research entries than stored data';
  } else if (file === 'third-party-feed.json') {
    if (!j.teams || typeof j.teams !== 'object') return 'missing teams';
  } else if (file === 'schedule-overrides.json') {
    if (!Array.isArray(j.entries)) return 'missing entries';
    if (j.entries.some((e) => !e || !e.sport || !isDate(e.date) || !e.opponent)) return 'malformed override entry';
  }
  return null;
}

async function get(url, fetchImpl) {
  const r = await fetchImpl(url, { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'LincolnDeskStaging/1.0 (public feed refresh)', Accept: '*/*' } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length > maxBytes) throw new Error('response too large');
  return buf;
}

const gitBlobSha = (buf) => createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');

async function checkDrift(root, fetchImpl) {
  const tree = JSON.parse((await get(`${apiBase()}git/trees/main?recursive=1`, fetchImpl)).toString('utf8'));
  const differs = [], missing = [];
  for (const t of tree.tree || []) {
    if (t.type !== 'blob' || !/\.(html|js|mjs|css)$/.test(t.path) || /^(staging|assistant)\//.test(t.path)) continue;
    const p = join(root, t.path);
    if (!existsSync(p)) { missing.push(t.path); continue; }
    if (gitBlobSha(readFileSync(p)) !== t.sha) differs.push(t.path);
  }
  return { differs: differs.slice(0, 40), missing: missing.slice(0, 40), checkedAt: new Date().toISOString(), truncated: !!tree.truncated };
}

async function latestStored(pool, file) {
  const r = await pool.query('SELECT data, generated_at, sha256 FROM feed_snapshots WHERE file=$1 ORDER BY generated_at DESC NULLS LAST, imported_at DESC LIMIT 1', [file]);
  return r.rows[0] || null;
}

export async function refreshFromPublic({ root, trigger = 'manual', actor = 'refresh', fetchImpl = fetch, pool = getPool() }) {
  const lock = await pool.connect();
  let runId = null, tmp = null;
  try {
    const got = (await lock.query('SELECT pg_try_advisory_lock($1) AS ok', [LOCK_KEY])).rows[0].ok;
    if (!got) return { status: 'busy', message: 'A refresh is already running' };
    runId = (await pool.query("INSERT INTO refresh_runs (trigger, status) VALUES ($1,'running') RETURNING id", [trigger])).rows[0].id;
    const files = {};
    const accepted = {};
    let commit = null, commitAt = null, drift = null, allFailed = true;
    try {
      const c = JSON.parse((await get(`${apiBase()}commits/main`, fetchImpl)).toString('utf8'));
      commit = typeof c.sha === 'string' ? c.sha.slice(0, 40) : null;
      commitAt = c.commit?.committer?.date && !Number.isNaN(Date.parse(c.commit.committer.date)) ? c.commit.committer.date : null;
    } catch { /* commit info is informational only */ }
    for (const file of FEED_FILES) {
      const info = (files[file] = { outcome: null });
      try {
        const buf = await get(rawBase() + file, fetchImpl);
        allFailed = false;
        let json; try { json = JSON.parse(buf.toString('utf8')); } catch { info.outcome = 'rejected'; info.reason = 'invalid JSON'; continue; }
        const sha = sha256(buf), ts = feedTimestamp(json), stored = await latestStored(pool, file);
        info.sha = sha.slice(0, 12); info.remoteTimestamp = ts; info.storedTimestamp = stored?.generated_at || null;
        const known = (await pool.query('SELECT 1 FROM feed_snapshots WHERE file=$1 AND sha256=$2', [file, sha])).rowCount > 0;
        if (known) { info.outcome = 'unchanged'; continue; }
        if (ts && ts.getTime() > Date.now() + 3600e3) { info.outcome = 'rejected'; info.reason = 'timestamp is in the future'; continue; }
        if (ts && stored?.generated_at) {
          if (ts < stored.generated_at) { info.outcome = 'older'; info.reason = 'source timestamp is older than stored data; kept stored'; continue; }
          if (ts.getTime() === stored.generated_at.getTime()) { info.outcome = 'conflict'; info.reason = 'same source timestamp but different content; kept stored'; continue; }
        }
        if (!ts && FEED_FILES.slice(0, 4).includes(file)) { info.outcome = 'rejected'; info.reason = 'no source timestamp'; continue; }
        const bad = validateFeed(file, json, stored?.data);
        if (bad) { info.outcome = 'rejected'; info.reason = bad; continue; }
        info.outcome = 'accepted'; accepted[file] = buf;
      } catch (e) { info.outcome = 'fetch-failed'; info.reason = String(e.message).slice(0, 200); }
    }
    try { drift = await checkDrift(root, fetchImpl); } catch (e) { drift = { error: String(e.message).slice(0, 200) }; }
    let summary = null, status;
    if (Object.keys(accepted).length) {
      tmp = mkdtempSync(join(tmpdir(), 'refresh-'));
      for (const f of BASELINE) if (existsSync(join(root, f))) writeFileSync(join(tmp, f), readFileSync(join(root, f)));
      for (const [f, buf] of Object.entries(accepted)) writeFileSync(join(tmp, f), buf);
      summary = await importFeeds(pool, tmp, actor);
    }
    const outs = Object.values(files).map((f) => f.outcome);
    if (allFailed) status = 'failed';
    else if (outs.some((o) => ['rejected', 'fetch-failed', 'conflict'].includes(o))) status = 'partial';
    else status = outs.includes('accepted') ? 'updated' : 'unchanged';
    await pool.query('UPDATE refresh_runs SET finished_at=now(), status=$2, source_commit=$3, source_commit_at=$4, files=$5, drift=$6, import_summary=$7 WHERE id=$1',
      [runId, status, commit, commitAt, files, drift, summary]);
    await pool.query('INSERT INTO audit_log (actor, action, detail) VALUES ($1,$2,$3)', [actor, 'refresh', { runId, status, trigger }]);
    return { id: runId, status, sourceCommit: commit, files, drift, import: summary };
  } catch (err) {
    if (runId) await pool.query("UPDATE refresh_runs SET finished_at=now(), status='failed', error=$2 WHERE id=$1", [runId, String(err.message).slice(0, 300)]).catch(() => {});
    throw err;
  } finally {
    if (tmp) rmSync(tmp, { recursive: true, force: true });
    await lock.query('SELECT pg_advisory_unlock($1)', [LOCK_KEY]).catch(() => {});
    lock.release();
  }
}

export async function recentRuns(limit = 10) {
  return (await getPool().query('SELECT id, started_at, finished_at, trigger, status, source_commit, source_commit_at, files, drift, error FROM refresh_runs ORDER BY id DESC LIMIT $1', [limit])).rows;
}

export function startScheduler(root) {
  const min = Number(process.env.REFRESH_INTERVAL_MIN ?? 180);
  if (!(min >= 15)) return null; // 0 or unset-invalid disables; floor protects GitHub from hammering
  const run = () => refreshFromPublic({ root, trigger: 'schedule', actor: 'scheduler' }).then((r) => console.log('scheduled refresh', r.status), (e) => console.error('scheduled refresh failed', e.message));
  const first = setTimeout(run, 60e3); first.unref();
  const t = setInterval(run, min * 60e3); t.unref();
  return t;
}

const FEED_STALE_HOURS = { 'schedule-feed.json': 12, 'football-feed.json': 8 * 24, 'weekly-highlights.json': 8 * 24, 'third-party-feed.json': 14 * 24, 'schedule-overrides.json': null };
export async function feedStatus(now = new Date()) {
  const out = [];
  for (const file of FEED_FILES) {
    const r = await latestStored(getPool(), file);
    const ts = r?.generated_at || feedTimestamp(r?.data);
    const limit = FEED_STALE_HOURS[file];
    const hrs = ts ? Math.floor((now - ts) / 36e5) : null;
    const labels = [];
    if (!r) labels.push('missing: nothing imported');
    else if (!ts) labels.push('no source timestamp');
    else if (limit && hrs > limit) labels.push(`stale: source generated ${hrs} hours ago (expected within ${limit})`);
    out.push({ file, sourceTimestamp: ts, ageHours: hrs, sha: r?.sha256?.slice(0, 12) || null, labels });
  }
  return out;
}
