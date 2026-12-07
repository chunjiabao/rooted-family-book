/* CallView — port of call.js: explicit consent gate, MediaRecorder chunked upload,
   live speech recognition (browser or ElevenLabs realtime), AI companion turn,
   question offers (accept/later/chat/dismiss), mute, rehearsal script fallback,
   hangup with finalize. Recording only starts after the consent checkbox. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, authFetch } from '../lib/api';
import { APP, chOf, esc, face, pById, save, state } from '../lib/store';
import { useUi } from '../lib/ui';
import { speechLanguage, translate, getLanguage } from '../lib/i18n';
import type { CallSession, CallMessage, Person } from '../types';

const SR = (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any });
const SpeechRec = SR.SpeechRecognition || SR.webkitSpeechRecognition;
const LANGS: [string, string][] = [['zh-CN', '华语'], ['en-MY', 'English'], ['ms-MY', 'Melayu'], ['zh-HK', '粤语'], ['zh-TW', '华语 (台湾)']];
const EL_CODE: Record<string, string> = { 'zh-CN': 'zh', 'zh-TW': 'zh', 'zh-HK': 'yue', 'en-MY': 'en', 'ms-MY': 'ms' };
const isZh = (s?: string) => /[㐀-鿿]/.test(s || '');
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

interface CallState {
  s: CallSession;
  phase: 'pre' | 'live' | 'paused' | 'ended';
  prevCount: number;
  buffer: string; interim: string;
  muted: boolean; speaking: boolean; busy: boolean; voiceOn: boolean;
  typeOpen: boolean; lang: string;
  upq: Promise<void>;
  seg: number;
  rehearsal: boolean;
  warn: string;
  srBlocked: boolean; recFailed: boolean; greeted: boolean;
  stream?: MediaStream | null; rec?: MediaRecorder | null; ac?: AudioContext | null; raf?: number;
  sr?: any; el?: { on: boolean; onAt: number; ws: WebSocket | null; ctx: AudioContext | null; node: ScriptProcessorNode | null } | null;
  timer?: number; ttsAudio?: HTMLAudioElement | null; utt?: SpeechSynthesisUtterance;
}

function guessLang(s: CallSession): string {
  if (s.lang) return s.lang;
  const f = (() => { const b = state().books.find(x => x.id === s.book); return b && pById(b, s.person); })();
  const l = (f && f.lang) || '';
  return /Mandarin|Hokkien|华|Chinese/i.test(l) ? 'zh-CN' : /Cantonese|广东/i.test(l) ? 'zh-HK' : /Malay|Melayu/i.test(l) && !/English/i.test(l) ? 'ms-MY' : /English|Manglish/i.test(l) ? 'en-MY' : 'zh-CN';
}
function sceneFor(t: string) {
  return /kuih|巴刹|pasar|market|卖|糕/i.test(t) ? 'stall' : /巴士|bus|搬|吉隆坡/i.test(t) ? 'bus' : /结婚|阿公|wedding|kahwin/i.test(t) ? 'shophouse' : /新年|merdeka|独立|过年/i.test(t) ? 'festival' : /学校|school|读书/i.test(t) ? 'school' : /厂|factory|kilang/i.test(t) ? 'factory' : /video call|手机|MCO|孙/i.test(t) ? 'today' : 'generic';
}

let C: CallState | null = null;

export function startNewCall(bid: string, pid: string, opts: { topic?: string; question?: string | null; about?: ChapterLike } = {}, nav: (h: string) => void, setActive: (id: string | null, name?: string) => void, toast: (s: string) => void) {
  (async () => {
    const b = state().books.find(x => x.id === bid);
    const f = b && pById(b, pid);
    if (!b || !f) return;
    const about = opts.about;
    const s: CallSession = await api('/api/sessions', { method: 'POST', body: {
      book: bid, person: pid, personName: f.call, mode: about ? 'more' : 'new', topic: opts.topic || '', question: opts.question || null,
      memory: about ? `"${about.title}" (${about.today ? 'today' : about.y || ''}${about.place ? ', ' + about.place : ''}). What she said then: ${about.o || about.en || ''}` : '',
    } });
    C = null;
    setActive(s.id, f.call);
    nav('#/call/' + s.id);
  })().catch(e => toast(e.message));
}
export interface ChapterLike { title: string; y?: number | null; today?: boolean; place?: string; o?: string; en?: string }

export function startContinueCall(bid: string, pid: string, nav: (h: string) => void, setActive: (id: string | null, name?: string) => void, toast: (s: string) => void) {
  (async () => {
    const ss: CallSession[] = await api(`/api/sessions?book=${encodeURIComponent(bid)}&person=${encodeURIComponent(pid)}`);
    const last = ss.find(s => s.status === 'unfinished' || s.status === 'active');
    if (!last) { toast('Nothing unfinished yet. Starting a new story.'); return startNewCall(bid, pid, {}, nav, setActive, toast); }
    const her = last.messages.filter(m => m.role === 'me').map(m => m.text).join(' ');
    await api('/api/sessions/' + last.id, { method: 'PUT', body: { status: 'active', mode: 'continue', memory: last.memory || ('Earlier in this conversation she said: ' + her) } });
    C = null;
    setActive(last.id, last.personName);
    nav('#/call/' + last.id);
  })().catch(e => toast(e.message));
}

export function CallView({ sid, nav, setActive, toast, onLeave }: { sid: string; nav: (h: string) => void; setActive: (id: string | null, name?: string) => void; toast: (s: string) => void; onLeave: (bookId?: string, personId?: string) => void }) {
  const [, force] = useState(0);
  const rerender = () => force(x => x + 1);
  const [, setLangTick] = useState(0);
  useEffect(() => {
    const onLangChange = () => setLangTick(x => x + 1);
    window.addEventListener('rooted:languagechange', onLangChange);
    return () => window.removeEventListener('rooted:languagechange', onLangChange);
  }, []);
  const { openModal } = useUi();

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!C || C.s.id !== sid) {
        let s: CallSession;
        try { s = await api('/api/sessions/' + sid); }
        catch { toast('That call could not be found'); nav('#/shelf'); return; }
        if (s.status === 'saved' || s.status === 'discarded') { setActive(null); nav('#/review/' + sid); return; }
        if (!alive) return;
        C = {
          s, phase: 'pre', prevCount: s.messages.length, buffer: '', interim: '',
          muted: false, speaking: false, busy: false, voiceOn: true,
          typeOpen: !(SpeechRec || (APP.config as { stt?: string } | null)?.stt || '').length ? !(SpeechRec) : !(SpeechRec || (APP.config as { stt?: string } | null)?.stt === 'elevenlabs'),
          lang: guessLang(s), upq: Promise.resolve(), seg: (s.audio || []).length,
          rehearsal: false, warn: '', srBlocked: false, recFailed: false, greeted: false,
        };
        // simplify: typebox open when no speech recognition available
        C!.typeOpen = !SpeechRec && (APP.config as { stt?: string } | null)?.stt !== 'elevenlabs';
      }
      rerender();
    })();
    return () => { alive = false; };
  }, [sid]);

  const person = (): Person | undefined => { const b = state().books.find(x => x.id === C!.s.book); return b && pById(b, C!.s.person); };
  const cfg = APP.config as { stt?: string; tts?: string; live?: boolean; provider?: string; model?: string; linkVersion?: boolean } | null;
  const EL = () => (cfg || {}).stt === 'elevenlabs';
  const pendingOffer = () => !!C && C.s.mode !== 'continue' && !!C.s.questionOffer && !C.s.questionDecision;

  const chooseQuestion = async (choice: string) => {
    const session = await api('/api/sessions/' + C!.s.id + '/question', { method: 'POST', body: { choice } });
    C!.s = { ...session, messages: C!.s.messages, audio: C!.s.audio };
  };
  const spokenChoice = async (text: string) => {
    if (!C || !pendingOffer()) return;
    let choice;
    if (/不要问|不想讲|不想说|别再问|不再问|don't ask|do not ask|dismiss|jangan tanya|tidak mahu|ketepikan/i.test(text)) choice = 'dismiss';
    else if (/下次|改天|迟点|later|another day|not today|nanti|hari lain|lain kali|bukan hari ini/i.test(text)) choice = 'later';
    else if (/别的|其他|聊聊天|just chat|something else|another topic|berbual sahaja|perkara lain/i.test(text)) choice = 'chat';
    else if (/^(可以|好[啊呀的吧]?|想[讲说聊]|愿意|yes|sure|okay|ok|boleh|ya|baik)([\s，,。.!！]|$)/i.test(text)) choice = 'accept';
    if (choice) await chooseQuestion(choice);
  };

  const persist = useCallback(async () => {
    if (!C) return;
    try { await api('/api/sessions/' + C.s.id, { method: 'PUT', body: { messages: C.s.messages, status: C.s.status, lang: C.lang } }); }
    catch (e) { console.warn('persist failed', e); }
  }, []);

  /* ------------------------------------------------ AI turn + voice */
  const turn = useCallback(async (phase = 'turn') => {
    if (!C) return;
    C.busy = true; rerender();
    const f = person();
    let r: { reply: string; source?: string; fallback?: boolean; note?: string; end?: boolean };
    try {
      r = await api('/api/chat', { method: 'POST', body: {
        phase, mode: C.s.mode, responseLanguage: C.lang, memory: C.s.memory || '',
        question: C.s.questionSample ? translate(C.s.questionText) : C.s.questionText || '',
        questionOffer: pendingOffer() ? { ...C.s.questionOffer, text: C.s.questionOffer!.sample ? translate(C.s.questionOffer!.text) : C.s.questionOffer!.text } : null,
        questionDecision: C.s.questionDecision, listener: state().users.find(u => u.id === state().cur)?.name || '',
        person: { call: f?.call, name: f?.name, zh: f?.zh, born: f?.born, place: f?.id === 'sample' ? 'Ipoh, Perak (now Cheras, Kuala Lumpur)' : f?.place, lang: f?.lang },
        chapters: chOf(f!).slice(0, 12).map(c => ({ year: c.today ? 'today' : c.y, title: c.title, place: c.place, o: c.o })),
        messages: C.s.messages.map(m => ({ role: m.role, text: m.text })),
        callLang: C.lang,
      } });
    } catch (e) {
      C.busy = false;
      C.warn = esc((e as Error).message || 'The AI service did not answer.') + ' <button class="btn sm" id="retryAI">Try again</button>';
      rerender(); srStart();
      return;
    }
    C.busy = false;
    if (!C || C.phase !== 'live') return;
    if (r.fallback) { C.warn = esc(r.note || '') + ' Check the API key in .env, then restart the server.'; }
    C.s.messages.push({ role: 'ai', text: r.reply, t: Date.now(), source: r.source });
    persist(); rerender();
    await say(r.reply);
    if (r.end) { await sleep(600); return hangup(false); }
    srStart(); rerender();
  }, []);

  const pickVoice = (lang: string) => {
    const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
    const want = lang.toLowerCase(), pre = want.split('-')[0];
    return vs.find((v: SpeechSynthesisVoice) => v.lang.toLowerCase() === want && /google|natural|online/i.test(v.name))
      || vs.find((v: SpeechSynthesisVoice) => v.lang.toLowerCase() === want)
      || vs.find((v: SpeechSynthesisVoice) => v.lang.toLowerCase().startsWith(pre)) || null;
  };
  const browserSay = (text: string) => new Promise<void>(done => {
    if (!window.speechSynthesis) return done();
    try {
      speechSynthesis.cancel();
      const lang = isZh(text) ? (C!.lang === 'zh-HK' ? 'zh-HK' : 'zh-CN') : C!.lang.startsWith('ms') ? 'ms-MY' : 'en-GB';
      const u = new SpeechSynthesisUtterance(text), v = pickVoice(lang);
      u.lang = lang; if (v) u.voice = v; u.rate = state().elder ? .9 : 1;
      const guard = setTimeout(done, 1500 + text.length * (isZh(text) ? 260 : 75));
      u.onend = u.onerror = () => { clearTimeout(guard); done(); };
      C!.utt = u; speechSynthesis.speak(u);
    } catch { done(); }
  });
  const stopSpeech = () => { try { speechSynthesis.cancel(); } catch { /* ignore */ } try { if (C?.ttsAudio) C.ttsAudio.pause(); } catch { /* ignore */ } };
  const say = async (text: string) => {
    if (!C || !C.voiceOn || !text) return;
    C.speaking = true; srStop(); rerender();
    try {
      if (['openai', 'elevenlabs', 'ilmu'].includes(((APP.config || {}) as { tts?: string }).tts || '')) {
        const res = await fetch('/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, lang: C.lang }) });
        if (res.ok && res.status !== 204) {
          const url = URL.createObjectURL(await res.blob());
          const a = new Audio(url); C.ttsAudio = a;
          await new Promise<void>(done => { a.onended = a.onerror = () => done(); a.play().catch(() => done()); });
          URL.revokeObjectURL(url); C.speaking = false; rerender(); return;
        }
      }
      await browserSay(text);
    } finally { if (C) { C.speaking = false; C.ttsAudio = null; } rerender(); }
  };

  /* ------------------------------------------------ speech recognition */
  const drawHookRef = useRef<(() => void) | null>(null);
  drawHookRef.current = rerender;

  const elStop = (el: { on: boolean; onAt: number; ws: WebSocket | null; ctx: AudioContext | null; node: ScriptProcessorNode | null }) => {
    try { if (el.node) el.node.onaudioprocess = null; } catch { /* ignore */ }
    try { if (el.ctx) el.ctx.close(); } catch { /* ignore */ }
    try { if (el.ws && el.ws.readyState <= 1) el.ws.close(); } catch { /* ignore */ }
  };
  const elClose = () => { if (!C || !C.el) return; const el = C.el; C.el = null; el.on = false; elStop(el); };
  const elFail = (msg: string) => {
    elClose(); if (!C) return;
    C.srBlocked = true; C.typeOpen = true;
    C.warn = `${msg} <button class="btn sm" id="retryMic">Try again</button> &nbsp;You can type below meanwhile.`;
    rerender();
  };
  const elStart = async () => {
    if (!C) return;
    if (C.el) { if (!C.el.on) { C.el.on = true; C.el.onAt = Date.now(); } return; }
    if (!C.stream) return;
    const el = C.el = { on: true, onAt: Date.now(), ws: null as WebSocket | null, ctx: null as AudioContext | null, node: null as ScriptProcessorNode | null };
    let tok: { token: string; model?: string };
    try { tok = await api('/api/stt-token', { method: 'POST', body: {} }); }
    catch (e) { if (C.el === el) C.el = null; return elFail('ElevenLabs did not start (' + esc((e as Error).message || 'token') + ').'); }
    if (!C || C.el !== el) return;
    const q = new URLSearchParams({ model_id: tok.model || 'scribe_v2_realtime', token: tok.token, audio_format: 'pcm_16000', commit_strategy: 'vad', vad_silence_threshold_secs: state().elder ? '1.8' : '1.2' });
    if (EL_CODE[C.lang]) q.set('language_code', EL_CODE[C.lang]);
    const ws: WebSocket = new WebSocket('wss://api.elevenlabs.io/v1/speech-to-text/realtime?' + q);
    el.ws = ws;
    ws.onmessage = ev => {
      let m: { message_type?: string; text?: string; error?: string };
      try { m = JSON.parse(ev.data); } catch { return; }
      const t = m.message_type;
      if (t === 'partial_transcript') { if (!el.on || !C) return; C.interim = m.text || ''; rerender(); armTimer(); }
      else if (t === 'committed_transcript' || t === 'committed_transcript_with_timestamps') {
        if (!el.on || !C || Date.now() - el.onAt < 400 || !(m.text || '').trim()) return;
        C.buffer += (C.buffer && !isZh(m.text) ? ' ' : '') + (m.text || '').trim(); C.interim = ''; rerender(); armTimer();
      }
      else if (/error|exceeded|limited|overflow|exhausted|unaccepted/.test(t || '')) { if (t !== 'insufficient_audio_activity') elFail('ElevenLabs: ' + esc(m.error || t || '') + '.'); }
    };
    ws.onclose = () => { if (C && C.el === el) { C.el = null; elStop(el); if (C.phase === 'live' && el.on && !C.srBlocked) setTimeout(() => { if (C && C.phase === 'live') srStart(); }, 800); } };
    ws.onopen = () => {
      try {
        const ctx: AudioContext = new AudioContext({ sampleRate: 16000 });
        el.ctx = ctx;
        const src = ctx.createMediaStreamSource(C!.stream!);
    const node: ScriptProcessorNode = ctx.createScriptProcessor(4096, 1, 1);
    el.node = node;
        const mute = ctx.createGain(); mute.gain.value = 0;
        node.onaudioprocess = e => {
          if (ws.readyState !== 1) return;
          const live = el.on && C && !C.muted && !C.speaking;
          const f32 = e.inputBuffer.getChannelData(0), i16 = new Int16Array(f32.length);
          if (live) for (let i = 0; i < f32.length; i++) { const v = Math.max(-1, Math.min(1, f32[i])); i16[i] = v < 0 ? v * 32768 : v * 32767; }
          const b = new Uint8Array(i16.buffer); let bin = '';
          for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000) as unknown as number[]);
          ws.send(JSON.stringify({ message_type: 'input_audio_chunk', audio_base_64: btoa(bin), commit: false, sample_rate: 16000 }));
        };
        src.connect(node); node.connect(mute); mute.connect(ctx.destination);
      } catch (e) { elFail('This browser could not stream the microphone (' + esc((e as Error).message) + ').'); }
    };
  };
  const elPause = () => { if (C?.el) C.el.on = false; };

  const srStart = useCallback(() => {
    if (!C) return;
    if (EL()) { if (!C.srBlocked && C.phase === 'live' && !C.muted && !C.speaking && !C.busy && !C.rehearsal) elStart(); return; }
    if (!SpeechRec || C.srBlocked || C.phase !== 'live' || C.muted || C.speaking || C.busy || C.sr || C.rehearsal) return;
    const r = new SpeechRec(); r.lang = C.lang; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
    r.onresult = (ev: any) => {
      if (!C) return;
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) { const res = ev.results[i]; if (res.isFinal) C.buffer += res[0].transcript; else interim += res[0].transcript; }
      C.interim = interim; rerender(); armTimer();
    };
    r.onerror = (ev: { error: string }) => {
      if (!C) return;
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') { C.srBlocked = true; C.typeOpen = true; C.warn = 'Speech recognition was blocked by the browser. <button class="btn sm" id="retryMic">Try again</button> &nbsp;You can type below meanwhile.'; rerender(); }
      else if (ev.error === 'network') { C.warn = 'Live transcription needs an internet connection (Chrome sends the audio to its speech service). Retrying… You can type below.'; C.typeOpen = true; rerender(); }
      else if (ev.error === 'language-not-supported') { C!.warn = 'This browser cannot transcribe ' + esc(C!.lang) + '. Pick another language below.'; rerender(); }
    };
    r.onend = () => { if (C && C.sr === r) C.sr = null; if (C && C.phase === 'live' && !C.muted && !C.speaking && !C.busy && !C.srBlocked) setTimeout(srStart, 200); };
    C.sr = r;
    try { r.start(); } catch { C!.sr = null; }
  }, []);

  const srStop = useCallback(() => {
    if (C?.el) elPause();
    const r = C && C.sr; if (!r || !C) return; C.sr = null; r.onresult = null; r.onend = null; r.onerror = null;
    try { r.abort(); } catch { /* ignore */ }
  }, []);

  const commit = useCallback(async () => {
    if (!C) return;
    const text = (C.buffer + C.interim).trim(); C.buffer = ''; C.interim = '';
    if (!text) return;
    srStop();
    try { await spokenChoice(text); } catch (error) { C.warn = esc((error as Error).message); rerender(); }
    C.s.messages.push({ role: 'me', text, t: Date.now() });
    persist(); rerender(); turn();
  }, [persist, turn, srStop]);

  const armTimer = useCallback(() => {
    if (!C) return;
    window.clearTimeout(C.timer);
    if (!(C.buffer + C.interim).trim()) return;
    C.timer = window.setTimeout(commit, state().elder ? 2600 : 1900);
  }, [commit]);

  /* ------------------------------------------------ microphone + recording */
  const micDenied = (msg: string) => {
    if (!C) return;
    C.recFailed = true; C.srBlocked = true; C.typeOpen = true;
    C.warn = `${msg} <button class="btn sm" id="retryMic">Try again</button> &nbsp;You can also type below, or the presenter can use the rehearsal script.`;
    rerender();
  };
  const openMic = async () => {
    if (!C) return;
    if (!navigator.mediaDevices?.getUserMedia) { micDenied('This browser cannot use the microphone here. Open the app at http://localhost in Chrome or Edge.'); return; }
    try {
      C.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch (e) {
      return micDenied((e as Error).name === 'NotAllowedError' ? 'Microphone permission was denied.' : 'Microphone could not start (' + esc((e as Error).name || (e as Error).message) + ').');
    }
    try {
      const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
      const rec = new MediaRecorder(C.stream, mime ? { mimeType: mime, audioBitsPerSecond: 48000 } : undefined);
      const ext = /mp4/.test(rec.mimeType) ? 'm4a' : /ogg/.test(rec.mimeType) ? 'ogg' : 'webm';
      const seg = C.seg++;
      rec.ondataavailable = ev => {
        if (!ev.data || !ev.data.size || !C) return;
        const blob = ev.data, sid2 = C.s.id;
        C.upq = C.upq.then(() => authFetch(`/api/sessions/${sid2}/audio?seg=${seg}&ext=${ext}`, blob)
          .then(r => r.json())
          .then(j => { if (C && C.s.id === sid2 && !C.s.audio!.some(a => a.file === j.file)) C.s.audio!.push({ file: j.file, url: '/recordings/' + j.file, seg }); })
          .catch(err => console.warn('chunk upload failed', err)));
      };
      rec.start(2000); C.rec = rec; C.recFailed = false;
    } catch { if (C) C.recFailed = true; }
    meter(); rerender();
  };
  const meter = () => {
    if (!C?.stream) return;
    try {
      const ac = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const an = ac.createAnalyser(); an.fftSize = 512;
      ac.createMediaStreamSource(C.stream).connect(an); C.ac = ac;
      const buf = new Uint8Array(an.fftSize);
      const tick = () => {
        if (!C || !C.ac) return;
        an.getByteTimeDomainData(buf); let m = 0;
        for (const v of buf) m = Math.max(m, Math.abs(v - 128));
        const mb = document.getElementById('micBtn');
        if (mb) mb.style.setProperty('--lv', C.muted || C.speaking ? '0' : Math.min(1, m / 50).toFixed(2));
        C.raf = requestAnimationFrame(tick);
      };
      tick();
    } catch { /* ignore */ }
  };
  const closeMic = () => {
    if (!C) return;
    try { if (C.rec && C.rec.state !== 'inactive') C.rec.stop(); } catch { /* ignore */ }
    C.rec = null;
    try { if (C.stream) C.stream.getTracks().forEach(t => t.stop()); } catch { /* ignore */ }
    C.stream = null;
    try { if (C.ac) C.ac.close(); } catch { /* ignore */ }
    C.ac = null; if (C.raf) cancelAnimationFrame(C.raf);
    elClose();
  };
  const retryMic = async () => {
    if (!C) return;
    C.warn = ''; rerender();
    if (!C.stream) await openMic();
    if (C.stream) { C.srBlocked = false; srStart(); }
    rerender();
  };

  /* ------------------------------------------------ start / consent */
  const startCall = async () => {
    if (!C) return;
    if (!C.s.consent) {
      const box = document.getElementById('recordConsent') as HTMLInputElement | null;
      if (!box?.checked) { toast('Please agree before starting the recording.'); box?.focus(); return; }
      try {
        const session = await api('/api/sessions/' + C.s.id, { method: 'PUT', body: { consent: true } });
        C.s.consent = session.consent;
      } catch (error) { toast('Agreement could not be saved. ' + (error as Error).message); return; }
    }
    C.phase = 'live'; C.s.status = 'active'; setActive(C.s.id, C.s.personName); rerender();
    await openMic();
    if (!C.greeted && (C.s.messages.length === C.prevCount)) { C.greeted = true; await turn('greet'); }
    else { C.greeted = true; srStart(); }
  };

  /* ------------------------------------------------ typed input */
  const sendTyped = async (textRaw: string, inputEl: HTMLInputElement) => {
    if (!C) return;
    const text = textRaw.trim(); if (!text) return;
    inputEl.value = '';
    if (C.busy) { inputEl.value = text; return; }
    try { await spokenChoice(text); } catch (error) { inputEl.value = text; toast((error as Error).message); return; }
    if (C.phase !== 'live') { C.phase = 'live'; setActive(C.s.id, C.s.personName); rerender(); }
    stopSpeech(); window.clearTimeout(C.timer); C.buffer = ''; C.interim = ''; srStop();
    C.s.messages.push({ role: 'me', text, t: Date.now(), typed: true });
    persist(); rerender(); turn();
  };
  const micTap = () => {
    if (!C || C.phase !== 'live') return;
    if (C.speaking) { stopSpeech(); C.speaking = false; rerender(); srStart(); return; }
    C.muted = !C.muted;
    if (C.muted) { srStop(); window.clearTimeout(C.timer); if (C.buffer || C.interim) commit(); try { if (C.rec && C.rec.state === 'recording') C.rec.pause(); } catch { /* ignore */ } }
    else { try { if (C.rec && C.rec.state === 'paused') C.rec.resume(); } catch { /* ignore */ } srStart(); }
    rerender();
  };

  /* ------------------------------------------------ rehearsal fallback */
  const rehearse = async () => {
    if (!C || C.rehearsal) return;
    const f = person();
    const am4 = (f?.ch || []).find(c => c.id === 'am4');
    const lines = C.s.mode === 'continue'
      ? ['有一天下大雨……我不记得了。', am4 ? am4.o! : '天还没亮就起身做 kuih。', '好啦，今天讲到这里，我累了。']
      : [am4 ? am4.o! : '天还没亮就起身做 kuih。', '有时候下大雨……我不记得了。', '好啦，今天讲到这里，我累了。'];
    C.rehearsal = true; C.srBlocked = true;
    if (C.phase !== 'live') { C.phase = 'live'; setActive(C.s.id, C.s.personName); }
    closeMic(); srStop(); rerender();
    if (C.s.messages.length === C.prevCount) { C.greeted = true; await turn('greet'); }
    for (const line of lines) {
      if (!C || C.phase !== 'live') return;
      while (C.busy || C.speaking) await sleep(200);
      await sleep(700);
      for (let k = 1; k <= line.length; k++) { if (!C || C.phase !== 'live') return; C.interim = line.slice(0, k); rerender(); await sleep(isZh(line) ? 110 : 40); }
      await sleep(900);
      C.interim = ''; C.s.messages.push({ role: 'me', text: line, t: Date.now(), rehearsal: true }); persist(); rerender();
      await turn();
    }
  };

  /* ------------------------------------------------ end / leave */
  const hangup = useCallback(async (silent: boolean) => {
    if (!C) return;
    window.clearTimeout(C.timer);
    if (C.buffer || C.interim) { const text = (C.buffer + C.interim).trim(); C.buffer = C.interim = ''; if (text) C.s.messages.push({ role: 'me', text, t: Date.now() }); }
    srStop(); stopSpeech();
    C.phase = 'ended';
    const rec = C.rec;
    if (rec && rec.state !== 'inactive') { await new Promise<void>(res => { rec.addEventListener('stop', () => res(), { once: true }); try { rec.stop(); } catch { res(); } }); }
    closeMic();
    await C.upq;
    await api('/api/sessions/' + C.s.id + '/finalize', { method: 'POST' }).catch(() => {});
    C.s.status = 'unfinished';
    await persist();
    if (silent) { C = null; return; }
    setActive(null);
    nav('#/review/' + C.s.id);
  }, [persist, srStop, nav, setActive]);

  const leave = () => {
    const s = C?.s;
    setActive(null);
    if (s && s.messages.length) api('/api/sessions/' + s.id, { method: 'PUT', body: { status: 'unfinished' } }).catch(() => {});
    C = null;
    onLeave(s?.book, s?.person);
  };

  // navigating away mid-call pauses it instead of losing it
  useEffect(() => {
    const onHash = () => {
      if (C && C.phase === 'live' && !location.hash.startsWith('#/call/' + C.s.id)) {
        window.clearTimeout(C.timer); srStop(); stopSpeech();
        try { if (C.rec && C.rec.state === 'recording') C.rec.requestData(); } catch { /* ignore */ }
        closeMic(); C.phase = 'paused'; C.speaking = false; C.busy = false;
        persist();
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [persist, srStop]);

  useEffect(() => () => { /* cleanup on unmount */ if (C && C.phase === 'live') { C.phase = 'paused'; closeMic(); srStop(); } }, []);

  /* ------------------------------------------------ question choice buttons */
  const onQuestionChoice = async (choice: string) => {
    if (!C || C.busy) return;
    const buffered = (C.buffer + C.interim).trim();
    if (C.phase === 'live') {
      C.busy = true; stopSpeech(); C.speaking = false; srStop();
      window.clearTimeout(C.timer); C.buffer = ''; C.interim = '';
      if (buffered) C.s.messages.push({ role: 'me', text: buffered, t: Date.now() });
    }
    try {
      await chooseQuestion(choice);
      if (C.phase === 'live') {
        stopSpeech(); C.speaking = false;
        const choiceText = ({ accept: 'Yes, I would like to answer.', later: 'Another day.', chat: 'Just chat today.', dismiss: 'Set this question aside.' } as Record<string, string>)[choice];
        C.s.messages.push({ role: 'me', text: translate(choiceText), t: Date.now(), typed: true, control: true });
        await persist(); rerender(); await turn();
      } else { C.busy = false; rerender(); }
    } catch (error) { C.busy = false; toast((error as Error).message); rerender(); srStart(); }
  };

  /* ------------------------------------------------ render */
  if (!C) return <div className="call"><p className="dim">Loading the call…</p></div>;
  const c: CallState = C;
  const f = person();
  if (!f) return <div className="call"><p className="dim">Loading the call…</p></div>;
  const elder = state().elder;
  const live = c.phase === 'live';
  const rec = live && c.rec && c.rec.state === 'recording';
  const msgs: CallMessage[] = c.s.messages;

  return (
    <div className="call">
      <div className={`recbar ${rec && !c.muted ? 'rec' : ''}`}><span className="dot"></span>
        <span>{c.rehearsal ? 'Rehearsal · not recording' : rec ? `Recording ${esc(f.call)}'s voice · 正在录音 · saved on this app’s server` : live && c.recFailed ? 'Not recording audio (microphone unavailable) · transcript only' : live ? 'Recording paused · mic off' : 'Not recording'}</span>
      </div>
      {c.rehearsal ? <div className="warn" style={{ textAlign: 'center', background: '#3a2c12', borderColor: '#d9a35b', color: '#ffe3b0' }}><b>REHEARSAL</b> · scripted lines are being typed in for a dry run. This is not {esc(f.call)} speaking live, and nothing is recorded.</div> : null}
      <div className="who2">
        <div className={`p ${live && !c.speaking && !c.busy && !!(c.interim || c.buffer) ? 'talk' : ''}`}>
          <div className="portrait" dangerouslySetInnerHTML={{ __html: face(f) }} />
          <div className="nm">{esc(f.call)}<small>{esc(f.zh || '')}{c.s.mode === 'continue' ? ' · 继续上次的故事' : c.s.mode === 'more' ? ' · adding to a story' : ' · 新故事 new story'}</small></div>
        </div>
        <div className={`p ${c.speaking ? 'talk' : ''}`}>
          <div className={`orb ${c.busy ? 'think' : ''}`} />
          <div className="nm">Rooted<small>listening companion · computer voice</small></div>
        </div>
      </div>
      <div className="cstate">
        {c.phase === 'pre' ? <>Ready when you are<small>Press Start call, then just talk. Pauses are fine.</small></>
          : c.phase === 'paused' ? <>Call paused<small>Everything said so far is kept.</small></>
          : c.busy ? <>Rooted is thinking…</>
          : c.speaking ? <>Rooted is speaking<small>Tap the mic to cut in</small></>
          : c.muted ? <>Mic is off · 麦克风关了<small>Tap the mic to talk again</small></>
          : <>Listening to {esc(f.call)}… · 我在听<small>{c.srBlocked ? 'Speech recognition is unavailable, please type' : 'Take your time. A pause ends your turn.'}</small></>}
      </div>
      {pendingOffer() ? (
        <section className="call-question question-offer">
          <h2>{esc(c.s.questionOffer!.by)} has a question for you</h2>
          <p data-i18n-skip>{esc(c.s.questionOffer!.text)}</p>
          <p className="dim">Would you like to talk about this today? You can also say your choice.</p>
          <div className="offer-choices">
            <button className="btn amb" disabled={c.busy} onClick={() => onQuestionChoice('accept')}>Answer this · 可以聊</button>
            <button className="btn" disabled={c.busy} onClick={() => onQuestionChoice('later')}>Another day · 下次</button>
            <button className="btn" disabled={c.busy} onClick={() => onQuestionChoice('chat')}>Just chat · 聊别的</button>
            <button className="btn ghost" disabled={c.busy} onClick={() => onQuestionChoice('dismiss')}>Set aside · 不想回答</button>
          </div>
        </section>
      ) : c.s.questionText ? (
        <div className="call-question">
          <p className="dim">A question from {esc(c.s.questionBy || 'your family')}</p>
          <p data-i18n-sample>{esc(c.s.questionText)}</p>
          <small>You can skip this and share something else.</small>
        </div>
      ) : ['later', 'chat', 'dismiss'].includes(c.s.questionDecision || '') ? <p className="call-choice-note">We can follow whatever you feel like sharing today.</p> : null}
      <div dangerouslySetInnerHTML={{ __html: c.warn ? `<div class="warn">${c.warn}</div>` : '' }} />
      <div className="tx" aria-live="polite" onClick={e => { /* no-op */ }}>
        {msgs.map((m, k) => (
          <div key={k}>
            {k === 0 && c.prevCount > 0 ? <div className="div">上次 · Last time{c.s.seeded ? ' (3 days ago)' : ''}</div> : null}
            {k === c.prevCount && c.prevCount > 0 ? <div className="div">今天 · Today</div> : null}
            <div className={`ln ${m.role} ${k < c.prevCount ? 'old' : ''}`}>
              <span className="sp">{m.control ? 'Question choice' : m.role === 'me' ? esc(f.call) + (m.typed ? ' · typed' : m.rehearsal ? ' · rehearsal' : '') : 'Rooted' + (m.source === 'demo' ? ' · demo' : '')}</span>
              <span className="t">{esc(m.text)}</span>
            </div>
          </div>
        ))}
        {live && (c.buffer || c.interim) ? <div className="ln me live"><span className="sp">{esc(f.call)} · speaking</span><span className="t">{esc(c.buffer + c.interim)}</span></div> : null}
        {!msgs.length && !(c.buffer || c.interim) ? <p className="dim" style={{ textAlign: 'center', marginTop: 30 }}>The transcript will appear here, word by word, as {esc(f.call)} speaks.</p> : null}
      </div>
      {c.phase === 'pre' || c.phase === 'paused' ? (
        <div className="startcall">
          {!c.s.consent ? <label className="consent-choice"><input type="checkbox" id="recordConsent" /> I agree to record and save this conversation. I can stop, review, or discard it.</label> : null}
          <button className="btn amb" onClick={startCall}>{c.phase === 'paused' || c.s.messages.length > c.prevCount || (c.s.audio || []).length ? '🎙 Resume call · 继续' : c.s.mode === 'continue' ? '🎙 Start call · 继续上次的故事' : '🎙 Start call · 开始'}</button>
          <p className="dim" style={{ fontSize: 14, maxWidth: 560, margin: '10px auto 0' }}>Starting the call turns on the microphone and saves {esc(f.call)}'s recording on this app’s server. Browser speech recognition may use an online speech service. AI replies use the configured provider. You can stop at any time; nothing is published without the family choosing to.</p>
        </div>
      ) : null}
      <div className="typebox" hidden={!c.typeOpen}>
        <input id="typeIn" placeholder={isZh(f.zh) ? '打字也可以 · Type here instead' : 'Type here instead'} aria-label="Type a reply"
          onKeyDown={e => { if (e.key === 'Enter') sendTyped((e.target as HTMLInputElement).value, e.target as HTMLInputElement); }} />
        <button className="btn amb" onClick={e => sendTyped((e.currentTarget.previousElementSibling as HTMLInputElement).value, e.currentTarget.previousElementSibling as HTMLInputElement)}>Send</button>
      </div>
      <div className="ctrls">
        <button className="cb mic lvl" id="micBtn" disabled={!live} onClick={micTap} aria-label="Microphone">
          <span className="c">{c.muted ? '🔇' : '🎙'}</span>
          <span>{c.speaking ? 'Cut in' : c.muted ? 'Mic off · 已静音' : c.recFailed && c.srBlocked ? 'No mic · type below' : 'Mic on'}</span>
        </button>
        <button className="cb end" onClick={() => (live ? hangup(false) : leave())} aria-label="End call"><span className="c">End</span><span>{live ? 'End call · 结束' : 'Close'}</span></button>
        {elder ? null : <>
          <button className={`cb ${c.typeOpen ? 'on' : ''}`} onClick={() => { c.typeOpen = !c.typeOpen; rerender(); if (c.typeOpen) setTimeout(() => document.getElementById('typeIn')?.focus(), 30); }}><span className="c">⌨</span><span>Type</span></button>
          <button className={`cb ${c.voiceOn ? 'on' : ''}`} onClick={() => { c.voiceOn = !c.voiceOn; if (!c.voiceOn) stopSpeech(); rerender(); }}><span className="c">{c.voiceOn ? '🔊' : '🔈'}</span><span>Voice {c.voiceOn ? 'on' : 'off'}</span></button>
        </>}
      </div>
      <div className="src">
        {cfg?.live ? <><span>Replies:</span> <b data-i18n-skip>{esc(cfg.provider === 'anthropic' ? 'Claude' : cfg.provider === 'ilmu' ? 'ILMU' : cfg.provider || '')}</b><span data-i18n-skip>{cfg.linkVersion ? '' : ' (' + esc(cfg.model || '') + ')'}</span></>
          : <span className="demo"><b>DEMO MODE</b> <span>{cfg?.linkVersion ? 'Claude is not available in this view; typing works.' : 'No AI service is connected. Replies use a labelled demo script.'}</span></span>}
        <span>Live transcript:</span> <span>{EL() ? 'ElevenLabs Scribe (live)' : SpeechRec ? 'browser speech recognition' : 'not available in this browser (use Chrome or Edge); typing works'}</span>
        <select aria-label="Speech language" value={c.lang} onChange={e => { c.lang = e.target.value; c.s.lang = c.lang; persist(); srStop(); if (EL()) elClose(); srStart(); rerender(); }}
          style={{ background: '#0f0c09', color: 'var(--ink)', border: '1px solid var(--line)', borderRadius: 8, padding: '2px 6px', marginLeft: 4 }}>
          {(EL() ? [['auto', '自动 Auto (mixed)'] as [string, string], ...LANGS] : LANGS).map(l => <option key={l[0]} value={l[0]}>{l[1]}</option>)}
        </select>
        <span>Rooted uses a separate computer voice.</span>
        {elder ? null : <> · <button className="lnk" style={{ background: 'none', border: 0, color: 'var(--amb)', textDecoration: 'underline', padding: 0 }} onClick={rehearse}>Mic failed? Rehearsal script</button></>}
      </div>
    </div>
  );
}

export function hangupCall(silent: boolean) { return Promise.resolve(); }
export function speechLangDefault() { return speechLanguage(); }
export function getLanguageNow() { return getLanguage(); }
export function stopCallForUnload() { if (C && C.phase === 'live') { try { C.rec && C.rec.requestData(); } catch { /* ignore */ } } }
export const callIsLive = () => !!C && C.phase === 'live';
export const discardLiveCall = () => { C = null; };
