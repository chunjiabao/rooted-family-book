import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../public/messages.js';
import '../public/i18n.js';

test('app labels and interpolated names translate in all three languages', () => {
  assert.equal(I18n.translate('Family questions', 'zh'), '家人的问题');
  assert.equal(I18n.translate('Family questions', 'ms'), 'Soalan keluarga');
  assert.equal(I18n.translate('Family questions', 'en'), 'Family questions');
  assert.equal(I18n.translate('Jia Hui has a question for you', 'zh'), 'Jia Hui 有个问题想问你');
  assert.equal(I18n.translate('2 of 3', 'ms'), '2 daripada 3');
  assert.equal(I18n.translate('Jia Hui 有个问题想问你', 'en'), 'Jia Hui has a question for you');
  assert.equal(I18n.translate('Uncle Chong', 'zh'), 'Uncle Chong');
  assert.equal(I18n.translate('The home you grew up in', 'en'), 'The home you grew up in');
  assert.equal(I18n.translate('A personal story without a translation', 'zh'), 'A personal story without a translation');
});

test('every interface entry has Chinese and Malay translations', () => {
  for (const [source, chinese, malay] of RootedMessages) {
    assert.ok(source.trim());
    assert.ok(chinese?.trim(), `Chinese translation for ${source}`);
    assert.ok(malay?.trim(), `Malay translation for ${source}`);
  }
  assert.equal(I18n.validLanguage('unsupported'), 'en');
  assert.equal(I18n.validLanguage('zh'), 'zh');
});
