// Swappable conversation provider: anthropic (default when a key is set), openai (or any
// OpenAI-compatible endpoint), or demo (clearly labelled scripted replies, no AI service).
import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';

const env = (k, d = '') => (process.env[k] ?? '').trim() || d;

export function resolveConfig() {
  const want = env('AI_PROVIDER', 'auto').toLowerCase();
  const hasA = !!(env('ANTHROPIC_API_KEY') || env('ANTHROPIC_AUTH_TOKEN'));
  const hasO = !!env('OPENAI_API_KEY');
  let provider = 'demo';
  if (want === 'anthropic' || want === 'claude') provider = hasA ? 'anthropic' : 'demo';
  else if (want === 'openai') provider = hasO ? 'openai' : 'demo';
  else if (want === 'demo') provider = 'demo';
  else provider = hasA ? 'anthropic' : hasO ? 'openai' : 'demo';
  const ttsWant = env('TTS_PROVIDER', 'browser').toLowerCase();
  const tts = ttsWant === 'openai' && hasO ? 'openai' : 'browser';
  return {
    provider,
    requested: want,
    model: provider === 'anthropic' ? env('ANTHROPIC_MODEL', 'claude-opus-5-5')
      : provider === 'openai' ? env('OPENAI_MODEL', 'gpt-4.1-mini') : 'demo-script',
    tts,
    ttsVoice: tts === 'openai' ? env('OPENAI_TTS_VOICE', 'alloy') : '',
    missingKey: (want === 'anthropic' || want === 'claude') && !hasA ? 'ANTHROPIC_API_KEY'
      : want === 'openai' && !hasO ? 'OPENAI_API_KEY' : '',
  };
}

let _anthropic = null, _openai = null;
function anthropic() {
  if (!_anthropic) {
    const opts = { maxRetries: 1, timeout: 45_000 };
    // ROOTED_ANTHROPIC_BASE_URL lets you point at a proxy; otherwise the SDK default is used.
    if (env('ROOTED_ANTHROPIC_BASE_URL')) opts.baseURL = env('ROOTED_ANTHROPIC_BASE_URL');
    else opts.baseURL = 'https://api.anthropic.com';
    _anthropic = new Anthropic(opts);
  }
  return _anthropic;
}
function openai() {
  if (!_openai) _openai = new OpenAI({ apiKey: env('OPENAI_API_KEY'), baseURL: env('OPENAI_BASE_URL') || undefined, maxRetries: 1, timeout: 45_000 });
  return _openai;
}

/* ------------------------------------------------------------------ prompts */

function personLine(p) {
  return `${p.call} (${p.name}${p.zh ? ', ' + p.zh : ''}${p.born ? ', born ' + p.born : ''}${p.place ? ', from ' + p.place : ''}; usually speaks ${p.lang || 'a mix of languages'})`;
}

export function systemPrompt({ person, mode, memory, chapters, listener, question, questionOffer, questionDecision, responseLanguage }) {
  const known = (chapters || []).map(c => `- ${c.year || 'today'} · ${c.title}${c.place ? ' · ' + c.place : ''}: ${c.o || c.en || ''}`).join('\n');
  return `You are Rooted's listening companion: a warm, patient Malaysian friend on a voice call with ${personLine(person)}. Her grandchild ${listener || 'the family'} set up this call so her own stories can go into the family book in her own words.

How you talk:
- For the opening greeting, use ${({ 'en-MY': 'English', 'zh-CN': 'Malaysian Mandarin', 'ms-MY': 'Bahasa Melayu' })[responseLanguage] || 'her usual language'}. After she speaks, respond in the language she actually uses.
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

${questionOffer ? `A question is waiting from ${questionOffer.by}: "${questionOffer.text}". Offer it in her language, name who asked, and ask if she feels like answering today. She can leave it for later, set it aside, or just chat. Await her choice; do not assume she agreed.` : ''}
${['later', 'dismiss', 'chat'].includes(questionDecision) ? 'She chose to skip the family question today. Follow her topic. Do not bring that question back in this conversation.' : ''}
${question ? `A relative would like to ask: "${question}". Offer this question gently in her language at the opening. She can skip it or choose another topic. Never assume its premise is true.` : ''}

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

/* ------------------------------------------------------------------ reply */

export async function reply(cfg, body) {
  const { messages = [], phase = 'turn' } = body;
  if (cfg.provider === 'demo') return { ...demoReply(body), source: 'demo' };
  const system = systemPrompt(body);
  const msgs = phase === 'greet' && !messages.length
    ? [{ role: 'user', content: OPEN.greet }]
    : phase === 'greet'
      ? toApiMessages([...messages, { role: 'me', text: '(Some days later. She has just come back on a new call to continue this conversation. Welcome her back briefly and pick up gently from where she stopped. Reply only with what you say aloud.)' }], OPEN.turn)
      : toApiMessages(messages, OPEN.turn);
  let text = '';
  if (cfg.provider === 'anthropic') text = await anthropicText(cfg, system, msgs, 1200);
  else text = await openaiText(cfg, system, msgs, 400);
  const end = /\[\[END\]\]/.test(text);
  text = text.replace(/\[\[END\]\]/g, '').trim();
  return { reply: text, end, source: cfg.provider, model: cfg.model };
}

async function anthropicText(cfg, system, messages, maxTokens) {
  const base = {
    model: cfg.model,
    max_tokens: maxTokens,
    system,
    messages,
    output_config: { effort: env('ANTHROPIC_EFFORT', 'low') },
  };
  let res;
  try {
    // Server-side refusal fallback (beta) so a rare classifier decline still gets an answer.
    res = await anthropic().beta.messages.create({ ...base, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' });
  } catch (e) {
    if (e && e.status === 400) res = await anthropic().messages.create(base);
    else throw e;
  }
  if (res.stop_reason === 'refusal') return '';
  return res.content.filter(b => b.type === 'text').map(b => b.text).join('').trim();
}

async function openaiText(cfg, system, messages, maxTokens) {
  const res = await openai().chat.completions.create({
    model: cfg.model,
    max_tokens: maxTokens,
    messages: [{ role: 'system', content: system }, ...messages],
  });
  return (res.choices?.[0]?.message?.content || '').trim();
}

/* ------------------------------------------------------------------ draft suggestion */

export async function suggestChapter(cfg, { person, transcript, memory }) {
  const herWords = transcript.filter(m => m.role === 'me').map(m => m.text).join('\n');
  if (cfg.provider === 'demo' || !herWords.trim()) return { ...demoSuggest(person, transcript), source: 'demo' };
  const system = `You help a family turn a recorded conversation into a DRAFT chapter for their family book. Use only what the storyteller actually said. Never invent details, dates, names or history. If the year or place was not said, leave it empty. Respond with JSON only, no code fences.`;
  const user = `Storyteller: ${personLine(person)}
${memory ? 'Earlier in this same unfinished conversation she said: ' + memory + '\n' : ''}
Her exact words in this call (speech-recognition transcript):
${herWords}

Return JSON: {"title": short evocative chapter title in English (max 7 words), "year": a 4-digit year ONLY if she said it or it is directly implied by her words, else "", "place": place ONLY if she said it, else "", "summary": 1-3 sentence third-person English summary using only her facts, "en": faithful English translation of her exact words (keep Malaysian words like kuih), "ms": faithful Bahasa Melayu translation of her exact words}`;
  let text;
  if (cfg.provider === 'anthropic') text = await anthropicText(cfg, system, [{ role: 'user', content: user }], 2000);
  else text = await openaiText(cfg, system, [{ role: 'user', content: user }], 800);
  const m = text.match(/\{[\s\S]*\}/);
  try {
    const j = JSON.parse(m ? m[0] : text);
    return { title: j.title || '', year: String(j.year || ''), place: j.place || '', summary: j.summary || '', en: j.en || '', ms: j.ms || '', source: cfg.provider, model: cfg.model };
  } catch {
    return { ...demoSuggest(person, transcript), source: 'demo', note: 'AI suggestion could not be read; showing a basic local suggestion.' };
  }
}

/* ------------------------------------------------------------------ TTS (optional, separate voice) */

export async function speak(cfg, text) {
  if (cfg.tts !== 'openai') return null;
  const res = await openai().audio.speech.create({ model: env('OPENAI_TTS_MODEL', 'gpt-4o-mini-tts'), voice: cfg.ttsVoice, input: text.slice(0, 1500) });
  return Buffer.from(await res.arrayBuffer());
}

/* ------------------------------------------------------------------ demo fallback (no AI service) */

const isZh = s => /[㐀-鿿]/.test(s || '');
function clip(s, n = 14) {
  s = (s || '').replace(/[。！？!?,，、…\s]+$/g, '').trim();
  const parts = s.split(/[。！？!?，,]/).map(x => x.trim()).filter(Boolean);
  let last = parts[parts.length - 1] || s;
  if (last.length < 6 && parts.length > 1) last = parts[parts.length - 2] + (isZh(last) ? '，' : ', ') + last;
  return last.length > n ? last.slice(-n) : last;
}

export function demoReply({ person, mode, messages = [], phase, memory, question, questionOffer, questionDecision, responseLanguage }) {
  const name = person?.call || 'Ah Ma';
  const mine = messages.filter(m => m.role === 'me');
  const asked = messages.filter(m => m.role === 'ai').map(m => m.text);
  const last = mine[mine.length - 1]?.text || '';
  const zh = last ? isZh(last) : responseLanguage ? responseLanguage.startsWith('zh') : isZh(person?.zh || '') || /Mandarin|Hokkien|华语/.test(person?.lang || '');
  if (!zh && responseLanguage === 'ms-MY') {
    if (phase === 'greet' || !mine.length) {
      if (questionOffer) return { reply: `${name}, ${questionOffer.by} ingin bertanya: ${questionOffer.text} Mahu berkongsi hari ini, lain kali, atau berbual tentang perkara lain?`, end: false };
      if (question) return { reply: `${name}, keluarga ingin bertanya: ${question} Mahu berkongsi? Anda boleh memilih kisah lain.`, end: false };
      if (mode === 'continue') return { reply: `${name}, selamat kembali. Mahu sambung kisah yang belum selesai?`, end: false };
      return { reply: `${name}, apakah kisah yang ingin anda kongsi hari ini? Ceritakan apabila anda bersedia.`, end: false };
    }
    if (['later', 'chat', 'dismiss'].includes(questionDecision) && /hari lain|berbual sahaja|ketepikan/i.test(last)) return { reply: 'Baiklah. Apakah yang ingin anda kongsi hari ini?', end: false };
    if (/cukup|penat|berhenti|selamat tinggal|stop|bye/i.test(last)) return { reply: `Terima kasih, ${name}. Kisah ini akan disimpan sebagai draf untuk keluarga semak. Berehat dahulu.`, end: true };
    if (/tak ingat|tidak ingat|lupa/i.test(last)) return { reply: 'Tidak mengapa. Kita boleh berbual tentang perkara lain. Ambil masa anda.', end: false };
    if (question && /^(ya|boleh|baik)/i.test(last)) return { reply: `Ambil masa anda. ${question}`, end: false };
    return { reply: 'Saya sedang mendengar. Apakah yang paling anda ingat tentang masa itu?', end: false };
  }
  if (phase === 'greet' || !mine.length) {
    if (questionOffer) return { reply: zh ? `${name}，${questionOffer.by}有一个问题想问你：「${questionOffer.text}」今天想聊这个吗？也可以下次再说，或聊别的。` : `${name}, ${questionOffer.by} would love to ask: ${questionOffer.text} Would you like to talk about it today, leave it for later, or just chat?`, end: false };
    if (question) return { reply: zh ? `${name}，家人想问你：「${question}」你想聊聊吗？也可以讲别的。` : `${name}, someone in the family would love to ask: ${question} Would you like to share? You can choose another story too.`, end: false };
    if (mode === 'more') return { reply: zh ? `${name}，这个故事你想再多讲一点吗？想到什么就讲什么。` : `${name}, would you like to tell me a bit more about this story? Anything that comes to mind.`, end: false };
    if (mode === 'continue' && !last) return { reply: zh ? `${name}，欢迎回来！我们继续上次的故事好吗？` : `Welcome back, ${name}! Shall we carry on from last time?`, end: false };
    if (mode === 'continue' && last) return { reply: zh ? `${name}，欢迎回来！上次你讲到「${clip(last, 16)}」，后来怎样了？` : `Welcome back, ${name}! Last time you were saying "${clip(last, 50)}". What happened after that?`, end: false };
    return { reply: zh ? `${name}，你好！今天想跟我讲什么故事？随便讲，想到什么就讲什么。` : `Hello ${name}! What would you like to tell me about today? Anything at all.`, end: false };
  }
  if (['later', 'chat', 'dismiss'].includes(questionDecision) && /下次|聊别的|不想回答|later|another day|just chat|set.*aside|don't ask/i.test(last)) {
    return { reply: zh ? '好，我们聊别的。今天有什么想跟我分享的吗？' : 'Of course. What would you feel like sharing today?', end: false };
  }
  if (question && /^(可以|好[啊呀的吧]?|yes|sure|okay|ok|boleh)([\s，,。.!！]|$)/i.test(last)) {
    return { reply: zh ? `好，慢慢讲。${question}` : `Take your time. ${question}`, end: false };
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
