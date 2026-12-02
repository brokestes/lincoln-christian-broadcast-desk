# STAGING private desk (no AI)

Separate from the public GitHub Pages site and from browser-local notes (nothing here reads or migrates localStorage).
Node + Railway PostgreSQL. Nothing is public except `/healthz` and a data-free login shell.

- Auth: two emails in `AUTHORIZED_EMAILS` (comma separated, max 2). Passwords are scrypt-hashed, set once via `/setup` with a one-time `SETUP_TOKEN` env value (no emails are sent, no default passwords). 12h sessions, HttpOnly SameSite=Strict cookie, CSRF token, lockout after 5 failures.
- Data: `games.feed_data` is owned by the importer; `games.manual_data` is hand-entered and never touched by import. Source URL, source id, season, checked-at kept per row; full feed snapshots appended to `feed_snapshots`. Edits use version checks and are recorded in `game_revisions`.
- Import: `npm run import` or POST `/api/import` (authenticated). Read-only on the repo feed files; idempotent; never deletes; older feed data never replaces newer.
- Assistant: disabled placeholder; `/api/assistant` returns 503. No OpenAI keys, calls or billing.
- Env: `DATABASE_URL`, `AUTHORIZED_EMAILS`, `SETUP_TOKEN`, `PGSSL=require` only if the DB needs TLS.
- Tests: `DATABASE_URL=... npm test` (drops the `public` schema of that database; use a scratch DB).
- Railway: build `cd staging && npm ci`, start `cd staging && node src/server.js` (repo root, so the feed files are available).
