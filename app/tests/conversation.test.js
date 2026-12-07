import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demoReply } from '../lib/ai.js';

test('deferring a family question keeps the conversation open', () => {
  const result = demoReply({
    person: { call: 'Ah Ma', zh: '阿嬷' }, questionDecision: 'later',
    messages: [{ role: 'me', text: '下次再讲' }],
  });
  assert.equal(result.end, false);
  assert.match(result.reply, /聊别的/);
});

test('the demo introduces the question author and returns to an accepted question', () => {
  const offer = demoReply({ person: { call: 'Ah Ma' }, phase: 'greet', questionOffer: { by: 'Mei', text: 'Who taught you?' } });
  assert.match(offer.reply, /Mei/);
  const answer = demoReply({ person: { call: 'Ah Ma' }, question: 'Who taught you?', messages: [{ role: 'me', text: 'yes' }] });
  assert.match(answer.reply, /Who taught you/);
});

test('the opening follows the selected app language and Chinese speech remains Chinese', () => {
  const person = { call: 'Ah Ma', zh: '阿嬷', lang: 'Mandarin' };
  assert.match(demoReply({ person, phase: 'greet', responseLanguage: 'en-MY' }).reply, /Hello/);
  assert.match(demoReply({ person, phase: 'greet', responseLanguage: 'ms-MY' }).reply, /apakah kisah/);
  assert.match(demoReply({ person, responseLanguage: 'en-MY', messages: [{ role: 'me', text: '我不记得了' }] }).reply, /没关系/);
});
