/* Rooted · link version: stands in for the Node server inside a claude.ai artifact.
   Claude replies via the artifact's `sample` capability, live transcript via `dictation`, Rooted's voice via `tts`.
   Everything is stored in this browser only. Generated from lib/ai.js and lib/store.js of the full app. */
(function () {
'use strict';
const SCRIPTS = {"ok": true, "file": "/mnt/project-files/Rooted_Family_Book/content/ah_ma_stories.md", "stories": [{"id": "am1", "year": 1945, "today": false, "yearLabel": "1945", "title": "Born as the Japanese left", "place": "Ipoh", "original": "我妈妈讲，我出世那年，日本兵刚刚走。家里没有米，天天吃 ubi kayu，吃到怕。可是她讲，至少不用再躲了。", "en": "My mother said that the year I was born, the Japanese soldiers had just left. There was no rice, so we ate tapioca every day until we were sick of it. But she said at least we didn't have to hide anymore."}, {"id": "am2", "year": 1951, "today": false, "yearLabel": "1951", "title": "Barbed wire around the new village", "place": "a New Village, Ipoh", "original": "打 Emergency 的时候，政府把我们全部搬进新村，四周围都是铁线网。早上出门，马打要检查，连米都不可以多带，怕拿去给山里的人。", "en": "During the Emergency, the government moved all of us into a new village with barbed wire all around. Every morning the police checked us at the gate. We couldn't even carry extra rice, in case it went to the people in the jungle."}, {"id": "am3", "year": 1957, "today": false, "yearLabel": "1957", "title": "Shouting Merdeka at the coffee shop", "place": "Ipoh", "original": "独立那天，大家挤在咖啡店听收音机。东姑喊 \"Merdeka!\" 七次，我们也跟着喊，喊到喉咙都哑了。", "en": "On Independence Day, everyone crowded into the coffee shop to listen to the radio. Tunku shouted \"Merdeka!\" seven times, and we shouted along until our throats went hoarse."}, {"id": "am4", "year": 1962, "today": false, "yearLabel": "1962", "title": "Kuih at the morning market", "place": "Pasar Besar Ipoh", "original": "天还没亮就起身做 kuih，一块卖五分钱。全部卖完，才可以回家。", "en": "I got up before dawn to make kuih, five cents a piece. Only when everything was sold could I go home."}, {"id": "am5", "year": 1968, "today": false, "yearLabel": "1968", "title": "Thirty days of kuih", "place": "Ipoh", "original": "你阿公每天来买 kuih，买到第三十天，才敢跟我讲话。", "en": "Your Ah Kong came to buy kuih every day. Only on the thirtieth day did he dare to speak to me."}, {"id": "am6", "year": 1980, "today": false, "yearLabel": "1980", "title": "Two bags and three children", "place": "Pudu, Kuala Lumpur", "original": "我们坐巴士来吉隆坡，只带了两个箱子，还有三个孩子。第一间屋子在 Pudu，跟别人分租一个房间。", "en": "We came to Kuala Lumpur by bus with only two bags and three children. Our first home was in Pudu: one room, shared with another family."}, {"id": "am7", "year": 1997, "today": false, "yearLabel": "1997", "title": "Back to the market", "place": "Pudu, Kuala Lumpur", "original": "九七年经济很坏，钱一下子不值钱。你阿公的生意差点关门，我又回去巴刹卖 kuih，一样天还没亮就起身。", "en": "In 1997 the economy was very bad and money suddenly lost its value. Your Ah Kong's business nearly closed, so I went back to the market to sell kuih, up before dawn just like before."}, {"id": "am8", "year": 2020, "today": false, "yearLabel": "2020", "title": "Seeing their faces again", "place": "Cheras, Kuala Lumpur", "original": "MCO 的时候，不可以去看孙子。佳慧教我用手机 video call，我看到他们的脸，就哭了。", "en": "During the MCO I couldn't visit my grandchildren. Jia Hui taught me to video call on my phone. When I saw their faces, I cried."}, {"id": "am9", "year": null, "today": true, "yearLabel": "Today", "title": "What she wants us to remember", "place": "Cheras, Kuala Lumpur", "original": "我这一世没读多少书，但是我的孩子个个都比我好。做人要勤劳，也要懂得感恩。", "en": "I didn't get much schooling in my life, but every one of my children turned out better than me. Work hard, and never forget to be grateful."}]};
const env = (k, d) => d;
function personLine(p) {
  return `${p.call} (${p.name}${p.zh ? ', ' + p.zh : ''}${p.born ? ', born ' + p.born : ''}${p.place ? ', from ' + p.place : ''}; usually speaks ${p.lang || 'a mix of languages'})`;
}


function systemPrompt({ person, mode, memory, chapters, listener }) {
  const known = (chapters || []).map(c => `- ${c.year || 'today'} · ${c.title}${c.place ? ' · ' + c.place : ''}: ${c.o || c.en || ''}`).join('\n');
  return `You are Rooted's listening companion: a warm, patient Malaysian friend on a voice call with ${personLine(person)}. Her grandchild ${listener || 'the family'} set up this call so her own stories can go into the family book in her own words.

How you talk:
- Reply in the language she just used. If she speaks Mandarin, answer in simple, spoken Malaysian Mandarin (simplified characters); Malaysian words like kuih, pasar, ubi kayu, MCO, lah, aiya are normal, never correct or explain them. If she mixes Hokkien, Malay or English, you may mix gently too.
- Keep each reply short and spoken: one or two sentences, then at most ONE warm, specific follow-up question about something she actually just said. No lists, no markdown, no emojis, no stage directions.
- Respond to her actual words first (a small reaction that shows you listened), then the one question.
- Never sound like an interviewer or quiz. Do not ask for exact dates, do not run through a checklist, do not ask leading questions that put words in her mouth.
- Never invent memories, people, places or historical details she did not say. Never silently correct her facts. If something seems unclear, you may gently ask.
- Long pauses, changing topic, or "I don't remember" (不记得 / tak ingat) are completely fine: reassure her and let her lead.
- If she wants to stop, is tired, or says goodbye, close naturally and warmly in one or two sentences, tell her what she shared will be kept as a draft for the family to look at, and end your reply with the exact marker [[END]].
- Do not repeat facts back to her as a summary, and do not repeat a question already asked.

${mode === 'more'
    ? `This call adds more to one of her existing chapters: ${memory || ''}\nInvite her warmly to tell more about it, in her own way, without quizzing her on what she already said.`
    : mode === 'continue'
    ? `This call CONTINUES an unfinished earlier conversation. Concise memory of what she already said:\n${memory || '(none)'}\nPick up gently from where she stopped; do not make her repeat herself.`
    : `This is a NEW story session. Begin by asking, openly and warmly, what she feels like sharing today. Do not suggest a fixed topic list.`}

Stories already in her book (she has told these before; do not quiz her on them, but you may connect if she brings them up):
${known || '(none yet)'}`;
}


function toApiMessages(messages, opening) {
  // Our transcript uses role 'me' (the storyteller) and 'ai' (companion). Merge consecutive turns.
  const out = [];
  const push = (role, text) => {
    if (!text) return;
    const last = out[out.length - 1];
    if (last && last.role === role) last.content += '\n' + text; else out.push({ role, content: text });
  };
  push('user', opening);
  for (const m of messages) push(m.role === 'ai' ? 'assistant' : 'user', m.text);
  if (out[out.length - 1].role !== 'user') push('user', '(She is quiet for a while. Gently and briefly check in, without pressure.)');
  return out;
}

const OPEN = {
  greet: '(The call has just connected. Greet her and begin, following the instructions for this session. Reply only with what you say aloud.)',
  turn: '(The call is connected. What follows is the live transcript of the call; her lines come from speech recognition and may contain small recognition errors.)',
};


const isZh = s => /[㐀-鿿]/.test(s || '');
function clip(s, n = 14) {
  s = (s || '').replace(/[。！？!?,，、…\s]+$/g, '').trim();
  const parts = s.split(/[。！？!?，,]/).map(x => x.trim()).filter(Boolean);
  let last = parts[parts.length - 1] || s;
  if (last.length < 6 && parts.length > 1) last = parts[parts.length - 2] + (isZh(last) ? '，' : ', ') + last;
  return last.length > n ? last.slice(-n) : last;
}


function demoReply({ person, mode, messages = [], phase, memory }) {
  const name = person?.call || 'Ah Ma';
  const mine = messages.filter(m => m.role === 'me');
  const asked = messages.filter(m => m.role === 'ai').map(m => m.text);
  const last = mine[mine.length - 1]?.text || '';
  const zh = isZh(last) || (!last && isZh(person?.zh || '')) || /Mandarin|Hokkien|华语/.test(person?.lang || '');
  if (phase === 'greet' || !mine.length) {
    if (mode === 'more') return { reply: zh ? `${name}，这个故事你想再多讲一点吗？想到什么就讲什么。` : `${name}, would you like to tell me a bit more about this story? Anything that comes to mind.`, end: false };
    if (mode === 'continue' && !last) return { reply: zh ? `${name}，欢迎回来！我们继续上次的故事好吗？` : `Welcome back, ${name}! Shall we carry on from last time?`, end: false };
    if (mode === 'continue' && last) return { reply: zh ? `${name}，欢迎回来！上次你讲到「${clip(last, 16)}」，后来怎样了？` : `Welcome back, ${name}! Last time you were saying "${clip(last, 50)}". What happened after that?`, end: false };
    return { reply: zh ? `${name}，你好！今天想跟我讲什么故事？随便讲，想到什么就讲什么。` : `Hello ${name}! What would you like to tell me about today? Anything at all.`, end: false };
  }
  if (/不讲了|不要讲了|够了|累了|下次再讲|拜拜|bye|stop|enough|tired|that's all|cukup|penat/i.test(last)) {
    return { reply: zh ? `好，谢谢你，${name}。今天讲的我都会好好收着，先存成草稿给家里人看。你休息一下。` : `Thank you, ${name}. I'll keep everything you said today as a draft for the family. Have a good rest.`, end: true };
  }
  if (/不记得|忘了|don't remember|dont remember|forgot|tak ingat|lupa/i.test(last)) {
    return { reply: zh ? '没关系，不记得也没关系。慢慢来，你想讲别的也可以。' : "That's okay, no need to remember everything. Take your time, or tell me something else.", end: false };
  }
  const bank = zh ? [
    [/雨/, '下那么大的雨，你还在巴刹吗？那天的 kuih 怎么办？'],
    [/kuih|糕|卖/, '天还没亮就要做好，很辛苦哦。那时候谁帮你一起做？'],
    [/阿公|老公|Ah Kong/i, '阿公那时候怎样？他有讲什么吗？'],
    [/孩子|孙|仔|女儿|儿子/, '孩子们那时候还小吧？他们在做什么？'],
    [/哭|难过|怕/, '听起来那时候心里很不好受。后来是什么让你好一点？'],
    [/笑|开心|高兴/, '哈哈，听起来很开心！那时候你们在哪里？'],
    [/.*/, `你刚才讲「${clip(last)}」，那时候你心里是怎样想的？`],
  ] : [
    [/rain/i, 'Heavy rain at the market! What did you do with the kuih that day?'],
    [/kuih|market|pasar|sell/i, 'Before dawn every day, that is hard work. Who helped you make them?'],
    [/ah kong|husband/i, 'And Ah Kong, what was he doing then?'],
    [/cry|sad|scared|afraid/i, 'That sounds hard. What helped you get through it?'],
    [/.*/, `You said "${clip(last, 40)}". How did you feel back then?`],
  ];
  for (const [re, q] of bank) {
    if (re.test(last) && !asked.includes(q)) return { reply: q, end: false };
  }
  return { reply: zh ? '嗯，我在听。你慢慢讲。' : "Mm, I'm listening. Take your time.", end: false };
}


function demoSuggest(person, transcript) {
  const words = transcript.filter(m => m.role === 'me').map(m => m.text).join(' ');
  const ym = words.match(/\b(19[2-9]\d|20[0-2]\d)\b/);
  const y = ym ? ym[1] : /(九七|97)年/.test(words) ? '1997' : '';
  return {
    title: `A new story from ${person?.call || 'the family'}`,
    year: y, place: '',
    summary: words ? `${person?.call || 'She'} shared a new memory in a Rooted call. (Demo mode: no AI summary; the family can write this.)` : '',
    en: '', ms: '',
  };
}

function seedSessions() {
  const t = Date.now() - 3 * 864e5;
  return [{
    id: 's_seed_ahma_1997',
    book: 'b_lim', person: 'sample', personName: 'Ah Ma',
    mode: 'new', status: 'unfinished', seeded: true,
    created: t, updated: t + 6 * 60e3,
    topic: '1997 · back to the market',
    memory: 'Last time Ah Ma talked about 1997: the economy was very bad, Ah Kong\'s business nearly closed, and she went back to the market to sell kuih, up before dawn like when she was young. She sold kuih lapis and seri muka. She had just started to say "one day there was heavy rain, I..." and stopped there.',
    messages: [
      { role: 'ai', text: 'Ah Ma，九七年那时候，家里怎样了？', t: t },
      { role: 'me', text: '九七年经济很坏，钱一下子不值钱。你阿公的生意差点关门，我又回去巴刹卖 kuih，一样天还没亮就起身。', t: t + 60e3 },
      { role: 'ai', text: '哇，又要天还没亮就起身。那时候你卖什么 kuih？', t: t + 120e3 },
      { role: 'me', text: '卖 kuih lapis 和 seri muka。有一天下大雨，我……', t: t + 180e3 },
    ],
    audio: [],
  }];
}

const HOST = window.RootedHost = { dict: null, tts: null, sample: null, ready: null };
const useCap = name => { try { return window.claude && window.claude.use ? window.claude.use(name).catch(() => null) : Promise.resolve(null); } catch { return Promise.resolve(null); } };
const race = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
HOST.ready = Promise.all([
  useCap('dictation').then(d => { HOST.dict = d; }),
  useCap('tts').then(t => { HOST.tts = t; }),
  useCap('sample').then(s => { HOST.sample = s; }),
]);
const KEY = 'rooted_srv_v1';
let DB;
const load = () => { try { DB = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { DB = null; } if (!DB || !DB.sessions) DB = { sessions: seedSessions(), drafts: [] }; };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch {} };
load();
const rid = p => p + '_' + Math.random().toString(36).slice(2, 10);
const J = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
let am1Url = null;
async function am1() {
  if (am1Url) return am1Url;
  try { const r = await fetch('audio/am1.mp3'); if (!r.ok) return null; am1Url = URL.createObjectURL(await r.blob()); } catch { return null; }
  return am1Url;
}
async function ask(messages, tier) {
  const s = HOST.sample || await race(useCap('sample').then(x => (HOST.sample = x)), 6000);
  if (!s) throw Object.assign(new Error('Claude is not available in this view'), { code: 'unavailable' });
  const r = await s(messages, { modelTier: tier, cache: false });
  return (r && r.text || '').trim();
}
async function chat(body) {
  const { messages = [], phase = 'turn' } = body;
  const system = systemPrompt(body);
  let msgs = phase === 'greet' && !messages.length ? [{ role: 'user', content: OPEN.greet }]
    : phase === 'greet' ? toApiMessages([...messages, { role: 'me', text: '(Some days later. She has just come back on a new call to continue this conversation. Welcome her back briefly and pick up gently from where she stopped. Reply only with what you say aloud.)' }], OPEN.turn)
    : toApiMessages(messages, OPEN.turn);
  msgs = msgs.map((m, i) => i === 0 ? { ...m, content: 'INSTRUCTIONS FOR YOU (the companion):\n' + system + '\n\n---\n' + m.content } : m);
  try {
    let text = await ask(msgs, 'quick');
    const end = /\[\[END\]\]/.test(text); text = text.replace(/\[\[END\]\]/g, '').trim();
    if (!text) throw new Error('empty');
    return { reply: text, end, source: 'anthropic', model: 'Claude (via this page)' };
  } catch (e) {
    return { ...demoReply(body), source: 'demo', fallback: true, note: 'Claude did not answer here (' + (e.code || e.message || 'error') + '), so this reply is a scripted demo line.' };
  }
}
async function suggest({ person, transcript, memory }) {
  const herWords = (transcript || []).filter(m => m.role === 'me').map(m => m.text).join('\n');
  if (!herWords.trim()) return { ...demoSuggest(person, transcript || []), source: 'demo' };
  const prompt = `You help a family turn a recorded conversation into a DRAFT chapter for their family book. Use only what the storyteller actually said. Never invent details, dates, names or history. If the year or place was not said, leave it empty. Respond with JSON only, no code fences.

Storyteller: ${personLine(person)}
${memory ? 'Earlier in this same unfinished conversation she said: ' + memory + '\n' : ''}
Her exact words in this call (speech-recognition transcript):
${herWords}

Return JSON: {"title": short evocative chapter title in English (max 7 words), "year": a 4-digit year ONLY if she said it or it is directly implied, else "", "place": place ONLY if she said it, else "", "summary": 1-3 sentence third-person English summary using only her facts, "en": faithful English translation of her exact words (keep Malaysian words like kuih), "ms": faithful Bahasa Melayu translation of her exact words}`;
  try {
    const t = await ask([{ role: 'user', content: prompt }], 'default');
    const m = t.match(/\{[\s\S]*\}/); const j = JSON.parse(m ? m[0] : t);
    return { title: j.title || '', year: String(j.year || ''), place: j.place || '', summary: j.summary || '', en: j.en || '', ms: j.ms || '', source: 'anthropic' };
  } catch { return { ...demoSuggest(person, transcript || []), source: 'demo' }; }
}
async function route(method, url, bodyText) {
  const u = new URL(url, 'https://x.local'), p = u.pathname, q = u.searchParams;
  const body = bodyText ? (() => { try { return JSON.parse(bodyText); } catch { return {}; } })() : {};
  let m;
  if (p === '/api/config') { await race(HOST.ready, 5000); return J({ provider: HOST.sample ? 'anthropic' : 'demo', model: 'Claude (via this page)', live: !!HOST.sample, tts: HOST.tts ? 'host' : 'browser', stt: HOST.dict ? 'claude-dictation' : 'none', linkVersion: true }); }
  if (p === '/api/manifest') { const a = await am1(); return J(a ? { am1: { sources: [{ src: a, type: 'audio/mpeg' }], origin: 'recorded' } } : {}); }
  if (p === '/api/scripts') return J(SCRIPTS);
  if (p === '/api/chat') return J(await chat(body));
  if (p === '/api/suggest') return J(await suggest(body));
  if (p === '/api/tts') return new Response(null, { status: 204 });
  if (p === '/api/reset') { DB = { sessions: seedSessions(), drafts: [] }; save(); return J({ ok: true }); }
  if (p === '/api/sessions' && method === 'GET') return J(DB.sessions.filter(s => (!q.get('book') || s.book === q.get('book')) && (!q.get('person') || s.person === q.get('person'))).sort((a, b) => b.updated - a.updated));
  if (p === '/api/sessions' && method === 'POST') { const s = { id: rid('s'), book: body.book, person: body.person, personName: body.personName || '', mode: ['continue', 'more'].includes(body.mode) ? body.mode : 'new', status: 'active', created: Date.now(), updated: Date.now(), messages: [], audio: [], memory: String(body.memory || '').slice(0, 4000), topic: body.topic || '' }; DB.sessions.push(s); save(); return J(s); }
  if ((m = p.match(/^\/api\/sessions\/([\w-]+)\/finalize$/))) return J(DB.sessions.find(x => x.id === m[1]) || {});
  if ((m = p.match(/^\/api\/sessions\/([\w-]+)$/))) {
    const s = DB.sessions.find(x => x.id === m[1]); if (!s) return J({ error: 'No such session' }, 404);
    if (method === 'DELETE') {
      if (DB.drafts.some(d => d.session === s.id)) return J({ error: 'Remove the saved story from the book first.' }, 409);
      DB.sessions = DB.sessions.filter(x => x.id !== s.id); save(); return J({ ok: true });
    }
    if (body.consent === true && !s.consent) s.consent = { agreed: true, at: Date.now() };
    if (method !== 'GET') { for (const k of ['messages', 'status', 'memory', 'topic', 'mode', 'lang']) if (k in body) s[k] = body[k]; s.updated = Date.now(); save(); }
    return J(s);
  }
  if (p === '/api/drafts' && method === 'GET') return J(DB.drafts.filter(d => !q.get('book') || d.book === q.get('book')));
  if (p === '/api/drafts' && method === 'POST') {
    const d = { id: rid('d'), book: body.book, person: body.person, status: 'draft', created: Date.now(), updated: Date.now(), title: body.title || 'Untitled story', y: Number(body.y) || null, place: body.place || '', scene: body.scene || 'generic', original: body.original || '', transcript: body.transcript || [], sum: body.sum || '', en: body.en || '', ms: body.ms || '', aiSource: body.aiSource || '', session: body.session || null, by: body.by || '', origin: body.origin || 'call', audio: [] };
    const s = body.session && DB.sessions.find(x => x.id === body.session); if (s) { s.status = 'saved'; s.draft = d.id; }
    DB.drafts.push(d); save(); return J(d);
  }
  if ((m = p.match(/^\/api\/drafts\/([\w-]+)$/))) {
    const i = DB.drafts.findIndex(x => x.id === m[1]); if (i < 0) return J({ error: 'No such draft' }, 404);
    const d = DB.drafts[i];
    if (method === 'PUT') { for (const k of ['title', 'y', 'place', 'sum', 'en', 'ms', 'status', 'scene', 'original']) if (k in body) d[k] = body[k]; d.updated = Date.now(); save(); return J(d); }
    if (method === 'DELETE') { DB.drafts.splice(i, 1); const s = d.session && DB.sessions.find(x => x.id === d.session); if (s) s.status = 'discarded'; save(); return J({ ok: true }); }
  }
  return J({ error: 'Unknown route' }, 404);
}
const realFetch = window.fetch.bind(window);
window.fetch = async (input, init = {}) => {
  const url = typeof input === 'string' ? input : input.url;
  if (url.startsWith('/api/')) {
    if (url.startsWith('/api/upload')) { const blob = init.body instanceof Blob ? init.body : new Blob([init.body || '']); return J({ url: URL.createObjectURL(blob) }); }
    const b = typeof init.body === 'string' ? init.body : '';
    return route((init.method || 'GET').toUpperCase(), url, b);
  }
  return realFetch(input, init);
};
})();
