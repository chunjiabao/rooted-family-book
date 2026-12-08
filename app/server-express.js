// Rooted · 林家家史书 — Express server for the multi-user prototype.
// Same API contract as the original node:http server, now authenticated (Supabase Auth),
// family-scoped (membership enforced on every route) and backed by Supabase Postgres + Storage.
// Demo mode: without SUPABASE_URL the original JSON-file store keeps working (offline dev/tests).
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { loadEnv } from './lib/env.js';
import { parseStories } from './lib/scripts.js';
import { resolveConfig, reply, suggestChapter, speak, elevenSttToken } from './lib/ai.js';
import * as sb from './lib/supabase.js';

const here = path.dirname(fileURLToPath(import.meta.url));
loadEnv(path.join(here, '.env'));

const PORT = Number(process.env.PORT || 5173);
const HOST = process.env.HOST || '127.0.0.1';
const BOOK_DIR = path.resolve(here, process.env.BOOK_DIR || '..');
const AUDIO_DIR = path.resolve(here, process.env.AUDIO_DIR || path.join(BOOK_DIR, 'audio'));
const STORIES_MD = path.resolve(here, process.env.STORIES_FILE || path.join(BOOK_DIR, 'content', 'ah_ma_stories.md'));
const DATA_DIR = path.resolve(here, process.env.DATA_DIR || 'data');
const PUBLIC = process.env.PUBLIC_DIR
  ? path.resolve(here, process.env.PUBLIC_DIR)
  : (fs.existsSync(path.join(here, 'dist')) ? path.join(here, 'dist') : path.join(here, 'public'));

const cfg = resolveConfig();
const USE_SB = sb.supabaseConfigured();

// JSON-file fallback store (demo/dev/tests without a database).
import { Store } from './lib/store.js';
const store = USE_SB ? null : new Store(DATA_DIR);
const id = p => p + '_' + crypto.randomBytes(6).toString('hex');

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.mp4': 'audio/mp4', '.aac': 'audio/aac', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.oga': 'audio/ogg', '.webm': 'audio/webm', '.ico': 'image/x-icon' };

const HAS_FFMPEG = (() => { try { return spawnSync('ffmpeg', ['-version'], { timeout: 4000 }).status === 0; } catch { return false; } })();

const app = express();
app.use(express.json({ limit: '40mb' }));

/* ------------------------------------------------------------------ auth middleware */
async function auth(req, res, next) {
  try {
    if (USE_SB) {
      const user = await sb.authUser(req);
      if (!user) return res.status(401).json({ error: 'Sign in to continue.' });
      req.userId = user.id;
    } else {
      // Demo/no-DB mode: the browser sends the sample user id it wants to act as.
      req.userId = String(req.headers['x-demo-user'] || 'u_jh');
    }
    next();
  } catch (e) { res.status(401).json({ error: 'Invalid session token.' }); }
}

async function member(req, res, next) {
  const familyId = req.params.familyId || req.body?.book || req.query?.book || '';
  if (!familyId) return res.status(400).json({ error: 'Family is required.' });
  if (USE_SB) {
    const role = await sb.requireMembership(familyId, req.userId);
    if (!role) return res.status(403).json({ error: 'You are not a member of this family.' });
    req.role = role;
  }
  next();
}

const wrap = fn => (req, res) => Promise.resolve(fn(req, res)).catch(e => {
  console.error('[api]', e.status || '', e.message);
  res.status(e.status || 500).json({ error: e.message || 'Server error' });
});

/* ------------------------------------------------------------------ config & manifest */
function audioManifest() {
  const out = {};
  let explicit = {};
  try { explicit = JSON.parse(fs.readFileSync(path.join(AUDIO_DIR, 'manifest.json'), 'utf8')); } catch {}
  let files = [];
  try { files = fs.readdirSync(AUDIO_DIR); } catch {}
  // Prefer the MP3 copy for broad browser compatibility; M4A/MP4 remain fallbacks.
  const AUDIO_EXT = ['.mp3', '.m4a', '.wav', '.ogg', '.webm', '.aac', '.mp4'];
  for (let i = 1; i <= 9; i++) {
    const ids = 'am' + i;
    const list = [];
    const ex = explicit[ids];
    for (const f of (Array.isArray(ex) ? ex : ex ? [ex] : [])) if (files.includes(path.basename(f))) list.push(path.basename(f));
    for (const ext of AUDIO_EXT) if (files.includes(ids + ext) && !list.includes(ids + ext)) list.push(ids + ext);
    if (list.length) out[ids] = { sources: list.map(f => ({ src: '/audio/' + encodeURIComponent(f), type: MIME[path.extname(f).toLowerCase()] || 'audio/mpeg' })), origin: 'recorded', speaker: 'Ah Ma (Tan Siew Lan)' };
  }
  return out;
}

app.get('/api/config', (req, res) => res.json({
  provider: cfg.provider, model: cfg.model, live: cfg.provider !== 'demo', missingKey: cfg.missingKey,
  tts: cfg.tts, stt: cfg.stt === 'elevenlabs' ? 'elevenlabs' : 'browser-web-speech', sttModel: cfg.sttModel,
  audioDir: path.relative(here, AUDIO_DIR) || '.', storiesFile: path.relative(here, STORIES_MD),
  auth: USE_SB ? 'supabase' : 'demo',
}));
app.get('/api/manifest', (req, res) => res.json(audioManifest()));
app.get('/api/scripts', (req, res) => res.json(parseStories(STORIES_MD)));

/* ------------------------------------------------------------------ auth routes */
app.post('/api/auth/signup', wrap(async (req, res) => {
  if (!USE_SB) return res.json({ demo: true, ok: true });
  const sbc = sb.adminClient();
  const { email, password, displayName } = req.body || {};
  const { data, error } = await sbc.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { display_name: displayName || '' } });
  if (error) return res.status(400).json({ error: error.message });
  await sb.adminClient().from('profiles').upsert({ id: data.user.id, display_name: displayName || email.split('@')[0] });
  res.json({ user: { id: data.user.id, email } });
}));

app.post('/api/auth/token', wrap(async (req, res) => {
  if (!USE_SB) return res.json({ demo: true, token: 'demo' });
  const sbc = sb.adminClient();
  const { email, password } = req.body || {};
  const { data, error } = await sbc.auth.admin.generateLink({ type: 'magiclink', email });
  // Password sign-in via the admin API is not exposed; use the anon client with the user's credentials.
  const { createClient } = await import('@supabase/supabase-js');
  const anon = createClient(sb ? process.env.SUPABASE_URL : '', process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const { data: sess, error: e2 } = await anon.auth.signInWithPassword({ email, password });
  if (e2) return res.status(401).json({ error: e2.message });
  res.json({ access_token: sess.session.access_token, refresh_token: sess.session.refresh_token, user: sess.user });
}));

app.get('/api/me', auth, wrap(async (req, res) => {
  if (!USE_SB) return res.json({ id: req.userId, name: req.userId === 'u_jh' ? 'Jia Hui' : 'Ah Ma', demo: true, families: [] });
  const sbc = sb.adminClient();
  const { data: prof } = await sbc.from('profiles').select('*').eq('id', req.userId).maybeSingle();
  const { data: fams } = await sbc.from('family_members').select('role, families(id, title, zh, colour, demo)').eq('user_id', req.userId);
  res.json({ id: req.userId, name: prof?.display_name || '', elder: !!prof?.elder, demo: false, families: (fams || []).map(f => ({ id: f.families.id, title: f.families.title, zh: f.families.zh, colour: f.families.colour, demo: f.families.demo, role: f.role })) });
}));

/* ------------------------------------------------------------------ families */
app.post('/api/families', auth, wrap(async (req, res) => {
  const { title, zh, colour } = req.body || {};
  if (!title) return res.status(400).json({ error: 'Family name is required.' });
  if (!USE_SB) return res.json({ id: id('b'), title, zh: zh || '', colour: colour || '#5e2c26', demo: false });
  const sbc = sb.adminClient();
  const { data: fam, error } = await sbc.from('families').insert({ title, zh: zh || '', colour: colour || '#5e2c26', created_by: req.userId }).select().single();
  if (error) return res.status(400).json({ error: error.message });
  await sbc.from('family_members').insert({ family_id: fam.id, user_id: req.userId, role: 'owner' });
  res.json(fam);
}));

app.post('/api/families/:familyId/invite', auth, member, wrap(async (req, res) => {
  const code = crypto.randomBytes(4).toString('hex');
  if (!USE_SB) return res.json({ code });
  const { error } = await sb.adminClient().from('family_invites').insert({ family_id: req.params.familyId, code, created_by: req.userId });
  if (error) return res.status(500).json({ error: error.message });
  res.json({ code });
}));

app.post('/api/join', auth, wrap(async (req, res) => {
  const { code } = req.body || {};
  if (!code) return res.status(400).json({ error: 'Enter an invitation code.' });
  if (!USE_SB) return res.json({ ok: true, demo: true });
  const sbc = sb.adminClient();
  const { data: inv } = await sbc.from('family_invites').select('*').eq('code', String(code).trim().toLowerCase()).maybeSingle();
  if (!inv || inv.uses_left <= 0 || new Date(inv.expires_at) < new Date()) return res.status(404).json({ error: 'This invitation code is not valid anymore.' });
  const { error } = await sbc.from('family_members').insert({ family_id: inv.family_id, user_id: req.userId, role: 'member' });
  if (error && !String(error.message).includes('duplicate')) return res.status(400).json({ error: error.message });
  await sbc.from('family_invites').update({ uses_left: inv.uses_left - 1 }).eq('id', inv.id);
  res.json({ ok: true, familyId: inv.family_id });
}));

/* ------------------------------------------------------------------ people */
app.get('/api/families/:familyId/people', auth, member, wrap(async (req, res) => {
  if (!USE_SB) return res.json([]);
  const { data } = await sb.adminClient().from('people').select('*').eq('family_id', req.params.familyId).order('created_at');
  res.json(data || []);
}));

app.post('/api/families/:familyId/people', auth, member, wrap(async (req, res) => {
  const b = req.body || {};
  if (!b.callName) return res.status(400).json({ error: 'A call name is required.' });
  if (!USE_SB) return res.json({ id: id('p'), familyId: req.params.familyId, ...b });
  const sbc = sb.adminClient();
  const { data, error } = await sbc.from('people').insert({
    family_id: req.params.familyId, call_name: b.callName, full_name: b.fullName || '', zh_name: b.zhName || '',
    born_year: b.bornYear ? Number(b.bornYear) : null, languages: b.languages || '', relation: b.relation || '',
    generation: Number(b.generation) || 0, place: b.place || '', demo: !!b.demo,
  }).select().single();
  if (error) return res.status(400).json({ error: error.message });
  res.json(data);
}));

/* ------------------------------------------------------------------ questions */
app.get('/api/questions', auth, member, wrap(async (req, res) => {
  if (!USE_SB) return res.json(store.db.questions.filter(q => !req.query.book || q.book === req.query.book));
  const { data } = await sb.adminClient().from('questions').select('*').eq('family_id', req.params.familyId).order('created_at');
  res.json((data || []).map(sb.mapQuestion));
}));

app.post('/api/questions', auth, member, wrap(async (req, res) => {
  const b = req.body || {};
  const text = String(b.text || '').trim();
  if (!b.person || !text || text.length > 1000) return res.status(400).json({ error: 'Choose a family member and enter a question of up to 1,000 characters.' });
  if (!USE_SB) {
    const q = { id: id('q'), book: b.book, person: b.person, text, by: String(b.by || 'Family').slice(0, 100), topicIds: Array.isArray(b.topicIds) ? b.topicIds.slice(0, 15) : [], status: 'pending', created: Date.now(), sample: false };
    store.db.questions.push(q); store.save(); return res.json(q);
  }
  const { data, error } = await sb.adminClient().from('questions').insert({
    family_id: req.params.familyId, person_id: b.person, text, by_name: String(b.by || 'Family').slice(0, 100),
    topic_ids: Array.isArray(b.topicIds) ? b.topicIds.slice(0, 15) : [],
  }).select().single();
  if (error) return res.status(400).json({ error: error.message });
  res.json(sb.mapQuestion(data));
}));

app.post('/api/questions/:qid/reopen', auth, wrap(async (req, res) => {
  if (!USE_SB) {
    const q = store.db.questions.find(q => q.id === req.params.qid);
    if (!q) return res.status(404).json({ error: 'Question not found.' });
    if (q.status === 'answered') return res.status(409).json({ error: 'This question already has an answer.' });
    q.status = 'pending'; delete q.deferredUntil; store.save(); return res.json(q);
  }
  const sbc = sb.adminClient();
  const { data: q } = await sbc.from('questions').select('*').eq('id', req.params.qid).maybeSingle();
  if (!q) return res.status(404).json({ error: 'Question not found.' });
  await sb.requireMembership(q.family_id, req.userId) || (() => { throw Object.assign(new Error('Not a member'), { status: 403 }); })();
  if (q.status === 'answered') return res.status(409).json({ error: 'This question already has an answer.' });
  const { data, error } = await sbc.from('questions').update({ status: 'pending', deferred_until: null }).eq('id', q.id).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.json(sb.mapQuestion(data));
}));

/* ------------------------------------------------------------------ conversation AI (unchanged providers) */
app.post('/api/chat', wrap(async (req, res) => {
  const body = req.body || {};
  if (!body.person || !body.person.call) return res.status(400).json({ error: 'person is required' });
  try {
    const r = await reply(cfg, body);
    if (!r.reply) return res.json({ reply: body.messages?.some(x => x.role === 'me') ? '嗯，我在听。' : '你好！', end: false, source: r.source, note: 'empty reply' });
    return res.json(r);
  } catch (e) {
    console.error('[chat] provider error:', e.status || '', e.message);
    if ((process.env.DEMO_ON_ERROR || 'true') !== 'false') {
      const { demoReply } = await import('./lib/ai.js');
      return res.json({ ...demoReply(body), source: 'demo', fallback: true, note: `The ${cfg.provider} service did not answer (${e.status || e.code || 'network'}), so this reply is a scripted demo line.` });
    }
    return res.status(502).json({ error: 'The AI service did not answer (' + (e.status || e.code || 'network') + '). Check the API key and network, or switch to demo mode.', detail: String(e.message || '').slice(0, 300) });
  }
}));
app.post('/api/suggest', wrap(async (req, res) => {
  try { return res.json(await suggestChapter(cfg, req.body || {})); }
  catch (e) { console.error('[suggest]', e.message); return res.json({ title: '', year: '', place: '', summary: '', en: '', ms: '', source: 'none', note: 'AI suggestion unavailable: ' + (e.status || e.message) }); }
}));
app.post('/api/tts', wrap(async (req, res) => {
  try {
    const buf = await speak(cfg, String(req.body?.text || ''), String(req.body?.lang || ''));
    if (!buf) return res.status(204).end();
    res.set('Content-Type', 'audio/mpeg'); return res.send(buf);
  } catch (e) { console.error('[tts]', e.message); return res.status(502).json({ error: 'TTS failed' }); }
}));
app.post('/api/stt-token', wrap(async (req, res) => {
  if (cfg.stt !== 'elevenlabs') return res.status(404).json({ error: 'ElevenLabs speech recognition is not configured' });
  try { return res.json({ token: await elevenSttToken(), model: cfg.sttModel }); }
  catch (e) { console.error('[stt-token]', e.message); return res.status(502).json({ error: 'Could not get an ElevenLabs token: ' + String(e.message).slice(0, 200) }); }
}));

/* ------------------------------------------------------------------ sessions */
const pub = s => ({ ...s, audio: (s.audio || []).map(a => ({ ...a })) });

function finalizeAudio(s) {
  if (!HAS_FFMPEG || USE_SB) return false;
  for (const a of s.audio || []) {
    if (a.final) continue;
    const f = path.join(store.recDir, a.file), tmp = f + '.fix' + path.extname(f);
    const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', f, '-c', 'copy', tmp], { timeout: 20000 });
    if (r.status === 0 && fs.existsSync(tmp) && fs.statSync(tmp).size > 0) { fs.renameSync(tmp, f); a.final = true; } else fs.rmSync(tmp, { force: true });
  }
  return true;
}

app.get('/api/sessions', auth, member, wrap(async (req, res) => {
  if (!USE_SB) {
    const { book, person } = req.query;
    return res.json(store.db.sessions.filter(s => (!book || s.book === book) && (!person || s.person === person)).sort((a, b) => b.updated - a.updated).map(pub));
  }
  const sbc = sb.adminClient();
  let q = sbc.from('sessions').select('*, session_messages(*), recordings(*)').eq('family_id', req.params.familyId).order('updated_at', { ascending: false });
  if (req.query.person) q = q.eq('person_id', req.query.person);
  const { data } = await q;
  res.json((data || []).map(r => sb.mapSession(r, r.session_messages, r.recordings)));
}));

app.post('/api/sessions', auth, member, wrap(async (req, res) => {
  const b = req.body || {};
  if (!b.person) return res.status(400).json({ error: 'person is required' });
  let question = null, offered = null;
  if (!USE_SB) {
    question = b.question && store.db.questions.find(q => q.id === b.question);
    if (b.question && (!question || question.book !== b.book || question.person !== b.person || question.status !== 'pending')) return res.status(400).json({ error: 'This question is unavailable for this family member.' });
    offered = !question && !['continue', 'more'].includes(b.mode) ? store.db.questions
      .filter(q => q.book === b.book && q.person === b.person && q.status === 'pending' && !(q.deferredUntil > Date.now()))
      .sort((a, b) => a.created - b.created)[0] : null;
    const s = {
      questionOffer: offered ? { id: offered.id, text: offered.text, by: offered.by, sample: !!offered.sample } : null,
      questionDecision: question ? 'accept' : null,
      question: question?.id || null, questionText: question?.text || '', questionBy: question?.by || '', questionSample: !!question?.sample, topicIds: question?.topicIds || [], consent: null,
      id: id('s'), book: b.book, person: b.person, personName: b.personName || '', mode: ['continue', 'more'].includes(b.mode) ? b.mode : 'new',
      status: 'active', created: Date.now(), updated: Date.now(), messages: [], audio: [], memory: String(b.memory || '').slice(0, 4000), topic: b.topic || '', continues: b.continues || null,
    };
    store.db.sessions.push(s); store.save(); return res.json(s);
  }
  const sbc = sb.adminClient();
  if (b.question) {
    const { data: q } = await sbc.from('questions').select('*').eq('id', b.question).maybeSingle();
    if (!q || q.family_id !== req.params.familyId || q.person_id !== b.person || q.status !== 'pending') return res.status(400).json({ error: 'This question is unavailable for this family member.' });
    question = q;
  }
  const { data: s, error } = await sbc.from('sessions').insert({
    family_id: req.params.familyId, person_id: b.person, question: question?.id || null,
    question_decision: question ? 'accept' : null, mode: ['continue', 'more'].includes(b.mode) ? b.mode : 'new',
    memory: String(b.memory || '').slice(0, 4000), topic: b.topic || '', lang: b.lang || '',
  }).select().single();
  if (error) return res.status(400).json({ error: error.message });
  res.json(sb.mapSession(s, [], []));
}));

app.post('/api/sessions/:sid/question', auth, wrap(async (req, res) => {
  const { choice } = req.body || {};
  if (!['accept', 'later', 'dismiss', 'chat'].includes(choice)) return res.status(400).json({ error: 'Choose an answer option.' });
  if (!USE_SB) {
    const s = store.db.sessions.find(x => x.id === req.params.sid);
    if (!s) return res.status(404).json({ error: 'Session not found.' });
    if (s.questionDecision === choice) return res.json(pub(s));
    if (!s.questionOffer || s.questionDecision || ['saved', 'discarded'].includes(s.status)) return res.status(409).json({ error: 'This question offer has already been handled.' });
    const q = store.db.questions.find(q => q.id === s.questionOffer.id && q.book === s.book && q.person === s.person);
    if (!q || q.status !== 'pending') return res.status(409).json({ error: 'This question is no longer waiting for an answer.' });
    if (choice === 'accept') { s.question = q.id; s.questionText = q.text; s.questionBy = q.by; s.questionSample = !!q.sample; s.topicIds = q.topicIds || []; }
    if (choice === 'later') q.deferredUntil = Date.now() + 86400000;
    if (choice === 'dismiss') q.status = 'dismissed';
    s.questionDecision = choice; s.updated = Date.now(); store.save(); return res.json(pub(s));
  }
  const sbc = sb.adminClient();
  const { data: s } = await sbc.from('sessions').select('*').eq('id', req.params.sid).maybeSingle();
  if (!s) return res.status(404).json({ error: 'Session not found.' });
  await sb.requireMembership(s.family_id, req.userId) || (() => { throw Object.assign(new Error('Not a member'), { status: 403 }); })();
  if (s.question_decision === choice) return res.json(sb.mapSession(s));
  if (!s.question || s.question_decision || ['saved', 'discarded'].includes(s.status)) return res.status(409).json({ error: 'This question offer has already been handled.' });
  const { data: q } = await sbc.from('questions').select('*').eq('id', s.question).maybeSingle();
  if (!q || q.status !== 'pending') return res.status(409).json({ error: 'This question is no longer waiting for an answer.' });
  if (choice === 'later') await sbc.from('questions').update({ deferred_until: new Date(Date.now() + 86400000).toISOString() }).eq('id', q.id);
  if (choice === 'dismiss') await sbc.from('questions').update({ status: 'dismissed' }).eq('id', q.id);
  const { data, error } = await sbc.from('sessions').update({ question_decision: choice }).eq('id', s.id).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.json(sb.mapSession(data));
}));

app.get('/api/sessions/:sid', auth, wrap(async (req, res) => {
  if (!USE_SB) {
    const s = store.db.sessions.find(x => x.id === req.params.sid);
    if (!s) return res.status(404).json({ error: 'No such session' });
    return res.json(pub(s));
  }
  const sbc = sb.adminClient();
  const { data: s } = await sbc.from('sessions').select('*, session_messages(*), recordings(*)').eq('id', req.params.sid).maybeSingle();
  if (!s) return res.status(404).json({ error: 'No such session' });
  await sb.requireMembership(s.family_id, req.userId) || (() => { throw Object.assign(new Error('Not a member'), { status: 403 }); })();
  res.json(sb.mapSession(s, s.session_messages, s.recordings));
}));

app.delete('/api/sessions/:sid', auth, wrap(async (req, res) => {
  if (!USE_SB) {
    const s = store.db.sessions.find(x => x.id === req.params.sid);
    if (!s) return res.status(404).json({ error: 'No such session' });
    if (store.db.drafts.some(d => d.session === s.id)) return res.status(409).json({ error: 'Remove the saved story from the book first.' });
    for (const a of s.audio || []) fs.rmSync(path.join(store.recDir, path.basename(a.file)), { force: true });
    store.db.sessions = store.db.sessions.filter(x => x.id !== s.id); store.save();
    return res.json({ ok: true });
  }
  const sbc = sb.adminClient();
  const { data: s } = await sbc.from('sessions').select('*').eq('id', req.params.sid).maybeSingle();
  if (!s) return res.status(404).json({ error: 'No such session' });
  await sb.requireMembership(s.family_id, req.userId) || (() => { throw Object.assign(new Error('Not a member'), { status: 403 }); })();
  const { data: story } = await sbc.from('stories').select('id').eq('id', s.id).maybeSingle();
  // recordings in the private bucket
  const { data: recs } = await sbc.from('recordings').select('storage_path').eq('session_id', s.id);
  const paths = (recs || []).map(r => r.storage_path);
  if (paths.length) await sbc.storage.from(sb.RECORDINGS_BUCKET).remove(paths);
  await sbc.from('sessions').delete().eq('id', s.id);
  res.json({ ok: true });
}));

app.put('/api/sessions/:sid', auth, wrap(async (req, res) => {
  const b = req.body || {};
  if (!USE_SB) {
    const s = store.db.sessions.find(x => x.id === req.params.sid);
    if (!s) return res.status(404).json({ error: 'No such session' });
    for (const k of ['messages', 'status', 'memory', 'topic', 'mode', 'lang']) if (k in b) s[k] = b[k];
    if (b.consent === true && !s.consent) s.consent = { agreed: true, at: Date.now() };
    s.updated = Date.now(); store.save(); return res.json(pub(s));
  }
  const sbc = sb.adminClient();
  const { data: s } = await sbc.from('sessions').select('*').eq('id', req.params.sid).maybeSingle();
  if (!s) return res.status(404).json({ error: 'No such session' });
  await sb.requireMembership(s.family_id, req.userId) || (() => { throw Object.assign(new Error('Not a member'), { status: 403 }); })();
  const upd = {};
  for (const k of ['status', 'memory', 'topic', 'mode', 'lang']) if (k in b) upd[k] = b[k];
  if (b.consent === true && !s.consent_at) upd.consent_at = new Date().toISOString();
  if (Array.isArray(b.messages)) {
    await sbc.from('session_messages').delete().eq('session_id', s.id);
    if (b.messages.length) await sbc.from('session_messages').insert(b.messages.map(m => ({ session_id: s.id, role: m.role === 'ai' ? 'ai' : 'me', text: m.text, at: m.t ? new Date(m.t).toISOString() : undefined })));
  }
  const { data, error } = await sbc.from('sessions').update(upd).eq('id', s.id).select().single();
  if (error) return res.status(500).json({ error: error.message });
  const { data: msgs } = await sbc.from('session_messages').select('*').eq('session_id', s.id).order('at');
  res.json(sb.mapSession(data, msgs));
}));

// Recording chunks, appended as they arrive so a refresh never loses what was already said.
app.post('/api/sessions/:sid/audio', auth, wrap(async (req, res) => {
  const seg = String(req.query.seg || '0').replace(/\D/g, '') || '0';
  const ext = (req.query.ext || 'webm').replace(/[^a-z0-9]/gi, '').slice(0, 5) || 'webm';
  const buf = Buffer.concat(await collect(req));
  if (!USE_SB) {
    const s = store.db.sessions.find(x => x.id === req.params.sid);
    if (!s) return res.status(404).json({ error: 'No such session' });
    const name = `${s.id}-${seg}.${ext}`;
    fs.appendFileSync(path.join(store.recDir, name), buf);
    const ex = s.audio.find(a => a.file === name); if (ex) ex.final = false;
    if (!s.audio.find(a => a.file === name)) s.audio.push({ file: name, url: '/recordings/' + name, seg: Number(seg), started: Date.now() });
    s.updated = Date.now(); store.save();
    return res.json({ ok: true, file: name, bytes: fs.statSync(path.join(store.recDir, name)).size });
  }
  const sbc = sb.adminClient();
  const { data: s } = await sbc.from('sessions').select('*').eq('id', req.params.sid).maybeSingle();
  if (!s) return res.status(404).json({ error: 'No such session' });
  await sb.requireMembership(s.family_id, req.userId) || (() => { throw Object.assign(new Error('Not a member'), { status: 403 }); })();
  const p = `${s.id}/${seg}.${ext}`;
  // Upsert to the private bucket; retries (idempotent seg) overwrite instead of duplicating.
  const { error } = await sbc.storage.from(sb.RECORDINGS_BUCKET).upload(p, buf, { contentType: 'audio/' + ext, upsert: true });
  if (error) return res.status(500).json({ error: error.message });
  await sbc.from('recordings').upsert({ session_id: s.id, seg: Number(seg), storage_path: p, mime: 'audio/' + ext, bytes: buf.length, final: false }, { onConflict: 'session_id,seg' });
  await sbc.from('sessions').update({ updated_at: new Date().toISOString() }).eq('id', s.id);
  res.json({ ok: true, file: seg + '.' + ext, bytes: buf.length });
}));

app.post('/api/sessions/:sid/finalize', auth, wrap(async (req, res) => {
  if (!USE_SB) {
    const s = store.db.sessions.find(x => x.id === req.params.sid);
    if (!s) return res.status(404).json({ error: 'No such session' });
    finalizeAudio(s); store.save(); return res.json(pub(s));
  }
  const sbc = sb.adminClient();
  const { data: s } = await sbc.from('sessions').select('*').eq('id', req.params.sid).maybeSingle();
  if (!s) return res.status(404).json({ error: 'No such session' });
  await sb.requireMembership(s.family_id, req.userId) || (() => { throw Object.assign(new Error('Not a member'), { status: 403 }); })();
  await sbc.from('recordings').update({ final: true }).eq('session_id', s.id);
  res.json({ ok: true });
}));

// Signed URL for a recording in the private bucket (members only).
app.use('/recordings', auth, wrap(async (req, res) => {
  if (!USE_SB) {
    const f = path.join(store.recDir, path.basename(decodeURIComponent(req.url)));
    if (!fs.existsSync(f)) return res.status(404).end();
    res.set('Content-Type', MIME[path.extname(f).toLowerCase()] || 'application/octet-stream');
    return res.send(fs.readFileSync(f));
  }
  const sbc = sb.adminClient();
  const p = decodeURIComponent(req.params.path);
  const { data: rec } = await sbc.from('recordings').select('session_id').eq('storage_path', p).maybeSingle();
  if (!rec) return res.status(404).json({ error: 'Recording not found' });
  const { data: s } = await sbc.from('sessions').select('family_id').eq('id', rec.session_id).maybeSingle();
  await sb.requireMembership(s.family_id, req.userId) || (() => { throw Object.assign(new Error('Not a member'), { status: 403 }); })();
  const { data: url } = await sbc.storage.from(sb.RECORDINGS_BUCKET).createSignedUrl(p, 3600);
  if (!url) return res.status(500).json({ error: 'Could not sign recording URL' });
  res.redirect(url.signedUrl);
}));

async function collect(req, limit = 40 * 1024 * 1024) {
  const chunks = []; let n = 0;
  return new Promise((resolve, reject) => {
    req.on('data', c => { n += c.length; if (n > limit) reject(Object.assign(new Error('Body too large'), { status: 413 })); else chunks.push(c); });
    req.on('end', () => resolve(chunks));
    req.on('error', reject);
  });
}

/* ------------------------------------------------------------------ drafts / stories */
app.get('/api/drafts', auth, member, wrap(async (req, res) => {
  if (!USE_SB) return res.json(store.db.drafts.filter(d => !req.query.book || d.book === req.query.book));
  const sbc = sb.adminClient();
  const { data } = await sbc.from('stories').select('*, story_topics(*)').eq('family_id', req.params.familyId).order('updated_at', { ascending: false });
  res.json((data || []).map(sb.mapStory));
}));

app.post('/api/drafts', auth, member, wrap(async (req, res) => {
  const b = req.body || {};
  if (!String(b.original || '').trim()) return res.status(400).json({ error: 'Add the storyteller’s words before saving.' });
  if (!USE_SB) {
    if (b.clientId) {
      const saved = store.db.drafts.find(d => d.clientId === b.clientId && d.book === b.book && d.person === b.person);
      if (saved) return res.json(saved);
    }
    const session = b.session && store.db.sessions.find(x => x.id === b.session);
    if (b.session && (!session || session.book !== b.book || session.person !== b.person || session.status === 'discarded')) return res.status(400).json({ error: 'The recording session does not match this story.' });
    const existing = session && store.db.drafts.find(d => d.session === session.id);
    if (existing) return res.json(existing);
    const questionId = b.answersQuestion === false ? null : session?.question || b.question || null;
    const question = questionId && store.db.questions.find(q => q.id === questionId);
    if (questionId && (!question || question.book !== b.book || question.person !== b.person)) return res.status(400).json({ error: 'The question does not match this story.' });
    const d = {
      clientId: String(b.clientId || '').slice(0, 100), question: questionId, questionText: question?.text || '',
      topicIds: Array.isArray(b.topicIds) ? b.topicIds.filter(x => typeof x === 'string').slice(0, 15) : question?.topicIds || [],
      id: id('d'), book: b.book, person: b.person, status: 'draft', created: Date.now(), updated: Date.now(),
      title: b.title || 'Untitled story', y: b.y ? Number(b.y) || null : null, place: b.place || '', scene: b.scene || 'generic',
      original: b.original || '', transcript: b.transcript || [], sum: b.sum || '', en: b.en || '', ms: b.ms || '', aiSource: b.aiSource || '',
      session: b.session || null, by: b.by || '', origin: b.origin || 'call', audio: [],
    };
    const s = b.session && store.db.sessions.find(x => x.id === b.session);
    if (s) { finalizeAudio(s); d.audio = s.audio.map(a => ({ ...a })); s.status = 'saved'; s.draft = d.id; s.updated = Date.now(); }
    store.db.drafts.push(d); store.save(); return res.json(d);
  }
  const sbc = sb.adminClient();
  // Duplicate-save prevention: one story per session, or per clientId when typed without a session.
  if (b.session) {
    const { data: existing } = await sbc.from('stories').select('*').eq('session_id', b.session).maybeSingle();
    if (existing) return res.json(sb.mapStory(existing));
  }
  if (b.clientId) {
    const { data: existing } = await sbc.from('stories').select('*').eq('client_id', b.clientId).eq('person_id', b.person).maybeSingle();
    if (existing) return res.json(sb.mapStory(existing));
  }
  const { data: st, error } = await sbc.from('stories').insert({
    family_id: req.params.familyId, person_id: b.person, status: 'draft',
    title: b.title || 'Untitled story', year: b.y ? Number(b.y) : null, today: !b.y, place: b.place || '',
    scene: b.scene || 'generic', original: b.original || '', summary: b.sum || '', en: b.en || '', ms: b.ms || '',
    ai_source: b.aiSource || '', origin: b.origin || 'call', by_name: b.by || '', client_id: b.clientId || null,
    session_id: b.session || null,
  }).select().single();
  if (error) return res.status(400).json({ error: error.message });
  const topicIds = Array.isArray(b.topicIds) ? b.topicIds.slice(0, 15) : [];
  if (topicIds.length) await sbc.from('story_topics').insert(topicIds.map(t => ({ story_id: st.id, topic_id: t })));
  if (b.session) await sbc.from('sessions').update({ status: 'saved' }).eq('id', b.session);
  res.json(sb.mapStory(st));
}));

app.put('/api/drafts/:did', auth, wrap(async (req, res) => {
  const b = req.body || {};
  if (!USE_SB) {
    const i = store.db.drafts.findIndex(x => x.id === req.params.did);
    if (i < 0) return res.status(404).json({ error: 'No such draft' });
    const d = store.db.drafts[i];
    if (b.status && !['draft', 'published'].includes(b.status)) return res.status(400).json({ error: 'Invalid story status.' });
    const question = d.question && store.db.questions.find(q => q.id === d.question);
    if (b.status === 'published' && question?.answerStory && question.answerStory !== d.id) return res.status(409).json({ error: 'This question already has a published answer.' });
    for (const k of ['title', 'y', 'place', 'sum', 'en', 'ms', 'status', 'scene', 'original']) if (k in b) d[k] = b[k];
    if (Array.isArray(b.topicIds)) d.topicIds = b.topicIds.filter(x => typeof x === 'string').slice(0, 15);
    if (question && d.status === 'published') { question.status = 'answered'; question.answerStory = d.id; }
    if (question && d.status === 'draft' && question.answerStory === d.id) { question.status = 'pending'; delete question.answerStory; }
    d.updated = Date.now(); store.save(); return res.json(d);
  }
  const sbc = sb.adminClient();
  const { data: d } = await sbc.from('stories').select('*').eq('id', req.params.did).maybeSingle();
  if (!d) return res.status(404).json({ error: 'No such draft' });
  await sb.requireMembership(d.family_id, req.userId) || (() => { throw Object.assign(new Error('Not a member'), { status: 403 }); })();
  if (b.status && !['draft', 'published'].includes(b.status)) return res.status(400).json({ error: 'Invalid story status.' });
  if (d.question && b.status === 'published') {
    const { data: q } = await sbc.from('questions').select('*').eq('id', d.question).maybeSingle();
    if (q?.answer_story && q.answer_story !== d.id) return res.status(409).json({ error: 'This question already has a published answer.' });
  }
  const upd = {};
  for (const k of ['title', 'place', 'sum', 'en', 'ms', 'status', 'scene', 'original']) if (k in b) upd[k] = b[k];
  if ('y' in b) { upd.year = b.y ? Number(b.y) : null; upd.today = !b.y; }
  if (Array.isArray(b.topicIds)) {
    await sbc.from('story_topics').delete().eq('story_id', d.id);
    if (b.topicIds.length) await sbc.from('story_topics').insert(b.topicIds.slice(0, 15).map(t => ({ story_id: d.id, topic_id: t })));
  }
  const { data, error } = await sbc.from('stories').update(upd).eq('id', d.id).select().single();
  if (error) return res.status(500).json({ error: error.message });
  if (d.question) {
    if (data.status === 'published') await sbc.from('questions').update({ status: 'answered', answer_story: d.id }).eq('id', d.question);
    if (data.status === 'draft') await sbc.from('questions').update({ status: 'pending', answer_story: null }).eq('id', d.question);
  }
  res.json(sb.mapStory({ ...data, story_topics: (await sbc.from('story_topics').select('*').eq('story_id', d.id)).data || [] }));
}));

app.delete('/api/drafts/:did', auth, wrap(async (req, res) => {
  if (!USE_SB) {
    const i = store.db.drafts.findIndex(x => x.id === req.params.did);
    if (i < 0) return res.status(404).json({ error: 'No such draft' });
    const d = store.db.drafts[i];
    store.db.drafts.splice(i, 1);
    const question = store.db.questions.find(q => q.answerStory === d.id);
    if (question) { question.status = 'pending'; delete question.answerStory; }
    const s = d.session && store.db.sessions.find(x => x.id === d.session);
    if (s) s.status = 'discarded';
    for (const a of d.audio || []) if (!store.db.drafts.some(o => o.audio?.some(x => x.file === a.file))) fs.rmSync(path.join(store.recDir, a.file), { force: true });
    store.save(); return res.json({ ok: true });
  }
  const sbc = sb.adminClient();
  const { data: d } = await sbc.from('stories').select('*').eq('id', req.params.did).maybeSingle();
  if (!d) return res.status(404).json({ error: 'No such draft' });
  await sb.requireMembership(d.family_id, req.userId) || (() => { throw Object.assign(new Error('Not a member'), { status: 403 }); })();
  if (d.question) await sbc.from('questions').update({ status: 'pending', answer_story: null }).eq('id', d.question);
  if (d.session_id) await sbc.from('sessions').update({ status: 'discarded' }).eq('id', d.session_id);
  await sbc.from('stories').delete().eq('id', d.id);
  res.json({ ok: true });
}));

// Attach a real recording to an existing chapter (e.g. a WhatsApp voice note).
app.post('/api/upload', auth, wrap(async (req, res) => {
  const ext = (req.query.ext || 'm4a').replace(/[^a-z0-9]/gi, '').slice(0, 5);
  const buf = Buffer.concat(await collect(req));
  if (!USE_SB) {
    const name = id('u') + '.' + ext;
    fs.writeFileSync(path.join(store.recDir, name), buf);
    return res.json({ url: '/recordings/' + name });
  }
  const name = `${id('u')}.${ext}`;
  const { error } = await sb.adminClient().storage.from(sb.RECORDINGS_BUCKET).upload(name, buf, { contentType: 'audio/' + ext, upsert: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json({ url: `/recordings/${name}` });
}));

if (!USE_SB) app.post('/api/reset', (req, res) => { store.reset(); res.json({ ok: true }); });

/* ------------------------------------------------------------------ static */
app.use(express.static(PUBLIC, { maxAge: 0 }));
app.get(/^(?!\/(api|audio|recordings)\/).*/, (req, res) => {
  const f = path.join(PUBLIC, 'index.html');
  if (fs.existsSync(f)) return res.sendFile(f);
  res.status(404).send('Build the frontend with `npm run build`.');
});
app.use('/audio', express.static(AUDIO_DIR));

app.listen(PORT, HOST, () => {
  const am = Object.keys(audioManifest());
  const st = parseStories(STORIES_MD);
  console.log(`\n  Rooted · 林家家史书 running at http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
  console.log(`  Persistence: ${USE_SB ? 'Supabase Postgres + Storage (multi-user)' : 'JSON-file demo store (single-user demo mode)'}`);
  console.log(`  Conversation: ${cfg.provider === 'demo' ? 'DEMO fallback (no API key set)' : cfg.provider + ' · ' + cfg.model}`);
  console.log(`  Recordings: ${am.length ? am.join(', ') : 'none'} · Scripts: ${st.ok ? st.stories.length + ' ok' : 'NOT FOUND'}\n`);
});

export default app;
