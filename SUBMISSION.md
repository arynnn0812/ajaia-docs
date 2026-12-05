# Submission — Ajaia AI-Native Full Stack Developer Assignment

**Candidate:** Aryan Aggarwal · aryanaggarwal.k90@gmail.com

- **Live app:** https://ajaia-docs-wqdi.onrender.com (Render free tier: first load after idle can take ~50 s)
- **Walkthrough video:** https://www.loom.com/share/1c1f527a41a44354af30dad9fb4c8653 (also in `VIDEO_URL.txt`)
- **Source code:** https://github.com/arynnn0812/ajaia-docs (also as `ajaia-docs-source.zip` in this folder)

## Test accounts

Mocked sign-in — pick a user, no password: **alice@demo.com**, **bob@demo.com**, **carol@demo.com**.
Sharing walkthrough: README → "Try the sharing flow in 1 minute".

## What's in this folder

| File | Contents |
|---|---|
| `ajaia-docs-source.zip` | Source code (no `node_modules`, no `.env`) |
| `README.md` | Overview, demo accounts, local setup, env vars, tests, supported formats, limitations |
| `ARCHITECTURE.md` | Architecture, data model, API, access control, priorities, scope cuts, next steps |
| `AI_WORKFLOW.md` | AI tools used, where they helped, what I changed/rejected, how I verified |
| `SUBMISSION.md` | This file |
| `VIDEO_URL.txt` | Link to the 3–5 minute walkthrough |
| `screenshots/` | Key screens |

## Status

**Working end to end** (each checked on the live URL)
- Create, rename, edit, autosave, reopen documents; formatting persists after refresh
- Bold, italic, underline, H1/H2, bulleted and numbered lists
- Import `.txt` / `.md` (≤ 1 MB) as a new document; other types rejected with a message
- Share by email (owner only), remove access; "My documents" vs "Shared with me"; shared users can edit;
  non-shared users get "no access"
- Validation and error handling; 13 automated API tests passing

**Partial / intentionally not built**
- Mocked auth (header-based), one permission level ("can edit"), no real-time collaboration (last save wins),
  no `.docx` import, no version history / comments / export

**Next 2–4 hours:** viewer/editor roles, stale-write protection (409), `.docx` import + export, version history,
real auth. Details in ARCHITECTURE.md.
