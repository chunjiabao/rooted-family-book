/* Book — port of app.js book view: spreads, page turning with leaf animation,
   cover, intro/TOC, family tree, person pages, chapters with real-audio player,
   draft pages, end spread. Pages are rendered with the same HTML generators as
   the original and mounted via dangerouslySetInnerHTML; interactions go through
   a delegated data-act click handler, exactly like app.js. */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  APP, chOf, ckey, draftsOf, esc, face, fmt, meIn, pById, people, recFor, save,
  spreads, splitClauses, state, userOf, waveBars, yl,
} from '../lib/store';
import { svgScene, HERITAGE_OBJECTS } from '../data/demoData';
import type { HeritageObjectSeed } from '../data/demoData';
import { loadDrafts } from '../lib/drafts';
import type { Book, Chapter, Person, StoryLang } from '../types';
import { historyContexts } from '../lib/store';

const pg = (i: number) => [2 * i + 1, 2 * i + 2];

interface ProfileExtras { bio?: string; passedDown?: string[]; wantToAsk?: string[] }

interface Halves { l?: string; r?: string; wide?: string; cover?: boolean }

function coverHTML(b: Book): string {
  const me = meIn(b);
  return `<div class="cover" data-act="next" role="button" tabindex="0" aria-label="Open the book" style="background:linear-gradient(160deg,${b.c || '#5e2c26'},#14100c)">
   <div class="art">${svgScene(b.id === 'b_wong' ? 'factory' : b.id === 'b_lim' ? 'stall' : 'kampung')}</div>
   ${b.zh ? `<div class="zh">${esc(b.zh)}</div>` : ''}<h2>${esc(b.title)}</h2>
   <div class="rule">${b.films.length} people · ${b.films.reduce((a, f) => a + f.ch.length, 0)} stories${me ? ' · you are ' + esc(me.call) : ''}</div>
   <button class="btn amb open" data-act="next">Open the book →</button></div>`;
}

function personIdxOf(b: Book, pid: string) { return spreads(b).findIndex(s => s.k === 'person' && s.pid === pid); }
function chIdxOf(b: Book, pid: string, cid: string) { return spreads(b).findIndex(s => s.k === 'ch' && s.pid === pid && s.cid === cid); }
function draftIdxOf(b: Book, did: string) { return spreads(b).findIndex(s => s.k === 'draft' && s.did === did); }

/* ---------------------------------------------------------------- player */
export const Player = {
  a: null as HTMLAudioElement | null, cid: null as string | null, raf: 0,
  paint(p: number) {
    const bars = document.querySelectorAll<HTMLElement>('#wave i');
    const n = Math.round(p * bars.length);
    bars.forEach((x, k) => x.classList.toggle('p', k < n));
    const t = document.getElementById('ptime');
    if (t && Player.a) t.textContent = fmt(Player.a.currentTime) + ' / ' + fmt(Player.a.duration || 0);
    const cl = Array.from(document.querySelectorAll<HTMLElement>('#orig .cl'));
    if (!cl.length) return;
    const w = cl.map(x => x.textContent!.replace(/\s/g, '').length), tot = w.reduce((a, b) => a + b, 0);
    let acc = 0, cur = -1; const pos = p * tot * 1.03;
    for (let k = 0; k < w.length; k++) { if (pos >= acc) cur = k; acc += w[k]; }
    if (p >= 1 || !Player.a || Player.a.ended) cur = -1;
    cl.forEach((x, k) => { x.classList.toggle('now', k === cur && !Player.a!.paused); x.classList.toggle('done', k < cur || p >= 1); });
  },
  loop() {
    cancelAnimationFrame(Player.raf);
    const step = () => { if (!Player.a) return; const d = Player.a.duration || 0; Player.paint(d ? Player.a.currentTime / d : 0); if (!Player.a.paused) Player.raf = requestAnimationFrame(step); };
    Player.raf = requestAnimationFrame(step);
  },
  ui() {
    const btn = document.querySelector<HTMLElement>('.pbtn');
    if (btn) btn.textContent = Player.a && !Player.a.paused ? '❚❚' : '▶';
    if (Player.a && !Player.a.paused) Player.loop();
    else if (Player.a) Player.paint(Player.a.duration ? Player.a.currentTime / Player.a.duration : 0);
  },
  stop() { if (Player.a) { Player.a.pause(); Player.a.src = ''; } Player.a = null; Player.cid = null; cancelAnimationFrame(Player.raf); },
};

/* ---------------------------------------------------------------- spread generators */
function spreadIntro(b: Book, L: { k: string; pid?: string; cid?: string; did?: string }[], lang: StoryLang): { l: string; r: string; lc?: string; rc?: string } {
  const ma = b.films.find(f => f.id === 'sample');
  const eldest = people(b)[0];
  const toc = people(b).map(f => {
    const pi = personIdxOf(b, f.id), chs = chOf(f), drs = draftsOf(b.id, f.id);
    const head = `<li><button data-act="goto" data-i="${pi}" data-i18n-skip>${esc(f.call)} <span class="zh" style="font-size:14px;color:#80501f">${esc(f.zh || '')}</span></button><span class="dots"></span><span class="pg">${pg(pi)[0]}</span></li>`;
    const subs = (f.id === 'sample' || chs.length > 1 || drs.length)
      ? chs.map(c => { const ci = chIdxOf(b, f.id, c.id); return `<li class="sub"><span class="yr">${esc(yl(c))}</span><button data-act="goto" data-i="${ci}" data-i18n-skip>${esc(c.title)}</button><span class="dots"></span><span class="pg">${pg(ci)[0]}</span></li>`; }).join('')
        + drs.map(d => { const di = draftIdxOf(b, d.id); return `<li class="sub"><span class="yr">${esc(d.y || '')}</span><button data-act="goto" data-i="${di}" data-i18n-skip>${esc(d.title)}</button>${d.status === 'draft' ? '<span class="dr">DRAFT</span>' : ''}<span class="dots"></span><span class="pg">${pg(di)[0]}</span></li>`; }).join('')
      : '';
    return head + subs;
  }).join('');
  return {
    l: `<div class="intro"><div class="kick">${b.id === 'b_lim' || b.id === 'b_wong' ? 'Sample family book · made up for the demo' : 'Family book'}</div>
        <div class="intro-stats-kick">FOUR GENERATIONS · EIGHT DECADES · ONE FAMILY</div>
        <h2>${esc(b.title)} ${b.zh ? `<span class="zh" style="color:#9a6327">${esc(b.zh)}</span>` : ''}</h2>
        <p class="big" ${b.intro ? 'data-i18n-skip' : ''}><em>A family history told through the lives of ordinary people.</em> From the uncertainty of the Japanese occupation to the celebrations of Merdeka, from a small kuih stall in Ipoh to a growing family in Cheras, the Lim family's story reflects the changing world around them. These are stories of survival, work, love, sacrifice and the little traditions that have been passed down through generations. Some memories belong to the people who lived them. Others were passed down by the people who came before. Together, they tell us not only where we came from, but who we have become.</p>
        <div class="intro-stats"><div><b>16</b><span>Family members</span></div><div><b>4</b><span>Generations</span></div><div><b>85</b><span>Years of history</span></div></div>
        <p class="dim">Illustrative family collection · Fictional demo stories set against documented historical events.</p>
        <p class="dim">${b.films.length} people across ${new Set(b.films.map(f => f.gen)).size} generations · ${b.films.reduce((a, f) => a + f.ch.length, 0)} chapters${eldest ? ' · the eldest is ' + esc(eldest.call) + (eldest.born ? ', born ' + eldest.born : '') : ''}.</p>
        <div class="prow"><button class="btn amb" data-act="goto" data-i="1">See the family tree →</button>${ma ? `<button class="btn" data-act="goto" data-i="${personIdxOf(b, 'sample')}">Ah Ma's page</button>` : ''}</div>
        <p class="dim" style="margin-top:26px;font-size:14px">How to read this book: use ‹ › below or the arrow keys to turn pages; tap any name or chapter to jump there. Original words (原文) are always shown exactly as they were said. Translations are supporting copy.</p></div>`,
    r: `<div class="kick">Contents</div><h3>In this book</h3><ul class="toc">
        <li><button data-act="goto" data-i="1">The family tree</button><span class="dots"></span><span class="pg">${pg(1)[0]}</span></li>${toc}
        <li><button data-act="goto" data-i="${L.length - 1}">Add to this book</button><span class="dots"></span><span class="pg">${pg(L.length - 1)[0]}</span></li></ul>`,
  };
}

function spreadTree(b: Book): { wide: string } {
  const me = meIn(b);
  const card = (f: Person) => `<button class="pc ${me && me.id === f.id ? 'me-card' : ''}" data-act="person" data-id="${esc(f.id)}" aria-label="${esc(f.call)}, ${esc(f.rel || '')}">${f.user && userOf(f.user) && f.user !== state().cur ? '<span class="lk" title="Has their own user">🔗</span>' : ''}${me && me.id === f.id ? '<span class="me">You</span>' : ''}<div class="face">${face(f)}</div><b>${esc(f.call)}</b>${f.zh ? `<div class="zh">${esc(f.zh)}</div>` : ''}<small>${esc(f.born ? 'b. ' + f.born : '')}${f.ch.length ? ' · ' + f.ch.length + (f.ch.length === 1 ? ' story' : ' stories') : ''}</small></button>`;
  const BR = ['#c98a3a', '#4f9a86', '#c0607a', '#6f7fc9', '#8f9a3a', '#c9774f'];
  const kids = (a: Person, sp?: Person) => b.films.filter(x => x.par && (x.par === a.id || (sp && x.par === sp.id)));
  const placed = new Set<string>();
  const unit = (f: Person, depth: number, color: string): string => {
    placed.add(f.id);
    const sp = f.sp ? pById(b, f.sp) : undefined; if (sp) placed.add(sp.id);
    const ch = kids(f, sp).filter(x => !placed.has(x.id));
    ch.forEach(x => placed.add(x.id));
    const pair = sp ? `${card(f)}<span class="heart" aria-hidden="true">♥</span>${card(sp)}` : card(f);
    return `<li style="--bc:${color}"><div class="cpl">${pair}</div>${ch.length ? `<ul>${ch.map((x, k) => unit(x, depth + 1, depth === 0 ? BR[k % BR.length] : color)).join('')}</ul>` : ''}</li>`;
  };
  const isRoot = (f: Person) => !f.par && !(f.sp && pById(b, f.sp)?.par);
  const roots: Person[] = [];
  for (const f of people(b)) if (isRoot(f) && !roots.some(r => r.id === f.sp)) roots.push(f);
  const trees = roots.filter(r => !placed.has(r.id)).map(r => `<ul class="ftree">${unit(r, 0, '#b9a07a')}</ul>`).join('');
  const loose = b.films.filter(f => !placed.has(f.id));
  return { wide: `<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:20px"><div><div class="kick">Family tree</div><h2 style="font-size:34px">${esc(b.title)} ${b.zh ? `<span class="zh" style="color:#9a6327">${esc(b.zh)}</span>` : ''}</h2><p class="dim" style="margin:0">Each child starts a new branch, and their children branch out below them. Tap anyone to turn to their page. 🔗 means they have their own user.</p></div><button class="btn sm" data-act="addPerson">+ Add a family member</button></div>
      <div class="treewrap">${trees}${loose.length ? `<div class="genlab">Not on a branch yet</div><div class="gen">${loose.map(card).join('')}</div>` : ''}</div>` };
}

function spreadPerson(b: Book, pid: string): { l: string; r: string; lc?: string } {
  const f = pById(b, pid)!;
  const chs = chOf(f), drs = draftsOf(b.id, f.id), u = f.user ? userOf(f.user) : undefined;
  const me = meIn(b);
  return {
    lc: undefined,
    l: `<div style="display:flex;gap:24px;align-items:center"><div class="portrait">${face(f, true)}</div><div><div class="kick">${esc(f.rel || 'Family')}</div><h2 data-i18n-skip style="font-size:46px">${esc(f.call)}</h2>${f.zh ? `<div class="zh" style="font-size:26px;color:#9a6327">${esc(f.zh)}</div>` : ''}</div></div>
        <dl class="facts"><dt>Full name</dt><dd data-i18n-skip>${esc(f.name || '—')}${f.zh ? ' · ' + esc(f.zh) : ''}</dd>
        <dt>Relationship</dt><dd>${esc(f.rel || '—')}${me && f.id !== me.id ? ` <span class="dim">(to ${esc(me.call === 'Jia Hui' || !me.call ? 'Jia Hui' : me.call)})</span>` : ''}</dd>
        <dt>Born</dt><dd>${esc(f.born || 'unknown')}${f.id === 'sample' ? ', Ipoh, Perak' : ''}</dd>
        <dt>Birthplace / home</dt><dd>${esc(f.id === 'sample' ? 'Ipoh, Perak · now Cheras, Kuala Lumpur' : f.place || '—')}</dd>
        <dt>Speaks</dt><dd>${esc(f.lang || '—')}</dd>
        <dt>Chapters</dt><dd>${chs.length}${drs.length ? ` · ${drs.filter(d => d.status === 'draft').length} draft${drs.filter(d => d.status === 'draft').length === 1 ? '' : 's'}` : ''}</dd>
        ${u ? `<dt>User</dt><dd>🔗 ${esc(u.name)}${u.elder ? '<span class="badge">Elderly mode</span>' : ''}</dd>` : ''}</dl>
        <div class="prow"><button class="btn amb" data-act="talk" data-id="${esc(f.id)}">📞 Talk with ${esc(f.call)}</button><button class="btn" data-act="addStory" data-id="${esc(f.id)}">+ Add a story</button><button class="btn sm ghost" data-act="editPerson" data-id="${esc(f.id)}">✎ Edit</button></div>
        ${(f.mem || []).length ? `<div class="yw"><div class="lab" style="font-size:14px;letter-spacing:.12em;text-transform:uppercase;color:#8d4f14;font-weight:600">What the family remembers</div>${f.mem!.map(m => `<div class="mem">"${esc(m[1])}" <span class="dim" style="font-family:var(--sans);font-size:14px">· ${esc(m[0])}</span></div>`).join('')}</div>` : ''}
        ${f.id === 'sample' && (f as ProfileExtras).bio ? `<p class="dim" style="font-family:var(--serif);font-size:17px;margin:12px 0 0">${esc((f as ProfileExtras).bio)}</p>` : ''}
        ${f.id === 'sample' && (f as ProfileExtras).passedDown ? `<div class="yw"><div class="lab">What she has passed down</div>${(f as ProfileExtras).passedDown!.map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div>` : ''}
        ${f.id === 'sample' && (f as ProfileExtras).wantToAsk ? `<div class="yw"><div class="lab">Things we still want to ask</div>${(f as ProfileExtras).wantToAsk!.map(q => `<div class="mem" style="font-family:var(--serif)">${esc(q)}</div>`).join('')}</div>` : ''}`,
    r: `<div class="kick">${esc(f.call)}'s chapters</div><h3>${chs.length ? 'Contents' : 'No chapters yet'}</h3>
        <ul class="toc">${chs.map((c, k) => { const ci = chIdxOf(b, f.id, c.id); return `<li><span class="yr">${esc(yl(c))}</span><button data-act="goto" data-i="${ci}">${k + 1}. ${esc(c.title)}</button>${recFor(c) ? ' <span title="Has a real recording">🎙</span>' : ''}<span class="dots"></span><span class="pg">${pg(ci)[0]}</span></li>`; }).join('')}
        ${drs.map(d => { const di = draftIdxOf(b, d.id); return `<li><span class="yr">${esc(d.y || '')}</span><button data-act="goto" data-i="${di}" data-i18n-skip>${esc(d.title)}</button>${d.status === 'draft' ? '<span class="dr">DRAFT</span>' : ''}<span class="dots"></span><span class="pg">${pg(di)[0]}</span></li>`; }).join('')}</ul>
        ${chs.length ? `<div class="prow"><button class="btn amb" data-act="goto" data-i="${chIdxOf(b, f.id, chs[0].id)}">Open chapter 1${chs[0].y ? ' · ' + chs[0].y : ''} →</button></div>` : `<p class="dim">Add the first story by talking with ${esc(f.call)} or typing it in.</p>`}
        ${(f.traits || []).length ? `<div class="yw"><div class="lab">In her own way</div>${f.traits!.map(t => `<span class="chip"><span class="zh">${esc(t.zh)}</span> ${esc(t.en)}</span>`).join('')}</div>` : ''}`,
  };
}

function spreadCh(b: Book, pid: string, cid: string, n: number, lang: StoryLang): { l: string; r: string; lc?: string } {
  const f = pById(b, pid)!;
  const c = f.ch.find(x => x.id === cid)!;
  const age = c.y && f.born ? c.y - f.born : null;
  const rec = recFor(c);
  const tr = lang === 'ms' ? c.ms : lang === 'en' ? c.en : '';
  const clauses = splitClauses(c.o || '');
  const link = c.link && pById(b, c.link.pid);
  const context = historyContexts.find(x => x.id === c.context) || (c.bg ? { id: c.id, year: c.y || 0, date: yl(c), title: 'Historical background', text: c.bg, source: c.bgSource || 'Linked source', url: c.bgUrl || '' } : undefined);
  const related = relatedMemoriesOf(b, pid, cid);
  const obj = heritageObjOf(b, c.obj);
  const relatedObjStory = obj ? obj.storyIds.filter(id2 => id2 !== c.id).length ? obj : undefined : undefined;
  return {
    lc: 'chl',
    l: `<div class="scene">${c.photo ? `<img src="${esc(c.photo)}" alt="Family photo for ${esc(c.title)}">` : svgScene(c.scene)}</div>
        <div class="cap"><div class="kick">${esc(f.call)} · Chapter ${n} · ${esc(yl(c))}${age !== null && age >= 0 ? ` · ${age === 0 ? 'the year she was born' : 'age ' + age}` : ''}</div>
        <h2>${esc(c.title)}</h2><div class="where">${esc(c.place || '')}</div>
        ${(c.people || []).length ? `<div style="margin-top:10px">${c.people!.map(p => `<span class="chip">${esc(p)}</span>`).join('')}</div>` : ''}</div>`,
    r: `${c.sample ? '<p class="sample-notice">Fictional demo story · Written for the demo, set against documented historical events. The personal account is imagined.</p>' : ''}${context ? `<details class="history-context"${c.bg ? ' data-i18n-skip' : ''}><summary>Historical background and source</summary><p>${esc(context.text)}</p>${context.url ? `<a href="${esc(context.url)}" target="_blank" rel="noopener noreferrer">${esc(context.source)}</a>` : `<span class="dim">${esc(context.source)}</span>`}<p class="dim" style="font-size:13px;margin-top:6px">Verified historical context from a linked source — not part of the family's own account.</p></details>` : ''}<div class="narr"><div class="lab">${rec ? `🎙 ${esc(f.call)}'s own voice · real recording` : 'Narration'}</div>
          ${rec ? `<div class="player"><button class="pbtn" data-act="play" data-cid="${esc(c.id)}" aria-label="Play ${esc(f.call)}'s recording">▶</button><div class="bar" id="wave" data-act="seek">${waveBars(c.o || c.id)}</div><span class="ptime" id="ptime">0:00</span></div>`
              : `<div class="soon"><span class="dotc">🎙</span><span>${c.sample ? 'No audio accompanies this fictional account.' : `Recording coming soon. ${esc(f.call)}'s words are below.`}</span></div>`}</div>
        <div class="yw"><div class="lab">${c.sample ? 'Sample dialogue · 原文' : `原文 · ${esc(f.call)}'s exact words${c.lang ? ' (' + esc(c.lang) + ')' : ''}`}</div>${c.inherited ? '<p class="dim" style="font-size:14px;margin:2px 0">Inherited family memory: this account was passed to her by another family member, not remembered first-hand.</p>' : ''}<div class="orig" id="orig">${clauses.map((t, k) => `<span class="cl" data-k="${k}">${esc(t)}</span>`).join('')}</div>
        ${tr ? `<div class="trans">${esc(tr)}</div>` : ''}</div>
        ${link ? `<p style="margin-top:14px">↪ <button class="lnk" data-act="gotoCh" data-pid="${esc(c.link!.pid)}" data-cid="${esc(c.link!.cid)}">${esc(c.link!.label)}</button></p>` : ''}
        ${relatedMemoriesHTML(b, related)}
        ${heritageHTML(obj)}
        ${(c.ask || []).length ? `<div class="yw followq"><div class="lab">A question waiting to be asked</div>${(c.ask || []).slice(0, 2).map(q => `<p style="font-family:var(--serif);font-size:17px;margin:4px 0">${esc(q)}</p>`).join('')}</div>` : ''}
        <div class="prow"><button class="btn sm" data-act="more" data-pid="${esc(f.id)}" data-cid="${esc(c.id)}">More ⋯</button><button class="btn sm" data-act="talkMore" data-pid="${esc(f.id)}" data-cid="${esc(c.id)}">Add more to this story</button><button class="btn sm ghost" data-act="goto" data-i="${personIdxOf(b, f.id)}">${esc(f.call)}'s page</button></div>
        <div class="origin"><b>Where this comes from.</b> <span>${rec ? (rec.origin === 'attached' ? `Narration: a recording of ${esc(f.call)} attached by the family.` : `Narration: ${esc(f.call)}'s own recorded voice (${esc(c.id)}), unedited.`) : 'Narration: no recording yet; nothing is read aloud in her place.'}</span> <span>${c.sample ? 'Text: fictional dialogue written for the demo.' : c.src ? `Original text: exact words from ${esc(c.src)}.` : `Original text: as told by ${esc(f.call)}.`}</span> ${tr ? `<span>${lang === 'ms' ? 'Malay' : 'English'} translation: supporting copy, not her words.</span>` : ''} ${c.by ? `<span>Added by ${esc(c.by)}.</span>` : ''}${rec ? ' <span class="dim">The highlight follows the recording approximately.</span>' : ''}</div>`,
  };
}

function relatedMemoriesOf(b: Book, pid: string, cid: string): { pid: string; cid: string; call: string; title: string; yl: string }[] {
  const f = pById(b, pid);
  const c = f?.ch.find(x => x.id === cid);
  if (!f || !c) return [];
  const out: { pid: string; cid: string; call: string; title: string; yl: string }[] = [];
  if (c.eventId) {
    for (const person of b.films) for (const other of person.ch) {
      if (other.id === c.id || other.eventId !== c.eventId) continue;
      out.push({ pid: person.id, cid: other.id, call: person.call, title: other.title, yl: yl(other) });
    }
  }
  return out;
}
function heritageObjOf(b: Book, objId?: string) { return objId ? HERITAGE_OBJECTS.find(o => o.id === objId) : undefined; }

function relatedMemoriesHTML(b: Book, related: ReturnType<typeof relatedMemoriesOf>): string {
  if (!related.length) return '';
  return `<div class="yw relmem"><div class="lab">Related memories · 同一件事，不同的讲述</div>${related.map(r =>
    `<p style="margin:4px 0"><span class="badge">${esc(r.yl)}</span> <button class="lnk" data-act="gotoCh" data-pid="${esc(r.pid)}" data-cid="${esc(r.cid)}">${esc(r.call)} — ${esc(r.title)}</button></p>`).join('')}
    <p class="dim" style="font-size:14px;margin:6px 0 0">Two perspectives of the same family event. Neither account replaces the other. Both are preserved in the family archive.</p></div>`;
}
function heritageHTML(o: HeritageObjectSeed | undefined): string {
  if (!o) return '';
  return `<details class="heritage"><summary>Objects that remember · ${esc(o.name)} ${esc(o.zh)}</summary>
    <p class="dim">${esc(o.era)} · ${esc(o.holder)}</p>
    <p style="font-family:var(--serif);font-size:16px;margin:6px 0">${esc(o.passed)}</p>
    <div class="lab" style="font-size:13px;letter-spacing:.1em;text-transform:uppercase;color:#8d4f14;font-weight:600;margin-top:8px">What we still want to know</div>
    <p class="dim" style="font-size:14px;margin:4px 0">${esc(o.unknown)}</p>
    ${o.ask.map(q => `<p style="font-family:var(--serif);font-size:15px;border-left:2px solid var(--amb);padding-left:10px;margin:6px 0">${esc(q)}</p>`).join('')}</details>`;
}

function spreadDraft(b: Book, did: string): { l: string; r: string; lc?: string } {
  const d = (APP.drafts[b.id] || []).find(x => x.id === did);
  if (!d) return { l: '', r: '' };
  const f = pById(b, d.person)!;
  const tr = state().lang === 'ms' ? d.ms : state().lang === 'en' ? d.en : '';
  const pub = d.status === 'published';
  return {
    lc: 'chl',
    l: `<div class="scene">${svgScene(d.scene || 'generic')}</div>
        <div class="cap">${pub ? '' : '<span class="draftrib">DRAFT · NOT YET PUBLISHED</span>'}<div class="kick" style="margin-top:10px">${esc(f.call)} · ${pub ? 'New chapter' : 'New page'}${d.y ? ' · ' + esc(d.y) : ''}</div><h2>${esc(d.title)}</h2><div class="where">${esc(d.place || '')}</div>
        <p style="font-size:14px;opacity:.85;margin-top:10px">${d.origin === 'typed' ? 'Typed in by ' + esc(d.by || 'the family') : d.origin === 'rehearsal' ? 'Rehearsal script (not a live recording)' : 'Recorded in a Rooted call'}</p></div>`,
    r: `${d.questionText ? `<div class="yw"><div class="lab">A question from the family</div><p>${esc(d.questionText)}</p></div>` : ''}<div class="narr"><div class="lab">${d.audio && d.audio.length ? `🎙 ${esc(f.call)}'s voice · recorded in the call` : 'No recording'}</div>
          ${(d.audio || []).map((a, k) => `<audio controls preload="metadata" src="${esc(a.url)}" aria-label="Recording part ${k + 1}"></audio>`).join('') || `<p class="dim" style="font-size:14px;margin:6px 0 0">${d.origin === 'rehearsal' ? 'This was a rehearsal with scripted text, so there is no recording.' : 'There is no audio for this page.'}</p>`}</div>
        <div class="yw"><div class="lab">原文 · ${esc(f.call)}'s exact words${d.origin === 'call' ? ' (live transcript, unedited)' : ''}</div><div class="orig" style="font-size:19px">${esc(d.original || '—').replace(/\n/g, '<br>')}</div>${tr ? `<div class="trans">${esc(tr)}</div>` : ''}</div>
        ${d.sum ? `<div class="yw"><div class="lab">Story notes · edited prose${d.aiSource && d.aiSource !== 'demo' && d.aiSource !== 'none' ? ' suggested by AI' : ''}</div><p data-i18n-skip style="font-family:var(--serif);font-size:17px;margin:0">${esc(d.sum)}</p></div>` : ''}
        ${(d.transcript || []).length ? `<details style="margin-top:12px"><summary class="dim" style="cursor:pointer">Full call transcript (${d.transcript!.length} lines)</summary>${d.transcript!.map(m => `<div class="tline ${m.role}"><b>${m.control ? 'Question choice' : m.role === 'me' ? esc(f.call) : 'Rooted'}</b>${esc(m.text)}</div>`).join('')}</details>` : ''}
        <div class="prow">${pub ? '' : `<button class="btn amb sm" data-act="publish" data-id="${esc(d.id)}">Publish to the book</button>`}<button class="btn sm" data-act="editDraft" data-id="${esc(d.id)}">Edit details</button><button class="btn sm ghost" data-act="discard" data-id="${esc(d.id)}">${pub ? 'Remove' : 'Discard draft'}</button></div>
        <div class="origin">${pub ? 'Published by the family.' : 'Only the family sees drafts. Edit or discard before publishing.'} Her recording and exact words are kept together; translations and notes are kept separately.</div>`,
  };
}

function spreadEnd(b: Book): { l: string; r: string } {
  return {
    l: `<div class="kick">The end, for now</div><h2>Every family has more stories than it knows.</h2><p style="font-family:var(--serif);font-size:20px;line-height:1.5">Her family can still hear how she told it, in her own words.</p>`,
    r: `<div class="kick">Add to this book</div><h3>Keep it growing</h3><div class="prow" style="flex-direction:column;align-items:flex-start"><button class="btn" data-act="addPerson">+ Add a family member</button>${people(b).slice(0, 4).map(f => `<button class="btn sm" data-act="addStory" data-id="${esc(f.id)}">+ Add a story for ${esc(f.call)}</button>`).join('')}<button class="btn sm ghost" data-act="goto" data-i="0">Back to contents</button></div>`,
  };
}

function pageWrap(side: 'l' | 'r', inner: string, i: number, extra = '') {
  const n = pg(i)[side === 'l' ? 0 : 1];
  return `<div class="page ${side} ${extra}">${inner}<div class="pno">${n}</div></div>`;
}

export function BookView({
  bid, initial, lang, reduced,
  onAction,
}: {
  bid: string;
  initial: number | null;
  lang: StoryLang;
  reduced: boolean;
  onAction: (act: string, el: HTMLElement) => void;
}) {
  const bookRef = useRef<HTMLDivElement>(null);
  const [, setTick] = useState(0);
  const animRef = useRef<{ to: number; t?: number } | null>(null);
  const [idx, setIdx] = useState(initial === null || Number.isNaN(initial) ? -1 : initial);
  const idxRef = useRef(idx);
  idxRef.current = idx;
  const [draftsReady, setDraftsReady] = useState(!!APP.drafts[bid]);
  const [pos, setPos] = useState<Record<string, number>>({});

  const b = state().books.find(x => x.id === bid);
  const L = b ? spreads(b) : [];

  useEffect(() => { if (!APP.drafts[bid]) loadDrafts(bid).then(() => setDraftsReady(true)); }, [bid]);
  useEffect(() => { setIdx(initial === null || Number.isNaN(initial) ? -1 : Math.max(-1, Math.min(L.length - 1, initial))); /* eslint-disable-next-line */ }, [bid]);
  useEffect(() => { Player.stop(); }, [bid]);

  const halves = useCallback((i: number, langNow: StoryLang): Halves => {
    const bb = state().books.find(x => x.id === bid)!;
    if (i < 0) return { l: `<div class="page l blank"></div>`, r: `<div class="page r" style="padding:0;background:none;box-shadow:none">${coverHTML(bb)}</div>`, cover: true };
    const s = L[i];
    let h: { l?: string; r?: string; wide?: string; lc?: string; rc?: string };
    if (s.k === 'intro') h = spreadIntro(bb, L, langNow);
    else if (s.k === 'tree') h = spreadTree(bb);
    else if (s.k === 'person') h = spreadPerson(bb, s.pid!);
    else if (s.k === 'ch') h = spreadCh(bb, s.pid!, s.cid!, s.n || 1, langNow);
    else if (s.k === 'draft') h = spreadDraft(bb, s.did!);
    else h = spreadEnd(bb);
    if (h.wide) return { l: `<div class="page l"></div>`, r: `<div class="page r"></div>`, wide: h.wide };
    return { l: pageWrap('l', h.l || '', i, h.lc || ''), r: pageWrap('r', h.r || '', i, h.rc || '') };
  }, [bid, draftsReady, L, lang]);

  const remember = useCallback((i: number) => {
    const S = state();
    S.pos[bid] = i; S.route = `#/book/${bid}/${i}`; save();
    if (location.hash.startsWith('#/book/')) { try { history.replaceState(null, '', S.route); } catch { /* ignore */ } }
  }, [bid]);

  // draw the static spread (no animation)
  const draw = useCallback((i: number, langNow: StoryLang) => {
    const el = bookRef.current; if (!el) return;
    const h = halves(i, langNow);
    el.innerHTML = h.wide ? `<div class="page wide">${h.wide}<div class="pno">${pg(i)[0]}–${pg(i)[1]}</div></div>` : (h.l || '') + (h.r || '');
    (window as unknown as { __rootedBookCtx?: { book: Book } }).__rootedBookCtx = { book: state().books.find(x => x.id === bid)! };
    remember(i);
  }, [halves, remember, bid]);

  const go = useCallback((t: number) => {
    t = Math.max(-1, Math.min(L.length - 1, t));
    if (animRef.current) { clearTimeout(animRef.current.t); animRef.current = null; setIdx(t); setTick(x => x + 1); return; }
    if (t === idxRef.current) return;
    Player.stop();
    const S = state();
    const reducedNow = window.innerWidth <= 760 || S.reduced || matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedNow) { setIdx(t); setTick(x => x + 1); return; }
    const el = bookRef.current; if (!el) return;
    const dir = t > idxRef.current ? 1 : -1;
    const o = halves(idxRef.current, lang), n = halves(t, lang);
    const strip = (s: string) => s.replace(/<div class="page (l|r)/, '<div class="page $1');
    if (dir > 0) el.innerHTML = (o.l || '') + (n.r || '') + `<div class="leaf fwd"><div class="face f">${strip(o.r || '')}</div><div class="face b">${strip(n.l || '')}</div></div>`;
    else el.innerHTML = (n.l || '') + (o.r || '') + `<div class="leaf back"><div class="face f">${strip(o.l || '')}</div><div class="face b">${strip(n.r || '')}</div></div>`;
    const leaf = el.querySelector('.leaf') as HTMLElement;
    animRef.current = { to: t };
    requestAnimationFrame(() => requestAnimationFrame(() => { leaf.style.transform = `rotateY(${dir > 0 ? -180 : 180}deg)`; }));
    animRef.current.t = window.setTimeout(() => { animRef.current = null; setIdx(t); setTick(x => x + 1); }, 680);
  }, [halves, lang, L.length]);

  // redraw when language changes or index changes
  useEffect(() => { draw(idx, lang); }, [idx, lang, draw]);
  useEffect(() => { draw(idx, lang); setTick(x => x + 1); /* also after drafts load */ }, [draftsReady]); // eslint-disable-line react-hooks/exhaustive-deps

  // keyboard nav
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return;
      const modalOpen = !!document.querySelector('.modal:not([hidden])');
      if (modalOpen) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(idxRef.current + 1); }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(idxRef.current - 1); }
      if (e.key === 'Home') go(0);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [go]);

  // delegated click handling for data-act elements inside the stage
  const onClick = (e: React.MouseEvent) => {
    const t0 = e.target as HTMLElement;
    const t = t0.closest('[data-act]') as HTMLElement | null;
    if (!t) return;
    if (t.tagName === 'A') e.preventDefault();
    if (t.dataset.act === 'next') return go(idxRef.current + 1);
    if (t.dataset.act === 'prev') return go(idxRef.current - 1);
    if (t.dataset.act === 'goto') return go(Number(t.dataset.i));
    onAction(t.dataset.act!, t);
  };
  const onKeyCover = (e: React.KeyboardEvent) => {
    if ((e.key === 'Enter' || e.key === ' ') && (e.target as HTMLElement).classList?.contains('cover')) { e.preventDefault(); go(idxRef.current + 1); }
  };

  if (!b) return null;
  const p0 = pos[bid];
  void p0;
  return (
    <div className="bookstage">
      <div className="book" id="book" tabIndex={-1} aria-live="polite" ref={bookRef} onClick={onClick} onKeyDown={onKeyCover} />
      <div className="bnav">
        <button className="btn sm" onClick={() => go(idx - 1)} disabled={idx <= -1}>‹ Previous</button>
        <button className="btn sm ghost" onClick={() => go(0)}>Contents</button>
        <button className="btn sm ghost" onClick={() => go(1)}>Family tree</button>
        <span>{idx < 0 ? 'Cover' : `Pages ${pg(idx)[0]}–${pg(idx)[1]} of ${L.length * 2}`}</span>
        <button className="btn sm" onClick={() => go(idx + 1)} disabled={idx >= L.length - 1}>Next ›</button>
      </div>
    </div>
  );
}

/* Audio player integration for chapter spreads (delegated from BookView onAction) */
export function playChapter(bid: string, cid: string, toast: (s: string) => void) {
  const bb = state().books.find(x => x.id === bid);
  if (!bb) return;
  for (const f of bb.films) {
    const c = f.ch.find(x => x.id === cid);
    if (!c) continue;
    const rec = recFor(c); if (!rec) return;
    if (Player.a && Player.cid === cid) {
      if (Player.a.paused) { Player.a.play().catch((e: Error) => toast('Could not play: ' + e.message)); } else Player.a.pause();
      return Player.ui();
    }
    Player.stop();
    const a = new Audio(); a.preload = 'auto';
    const src = rec.sources.find(x => !x.type || a.canPlayType(x.type)) || rec.sources[0];
    a.src = src.src; Player.a = a; Player.cid = cid;
    a.addEventListener('ended', () => { Player.ui(); Player.paint(1); });
    a.addEventListener('error', () => { toast('This browser could not play the recording file. Try Chrome or Edge.'); Player.stop(); });
    a.play().catch(e => toast('Playback blocked: ' + e.message));
    Player.ui(); Player.loop();
    return;
  }
}
export function seekPlayer(e: { currentTarget: HTMLElement; clientX: number }) {
  if (!Player.a || !Player.a.duration) return;
  const r = e.currentTarget.getBoundingClientRect();
  Player.a.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * Player.a.duration;
  Player.paint(Player.a.currentTime / Player.a.duration);
}
export { chIdxOf, draftIdxOf, personIdxOf, spreads };
