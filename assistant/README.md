# Broadcast Assistant: offline foundation

`preview.html` is a standalone mock request form, not an AI assistant. Open locally in a browser. No data is transmitted, saved, researched or published. It is intentionally disconnected from the live desk.

## Required next steps before real use

- Inspect the actual selected game's sport, game ID, opponent and date at submission time; verify against current official schedule and distinguish locally saved games from public feeds. This prototype uses manual fields only.
- Build an authenticated backend that calls the OpenAI API with web search and stores secrets server-side. Limit who can submit, rate limit, track per-request spend, and set enforced project limits and alerts. No API key belongs in the public repository or browser.
- Return structured sourced findings with dates, source coverage, team, season and game identity. Treat web pages and attachments as untrusted data. Do not invent missing figures. Resolve conflicts by flagging them.
- Map validated findings to the appropriate sections of the existing desk. Never modify browser-local notes; protect hand-entered data and existing color sheets. Public material from email requires explicit authorization.
- Inspect `.github/workflows` and scripts for overwrite risks. Use a durable, dedicated data source and atomic updates with version checks. Implement rollback and verify Pages deployment and the exact page from a fresh session.
- Test end-to-end on a staging copy using fixtures and mocked API and repository services, including sport/date mismatches, duplicates, conflicting facts, stale writes, exhausted budgets, and unavailable sources. Test real API and publish only after access and billing are configured.
- Never expose a public unauthenticated endpoint capable of API usage or repository writes. An ordinary GitHub Pages site is not a secure backend.

No hosting, billing, account setup, API connection, deployment, or publication has been performed.
