# Rooted · 林家家史书 (the app)

## Integrated branch

This branch combines the family-question, discovery, timeline, translation, and readability work with main's permanent Lim portraits, demo-reset guard, ILMU conversation provider, and ElevenLabs speech providers. A manually selected speech language takes priority over the interface language. Question-button actions are labelled separately from the storyteller's words and are excluded from the story text and AI story suggestions.

## Family questions and timeline

The interface can be switched between **English**, **中文**, and **Bahasa Melayu** from the landing page, top navigation, or an open dialog. The preference is saved in this browser. Language changes update labels in place, preserving entered form values, page position, and live call state. Original stories, personal questions, and transcripts retain their source text; the existing book translation controls choose supporting English/Malay text or original-only reading separately.

The selected interface language supplies the default speech-recognition language and opening greeting for a new call. A manually selected speech language or an active call keeps its current setting. Interface translations are maintained in `public/messages.js`, with in-place rendering and source-content exclusions in `public/i18n.js`. New interface copy should receive entries for Chinese and Malay. The Node app loads these automatically.

New calls now offer the oldest available pending question for that person, naming the family member who asked. The storyteller can answer, leave it for another day (offers pause for 24 hours), just chat for this session, or set the question aside. Common Mandarin, English, and Malay choice phrases work through the transcript, alongside explicit buttons. Continuing a conversation or adding to a chapter preserves that conversation instead of offering a new question. Set-aside questions can be restored from the inbox. Review includes a checkbox so an unrelated story can be saved without marking the question answered.

**Discover** opens five topic bars, also shown below bookshelf updates. Each counts three predefined conversation topics with saved stories for the selected person. Existing sample chapters have curated tags. New stories inherit tags from discovery questions, and families can change topics in review, draft editing, or chapter editing. Drafts and rehearsals do not increase coverage. Opening a bar shows source stories and prompts that can be sent to the inbox. Counts describe this prompt catalogue, rather than the completeness of a person's life.

The Node app now has **Questions** and **Timeline** in the top navigation. A question can be answered through the existing call or with a typed draft. Publishing marks the question answered and links back to the book. Removing that answer returns the question to pending. The shelf shows pending questions and recently published stories.

The timeline combines the book's dated chapters with newly published stories. Unknown years stay undated. The Lim sample book includes two new fictional accounts, set during the invasion of Malaya and May 1969. Each is labelled as fictional dialogue, with separate historical context linked to the Australian War Memorial or The Star / R.AGE. No recording is supplied for these fictional accounts. Existing original scripts and recordings retain their provenance.

Recording requires an explicit agreement before starting. Review allows transcript corrections while retaining the full original call transcript. Session saves and typed question answers support retries without duplicate drafts. Discarding an unsaved call deletes its session and recording files.

Run `npm test` for the HTTP regression suite. It uses temporary data and a local test server. Run `npm run check` for the original preflight. Test real microphone capture, browser recognition, and your configured AI provider on the presentation device before the demo.

Family/person edits still live in this browser. Questions, sessions, and drafts live on the Node server. Authentication, family access enforcement, and durable hosted storage remain future work. These additions target the standalone Node app. The removed legacy Artifact bundle remains excluded.

A laptop-first web app with a small Node server. It is the interactive family book from the brief: the bookshelf, the Lim family book (introduction, family tree, people, contents and numbered chapters), Ah Ma's **real `am1` recording** with her 原文, Elderly mode, a voice call with a **live microphone transcript** and AI replies, and saving the call as a **draft page** in Ah Ma's book.

## Quick start

You need Node.js 18 or newer and Chrome or Edge on the presentation laptop.

```bash
cd Rooted_Family_Book/app
npm install
cp .env.example .env      # then add your API key (see "API configuration")
npm run check             # pre-flight: am1, the nine 原文 scripts, and one test AI reply
npm start                 # → http://localhost:5173
```

Open **http://localhost:5173** in Chrome. Use `localhost`, not the laptop's IP address, because browsers only allow the microphone on `localhost` or HTTPS.

The app expects to sit inside `Rooted_Family_Book/`. It reads:
- `../audio/am1.*` … `am9.*` for Ah Ma's recordings. Any of `.m4a .mp3 .wav .ogg .webm .aac .mp4` works. An optional `../audio/manifest.json` such as `{"am1": "am1.m4a"}` decides the order when several formats exist.
- `../content/ah_ma_stories.md` is the source of truth for the nine 原文 scripts. Ah Ma's chapters always show the text from this file, and her 原文 can't be edited in the app.

`am1` was supplied as `am1.mp4` (AAC audio, 18 s). `am1.m4a` (the same audio stream, copied without re-encoding) and `am1.mp3` were added beside it for wider browser support. All three are her real voice, and the app tries them in that order. `am2` to `am9` show an honest "Recording coming soon" until you drop the files into `audio/`, with no rebuild needed.

## Supported browser

| | Chrome / Edge (desktop) | Safari | Firefox |
|---|---|---|---|
| Book, tree, am1 playback, drafts | ✓ | ✓ | ✓ |
| Live transcript (Web Speech API) | ✓ (needs internet) | partial | ✗ (type instead) |
| Call recording (MediaRecorder) | ✓ | ✓ | ✓ |

**Present on desktop Chrome or Edge.** The live transcript uses the browser's speech recognition. Chrome streams the microphone audio to its speech service and returns interim words as she speaks, so the laptop needs internet. Mandarin (华语, `zh-CN`) is the default for Ah Ma. English, Malay and Cantonese can be chosen on the call screen. On the first call, Chrome asks for microphone permission: click **Allow**.

## API configuration

Keys live only in the server's environment (`.env`). Nothing secret is sent to the browser.

| Variable | Default | What it does |
|---|---|---|
| `AI_PROVIDER` | `auto` | `auto`, `anthropic`, `openai` or `demo`. `auto` picks Anthropic if its key is set, then OpenAI, then demo. |
| `ANTHROPIC_API_KEY` | | Anthropic API, one of the supported providers. |
| `ANTHROPIC_MODEL` | `claude-opus-5-5` | For snappier replies on a slow venue network you can try `claude-sonnet-5-5` or `claude-haiku-5-5`. |
| `ANTHROPIC_EFFORT` | `low` | Low effort keeps call replies quick. |
| `OPENAI_API_KEY`, `OPENAI_MODEL`, `OPENAI_BASE_URL` | | Alternative provider, or any OpenAI-compatible endpoint. |
| `TTS_PROVIDER` | `browser` | Rooted's spoken replies: `browser` uses the laptop's built-in voice, and `openai` uses OpenAI TTS (needs `OPENAI_API_KEY`). Either way it is a separate computer voice and never Ah Ma's. |
| `DEMO_ON_ERROR` | `true` | If the AI service fails mid-call, the app answers with a demo line and shows a warning instead of stalling. |
| `PORT`, `HOST` | `5173`, `127.0.0.1` | |
| `ILMU_API_KEY`, `ILMU_MODEL`, `ILMU_BASE_URL` | `ilmu-mini-v3.3`, `https://api.ilmu.ai/v1` | ILMU (YTL AI Labs, Malaysia) for replies. Set `AI_PROVIDER=ilmu` to use it when an Anthropic key is also present. `npm run check` lists the models your key can use. |
| `STT_PROVIDER` | `browser` | `elevenlabs` streams the microphone to ElevenLabs Scribe realtime (Cantonese, Mandarin, Malay, English; adds an "Auto (mixed)" language). The browser gets only a single-use token; the key stays on the server. |
| `ELEVENLABS_API_KEY`, `ELEVENLABS_STT_MODEL` | `scribe_v2_realtime` | Needed for `STT_PROVIDER=elevenlabs` and `TTS_PROVIDER=elevenlabs`. |
| `TTS_PROVIDER=ilmu`, `ILMU_TTS_VOICE`, `ILMU_TTS_SPEED` | `voice_1`, `1` | ILMU's Malaysian voice for Rooted's replies: Malay, English, Mandarin and Cantonese (Cantonese replies are sent as `yue`). Five voices: `voice_1`/`voice_4` female, `voice_2`/`voice_3`/`voice_5` male. |
| `ELEVENLABS_VOICE_ID`, `ELEVENLABS_TTS_MODEL` | `eleven_v3` | `TTS_PROVIDER=elevenlabs` speaks Rooted's replies with a Voice Library voice (Cantonese via `yue`). Never clone Ah Ma's voice for the companion. |

The call screen's language menu is sent to the AI, so choosing 粤语 makes the companion answer in colloquial Cantonese.

To swap providers, change `AI_PROVIDER` and restart. All provider code is in `lib/ai.js`: `reply()` for conversation turns, `suggestChapter()` for the draft's title, summary and translation, and `speak()` for TTS.

### What works without any key (demo mode)

Everything except the AI itself. You still get the book, real am1 playback, Elderly mode, the call screen with **real microphone capture, recording and the live transcript**, typing, saving and editing drafts, and all the other paths. Conversation replies come from a small local script. They respond to a few things she says (rain, kuih, "不记得", wanting to stop) and otherwise echo her last words back as a question. Every such reply is labelled **DEMO** on screen and in the transcript, and the call screen says no AI service is connected. Draft titles and summaries become a basic placeholder for the family to edit.

### With a key

The AI replies to her actual words in her language, asks at most one warm follow-up at a time, never invents memories or corrects her, lets her say "I don't remember" or change topic, and closes naturally when she wants to stop. The draft then offers it to the family to save. The system prompt is `systemPrompt()` in `lib/ai.js`. After the call, the AI suggests a title, a summary and translations using only what she said. These stay separate from her exact transcribed words.

## The two-minute judge path

1. Landing → **See a sample family** → click **The Lim family** → **Open the book**.
2. **See the family tree →** → click **Ah Ma (陈秀兰)**: her portrait and profile, with her chapters and page numbers.
3. **Open chapter 1 · 1945** → ▶ plays her real voice. The 原文 highlights along with it (approximately), and the English translation sits underneath. **EN / BM / 原文** in the top bar switches the translation.
4. Go back to Ah Ma's page (the button on the chapter) and click **1962**, **1968** and **2020** in her contents. Or use ‹ › or the arrow keys.
5. Click **👵 Elderly mode** in the top bar. Ah Ma's page appears with two big buttons, **继续上次的故事** and **讲一个新故事**.
6. Pick one, press **Start call**, and speak. Words appear live, and Rooted answers aloud with its own computer voice. The red bar shows the recording state the whole time. Tap the mic to mute or to cut in.
7. Press **End**, review the recording and transcript, then **Save as a draft page in Ah Ma's book**. The closing screen reads "Her family can still hear how she told it, in her own words." **Open the draft page →** shows it inside her book.

"Continue" picks up a seeded unfinished conversation from three days earlier (about 1997, which stopped at "有一天下大雨，我……"). After you save it, the next "continue" picks up whatever is still unfinished.

**If the venue mic fails:** on the call screen, **Mic failed? Rehearsal script** types three scripted lines (two of them her own words from the book) into the transcript so the conversation and save flow still run. It is labelled REHEARSAL on screen, nothing is recorded, and the saved draft is labelled "Rehearsal script". You can also type in the box under the transcript at any time.

## Demo reset

Do one of these:
- In the app, go to **⚙ → Reset demo** (tap twice). This clears the browser's book changes and the server's sessions, drafts and call recordings, then reloads.
- Open **http://localhost:5173/?reset=1**.
- Run `npm run reset` with the server stopped or running. This resets the server side; also open `/?reset=1` once to clear the browser side.

The reset restores the sample Lim and Wong families and re-seeds Ah Ma's unfinished 1997 conversation. It never touches `audio/` or `content/`.

## What is stored where

- **Browser (localStorage):** the books, people and chapter edits, families you create, the current user, Elderly mode, and your place in each book. Reloading or closing and reopening returns you to the same page.
- **Server (`app/data/`):** call sessions (saved after every turn, so a refresh or accidental back never loses the conversation, and an in-progress call shows a "Return to it" pill), recordings (uploaded every 2 seconds while recording), and draft pages. Delete `data/` or use the reset to clear them.

## Other paths that work

Start your family (enter names and relationships plus a first story, and a new book appears on the shelf with its tree) · switch user (Jia Hui, Ah Ma, Mama; switching to Ah Ma turns on Elderly mode) · the Wong family book · add a family member · edit a person (with an optional portrait photo) · add a story by voice call or by typing (it becomes a draft) · More ⋯ on any chapter (notes, people, "ask next time", edit, attach a real recording, add a photo, remove) · Add more to this story (a call about that chapter) · publish or discard drafts · Jia Hui's 2020 MCO story links to Ah Ma's 2020 story · reduce-motion setting · keyboard (← → turn pages, Space plays or pauses the recording, Esc closes dialogs).

## Notes and limits

- The live transcript depends on the browser's speech service. Mixed Mandarin, Hokkien, Malay and English will come out imperfect, so the family can fix recognition mistakes in a draft's 原文 before publishing.
- Chrome's recordings are WebM/Opus. If `ffmpeg` is installed, the server repackages them (without re-encoding) after each call so players can show the length and seek. Without ffmpeg they still play.
- The prototype disclaimer and the "Ah Ma has a user · Pass the phone over" prompt from the reference were removed, as the flow diagram asked.
- Sample families are made up for the demo, apart from Ah Ma's recording and her nine scripts.
