import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { importRecords } from './records.js';

const SNAPSHOT_FILES = ['football-feed.json', 'schedule-feed.json', 'third-party-feed.json', 'schedule-overrides.json', 'weekly-highlights.json'];

function load(root, file) {
  const raw = readFileSync(join(root, file));
  return { raw, json: JSON.parse(raw.toString('utf8')), sha: createHash('sha256').update(raw).digest('hex') };
}

// Idempotent. Only INSERTs rows and updates feed_* columns of origin='feed' rows.
// Never touches manual_data / manual_* / origin='manual' rows, never deletes.
export async function importFeeds(pool, root, actor = 'import') {
  const summary = { games: { inserted: 0, updated: 0, unchanged_or_stale: 0 }, overrides: 0, snapshots: 0, files: {} };
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const events = [];
    const fb = load(root, 'football-feed.json');
    const fbOff = fb.json.officialSchedule || {};
    for (const e of fbOff.events || []) events.push({ e, season: fbOff.season || fb.json.season, source: fbOff.source, checked: fbOff.checkedAt, file: 'football-feed.json' });
    const sc = load(root, 'schedule-feed.json');
    for (const [sport, blk] of Object.entries(sc.json.sports || {})) {
      for (const e of blk.events || []) events.push({ e: { ...e, sport: e.sport || sport }, season: blk.season, source: blk.source, checked: blk.checkedAt, file: 'schedule-feed.json' });
    }
    for (const { e, season, source, checked, file } of events) {
      if (!e.sourceId || !e.sport || !season) { (summary.skipped ||= []).push(e.id || '?'); continue; }
      const r = await client.query(
        `INSERT INTO games (origin, sport, season, source, source_id, source_file, source_checked_at, feed_data)
         VALUES ('feed',$1,$2,$3,$4,$5,$6,$7)
         ON CONFLICT (sport, season, source_id) WHERE origin='feed' DO UPDATE
           SET feed_data = EXCLUDED.feed_data, source = EXCLUDED.source, source_file = EXCLUDED.source_file,
               source_checked_at = EXCLUDED.source_checked_at, updated_at = now()
           WHERE (games.source_checked_at IS NULL OR EXCLUDED.source_checked_at >= games.source_checked_at)
             AND games.feed_data IS DISTINCT FROM EXCLUDED.feed_data
         RETURNING (xmax = 0) AS inserted`,
        [e.sport, season, source || null, String(e.sourceId), file, checked || null, e]);
      if (!r.rowCount) summary.games.unchanged_or_stale++;
      else if (r.rows[0].inserted) summary.games.inserted++;
      else summary.games.updated++;
    }
    const ov = load(root, 'schedule-overrides.json');
    for (const o of ov.json.entries || []) {
      const season = o.season || fbOff.season || '2026-27';
      const r = await client.query(
        `INSERT INTO schedule_overrides (sport, season, game_date, opponent, status, provenance, confirmed_at, payload, source_file)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'schedule-overrides.json')
         ON CONFLICT (sport, season, game_date, opponent) DO NOTHING`,
        [o.sport, season, o.date, o.opponent, o.status || null, o.provenance || null, o.confirmedAt || null, o]);
      summary.overrides += r.rowCount;
    }
    for (const file of SNAPSHOT_FILES) {
      let f; try { f = load(root, file); } catch { continue; }
      const r = await client.query(
        `INSERT INTO feed_snapshots (file, sha256, season, generated_at, data) VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (file, sha256) DO NOTHING`,
        [file, f.sha, f.json.season || null, f.json.generatedAt || f.json.checkedAt || null, f.json]);
      summary.snapshots += r.rowCount; summary.files[file] = f.sha.slice(0, 12);
    }
    summary.records = await importRecords(client, root);
    await client.query('INSERT INTO import_runs (summary) VALUES ($1)', [summary]);
    await client.query('INSERT INTO audit_log (actor, action, detail) VALUES ($1,$2,$3)', [actor, 'import', summary]);
    await client.query('COMMIT');
    return summary;
  } catch (err) { await client.query('ROLLBACK'); throw err; } finally { client.release(); }
}
