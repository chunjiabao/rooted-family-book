import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../public/topics.js';

test('coverage counts distinct tagged topics, excludes drafts, and follows person selection', () => {
  const person = { id: 'elder', ch: [{ id: 'am1' }] };
  const stories = [
    { person: 'elder', status: 'published', topicIds: ['play', 'play'] },
    { person: 'elder', status: 'draft', topicIds: ['neighbourhood'] },
    { person: 'other', status: 'published', topicIds: ['neighbourhood'] },
  ];
  const coverage = globalThis.TopicGuide.coverage(person, stories);
  assert.equal(coverage[0].count, 2);
  assert.equal(coverage[0].total, 3);
  assert.equal(coverage[0].topics.find(t => t.id === 'neighbourhood').stories.length, 0);
  assert.equal(globalThis.TopicGuide.coverage({ id: 'new', ch: [] }, [])[0].count, 0);
});
