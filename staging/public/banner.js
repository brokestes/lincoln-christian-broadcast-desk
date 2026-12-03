(function () {
  if (document.getElementById('stagingBanner')) return;
  var b = document.createElement('div'); b.id = 'stagingBanner';
  b.setAttribute('style', 'position:fixed;right:8px;bottom:8px;z-index:99999;background:#1b1f27;color:#fff;font:12px/1.4 system-ui;padding:6px 10px;border-radius:8px;opacity:.92;display:flex;gap:10px;align-items:center');
  var t = document.createElement('strong'); t.textContent = 'STAGING (private)'; b.appendChild(t);
  [['Shared data', '/_staging/data.html'], ['Notes backup', '/_staging/notes.html']].forEach(function (l) {
    var a = document.createElement('a'); a.href = l[1]; a.textContent = l[0]; a.setAttribute('style', 'color:#ffd36b'); b.appendChild(a);
  });
  var o = document.createElement('a'); o.href = '#'; o.textContent = 'Sign out'; o.setAttribute('style', 'color:#ffd36b');
  o.onclick = function (e) { e.preventDefault(); fetch('/api/me', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (m) {
    return fetch('/api/logout', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json', 'x-csrf-token': m.csrf }, body: '{}' }); }).then(function () { location.href = '/'; }); };
  b.appendChild(o);
  var s = document.createElement('style'); s.textContent = '@media print{#stagingBanner{display:none!important}}'; document.head.appendChild(s);
  document.body.appendChild(b);
})();
