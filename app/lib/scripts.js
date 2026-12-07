// Parses content/ah_ma_stories.md, the source of truth for Ah Ma's nine 原文 scripts.
import fs from 'node:fs';

export function parseStories(file) {
  let md;
  try { md = fs.readFileSync(file, 'utf8'); } catch { return { ok: false, file, stories: [] }; }
  const stories = [];
  const blocks = md.split(/^## /m).slice(1);
  for (const b of blocks) {
    const lines = b.split('\n');
    const head = lines[0].trim();               // "am1 · 1945 · Born as the Japanese Left · Ipoh"
    const parts = head.split('·').map(s => s.trim());
    const id = parts[0];
    if (!/^am\d+$/.test(id)) continue;
    const yearRaw = parts[1] || '';
    const paras = lines.slice(1).join('\n').split(/\n\s*\n/).map(s => s.trim()).filter(Boolean);
    // Multi-paragraph entries: keep every Chinese paragraph as the 原文, every
    // non-Chinese paragraph as the English translation, in order.
    const zhParas = paras.filter(p => /[㐀-鿿]/.test(p));
    const otherParas = paras.filter(p => !/[㐀-鿿]/.test(p));
    const original = zhParas.join('\n\n');
    const en = otherParas.join('\n\n');
    stories.push({
      id,
      year: /^\d{4}$/.test(yearRaw) ? Number(yearRaw) : null,
      today: !/^\d{4}$/.test(yearRaw),
      yearLabel: yearRaw,
      title: parts[2] || '',
      place: parts.slice(3).join(' · '),
      original,
      en,
    });
  }
  return { ok: true, file, stories };
}
