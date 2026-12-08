# Rooted · 林家家史书 (The Lim Family History Book)

**Preserve your family's memories before they disappear.**

🔗 **Try it live: [https://rooted-family-book.onrender.com](https://rooted-family-book.onrender.com)** — click **"See a sample family"**, no sign-up needed.

🎬 **Watch the demo video: [https://youtu.be/aIDNGtuX1EY](https://youtu.be/aIDNGtuX1EY)**

> Rooted is a warm, book-style web app where Malaysian families record their elders' life stories through AI-assisted voice conversations — and keep them, in their own words, in a beautiful family book that generations can revisit.

<p>
<em>"One family, four generations, eight decades of Malaysian history."</em>
</p>

| | |
|---|---|
| ![Landing](docs/screenshots/landing.png) | ![Bookshelf](docs/screenshots/bookshelf.png) |
| ![Chapter with recording](docs/screenshots/chapter-recording.png) | ![Elderly mode](docs/screenshots/elderly-mode.png) |

## ⏱ The 60-second judge's walkthrough

1. Open the **[live app](https://rooted-family-book.onrender.com)** and click **"See a sample family"** → the bookshelf.
2. Open **The Lim family (林家, the Lim household)** → a hand-bound book with a cover, contents and a 4-generation family tree. Turn the pages with `‹` `›` or the arrow keys.
3. Go to **Ah Ma's page** (grandmother) and open **Chapter 1 · "Born as the Japanese left"** → press **▶**. You'll hear her **real recorded voice** playing alongside her 原文 (*yuánwén* — her exact original spoken words), highlighted as it plays, with the English translation kept separately below.
4. Click **"👵 Elderly mode"** (top right) → the storyteller's view: just two big buttons. Tap **"Tell a new story"** to see the voice-call screen — the consent checkbox, the pending family question, and the live transcript panel.
5. Explore **Questions** (the family's question inbox), **Timeline**, and **Discover** (topic coverage bars) from the top bar. Switch **App language** (English / 中文 / Bahasa Melayu) and the **Story text** toggle (English / Malay / Original) — they are independent.

**The moment to remember is step 3:** a grandmother's own voice, in her own words, inside a book her grandchildren can actually read.

---

## The story

Rooted began with a simple question: **how much do we really know about the life our grandmother lived before us?**

We know Ah Ma as the person who cooks too much food and packs extras for every visit. We don't know the girl who rose before dawn to sell kuih (traditional Malaysian cakes) at the Pasar Besar Ipoh (Ipoh's main market), the twelve-year-old shouting *Merdeka* (independence) in a crowded coffee shop in 1957, or the young mother who crossed to Kuala Lumpur with two bags and three children.

Her generation lived through the Japanese Occupation, the Emergency and the New Villages, independence, May 13, urbanisation, two financial crises and a pandemic — but those stories live only in their memories, and they are fading. They can't be found in newspapers or history books; to everyone else they were just ordinary lives. **To us, they are our story.**

Rooted is built on three beliefs:

1. **Original words matter.** A grandmother's own 原文 (*yuánwén* — her exact spoken words), her recording, her voice — is kept separate from translations and any AI-written notes. The family can still hear *how* she told it, not just what she said.
2. **Asking should be easy.** Family members leave questions in a shared inbox ("阿嬷，那个银手镯现在还在吗？" — *"Ah Ma, is that silver bangle still around?"*). A storyteller opens Elderly mode, sees two big buttons, and talks — a patient AI companion listens, replies in her language (Mandarin, Cantonese, Hokkien, Malay or English), and never interviews her or invents memories.
3. **Memory is knowledge.** A kuih mould carried from Ipoh to Cheras in 1980 helped feed the family through the 1997 crisis — and is still waiting for a granddaughter to learn the recipe. Preserved stories carry real, practical heritage, not just sentiment.

The result: stories stay connected to the people who lived them and the events that shaped them — one family, four generations, eight decades — told in their own words.

---

## Overview

A visitor opens the **bookshelf**, opens **the Lim family book (林家)**, and turns real-feeling pages: family introduction, illustrated family tree, individual profiles with permanent portraits, and numbered chapters with year · title · place. Ah Ma's real recording plays alongside her 原文 (original words), highlighted as it plays. In **Elderly mode**, the storyteller starts a voice call: her words appear live as she speaks, a warm AI companion replies aloud, and the conversation becomes a **draft chapter** the family reviews and publishes back into the book. Family members' **questions** wait in an inbox and are gently offered during calls. A **timeline** and **discovery topics** show what has been preserved and what is still waiting to be asked.

Everything is available in **English, 中文 (Chinese) and Bahasa Melayu (Malay)**, and the interface language is always separate from the story-text translation (English / Malay / 原文 original only).

| The voice call screen — consent first, family questions offered gently |
|---|
| ![Elderly call](docs/screenshots/elderly-call.png) |

## Tech stack

| Layer | Technology |
|---|---|
| Frontend (primary) | **React 19 + TypeScript + Vite** (`app/web`) |
| Frontend (legacy, unchanged) | Vanilla JS + HTML (`app/public`) — kept runnable via `npm run start:legacy` |
| Styling | Hand-written CSS (`styles.css`), Cormorant Garamond / Noto Serif SC / Inter, SVG scene illustrations — no UI framework |
| Backend | **Node.js (≥18) + Express** (`app/server-express.js`); original `node:http` server kept as legacy |
| Database | **Supabase PostgreSQL** with RLS policies (versioned SQL migrations in `supabase/migrations/`); JSON-file fallback for offline demo mode |
| Auth | **Supabase Auth** (email + password); storytellers are *person profiles* that need no login |
| File storage | **Supabase Storage**, private `recordings` / `photos` buckets with signed URLs |
| AI conversation | **ILMU** (YTL, Malaysia) / **Anthropic** / **OpenAI** — swappable via env, with a clearly labelled scripted demo fallback |
| Speech | ElevenLabs Scribe realtime STT + TTS (Cantonese/Mandarin/Malay/English), ILMU TTS, OpenAI TTS, or browser Web Speech — voice recording is always the real person, never cloned |
| Testing | Node's built-in test runner (`node --test`), 26 tests incl. the full question→call→draft→publish flow |
| Deployment | **Live on Render** — backend + built frontend served together at [rooted-family-book.onrender.com](https://rooted-family-book.onrender.com) |

## How to run

Requires **Node.js 18.17+** (20+ recommended). Chrome or Edge for the microphone.

```bash
# 1. Backend + demo mode (no database or API keys needed)
cd app
npm install
cp .env.example .env        # keys are optional; blank = labelled demo mode
npm test                    # 26 tests
npm start                   # → http://localhost:5173

# 2. Frontend development (hot reload; proxies /api to :5173)
npm run web:dev             # → http://localhost:5174

# 3. Frontend production build (served by Express at :5173)
npm run web:build
```

### Multi-user mode (Supabase)

```bash
supabase start              # local Supabase (Postgres + Auth + Storage)
supabase db reset           # applies supabase/migrations/ + labelled demo seed
supabase status             # copy URL, anon key, service_role key
```

Put them in `app/.env` (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) and `app/web/.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`), and create two **private** buckets: `recordings` and `photos` (see `supabase/storage/buckets.sql`). Restart `npm start` — the banner shows *Supabase Postgres + Storage (multi-user)*.

Without keys, everything still runs in demo mode: scripted AI replies labelled **DEMO**, sample families explicitly marked fictional, and a single demo user.

### AI keys (all optional)

Set in `app/.env` — see `app/.env.example` for the full list: `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `ILMU_API_KEY`, `ELEVENLABS_API_KEY` (+ `TTS_PROVIDER` / `STT_PROVIDER`). Provider code lives in `app/lib/ai.js`.

Ah Ma's real recordings go in `audio/` (`am1.*` … `am9.*`); the nine original scripts live in `content/ah_ma_stories.md` — the source of truth for her 原文 (original words).

## Features

**The family book**
- Bookshelf with hand-bound book covers; page-turning animation (with reduced-motion fallback)
- Family introduction, illustrated family tree, person profiles with permanent portraits
- Numbered chapters: year · title · place · age, with scene illustrations
- Real audio playback with karaoke-style 原文 (original-words) highlighting and waveform seek
- Story text toggle: English translation / Bahasa Melayu / 原文 original only — separate from UI language
- Timeline mixing dated chapters and newly published stories

**Recording stories**
- 👵 Elderly mode: two big buttons — continue the last unfinished story, or start a new one
- Voice call with **live transcript** (Web Speech or ElevenLabs Scribe), recording indicator, mute, typed fallback
- AI companion: warm, one follow-up at a time, replies in her language (incl. colloquial Cantonese), never invents memories, ends with `[[END]]` when she's done
- Explicit **consent step before any recording starts**; refresh never loses an uploaded recording (2-second chunked upload)
- Review screen: correct the transcript, AI-suggested title/year/place/summary (always kept separate from her exact words), save draft → publish

**Family collaboration**
- **Question inbox**: family members leave questions for a storyteller; during a call the oldest pending question is offered — she can answer, leave it for later (24h pause), just chat, or dismiss
- Multi-user: sign up / sign in, create a family, invite by code, join from a second device; family membership enforced on every API route and by database RLS
- Drafts are retry-safe (no duplicates), discarding cleans up recordings, publishing links the question to its answer
- Topic discovery bars showing which parts of a life have stories — and which still have "more to discover"

**Languages**
- Full UI in English, 中文 (Chinese), Bahasa Melayu (Malay); language switches preserve form values and live calls
- Interface language ≠ story translation; both are independently switchable

## Repository layout

```
app/
  server-express.js      Express API (primary backend)
  server.js              original node:http server (legacy)
  lib/ai.js              conversation providers, prompts, TTS/STT (unchanged design)
  lib/store.js           JSON-file store (demo mode)
  lib/supabase.js        Supabase auth/Postgres/Storage layer
  public/                legacy vanilla frontend
  web/                   React + TypeScript + Vite frontend (primary)
  tests/                 Node test suite (26 tests)
audio/                   Ah Ma's real recordings (am1…am9)
content/                 ah_ma_stories.md — source of truth for the 原文 scripts
docs/screenshots/        README screenshots
supabase/                SQL migrations, demo seed, storage buckets
```

## Project status

Built as a hackathon prototype. **The app is deployed and live at [https://rooted-family-book.onrender.com](https://rooted-family-book.onrender.com)** (backend + built frontend on Render). The multi-user upgrade (branch `feature/supabase-multitenant`, PR #2) added Supabase auth/database/storage and the React frontend; content work ("Four Generations, Eight Decades") continues on `content/four-generations`. See `app/README.multiuser.md` for upgrade details and remaining limitations.
