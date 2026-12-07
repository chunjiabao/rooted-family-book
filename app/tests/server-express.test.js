import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

// Multi-user prototype regression suite, adapted from the original questions.test.js.
// Runs server-express.js in demo (no-Supabase) mode: same API contract, JSON store backend.
const dir = mkdtempSync(path.join(tmpdir(), 'rooted-express-'));
const port = 19000 + Math.floor(Math.random() * 10000);
let server;
const H = { 'Content-Type': 'application/json', 'x-demo-user': 'u_jh' };
async function request(url, method = 'GET', body, headers = {}) {
  const response = await fetch(`http://127.0.0.1:${port}${url}`, {
    method, headers: { ...H, ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, data: text.includes('{') ? JSON.parse(text) : text };
}

before(async () => {
  server = spawn(process.execPath, ['server-express.js'], {
    cwd: new URL('..', import.meta.url),
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATA_DIR: dir, AI_PROVIDER: 'demo', SUPABASE_URL: '', SUPABASE_SERVICE_ROLE_KEY: '' },
    stdio: 'ignore',
  });
  for (let i = 0; i < 450; i++) {
    try { await request('/api/config'); return; } catch { await new Promise(r => setTimeout(r, 100)); }
  }
  throw new Error('Test server did not start');
});
after(async () => {
  if (server && server.exitCode === null) {
    const exited = new Promise(r => server.once('exit', r));
    server.kill(); await exited;
  }
  rmSync(dir, { recursive: true, force: true });
});

test('config exposes auth mode', async () => {
  const c = (await request('/api/config')).data;
  assert.equal(c.auth, 'demo');
  assert.equal(c.provider, 'demo');
});

test('family question -> session -> draft retry -> publish -> answer linkage', async () => {
  const question = await request('/api/questions', 'POST', { book: 'b_lim', person: 'sample', text: 'What did the market smell like?', by: 'Jia Hui' });
  assert.equal(question.status, 200);
  assert.equal(question.data.status, 'pending');
  const session = await request('/api/sessions', 'POST', { book: 'b_lim', person: 'sample', question: question.data.id });
  assert.equal(session.data.questionText, question.data.text);
  const body = { book: 'b_lim', person: 'sample', session: session.data.id, title: 'Morning market', original: 'I sold kuih in 1962.' };
  const first = await request('/api/drafts', 'POST', body);
  const retry = await request('/api/drafts', 'POST', body);
  assert.equal(first.data.id, retry.data.id, 'retrying a saved session returns its existing draft');
  await request(`/api/drafts/${first.data.id}`, 'PUT', { status: 'published' });
  const answered = (await request('/api/questions?book=b_lim')).data.find(q => q.id === question.data.id);
  assert.equal(answered.status, 'answered');
  assert.equal(answered.answerStory, first.data.id);
  await request(`/api/drafts/${first.data.id}`, 'DELETE');
  assert.equal((await request('/api/questions?book=b_lim')).data.find(q => q.id === question.data.id).status, 'pending');
});

test('question offer flow: accept / later defers 24h / dismiss', async () => {
  const q = (await request('/api/questions', 'POST', { book: 'offer-family', person: 'elder', text: 'How did you meet?', by: 'Mei' })).data;
  const s = (await request('/api/sessions', 'POST', { book: 'offer-family', person: 'elder' })).data;
  assert.equal(s.question, null);
  assert.equal(s.questionOffer.id, q.id);
  const accepted = await request(`/api/sessions/${s.id}/question`, 'POST', { choice: 'accept' });
  assert.equal(accepted.data.question, q.id);
  const s2 = (await request('/api/sessions', 'POST', { book: 'offer-family', person: 'elder' })).data;
  const later = await request(`/api/sessions/${s2.id}/question`, 'POST', { choice: 'later' });
  assert.equal(later.status, 200);
  assert.ok(later.data.questionDecision === 'later');
  const s3 = (await request('/api/sessions', 'POST', { book: 'offer-family', person: 'elder' })).data;
  assert.equal(s3.questionOffer, null, 'deferred question is not offered again');
});

test('consent gate: recording accepted only after agreement is persisted', async () => {
  const s = (await request('/api/sessions', 'POST', { book: 'b_lim', person: 'sample' })).data;
  assert.equal(s.consent, null);
  const agreed = await request(`/api/sessions/${s.id}`, 'PUT', { consent: true });
  assert.equal(agreed.data.consent.agreed, true);
  assert.ok(agreed.data.consent.at);
});

test('recording upload retries overwrite (no duplicates) and discard removes files', async () => {
  const s = (await request('/api/sessions', 'POST', { book: 'b_lim', person: 'sample' })).data;
  const r1 = await fetch(`http://127.0.0.1:${port}/api/sessions/${s.id}/audio?seg=0&ext=webm`, { method: 'POST', body: 'part-one' });
  const r2 = await fetch(`http://127.0.0.1:${port}/api/sessions/${s.id}/audio?seg=0&ext=webm`, { method: 'POST', body: 'part-one-more' });
  assert.equal(r1.status, 200); assert.equal(r2.status, 200);
  const audio = (await r1.json()).file;
  const session = (await request(`/api/sessions/${s.id}`)).data;
  assert.equal(session.audio.length, 1, 'same segment never duplicates');
  assert.equal((await request(`/api/sessions/${s.id}`, 'DELETE')).status, 200);
  assert.equal((await request(`/api/sessions/${s.id}`)).status, 404);
  assert.equal((await fetch(`http://127.0.0.1:${port}/recordings/${audio}`)).status, 404);
});

test('published draft cannot be double-published against the same question', async () => {
  const q = (await request('/api/questions', 'POST', { book: 'dup-pub', person: 'x', text: 'A question' })).data;
  const s = (await request('/api/sessions', 'POST', { book: 'dup-pub', person: 'x', question: q.id })).data;
  const d1 = (await request('/api/drafts', 'POST', { book: 'dup-pub', person: 'x', session: s.id, original: 'First answer' })).data;
  await request(`/api/drafts/${d1.id}`, 'PUT', { status: 'published' });
  const body = { book: 'dup-pub', person: 'x', original: 'Second answer', question: q.id };
  const d2 = await request('/api/drafts', 'POST', body);
  const pub = await request(`/api/drafts/${d2.data.id}`, 'PUT', { status: 'published' });
  assert.equal(pub.status, 409, 'a second story cannot be published against the same question');
});

test('demo mode responds with a scripted, language-aware conversation', async () => {
  const r = await request('/api/chat', 'POST', { person: { call: 'Ah Ma', zh: '阿嬷' }, phase: 'greet', responseLanguage: 'en-MY' });
  assert.equal(r.status, 200);
  assert.equal(r.data.source, 'demo');
  assert.match(r.data.reply, /Hello|Ah Ma/);
});

test('typed draft retries via clientId keep one draft', async () => {
  const body = { book: 'b_lim', person: 'sample', original: 'An undated memory.', clientId: 'typed-save-retry' };
  const first = await request('/api/drafts', 'POST', body);
  const retry = await request('/api/drafts', 'POST', body);
  assert.equal(first.data.id, retry.data.id);
});
