// Hand-entered data layered over imported records. Importer never writes these tables.
import { getPool } from './db.js';

export class ValidationError extends Error { constructor(m, status = 400) { super(m); this.status = status; } }

const SPORTS = ['football', 'boys-basketball', 'girls-basketball'];
const FIELDS = {
  'roster-player': ['name', 'number', 'grade', 'position', 'height', 'weight', 'note'],
  'basketball-roster-player': ['name', 'number', 'grade', 'position', 'note'],
  'research-note': ['text', 'url', 'section'],
};
const SECTIONS = ['keys', 'lincolnStory', 'opponentStory'];
const STALE_DAYS = Number(process.env.STALE_DAYS || 7);

function cleanPatch(dataset, patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw new ValidationError('patch must be an object');
  const out = {};
  for (const [k, v] of Object.entries(patch)) {
    if (!FIELDS[dataset].includes(k)) throw new ValidationError(`Unknown field for ${dataset}: ${k}`);
    if (typeof v !== 'string' || v.length > 2000) throw new ValidationError(`Invalid ${k}`);
    out[k] = v.trim();
  }
  if (out.url && !/^https:\/\/[^\s]+$/.test(out.url)) throw new ValidationError('url must be https');
  if (out.section && !SECTIONS.includes(out.section)) throw new ValidationError('bad section');
  return out;
}

export async function listOverrides(dataset) {
  const r = await getPool().query('SELECT * FROM data_overrides WHERE ($1::text IS NULL OR dataset=$1) ORDER BY id', [dataset || null]);
  return r.rows;
}

// Create (no version) or update (version required) one override. Stale versions get 409.
export async function putOverride(actor, b) {
  const pool = getPool();
  if (!FIELDS[b.dataset]) throw new ValidationError('unknown dataset');
  if (!SPORTS.includes(b.sport)) throw new ValidationError('unknown sport');
  if (!/^\d{4}-\d{2}$/.test(b.season || '')) throw new ValidationError('season required (e.g. 2026-27)');
  const patch = cleanPatch(b.dataset, b.patch);
  let team = String(b.team || ''), key = b.key ? String(b.key) : '';
  if (b.dataset === 'roster-player' && b.sport !== 'football') throw new ValidationError('roster-player is football only');
  if (b.dataset === 'research-note' && b.sport !== 'football') throw new ValidationError('research notes apply to football entries');
  if (b.dataset === 'research-note') {
    // must target an existing research entry (exact sport + date + opponent), plus a note id
    const m = /^(\d{4}-\d{2}-\d{2}\|.+?)\|(note-[a-z0-9]+)$/.exec(key) || (key && null);
    const entryKey = m ? m[1] : key;
    const e = await pool.query("SELECT 1 FROM data_records WHERE dataset='research-entry' AND sport=$1 AND season=$2 AND key=$3", [b.sport, b.season, entryKey]);
    if (!e.rowCount) throw new ValidationError('No imported research entry for that exact sport, season, game date and opponent');
    if (!m) key = `${entryKey}|note-${Math.random().toString(36).slice(2, 10)}`;
    team = '';
    if (!patch.text) throw new ValidationError('text required');
    if (patch.text.length > 1500) throw new ValidationError('text too long (1500 max)');
    if (!patch.url) throw new ValidationError('An https source url is required: the desk rejects unsourced research facts');
  } else if (b.dataset === 'roster-player' || b.dataset === 'basketball-roster-player') {
    if (b.dataset === 'basketball-roster-player') {
      if (b.sport === 'football') throw new ValidationError('basketball roster applies to basketball sports');
      const has = await pool.query("SELECT 1 FROM data_records WHERE dataset='basketball-roster-player' AND sport=$1 AND season=$2 LIMIT 1", [b.sport, b.season]);
      if (!has.rowCount) throw new ValidationError('No imported basketball data for that sport and season; nothing to attach to');
    }
    if (!key) { // new hand-entered player
      key = `manual-${Math.random().toString(36).slice(2, 10)}`;
      team = 'Lincoln Christian';
      if (!patch.name) throw new ValidationError('name required');
    } else if (!key.startsWith('manual-')) { // edit of an imported player: target must exist
      const e = await pool.query('SELECT 1 FROM data_records WHERE dataset=$1 AND sport=$2 AND season=$3 AND team=$4 AND key=$5', [b.dataset, b.sport, b.season, team, key]);
      if (!e.rowCount) throw new ValidationError('No imported player with that team and key');
    }
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const cur = (await client.query('SELECT * FROM data_overrides WHERE dataset=$1 AND sport=$2 AND season=$3 AND team=$4 AND key=$5 FOR UPDATE', [b.dataset, b.sport, b.season, team, key])).rows[0];
    let row;
    if (!cur) {
      if (b.version != null) throw new ValidationError('Stale version; reload and retry', 409);
      row = (await client.query(`INSERT INTO data_overrides (dataset, sport, season, team, key, patch, created_by, updated_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$7) RETURNING *`, [b.dataset, b.sport, b.season, team, key, patch, actor])).rows[0];
    } else {
      if (!Number.isInteger(b.version) || b.version !== cur.version) throw new ValidationError('Stale version; reload and retry', 409);
      row = (await client.query('UPDATE data_overrides SET patch=$1, deleted=false, version=version+1, updated_by=$2, updated_at=now() WHERE id=$3 RETURNING *', [{ ...cur.patch, ...patch }, actor, cur.id])).rows[0];
    }
    await client.query('INSERT INTO data_override_revisions (override_id, version, patch, deleted, actor) VALUES ($1,$2,$3,$4,$5)', [row.id, row.version, row.patch, row.deleted, actor]);
    await client.query('COMMIT');
    return row;
  } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
}

// Soft delete (revision history keeps the value). Requires current version.
export async function removeOverride(actor, id, version) {
  const r = await getPool().query('UPDATE data_overrides SET deleted=true, version=version+1, updated_by=$1, updated_at=now() WHERE id=$2 AND version=$3 AND NOT deleted RETURNING *', [actor, id, version]);
  if (!r.rowCount) throw new ValidationError('Stale version or not found', 409);
  await getPool().query('INSERT INTO data_override_revisions (override_id, version, patch, deleted, actor) VALUES ($1,$2,$3,true,$4)', [id, r.rows[0].version, r.rows[0].patch, actor]);
  return r.rows[0];
}

export async function coverage(now = new Date()) {
  const rows = [...(await recordCoverage(now)), ...(await scheduleCoverage(now))];
  await setMissing(rows);
  return rows.concat(missingCoverage);
}
let missingCoverage = [];
async function recordCoverage(now) {
  const rows = (await getPool().query(`SELECT dataset, sport, season, count(*)::int n, min(source_checked_at) oldest, max(source_checked_at) newest,
      count(*) FILTER (WHERE status='error')::int errors, count(*) FILTER (WHERE status='unconfirmed')::int unconfirmed,
      array_agg(DISTINCT source_file) files, array_agg(DISTINCT source) FILTER (WHERE source IS NOT NULL) sources
      FROM data_records GROUP BY dataset, sport, season ORDER BY sport, dataset`)).rows;
  const ov = (await getPool().query('SELECT dataset, sport, count(*)::int n FROM data_overrides WHERE NOT deleted GROUP BY dataset, sport')).rows;
  return rows.map((r) => {
    const ageDays = r.newest ? Math.floor((now - r.newest) / 864e5) : null;
    const labels = [];
    if (ageDays == null) labels.push('no source date'); else if (ageDays > STALE_DAYS) labels.push(`stale: newest source check ${ageDays} days old`);
    if (r.errors) labels.push(`${r.errors} record(s) from a source whose last refresh failed`);
    if (r.unconfirmed) labels.push(`${r.unconfirmed} record(s) unconfirmed by the school`);
    const hand = ov.filter((o) => o.sport === r.sport && (o.dataset === r.dataset || (r.dataset === 'research-entry' && o.dataset === 'research-note'))).reduce((a, o) => a + o.n, 0);
    return { dataset: r.dataset, sport: r.sport, season: r.season, records: r.n, newestCheckedAt: r.newest, oldestCheckedAt: r.oldest, ageDays, staleAfterDays: STALE_DAYS, handEntered: hand, files: r.files, sources: r.sources, labels };
  });
}

const SCHEDULE_STALE_HOURS = Number(process.env.SCHEDULE_STALE_HOURS || 24);
async function scheduleCoverage(now) {
  const rows = (await getPool().query(`SELECT sport, season, count(*)::int n, max(source_checked_at) newest, min(source_checked_at) oldest,
    count(*) FILTER (WHERE manual_data <> '{}'::jsonb OR origin='manual')::int hand, array_agg(DISTINCT source) FILTER (WHERE source IS NOT NULL) sources,
    array_agg(DISTINCT source_file) FILTER (WHERE source_file IS NOT NULL) files FROM games GROUP BY sport, season ORDER BY sport`)).rows;
  const snap = (await getPool().query("SELECT data FROM feed_snapshots WHERE file='schedule-feed.json' ORDER BY generated_at DESC NULLS LAST, imported_at DESC LIMIT 1")).rows[0]?.data;
  const out = rows.map((r) => {
    const hrs = r.newest ? Math.floor((now - r.newest) / 36e5) : null;
    const labels = [];
    if (hrs == null) labels.push('no source date'); else if (hrs > SCHEDULE_STALE_HOURS) labels.push(`stale: newest source check ${hrs} hours old`);
    const blk = snap?.sports?.[r.sport];
    if (blk?.status === 'error') labels.push(`last refresh failed${blk.attemptedAt ? ' at ' + blk.attemptedAt : ''}; showing last successful data`);
    return { dataset: 'schedule', sport: r.sport, season: r.season, records: r.n, newestCheckedAt: r.newest, oldestCheckedAt: r.oldest, ageDays: hrs == null ? null : Math.floor(hrs / 24), staleAfterHours: SCHEDULE_STALE_HOURS, handEntered: r.hand, files: r.files, sources: r.sources, labels };
  });
  return out;
}
export async function setMissing(rows) {
  const has = (sport, kinds) => rows.some((r) => r.sport === sport && kinds.includes(r.dataset) && r.records > 0);
  missingCoverage = [];
  for (const sport of SPORTS) {
    for (const [name, kinds] of [['schedule', ['schedule']], ['roster', ['roster-player', 'basketball-roster-player']], ['stats', ['team-stats', 'football-stat-table']]]) {
      if (!has(sport, kinds)) missingCoverage.push({ dataset: name, sport, season: null, records: 0, newestCheckedAt: null, ageDays: null, handEntered: 0, files: [], sources: [], missing: true, labels: ['missing: no verified source data exists in the public repository'] });
    }
  }
}

// ---- overlays applied when serving the desk's data files ----
const active = async () => (await getPool().query('SELECT * FROM data_overrides WHERE NOT deleted')).rows;

export async function overlayFootballFeed(data) {
  const ovs = (await active()).filter((o) => o.dataset === 'roster-player' && o.sport === 'football');
  if (!ovs.length) return data;
  const apply = (players, team) => {
    for (let i = 0; i < players.length; i++) {
      const o = ovs.find((x) => x.team === team && x.key === String(players[i].sourceId));
      if (o) players[i] = { ...players[i], ...o.patch, handEdited: true };
    }
  };
  const add = (players) => {
    for (const o of ovs.filter((x) => x.key.startsWith('manual-') && x.team === 'Lincoln Christian'))
      if (players.length < 150 && !players.some((p) => p.sourceId === o.key)) players.push({ sourceId: o.key, number: '', grade: '', position: '', height: '', weight: '', ...o.patch, handEdited: true, manualEntry: true });
  };
  for (const [team, t] of Object.entries(data.teams || {})) if (t.roster?.players) { apply(t.roster.players, team); if (team === 'Lincoln Christian') add(t.roster.players); }
  if (data.officialRoster?.players) { apply(data.officialRoster.players, 'Lincoln Christian'); add(data.officialRoster.players); }
  return data;
}

export async function overlayWeekly(data) {
  const notes = (await active()).filter((o) => o.dataset === 'research-note');
  for (const o of notes) {
    const [date, opp] = o.key.split('|');
    const e = (data.entries || []).find((x) => x.sport === o.sport && x.gameDate === date && x.opponent === opp);
    if (!e) continue; // exact matchup only; never attach to a different game
    const sec = o.patch.section || 'keys';
    (e.sections[sec] ||= []).push({ text: o.patch.text, url: o.patch.url || '', date: `Hand-entered ${o.updated_at.toISOString().slice(0, 10)}`, label: 'HAND-ENTERED', handEdited: true });
  }
  return data;
}

export async function basketballOverlayScript() {
  const ovs = (await active()).filter((o) => o.dataset === 'basketball-roster-player');
  if (!ovs.length) return '';
  const list = ovs.map((o) => ({ sport: o.sport, key: o.key, patch: o.patch }));
  const json = JSON.stringify(list).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  return `\n;(function(){var L=window.LincolnBasketball;if(!L)return;JSON.parse(${JSON.stringify(json)}).forEach(function(o){var d=L.data[o.sport];if(!d)return;var r=d.roster=d.roster||[],ps=d.players=d.players||[],hit=r.filter(function(p){return p.id===o.key;})[0];if(hit){var was=hit.name+'|'+hit.number;Object.keys(o.patch).forEach(function(k){hit[k]=o.patch[k];});hit.handEdited=true;ps.forEach(function(p){if(p.name+'|'+p.number===was){if(o.patch.name!=null)p.name=o.patch.name;if(o.patch.number!=null)p.number=o.patch.number;}});}else if(o.key.indexOf('manual-')===0){var n=Object.assign({id:o.key,number:'',grade:'',position:'',source:'Hand-entered (staging)'},o.patch,{handEdited:true,manualEntry:true});r.push(n);ps.push({number:n.number,name:n.name});}});}());`;
}
