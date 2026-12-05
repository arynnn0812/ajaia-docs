# Working notes (AI workflow log)

Running log kept during the assessment. Only things that actually happened go here.

## Timeline
- 15:00 Read the brief, cut scope (see ARCHITECTURE.md for the cuts).
- 15:10 Project generated with Claude (AI assistant) in a Linux VM: Express 5 + pg API, access checks, Vitest/Supertest tests, React 19 + TipTap 3 UI.
- 15:20 Backend tests: 13/13 passing against a local Postgres (embedded-postgres, outside the repo).
- 15:31 Same 13/13 tests passing on my Mac against the Neon database (18.5s, latency India -> US East).

## AI usage log
| # | Task | What I asked the AI | What it produced | What I/it changed or rejected | How verified |
|---|------|--------------------|------------------|-------------------------------|--------------|
| 1 | Scope + architecture | Pasted the brief; asked for requirements, scope cuts, stack, API and schema | Plan: React+TipTap, Express, Postgres (Neon), Render single service | Chose Postgres over SQLite because Render's free disk is wiped on restart | Reasoned against brief's persistence requirement |
| 2 | Backend + tests | Build API + tests from the plan | server/*, tests/api.test.js | TipTap v3 StarterKit already includes Underline, so the separate underline package was dropped; Express 5 needs a regex catch-all (`/.*/`) instead of `*` | `npm test` 13/13 pass |
| 3 | Frontend | Build sign-in, list, editor, share dialog | src/* | Toolbar active states needed `shouldRerenderOnTransaction: true` in TipTap v3 | `vite build` OK; manual test on live URL (pending) |

<!-- Add your own rows as you go: what you prompted, what you kept, what you changed, how you checked. -->
