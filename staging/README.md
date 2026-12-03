# STAGING private desk (no AI)

The REAL Lincoln Christian Broadcast Desk (root `index.html`, `third-party.html`, `cascia-research.html` and their scripts, styles, images and feeds) served only to signed-in sessions. Node + Railway PostgreSQL.

## What is private and what is not
- Private: the staging site's pages, scripts, images, feed JSON and API require a login session (server-side check on every request). Unauthenticated requests get the login page or 401. Only `/healthz`, the login page, and its stylesheet/script are public.
- NOT private: the GitHub repository, its history, the public GitHub Pages production site and the public feed JSON on GitHub remain public. Staging hides nothing there.
- The desk makes one third-party call as in production: live stats to turbostatslive.com (only a game id). Allowed by CSP; nothing else off-site is allowed for scripts/XHR.

## How the original desk is preserved
- Original files are served byte-for-byte from the repo root (tests assert this) with two serve-time changes: (1) the public GitHub raw-feed URL is rewritten to the same-origin authenticated path so the browser never requests GitHub; (2) a small STAGING banner script is appended to each HTML page.
- Feeds (`football-feed.json`, `schedule-feed.json`, `third-party-feed.json`, `weekly-highlights.json`, `schedule-overrides.json`) are read from PostgreSQL snapshots (header `x-data-source: postgres-snapshot`), falling back to the repository file. Hand-entered edits made on `/_staging/data.html` are overlaid onto schedule events; the stored feed rows and snapshots are never modified.
- Boot runs a non-destructive import (insert/refresh feed columns only, never touches hand-entered data, never deletes).

## Notes (localStorage)
- Not migrated and not synced. Staging has its own empty browser storage. `/_staging/notes.html` provides an explicit file backup/restore for the two known note keys (`lincoln-broadcast-desk-v1`, `third-party-broadcast-games-v1`), including a read-only console snippet to export from the live site and an automatic pre-restore backup. The desk's own Export/Import backup buttons also work unchanged.

## Not implemented
- Server-side/shared storage of the desk's notes, players, or game notes (they stay per-browser). Only schedule data and hand-entered schedule fields are shared.
- Research, assistant (disabled placeholder, 503), email, password-reset email.
- Staging serves the files in the deployed branch; it does not follow `main` automatically.

## Auth
Two emails in `AUTHORIZED_EMAILS`; each sets a password once at the login page with the one-time `SETUP_TOKEN` (scrypt hashes, 12h sessions, CSRF token, lockout after 5 failures).

## Env / run
`DATABASE_URL`, `AUTHORIZED_EMAILS`, `SETUP_TOKEN`, `PGSSL=require` only if needed. `npm test` needs a scratch Postgres (it DROPS the `public` schema of `DATABASE_URL`; never point it at deployed data).

## Game data in Postgres (turn 3)

Tables: `data_records` (imported rosters, team stats, team schedules, news, football stat tables, prep research entries, Hudl girls-basketball roster; each with sport, season, team, source, source_checked_at, status, content hash), `data_overrides` (hand-entered patches and notes, versioned) and `data_override_revisions` (history).

- Importer (boot and "Import public feeds") only writes `data_records`. It skips data whose source check date is older than what is stored, so a failed or older refresh never replaces good data. It never touches overrides.
- `/api/coverage` computes labels from source dates: stale after 7 days, last refresh failed, unconfirmed roster. Shown on the Shared data page.
- Overrides: add a football player, edit fields of an imported player, add a sourced (https) research note to one exact sport + date + opponent, or add/edit a girls-basketball roster entry. Writes need the current version, else HTTP 409. Removal is a soft delete with history.
- The desk reads `football-feed.json`, `weekly-highlights.json`, `basketball-data.js` from these tables with overrides overlaid; original files stay unmodified.

Gaps: football stat tables (`broadcast-data.js`) and `school-history.js` are stored but get no overlay and are served as-is; no boys-basketball source data exists, so boys overrides are rejected; personal notes are not synced; staging does not follow main automatically (feeds refresh only from the files in this branch); no logged-in verification on the deployed site has been performed by the agent.

## Staged refresh from main (turn 4)

`POST /api/refresh` (also automatic every `REFRESH_INTERVAL_MIN` minutes, default 180, 0 disables, minimum 15) fetches the five public feed files from the public repository's main branch on the server, never the browser. Per file: JSON and shape checks, timestamp comparison (`generatedAt`/`checkedAt`), then outcome `accepted`, `unchanged`, `older` (kept stored), `conflict` (same timestamp, different content, kept stored), `rejected` (malformed, future-dated, emptied sport, dropped sport, fewer research entries) or `fetch-failed`. Accepted files go through the normal importer; hand-entered data is never touched. One run at a time (database advisory lock). Every run is stored in `refresh_runs`, and a drift check compares main's code files with the deployed copy and reports differences (code is never fetched or executed). Boys basketball has verified schedule data only; roster and stats are shown as missing.

Gaps: code, `basketball-data.js`, `broadcast-data.js` and `school-history.js` change only by redeploying the branch; games removed upstream stay in the database.
