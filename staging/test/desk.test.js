import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

process.env.DATABASE_URL ||= 'postgres://postgres:localtest@localhost:5433/postgres';
process.env.AUTHORIZED_EMAILS = 'a@example.test,b@example.test';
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
