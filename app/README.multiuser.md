# Rooted · 林家家史书 — multi-user prototype (feature/supabase-multitenant)

Rooted helps Malaysian families preserve relatives' memories through AI-assisted conversations. This branch upgrades the single-laptop demo into a multi-user prototype: **React + TypeScript + Vite** frontend, **Express** Node backend (same provider integrations), **Supabase** (Auth + Postgres + private Storage). The original design — fonts, colours, book pages, portraits, animations — is preserved; this is an architecture upgrade, not a redesign.

## What changed vs main

| Area | Before | Now |
|---|---|---|
| Family data (books, people, chapters) | Browser localStorage only | Supabase Postgres, scoped by family membership |
| Questions / sessions / drafts | JSON file on one server | Supabase Postgres (JSON store kept as offline demo mode) |
| Users | Hard-coded sample user switching | Supabase Auth email+password; storytellers are *person profiles* that need no login |
| Recordings/photos | Server local disk, unauthenticated | Private `recordings`/`photos` buckets, signed URLs, membership-checked |
| Frontend | Vanilla JS | React 19 + TypeScript + Vite in `app/web`, reusing `public/styles.css` verbatim |
| Server | `node:http` hand-rolled | Express (`app/server-express.js`); `server.js` kept as `npm run start:legacy` |
| AI / speech | lib/ai.js | **Unchanged** — ILMU / Anthropic / OpenAI chat, ElevenLabs STT/TTS, demo fallback |

New API routes: `POST /api/auth/signup`, `POST /api/auth/token` (email+password → access token), `GET /api/me`, `POST /api/families`, `POST /api/families/:id/invite`, `POST /api/join {code}`, `GET|POST /api/families/:id/people`. Every family-scoped route verifies membership; direct session/draft access by id re-checks membership server-side.

## Local setup

Requires Node ≥ 18.17 (20+ recommended).

```bash
cd app
npm install
cp .env.example .env                # add keys, or leave blank for demo mode
npm test                            # 26 tests: question→session→draft→publish flow, offers, consent, dedupe
npm start                           # backend + static → http://localhost:5173

# frontend dev server (hot reload, proxies /api to :5173)
npm run web:dev                     # → http://localhost:5174
npm run web:build                   # builds to app/dist, served by Express in production mode
```

### Demo mode (no Supabase configured)

With blank `SUPABASE_URL`, the server keeps the labelled sample Lim/Wong families from the original app and acts as a single demo user. Sample content is always explicitly labelled fictional. The original vanilla app is untouched: `npm run start:legacy` serves `public/` as before.

### Multi-user mode with local Supabase

```bash
# install the CLI once: https://supabase.com/docs/guides/local-cli
supabase init        # if not already configured
supabase start       # local Postgres + Auth + Storage (Studio on :54323)
supabase db reset    # applies supabase/migrations/*.sql including 0002 demo seed
supabase status      # copy URL + anon key + service_role key
```

Put the values in both `app/.env` (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) and `app/web/.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`), then create two private storage buckets named `recordings` and `photos` (Studio → Storage, or run `supabase/storage/buckets.sql`).

Restart `npm start` — the config banner shows `Persistence: Supabase Postgres + Storage (multi-user)`. The server enforces membership on every route (service-role client + explicit checks); RLS policies in the migration provide a second layer for any direct client access.

A hosted Supabase project is **not** required; ask before creating one.

## End-to-end flow (the thing to verify on two devices)

1. Sign up / sign in.
2. Create a family; the owner shows an invite code (`POST /api/families/:id/invite`).
3. On device 2, join with the code (`POST /api/join`).
4. Device 2 submits a question for a person.
5. Device 1 (the storyteller's screen) starts a call — the question is offered; accept/later/dismiss/chat all work. Recording only starts after the explicit consent step.
6. End the call, review transcript + recording, save draft (retries never duplicate: one story per session/clientId), then publish — the question flips to answered and links back.
7. Device 2 reopens the same story — shared persistence, not per-browser state.

## Tests

- `npm test` — all suites (26 passing on this branch):
  - `tests/server-express.test.js` (new): question→session→draft retry→publish→reopen linkage, question offers (accept/later/dismiss), consent persistence, recording upload retry without duplicates, discard cleanup, double-publish rejection, demo conversation language behaviour.
  - Original suites kept: questions, call-controls, conversation, i18n, topics.

## Remaining limitations (honest list)

- `app/web` is a faithful but fresh port; the *legacy* vanilla app in `public/` still works via `start:legacy` if any view regresses.
- Supabase mode needs manual verification with a running local Supabase (migrations are plain SQL, CLI-compatible).
- Render deployment, domains, auto-deploys: intentionally **not** done — deployment is a later task.
- Cross-family enforcement is proven in code + tests at the API layer; RLS policies are written but only exercised if the frontend queries Supabase directly (it goes through the server).
