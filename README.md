# Rooted · 林家家史书 — implementation brief

Build a laptop-first interactive prototype that preserves family members' memories in a family book before they are lost. Use `reference/Rooted - Family Film.html` as the visual and interaction reference; retain its cinematic warm dark palette and sample Lim family relationships where appropriate. `reference/Flow diagram.docx` contains the marked screen captures and requested removals. Implement a working app, not a slideshow. Do not expose an API key in client-side source. Keep existing sample relationships unless contradicted below.

## Priority order
1. Complete and rehearse the two-minute judge path end to end, including actual `am1` audio playback and a working microphone conversation with live transcript and save-to-book.
2. Make every other visible navigation path interactive with meaningful prepared sample data; hard-coded data is acceptable for sample family members.
3. Polish book animation, accessibility and additional content.

## Two-minute judge path
- 0:00–0:15: Landing → See a sample family → bookshelf → click The Lim Family. The physical-looking family book opens. Presenter: “We know Ah Ma as our grandmother. How much do we know about the life she lived before us?”
- 0:15–0:30: Within the book, turn to family introduction and illustrated family tree; select Ah Ma (Tan Siew Lan / 陈秀兰). The book turns to her portrait and profile.
- 0:30–1:05: Open her 1945 chapter. Play her **actual recorded voice** (`audio/am1.*`), with synchronized or clearly visible original Mandarin text (原文) and optional English translation. Allow voice to carry the emotional moment.
- 1:05–1:25: Flip quickly through 1962 kuih market, 1968 meeting Ah Kong, and 2020 video call. Show chapter contents and page numbers, not a horizontal road timeline.
- 1:25–1:50: Enable Elderly mode → Ah Ma’s page → large buttons “继续上次的故事” and “讲一个新故事” → choose one → call screen → live mic transcription → one context-aware AI reply, spoken if configured, with live transcript.
- 1:50–2:00: End call → review transcript/recording → save as a **draft** new page inside Ah Ma’s book. End with “Her family can still hear how she told it, in her own words.”

## Book information architecture
Family bookshelf → book cover → family introduction → family tree spread → individual person page (name, portrait, relationship, birthplace, dates where known) → contents → numbered story chapters → new story draft. Clicking The Lim Family must open the book; keep the tree, people and stories INSIDE the book. Book navigation uses visible next/previous page controls and clickable contents; keyboard navigation and a reduced-motion option are desirable. Preserve user's place when exiting and reopening. Each chapter includes year, title, location, age if known, narration/audio, verbatim 原文, translated text, optional photo, and a clearly labelled origin for narration. A family member's actual audio must never be passed off as generated speech. Preserve the exact original words separately from AI-created edited prose. Do not imply historical details beyond the supplied story.

## Elderly mode and voice-call experience
Elderly mode is an accessible UI state, not an elderly-only account: large high-contrast buttons, legible text, few choices, clear back/exit, clear recording/microphone state, forgiving taps; keep the same underlying book. When recording, switch to a calm voice-call layout with Ah Ma and the listening companion, big microphone and end-call controls, an obvious privacy/recording indicator, and a continuously updating transcript with speaker labels. On mic permission denial provide a visible retry and typed-input fallback. Keep the original audio and transcript together. Do not lose a session on refresh or accidental back navigation.

There are two distinct entry points: **continue previous conversation** loads the last unfinished session and a concise memory of what Ah Ma already said; **new story** begins a separate session and asks what she feels like sharing. In either mode respond to her actual words and ask at most one warm, specific follow-up at a time. Avoid lists, dates as a checklist, leading questions, repeated facts, quiz or interviewer tone. Permit long pauses, topic changes, mixed Malaysian Mandarin/English/Malay, and “I don't remember.” If she wants to stop, close naturally and offer to save a draft. AI must not invent memories or silently correct her facts. A saved draft can be edited or discarded before publishing to the family book. Conversation must be real and responsive if an API is configured; a clearly labelled local demo fallback may simulate responses when unavailable, without pretending they came from an AI service.

Speech implementation: prioritize actual microphone capture and **live incremental transcript**, with an API-supported Mandarin-capable streaming recognizer when available; test browser support and permissions on presentation laptop. Avoid treating final transcription after call as live. Speak assistant replies using a separate TTS voice if configured, never Ah Ma's cloned voice. Keep audio recording of Ah Ma with explicit user action. API credentials must be supplied via server environment variables; ship `.env.example` only. If provider is unspecified, choose a swappable implementation and document exactly which features work without credentials. Presenters can use a clearly labelled prerecorded rehearsal fallback if the venue mic fails.

## Sample audio and data
User will record nine real clips. Place `am1.mp3` (or `am1.wav`/`.m4a`, with matching manifest path) in `audio/` after receiving this folder; do not bundle a fake Ah Ma voice. Likewise `am2`–`am9`. Until present, show an honest “recording coming soon” state and still show the text. For presentation, `am1` is essential. The source of truth for all nine original scripts is `content/ah_ma_stories.md`. Assign each exact script to its matching ID and use it for 原文. The English translations are supporting copy; do not overwrite Mandarin original. All nine chapters must render. Jia Hui’s 2020 MCO story may link to Ah Ma’s 2020 story where present in HTML.

## Other paths
“Start your family” opens a working creation flow; a user can enter names/relationships and add a story and see it appear in a new book. User switching, family members, book contents, translation toggle, previous/next, elderly toggle, chapter details, and add-story controls must respond. Other family members may use the existing HTML’s sample stories. Remove the prototype disclaimer specified in the marked screenshots, and remove the “Ah Ma has a user / Pass the phone over: Switch to Ah Ma” prompt. Do not make non-demo paths dead buttons.

## Acceptance checks
- A new visitor can click through the entire judge path in two minutes on a laptop without hidden URLs or developer actions.
- `am1` is played as an actual supplied recording once added; 原文 displays its supplied Mandarin words. No synthetic clip is described as real.
- A microphone call displays interim transcript as speech arrives, maintains a coherent back-and-forth, and saves a new draft chapter with recorded audio and original transcript.
- Continue remembers the prior session; New starts another; AI never demands a fixed interview sequence.
- Elderly mode is visibly simpler, supports both recording choices and allows a user to end safely.
- Reload retains the book and draft; other visible controls have working paths. Document setup commands, supported browser, API configuration and a reproducible demo reset.
