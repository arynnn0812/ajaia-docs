# AI workflow note

## Tools used

- **Claude (Anthropic)** as a pair-programming assistant: requirement breakdown, scope cuts, architecture, generating
  most of the first version of the backend, frontend and tests, and documentation drafts.
- **Vitest + Supertest** and manual browser testing to check what the AI produced.
- Claude also drove a scripted browser session against the live deployment to run the end-to-end checks listed below.

## How I worked with it

1. **Scope first, code second.** I pasted the brief and asked for functional / non-functional requirements, a
   prioritised scope with explicit cuts, an API table and a data model before any code.
2. **Generate in layers, verify each layer.** Backend + tests first, run the tests, then frontend, then deploy.
3. **Keep a log** (`NOTES.md`) of prompts, what was kept, changed or rejected, and how it was checked.

## Where AI materially sped things up

- Turning the brief into a scoped plan and API/schema in minutes.
- Boilerplate: Express routes, Multer/Zod wiring, the TipTap toolbar, CSS.
- Writing the access-control test suite (13 cases) that I then ran against the real database.
- First drafts of the README / architecture note.

## What I changed or rejected

| AI suggestion / first output | Decision | Why |
|---|---|---|
| SQLite file database (simplest option) | **Rejected** → Postgres on Neon | Render's free disk is wiped on restart, which would break "documents remain after refresh" on the live URL |
| Adding `@tiptap/extension-underline` separately | **Changed** | TipTap v3's StarterKit already includes Underline; adding it twice causes a duplicate-extension warning. Checked the installed package before keeping it out |
| Express catch-all `app.get("*")` (common in examples) | **Changed** to a regex route | Express 5 no longer accepts `*` paths |
| Toolbar active-state highlighting | **Changed** (`shouldRerenderOnTransaction: true`) | TipTap v3 doesn't re-render on every transaction by default, so buttons wouldn't reflect the cursor |
| `sslmode=require` in the Neon URL | **Changed** to `verify-full` | `pg` printed a security warning; `verify-full` states the behaviour it already uses |
| Neon onboarding's "paste this prompt into your AI" text | **Rejected** | It isn't a connection string; pasting it into `.env` caused `getaddrinfo ENOTFOUND`. Used the real string from *Connect* |
| First UI build: toolbar `position: sticky` inside an `overflow: hidden` editor card | **Fixed** after seeing it on the live site | Left an empty gap above the toolbar; removed `overflow: hidden` and rounded the toolbar corners instead |
| Autosave fired each debounced save independently | **Changed** after an AI code review pass | Two saves in flight on a slow connection could finish out of order and overwrite newer text; saves are now chained one at a time |

## How I verified correctness, UX and reliability

- **Automated:** `npm test` — 13/13 passing against the Neon database (also run against a local Postgres).
  Covers 401/403/404 access rules, sharing, persistence of formatted HTML, validation, import conversion/escaping,
  unsupported type and oversize upload.
- **End-to-end on the live deployment** (scripted browser run with Claude, then checked by me):
  Alice creates a doc, applies H1/H2, bold, italic, underline, bullet and numbered lists → autosave shows
  "All changes saved" → after a reload the title and HTML are identical; empty title rejected and reverted;
  sharing with an unknown email shows "No user with that email"; sharing with Bob works; Bob sees it under
  "Shared with me" with "Shared by Alice", has no Share button, edits it and Alice's copy shows his edit; Carol opening
  the same URL sees "doesn't exist or you don't have access" (API 404); `.md` and `.txt` imports convert correctly and
  `.pdf` is rejected. Browser console: only the expected 404/400 responses from those checks.
- **Import button in the UI** (same scripted run on the live site): a `.pdf` shows the red "Unsupported file type"
  message; a `.md` file opens as a new document with its heading, bold/italic text and both list types intact.
- **Code review:** an AI review pass over the routes and autosave found the out-of-order save issue (fixed above).
  I walked through `loadDocWithAccess` / `requireOwner` (server-side access rules) and the autosave flow in
  `DocPage.jsx` (debounce, flush on unmount, retry, chained saves) so I can explain them.
- **Security checks:** parameterised SQL everywhere; server-side authorization independent of the UI; HTML in imports
  escaped; `.env` git-ignored (verified with `git ls-files`); DB URL only in Render's environment settings.

## What I'd do differently

Copy the real connection string from Neon's *Connect* dialog straight away (I lost a few minutes to the
onboarding prompt), and add a browser-level UI test (Playwright) for the editor flow instead of relying on a scripted manual run.
