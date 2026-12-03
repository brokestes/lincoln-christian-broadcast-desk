(function () {
  var csrf = '', games = [], $ = function (s) { return document.querySelector(s); };
  var FIELDS = ['date', 'time', 'opponent', 'site', 'venue', 'result', 'status', 'kind', 'notes'];
  function api(path, method, body) {
    var h = { 'content-type': 'application/json' }; if (csrf) h['x-csrf-token'] = csrf;
    return fetch(path, { method: method || 'GET', headers: h, body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin' })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) { var e = new Error(j.error || r.status); e.status = r.status; throw e; } return j; }); });
  }
  function el(t, txt, cls) { var e = document.createElement(t); if (txt != null) e.textContent = txt; if (cls) e.className = cls; return e; }
  function show(me) { csrf = me.csrf; $('#who').textContent = me.email; load(); }
  $('#logout').addEventListener('click', function () { api('/api/logout', 'POST').then(function () { location.href = '/'; }); });
  $('#importBtn').addEventListener('click', function () { api('/api/import', 'POST').then(function (s) { $('#msg').textContent = 'Imported: ' + s.games.inserted + ' new, ' + s.games.updated + ' updated'; load(); }, function (x) { $('#msg').textContent = x.message; }); });
  $('#sport').addEventListener('change', load); $('#season').addEventListener('change', load);
  function load() {
    var p = new URLSearchParams(); if ($('#sport').value) p.set('sport', $('#sport').value); if ($('#season').value) p.set('season', $('#season').value);
    api('/api/games' + (p.toString() ? '?' + p : '')).then(function (r) { games = r.games; render(); }, function (x) { if (x.status === 401) location.reload(); });
  }
  function render() {
    var seasons = {}; games.forEach(function (g) { seasons[g.season] = 1; });
    var sel = $('#season'), cur = sel.value; if (sel.options.length <= 1) Object.keys(seasons).forEach(function (s) { sel.appendChild(new Option(s, s)); }); sel.value = cur;
    var tb = $('#rows'); tb.textContent = '';
    games.forEach(function (g) {
      var tr = el('tr'), x = g.game;
      [x.date, g.sport, x.opponent, x.result || '', x.status || ''].forEach(function (v, i) { var td = el('td', v); if (g.manual && g.manual[['date', null, 'opponent', 'result', 'status'][i]] != null) td.className = 'manual'; tr.appendChild(td); });
      var s = el('td'); s.appendChild(el('span', g.origin === 'manual' ? 'manual' : 'feed ' + (g.sourceFile || ''), 'tag')); s.appendChild(document.createTextNode(' ' + g.season)); tr.appendChild(s);
      var b = el('td'), btn = el('button', 'Edit'); btn.onclick = function () { edit(g); }; b.appendChild(btn); tr.appendChild(b); tb.appendChild(tr);
    });
  }
  function edit(g) {
    $('#editTitle').textContent = g.game.opponent + ' ' + g.game.date; var f = $('#fields'); f.textContent = '';
    FIELDS.forEach(function (k) { var l = el('label', k + (g.feed && g.feed[k] ? ' (feed: ' + g.feed[k] + ')' : '')), i = el('input'); i.name = k; i.value = (g.manual && g.manual[k]) || ''; l.appendChild(i); f.appendChild(l); });
    var d = $('#edit'); d.returnValue = ''; d.showModal();
    d.onclose = function () {
      if (d.returnValue !== 'save') return; var fields = {};
      FIELDS.forEach(function (k) { var v = f.querySelector('[name=' + k + ']').value.trim(), old = (g.manual && g.manual[k]) || ''; if (v !== old) fields[k] = v === '' ? null : v; });
      if (!Object.keys(fields).length) return;
      api('/api/games/' + g.id, 'PATCH', { version: g.version, fields: fields }).then(load, function (x) { $('#msg').textContent = x.message; load(); });
    };
  }

  function covLoad() {
    api('/api/coverage').then(function (r) {
      var tb = $('#covRows'); tb.textContent = '';
      r.coverage.forEach(function (c) { var tr = el('tr'); [c.sport, c.dataset, c.records, c.newestCheckedAt ? c.newestCheckedAt.slice(0, 10) + ' (' + c.ageDays + 'd ago)' : 'unknown', c.handEntered, c.labels.join('; ') || 'none'].forEach(function (v) { tr.appendChild(el('td', v)); }); tb.appendChild(tr); });
    }, function () {});
    api('/api/overrides').then(function (r) {
      var tb = $('#ovRows'); tb.textContent = '';
      r.overrides.forEach(function (o) {
        var tr = el('tr'); [o.dataset, o.sport, (o.team ? o.team + ' · ' : '') + o.key, JSON.stringify(o.patch), o.version, o.deleted ? 'removed' : 'active'].forEach(function (v) { tr.appendChild(el('td', v)); });
        var td = el('td'); if (!o.deleted) { var b = el('button', 'Remove'); b.onclick = function () { api('/api/overrides/' + o.id + '?version=' + o.version, 'DELETE').then(function () { $('#msg').textContent = 'Removed (history kept)'; covLoad(); }, function (x) { $('#msg').textContent = x.message; covLoad(); }); }; td.appendChild(b); } tr.appendChild(td); tb.appendChild(tr);
      });
    }, function () {});
    api('/api/records?dataset=research-entry').then(function (r) {
      var s = $('#entrySel'); s.textContent = '';
      r.records.forEach(function (x) { var o = el('option', x.sport + ' · ' + x.game_date.slice(0, 10) + ' · ' + x.opponent); o.value = x.key; o.dataset.sport = x.sport; o.dataset.season = x.season; s.appendChild(o); });
    }, function () {});
  }
  $('#addPlayer').addEventListener('submit', function (e) { e.preventDefault(); var f = e.target, p = {}; ['name', 'number', 'grade', 'position'].forEach(function (k) { if (f[k].value.trim()) p[k] = f[k].value.trim(); });
    api('/api/overrides', 'PUT', { dataset: 'roster-player', sport: 'football', season: '2026-27', patch: p }).then(function () { f.reset(); $('#msg').textContent = 'Player added'; covLoad(); }, function (x) { $('#msg').textContent = x.message; }); });
  $('#addNote').addEventListener('submit', function (e) { e.preventDefault(); var f = e.target, o = f.entry.options[f.entry.selectedIndex];
    api('/api/overrides', 'PUT', { dataset: 'research-note', sport: o.dataset.sport, season: o.dataset.season, key: f.entry.value, patch: { text: f.text.value, url: f.url.value, section: f.section.value } }).then(function () { f.text.value = ''; f.url.value = ''; $('#msg').textContent = 'Note added'; covLoad(); }, function (x) { $('#msg').textContent = x.message; }); });

  function refreshLoad() {
    api('/api/coverage').then(function (r) { var tb = $('#feedRows'); tb.textContent = ''; (r.feeds || []).forEach(function (f) { var tr = el('tr'); [f.file, f.sourceTimestamp || 'none', f.ageHours == null ? '' : f.ageHours + 'h', f.labels.join('; ') || 'ok'].forEach(function (v) { tr.appendChild(el('td', v)); }); tb.appendChild(tr); }); }, function () {});
    api('/api/refresh/status').then(function (r) {
      var tb = $('#runRows'); tb.textContent = '';
      r.runs.forEach(function (x) { var tr = el('tr'); var d = Object.keys(x.files || {}).map(function (k) { var f = x.files[k]; return k.replace('.json', '') + ': ' + f.outcome + (f.reason ? ' (' + f.reason + ')' : ''); }).join(' | ') || x.error || ''; [x.id, x.started_at, x.trigger, x.status, d].forEach(function (v) { tr.appendChild(el('td', v)); }); tb.appendChild(tr); });
      var dr = r.runs[0] && r.runs[0].drift; $('#driftNote small').textContent = dr && dr.differs ? (dr.differs.length || dr.missing.length ? 'Code on main differs from this staging copy: ' + dr.differs.concat(dr.missing).join(', ') + ' (redeploy the branch to pick up code changes).' : 'Code files match main.') : '';
    }, function () {});
  }
  $('#refreshBtn').addEventListener('click', function () { $('#refreshMsg').textContent = 'Checking...'; api('/api/refresh', 'POST', {}).then(function (r) { $('#refreshMsg').textContent = 'Result: ' + r.status; refreshLoad(); covLoad(); }, function (x) { $('#refreshMsg').textContent = x.message; }); });
  refreshLoad();
  covLoad();
  api('/api/me').then(show, function () { location.href = '/'; });
})();
