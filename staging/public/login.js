(function () {
  var $ = function (s) { return document.querySelector(s); };
  function post(path) {
    var f = $('#loginForm');
    return fetch(path, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: f.email.value, password: f.password.value, setupToken: f.setupToken.value }) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || r.status); return j; }); })
      .then(function () { location.href = '/'; }, function (x) { $('#loginErr').textContent = x.message; });
  }
  $('#loginForm').addEventListener('submit', function (e) { e.preventDefault(); post('/api/login'); });
  $('#setupBtn').addEventListener('click', function () { post('/api/setup'); });
})();
