// Serves the REAL desk (original files from the repo root) behind authentication.
// Original files are never modified on disk; public GitHub feed URLs are rewritten
// to same-origin, authenticated paths at serve time.
import { readFileSync, existsSync } from 'node:fs';
import { getPool } from './db.js';
import { overlayFootballFeed, overlayWeekly, basketballOverlayScript } from './overrides.js';

const GH = 'https://raw.githubusercontent.com/brokestes/lincoln-christian-broadcast-desk/main/';
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', png: 'image/png', gif: 'image/gif' };
const FEEDS = new Set(['football-feed.json', 'schedule-feed.json', 'third-party-feed.json', 'schedule-overrides.json', 'weekly-highlights.json']);
const NAME = /^[A-Za-z0-9_-]+\.(html|js|css|png|gif|json)$/;
const INDEX = '<link rel="stylesheet" href="/_staging/booth-layout.css"><script src="/_staging/banner.js"></script><script src="/_staging/assistant.js"></script><script src="/_staging/booth-layout.js"></script><script src="/_staging/call-sheet.js"></script>';

export const DESK_CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; " +
  "connect-src 'self' https://turbostatslive.com https://www.turbostatslive.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";

async function latestSnapshot(file) {
  const r = await getPool().query('SELECT data FROM feed_snapshots WHERE file=$1 ORDER BY generated_at DESC NULLS LAST, imported_at DESC LIMIT 1', [file]);
  return r.rows[0]?.data || null;
}
const okEvent = (e) => e && typeof e.id === 'string' && typeof e.opponent === 'string' && /^20\d{2}-\d{2}-\d{2}$/.test(e.date) && (!e.time || /^([01]\d|2[0-3]):[0-5]\d$/.test(e.time));

// Overlay hand-entered values onto feed events; feed rows in Postgres stay untouched.
async function overlay(file, data) {
  const games = (await getPool().query("SELECT * FROM games WHERE manual_data <> '{}'::jsonb")).rows;
  if (!games.length) return data;
  const apply = (events, sport, season) => {
    for (let i = 0; i < events.length; i++) {
      const g = games.find((x) => x.origin === 'feed' && x.sport === sport && x.season === season && x.source_id === String(events[i].sourceId));
      if (!g) continue;
      const merged = { ...events[i], ...g.manual_data, handEdited: true };
      if (okEvent(merged)) events[i] = merged;
    }
  };
  if (file === 'schedule-feed.json') {
    for (const [sport, blk] of Object.entries(data.sports || {})) {
      apply(blk.events || [], sport, blk.season);
      for (const g of games.filter((x) => x.origin === 'manual' && x.sport === sport && x.season === blk.season)) {
        const e = { id: `manual-${g.id}`, sport, kind: 'Game', status: 'scheduled', site: '', venue: '', time: '', district: false, result: '', ...g.manual_data, handEdited: true, manualEntry: true };
        if (okEvent(e) && !(blk.events || []).some((x) => x.id === e.id)) blk.events.push(e);
      }
    }
  } else if (file === 'football-feed.json' && data.officialSchedule) {
    apply(data.officialSchedule.events || [], 'football', data.officialSchedule.season);
  }
  return data;
}

export function rewrite(text) { return text.split(GH).join('/'); }

// Returns {status, type, body, source} or null if the path is not a desk file.
export async function deskFile(path, root) {
  const name = path === '/' ? 'index.html' : path.slice(1);
  if (!NAME.test(name)) return null;
  const ext = name.split('.').pop();
  if (FEEDS.has(name)) {
    let data = null, source = 'postgres-snapshot';
    try { data = await latestSnapshot(name); } catch { /* fall through */ }
    if (!data) { if (!existsSync(root + name)) return null; data = JSON.parse(readFileSync(root + name, 'utf8')); source = 'repository-file'; }
    else data = structuredClone(data);
    data = await overlay(name, data);
    if (name === 'football-feed.json') data = await overlayFootballFeed(data);
    if (name === 'weekly-highlights.json') data = await overlayWeekly(data);
    return { type: TYPES.json, body: JSON.stringify(data), source };
  }
  if (!existsSync(root + name)) return null;
  const buf = readFileSync(root + name);
  if (ext === 'png' || ext === 'gif') return { type: TYPES[ext], body: buf, source: 'repository-file' };
  let text = rewrite(buf.toString('utf8'));
  if (name === 'basketball-data.js') text += await basketballOverlayScript();
  if (ext === 'html') text = text.includes('</body>') ? text.replace('</body>', INDEX + '</body>') : text + INDEX;
  return { type: TYPES[ext], body: text, source: 'repository-file', isHtml: ext === 'html' };
}
