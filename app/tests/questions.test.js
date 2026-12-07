import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { Store } from '../lib/store.js';
import { tmpdir } from 'node:os';
import path from 'node:path';

const dir = mkdtempSync(path.join(tmpdir(), 'rooted-questions-'));
const port = 18000 + Math.floor(Math.random() * 10000);
let server;
async function request(url, method = 'GET', body) {
  const response = await fetch(`http://127.0.0.1:${port}${url}`, {
    method, headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, data: await response.json() };
}
before(async () => {
  server = spawn(process.execPath, ['server.js'], {
    cwd: new URL('..', import.meta.url),
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATA_DIR: dir, AI_PROVIDER: 'demo' },
    stdio: 'ignore',
  });
  for (let i = 0; i < 450; i++) {
    try { await request('/api/config'); return; } catch { await new Promise(resolve => setTimeout(resolve, 100)); }
  }
  throw new Error('Test server did not start');
});
after(async () => {
  if (server && server.exitCode === null) {
    const exited = new Promise(resolve => server.once('exit', resolve));
    server.kill(); await exited;
  }
  rmSync(dir, { recursive: true, force: true });
});

test('question answers survive draft retries and return to pending after removal', async () => {
  const question = await request('/api/questions', 'POST', {
    book: 'b_lim', person: 'sample', text: 'What did the market smell like?', by: 'Jia Hui',
  });
  assert.equal(question.status, 200, 'creating a family question succeeds');
  assert.equal(question.data.status, 'pending');
  const session = await request('/api/sessions', 'POST', {
    book: 'b_lim', person: 'sample', question: question.data.id,
  });
  assert.equal(session.data.questionText, question.data.text);
  const body = { book: 'b_lim', person: 'sample', session: session.data.id, title: 'Morning market', original: 'I sold kuih in 1962.' };
  const first = await request('/api/drafts', 'POST', body);
  const retry = await request('/api/drafts', 'POST', body);
  assert.equal(first.data.id, retry.data.id, 'retrying a saved session returns its existing draft');
  assert.equal((await request('/api/questions?book=b_lim')).data.find(q => q.id === question.data.id).status, 'pending');
  await request(`/api/drafts/${first.data.id}`, 'PUT', { status: 'published' });
  const answered = (await request('/api/questions?book=b_lim')).data.find(q => q.id === question.data.id);
  assert.equal(answered.status, 'answered');
  assert.equal(answered.answerStory, first.data.id);
  await request(`/api/drafts/${first.data.id}`, 'DELETE');
  assert.equal((await request('/api/questions?book=b_lim')).data.find(q => q.id === question.data.id).status, 'pending');
});

test('question validation rejects empty input and mismatched families', async () => {
  assert.equal((await request('/api/questions', 'POST', { book: 'b_lim', person: 'sample', text: ' ' })).status, 400);
  const q = await request('/api/questions', 'POST', { book: 'b_lim', person: 'sample', text: 'A new question' });
  const s = await request('/api/sessions', 'POST', { book: 'b_wong', person: 'sample', question: q.data.id });
  assert.equal(s.status, 400);
  const d = await request('/api/drafts', 'POST', { book: 'b_wong', person: 'sample', question: q.data.id, original: 'An answer' });
  assert.equal(d.status, 400);
});

test('discarding a session removes the session and its uploaded audio', async () => {
  const s = (await request('/api/sessions', 'POST', { book: 'b_lim', person: 'sample' })).data;
  const response = await fetch(`http://127.0.0.1:${port}/api/sessions/${s.id}/audio?seg=0&ext=webm`, { method: 'POST', body: 'test recording' });
  assert.equal(response.status, 200);
  const audio = (await response.json()).file;
  assert.equal((await request(`/api/sessions/${s.id}`, 'DELETE')).status, 200);
  assert.equal((await request(`/api/sessions/${s.id}`)).status, 404);
  assert.equal((await fetch(`http://127.0.0.1:${port}/recordings/${audio}`)).status, 404);
});

test('typed answer retries keep one draft and consent is persisted on the session', async () => {
  const body = { book: 'b_lim', person: 'sample', original: 'An undated memory.', clientId: 'typed-save-retry' };
  const first = await request('/api/drafts', 'POST', body);
  const retry = await request('/api/drafts', 'POST', body);
  assert.equal(first.data.id, retry.data.id);
  assert.equal(first.data.y, null);
  const s = (await request('/api/sessions', 'POST', { book: 'b_lim', person: 'sample' })).data;
  assert.equal(s.consent, null);
  const agreed = await request(`/api/sessions/${s.id}`, 'PUT', { consent: true });
  assert.equal(agreed.data.consent.agreed, true);
  assert.ok(agreed.data.consent.at);
});

test('loading an older store preserves its recordings, sessions and drafts', () => {
  const legacy = path.join(dir, 'legacy');
  mkdirSync(path.join(legacy, 'recordings'), { recursive: true });
  writeFileSync(path.join(legacy, 'recordings', 'voice.webm'), 'voice');
  writeFileSync(path.join(legacy, 'store.json'), JSON.stringify({ version: 1, sessions: [{ id: 'old-session' }], drafts: [{ id: 'old-draft' }] }));
  const store = new Store(legacy);
  assert.equal(store.db.sessions[0].id, 'old-session');
  assert.equal(store.db.drafts[0].id, 'old-draft');
  assert.ok(Array.isArray(store.db.questions));
  const reloaded = new Store(legacy);
  assert.deepEqual(reloaded.db, store.db);
});

test('ordinary calls offer a family question and accept it only after a choice', async () => {
  const q = (await request('/api/questions', 'POST', { book: 'offer-family', person: 'elder', text: 'How did you meet?', by: 'Mei' })).data;
  const start = async () => (await request('/api/sessions', 'POST', { book: 'offer-family', person: 'elder' })).data;
  const s = await start();
  assert.equal(s.question, null);
  assert.equal(s.questionOffer.id, q.id);
  assert.equal(s.questionOffer.by, 'Mei');
  const accepted = await request(`/api/sessions/${s.id}/question`, 'POST', { choice: 'accept' });
  assert.equal(accepted.data.question, q.id);
  assert.equal(accepted.data.questionText, q.text);
  assert.equal((await request(`/api/sessions/${s.id}`)).data.questionDecision, 'accept');
  const s2 = await start();
  await request(`/api/sessions/${s2.id}/question`, 'POST', { choice: 'chat' });
  assert.equal((await request('/api/questions?book=offer-family')).data[0].status, 'pending');
  const s3 = await start();
  await request(`/api/sessions/${s3.id}/question`, 'POST', { choice: 'later' });
  assert.equal((await start()).questionOffer, null);
});

test('dismissing an offered question removes it from future offers and rejects unrelated choices', async () => {
  const q = (await request('/api/questions', 'POST', { book: 'dismiss-family', person: 'elder', text: 'Would you like to share?' })).data;
  const s = (await request('/api/sessions', 'POST', { book: 'dismiss-family', person: 'elder' })).data;
  assert.equal((await request(`/api/sessions/${s.id}/question`, 'POST', { choice: 'invalid' })).status, 400);
  await request(`/api/sessions/${s.id}/question`, 'POST', { choice: 'dismiss' });
  assert.equal((await request('/api/questions?book=dismiss-family')).data[0].status, 'dismissed');
  const next = (await request('/api/sessions', 'POST', { book: 'dismiss-family', person: 'elder' })).data;
  assert.equal(next.questionOffer, null);
  assert.equal((await request(`/api/questions/${q.id}/reopen`, 'POST', {})).status, 200);
  const reopened = (await request('/api/sessions', 'POST', { book: 'dismiss-family', person: 'elder' })).data;
  assert.equal(reopened.questionOffer.id, q.id);
});

test('an unrelated story can leave the offered question pending and topic tags survive editing', async () => {
  const q = (await request('/api/questions', 'POST', { book: 'topic-family', person: 'elder', text: 'Who taught you?', topicIds: ['teachers'] })).data;
  const s = (await request('/api/sessions', 'POST', { book: 'topic-family', person: 'elder', question: q.id })).data;
  assert.deepEqual(s.topicIds, ['teachers']);
  const d = (await request('/api/drafts', 'POST', { book: 'topic-family', person: 'elder', session: s.id, original: 'We played outside.', answersQuestion: false, topicIds: ['play'] })).data;
  assert.equal(d.question, null);
  await request(`/api/drafts/${d.id}`, 'PUT', { status: 'published', topicIds: ['play', 'home'] });
  assert.equal((await request('/api/questions?book=topic-family')).data[0].status, 'pending');
  const saved = (await request('/api/drafts?book=topic-family')).data[0];
  assert.deepEqual(saved.topicIds, ['play', 'home']);
  const continued = (await request('/api/sessions', 'POST', { book: 'topic-family', person: 'elder', mode: 'continue' })).data;
  const more = (await request('/api/sessions', 'POST', { book: 'topic-family', person: 'elder', mode: 'more' })).data;
  assert.equal(continued.questionOffer, null);
  assert.equal(more.questionOffer, null);
});
