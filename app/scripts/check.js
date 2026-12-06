// Pre-presentation check: recordings, original scripts, and one real round-trip to the AI provider.
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadEnv } from '../lib/env.js';
import { parseStories } from '../lib/scripts.js';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..');
loadEnv(path.join(root, '.env'));
const { resolveConfig, reply, listIlmuModels, elevenSttToken, speak } = await import('../lib/ai.js');
const book = path.resolve(root, process.env.BOOK_DIR || '..');
const audio = path.resolve(root, process.env.AUDIO_DIR || path.join(book, 'audio'));
const md = path.resolve(root, process.env.STORIES_FILE || path.join(book, 'content', 'ah_ma_stories.md'));
let bad = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
console.log('\nRooted pre-flight check\n');
ok(Number(process.versions.node.split('.')[0]) >= 18, 'Node ' + process.versions.node + ' (needs 18+)');
const files = fs.existsSync(audio) ? fs.readdirSync(audio) : [];
for (let i = 1; i <= 9; i++) { const f = files.filter(x => x.startsWith('am' + i + '.')); if (i === 1) ok(f.length > 0, `am1 recording: ${f.join(', ') || 'MISSING (essential for the presentation)'}`); else console.log(`  · am${i}: ${f.join(', ') || 'not yet (shows "recording coming soon")'}`); }
const st = parseStories(md); ok(st.ok && st.stories.length === 9, `原文 scripts: ${st.stories.length} from ${md}`);
const cfg = resolveConfig();
if (cfg.provider === 'demo') console.log(`  · Conversation: DEMO mode${cfg.missingKey ? ' (AI_PROVIDER wants ' + cfg.missingKey + ', which is not set)' : ' (no API key set)'}`);
else {
  const t = Date.now();
  try {
    const r = await reply(cfg, { person: { call: 'Ah Ma', name: 'Tan Siew Lan', zh: '陈秀兰', born: 1945, lang: 'Malaysian Mandarin' }, mode: 'new', phase: 'turn', messages: [{ role: 'ai', text: 'Ah Ma，今天想讲什么？' }, { role: 'me', text: '我以前在巴刹卖 kuih。' }] });
    ok(!!r.reply, `${cfg.provider} · ${cfg.model} answered in ${((Date.now() - t) / 1000).toFixed(1)}s: "${r.reply}"`);
  } catch (e) { ok(false, `${cfg.provider} · ${cfg.model} failed: ${e.status || ''} ${e.message}`); }
}
if (cfg.provider === 'ilmu') {
  try { const ids = await listIlmuModels(); console.log(`  · ILMU models on your key: ${ids.join(', ') || '(none listed)'}${ids.length && !ids.includes(cfg.model) ? '  [!] ILMU_MODEL=' + cfg.model + ' is not in this list' : ''}`); }
  catch (e) { console.log('  · Could not list ILMU models: ' + (e.status || '') + ' ' + e.message); }
}
if (cfg.sttWanted === 'elevenlabs') {
  if (cfg.stt !== 'elevenlabs') ok(false, 'STT_PROVIDER=elevenlabs but ELEVENLABS_API_KEY is not set');
  else { try { const t = await elevenSttToken(); ok(!!t, `ElevenLabs live transcript: token OK (${cfg.sttModel})`); } catch (e) { ok(false, 'ElevenLabs live transcript: ' + e.message); } }
}
if (cfg.ttsWanted === 'elevenlabs') {
  if (cfg.tts !== 'elevenlabs') ok(false, 'TTS_PROVIDER=elevenlabs needs ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID');
  else { try { const b = await speak(cfg, '你好，我系 Rooted。', 'zh-HK'); ok(b && b.length > 1000, `ElevenLabs voice: Cantonese test clip OK (${Math.round(b.length / 1024)} KB)`); } catch (e) { ok(false, 'ElevenLabs voice: ' + e.message); } }
}
console.log(bad ? `\n${bad} problem(s) found.\n` : '\nAll good.\n');
process.exit(bad ? 1 : 0);
