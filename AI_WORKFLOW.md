# AI workflow note

> TODO (Aryan): read through and edit in your own words before submitting. Delete anything that isn't true for you,
> and fill in the TODO lines from your own review and testing.

## Tools used

- **Claude (Anthropic)** as a pair-programming assistant: requirement breakdown, scope cuts, architecture, generating
  most of the first version of the backend, frontend and tests, and documentation drafts.
- **Vitest + Supertest** and manual browser testing to check what the AI produced.
- TODO: any other tools you used (Copilot, Cursor, ChatGPT, …).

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
| TODO: something you rejected/changed while reviewing the code or testing the UI | | |

## How I verified correctness, UX and reliability

- **Automated:** `npm test` — 13/13 passing against the Neon database (also run against a local Postgres).
  Covers 401/403/404 access rules, sharing, persistence of formatted HTML, validation, import conversion/escaping,
  unsupported type and oversize upload.
- **Manual, on the live deployment:** TODO — fill in what you actually clicked through (Alice → format → refresh →
  share → Bob edits → Carol blocked → `.md`/`.txt` import → `.pdf` rejected → empty title rejected), and anything
  that broke and how it was fixed.
- **Code review:** TODO — what you read line by line (e.g. `loadDocWithAccess`, autosave in `DocPage.jsx`) and any
  issue you found.
- **Security checks:** parameterised SQL everywhere; server-side authorization independent of the UI; HTML in imports
  escaped; `.env` git-ignored (verified with `git ls-files`); DB URL only in Render's environment settings.

## What I'd do differently

TODO — one or two honest lines (e.g. "start the deployment even earlier", "write the UI test plan before building").
