/* Rooted · voice call: live microphone transcript, AI companion replies, recording, review, save draft. */
'use strict';
(function () {
  const R = window.Rooted, { $, $$, esc, api } = R;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const LANGS = [['zh-CN', '华语'], ['en-MY', 'English'], ['ms-MY', 'Melayu'], ['zh-HK', '粤语'], ['zh-TW', '华语 (台湾)']];
  let C = null; // current call
  const EL = () => (R.APP.config || {}).stt === 'elevenlabs'; // ElevenLabs Scribe realtime instead of the browser recogniser
  const EL_CODE = { 'zh-CN': 'zh', 'zh-TW': 'zh', 'zh-HK': 'yue', 'en-MY': 'en', 'ms-MY': 'ms' };

  const isZh = s => /[㐀-鿿]/.test(s || '');
  const now = () => Date.now();
  function person() { const b = R.bookById(C.s.book); return b && R.pById(b, C.s.person); }
  function setActive(on) { const S = R.S(); S.activeCall = on ? { id: C.s.id, name: C.s.personName } : null; R.save(); }
  window.addEventListener('rooted:languagechange', () => {
    if (!C || C.phase === 'live' || C.s.lang) return;
    C.lang = window.I18n?.speechLanguage() || C.lang;
    if ($('#langSel')) $('#langSel').value = C.lang;
  });

  function pendingOffer() {
    return C.s.mode !== 'continue' && C.s.questionOffer && !C.s.questionDecision;
  }
  async function chooseQuestion(choice) {
    const session = await api('/api/sessions/' + C.s.id + '/question', { method: 'POST', body: { choice } });
    C.s = { ...session, messages: C.s.messages, audio: C.s.audio };
  }
  async function spokenChoice(text) {
    if (!pendingOffer()) return;
    let choice;
    if (/不要问|不想讲|不想说|别再问|不再问|don't ask|do not ask|dismiss|jangan tanya|tidak mahu|ketepikan/i.test(text)) choice = 'dismiss';
    else if (/下次|改天|迟点|later|another day|not today|nanti|hari lain|lain kali|bukan hari ini/i.test(text)) choice = 'later';
    else if (/别的|其他|聊聊天|just chat|something else|another topic|berbual sahaja|perkara lain/i.test(text)) choice = 'chat';
    else if (/^(可以|好[啊呀的吧]?|想[讲说聊]|愿意|yes|sure|okay|ok|boleh|ya|baik)([\s，,。.!！]|$)/i.test(text)) choice = 'accept';
    if (choice) await chooseQuestion(choice);
  }

  /* ---------------------------------------------------------------- start */
  async function startNew(bid, pid, opts = {}) {
    const b = R.bookById(bid), f = R.pById(b, pid);
    const about = opts.about;
    const s = await api('/api/sessions', { method: 'POST', body: { book: bid, person: pid, personName: f.call, mode: about ? 'more' : 'new', topic: opts.topic || '', question: opts.question || null, memory: about ? `"${about.title}" (${about.today ? 'today' : about.y || ''}${about.place ? ', ' + about.place : ''}). What she said then: ${about.o || about.en || ''}` : '' } });
    C = null; R.S().activeCall = { id: s.id, name: f.call }; R.save();
    R.nav('#/call/' + s.id);
  }
  async function startContinue(bid, pid) {
    const ss = await api(`/api/sessions?book=${encodeURIComponent(bid)}&person=${encodeURIComponent(pid)}`);
    const last = ss.find(s => s.status === 'unfinished' || s.status === 'active');
    if (!last) { R.toast('Nothing unfinished yet. Starting a new story.'); return startNew(bid, pid); }
    const her = last.messages.filter(m => m.role === 'me').map(m => m.text).join(' ');
    await api('/api/sessions/' + last.id, { method: 'PUT', body: { status: 'active', mode: 'continue', memory: last.memory || ('Earlier in this conversation she said: ' + her) } });
    C = null; R.S().activeCall = { id: last.id, name: last.personName }; R.save();
    R.nav('#/call/' + last.id);
  }

  /* ---------------------------------------------------------------- open (render) */
  async function open(sid) {
    R.setView('call');
    if (!C || C.s.id !== sid) {
      let s;
      try { s = await api('/api/sessions/' + sid); } catch { R.toast('That call could not be found'); return R.nav('#/shelf'); }
      if (s.status === 'saved' || s.status === 'discarded') { R.S().activeCall = null; R.save(); return R.nav('#/review/' + sid); }
      C = { s, phase: 'pre', prevCount: s.messages.length, buffer: '', interim: '', muted: false, speaking: false, busy: false, voiceOn: true, typeOpen: !(SR || EL()), lang: guessLang(s), upq: Promise.resolve(), seg: (s.audio || []).length, rehearsal: false, warn: '', srBlocked: false, greeted: false };
    }
    if (C.phase === 'live') { /* came back to a live call */ }
    render();
  }
  function guessLang(s) { if (s.lang) return s.lang; if (window.I18n) return I18n.speechLanguage(); const f = (() => { const b = R.bookById(s.book); return b && R.pById(b, s.person); })(); const l = (f && f.lang) || ''; return /Mandarin|Hokkien|华|Chinese/i.test(l) ? 'zh-CN' : /Cantonese|广东/i.test(l) ? 'zh-HK' : /Malay|Melayu/i.test(l) && !/English/i.test(l) ? 'ms-MY' : /English|Manglish/i.test(l) ? 'en-MY' : 'zh-CN'; }

  function render() {
    const f = person(), cfg = R.APP.config || {}, live = C.phase === 'live';
    const elder = R.S().elder;
    $('#vCall').innerHTML = `<div class="call">
      <div class="recbar ${live && !C.muted && C.rec ? 'rec' : ''}" id="recbar"><span class="dot"></span><span id="recTxt"></span></div>
      ${C.rehearsal ? '<div class="warn" style="text-align:center;background:#3a2c12;border-color:#d9a35b;color:#ffe3b0"><b>REHEARSAL</b> · scripted lines are being typed in for a dry run. This is not ' + esc(f.call) + ' speaking live, and nothing is recorded.</div>' : ''}
      <div class="who2"><div class="p" id="pHer"><div class="portrait">${R.face(f)}</div><div class="nm">${esc(f.call)}<small>${esc(f.zh || '')}${C.s.mode === 'continue' ? ' · 继续上次的故事' : C.s.mode === 'more' ? ' · adding to a story' : ' · 新故事 new story'}</small></div></div>
        <div class="p" id="pAI"><div class="orb" id="orb"></div><div class="nm">Rooted<small>listening companion · computer voice</small></div></div></div>
      <div class="cstate" id="cstate"></div>
      ${pendingOffer() ? `<section class="call-question question-offer"><h2>${esc(C.s.questionOffer.by)} has a question for you</h2><p ${C.s.questionOffer.sample ? 'data-i18n-sample' : ''}>${esc(C.s.questionOffer.text)}</p><p class="dim">Would you like to talk about this today? You can also say your choice.</p><div class="offer-choices"><button class="btn amb" data-question-choice="accept">Answer this · 可以聊</button><button class="btn" data-question-choice="later">Another day · 下次</button><button class="btn" data-question-choice="chat">Just chat · 聊别的</button><button class="btn ghost" data-question-choice="dismiss">Set aside · 不想回答</button></div></section>` : C.s.questionText ? `<div class="call-question"><p class="dim">A question from ${esc(C.s.questionBy || 'your family')}</p><p ${C.s.questionSample ? 'data-i18n-sample' : ''}>${esc(C.s.questionText)}</p><small>You can skip this and share something else.</small></div>` : ['later', 'chat', 'dismiss'].includes(C.s.questionDecision) ? '<p class="call-choice-note">We can follow whatever you feel like sharing today.</p>' : ''}
      <div id="warnBox"></div>
      <div class="tx" id="tx" aria-live="polite"></div>
      ${C.phase === 'pre' || C.phase === 'paused' ? `<div class="startcall">${!C.s.consent ? '<label class="consent-choice"><input type="checkbox" id="recordConsent"> I agree to record and save this conversation. I can stop, review, or discard it.</label>' : ''}<button class="btn amb" id="startBtn">${C.phase === 'paused' || C.s.messages.length > C.prevCount || (C.s.audio || []).length ? '🎙 Resume call · 继续' : C.s.mode === 'continue' ? '🎙 Start call · 继续上次的故事' : '🎙 Start call · 开始'}</button>
         <p class="dim" style="font-size:14px;max-width:560px;margin:10px auto 0">Starting the call turns on the microphone and saves ${esc(f.call)}'s recording on this app’s server. Browser speech recognition may use an online speech service. AI replies use the configured provider. You can stop at any time; nothing is published without the family choosing to.</p></div>` : ''}
      <div class="typebox" id="typebox" ${C.typeOpen ? '' : 'hidden'}><input id="typeIn" placeholder="${isZh(f.zh) ? '打字也可以 · Type here instead' : 'Type here instead'}" aria-label="Type a reply"><button class="btn amb" id="typeSend">Send</button></div>
      <div class="ctrls">
        <button class="cb mic ${C.muted ? 'off' : ''} lvl" id="micBtn" ${live ? '' : 'disabled'} aria-label="Microphone"><span class="c" id="micIcon">${C.muted ? '🔇' : '🎙'}</span><span id="micLab">${C.muted ? 'Mic off · 已静音' : 'Mic on'}</span></button>
        <button class="cb end" id="endBtn" aria-label="End call"><span class="c">End</span><span>${live ? 'End call · 结束' : 'Close'}</span></button>
        ${elder ? '' : `<button class="cb ${C.typeOpen ? 'on' : ''}" id="typeBtn"><span class="c">⌨</span><span>Type</span></button>
        <button class="cb ${C.voiceOn ? 'on' : ''}" id="voiceBtn"><span class="c">${C.voiceOn ? '🔊' : '🔈'}</span><span>Voice ${C.voiceOn ? 'on' : 'off'}</span></button>`}
      </div>
      <div class="src">${cfg.live ? `<span>Replies:</span> <b data-i18n-skip>${esc(cfg.provider === 'anthropic' ? 'Claude' : cfg.provider === 'ilmu' ? 'ILMU' : cfg.provider)}</b><span data-i18n-skip>${cfg.linkVersion ? '' : ' (' + esc(cfg.model) + ')'}</span>` : `<span class="demo"><b>DEMO MODE</b> <span>${cfg.linkVersion ? 'Claude is not available in this view; typing works.' : 'No AI service is connected. Replies use a labelled demo script.'}</span></span>`}
        <span>Live transcript:</span> <span>${EL() ? 'ElevenLabs Scribe (live)' : SR ? 'browser speech recognition' : 'not available in this browser (use Chrome or Edge); typing works'}</span>
        <select id="langSel" aria-label="Speech language" style="background:#0f0c09;color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:2px 6px;margin-left:4px">${(EL() ? [['auto', '自动 Auto (mixed)'], ...LANGS] : LANGS).map(l => `<option value="${l[0]}" ${C.lang === l[0] ? 'selected' : ''}>${l[1]}</option>`).join('')}</select>
        <span>Rooted uses a separate computer voice.</span>
        ${elder ? '' : ` · <button class="lnk" id="rehBtn" style="background:none;border:0;color:var(--amb);text-decoration:underline;padding:0">Mic failed? Rehearsal script</button>`}</div>
    </div>`;
    $('#startBtn') && ($('#startBtn').onclick = startCall);
    $$('[data-question-choice]').forEach(button => {
      button.disabled = C.busy;
      button.onclick = async () => {
        if (C.busy) return;
        const choice = button.dataset.questionChoice;
        const buffered = (C.buffer + C.interim).trim();
        if (C.phase === 'live') {
          C.busy = true; stopSpeech(); C.speaking = false; srStop();
          clearTimeout(C.timer); C.buffer = ''; C.interim = '';
          if (buffered) C.s.messages.push({ role: 'me', text: buffered, t: now() });
        }
        $$('[data-question-choice]').forEach(b => b.disabled = true);
        try {
          await chooseQuestion(choice);
          if (C.phase === 'live') {
            stopSpeech(); C.speaking = false;
            const choiceText = ({ accept: 'Yes, I would like to answer.', later: 'Another day.', chat: 'Just chat today.', dismiss: 'Set this question aside.' })[choice];
            C.s.messages.push({ role: 'me', text: window.I18n ? I18n.translate(choiceText) : choiceText, t: now(), typed: true, control: true });
            await persist(); render(); await turn();
          } else { C.busy = false; render(); }
        } catch (error) { C.busy = false; R.toast(error.message); render(); srStart(); }
      };
    });
    $('#endBtn').onclick = () => (C.phase === 'live' ? hangup() : leave());
    $('#micBtn').onclick = micTap;
    $('#typeBtn') && ($('#typeBtn').onclick = () => { C.typeOpen = !C.typeOpen; $('#typebox').hidden = !C.typeOpen; $('#typeBtn').classList.toggle('on', C.typeOpen); if (C.typeOpen) $('#typeIn').focus(); });
    $('#voiceBtn') && ($('#voiceBtn').onclick = () => { C.voiceOn = !C.voiceOn; if (!C.voiceOn) stopSpeech(); render(); });
    $('#typeSend').onclick = sendTyped;
    $('#typeIn').onkeydown = e => { if (e.key === 'Enter') sendTyped(); };
    $('#langSel').onchange = e => { C.lang = e.target.value; C.s.lang = C.lang; persist(); srStop(); if (EL()) elClose(); srStart(); };
    $('#rehBtn') && ($('#rehBtn').onclick = rehearse);
    drawTx(); drawState(); drawWarn();
  }
  function drawState() {
    $$('[data-question-choice]').forEach(button => button.disabled = C.busy);
    const el = $('#cstate'); if (!el) return;
    const f = person();
    let t = '', sub = '';
    if (C.phase === 'pre') { t = 'Ready when you are'; sub = 'Press Start call, then just talk. Pauses are fine.'; }
    else if (C.phase === 'paused') { t = 'Call paused'; sub = 'Everything said so far is kept.'; }
    else if (C.busy) { t = 'Rooted is thinking…'; }
    else if (C.speaking) { t = 'Rooted is speaking'; sub = 'Tap the mic to cut in'; }
    else if (C.muted) { t = 'Mic is off · 麦克风关了'; sub = 'Tap the mic to talk again'; }
    else { t = `Listening to ${f.call}… · 我在听`; sub = C.srBlocked ? 'Speech recognition is unavailable, please type' : 'Take your time. A pause ends your turn.'; }
    el.innerHTML = esc(t) + (sub ? `<small>${esc(sub)}</small>` : '');
    $('#orb') && $('#orb').classList.toggle('think', !!C.busy);
    $('#pAI') && $('#pAI').classList.toggle('talk', !!C.speaking);
    $('#pHer') && $('#pHer').classList.toggle('talk', C.phase === 'live' && !C.speaking && !C.busy && !!(C.interim || C.buffer));
    const rb = $('#recbar'), rt = $('#recTxt');
    if (rb) { const rec = !!(C.phase === 'live' && (C.rec && C.rec.state === 'recording')); rb.classList.toggle('rec', rec); rt.textContent = C.rehearsal ? 'Rehearsal · not recording' : rec ? `Recording ${f.call}'s voice · 正在录音 · saved on this app’s server` : C.phase === 'live' && C.recFailed ? 'Not recording audio (microphone unavailable) · transcript only' : C.phase === 'live' ? 'Recording paused · mic off' : 'Not recording'; }
    const mb = $('#micBtn'); if (mb) { mb.classList.toggle('off', C.muted); $('#micIcon').textContent = C.muted ? '🔇' : '🎙'; $('#micLab').textContent = C.speaking ? 'Cut in' : C.muted ? 'Mic off · 已静音' : (C.recFailed && C.srBlocked) ? 'No mic · type below' : 'Mic on'; }
  }
  function drawWarn() { const w = $('#warnBox'); if (!w) return; w.innerHTML = C.warn ? `<div class="warn">${C.warn}</div>` : ''; const rt = $('#retryMic'); if (rt) rt.onclick = () => { C.warn = ''; C.srBlocked = false; drawWarn(); retryMic(); }; const ra = $('#retryAI'); if (ra) ra.onclick = () => { C.warn = ''; drawWarn(); turn(); }; }
  function drawTx() {
    const el = $('#tx'); if (!el) return;
    const f = person(), msgs = C.s.messages;
    const line = (m, k) => `<div class="ln ${m.role} ${k < C.prevCount ? 'old' : ''}"><span class="sp">${m.control ? 'Question choice' : m.role === 'me' ? esc(f.call) + (m.typed ? ' · typed' : m.rehearsal ? ' · rehearsal' : '') : 'Rooted' + (m.source === 'demo' ? ' · demo' : '')}</span><span class="t">${esc(m.text)}</span></div>`;
    let html = '';
    msgs.forEach((m, k) => { if (k === 0 && C.prevCount > 0) html += `<div class="div">上次 · Last time${C.s.seeded ? ' (3 days ago)' : ''}</div>`; if (k === C.prevCount && C.prevCount > 0) html += `<div class="div">今天 · Today</div>`; html += line(m, k); });
    if (C.phase === 'live' && (C.buffer || C.interim)) html += `<div class="ln me live"><span class="sp">${esc(f.call)} · speaking</span><span class="t">${esc(C.buffer + C.interim)}</span></div>`;
    if (!msgs.length && !(C.buffer || C.interim)) html = `<p class="dim" style="text-align:center;margin-top:30px">The transcript will appear here, word by word, as ${esc(f.call)} speaks.</p>`;
    el.innerHTML = html; el.scrollTop = el.scrollHeight;
  }
  async function persist() { try { await api('/api/sessions/' + C.s.id, { method: 'PUT', body: { messages: C.s.messages, status: C.s.status, lang: C.lang } }); } catch (e) { console.warn('persist failed', e); } }

  /* ---------------------------------------------------------------- microphone + recording */
  async function startCall() {
    if (!C.s.consent) {
      if (!$('#recordConsent')?.checked) { R.toast('Please agree before starting the recording.'); $('#recordConsent')?.focus(); return; }
      try {
        const session = await api('/api/sessions/' + C.s.id, { method: 'PUT', body: { consent: true } });
        C.s.consent = session.consent;
      } catch (error) { R.toast('Agreement could not be saved. ' + error.message); return; }
    }
    C.phase = 'live'; C.s.status = 'active'; setActive(true); render();
    await openMic();
    if (!C.greeted && (C.s.messages.length === C.prevCount)) { C.greeted = true; await turn('greet'); }
    else { C.greeted = true; srStart(); }
  }
  async function openMic() {
    if (!navigator.mediaDevices?.getUserMedia) { micDenied('This browser cannot use the microphone here. Open the app at http://localhost in Chrome or Edge.'); return; }
    try {
      C.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch (e) {
      return micDenied(e.name === 'NotAllowedError' ? 'Microphone permission was denied.' : 'Microphone could not start (' + esc(e.name || e.message) + ').');
    }
    try {
      const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
      const rec = new MediaRecorder(C.stream, mime ? { mimeType: mime, audioBitsPerSecond: 48000 } : undefined);
      const ext = /mp4/.test(rec.mimeType) ? 'm4a' : /ogg/.test(rec.mimeType) ? 'ogg' : 'webm';
      const seg = C.seg++;
      rec.ondataavailable = ev => {
        if (!ev.data || !ev.data.size) return;
        const blob = ev.data, sid = C.s.id;
        C.upq = C.upq.then(() => fetch(`/api/sessions/${sid}/audio?seg=${seg}&ext=${ext}`, { method: 'POST', body: blob }).then(r => r.json()).then(j => { if (C && C.s.id === sid && !C.s.audio.some(a => a.file === j.file)) C.s.audio.push({ file: j.file, url: '/recordings/' + j.file, seg }); }).catch(err => console.warn('chunk upload failed', err)));
      };
      rec.start(2000); C.rec = rec; C.recFailed = false;
    } catch (e) { console.warn('recorder', e); C.recFailed = true; }
    meter();
    drawState();
  }
  function micDenied(msg) {
    C.recFailed = true; C.srBlocked = true; C.typeOpen = true;
    C.warn = `${msg} <button class="btn sm" id="retryMic">Try again</button> &nbsp;You can also type below, or the presenter can use the rehearsal script.`;
    render();
  }
  async function retryMic() { if (!C.stream) await openMic(); if (C.stream) { C.srBlocked = false; srStart(); } drawState(); }
  function meter() {
    try {
      const ac = new (window.AudioContext || window.webkitAudioContext)(), an = ac.createAnalyser(); an.fftSize = 512;
      ac.createMediaStreamSource(C.stream).connect(an); C.ac = ac;
      const buf = new Uint8Array(an.fftSize);
      const tick = () => { if (!C || !C.ac) return; an.getByteTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128)); const mb = $('#micBtn'); if (mb) mb.style.setProperty('--lv', C.muted || C.speaking ? 0 : Math.min(1, m / 50).toFixed(2)); C.raf = requestAnimationFrame(tick); };
      tick();
    } catch {}
  }
  function closeMic() {
    try { C.rec && C.rec.state !== 'inactive' && C.rec.stop(); } catch {}
    C.rec = null;
    try { C.stream && C.stream.getTracks().forEach(t => t.stop()); } catch {}
    C.stream = null;
    try { C.ac && C.ac.close(); } catch {}
    C.ac = null; cancelAnimationFrame(C.raf);
    elClose();
  }

  /* ---------------------------------------------------------------- ElevenLabs Scribe realtime (optional) */
  // The browser streams 16 kHz PCM from the same microphone to ElevenLabs over a WebSocket, using a single-use
  // token from our server (the API key never reaches the browser). Partial words arrive as she speaks.
  async function elStart() {
    if (C.el) { if (!C.el.on) { C.el.on = true; C.el.onAt = now(); } return; }
    if (!C.stream) return;
    const el = C.el = { on: true, onAt: now(), ws: null, ctx: null, node: null };
    let tok;
    try { tok = await api('/api/stt-token', { method: 'POST', body: {} }); }
    catch (e) { if (C.el === el) C.el = null; return elFail('ElevenLabs did not start (' + esc(e.message || 'token') + ').'); }
    if (!C || C.el !== el) return;
    const q = new URLSearchParams({ model_id: tok.model || 'scribe_v2_realtime', token: tok.token, audio_format: 'pcm_16000', commit_strategy: 'vad', vad_silence_threshold_secs: R.S().elder ? '1.8' : '1.2' });
    if (EL_CODE[C.lang]) q.set('language_code', EL_CODE[C.lang]);
    const ws = el.ws = new WebSocket('wss://api.elevenlabs.io/v1/speech-to-text/realtime?' + q);
    ws.onmessage = ev => {
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      const t = m.message_type;
      if (t === 'partial_transcript') { if (!el.on || !C) return; C.interim = m.text || ''; drawTx(); drawState(); armTimer(); }
      else if (t === 'committed_transcript' || t === 'committed_transcript_with_timestamps') {
        if (!el.on || !C || now() - el.onAt < 400 || !(m.text || '').trim()) return; // ignore a segment closed before she was listened to again
        C.buffer += (C.buffer && !isZh(m.text) ? ' ' : '') + m.text.trim(); C.interim = ''; drawTx(); drawState(); armTimer();
      }
      else if (/error|exceeded|limited|overflow|exhausted|unaccepted/.test(t || '')) { console.warn('ElevenLabs', m); if (t !== 'insufficient_audio_activity') elFail('ElevenLabs: ' + esc(m.error || t) + '.'); }
    };
    ws.onclose = () => { if (C && C.el === el) { C.el = null; elStop(el); if (C.phase === 'live' && el.on && !C.srBlocked) setTimeout(() => C && C.phase === 'live' && srStart(), 800); } };
    ws.onopen = () => {
      try {
        const ctx = el.ctx = new AudioContext({ sampleRate: 16000 });
        const src = ctx.createMediaStreamSource(C.stream), node = el.node = ctx.createScriptProcessor(4096, 1, 1);
        const mute = ctx.createGain(); mute.gain.value = 0;
        node.onaudioprocess = e => {
          if (ws.readyState !== 1) return;
          const live = el.on && C && !C.muted && !C.speaking;
          const f32 = e.inputBuffer.getChannelData(0), i16 = new Int16Array(f32.length);
          if (live) for (let i = 0; i < f32.length; i++) { const v = Math.max(-1, Math.min(1, f32[i])); i16[i] = v < 0 ? v * 32768 : v * 32767; }
          // while Rooted is thinking or speaking we send silence: it keeps the session open and lets her last segment close
          const b = new Uint8Array(i16.buffer); let bin = ''; for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
          ws.send(JSON.stringify({ message_type: 'input_audio_chunk', audio_base_64: btoa(bin), commit: false, sample_rate: 16000 }));
        };
        src.connect(node); node.connect(mute); mute.connect(ctx.destination);
      } catch (e) { elFail('This browser could not stream the microphone (' + esc(e.message) + ').'); }
    };
  }
  function elPause() { if (C.el) C.el.on = false; }
  function elStop(el) { try { el.node && (el.node.onaudioprocess = null); } catch {} try { el.ctx && el.ctx.close(); } catch {} try { el.ws && el.ws.readyState <= 1 && el.ws.close(); } catch {} }
  function elClose() { if (!C || !C.el) return; const el = C.el; C.el = null; el.on = false; elStop(el); }
  function elFail(msg) {
    elClose(); if (!C) return;
    C.srBlocked = true; C.typeOpen = true;
    C.warn = `${msg} <button class="btn sm" id="retryMic">Try again</button> &nbsp;You can type below meanwhile.`;
    render();
  }

  /* ---------------------------------------------------------------- live speech recognition */
  function srStart() {
    if (EL()) { if (!C.srBlocked && C.phase === 'live' && !C.muted && !C.speaking && !C.busy && !C.rehearsal) elStart(); return; }
    if (!SR || C.srBlocked || C.phase !== 'live' || C.muted || C.speaking || C.busy || C.sr || C.rehearsal) return;
    const r = new SR(); r.lang = C.lang; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
    r.onresult = ev => {
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) { const res = ev.results[i]; if (res.isFinal) C.buffer += res[0].transcript; else interim += res[0].transcript; }
      C.interim = interim; drawTx(); drawState(); armTimer();
    };
    r.onerror = ev => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') { C.srBlocked = true; C.typeOpen = true; C.warn = 'Speech recognition was blocked by the browser. <button class="btn sm" id="retryMic">Try again</button> &nbsp;You can type below meanwhile.'; render(); }
      else if (ev.error === 'network') { C.warn = 'Live transcription needs an internet connection (Chrome sends the audio to its speech service). Retrying… You can type below.'; C.typeOpen = true; drawWarn(); $('#typebox').hidden = false; }
      else if (ev.error === 'language-not-supported') { C.warn = 'This browser cannot transcribe ' + esc(C.lang) + '. Pick another language below.'; drawWarn(); }
    };
    r.onend = () => { if (C.sr === r) C.sr = null; if (C.phase === 'live' && !C.muted && !C.speaking && !C.busy && !C.srBlocked) setTimeout(srStart, 200); };
    C.sr = r;
    try { r.start(); } catch { C.sr = null; }
  }
  function srStop() {
    if (C && C.el) elPause();
    const r = C && C.sr; if (!r) return; C.sr = null; r.onresult = null; r.onend = null; r.onerror = null; try { r.abort(); } catch {} }
  function armTimer() {
    clearTimeout(C.timer);
    if (!(C.buffer + C.interim).trim()) return;
    C.timer = setTimeout(commit, R.S().elder ? 2600 : 1900);
  }
  async function commit() {
    const text = (C.buffer + C.interim).trim(); C.buffer = ''; C.interim = '';
    if (!text) return;
    srStop();
    try { await spokenChoice(text); } catch (error) { C.warn = esc(error.message); drawWarn(); }
    C.s.messages.push({ role: 'me', text, t: now() });
    persist(); render(); turn();
  }
  async function sendTyped() {
    const el = $('#typeIn'), text = el.value.trim(); if (!text) return; el.value = '';
    if (C.busy) { el.value = text; return; }
    try { await spokenChoice(text); } catch (error) { el.value = text; R.toast(error.message); return; }
    if (C.phase !== 'live') { C.phase = 'live'; setActive(true); render(); }
    stopSpeech(); clearTimeout(C.timer); C.buffer = ''; C.interim = ''; srStop();
    C.s.messages.push({ role: 'me', text, t: now(), typed: true }); persist(); render(); turn();
  }
  function micTap() {
    if (C.phase !== 'live') return;
    if (C.speaking) { stopSpeech(); C.speaking = false; drawState(); srStart(); return; }
    C.muted = !C.muted;
    if (C.muted) { srStop(); clearTimeout(C.timer); if (C.buffer || C.interim) commit(); try { C.rec && C.rec.state === 'recording' && C.rec.pause(); } catch {} }
    else { try { C.rec && C.rec.state === 'paused' && C.rec.resume(); } catch {} srStart(); }
    drawState();
  }

  /* ---------------------------------------------------------------- AI turn + companion voice */
  async function turn(phase = 'turn') {
    C.busy = true; drawState();
    const f = person();
    let r;
    try {
      r = await api('/api/chat', { method: 'POST', body: {
        phase, mode: C.s.mode, responseLanguage: C.lang, memory: C.s.memory || '', question: C.s.questionSample && window.I18n ? I18n.translate(C.s.questionText) : C.s.questionText || '', questionOffer: pendingOffer() ? { ...C.s.questionOffer, text: C.s.questionOffer.sample && window.I18n ? I18n.translate(C.s.questionOffer.text) : C.s.questionOffer.text } : null, questionDecision: C.s.questionDecision, listener: R.U().name,
        person: { call: f.call, name: f.name, zh: f.zh, born: f.born, place: f.id === 'sample' ? 'Ipoh, Perak (now Cheras, Kuala Lumpur)' : f.place, lang: f.lang },
        chapters: R.chOf(f).slice(0, 12).map(c => ({ year: c.today ? 'today' : c.y, title: c.title, place: c.place, o: c.o })),
        messages: C.s.messages.map(m => ({ role: m.role, text: m.text })),
        callLang: C.lang,
      } });
    } catch (e) {
      C.busy = false;
      C.warn = esc(e.message || 'The AI service did not answer.') + ' <button class="btn sm" id="retryAI">Try again</button>';
      drawWarn(); drawState(); srStart(); return;
    }
    C.busy = false;
    if (!C || C.phase !== 'live') return;
    if (r.fallback) { C.warn = esc(r.note) + ' Check the API key in .env, then restart the server.'; drawWarn(); }
    C.s.messages.push({ role: 'ai', text: r.reply, t: now(), source: r.source });
    persist(); drawTx();
    await say(r.reply);
    if (r.end) { await sleep(600); return hangup(); }
    srStart(); drawState();
  }
  const sleep = ms => new Promise(res => setTimeout(res, ms));
  async function say(text) {
    if (!C.voiceOn || !text) return;
    C.speaking = true; srStop(); drawState();
    try {
      if (['openai', 'elevenlabs', 'ilmu'].includes((R.APP.config || {}).tts)) {
        const res = await fetch('/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, lang: C.lang }) });
        if (res.ok && res.status !== 204) { const url = URL.createObjectURL(await res.blob()); const a = new Audio(url); C.ttsAudio = a; await new Promise(done => { a.onended = a.onerror = done; a.play().catch(done); }); URL.revokeObjectURL(url); C.speaking = false; drawState(); return; }
      }
      await browserSay(text);
    } finally { C.speaking = false; C.ttsAudio = null; drawState(); }
  }
  function pickVoice(lang) {
    const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
    const want = lang.toLowerCase(), pre = want.split('-')[0];
    return vs.find(v => v.lang.toLowerCase() === want && /google|natural|online/i.test(v.name)) || vs.find(v => v.lang.toLowerCase() === want) || vs.find(v => v.lang.toLowerCase().startsWith(pre)) || null;
  }
  function browserSay(text) {
    return new Promise(done => {
      if (!window.speechSynthesis) return done();
      try {
        speechSynthesis.cancel();
        const lang = isZh(text) ? (C.lang === 'zh-HK' ? 'zh-HK' : 'zh-CN') : C.lang.startsWith('ms') ? 'ms-MY' : 'en-GB';
        const u = new SpeechSynthesisUtterance(text), v = pickVoice(lang);
        u.lang = lang; if (v) u.voice = v; u.rate = R.S().elder ? .9 : 1;
        const guard = setTimeout(done, 1500 + text.length * (isZh(text) ? 260 : 75));
        u.onend = u.onerror = () => { clearTimeout(guard); done(); };
        C.utt = u; speechSynthesis.speak(u);
      } catch { done(); }
    });
  }
  function stopSpeech() { try { speechSynthesis.cancel(); } catch {} try { C.ttsAudio && C.ttsAudio.pause(); } catch {} }

  /* ---------------------------------------------------------------- rehearsal fallback (clearly labelled, no recording) */
  async function rehearse() {
    if (C.rehearsal) return;
    const f = person();
    const am4 = (f.ch || []).find(c => c.id === 'am4');
    const lines = C.s.mode === 'continue'
      ? ['有一天下大雨……我不记得了。', am4 ? am4.o : '天还没亮就起身做 kuih。', '好啦，今天讲到这里，我累了。']
      : [am4 ? am4.o : '天还没亮就起身做 kuih。', '有时候下大雨……我不记得了。', '好啦，今天讲到这里，我累了。'];
    C.rehearsal = true; C.srBlocked = true;
    if (C.phase !== 'live') { C.phase = 'live'; setActive(true); }
    closeMic(); srStop(); render();
    if (C.s.messages.length === C.prevCount) { C.greeted = true; await turn('greet'); }
    for (const line of lines) {
      if (!C || C.phase !== 'live') return;
      while (C.busy || C.speaking) await sleep(200);
      await sleep(700);
      for (let k = 1; k <= line.length; k++) { if (!C || C.phase !== 'live') return; C.interim = line.slice(0, k); drawTx(); drawState(); await sleep(isZh(line) ? 110 : 40); }
      await sleep(900);
      C.interim = ''; C.s.messages.push({ role: 'me', text: line, t: now(), rehearsal: true }); persist(); drawTx();
      await turn();
    }
  }

  /* ---------------------------------------------------------------- end / leave */
  async function hangup(silent) {
    if (!C) return;
    clearTimeout(C.timer);
    if (C.buffer || C.interim) { const text = (C.buffer + C.interim).trim(); C.buffer = C.interim = ''; if (text) C.s.messages.push({ role: 'me', text, t: now() }); }
    srStop(); stopSpeech();
    C.phase = 'ended';
    const rec = C.rec;
    if (rec && rec.state !== 'inactive') { await new Promise(res => { rec.addEventListener('stop', res, { once: true }); try { rec.stop(); } catch { res(); } }); }
    closeMic();
    await C.upq;
    await api('/api/sessions/' + C.s.id + '/finalize', { method: 'POST' }).catch(() => {});
    C.s.status = 'unfinished';
    await persist();
    if (silent) { C = null; return; }
    R.nav('#/review/' + C.s.id);
  }
  function leave() { // close without a live call: keep the session for "continue"
    const s = C && C.s; C = null; R.S().activeCall = null; R.save();
    if (s && s.messages.length) api('/api/sessions/' + s.id, { method: 'PUT', body: { status: 'unfinished' } }).catch(() => {});
    const b = s && R.bookById(s.book); R.nav(b ? `#/elder/${b.id}/${s.person}` : '#/shelf');
  }
  // Navigating away mid-call pauses it instead of losing it.
  window.addEventListener('hashchange', () => {
    if (C && C.phase === 'live' && !location.hash.startsWith('#/call/' + C.s.id)) {
      clearTimeout(C.timer); srStop(); stopSpeech();
      try { C.rec && C.rec.state === 'recording' && C.rec.requestData(); } catch {}
      closeMic(); C.phase = 'paused'; C.speaking = false; C.busy = false; persist(); R.updatePill();
    }
  });
  window.addEventListener('beforeunload', () => { if (C && C.phase === 'live') { try { C.rec && C.rec.requestData(); } catch {} navigator.sendBeacon && navigator.sendBeacon('/api/sessions/' + C.s.id, new Blob([JSON.stringify({ messages: C.s.messages })], { type: 'application/json' })); } });

  /* ---------------------------------------------------------------- review + save draft */
  function sceneFor(t) { return /kuih|巴刹|pasar|market|卖|糕/i.test(t) ? 'stall' : /巴士|bus|搬|吉隆坡/i.test(t) ? 'bus' : /结婚|阿公|wedding|kahwin/i.test(t) ? 'shophouse' : /新年|merdeka|独立|过年/i.test(t) ? 'festival' : /学校|school|读书/i.test(t) ? 'school' : /厂|factory|kilang/i.test(t) ? 'factory' : /video call|手机|MCO|孙/i.test(t) ? 'today' : 'generic'; }
  async function review(sid) {
    R.setView('review');
    const el = $('#vReview');
    el.innerHTML = '<div class="review"><p class="dim">Loading the call…</p></div>';
    let s; try { s = await api('/api/sessions/' + sid); } catch { return R.nav('#/shelf'); }
    const b = R.bookById(s.book), f = b && R.pById(b, s.person);
    if (!f) return R.nav('#/shelf');
    if (s.status === 'saved') return savedPanel(s, b, f);
    const her = s.messages.filter(m => m.role === 'me' && !m.control);
    const original = her.map(m => m.text).join('\n');
    const rehearsal = her.length && her.every(m => m.rehearsal || m.typed);
    const elder = R.S().elder;
    el.innerHTML = `<div class="review"><div class="kick">Call ended · ${esc(f.call)}</div><h1>${elder ? '要存进你的书吗？' : 'Review and save'}</h1>
      <p class="lead">${elder ? 'Save this as a draft page in your book? 存成草稿，家人可以再看看。' : `Listen back, check the transcript, then save it as a <b>draft</b> page in ${esc(f.call)}'s chapters. Her recording and exact words stay together; the title and notes are suggestions you can edit.`}</p>
      ${s.question ? `<label class="answer-confirm"><input type="checkbox" id="answersQuestion" checked> This story answers ${esc(s.questionBy || 'the family')}’s question: ${esc(s.questionText)}</label>` : ''}<p id="reviewError" role="alert"></p><div class="rbtns"><button class="btn amb" id="saveD" style="font-size:${elder ? 22 : 16}px">💾 Save as a draft page in ${esc(f.call)}'s book</button><button class="btn" id="keepT">🎙 Keep talking</button><button class="btn ghost" id="discardS">Discard</button></div>
      <div class="rgrid">
        <div class="card"><div class="lab">🎙 Recording</div>${(s.audio || []).length ? s.audio.map((a, k) => `<audio controls preload="metadata" src="${esc(a.url)}" aria-label="Recording part ${k + 1}"></audio>`).join('') : `<p class="dim">${rehearsal ? 'Rehearsal or typed call: no recording.' : 'No audio was recorded in this call.'}</p>`}
          <div class="lab" style="margin-top:16px">原文 · ${esc(f.call)}'s exact words (live transcript)</div><label class="field"><span>Correct recognition mistakes while keeping their meaning</span><textarea id="reviewOriginal" class="zh" rows="5">${esc(original)}</textarea></label>
          <details style="margin-top:12px"><summary class="dim" style="cursor:pointer">Full transcript with both speakers</summary>${s.messages.map(m => `<div class="tline ${m.role}" style="color:var(--ink)"><b style="color:${m.role === 'me' ? 'var(--amb)' : '#9fb3d9'}">${m.control ? 'Question choice' : m.role === 'me' ? esc(f.call) : 'Rooted'}</b>${esc(m.text)}</div>`).join('')}</details></div>
        <div class="card"><div class="lab" id="sugLab">Suggested details · loading…</div>
          <label class="field"><span>Title</span><input id="dTitle"></label>
          <div class="mrow" style="grid-template-columns:.6fr 1.4fr"><label class="field"><span>Year (only if she said it)</span><input id="dYear"></label><label class="field"><span>Place (only if she said it)</span><input id="dPlace"></label></div>
          <label class="field"><span>Story notes (edited prose, not her words)</span><textarea id="dSum"></textarea></label>
          <label class="field"><span>English translation (supporting copy)</span><textarea id="dEn"></textarea></label>
          <input type="hidden" id="dMs">${window.TopicGuide ? TopicGuide.choices(s.topicIds) : ''}</div>
      </div></div>`;
    $('#keepT').onclick = async () => { await api('/api/sessions/' + sid, { method: 'PUT', body: { status: 'active' } }); R.S().activeCall = { id: sid, name: f.call }; R.save(); C = null; R.nav('#/call/' + sid); };
    $('#discardS').onclick = e => R.confirm2(e.target, 'Tap again to discard this call', async () => { try { await api('/api/sessions/' + sid, { method: 'DELETE' }); } catch (error) { $('#reviewError').textContent = error.message; return; } R.S().activeCall = null; R.save(); C = null; R.toast('Call discarded'); R.nav(`#/book/${b.id}/${R.spreads(b).findIndex(x => x.k === 'person' && x.pid === f.id)}`); });
    $('#saveD').onclick = async () => {
      const btn = $('#saveD'); btn.disabled = true; btn.textContent = 'Saving…';
      try {
        const d = await api('/api/drafts', { method: 'POST', body: {
          book: b.id, person: f.id, session: sid, answersQuestion: $('#answersQuestion')?.checked !== false, topicIds: $$('[name=topicIds]:checked', $('#vReview')).map(input => input.value), title: $('#dTitle').value.trim() || `A new story from ${f.call}`, y: $('#dYear').value.trim(), place: $('#dPlace').value.trim(),
          sum: $('#dSum').value.trim(), en: $('#dEn').value.trim(), ms: $('#dMs').value.trim(), original: $('#reviewOriginal').value.trim(), transcript: s.messages, aiSource: R.APP._sugSource || '',
          origin: rehearsal ? (her.every(m => m.rehearsal) ? 'rehearsal' : 'typed') : 'call', by: R.U().name, scene: sceneFor(original),
        } });
        R.S().activeCall = null; R.save(); C = null;
        await R.loadDrafts(b.id);
        savedPanel({ ...s, status: 'saved', draft: d.id }, b, f);
      } catch (error) { $('#reviewError').textContent = 'Your call is kept. ' + error.message + ' Try saving again.'; btn.disabled = false; btn.textContent = 'Try saving again'; }
    };
    // AI-suggested title/summary/translation, kept separate from her words
    const sug = await api('/api/suggest', { method: 'POST', body: { person: { call: f.call, name: f.name, zh: f.zh, born: f.born, place: f.place, lang: f.lang }, transcript: s.messages.filter(m => !m.control), memory: s.seeded ? s.memory : '' } }).catch(() => ({}));
    if (!$('#dTitle')) return;
    R.APP._sugSource = sug.source || '';
    $('#sugLab').textContent = ['anthropic', 'ilmu', 'openai'].includes(sug.source) ? 'Suggested by AI · edit freely' : 'Basic suggestion (demo mode, no AI) · edit freely';
    if (!$('#dTitle').value) $('#dTitle').value = sug.title || `A new story from ${f.call}`;
    if (!$('#dYear').value) $('#dYear').value = sug.year || '';
    if (!$('#dPlace').value) $('#dPlace').value = sug.place || '';
    if (!$('#dSum').value) $('#dSum').value = sug.summary || '';
    if (!$('#dEn').value) $('#dEn').value = sug.en || '';
    $('#dMs').value = sug.ms || '';
  }
  function savedPanel(s, b, f) {
    R.setView('review');
    const spreads = R.spreads(b), di = spreads.findIndex(x => x.k === 'draft' && x.did === s.draft);
    $('#vReview').innerHTML = `<div class="review" style="text-align:center"><div class="kick">Saved as a draft · 已经存好了</div>
      <div class="portrait" style="margin:24px auto">${R.face(f)}</div>
      <h1>A new page in ${esc(f.call)}'s book</h1>
      <p class="lead">Her recording and her exact words are kept together on the draft page. The family can edit, publish or discard it.</p>
      <p class="ending">Her family can still hear how she told it, in her own words.</p>
      <div class="rbtns" style="justify-content:center"><button class="btn amb" id="openDraft">Open the draft page →</button>${R.S().elder ? `<button class="btn" id="backElder">回去 · Back</button>` : ''}</div></div>`;
    $('#openDraft').onclick = () => R.nav(`#/book/${b.id}/${di >= 0 ? di : 0}`);
    $('#backElder') && ($('#backElder').onclick = () => R.nav(`#/elder/${b.id}/${f.id}`));
  }

  window.Call = { startNew, startContinue, open, review, hangup: s => hangup(s), _state: () => C };
})();
