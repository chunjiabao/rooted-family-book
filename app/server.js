// Rooted · 林家家史书 — small zero-framework Node server.
// Serves the app, Ah Ma's real recordings, and the API (conversation, sessions, drafts).
// API keys live only here, in environment variables (see .env.example).
import http from 'node:http';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from './lib/env.js';
import { Store } from './lib/store.js';
import { parseStories } from './lib/scripts.js';
import { resolveConfig, reply, suggestChapter, speak, elevenSttToken } from './lib/ai.js';

const here = path.dirname(fileURLToPath(import.meta.url));
loadEnv(path.join(here, '.env'));

const PORT = Number(process.env.PORT || 5173);
const HOST = process.env.HOST || '127.0.0.1';
const BOOK_DIR = path.resolve(here, process.env.BOOK_DIR || '..');
const AUDIO_DIR = path.resolve(here, process.env.AUDIO_DIR || path.join(BOOK_DIR, 'audio'));
const STORIES_MD = path.resolve(here, process.env.STORIES_FILE || path.join(BOOK_DIR, 'content', 'ah_ma_stories.md'));
const DATA_DIR = path.resolve(here, process.env.DATA_DIR || 'data');
const PUBLIC = path.join(here, 'public');

const store = new Store(DATA_DIR);
const cfg = resolveConfig();

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif',
  '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.mp4': 'audio/mp4', '.aac': 'audio/aac', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.oga': 'audio/ogg', '.webm': 'audio/webm', '.ico': 'image/x-icon',
};
// Prefer the MP3 copy for broad browser compatibility; M4A/MP4 remain fallbacks.
const AUDIO_EXT = ['.mp3', '.m4a', '.wav', '.ogg', '.webm', '.aac', '.mp4'];

/* ------------------------------------------------------------------ audio manifest */
// am1..am9: an explicit audio/manifest.json wins; otherwise any am<N>.<ext> found in audio/.
function audioManifest() {
  const out = {};
  let explicit = {};
  try { explicit = JSON.parse(fs.readFileSync(path.join(AUDIO_DIR, 'manifest.json'), 'utf8')); } catch {}
  let files = [];
  try { files = fs.readdirSync(AUDIO_DIR); } catch {}
  for (let i = 1; i <= 9; i++) {
    const id = 'am' + i;
    const list = [];
    const ex = explicit[id];
    for (const f of (Array.isArray(ex) ? ex : ex ? [ex] : [])) if (files.includes(path.basename(f))) list.push(path.basename(f));
    for (const ext of AUDIO_EXT) if (files.includes(id + ext) && !list.includes(id + ext)) list.push(id + ext);
    if (list.length) out[id] = { sources: list.map(f => ({ src: '/audio/' + encodeURIComponent(f), type: MIME[path.extname(f).toLowerCase()] || 'audio/mpeg' })), origin: 'recorded', speaker: 'Ah Ma (Tan Siew Lan)' };
  }
  return out;
}

/* ------------------------------------------------------------------ helpers */
function send(res, code, body, headers = {}) {
  const isBuf = Buffer.isBuffer(body);
  const data = isBuf || typeof body === 'string' ? body : JSON.stringify(body);
  res.writeHead(code, { 'Content-Type': isBuf ? 'application/octet-stream' : typeof body === 'string' ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(data);
}
function readBody(req, limit = 40 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = []; let n = 0;
    req.on('data', c => { n += c.length; if (n > limit) { reject(Object.assign(new Error('Body too large'), { status: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
async function readJSON(req) {
  const b = await readBody(req);
  if (!b.length) return {};
  try { return JSON.parse(b.toString('utf8')); } catch { throw Object.assign(new Error('Invalid JSON'), { status: 400 }); }
}
function serveFile(req, res, file, { cache = false } = {}) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'Not found');
    const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const base = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': cache ? 'public, max-age=300' : 'no-cache' };
    const range = req.headers.range;
    if (range) {
      const m = /bytes=(\d*)-(\d*)/.exec(range);
      let start = m && m[1] ? parseInt(m[1], 10) : 0;
      let end = m && m[2] ? parseInt(m[2], 10) : st.size - 1;
      if (m && !m[1] && m[2]) { start = Math.max(0, st.size - parseInt(m[2], 10)); end = st.size - 1; }
      if (start >= st.size || end >= st.size || start > end) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
      res.writeHead(206, { ...base, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1 });
      if (req.method === 'HEAD') return res.end();
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { ...base, 'Content-Length': st.size });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}
function safeJoin(root, rel) {
  const p = path.resolve(root, '.' + path.sep + decodeURIComponent(rel).replace(/^[/\\]+/, ''));
  return p.startsWith(root + path.sep) || p === root ? p : null;
}
const pub = s => s && { ...s, audio: (s.audio || []).map(a => ({ ...a })) };

// Browser MediaRecorder files have no duration header; if ffmpeg is installed, remux (no re-encode) so players can seek.
const HAS_FFMPEG = (() => { try { return spawnSync('ffmpeg', ['-version'], { timeout: 4000 }).status === 0; } catch { return false; } })();
function finalizeAudio(s) {
  if (!HAS_FFMPEG) return false;
  for (const a of s.audio || []) {
    if (a.final) continue;
    const f = path.join(store.recDir, a.file), tmp = f + '.fix' + path.extname(f);
    const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', f, '-c', 'copy', tmp], { timeout: 20000 });
    if (r.status === 0 && fs.existsSync(tmp) && fs.statSync(tmp).size > 0) { fs.renameSync(tmp, f); a.final = true; } else fs.rmSync(tmp, { force: true });
  }
  return true;
}

/* ------------------------------------------------------------------ API */
async function api(req, res, url) {
  const p = url.pathname;
  const m = (re) => p.match(re);

  if (p === '/api/config' && req.method === 'GET') {
    return send(res, 200, {
      provider: cfg.provider, model: cfg.model, live: cfg.provider !== 'demo', missingKey: cfg.missingKey,
      tts: cfg.tts, stt: cfg.stt === 'elevenlabs' ? 'elevenlabs' : 'browser-web-speech', sttModel: cfg.sttModel,
      audioDir: path.relative(here, AUDIO_DIR) || '.', storiesFile: path.relative(here, STORIES_MD),
    });
  }
  if (p === '/api/manifest' && req.method === 'GET') return send(res, 200, audioManifest());
  if (p === '/api/scripts' && req.method === 'GET') return send(res, 200, parseStories(STORIES_MD));

  if (p === '/api/questions' && req.method === 'GET') {
    const book = url.searchParams.get('book');
    return send(res, 200, store.db.questions.filter(q => !book || q.book === book));
  }
  if (p === '/api/questions' && req.method === 'POST') {
    const b = await readJSON(req);
    const text = String(b.text || '').trim();
    if (!b.book || !b.person || !text || text.length > 1000) return send(res, 400, { error: 'Choose a family member and enter a question of up to 1,000 characters.' });
    const q = { id: store.id('q'), book: String(b.book), person: String(b.person), text, by: String(b.by || 'Family').slice(0, 100), topicIds: Array.isArray(b.topicIds) ? b.topicIds.filter(x => typeof x === 'string').slice(0, 15) : [], status: 'pending', created: Date.now(), sample: false };
    store.db.questions.push(q); store.save();
    return send(res, 200, q);
  }

  // ---- conversation
  if (p === '/api/chat' && req.method === 'POST') {
    const body = await readJSON(req);
    if (!body.person || !body.person.call) return send(res, 400, { error: 'person is required' });
    try {
      const r = await reply(cfg, body);
      if (!r.reply) return send(res, 200, { reply: body.messages?.some(x => x.role === 'me') ? '嗯，我在听。' : '你好！', end: false, source: r.source, note: 'empty reply' });
      return send(res, 200, r);
    } catch (e) {
      console.error('[chat] provider error:', e.status || '', e.message);
      if ((process.env.DEMO_ON_ERROR || 'true') !== 'false') {
        const { demoReply } = await import('./lib/ai.js');
        return send(res, 200, { ...demoReply(body), source: 'demo', fallback: true, note: `The ${cfg.provider} service did not answer (${e.status || e.code || 'network'}), so this reply is a scripted demo line.` });
      }
      return send(res, 502, { error: 'The AI service did not answer (' + (e.status || e.code || 'network') + '). Check the API key and network, or switch to demo mode.', detail: String(e.message || '').slice(0, 300) });
    }
  }
  if (p === '/api/suggest' && req.method === 'POST') {
    const body = await readJSON(req);
    try { return send(res, 200, await suggestChapter(cfg, body)); }
    catch (e) { console.error('[suggest]', e.message); return send(res, 200, { title: '', year: '', place: '', summary: '', en: '', ms: '', source: 'none', note: 'AI suggestion unavailable: ' + (e.status || e.message) }); }
  }
  if (p === '/api/tts' && req.method === 'POST') {
    const body = await readJSON(req);
    try {
      const buf = await speak(cfg, String(body.text || ''), String(body.lang || ''));
      if (!buf) return send(res, 204, '');
      return send(res, 200, buf, { 'Content-Type': 'audio/mpeg' });
    } catch (e) { console.error('[tts]', e.message); return send(res, 502, { error: 'TTS failed' }); }
  }

  if (p === '/api/stt-token' && req.method === 'POST') {
    if (cfg.stt !== 'elevenlabs') return send(res, 404, { error: 'ElevenLabs speech recognition is not configured' });
    try { return send(res, 200, { token: await elevenSttToken(), model: cfg.sttModel }); }
    catch (e) { console.error('[stt-token]', e.message); return send(res, 502, { error: 'Could not get an ElevenLabs token: ' + String(e.message).slice(0, 200) }); }
  }

  // ---- sessions
  if (p === '/api/sessions' && req.method === 'GET') {
    const book = url.searchParams.get('book'), person = url.searchParams.get('person');
    const list = store.db.sessions.filter(s => (!book || s.book === book) && (!person || s.person === person)).sort((a, b) => b.updated - a.updated);
    return send(res, 200, list.map(pub));
  }
  if (p === '/api/sessions' && req.method === 'POST') {
    const b = await readJSON(req);
    const question = b.question && store.db.questions.find(q => q.id === b.question);
    if (b.question && (!question || question.book !== b.book || question.person !== b.person || question.status !== 'pending')) return send(res, 400, { error: 'This question is unavailable for this family member.' });
    const offered = !question && !['continue', 'more'].includes(b.mode) ? store.db.questions
      .filter(q => q.book === b.book && q.person === b.person && q.status === 'pending' && !(q.deferredUntil > Date.now()))
      .sort((a, b) => a.created - b.created)[0] : null;
    const s = {
      questionOffer: offered ? { id: offered.id, text: offered.text, by: offered.by, sample: !!offered.sample } : null,
      questionDecision: question ? 'accept' : null,
      question: question?.id || null, questionText: question?.text || '', questionBy: question?.by || '', questionSample: !!question?.sample, topicIds: question?.topicIds || [], consent: null,
      id: store.id('s'), book: b.book, person: b.person, personName: b.personName || '', mode: ['continue', 'more'].includes(b.mode) ? b.mode : 'new',
      status: 'active', created: Date.now(), updated: Date.now(), messages: [], audio: [], memory: String(b.memory || '').slice(0, 4000), topic: b.topic || '', continues: b.continues || null,
    };
    store.db.sessions.push(s); store.save();
    return send(res, 200, s);
  }
  let mm;
  if ((mm = m(/^\/api\/questions\/([\w-]+)\/reopen$/)) && req.method === 'POST') {
    const q = store.db.questions.find(q => q.id === mm[1]);
    if (!q) return send(res, 404, { error: 'Question not found.' });
    if (q.status === 'answered') return send(res, 409, { error: 'This question already has an answer.' });
    q.status = 'pending'; delete q.deferredUntil; store.save();
    return send(res, 200, q);
  }
  if ((mm = m(/^\/api\/sessions\/([\w-]+)\/question$/)) && req.method === 'POST') {
    const s = store.db.sessions.find(s => s.id === mm[1]);
    if (!s) return send(res, 404, { error: 'Session not found.' });
    const { choice } = await readJSON(req);
    if (!['accept', 'later', 'dismiss', 'chat'].includes(choice)) return send(res, 400, { error: 'Choose an answer option.' });
    if (s.questionDecision === choice) return send(res, 200, pub(s));
    if (!s.questionOffer || s.questionDecision || ['saved', 'discarded'].includes(s.status)) return send(res, 409, { error: 'This question offer has already been handled.' });
    const q = store.db.questions.find(q => q.id === s.questionOffer.id && q.book === s.book && q.person === s.person);
    if (!q || q.status !== 'pending') return send(res, 409, { error: 'This question is no longer waiting for an answer.' });
    if (choice === 'accept') { s.question = q.id; s.questionText = q.text; s.questionBy = q.by; s.questionSample = !!q.sample; s.topicIds = q.topicIds || []; }
    if (choice === 'later') q.deferredUntil = Date.now() + 86400000;
    if (choice === 'dismiss') q.status = 'dismissed';
    s.questionDecision = choice; s.updated = Date.now(); store.save();
    return send(res, 200, pub(s));
  }
  if ((mm = m(/^\/api\/sessions\/([\w-]+)$/))) {
    const s = store.db.sessions.find(x => x.id === mm[1]);
    if (!s) return send(res, 404, { error: 'No such session' });
    if (req.method === 'GET') return send(res, 200, pub(s));
    if (req.method === 'DELETE') {
      if (store.db.drafts.some(d => d.session === s.id)) return send(res, 409, { error: 'Remove the saved story from the book first.' });
      for (const a of s.audio || []) fs.rmSync(path.join(store.recDir, path.basename(a.file)), { force: true });
      store.db.sessions = store.db.sessions.filter(x => x.id !== s.id); store.save();
      return send(res, 200, { ok: true });
    }
    if (req.method === 'PUT' || req.method === 'POST') {
      const b = await readJSON(req);
      for (const k of ['messages', 'status', 'memory', 'topic', 'mode', 'lang']) if (k in b) s[k] = b[k];
      if (b.consent === true && !s.consent) s.consent = { agreed: true, at: Date.now() };
      s.updated = Date.now(); store.save();
      return send(res, 200, pub(s));
    }
  }
  // Recording chunks, appended as they arrive so a refresh never loses what was already said.
  if ((mm = m(/^\/api\/sessions\/([\w-]+)\/audio$/)) && req.method === 'POST') {
    const s = store.db.sessions.find(x => x.id === mm[1]);
    if (!s) return send(res, 404, { error: 'No such session' });
    const seg = String(url.searchParams.get('seg') || '0').replace(/\D/g, '') || '0';
    const ext = (url.searchParams.get('ext') || 'webm').replace(/[^a-z0-9]/gi, '').slice(0, 5) || 'webm';
    const name = `${s.id}-${seg}.${ext}`;
    const buf = await readBody(req);
    fs.appendFileSync(path.join(store.recDir, name), buf);
    const ex = s.audio.find(a => a.file === name); if (ex) ex.final = false;
    if (!s.audio.find(a => a.file === name)) { s.audio.push({ file: name, url: '/recordings/' + name, seg: Number(seg), started: Date.now() }); }
    s.updated = Date.now(); store.save();
    return send(res, 200, { ok: true, file: name, bytes: fs.statSync(path.join(store.recDir, name)).size });
  }

  if ((mm = m(/^\/api\/sessions\/([\w-]+)\/finalize$/)) && req.method === 'POST') {
    const s = store.db.sessions.find(x => x.id === mm[1]);
    if (!s) return send(res, 404, { error: 'No such session' });
    finalizeAudio(s); store.save();
    return send(res, 200, pub(s));
  }

  // ---- drafts (new pages inside the book; editable/discardable before publishing)
  if (p === '/api/drafts' && req.method === 'GET') {
    const book = url.searchParams.get('book');
    return send(res, 200, store.db.drafts.filter(d => !book || d.book === book));
  }
  if (p === '/api/drafts' && req.method === 'POST') {
    const b = await readJSON(req);
    if (b.clientId) {
      const saved = store.db.drafts.find(d => d.clientId === b.clientId && d.book === b.book && d.person === b.person);
      if (saved) return send(res, 200, saved);
    }
    const session = b.session && store.db.sessions.find(x => x.id === b.session);
    if (b.session && (!session || session.book !== b.book || session.person !== b.person || session.status === 'discarded')) return send(res, 400, { error: 'The recording session does not match this story.' });
    const existing = session && store.db.drafts.find(d => d.session === session.id);
    if (existing) return send(res, 200, existing);
    const questionId = b.answersQuestion === false ? null : session?.question || b.question || null;
    const question = questionId && store.db.questions.find(q => q.id === questionId);
    if (questionId && (!question || question.book !== b.book || question.person !== b.person)) return send(res, 400, { error: 'The question does not match this story.' });
    if (!String(b.original || '').trim()) return send(res, 400, { error: 'Add the storyteller’s words before saving.' });
    const d = {
      clientId: String(b.clientId || '').slice(0, 100), question: questionId, questionText: question?.text || '',
      topicIds: Array.isArray(b.topicIds) ? b.topicIds.filter(x => typeof x === 'string').slice(0, 15) : question?.topicIds || [],
      id: store.id('d'), book: b.book, person: b.person, status: 'draft', created: Date.now(), updated: Date.now(),
      title: b.title || 'Untitled story', y: b.y ? Number(b.y) || null : null, place: b.place || '', scene: b.scene || 'generic',
      original: b.original || '',          // her exact words, verbatim from the transcript, never AI-edited
      transcript: b.transcript || [],      // the whole call, with speaker labels
      sum: b.sum || '', en: b.en || '', ms: b.ms || '', aiSource: b.aiSource || '',
      session: b.session || null, by: b.by || '', origin: b.origin || 'call',
      audio: [],
    };
    const s = b.session && store.db.sessions.find(x => x.id === b.session);
    if (s) { finalizeAudio(s); d.audio = s.audio.map(a => ({ ...a })); s.status = 'saved'; s.draft = d.id; s.updated = Date.now(); }
    store.db.drafts.push(d); store.save();
    return send(res, 200, d);
  }
  if ((mm = m(/^\/api\/drafts\/([\w-]+)$/))) {
    const i = store.db.drafts.findIndex(x => x.id === mm[1]);
    if (i < 0) return send(res, 404, { error: 'No such draft' });
    const d = store.db.drafts[i];
    if (req.method === 'PUT') {
      const b = await readJSON(req);
      if (b.status && !['draft', 'published'].includes(b.status)) return send(res, 400, { error: 'Invalid story status.' });
      const question = d.question && store.db.questions.find(q => q.id === d.question);
      if (b.status === 'published' && question?.answerStory && question.answerStory !== d.id) return send(res, 409, { error: 'This question already has a published answer.' });
      for (const k of ['title', 'y', 'place', 'sum', 'en', 'ms', 'status', 'scene', 'original']) if (k in b) d[k] = b[k];
      if (Array.isArray(b.topicIds)) d.topicIds = b.topicIds.filter(x => typeof x === 'string').slice(0, 15);
      if (question && d.status === 'published') { question.status = 'answered'; question.answerStory = d.id; }
      if (question && d.status === 'draft' && question.answerStory === d.id) { question.status = 'pending'; delete question.answerStory; }
      d.updated = Date.now(); store.save();
      return send(res, 200, d);
    }
    if (req.method === 'DELETE') {
      store.db.drafts.splice(i, 1);
      const question = store.db.questions.find(q => q.answerStory === d.id);
      if (question) { question.status = 'pending'; delete question.answerStory; }
      const s = d.session && store.db.sessions.find(x => x.id === d.session);
      if (s) { s.status = 'discarded'; }
      for (const a of d.audio || []) if (!store.db.drafts.some(o => o.audio?.some(x => x.file === a.file))) fs.rmSync(path.join(store.recDir, a.file), { force: true });
      store.save();
      return send(res, 200, { ok: true });
    }
  }
  // Attach a real recording to an existing chapter (e.g. a WhatsApp voice note).
  if (p === '/api/upload' && req.method === 'POST') {
    const ext = (url.searchParams.get('ext') || 'm4a').replace(/[^a-z0-9]/gi, '').slice(0, 5);
    const name = store.id('u') + '.' + ext;
    fs.writeFileSync(path.join(store.recDir, name), await readBody(req));
    return send(res, 200, { url: '/recordings/' + name });
  }
  if (p === '/api/reset' && req.method === 'POST') { store.reset(); return send(res, 200, { ok: true }); }
  return send(res, 404, { error: 'Unknown API route' });
}

/* ------------------------------------------------------------------ router */
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    if (url.pathname.startsWith('/audio/')) {
      const f = safeJoin(AUDIO_DIR, url.pathname.slice('/audio/'.length));
      return f ? serveFile(req, res, f) : send(res, 403, 'Forbidden');
    }
    if (url.pathname.startsWith('/recordings/')) {
      const f = safeJoin(store.recDir, url.pathname.slice('/recordings/'.length));
      return f ? serveFile(req, res, f) : send(res, 403, 'Forbidden');
    }
    let rel = url.pathname === '/' ? '/index.html' : url.pathname;
    const f = safeJoin(PUBLIC, rel);
    if (!f) return send(res, 403, 'Forbidden');
    if (!fs.existsSync(f)) return serveFile(req, res, path.join(PUBLIC, 'index.html'));
    return serveFile(req, res, f);
  } catch (e) {
    console.error(e);
    send(res, e.status || 500, { error: e.message || 'Server error' });
  }
});

server.listen(PORT, HOST, () => {
  const am = Object.keys(audioManifest());
  const st = parseStories(STORIES_MD);
  console.log(`\n  Rooted · 林家家史书 running at http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
  console.log(`  Conversation: ${cfg.provider === 'demo' ? 'DEMO fallback (no API key set; replies are scripted and labelled as demo)' : cfg.provider + ' · ' + cfg.model}${cfg.missingKey ? '  [!] AI_PROVIDER asks for ' + cfg.missingKey + ' but it is not set' : ''}`);
  console.log(`  Companion voice: ${cfg.tts === 'openai' ? 'OpenAI TTS (' + cfg.ttsVoice + ')' : cfg.tts === 'elevenlabs' ? 'ElevenLabs (' + (process.env.ELEVENLABS_TTS_MODEL || 'eleven_v3') + ')' : 'browser speech synthesis'}${cfg.ttsWanted === 'elevenlabs' && cfg.tts !== 'elevenlabs' ? '  [!] TTS_PROVIDER=elevenlabs needs ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID' : ''}`);
  console.log(`  Live transcript: ${cfg.stt === 'elevenlabs' ? 'ElevenLabs Scribe realtime (' + cfg.sttModel + ')' : 'browser Web Speech API (Chrome/Edge)'}${cfg.sttWanted === 'elevenlabs' && cfg.stt !== 'elevenlabs' ? '  [!] STT_PROVIDER=elevenlabs needs ELEVENLABS_API_KEY' : ''}`);
  console.log(`  Recordings found in ${AUDIO_DIR}: ${am.length ? am.join(', ') : 'none'}`);
  console.log(`  Original scripts: ${st.ok ? st.stories.length + ' from ' + STORIES_MD : 'NOT FOUND at ' + STORIES_MD}\n`);
});
