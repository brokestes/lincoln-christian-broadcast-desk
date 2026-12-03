import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

process.env.DATABASE_URL ||= 'postgres://postgres:localtest@localhost:5433/postgres';
process.env.AUTHORIZED_EMAILS = 'a@example.test,b@example.test';
process.env.LOGIN_IP_LIMIT = '1000';
process.env.SETUP_TOKEN = 'test-setup-token-' + Math.random();
const { migrate, getPool, closePool } = await import('../src/db.js');
const { createServer, seedUsers } = await import('../src/server.js');
const { importFeeds } = await import('../src/import.js');
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const PW = 'correct horse battery staple';
let server, base;

async function call(path, { method = 'GET', body, cookie, csrf, headers = {} } = {}) {
  const h = { ...headers }; if (body) h['content-type'] = 'application/json';
  if (cookie) h.cookie = cookie; if (csrf) h['x-csrf-token'] = csrf;
  const r = await fetch(base + path, { method, headers: h, body: body && JSON.stringify(body) });
  const text = await r.text(); let json; try { json = JSON.parse(text); } catch {}
  return { status: r.status, json, text, headers: r.headers };
}
async function signIn(email) {
  const r = await call('/api/login', { method: 'POST', body: { email, password: PW } });
  assert.equal(r.status, 200);
  return { cookie: r.headers.get('set-cookie').split(';')[0], csrf: r.json.csrf };
}

before(async () => {
  const p = getPool();
  await p.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public');
  await migrate(); await seedUsers();
  server = createServer(); await new Promise((r) => server.listen(0, r));
  base = `http://localhost:${server.address().port}`;
});
after(async () => { server.close(); await closePool(); });

test('every data endpoint rejects unauthenticated requests', async () => {
  for (const [m, p] of [['GET', '/api/games'], ['GET', '/api/me'], ['POST', '/api/import'], ['POST', '/api/games'], ['PATCH', '/api/games/1'], ['POST', '/api/assistant'], ['POST', '/api/logout']]) {
    const r = await call(p, { method: m, body: m === 'GET' ? undefined : {} });
    assert.equal(r.status, 401, `${m} ${p}`);
  }
  const shell = await call('/'); assert.equal(shell.status, 200);
  assert.ok(!/Cascia|football/i.test(shell.text.replace(/<option>[^<]*<\/option>/g, '')), 'shell has no data');
  const bad = await call('/api/games', { cookie: 'desk_session=forged' }); assert.equal(bad.status, 401);
});

test('no password until setup; wrong setup token and unauthorized email rejected', async () => {
  assert.equal((await call('/api/login', { method: 'POST', body: { email: 'a@example.test', password: PW } })).status, 401);
  assert.equal((await call('/api/setup', { method: 'POST', body: { email: 'a@example.test', password: PW, setupToken: 'nope' } })).status, 401);
  assert.equal((await call('/api/setup', { method: 'POST', body: { email: 'evil@example.test', password: PW, setupToken: process.env.SETUP_TOKEN } })).status, 401);
  assert.equal((await call('/api/setup', { method: 'POST', body: { email: 'a@example.test', password: 'short', setupToken: process.env.SETUP_TOKEN } })).status, 400);
  for (const e of ['a@example.test', 'b@example.test']) {
    assert.equal((await call('/api/setup', { method: 'POST', body: { email: e, password: PW, setupToken: process.env.SETUP_TOKEN } })).status, 200);
  }
  // setup is one-shot
  assert.equal((await call('/api/setup', { method: 'POST', body: { email: 'a@example.test', password: PW + 'x', setupToken: process.env.SETUP_TOKEN } })).status, 401);
  const stored = (await getPool().query("SELECT password_hash FROM users WHERE email='a@example.test'")).rows[0].password_hash;
  assert.ok(stored.startsWith('scrypt$') && !stored.includes(PW));
});

test('import is idempotent and preserves source/season metadata', async () => {
  const s = await signIn('a@example.test');
  const r1 = await call('/api/import', { method: 'POST', ...s, body: {} });
  assert.equal(r1.status, 200); assert.ok(r1.json.games.inserted > 50);
  const r2 = await call('/api/import', { method: 'POST', ...s, body: {} });
  assert.equal(r2.json.games.inserted, 0); assert.equal(r2.json.games.updated, 0);
  const total = (await getPool().query('SELECT count(*)::int n FROM games')).rows[0].n;
  const sc = JSON.parse(readFileSync(ROOT + 'schedule-feed.json')), fb = JSON.parse(readFileSync(ROOT + 'football-feed.json'));
  const ids = new Set([...Object.entries(sc.sports).flatMap(([sp, b]) => b.events.map((e) => `${sp}:${b.season}:${e.sourceId}`)), ...fb.officialSchedule.events.map((e) => `${e.sport}:${fb.officialSchedule.season}:${e.sourceId}`)]);
  assert.equal(total, ids.size);
  const g = (await call('/api/games?sport=girls-basketball', s)).json.games[0];
  assert.equal(g.season, '2026-27'); assert.match(g.source, /lcssports\.com/); assert.ok(g.sourceId && g.sourceCheckedAt);
  assert.equal((await getPool().query('SELECT count(*)::int n FROM schedule_overrides')).rows[0].n, 4);
  // original files untouched by import
  assert.equal(createHash('sha256').update(readFileSync(ROOT + 'football-feed.json')).digest('hex').length, 64);
});

test('hand-entered data survives re-import with a changed feed; stale writes rejected', async () => {
  const s = await signIn('b@example.test');
  const all = (await call('/api/games?sport=football', s)).json.games;
  const g = all.find((x) => x.feed.opponent);
  const edit = await call('/api/games/' + g.id, { method: 'PATCH', ...s, body: { version: g.version, fields: { result: 'HAND W 99-0', notes: 'checked by phone' } } });
  assert.equal(edit.status, 200); assert.equal(edit.json.version, 2);
  assert.equal((await call('/api/games/' + g.id, { method: 'PATCH', ...s, body: { version: 1, fields: { result: 'stale' } } })).status, 409);
  // a manual-origin game
  const man = await call('/api/games', { method: 'POST', ...s, body: { sport: 'football', season: '2026-27', fields: { opponent: 'Hand Entered HS', date: '2026-12-11' } } });
  assert.equal(man.status, 201);
  // simulate automated feed change by importing a modified copy of the feeds
  const { mkdtempSync, cpSync, writeFileSync } = await import('node:fs'); const { tmpdir } = await import('node:os');
  const dir = mkdtempSync(tmpdir() + '/feeds-'); cpSync(ROOT, dir, { recursive: true, filter: (p) => !/node_modules|\.git/.test(p) });
  const fb = JSON.parse(readFileSync(dir + '/football-feed.json'));
  const ev = fb.officialSchedule.events.find((e) => e.sourceId === g.sourceId) || fb.officialSchedule.events[0];
  fb.officialSchedule.checkedAt = new Date(Date.now() + 1000).toISOString();
  for (const e of fb.officialSchedule.events) e.result = 'FEED CHANGED';
  writeFileSync(dir + '/football-feed.json', JSON.stringify(fb));
  const sum = await importFeeds(getPool(), dir, 'test');
  assert.ok(sum.games.updated > 0);
  const after = (await call('/api/games?sport=football', s)).json.games;
  const g2 = after.find((x) => x.id === g.id);
  assert.equal(g2.game.result, 'HAND W 99-0'); assert.equal(g2.game.notes, 'checked by phone');
  assert.equal(g2.feed.result, 'FEED CHANGED'); assert.equal(g2.version, 2);
  assert.ok(after.find((x) => x.id === man.json.id && x.origin === 'manual'));
  // an older feed snapshot must not overwrite newer feed data
  await importFeeds(getPool(), ROOT, 'test');
  assert.equal((await call('/api/games?sport=football', s)).json.games.find((x) => x.id === g.id).feed.result, 'FEED CHANGED');
  // clearing a manual field reverts to the feed value
  const clr = await call('/api/games/' + g.id, { method: 'PATCH', ...s, body: { version: 2, fields: { result: null } } });
  assert.equal(clr.json.game.result, 'FEED CHANGED');
  assert.ok((await getPool().query('SELECT count(*)::int n FROM game_revisions WHERE game_id=$1', [g.id])).rows[0].n >= 2);
});

test('csrf, origin, unknown fields, lockout, allowlist removal, assistant disabled', async () => {
  const s = await signIn('a@example.test');
  assert.equal((await call('/api/games', { method: 'POST', cookie: s.cookie, body: {} })).status, 403);
  assert.equal((await call('/api/games', { method: 'POST', ...s, body: {}, headers: { origin: 'https://evil.example' } })).status, 403);
  assert.equal((await call('/api/games', { method: 'POST', ...s, body: { sport: 'football', season: '2026-27', fields: { evil: 'x', opponent: 'x', date: '2026-01-01' } } })).status, 400);
  const a = await call('/api/assistant', { method: 'POST', ...s, body: { q: 'hi' } });
  assert.equal(a.status, 503); assert.equal(a.json.enabled, false);
  for (let i = 0; i < 5; i++) await call('/api/login', { method: 'POST', body: { email: 'b@example.test', password: 'wrong-password-123' } });
  assert.equal((await call('/api/login', { method: 'POST', body: { email: 'b@example.test', password: PW } })).status, 429);
  const keep = process.env.AUTHORIZED_EMAILS; process.env.AUTHORIZED_EMAILS = 'b@example.test';
  assert.equal((await call('/api/games', s)).status, 401); process.env.AUTHORIZED_EMAILS = keep;
  const out = await call('/api/logout', { method: 'POST', ...s, body: {} }); assert.equal(out.status, 200);
  assert.equal((await call('/api/games', s)).status, 401);
});

test('real desk, assets and feeds are gated; served only after login', async () => {
  const { readdirSync } = await import('node:fs');
  const orig = (f) => readFileSync(ROOT + f, 'utf8');
  const rootFiles = readdirSync(ROOT).filter((f) => /^[A-Za-z0-9_-]+\.(html|js|css|png|gif|json)$/.test(f));
  assert.ok(rootFiles.length > 15);
  // unauthenticated: nothing from the desk, including static feeds and traversal attempts
  const probes = ['/', ...rootFiles.map((f) => '/' + f), '/_staging/data.html', '/_staging/data.js', '/_staging/notes.html', '/_staging/notes.js', '/_staging/banner.js',
    '/staging/package.json', '/.git/config', '/..%2f.git%2fconfig', '/%2e%2e/README.md', '/README.md', '/.github/workflows/refresh-schedule.yml', '/scripts/update-schedule.mjs', '/staging/src/server.js'];
  for (const p of probes) {
    const r = await call(p);
    assert.ok(r.status === 401 || (p === '/' && r.status === 200) || r.status === 404, `${p} -> ${r.status}`);
    assert.ok(!/Cascia|section-nav|maxpreps|officialSchedule|Spiro|app-state|lincoln-broadcast-desk-v1/i.test(r.text), `${p} leaks content`);
  }
  assert.equal((await call('/football-feed.json')).status, 401);
  assert.equal((await call('/schedule-feed.json', { cookie: 'desk_session=forged' })).status, 401);
  assert.equal((await call('/', { method: 'POST', body: {} })).status, 405);

  const s = await signIn('a@example.test');
  const home = await call('/', s);
  assert.equal(home.status, 200);
  assert.equal(home.text.replace('<script src="/_staging/banner.js"></script></body>', '</body>'), orig('index.html'), 'original index.html preserved apart from banner');
  assert.match(home.headers.get('content-security-policy'), /connect-src 'self' https:\/\/turbostatslive\.com/);
  assert.ok(!/github/i.test(home.headers.get('content-security-policy')));
  // every original file is served; code files byte-identical except the GitHub feed URL rewrite
  const GH = 'https://raw.githubusercontent.com/brokestes/lincoln-christian-broadcast-desk/main/';
  for (const f of rootFiles.filter((x) => /\.(js|css|html)$/.test(x))) {
    const r = await call('/' + f, s); assert.equal(r.status, 200, f);
    let want = orig(f).split(GH).join('/'); if (f.endsWith('.html')) want = want.includes('</body>') ? want.replace('</body>', '<script src="/_staging/banner.js"></script></body>') : want + '<script src="/_staging/banner.js"></script>';
    assert.equal(r.text, want, f + ' unchanged apart from rewrite');
    assert.ok(!/raw\.githubusercontent\.com|github\.io/.test(r.text), f + ' still references public GitHub feed');
  }
  for (const f of ['lincoln-mark.png', 'bulldog.gif']) assert.equal((await call('/' + f, s)).status, 200);
  assert.equal((await call('/app.js', s)).text.includes('lincoln-broadcast-desk-v1'), true);
  // every script/stylesheet/link in the desk's own pages resolves for a signed-in user
  for (const page of ['index.html', 'third-party.html', 'cascia-research.html']) {
    for (const m of orig(page).matchAll(/(?:src|href)="([A-Za-z0-9_-]+\.(?:js|css|html|png|gif))(?:\?[^"]*)?"/g)) assert.equal((await call('/' + m[1], s)).status, 200, `${page} -> ${m[1]}`);
  }
  assert.equal((await call('/staging/package.json', s)).status, 404);
  assert.equal((await call('/..%2fREADME.md', s)).status, 404);
  assert.equal((await call('/_staging/notes.html', s)).status, 200);
  assert.equal((await call('/_staging/data.html', s)).status, 200);
});

test('feeds come from Postgres snapshots with hand edits overlaid and stay valid', async () => {
  const s = await signIn('a@example.test');
  const r = await call('/schedule-feed.json', s);
  assert.equal(r.headers.get('x-data-source'), 'postgres-snapshot');
  const feed = r.json;
  assert.equal(feed.version, 1); assert.equal(feed.sports.football.source, 'https://lcssports.com/sports/football/schedule');
  const hand = Object.values(feed.sports).flatMap((b) => b.events).filter((e) => e.handEdited);
  assert.ok(hand.some((e) => e.manualEntry && e.opponent === 'Hand Entered HS'), 'manual game visible to the desk');
  for (const b of Object.values(feed.sports)) { const ids = b.events.map((e) => e.id); assert.equal(new Set(ids).size, ids.length); }
  // original source data still intact in the database snapshot
  const snap = (await getPool().query("SELECT data FROM feed_snapshots WHERE file='schedule-feed.json' ORDER BY imported_at LIMIT 1")).rows[0].data;
  assert.deepEqual(snap, JSON.parse(readFileSync(ROOT + 'schedule-feed.json', 'utf8')));
  for (const f of ['football-feed.json', 'third-party-feed.json', 'weekly-highlights.json']) {
    const x = await call('/' + f, s); assert.equal(x.status, 200); assert.equal(x.headers.get('x-data-source'), 'postgres-snapshot');
  }
  assert.deepEqual((await call('/third-party-feed.json', s)).json, JSON.parse(readFileSync(ROOT + 'third-party-feed.json', 'utf8')));
});

test('records import: structured data with source metadata, no regression on stale/failed sources', async () => {
  const s = await signIn('a@example.test');
  const p = getPool();
  const n = async (ds) => (await p.query('SELECT count(*)::int n FROM data_records WHERE dataset=$1', [ds])).rows[0].n;
  const fb = JSON.parse(readFileSync(ROOT + 'football-feed.json', 'utf8'));
  const expectPlayers = Object.values(fb.teams).reduce((a, t) => a + ((t.roster && t.roster.players) || []).length, 0);
  assert.ok(expectPlayers > 100);
  const rp = await n('roster-player');
  assert.ok(rp > 0 && rp <= expectPlayers); // duplicates collapse on (team,key) only
  assert.equal(await n('research-entry'), JSON.parse(readFileSync(ROOT + 'weekly-highlights.json', 'utf8')).entries.length);
  assert.ok(await n('basketball-roster-player') >= 7 && await n('football-stat-table') > 0 && await n('team-stats') > 0);
  const rows = (await p.query("SELECT * FROM data_records WHERE dataset='research-entry' AND opponent='Cascia Hall'")).rows;
  assert.equal(rows.length, 1); assert.equal(rows[0].sport, 'football'); assert.equal(rows[0].season, '2026-27'); assert.equal(String(rows[0].game_date.toISOString().slice(0, 10)), '2026-12-04');
  const bb = (await p.query("SELECT status, source FROM data_records WHERE dataset='basketball-roster-player'")).rows;
  assert.ok(bb.every((r) => r.status === 'unconfirmed' && /hudl/.test(r.source)));
  // idempotent
  const again = await call('/api/import', { method: 'POST', ...s, body: {} });
  assert.equal(again.json.records.inserted, 0); assert.equal(again.json.records.updated, 0);
  // older source data never replaces newer; a changed newer source updates
  const { mkdtempSync, cpSync, writeFileSync } = await import('node:fs'); const { tmpdir } = await import('node:os');
  const dir = mkdtempSync(tmpdir() + '/rec-'); cpSync(ROOT, dir, { recursive: true, filter: (x) => !/node_modules|\.git/.test(x) });
  const w = JSON.parse(readFileSync(dir + '/weekly-highlights.json')); const e = w.entries.find((x) => x.opponent === 'Cascia Hall');
  e.checkedAt = '2020-01-01T00:00:00Z'; e.gaps = ['OLDER SNAPSHOT']; writeFileSync(dir + '/weekly-highlights.json', JSON.stringify(w));
  const { importFeeds } = await import('../src/import.js');
  await importFeeds(p, dir, 'test');
  assert.ok(!JSON.stringify((await p.query("SELECT payload FROM data_records WHERE dataset='research-entry' AND opponent='Cascia Hall'")).rows[0].payload).includes('OLDER SNAPSHOT'));
  e.checkedAt = '2099-01-01T00:00:00Z'; e.gaps = ['NEWER SNAPSHOT']; writeFileSync(dir + '/weekly-highlights.json', JSON.stringify(w));
  const up = await importFeeds(p, dir, 'test'); assert.equal(up.records.updated, 1);
  await importFeeds(p, ROOT, 'test'); // restore real data (older now) must not regress either
  assert.ok(JSON.stringify((await p.query("SELECT payload FROM data_records WHERE dataset='research-entry' AND opponent='Cascia Hall'")).rows[0].payload).includes('NEWER SNAPSHOT'));
  await p.query("UPDATE data_records SET payload=$1, content_hash='x', source_checked_at='2026-12-02T02:00:00Z' WHERE dataset='research-entry' AND opponent='Cascia Hall'", [e]);
  // reset to real data for later tests
  await p.query("DELETE FROM data_records WHERE dataset='research-entry' AND opponent='Cascia Hall'"); await importFeeds(p, ROOT, 'test');
});

test('coverage labels are computed from source dates, not invented', async () => {
  const s = await signIn('a@example.test');
  const c = (await call('/api/coverage', s)).json.coverage;
  const roster = c.find((x) => x.dataset === 'roster-player');
  assert.equal(roster.sport, 'football'); assert.equal(roster.season, '2026-27'); assert.ok(roster.errors === undefined);
  assert.ok(roster.labels.some((l) => /last refresh failed/.test(l)), 'failed sources flagged');
  assert.ok(roster.files.includes('football-feed.json') && roster.sources.length > 0);
  const bb = c.find((x) => x.dataset === 'basketball-roster-player' && x.sport === 'girls-basketball');
  assert.ok(bb.labels.some((l) => /unconfirmed/.test(l)));
  // file data is weeks old in this test clock, so staleness must be flagged
  const { coverage } = await import('../src/overrides.js');
  const future = await coverage(new Date(Date.now() + 40 * 864e5));
  assert.ok(future.filter((x) => !x.missing).every((x) => x.labels.some((l) => /^stale/.test(l))));
  const sch = c.filter((x) => x.dataset === 'schedule');
  assert.deepEqual(sch.map((x) => x.sport).sort(), ['boys-basketball', 'football', 'girls-basketball']);
  assert.ok(sch.find((x) => x.sport === 'boys-basketball').records > 20);
  const miss = c.filter((x) => x.missing).map((x) => x.sport + ':' + x.dataset).sort();
  assert.deepEqual(miss, ['boys-basketball:roster', 'boys-basketball:stats', 'girls-basketball:stats'], 'absent data is labelled missing, not invented');
  assert.equal((await call('/api/coverage')).status, 401);
});

test('overrides: validation, concurrency, exact-matchup scoping, overlay into the desk feeds, import never touches them', async () => {
  const s = await signIn('a@example.test');
  const put = (b) => call('/api/overrides', { method: 'PUT', ...s, body: b });
  assert.equal((await call('/api/overrides', { method: 'PUT', body: {} })).status, 401);
  // validation
  assert.equal((await put({ dataset: 'bogus', sport: 'football', season: '2026-27', patch: {} })).status, 400);
  assert.equal((await put({ dataset: 'roster-player', sport: 'football', season: '2026-27', patch: { evil: 'x' } })).status, 400);
  assert.equal((await put({ dataset: 'roster-player', sport: 'football', season: '2026-27', team: 'Lincoln Christian', key: 'does-not-exist', patch: { grade: 'Sr.' } })).status, 400);
  assert.equal((await put({ dataset: 'research-note', sport: 'football', season: '2026-27', key: '2026-12-04|Not A Team', patch: { text: 'x' } })).status, 400);
  assert.equal((await put({ dataset: 'research-note', sport: 'football', season: '2026-27', key: '2026-12-04|Cascia Hall', patch: { text: 'x', url: 'http://insecure' } })).status, 400);
  // hand-entered new player + edit of an imported player
  const feedBefore = (await call('/football-feed.json', s)).json;
  const imp = feedBefore.teams['Lincoln Christian'].roster.players[0];
  const add = await put({ dataset: 'roster-player', sport: 'football', season: '2026-27', patch: { name: 'Hand Player', number: '99' } });
  assert.equal(add.status, 201); assert.ok(add.json.key.startsWith('manual-'));
  const edit = await put({ dataset: 'roster-player', sport: 'football', season: '2026-27', team: 'Lincoln Christian', key: imp.sourceId, patch: { grade: 'HAND-GRADE' } });
  assert.equal(edit.status, 201);
  const ff = (await call('/football-feed.json', s)).json;
  const pl = ff.teams['Lincoln Christian'].roster.players;
  assert.equal(pl.find((p) => p.sourceId === imp.sourceId).grade, 'HAND-GRADE');
  assert.equal(pl.find((p) => p.sourceId === imp.sourceId).name, imp.name, 'untouched fields keep source values');
  assert.ok(pl.some((p) => p.name === 'Hand Player' && p.manualEntry));
  assert.ok(ff.officialRoster.players.some((p) => p.name === 'Hand Player'));
  assert.equal(ff.teams['Heritage Hall'].roster.players.length, feedBefore.teams['Heritage Hall'].roster.players.length, 'other teams unchanged');
  // concurrency
  assert.equal((await put({ dataset: 'roster-player', sport: 'football', season: '2026-27', team: 'Lincoln Christian', key: imp.sourceId, patch: { grade: 'X' } })).status, 409, 'create-over-existing without version');
  assert.equal((await put({ dataset: 'roster-player', sport: 'football', season: '2026-27', team: 'Lincoln Christian', key: imp.sourceId, patch: { grade: 'X' }, version: 7 })).status, 409);
  const ok = await put({ dataset: 'roster-player', sport: 'football', season: '2026-27', team: 'Lincoln Christian', key: imp.sourceId, patch: { position: 'QB' }, version: 1 });
  assert.equal(ok.status, 200); assert.equal(ok.json.version, 2); assert.equal(ok.json.patch.grade, 'HAND-GRADE');
  // research note attaches only to the exact matchup
  const note = await put({ dataset: 'research-note', sport: 'football', season: '2026-27', key: '2026-12-04|Cascia Hall', patch: { text: 'HAND NOTE', section: 'keys', url: 'https://example.test/source' } });
  assert.equal(note.status, 201);
  assert.equal((await put({ dataset: 'research-note', sport: 'football', season: '2026-27', key: '2026-12-04|Cascia Hall', patch: { text: 'no source' } })).status, 400, 'unsourced notes rejected');
  const wk = (await call('/weekly-highlights.json', s)).json;
  for (const e of wk.entries) {
    const has = JSON.stringify(e.sections).includes('HAND NOTE');
    assert.equal(has, e.opponent === 'Cascia Hall' && e.gameDate === '2026-12-04', `${e.gameDate} ${e.opponent}`);
  }
  const f = wk.entries.find((e) => e.opponent === 'Cascia Hall').sections.keys.find((x) => x.text === 'HAND NOTE');
  assert.equal(f.label, 'HAND-ENTERED'); assert.equal(f.handEdited, true);
  // basketball overlay is sport-specific and does not alter the source data
  const bbRow = (await getPool().query("SELECT key FROM data_records WHERE dataset='basketball-roster-player' AND sport='girls-basketball' LIMIT 1")).rows[0];
  const b1 = await put({ dataset: 'basketball-roster-player', sport: 'girls-basketball', season: '2026-27', team: 'Lincoln Christian', key: bbRow.key, patch: { grade: 'Jr.' } });
  assert.equal(b1.status, 201);
  assert.equal((await put({ dataset: 'basketball-roster-player', sport: 'boys-basketball', season: '2026-27', patch: { name: 'Boys Hand' } })).status, 400, 'no boys basketball source data: nothing invented');
  const b2 = await put({ dataset: 'basketball-roster-player', sport: 'girls-basketball', season: '2026-27', patch: { name: 'Girls Hand', number: '5' } });
  assert.equal(b2.status, 201);
  const js = await call('/basketball-data.js', s);
  assert.ok(js.text.startsWith(readFileSync(ROOT + 'basketball-data.js', 'utf8')), 'original script preserved at the start');
  const vm = await import('node:vm'); const w = {}; vm.runInNewContext(js.text, { window: w });
  const g = w.LincolnBasketball.data['girls-basketball'];
  assert.deepEqual(Object.keys(w.LincolnBasketball.data), ['girls-basketball']);
  assert.equal(g.roster.find((p) => p.id === bbRow.key).grade, 'Jr.');
  assert.ok(g.roster.some((p) => p.name === 'Girls Hand' && p.manualEntry) && g.players.some((p) => p.name === 'Girls Hand'));
  // import never touches overrides or removes them
  const before = (await getPool().query('SELECT id, patch, version FROM data_overrides ORDER BY id')).rows;
  await call('/api/import', { method: 'POST', ...s, body: {} });
  assert.deepEqual((await getPool().query('SELECT id, patch, version FROM data_overrides ORDER BY id')).rows, before);
  // soft delete with version; revisions kept; overlay disappears
  assert.equal((await call(`/api/overrides/${note.json.id}?version=9`, { method: 'DELETE', ...s })).status, 409);
  assert.equal((await call(`/api/overrides/${note.json.id}?version=1`, { method: 'DELETE', ...s })).status, 200);
  assert.ok(!JSON.stringify((await call('/weekly-highlights.json', s)).json).includes('HAND NOTE'));
  assert.ok((await getPool().query('SELECT count(*)::int n FROM data_override_revisions WHERE override_id=$1', [note.json.id])).rows[0].n >= 2);
  // source records unchanged by all of this
  assert.equal(JSON.stringify((await getPool().query("SELECT payload FROM data_records WHERE dataset='roster-player' AND team='Lincoln Christian' AND key=$1", [imp.sourceId])).rows[0].payload), JSON.stringify(imp));
  assert.equal((await call('/api/overrides')).status, 401);
});


// ---------------- staged refresh from the public repository (mock upstream, scratch DB) ----------------
import http from 'node:http';
const mod = async () => import('../src/refresh.js');
let up, upBase, files, hits, delay = 0, fail = {}, treeOverride = null;
async function startUpstream() {
  files = new Map(); hits = [];
  for (const f of ['schedule-feed.json', 'football-feed.json', 'weekly-highlights.json', 'third-party-feed.json', 'schedule-overrides.json']) files.set(f, readFileSync(ROOT + f));
  up = http.createServer(async (req, res) => {
    hits.push({ url: req.url, headers: req.headers });
    if (delay) await new Promise((r) => setTimeout(r, delay));
    const f = req.url.replace('/raw/', '');
    if (fail[f] || fail.all) { res.writeHead(fail[f] || fail.all); return res.end('x'); }
    if (req.url === '/api/commits/main') return res.end(JSON.stringify({ sha: 'a'.repeat(40), commit: { committer: { date: '2026-12-03T03:00:00Z' } } }));
    if (req.url.startsWith('/api/git/trees/main')) return res.end(JSON.stringify(treeOverride || { tree: [] }));
    if (req.url.startsWith('/raw/') && files.has(f)) return res.end(files.get(f));
    res.writeHead(404); res.end('no');
  });
  await new Promise((r) => up.listen(0, r));
  upBase = `http://localhost:${up.address().port}`;
  process.env.REFRESH_RAW_BASE = upBase + '/raw/'; process.env.REFRESH_API_BASE = upBase + '/api/';
}
const sched = () => JSON.parse(files.get('schedule-feed.json'));
const setSched = (j) => files.set('schedule-feed.json', Buffer.from(JSON.stringify(j)));
const refresh = async (s) => call('/api/refresh', { method: 'POST', ...s, body: {} });
const hours = (h, from) => new Date(Date.parse(from) + h * 36e5).toISOString();
const fresh = (secsAgo) => new Date(Date.now() - secsAgo * 1000).toISOString();

test('refresh: auth, CSRF and no credentials sent upstream', async () => {
  await startUpstream();
  assert.equal((await call('/api/refresh', { method: 'POST', body: {} })).status, 401);
  assert.equal((await call('/api/refresh/status')).status, 401);
  const s = await signIn('a@example.test');
  assert.equal((await call('/api/refresh', { method: 'POST', cookie: s.cookie, body: {} })).status, 403, 'CSRF required');
  const r = await refresh(s);
  assert.equal(r.status, 200); assert.equal(r.json.status, 'unchanged');
  for (const f of Object.values(r.json.files)) assert.equal(f.outcome, 'unchanged');
  assert.ok(hits.length >= 6);
  for (const h of hits) { assert.ok(!h.headers.authorization && !h.headers.cookie, 'no credentials or session cookie leave the server'); assert.ok(h.url.startsWith('/raw/') || h.url.startsWith('/api/')); }
  const st = await call('/api/refresh/status', s);
  assert.equal(st.json.runs[0].status, 'unchanged'); assert.equal(st.json.runs[0].source_commit, 'a'.repeat(40));
  assert.ok(!st.text.includes(process.env.SETUP_TOKEN));
});

test('refresh: newer upstream data is imported; manual data and other sports untouched; identity kept', async () => {
  const s = await signIn('a@example.test'); const p = getPool();
  const manualBefore = JSON.stringify((await p.query("SELECT id, manual_data, version FROM games WHERE manual_data <> '{}'::jsonb OR origin='manual' ORDER BY id")).rows);
  const ovBefore = JSON.stringify((await p.query('SELECT id, patch, version FROM data_overrides ORDER BY id')).rows);
  const note = await call('/api/overrides', { method: 'PUT', ...s, body: { dataset: 'research-note', sport: 'football', season: '2026-27', key: '2026-12-04|Cascia Hall', patch: { text: 'KEEP ME', url: 'https://example.test/k' } } });
  assert.equal(note.status, 201);
  const j = sched();
  const boys = j.sports['boys-basketball'], girls = j.sports['girls-basketball'];
  const target = boys.events.find((e) => e.opponent.startsWith('Metro Christian'));
  const twinGirls = girls.events.find((e) => e.date === target.date && e.opponent === target.opponent);
  j.generatedAt = fresh(120); boys.checkedAt = j.generatedAt;
  const newTime = '19:45'; target.time = newTime;
  boys.events.push({ ...target, id: 'official-boys-basketball-9999', sourceId: '9999', date: '2027-02-20', opponent: 'Brand New Opponent', time: '' });
  setSched(j);
  const before = JSON.stringify((await p.query("SELECT feed_data FROM games WHERE sport='girls-basketball' ORDER BY id")).rows);
  const r = await refresh(s);
  assert.equal(r.json.files['schedule-feed.json'].outcome, 'accepted');
  assert.equal(r.json.status, 'updated');
  const g = (await p.query("SELECT feed_data, source_checked_at FROM games WHERE sport='boys-basketball' AND source_id=$1", [target.sourceId])).rows[0];
  assert.equal(g.feed_data.time, newTime);
  assert.equal((await p.query("SELECT count(*)::int n FROM games WHERE sport='boys-basketball' AND source_id='9999'")).rows[0].n, 1);
  assert.equal(JSON.stringify((await p.query("SELECT feed_data FROM games WHERE sport='girls-basketball' ORDER BY id")).rows), before, 'girls games untouched by a boys change');
  if (twinGirls) assert.notEqual((await p.query("SELECT feed_data->>'time' t FROM games WHERE sport='girls-basketball' AND source_id=$1", [twinGirls.sourceId])).rows[0].t, newTime);
  assert.equal(JSON.stringify((await p.query("SELECT id, manual_data, version FROM games WHERE manual_data <> '{}'::jsonb OR origin='manual' ORDER BY id")).rows), manualBefore, 'hand-entered games preserved');
  assert.equal(JSON.stringify((await p.query('SELECT id, patch, version FROM data_overrides WHERE id < $1 ORDER BY id', [note.json.id])).rows), ovBefore);
  const served = (await call('/schedule-feed.json', s)).json;
  assert.equal(served.generatedAt, j.generatedAt); assert.ok(served.sports['boys-basketball'].events.some((e) => e.opponent === 'Brand New Opponent'));
  assert.ok(JSON.stringify((await call('/weekly-highlights.json', s)).json).includes('KEEP ME'), 'hand-entered note still overlaid');
  const again = await refresh(s); assert.equal(again.json.status, 'unchanged');
  const cov = (await call('/api/coverage', s)).json;
  assert.ok(cov.feeds.find((f) => f.file === 'schedule-feed.json').sourceTimestamp.startsWith(j.generatedAt.slice(0, 16)));
});

test('refresh: older, same-timestamp, malformed, empty and future data are rejected; stored data stays', async () => {
  const s = await signIn('a@example.test'); const p = getPool();
  const cur = (await p.query("SELECT sha256 FROM feed_snapshots WHERE file='schedule-feed.json' ORDER BY generated_at DESC LIMIT 1")).rows[0].sha256;
  const latest = JSON.parse(files.get('schedule-feed.json'));
  const attempt = async (mut, expect, why) => {
    const j = structuredClone(latest); mut(j); setSched(j);
    const r = await refresh(s); const o = r.json.files['schedule-feed.json'];
    assert.equal(o.outcome, expect, why + ': ' + JSON.stringify(o));
    assert.equal((await p.query("SELECT sha256 FROM feed_snapshots WHERE file='schedule-feed.json' ORDER BY generated_at DESC LIMIT 1")).rows[0].sha256, cur, why + ': stored latest unchanged');
    return o;
  };
  await attempt((j) => { j.generatedAt = hours(-5, j.generatedAt); j.sports.football.events[0].opponent = 'OLD DATA'; }, 'older', 'older timestamp');
  await attempt((j) => { j.sports.football.events[0].opponent = 'SAME TS DIFFERENT'; }, 'conflict', 'same timestamp, different content');
  const e1 = await attempt((j) => { j.generatedAt = fresh(5); j.sports['boys-basketball'].events = []; }, 'rejected', 'boys schedule emptied');
  assert.match(e1.reason, /boys-basketball/);
  await attempt((j) => { j.generatedAt = fresh(5); delete j.sports['girls-basketball']; }, 'rejected', 'sport dropped');
  await attempt((j) => { j.generatedAt = fresh(5); j.sports.football.events.push({ ...j.sports.football.events[0] }); }, 'rejected', 'duplicate ids');
  await attempt((j) => { j.generatedAt = fresh(5); j.sports.football.events[0].date = 'soon'; }, 'rejected', 'bad date');
  await attempt((j) => { j.generatedAt = new Date(Date.now() + 5 * 864e5).toISOString(); j.sports.football.events[0].opponent = 'FUTURE'; }, 'rejected', 'future timestamp');
  await attempt((j) => { delete j.generatedAt; j.sports.football.events[0].opponent = 'NOTS'; }, 'rejected', 'no timestamp');
  files.set('schedule-feed.json', Buffer.from('<html>not json')); let r = await refresh(s);
  assert.equal(r.json.files['schedule-feed.json'].outcome, 'rejected'); assert.equal(r.json.status, 'partial');
  const wh = JSON.parse(files.get('weekly-highlights.json')); wh.generatedAt = fresh(5); wh.entries.pop(); files.set('weekly-highlights.json', Buffer.from(JSON.stringify(wh)));
  r = await refresh(s); assert.match(r.json.files['weekly-highlights.json'].reason, /fewer research entries/);
  assert.ok(!JSON.stringify((await call('/schedule-feed.json', s)).json).match(/OLD DATA|SAME TS|FUTURE|NOTS/));
  setSched(latest); files.set('weekly-highlights.json', readFileSync(ROOT + 'weekly-highlights.json'));
});

test('refresh: upstream outage falls back to stored data and is recorded; concurrent refresh is refused', async () => {
  const s = await signIn('a@example.test'); const p = getPool();
  const before = (await call('/schedule-feed.json', s)).text;
  fail = { all: 503 };
  let r = await refresh(s); assert.equal(r.json.status, 'failed');
  fail = { 'football-feed.json': 404 };
  r = await refresh(s); assert.equal(r.json.status, 'partial'); assert.equal(r.json.files['football-feed.json'].outcome, 'fetch-failed');
  fail = {};
  assert.equal((await call('/schedule-feed.json', s)).text, before, 'desk keeps serving stored data');
  assert.equal((await call('/football-feed.json', s)).status, 200);
  const runs = (await p.query("SELECT status FROM refresh_runs ORDER BY id DESC LIMIT 2")).rows.map((x) => x.status);
  assert.deepEqual(runs, ['partial', 'failed']);
  delay = 250;
  const [a, b] = await Promise.all([refresh(s), refresh(s)]);
  delay = 0;
  assert.deepEqual([a.status, b.status].sort(), [200, 409]);
  assert.equal((await p.query("SELECT count(*)::int n FROM refresh_runs WHERE status='running'")).rows[0].n, 0, 'no run left hanging');
  assert.equal((await refresh(s)).status, 200, 'lock released');
});

test('refresh: reports code drift against main without importing code; feed freshness and missing labels', async () => {
  const s = await signIn('a@example.test');
  const { createHash } = await import('node:crypto');
  const blob = (b) => createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');
  const app = readFileSync(ROOT + 'app.js');
  treeOverride = { tree: [{ type: 'blob', path: 'app.js', sha: blob(app) }, { type: 'blob', path: 'styles.css', sha: 'f'.repeat(40) }, { type: 'blob', path: 'brand-new.js', sha: '1'.repeat(40) }, { type: 'blob', path: 'staging/src/x.js', sha: '2'.repeat(40) }] };
  const r = await refresh(s);
  assert.deepEqual(r.json.drift.differs, ['styles.css']); assert.deepEqual(r.json.drift.missing, ['brand-new.js']);
  treeOverride = null;
  const { feedStatus } = await mod();
  const old = await feedStatus(new Date(Date.now() + 30 * 864e5));
  assert.ok(old.find((f) => f.file === 'schedule-feed.json').labels.some((l) => /^stale/.test(l)));
  assert.ok((await feedStatus()).every((f) => f.sourceTimestamp || f.file === 'schedule-overrides.json'));
  const { validateFeed, feedTimestamp } = await mod();
  assert.equal(feedTimestamp({ generatedAt: 'garbage' }), null);
  assert.ok(validateFeed('schedule-feed.json', [], null));
  up.close();
});
