import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { systemPrompt } from '../lib/ai.js';

function callHarness(messages = []) {
  const elements = new Map();
  const element = id => {
    if (!elements.has(id)) elements.set(id, { innerHTML: '', value: '', textContent: '', dataset: {},
      classList: { toggle() {} }, scrollTop: 0, scrollHeight: 0 });
    return elements.get(id);
  };
  const choice = element('choice'); choice.dataset.questionChoice = 'accept';
  const session = { id: 'test', book: 'b', person: 'p', personName: 'Ah Ma', status: 'active', mode: 'new',
    messages, audio: [], questionOffer: { by: 'Mei', text: 'Who taught you?' } };
  const person = { id: 'p', call: 'Ah Ma', name: 'Tan', ch: [] };
  let releaseChat, chatBody, stopped = false, cleared = false, suggestion;
  const window = { addEventListener() {} };
  window.Rooted = {
    $: s => element(s), $$: s => s === '[data-question-choice]' ? [choice] : [], esc: String,
    S: () => ({ elder: false }), APP: { config: {} }, U: () => ({ name: 'Mei' }),
    save() {}, setView() {}, nav() {}, toast() {}, face: () => '', chOf: () => [],
    bookById: () => ({ id: 'b' }), pById: () => person,
    api: async (url, opts = {}) => {
      if (url.endsWith('/question')) return { ...session, questionDecision: 'accept', questionText: 'Who taught you?' };
      if (url === '/api/chat') { chatBody = opts.body; return new Promise(r => releaseChat = r); }
      if (url === '/api/suggest') { suggestion = opts.body; return {}; }
      return session;
    },
  };
  const context = { window, console, Date, setTimeout: () => 7, clearTimeout: id => { if (id === 7) cleared = true; } };
  vm.runInNewContext(readFileSync(new URL('../public/call.js', import.meta.url), 'utf8'), context);
  return { window, session, element, choice, prepare: async () => {
    await window.Call.open('test');
    const c = window.Call._state(); c.phase = 'live'; c.voiceOn = false; c.timer = 7;
    c.sr = { abort: () => stopped = true }; c.el = { on: true }; c.buffer = 'A real memory'; c.interim = '';
    return c;
  }, state: () => ({ stopped, cleared, chatBody, suggestion }), finish: () => releaseChat({ reply: 'Tell me more.', source: 'demo' }) };
}

test('question buttons stop recognition and preserve buffered speech before requesting a reply', async () => {
  const h = callHarness(); const c = await h.prepare();
  const action = h.choice.onclick();
  for (let i = 0; i < 10 && !h.state().chatBody; i++) await Promise.resolve();
  try {
    assert.equal(h.state().stopped, true);
    assert.equal(h.state().cleared, true);
    assert.equal(c.el.on, false);
    assert.equal(c.buffer, '');
    assert.ok(c.s.messages.some(m => m.text === 'A real memory' && !m.control));
    assert.ok(c.s.messages.some(m => m.control && m.text.includes('Yes')));
  } finally { c.srBlocked = true; h.finish(); await action; }
});

test('review keeps question-button text out of original words and AI story suggestions', async () => {
  const h = callHarness([{ role: 'me', text: 'Yes, I would like to answer.', control: true, typed: true },
    { role: 'me', text: 'My mother taught me.', typed: true }]);
  await h.window.Call.review('test');
  const html = h.element('#vReview').innerHTML;
  const original = html.match(/<textarea id="reviewOriginal"[^>]*>(.*?)<\/textarea>/s)[1];
  assert.equal(original, 'My mother taught me.');
  assert.ok(h.state().suggestion.transcript.every(m => !m.control));
  assert.match(html, /Question choice/);
});

test('Cantonese choice wins over UI language while retaining the family offer', () => {
  const prompt = systemPrompt({ person: { call: 'Ah Ma' }, callLang: 'zh-HK', responseLanguage: 'en-MY',
    questionOffer: { by: 'Mei', text: 'Who taught you?' } });
  assert.match(prompt, /CANTONESE/); assert.match(prompt, /Mei/); assert.match(prompt, /Who taught you/);
  assert.doesNotMatch(prompt, /LANGUAGE FOR THIS CALL: ENGLISH/);
});

test('UI language supplies the opening when no call language is specified', () => {
  const prompt = systemPrompt({ person: { call: 'Ah Ma' }, responseLanguage: 'ms-MY', questionDecision: 'later' });
  assert.match(prompt, /LANGUAGE FOR THIS CALL: MALAY/); assert.match(prompt, /Do not bring that question back/);
});
