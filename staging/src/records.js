// Extracts structured records from the public feed files and the desk's embedded data files.
// Pure read of repo files; JS data files are evaluated in an empty vm sandbox (no network, no fs).
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { join } from 'node:path';

const hash = (o) => createHash('sha256').update(JSON.stringify(o)).digest('hex');
const date = (s) => (/^\d{4}-\d{2}-\d{2}/.test(s || '') ? s.slice(0, 10) : null);

function sandbox(file, root) {
  const w = {};
  vm.runInNewContext(readFileSync(join(root, file), 'utf8'), { window: w, console: { log() {} } }, { timeout: 2000 });
  return w;
}

export function extractRecords(root) {
  const out = [];
  const add = (r) => out.push({ team: '', game_date: null, opponent: null, status: null, ...r, content_hash: hash(r.payload) });

  const fb = JSON.parse(readFileSync(join(root, 'football-feed.json'), 'utf8'));
  const season = fb.season;
  for (const [team, t] of Object.entries(fb.teams || {})) {
    if (t.roster) for (const p of t.roster.players || [])
      add({ dataset: 'roster-player', sport: 'football', season, team, key: String(p.sourceId || `${p.number}-${p.name}`), source: t.roster.source, source_file: 'football-feed.json', source_checked_at: t.roster.checkedAt, status: t.roster.status, payload: p });
    if (t.stats) add({ dataset: 'team-stats', sport: 'football', season, team, key: 'stats', source: t.stats.source, source_file: 'football-feed.json', source_checked_at: t.stats.checkedAt, status: t.stats.status, payload: t.stats });
    if (t.schedule) add({ dataset: 'team-schedule', sport: 'football', season: t.schedule.season || season, team, key: 'schedule', source: t.schedule.source, source_file: 'football-feed.json', source_checked_at: t.schedule.checkedAt, status: t.schedule.status, payload: t.schedule });
  }
  if (fb.news) add({ dataset: 'news', sport: 'football', season, team: 'Lincoln Christian', key: 'news', source: fb.news.source, source_file: 'football-feed.json', source_checked_at: fb.news.checkedAt, status: fb.news.status, payload: fb.news });

  const wk = JSON.parse(readFileSync(join(root, 'weekly-highlights.json'), 'utf8'));
  for (const e of wk.entries || [])
    add({ dataset: 'research-entry', sport: e.sport, season, key: `${e.gameDate}|${e.opponent}`, game_date: date(e.gameDate), opponent: e.opponent, source: 'weekly-highlights.json (curated, per-fact sources inside)', source_file: 'weekly-highlights.json', source_checked_at: e.checkedAt, status: e.status, payload: e });

  const bd = sandbox('broadcast-data.js', root).BROADCAST_DATA;
  if (bd) for (const tbl of bd.stats || [])
    add({ dataset: 'football-stat-table', sport: 'football', season, team: 'Lincoln Christian', key: String(tbl.title), source: bd.statsSource, source_file: 'broadcast-data.js', source_checked_at: bd.statsUpdated, status: 'ok', payload: tbl });

  const bb = sandbox('basketball-data.js', root).LincolnBasketball;
  if (bb) for (const [sport, d] of Object.entries(bb.data || {}))
    for (const p of d.roster || [])
      add({ dataset: 'basketball-roster-player', sport, season: d.season, team: d.teamName || 'Lincoln Christian', key: String(p.id), source: d.source, source_file: 'basketball-data.js', source_checked_at: d.checkedAt, status: /unconfirmed|needs/i.test(`${d.sourceName} ${p.source}`) ? 'unconfirmed' : 'ok', payload: { ...p, sourceName: d.sourceName } });
  return out;
}

// Upsert importer-owned rows. Never touches data_overrides, never deletes, never regresses to older source data.
export async function importRecords(client, root) {
  const recs = extractRecords(root);
  const s = { inserted: 0, updated: 0, unchanged_or_stale: 0, total: recs.length };
  for (const r of recs) {
    const q = await client.query(
      `INSERT INTO data_records (dataset, sport, season, team, key, game_date, opponent, source, source_file, source_checked_at, status, payload, content_hash)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       ON CONFLICT (dataset, sport, season, team, key) DO UPDATE
         SET payload=EXCLUDED.payload, content_hash=EXCLUDED.content_hash, status=EXCLUDED.status, source=EXCLUDED.source,
             source_file=EXCLUDED.source_file, source_checked_at=EXCLUDED.source_checked_at, game_date=EXCLUDED.game_date, opponent=EXCLUDED.opponent, updated_at=now()
         WHERE (data_records.source_checked_at IS NULL OR EXCLUDED.source_checked_at >= data_records.source_checked_at)
           AND (data_records.content_hash <> EXCLUDED.content_hash OR data_records.status IS DISTINCT FROM EXCLUDED.status)
       RETURNING (xmax = 0) AS inserted`,
      [r.dataset, r.sport, r.season, r.team, r.key, r.game_date, r.opponent, r.source || null, r.source_file, r.source_checked_at || null, r.status, r.payload, r.content_hash]);
    if (!q.rowCount) s.unchanged_or_stale++; else if (q.rows[0].inserted) s.inserted++; else s.updated++;
  }
  return s;
}
