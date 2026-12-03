(function () {
  var KEYS = ['lincoln-broadcast-desk-v1', 'third-party-broadcast-games-v1'], FORMAT = 'lincoln-desk-local-notes-v1';
  var $ = function (s) { return document.querySelector(s); }, parsed = null;
  $('#snippet').value = "(function(){var k=" + JSON.stringify(KEYS) + ",o={};k.forEach(function(x){var v=localStorage.getItem(x);if(v!==null)o[x]=v});var b=new Blob([JSON.stringify({format:'" + FORMAT + "',exportedAt:new Date().toISOString(),origin:location.origin,items:o},null,2)],{type:'application/json'});var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='lincoln-desk-notes-backup.json';a.click();})()";
  function snapshot() { var o = {}; KEYS.forEach(function (k) { var v = localStorage.getItem(k); if (v !== null) o[k] = v; }); return { format: FORMAT, exportedAt: new Date().toISOString(), origin: location.origin, items: o }; }
  function download(obj, name) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' })); a.download = name; a.click(); }
  $('#exportBtn').onclick = function () { var s = snapshot(); download(s, 'staging-notes-backup.json'); $('#exportMsg').textContent = Object.keys(s.items).length + ' entries exported.'; };
  $('#file').onchange = function () {
    parsed = null; $('#restoreBtn').disabled = true; var f = this.files[0]; if (!f) return;
    f.text().then(function (t) {
      var j = JSON.parse(t);
      if (j.format !== FORMAT || !j.items || typeof j.items !== 'object') throw new Error('Not a notes backup file.');
      var lines = [];
      Object.keys(j.items).forEach(function (k) {
        if (KEYS.indexOf(k) < 0) { lines.push(k + ': ignored (unknown key)'); delete j.items[k]; return; }
        if (typeof j.items[k] !== 'string') throw new Error(k + ' is not a string.'); JSON.parse(j.items[k]);
        lines.push(k + ': ' + j.items[k].length + ' characters' + (localStorage.getItem(k) !== null ? ' (replaces existing)' : ' (new)'));
      });
      if (!Object.keys(j.items).length) throw new Error('No notes entries in file.');
      parsed = j; $('#preview').textContent = 'Exported ' + j.exportedAt + ' from ' + j.origin + '\n' + lines.join('\n'); sync();
    }).catch(function (e) { $('#preview').textContent = 'Rejected: ' + e.message; });
  };
  function sync() { $('#restoreBtn').disabled = !(parsed && $('#confirm').checked); }
  $('#confirm').onchange = sync;
  $('#restoreBtn').onclick = function () {
    if (!parsed) return; download(snapshot(), 'staging-notes-before-restore-' + Date.now() + '.json');
    Object.keys(parsed.items).forEach(function (k) { localStorage.setItem(k, parsed.items[k]); });
    $('#restoreMsg').textContent = 'Restored ' + Object.keys(parsed.items).length + ' entries. Backup of the previous values was downloaded.';
  };
})();
