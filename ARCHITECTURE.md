# Architecture note

## What I prioritised and why

The brief rewards a coherent, working slice over feature count, and the timebox was ~4 hours including deployment,
docs and a video. I prioritised, in order:

1. **Correct access control on the server** — sharing is the part most likely to be subtly wrong, so it is enforced
   in one place on the API and covered by automated tests.
2. **A usable editing loop** — formatting toolbar with active states, autosave with visible status, inline rename,
   refresh-safe URLs.
3. **A deployed, testable build early** — deployed a first version before polishing, so deployment risk was found early.
4. **Clear communication** — README with demo accounts and a 1-minute sharing walkthrough.

## Overview

```
Browser (React + TipTap)  ──HTTP JSON / multipart──▶  Express API  ──SQL (pg)──▶  PostgreSQL (Neon)
        ▲                                                │
        └──────── static files (built React app) ◀───────┘   one Render web service
```

- **One deployable service:** Express serves the API under `/api` and the built React app from `dist/`.
  No CORS setup, one URL, one deploy. In development Vite proxies `/api` to Express.
- **Routing in the client** uses the URL hash (`#/doc/42`), so a refresh reopens the same document without
  server-side route config.

## Data model

| Table | Columns | Notes |
|---|---|---|
| `users` | id, name, email (unique) | 3 seeded demo users |
| `documents` | id, owner_id → users, title, content (HTML), created_at, updated_at | owner is fixed at creation |
| `document_shares` | document_id → documents (cascade), user_id → users, created_at | PK (document_id, user_id) prevents duplicates |

Tables are created with `CREATE TABLE IF NOT EXISTS` and users seeded with `ON CONFLICT DO NOTHING` at start-up,
so a fresh database needs no manual migration step.

**Content format:** I store the HTML produced by TipTap. It preserves headings, lists and marks, is easy to produce
from imported Markdown/text, and TipTap re-parses it through its schema on load (unknown tags are dropped).
Trade-off: ProseMirror JSON would be stricter and better for future features like diffs or real-time collaboration.

## API

All `/api/documents` routes require the `x-user-id` header (mocked auth → 401 if missing/unknown).

| Method & path | Access | Purpose |
|---|---|---|
| `GET /api/users` | public | users for the sign-in picker |
| `GET /api/documents` | signed in | `{ owned, shared }` lists |
| `POST /api/documents` | signed in | create (default title "Untitled document") |
| `POST /api/documents/import` | signed in | multipart upload → new document |
| `GET /api/documents/:id` | owner or shared | open |
| `PATCH /api/documents/:id` | owner or shared | update `title` and/or `content` |
| `GET /api/documents/:id/shares` | owner | list people with access |
| `POST /api/documents/:id/shares` | owner | share by email |
| `DELETE /api/documents/:id/shares/:userId` | owner | remove access |

## Access control

- `loadDocWithAccess` middleware loads a document **only if** the caller owns it or has a row in
  `document_shares` — one parameterised SQL query. Otherwise it returns **404**, not 403, so the API doesn't
  reveal that a document exists.
- `requireOwner` adds a **403** for share management by non-owners.
- The UI hides the Share button for non-owners, but that is only UX; the server is the source of truth (tested).

## Validation and error handling

- Zod schemas: title trimmed, 1–200 chars; content ≤ 500 KB; share email must be valid. Errors return 400 with a
  readable message that the UI shows inline.
- Uploads: Multer memory storage, 1 MB limit (413), extension allow-list `.txt`/`.md` (400), empty file (400).
- Markdown is converted with `marked`; raw HTML inside Markdown is escaped. Plain text is HTML-escaped.
- All SQL is parameterised. A central Express error handler maps known errors and hides internals on 500s.
- Client: loading/empty/error states on every screen; autosave keeps unsaved content and offers Retry on failure.

## Autosave design

The editor reports changes; `DocPage` debounces saves by 1 s. Each `DocPage` instance is keyed by document id and
flushes pending content on unmount, using the id it was created with, so switching documents can't write content
into the wrong document. Saves are chained (one request at a time), so on a slow connection an older save can't
finish after a newer one and overwrite it. Status shows *Unsaved → Saving… → All changes saved* (or *Save failed + Retry*).

## Deliberate scope cuts

| Cut | Why |
|---|---|
| Real authentication | The brief allows mocked users; real auth would consume time without showing more product judgment |
| Real-time collaboration | Needs CRDT/OT (e.g. Yjs) + websockets; too big for the timebox. Current behaviour: last save wins |
| Roles (viewer/editor) | One "can edit" level demonstrates sharing logic end to end; roles are a natural next step |
| `.docx` / PDF import | `.txt`/`.md` cover the import flow; `.docx` would add a conversion library and edge cases |
| Version history, comments, export | Listed as optional stretch; core flows took priority |

## What I'd build next (2–4 hours)

1. Viewer vs editor roles (column on `document_shares`, check in `loadDocWithAccess`, read-only editor).
2. Conflict protection: send `updated_at` with saves and reject stale writes (409) instead of last-write-wins.
3. `.docx` import (mammoth) and Markdown/PDF export.
4. Version snapshots on save (a `document_versions` table) with restore.
5. Real auth (session cookies or OAuth) replacing the `x-user-id` header.
