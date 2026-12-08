/* Rooted · 林家家史书 — the family book app (book, shelf, people, chapters, drafts, modes). */
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const api = async (url, opts = {}) => {
  const o = { ...opts, headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) } };
  if (o.body && typeof o.body !== 'string' && !(o.body instanceof Blob)) o.body = JSON.stringify(o.body);
  const r = await fetch(url, o);
  const ct = r.headers.get('content-type') || '';
  const data = ct.includes('json') ? await r.json() : await r.text();
  if (!r.ok) throw Object.assign(new Error((data && data.error) || r.statusText), { status: r.status, data });
  return data;
};

/* ------------------------------------------------------------------ state */
const KEY = 'rooted_book_v1';
let S;
let RESETTING = false; // once a demo reset starts, nothing may write the old state back
function clearBrowserState() { try { localStorage.clear(); } catch {} try { sessionStorage.clear(); } catch {} }
let RESET_P = null; // ?reset=1: the app waits for the server reset before loading anything
if (/[?&]reset=1/.test(location.search)) { clearBrowserState(); RESET_P = fetch('/api/reset', { method: 'POST' }).catch(() => {}); history.replaceState(null, '', '/'); }
try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { S = null; }
function freshState() {
  const s = sampleState();
  return { landed: false, cur: 'u_jh', users: s.users, books: s.books, elder: false, lang: 'en', reduced: false, pos: {}, route: '', activeCall: null, book: 'b_lim', ahMaCondensedVersion: 1 };
}
if (!S || !S.books || !S.users) S = freshState();
if (S.shelfLibraryVersion === 1) {
  const previewBooks = new Set(['b_tan', 'b_rahman', 'b_desilva', 'b_nair']);
  S.books = S.books.filter(book => !(book.sampleCollection && previewBooks.has(book.id)));
  for (const id of previewBooks) if (S.pos) delete S.pos[id];
  if (previewBooks.has(S.book)) S.book = 'b_lim';
  if ([...previewBooks].some(id => S.route?.includes('/' + id))) S.route = '#/shelf';
  delete S.shelfLibraryVersion;
  delete S.shelfOrigin;
}

const save = () => { if (RESETTING) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { console.warn('save failed', e); toast('This browser could not save (storage full?)'); } };

const APP = { config: null, manifest: {}, scripts: null, drafts: {}, sessions: {} };
const U = () => S.users.find(u => u.id === S.cur) || S.users[0];
const bookById = id => S.books.find(b => b.id === id);
const booksOf = uid => S.books.filter(b => b.films.some(f => f.user === uid));
const meIn = b => b.films.find(f => f.user === S.cur);
const pById = (b, id) => b.films.find(f => f.id === id);
const yl = c => c.today ? 'Today' : (c.y || '');
const ckey = c => c.today ? 99999 : (c.y || 99990);
const userOf = id => S.users.find(u => u.id === id);

/* Condense older demo books while retaining removed chapter data and reading positions. */
function condenseAhMaBook(b, ma) {
  if (b.id !== 'b_lim' || S.ahMaCondensedVersion === 1) return;
  const before = spreads(b), defaults = SAMPLE();
  const retired = ma.ch.filter(c => AH_MA_MERGED_CHAPTERS[c.id]);
  ma.archivedChapters = [...(ma.archivedChapters || []), ...retired];
  ma.ch = ma.ch.filter(c => !AH_MA_MERGED_CHAPTERS[c.id]);
  const trays = ma.ch.find(c => c.id === 'am_trays');
  if (trays && !trays.edited && !trays.rec) {
    const copy = defaults.ch.find(c => c.id === trays.id);
    for (const key of ['o', 'en', 'ms', 'sum', 'topicIds']) trays[key] = copy[key];
  }
  for (const trait of ma.traits || []) if (AH_MA_MERGED_CHAPTERS[trait.cid]) {
    const copy = defaults.traits.find(t => t.zh === trait.zh);
    trait.cid = AH_MA_MERGED_CHAPTERS[trait.cid];
    if (copy) trait.why = copy.why;
  }
  for (const person of b.films) for (const c of person.ch) {
    if (c.link?.pid === ma.id && AH_MA_MERGED_CHAPTERS[c.link.cid]) {
      c.link.cid = AH_MA_MERGED_CHAPTERS[c.link.cid];
      const target = ma.ch.find(x => x.id === c.link.cid);
      if (target) c.link.label = target.title;
    }
  }
  const after = spreads(b);
  const remap = index => {
    const old = before[index];
    if (!old) return index;
    const cid = old.pid === ma.id ? AH_MA_MERGED_CHAPTERS[old.cid] || old.cid : old.cid;
    const next = after.findIndex(s => s.k === old.k && s.pid === old.pid && s.cid === cid && s.did === old.did);
    return next >= 0 ? next : after.findIndex(s => s.k === 'person' && s.pid === ma.id);
  };
  if (Number.isInteger(S.pos?.[b.id])) S.pos[b.id] = remap(S.pos[b.id]);
  const remapRoute = route => route?.replace(/^#\/book\/b_lim\/(-?\d+)$/, (_, i) => `#/book/b_lim/${remap(Number(i))}`);
  S.route = remapRoute(S.route);
  const hash = remapRoute(location.hash);
  if (hash !== location.hash) history.replaceState(null, '', hash);
  S.ahMaCondensedVersion = 1;
}

/* Retained original chapters take their 原文 (and titles) from content/ah_ma_stories.md. */
function applyScripts() {
  const sc = APP.scripts;
  for (const b of S.books) {
    const ma = b.films.find(f => f.id === 'sample');
    if (ma) {
      ma.lang = 'Malaysian Mandarin and Hokkien';
      // Install standalone chapters once, including in a previously opened demo book.
      if (b.id === 'b_lim' && !S.ahMaStandaloneChaptersVersion) {
        const samples = SAMPLE().ch;
        const additions = samples.filter(c => ['am_spoonful', 'am_tree', 'am_five_cents', 'am_trays'].includes(c.id));
        for (const sample of samples.filter(c => ['am1', 'am2', 'am4', 'am7'].includes(c.id))) {
          const c = ma.ch.find(x => x.id === sample.id);
          if (!c) continue;
          if (!c.edited) for (const key of ['o', 'en', 'ms', 'sum']) c[key] = sample[key];
          if (c.id === 'am1') {
            const spoonful = additions.find(x => x.id === 'am_spoonful');
            if (c.story?.o === spoonful.o && c.story?.en === spoonful.en && c.story?.ms === spoonful.ms) delete c.story;
            if (c.sumZh === spoonful.o) delete c.sumZh;
            if (c.sumMs === spoonful.ms) delete c.sumMs;
          }
        }
        for (const chapter of additions) if (!ma.ch.some(c => c.id === chapter.id)) ma.ch.push(chapter);
        S.ahMaStandaloneChaptersVersion = 1;
      }
      condenseAhMaBook(b, ma);
      if (sc && sc.ok) for (const s of sc.stories) {
        const c = ma.ch.find(x => x.id === s.id);
        if (!c) continue;
        c.o = s.original; c.src = 'content/ah_ma_stories.md';
        if (!c.edited) { c.en = s.en || c.en; c.title = s.title || c.title; c.today = s.today; if (s.year) c.y = s.year; if (s.place && !/,/.test(c.place || '')) c.place = s.place; }
        c.lang = 'Malaysian Mandarin';
      }
      const am8 = ma.ch.find(c => c.id === 'am8'); if (am8) am8.link = { pid: 'me', cid: 'yo1', label: 'Jia Hui remembers the MCO too' };
    }
    const me = b.films.find(f => f.id === 'me');
    const yo = me && me.ch.find(c => c.id === 'yo1'); if (yo && ma) yo.link = { pid: 'sample', cid: 'am8', label: "Ah Ma's side of 2020: Seeing their faces again" };
    const kong = b.films.find(f => f.id === 'ahkong');
    const k1 = kong && kong.ch.find(c => c.id === 'k1'); if (k1 && ma) k1.link = { pid: 'sample', cid: 'am5', label: "Ah Ma's side of 1968: Thirty Days of Kuih" };
    const k2 = kong && kong.ch.find(c => c.id === 'k2'); if (k2 && ma) k2.link = { pid: 'sample', cid: 'am1969', label: "Ah Ma's side of May 1969: The Night We Waited" };
    const am69 = ma && ma.ch.find(c => c.id === 'am1969'); if (am69 && kong) am69.link = { pid: 'ahkong', cid: 'k2', label: "Ah Kong's side of May 1969: Waiting for Word from Home" };
    const am5 = ma && ma.ch.find(c => c.id === 'am5'); if (am5 && kong) am5.link = { pid: 'ahkong', cid: 'k1', label: "Ah Kong's side of 1968: The Girl at the Morning Market" };
    const pa = b.films.find(f => f.id === 'papa');
    const pa97 = pa && pa.ch.find(c => c.id === 'pa1997'); if (pa97 && ma) pa97.link = { pid: 'sample', cid: 'am7', label: "Ah Ma's side of 1997: Back to the Market" };
    const am7 = ma && ma.ch.find(c => c.id === 'am7'); if (am7 && pa) am7.link = { pid: 'papa', cid: 'pa1997', label: "Papa's side of 1997: The First Salary" };
  }
}
/* Related memories: stories sharing an eventId describe the same event from
   different perspectives. Neither account replaces the other. */
function relatedMemoriesOf(b, pid, cid) {
  const f = pById(b, pid); const c = f && f.ch.find(x => x.id === cid);
  if (!f || !c || !c.eventId) return [];
  const out = [];
  for (const person of b.films) for (const other of person.ch) {
    if (other.id === c.id || other.eventId !== c.eventId) continue;
    out.push({ pid: person.id, cid: other.id, call: person.call, title: other.title, yl: yl(other) });
  }
  return out;
}
function heritageObjOf(objId) { const list = window.ROOTED_SAMPLE_DATA?.HERITAGE_OBJECTS; return objId && list ? list.find(o => o.id === objId) : null; }
function relatedMemoriesHTML(b, pid, cid) {
  const related = relatedMemoriesOf(b, pid, cid);
  if (!related.length) return '';
  return `<div class="yw relmem"><div class="lab">Related memories · 同一件事，不同的讲述</div>${related.map(r =>
    `<p style="margin:4px 0"><span class="badge">${esc(r.yl)}</span> <button class="lnk" data-act="gotoCh" data-pid="${esc(r.pid)}" data-cid="${esc(r.cid)}">${esc(r.call)} — ${esc(r.title)}</button></p>`).join('')}
    <p class="dim" style="font-size:14px;margin:6px 0 0">Two perspectives of the same family event. Neither account replaces the other. Both are preserved in the family archive.</p></div>`;
}
function heritageHTML(o) {
  if (!o) return '';
  return `<details class="heritage"><summary>Objects that remember · ${esc(o.name)} ${esc(o.zh)}</summary>
    <p class="dim">${esc(o.era)} · ${esc(o.holder)}</p>
    <p style="font-family:var(--serif);font-size:16px;margin:6px 0">${esc(o.passed)}</p>
    <div class="lab" style="font-size:13px;letter-spacing:.1em;text-transform:uppercase;color:#8d4f14;font-weight:600;margin-top:8px">What we still want to know</div>
    <p class="dim" style="font-size:14px;margin:4px 0">${esc(o.unknown)}</p>
    ${o.ask.map(q => `<p style="font-family:var(--serif);font-size:15px;border-left:2px solid var(--amb);padding-left:10px;margin:6px 0">${esc(q)}</p>`).join('')}</details>`;
}
function recFor(c) {
  if (c.rec) return { sources: [{ src: c.rec, type: '' }], origin: 'attached' };
  return /^am\d$/.test(c.id) ? APP.manifest[c.id] : null;
}

/* ------------------------------------------------------------------ helpers */
let toastT;
function toast(t, ms = 3200) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), ms); }
let modalReturnFocus;
function openModal(html, onMount) {
  if ($('#modal').hidden) modalReturnFocus = document.activeElement;
  const old = $('#mBody'), nb = old.cloneNode(false);
  old.replaceWith(nb); nb.innerHTML = html; $('#modal').hidden = false;
  document.body.classList.add('modal-open');
  const heading = $('#mBody h2'), dialog = $('#modal .mbox');
  if (heading) { heading.id = 'modalTitle'; dialog.setAttribute('aria-labelledby', 'modalTitle'); }
  else { dialog.removeAttribute('aria-labelledby'); dialog.setAttribute('aria-label', 'Rooted'); }
  onMount && onMount(nb);
  setTimeout(() => {
    if ($('#modal').hidden) return;
    const field = $('#mBody input:not([disabled]),#mBody button:not([disabled]),#mBody select:not([disabled]),#mBody textarea:not([disabled])');
    (field || $('#mClose')).focus();
  }, 30);
}
function closeModal() {
  $('#modal').hidden = true; $('#mBody').innerHTML = '';
  document.body.classList.remove('modal-open');
  if (modalReturnFocus?.isConnected) modalReturnFocus.focus({ preventScroll: true });
  modalReturnFocus = null;
}
$('#modal').addEventListener('keydown', e => {
  if (e.key !== 'Tab') return;
  const fields = [...$('#modal').querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href],[tabindex="0"]')].filter(el => el.getClientRects().length);
  const first = fields[0], last = fields.at(-1);
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});
$('#mClose').onclick = closeModal;
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
function face(f, big) {
  if (f.photo) return `<img src="${esc(f.photo)}" alt=""${f.photoCss ? ` style="${esc(f.photoCss)}"` : ''}>`;
  const c = (f.ch || []).slice().sort((a, b) => ckey(a) - ckey(b))[0];
  return c ? svgScene(c.scene) : esc((f.call || f.name || '?').trim()[0]);
}
function hashCode(s) { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; }
function confirm2(btn, label, fn) { // two-step confirm without browser dialogs
  if (btn.dataset.armed) { fn(); return; }
  btn.dataset.armed = '1'; const old = btn.textContent; btn.textContent = label; btn.classList.add('red');
  setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = old; btn.classList.remove('red'); } }, 3500);
}
function readFileAsDataURL(file) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); }); }
async function shrinkImage(file, max = 1100) {
  const url = await readFileAsDataURL(file);
  const img = new Image(); img.src = url; await img.decode();
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k;
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .82);
}

/* ------------------------------------------------------------------ routing */
function setView(v) {
  document.body.className = document.body.className.replace(/\bv-\w+/g, '').trim() + ' v-' + v;
  document.body.classList.toggle('elder', !!S.elder);
  document.body.classList.toggle('reduced', !!S.reduced);
  $('#top').hidden = v === 'landing';
  $('#tBack').hidden = !(v === 'book' || v === 'elder');
  if (v !== 'book') { $('#tBook').textContent = ''; Player.stop(); }
  $('#tUserName').textContent = U().name;
  $('#tElder').classList.toggle('on', !!S.elder); $('#tElder').setAttribute('aria-pressed', S.elder ? 'true' : 'false');
  $$('#tLang button').forEach(b => b.classList.toggle('on', b.dataset.l === S.lang));
  $('#tLang').hidden = v !== 'book';
  updatePill();
  window.scrollTo(0, 0);
}
function nav(h) { if (location.hash === h) route(); else location.hash = h; }
async function route() {
  const h = location.hash.replace(/^#\/?/, '');
  const [v, a, b] = h.split('/').map(decodeURIComponent);
  if (!h) { if (S.landed && S.route && S.route !== '#/') return nav(S.route); return showLanding(); }
  if (!['call', 'review'].includes(v)) { S.route = location.hash; save(); }
  if (v === 'shelf') return showShelf();
  if (v === 'discover') return window.Discovery.show(a || S.book, b);
  if (v === 'questions') return window.Community.showQuestions(a || S.book);
  if (v === 'timeline') return window.Community.showTimeline(a || S.book);
  if (v === 'book') return showBook(a, b === undefined ? null : Number(b));
  if (v === 'elder') return showElder(a, b);
  if (v === 'call') return window.Call.open(a);
  if (v === 'review') return window.Call.review(a);
  return showLanding();
}
window.addEventListener('hashchange', route);

/* ------------------------------------------------------------------ landing */
function showLanding() {
  setView('landing');
  $('#vLanding').innerHTML = `<section class="hero"><svg class="bg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="lg1" x1="0" x2="1"><stop offset="0" stop-color="#2b2a44"/><stop offset=".3" stop-color="#9a6a5e"/><stop offset=".55" stop-color="#b39a76"/><stop offset=".78" stop-color="#5b3242"/><stop offset="1" stop-color="#141220"/></linearGradient><linearGradient id="lg2" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#0e0c0a" stop-opacity="0"/><stop offset="1" stop-color="#0e0c0a"/></linearGradient></defs>
   <rect width="1600" height="900" fill="url(#lg1)"/><circle cx="1220" cy="250" r="190" fill="#ffd59a" opacity=".14"/><circle cx="1220" cy="250" r="30" fill="#fff1d6" opacity=".8"/>
   <path d="M0 560 Q 200 500 400 545 T 800 530 T 1200 548 T 1600 520 V900 H0Z" fill="#1a1612"/>
   <g transform="translate(250 560)">${mini('kampung', false)}</g><g transform="translate(700 545)">${mini('stall', false)}</g><g transform="translate(1150 552)">${mini('bus', true)}</g><g transform="translate(1450 530)">${mini('today', true)}</g>
   <rect width="1600" height="900" fill="url(#lg2)"/></svg>
   <div class="hero-copy"><div class="kick">Rooted · 家史 · an AI family historian</div>
   <h1>Before the stories are gone.</h1>
   <p class="sub">Just talk. Rooted chats with your family in the language they're comfortable with, listens like a friend, and keeps every memory as a chapter in a family book, in their own voice and their own words.</p>
   <div class="langs"><span>Hokkien</span><span>广东话</span><span>华语</span><span>Bahasa Melayu</span><span>தமிழ்</span><span>English</span><span>Manglish also can</span></div>
   <div class="cta"><button class="btn amb" data-act="startFamily">Start your family →</button><button class="btn ghost" data-act="sample">See a sample family</button></div></div></section>
  <section class="sec"><div class="kick">How it works</div><h2>Three steps, no typing needed</h2>
   <div class="steps3">
    <div class="st3"><div class="n">1</div><b>Talk</b><p>Tap once and just talk, like a phone call. Rooted listens, answers like a Malaysian kawan, and every word shows on screen as it's said.</p><div class="demo">"Wah, selling kuih before dawn? Who helped you make them?"</div></div>
    <div class="st3"><div class="n">2</div><b>Rooted keeps it</b><p>Her recording and her exact words are kept together as a draft page. Translations and notes are kept separately, never mixed into her words.</p><div class="demo">1962 · Pasar Besar Ipoh · "天还没亮就起身做 kuih"</div></div>
    <div class="st3"><div class="n">3</div><b>The family book grows</b><p>Every person has their own page and chapters inside the family book. Ah Ma, Papa, the aunties, you: everyone tells their own.</p><div class="demo">Ah Ma's page · 7 chapters, in her own voice</div></div></div></section>
  <section class="sec"><div class="kick">Why</div><h2>Most of us never asked</h2><p class="lead" style="max-width:1000px;font-size:17px">Grandparents tell their stories in Hokkien or Cantonese; grandchildren reply in English. Voice notes sit in WhatsApp and nobody replays them. Rooted keeps their real words and makes them understandable to every generation.</p>
   <div class="cta"><button class="btn amb" data-act="startFamily">Start your family →</button></div></section>`;
}

/* ------------------------------------------------------------------ shelf */
const BOOKC = ['#5e2c26', '#1f3a4a', '#3d3a1e', '#3a2448', '#24402f'];
function showShelf() {
  setView('shelf');
  const u = U(), bs = booksOf(u.id);
  const sample = S.books.some(b => b.id === 'b_lim');
  $('#vShelf').innerHTML = `<div class="shelfwrap">
   <div class="kick">${sample ? 'Sample · made up for the demo' : 'Your books'}</div>
   <h1>${esc(u.name)}'s family books</h1>
   <p class="lead">Every family you belong to has its own book. Open a book to see its family tree, people and stories. Using someone else's device? Tap 👤 to switch user.</p>
   <div class="shelf">${bs.map((b, i) => {
     const stories = b.films.reduce((a, f) => a + f.ch.length, 0) + (APP.drafts[b.id] || []).length;
     return `<div><button class="bk" data-act="openBook" data-id="${esc(b.id)}" aria-label="Open ${esc(b.title)}"><div class="cv" style="background:linear-gradient(160deg,${b.c || BOOKC[i % 5]},#14100c)"><div class="art">${svgScene(b.id === 'b_lim' ? 'stall' : b.id === 'b_wong' ? 'factory' : 'kampung')}</div><div class="tt">${b.zh ? `<div class="zh">${esc(b.zh)}</div>` : ''}<b>${esc(b.title)}</b><small>${b.films.length} people · ${stories} stories</small></div></div></button><div class="bk who">You are <b>${esc((meIn(b) || {}).call || u.name)}</b> in this book</div></div>`;
   }).join('')}
   <button class="bk new" data-act="startFamily"><div class="cv"><b>+ New family book</b><small>Add names and relationships, then a first story</small></div></button></div>
   <section id="familyUpdates" class="family-updates" aria-label="Family updates"><p role="status">Loading family updates…</p></section></div>`;
  const selected = bs.find(b => b.id === S.book) || bs[0];
  if (selected && window.Community) window.Community.dashboard($('#familyUpdates'), selected);
  else $('#familyUpdates').hidden = true;
}

/* ------------------------------------------------------------------ book model */
function people(b) { return b.films.slice().sort((x, y) => (x.gen ?? 0) - (y.gen ?? 0)); }
function chOf(f) { return f.ch.slice().sort((a, b) => ckey(a) - ckey(b)); }
function draftsOf(bid, pid) { return (APP.drafts[bid] || []).filter(d => d.person === pid).sort((a, b) => a.created - b.created); }
function spreads(b) {
  const L = [{ k: 'intro' }, { k: 'tree' }];
  for (const f of people(b)) {
    L.push({ k: 'person', pid: f.id });
    chOf(f).forEach((c, i) => L.push({ k: 'ch', pid: f.id, cid: c.id, n: i + 1 }));
    draftsOf(b.id, f.id).forEach(d => L.push({ k: 'draft', pid: f.id, did: d.id }));
  }
  L.push({ k: 'end' });
  return L;
}
const BK = { bid: null, i: -1, L: [], anim: null };
const pg = i => [2 * i + 1, 2 * i + 2];
function idxOf(pred) { return BK.L.findIndex(pred); }
function personIdx(pid) { return idxOf(s => s.k === 'person' && s.pid === pid); }
function chIdx(pid, cid) { return idxOf(s => s.k === 'ch' && s.pid === pid && s.cid === cid); }
function draftIdx(did) { return idxOf(s => s.k === 'draft' && s.did === did); }

async function loadDrafts(bid) {
  try { APP.drafts[bid] = await api('/api/drafts?book=' + encodeURIComponent(bid)); } catch { APP.drafts[bid] = APP.drafts[bid] || []; }
}

/* ------------------------------------------------------------------ book view */
async function showBook(bid, i) {
  const b = bookById(bid);
  if (!b) return nav('#/shelf');
  setView('book');
  S.book = bid;
  if (!APP.drafts[bid]) await loadDrafts(bid);
  BK.bid = bid; BK.L = spreads(b);
  $('#tBook').textContent = b.title + (b.zh ? ' · ' + b.zh : '');
  if (i === null || isNaN(i)) i = S.pos[bid] ?? -1;
  BK.i = Math.max(-1, Math.min(BK.L.length - 1, i));
  $('#vBook').innerHTML = `<div class="bookstage"><div class="book" id="book" tabindex="-1" aria-live="polite"></div>
   <div class="bnav"><button class="btn sm" data-act="prev" id="bPrev">‹ Previous</button><button class="btn sm ghost" data-act="goto" data-i="0">Contents</button><button class="btn sm ghost" data-act="goto" data-i="1">Family tree</button><span id="bPg"></span><button class="btn sm" data-act="next" id="bNext">Next ›</button></div></div>`;
  draw();
}
function remember() {
  S.pos[BK.bid] = BK.i; S.route = `#/book/${BK.bid}/${BK.i}`; save();
  if (location.hash.startsWith('#/book/')) { try { history.replaceState(null, '', S.route); } catch {} }
}
function pageWrap(side, inner, i, extra = '') {
  const n = pg(i)[side === 'l' ? 0 : 1];
  return `<div class="page ${side} ${extra}">${inner}<div class="pno">${n}</div></div>`;
}
function halves(i) { // returns {l, r} html for spread i (wide spreads become two blank paper halves for the turning leaf)
  const b = bookById(BK.bid);
  if (i < 0) return { l: `<div class="page l blank"></div>`, r: `<div class="page r" style="padding:0;background:none;box-shadow:none">${coverHTML(b)}</div>`, cover: true };
  const s = BK.L[i], h = SPREAD[s.k](b, s, i);
  if (h.w) return { l: `<div class="page l"></div>`, r: `<div class="page r"></div>`, wide: h.w };
  return { l: pageWrap('l', h.l, i, h.lc || ''), r: pageWrap('r', h.r, i, h.rc || '') };
}
function draw() {
  const el = $('#book'); if (!el) return;
  const h = halves(BK.i);
  el.innerHTML = h.wide ? `<div class="page wide">${h.wide}<div class="pno">${pg(BK.i)[0]}–${pg(BK.i)[1]}</div></div>` : h.l + h.r;
  $('#bPrev').disabled = BK.i <= -1; $('#bNext').disabled = BK.i >= BK.L.length - 1;
  $('#bPg').textContent = BK.i < 0 ? 'Cover' : `Pages ${pg(BK.i)[0]}–${pg(BK.i)[1]} of ${BK.L.length * 2}`;
  remember();
  mountSpread();
}
function go(t) {
  t = Math.max(-1, Math.min(BK.L.length - 1, t));
  if (BK.anim) { clearTimeout(BK.anim.t); BK.i = BK.anim.to; BK.anim = null; draw(); }
  if (t === BK.i) return;
  Player.stop();
  const reduced = innerWidth <= 760 || S.reduced || matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) { BK.i = t; return draw(); }
  const dir = t > BK.i ? 1 : -1, o = halves(BK.i), n = halves(t), el = $('#book');
  const strip = s => s.replace(/<div class="page (l|r)/, '<div class="page $1');
  if (dir > 0) el.innerHTML = o.l.replace('page l', 'page l') + n.r + `<div class="leaf fwd"><div class="face f">${strip(o.r)}</div><div class="face b">${strip(n.l)}</div></div>`;
  else el.innerHTML = n.l + o.r + `<div class="leaf back"><div class="face f">${strip(o.l)}</div><div class="face b">${strip(n.r)}</div></div>`;
  if (o.wide || o.cover) { /* base left stays readable */ }
  const leaf = $('.leaf', el);
  BK.anim = { to: t };
  requestAnimationFrame(() => requestAnimationFrame(() => { leaf.style.transform = `rotateY(${dir > 0 ? -180 : 180}deg)`; }));
  BK.anim.t = setTimeout(() => { BK.anim = null; BK.i = t; draw(); }, 680);
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#modal').hidden) return closeModal();
  if (!document.body.classList.contains('v-book') || !$('#modal').hidden) return;
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(BK.i + 1); }
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(BK.i - 1); }
  if (e.key === 'Home') go(0);
  if (e.key === ' ' && $('.pbtn')) { e.preventDefault(); $('.pbtn').click(); }
});

function coverHTML(b) {
  const me = meIn(b);
  return `<div class="cover" data-act="next" role="button" tabindex="0" aria-label="Open the book" style="background:linear-gradient(160deg,${b.c || '#5e2c26'},#14100c)">
   <div class="art">${svgScene(b.id === 'b_wong' ? 'factory' : b.id === 'b_lim' ? 'stall' : 'kampung')}</div>
   ${b.zh ? `<div class="zh">${esc(b.zh)}</div>` : ''}<h2>${esc(b.title)}</h2>
   <div class="rule">${b.films.length} people · ${b.films.reduce((a, f) => a + f.ch.length, 0)} stories${me ? ' · you are ' + esc(me.call) : ''}</div>
   <button class="btn amb open" data-act="next">Open the book →</button></div>`;
}

const SPREAD = {
  intro(b, s, i) {
    const ma = b.films.find(f => f.id === 'sample');
    const eldest = people(b)[0];
    const toc = people(b).map(f => {
      const pi = personIdx(f.id), chs = chOf(f), drs = draftsOf(b.id, f.id);
      const head = `<li><button data-act="goto" data-i="${pi}" data-i18n-skip>${esc(f.call)} <span class="zh" style="font-size:14px;color:#80501f">${esc(f.zh || '')}</span></button><span class="dots"></span><span class="pg">${pg(pi)[0]}</span></li>`;
      const subs = (f.id === 'sample' || chs.length > 1 || drs.length) ? chs.map(c => { const ci = chIdx(f.id, c.id); return `<li class="sub"><span class="yr">${esc(yl(c))}</span><button data-act="goto" data-i="${ci}" data-i18n-skip>${esc(c.title)}</button><span class="dots"></span><span class="pg">${pg(ci)[0]}</span></li>`; }).join('') + drs.map(d => { const di = draftIdx(d.id); return `<li class="sub"><span class="yr">${esc(d.y || '')}</span><button data-act="goto" data-i="${di}" data-i18n-skip>${esc(d.title)}</button>${d.status === 'draft' ? '<span class="dr">DRAFT</span>' : ''}<span class="dots"></span><span class="pg">${pg(di)[0]}</span></li>`; }).join('') : '';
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
        <div class="prow"><button class="btn amb" data-act="goto" data-i="1">See the family tree →</button>${ma ? `<button class="btn" data-act="goto" data-i="${personIdx('sample')}">Ah Ma's page</button>` : ''}</div>
        <p class="dim" style="margin-top:26px;font-size:14px">How to read this book: use ‹ › below or the arrow keys to turn pages; tap any name or chapter to jump there. Original words (原文) are always shown exactly as they were said. Translations are supporting copy.</p></div>`,
      r: `<div class="kick">Contents</div><h3>In this book</h3><ul class="toc">
        <li><button data-act="goto" data-i="1">The family tree</button><span class="dots"></span><span class="pg">${pg(1)[0]}</span></li>${toc}
        <li><button data-act="goto" data-i="${BK.L.length - 1}">Add to this book</button><span class="dots"></span><span class="pg">${pg(BK.L.length - 1)[0]}</span></li></ul>`,
    };
  },
  tree(b) {
    const me = meIn(b);
    const card = f => `<button class="pc ${me && me.id === f.id ? 'me-card' : ''}" data-act="person" data-id="${esc(f.id)}" aria-label="${esc(f.call)}, ${esc(f.rel || '')}">${f.user && userOf(f.user) && f.user !== S.cur ? '<span class="lk" title="Has their own user">🔗</span>' : ''}${me && me.id === f.id ? '<span class="me">You</span>' : ''}<div class="face">${face(f)}</div><b>${esc(f.call)}</b>${f.zh ? `<div class="zh">${esc(f.zh)}</div>` : ''}<small>${esc(f.born ? 'b. ' + f.born : '')}${f.ch.length ? ' · ' + f.ch.length + (f.ch.length === 1 ? ' story' : ' stories') : ''}</small></button>`;
    // A real branching tree: each couple's children hang from them as separate branches.
    const BR = ['#c98a3a', '#4f9a86', '#c0607a', '#6f7fc9', '#8f9a3a', '#c9774f'];
    const kids = (a, sp) => b.films.filter(x => x.par && (x.par === a.id || (sp && x.par === sp.id)));
    const placed = new Set();
    const unit = (f, depth, color) => {
      placed.add(f.id);
      const sp = f.sp && pById(b, f.sp); if (sp) placed.add(sp.id);
      const ch = kids(f, sp).filter(x => !placed.has(x.id));
      ch.forEach(x => placed.add(x.id));
      const pair = sp ? `${card(f)}<span class="heart" aria-hidden="true">♥</span>${card(sp)}` : card(f);
      return `<li style="--bc:${color}"><div class="cpl">${pair}</div>${ch.length ? `<ul>${ch.map((x, k) => unit(x, depth + 1, depth === 0 ? BR[k % BR.length] : color)).join('')}</ul>` : ''}</li>`;
    };
    const isRoot = f => !f.par && !(f.sp && pById(b, f.sp)?.par);
    const roots = [];
    for (const f of people(b)) if (isRoot(f) && !roots.some(r => r.id === f.sp)) roots.push(f);
    const trees = roots.filter(r => !placed.has(r.id)).map(r => `<ul class="ftree">${unit(r, 0, '#b9a07a')}</ul>`).join('');
    const loose = b.films.filter(f => !placed.has(f.id));
    return { w: `<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:20px"><div><div class="kick">Family tree</div><h2 style="font-size:34px">${esc(b.title)} ${b.zh ? `<span class="zh" style="color:#9a6327">${esc(b.zh)}</span>` : ''}</h2><p class="dim" style="margin:0">Each child starts a new branch, and their children branch out below them. Tap anyone to turn to their page. 🔗 means they have their own user.</p></div><button class="btn sm" data-act="addPerson">+ Add a family member</button></div>
      <div class="treewrap">${trees}${loose.length ? `<div class="genlab">Not on a branch yet</div><div class="gen">${loose.map(card).join('')}</div>` : ''}</div>` };
  },
  person(b, s) {
    const f = pById(b, s.pid), chs = chOf(f), drs = draftsOf(b.id, f.id), u = f.user && userOf(f.user);
    const me = meIn(b);
    return {
      l: `<div style="display:flex;gap:24px;align-items:center"><div class="portrait">${face(f, true)}</div><div><div class="kick">${esc(f.rel || 'Family')}${me && me.id !== f.id && me.id !== 'me' ? '' : ''}</div><h2 data-i18n-skip style="font-size:46px">${esc(f.call)}</h2>${f.zh ? `<div class="zh" style="font-size:26px;color:#9a6327">${esc(f.zh)}</div>` : ''}</div></div>
        <dl class="facts"><dt>Full name</dt><dd data-i18n-skip>${esc(f.name || '—')}${f.zh ? ' · ' + esc(f.zh) : ''}</dd>
        <dt>Relationship</dt><dd>${esc(f.rel || '—')}${me && f.id !== me.id ? ` <span class="dim">(to ${esc(me.call === 'Jia Hui' || !me.call ? 'Jia Hui' : me.call)})</span>` : ''}</dd>
        <dt>Born</dt><dd>${esc(f.born || 'unknown')}${f.id === 'sample' ? ', Ipoh, Perak' : ''}</dd>
        <dt>Birthplace / home</dt><dd>${esc(f.id === 'sample' ? 'Ipoh, Perak · now Cheras, Kuala Lumpur' : f.place || '—')}</dd>
        <dt>Speaks</dt><dd>${esc(f.lang || '—')}</dd>
        <dt>Chapters</dt><dd>${chs.length}${drs.length ? ` · ${drs.filter(d => d.status === 'draft').length} draft${drs.filter(d => d.status === 'draft').length === 1 ? '' : 's'}` : ''}</dd>
        ${u ? `<dt>User</dt><dd>🔗 ${esc(u.name)}${u.elder ? '<span class="badge">Elderly mode</span>' : ''}</dd>` : ''}</dl>
        <div class="prow"><button class="btn amb" data-act="talk" data-id="${esc(f.id)}">📞 Talk with ${esc(f.call)}</button><button class="btn" data-act="addStory" data-id="${esc(f.id)}">+ Add a story</button><button class="btn sm ghost" data-act="editPerson" data-id="${esc(f.id)}">✎ Edit</button></div>
        ${(f.mem || []).length ? `<div class="yw"><div class="lab" style="font-size:14px;letter-spacing:.12em;text-transform:uppercase;color:#8d4f14;font-weight:600">What the family remembers</div>${f.mem.map(m => `<div class="mem">"${esc(m[1])}" <span class="dim" style="font-family:var(--sans);font-size:14px">· ${esc(m[0])}</span></div>`).join('')}</div>` : ''}
        ${f.id === 'sample' && f.bio ? `<p class="dim" style="font-family:var(--serif);font-size:17px;margin:12px 0 0">${esc(f.bio)}</p>` : ''}
        ${f.id === 'sample' && f.passedDown ? `<div class="yw"><div class="lab">What she has passed down</div>${f.passedDown.map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div>` : ''}
        ${f.id === 'sample' && f.wantToAsk ? `<div class="yw"><div class="lab">Things we still want to ask</div>${f.wantToAsk.map(q => `<div class="mem" style="font-family:var(--serif)">${esc(q)}</div>`).join('')}</div>` : ''}`,
      r: `<div class="kick">${esc(f.call)}'s chapters</div><h3>${chs.length ? 'Contents' : 'No chapters yet'}</h3>
        <ul class="toc">${chs.map((c, k) => { const ci = chIdx(f.id, c.id); return `<li><span class="yr">${esc(yl(c))}</span><button data-act="goto" data-i="${ci}">${k + 1}. ${esc(c.title)}</button>${recFor(c) ? ' <span title="Has a real recording">🎙</span>' : ''}<span class="dots"></span><span class="pg">${pg(ci)[0]}</span></li>`; }).join('')}
        ${drs.map(d => { const di = draftIdx(d.id); return `<li><span class="yr">${esc(d.y || '')}</span><button data-act="goto" data-i="${di}" data-i18n-skip>${esc(d.title)}</button>${d.status === 'draft' ? '<span class="dr">DRAFT</span>' : ''}<span class="dots"></span><span class="pg">${pg(di)[0]}</span></li>`; }).join('')}</ul>
        ${chs.length ? `<div class="prow"><button class="btn amb" data-act="goto" data-i="${chIdx(f.id, chs[0].id)}">Open chapter 1${chs[0].y ? ' · ' + chs[0].y : ''} →</button></div>` : `<p class="dim">Add the first story by talking with ${esc(f.call)} or typing it in.</p>`}
        ${(f.traits || []).length ? `<div class="yw"><div class="lab">In her own way</div>${f.traits.map(t => `<span class="chip"><span class="zh">${esc(t.zh)}</span> ${esc(t.en)}</span>`).join('')}</div>` : ''}`,
    };
  },
  ch(b, s) {
    const f = pById(b, s.pid), c = f.ch.find(x => x.id === s.cid);
    const age = c.y && f.born ? c.y - f.born : null;
    const rec = recFor(c);
    const tr = S.lang === 'ms' ? c.ms : S.lang === 'en' ? c.en : '';
    const clauses = splitClauses(c.o || '');
    const link = c.link && pById(b, c.link.pid);
    const context = window.FamilyHistory?.contexts.find(x => x.id === c.context) || (c.bg ? { id: c.id, year: c.y || 0, date: yl(c), title: 'Historical background', text: c.bg, source: c.bgSource || 'Linked source', url: c.bgUrl || '' } : null);
    const obj = heritageObjOf(c.obj);
    return {
      lc: 'chl',
      l: `<div class="scene">${c.photo ? `<img src="${esc(c.photo)}" alt="Family photo for ${esc(c.title)}">` : svgScene(c.scene)}</div>
        <div class="cap"><div class="kick">${esc(f.call)} · Chapter ${s.n} · ${esc(yl(c))}${age !== null && age >= 0 ? ` · ${age === 0 ? 'the year she was born' : 'age ' + age}` : ''}</div>
        <h2>${esc(c.title)}</h2><div class="where">${esc(c.place || '')}</div>
        ${(c.people || []).length ? `<div style="margin-top:10px">${c.people.map(p => `<span class="chip">${esc(p)}</span>`).join('')}</div>` : ''}</div>`,
      r: `${c.sample ? '<p class="sample-notice">Fictional demo story · Written for the demo, set against documented historical events. The personal account is imagined.</p>' : ''}${context ? `<details class="history-context"${c.bg ? ' data-i18n-skip' : ''}><summary>Historical background and source</summary><p>${esc(context.text)}</p>${context.url ? `<a href="${esc(context.url)}" target="_blank" rel="noopener noreferrer">${esc(context.source)}</a>` : `<span class="dim">${esc(context.source)}</span>`}<p class="dim" style="font-size:13px;margin-top:6px">Verified historical context from a linked source — not part of the family's own account.</p></details>` : ''}<div class="narr"><div class="lab">${rec ? `🎙 ${esc(f.call)}'s own voice · real recording` : 'Narration'}</div>
          ${rec ? `<div class="player"><button class="pbtn" data-act="play" data-cid="${esc(c.id)}" aria-label="Play ${esc(f.call)}'s recording">▶</button><div class="bar" id="wave" data-act="seek">${waveBars(c.o || c.id)}</div><span class="ptime" id="ptime">0:00</span></div>`
              : `<div class="soon"><span class="dotc">🎙</span><span>${c.sample ? 'No audio accompanies this fictional account.' : `Recording coming soon. ${esc(f.call)}'s words are below.`}</span></div>`}</div>
        <div class="yw"><div class="lab">${c.sample ? 'Sample dialogue · 原文' : `原文 · ${esc(f.call)}'s exact words${c.lang ? ' (' + esc(c.lang) + ')' : ''}`}</div>${c.inherited ? '<p class="dim" style="font-size:14px;margin:2px 0">Inherited family memory: this account was passed to her by another family member, not remembered first-hand.</p>' : ''}<div class="orig" id="orig">${clauses.map((t, k) => `<span class="cl" data-k="${k}">${esc(t)}</span>`).join('')}</div>
        ${tr ? `<div class="trans">${esc(tr)}</div>` : ''}</div>
        ${link ? `<p style="margin-top:14px">↪ <button class="lnk" data-act="gotoCh" data-pid="${esc(c.link.pid)}" data-cid="${esc(c.link.cid)}">${esc(c.link.label)}</button></p>` : ''}
        ${relatedMemoriesHTML(b, s.pid, s.cid)}
        ${heritageHTML(obj)}
        ${(c.ask || []).length ? `<div class="yw followq"><div class="lab">A question waiting to be asked</div>${c.ask.slice(0, 2).map(q => `<p style="font-family:var(--serif);font-size:17px;margin:4px 0">${esc(q)}</p>`).join('')}</div>` : ''}
        <div class="prow"><button class="btn sm" data-act="more" data-pid="${esc(f.id)}" data-cid="${esc(c.id)}">More ⋯</button><button class="btn sm" data-act="talkMore" data-pid="${esc(f.id)}" data-cid="${esc(c.id)}">Add more to this story</button><button class="btn sm ghost" data-act="goto" data-i="${personIdx(f.id)}">${esc(f.call)}'s page</button></div>
        <div class="origin"><b>Where this comes from.</b> <span>${rec ? (rec.origin === 'attached' ? `Narration: a recording of ${esc(f.call)} attached by the family.` : `Narration: ${esc(f.call)}'s own recorded voice (${esc(c.id)}), unedited.`) : 'Narration: no recording yet; nothing is read aloud in her place.'}</span> <span>${c.sample ? 'Text: fictional dialogue written for the demo.' : c.src ? `Original text: exact words from ${esc(c.src)}.` : `Original text: as told by ${esc(f.call)}.`}</span> ${tr ? `<span>${S.lang === 'ms' ? 'Malay' : 'English'} translation: supporting copy, not her words.</span>` : ''} ${c.by ? `<span>Added by ${esc(c.by)}.</span>` : ''}${rec ? ' <span class="dim">The highlight follows the recording approximately.</span>' : ''}</div>`,
    };
  },
  draft(b, s) {
    const f = pById(b, s.pid), d = (APP.drafts[b.id] || []).find(x => x.id === s.did);
    if (!d) return { l: '', r: '' };
    const tr = S.lang === 'ms' ? d.ms : S.lang === 'en' ? d.en : '';
    const pub = d.status === 'published';
    return {
      lc: 'chl',
      l: `<div class="scene">${svgScene(d.scene || 'generic')}</div>
        <div class="cap">${pub ? '' : '<span class="draftrib">DRAFT · NOT YET PUBLISHED</span>'}<div class="kick" style="margin-top:10px">${esc(f.call)} · ${pub ? 'New chapter' : 'New page'}${d.y ? ' · ' + esc(d.y) : ''}</div><h2>${esc(d.title)}</h2><div class="where">${esc(d.place || '')}</div>
        <p style="font-size:14px;opacity:.85;margin-top:10px">${d.origin === 'typed' ? 'Typed in by ' + esc(d.by || 'the family') : d.origin === 'rehearsal' ? 'Rehearsal script (not a live recording)' : 'Recorded in a Rooted call'} · <time data-i18n-skip datetime="${new Date(d.created).toISOString()}">${window.I18n ? I18n.formatDate(d.created) : new Date(d.created).toLocaleString()}</time></p></div>`,
      r: `${d.questionText ? `<div class="yw"><div class="lab">A question from the family</div><p>${esc(d.questionText)}</p></div>` : ''}<div class="narr"><div class="lab">${d.audio && d.audio.length ? `🎙 ${esc(f.call)}'s voice · recorded in the call` : 'No recording'}</div>
          ${(d.audio || []).map((a, k) => `<audio controls preload="metadata" src="${esc(a.url)}" aria-label="Recording part ${k + 1}"></audio>`).join('') || `<p class="dim" style="font-size:14px;margin:6px 0 0">${d.origin === 'rehearsal' ? 'This was a rehearsal with scripted text, so there is no recording.' : 'There is no audio for this page.'}</p>`}</div>
        <div class="yw"><div class="lab">原文 · ${esc(f.call)}'s exact words${d.origin === 'call' ? ' (live transcript, unedited)' : ''}</div><div class="orig" style="font-size:19px">${esc(d.original || '—').replace(/\n/g, '<br>')}</div>${tr ? `<div class="trans">${esc(tr)}</div>` : ''}</div>
        ${d.sum ? `<div class="yw"><div class="lab">Story notes · edited prose${d.aiSource && d.aiSource !== 'demo' && d.aiSource !== 'none' ? ' suggested by AI' : ''}</div><p data-i18n-skip style="font-family:var(--serif);font-size:17px;margin:0">${esc(d.sum)}</p></div>` : ''}
        ${(d.transcript || []).length ? `<details style="margin-top:12px"><summary class="dim" style="cursor:pointer">Full call transcript (${d.transcript.length} lines)</summary>${d.transcript.map(m => `<div class="tline ${m.role}"><b>${m.control ? 'Question choice' : m.role === 'me' ? esc(f.call) : 'Rooted'}</b>${esc(m.text)}</div>`).join('')}</details>` : ''}
        <div class="prow">${pub ? '' : `<button class="btn amb sm" data-act="publish" data-id="${esc(d.id)}">Publish to the book</button>`}<button class="btn sm" data-act="editDraft" data-id="${esc(d.id)}">Edit details</button><button class="btn sm ghost" data-act="discard" data-id="${esc(d.id)}">${pub ? 'Remove' : 'Discard draft'}</button></div>
        <div class="origin">${pub ? 'Published by the family.' : 'Only the family sees drafts. Edit or discard before publishing.'} Her recording and exact words are kept together; translations and notes are kept separately.</div>`,
    };
  },
  end(b) {
    return {
      l: `<div class="kick">The end, for now</div><h2>Every family has more stories than it knows.</h2><p style="font-family:var(--serif);font-size:20px;line-height:1.5">Her family can still hear how she told it, in her own words.</p>`,
      r: `<div class="kick">Add to this book</div><h3>Keep it growing</h3><div class="prow" style="flex-direction:column;align-items:flex-start"><button class="btn" data-act="addPerson">+ Add a family member</button>${people(b).slice(0, 4).map(f => `<button class="btn sm" data-act="addStory" data-id="${esc(f.id)}">+ Add a story for ${esc(f.call)}</button>`).join('')}<button class="btn sm ghost" data-act="goto" data-i="0">Back to contents</button></div>`,
    };
  },
};
function splitClauses(t) { return (t.match(/[^，。！？；、,.!?;]+[，。！？；、,.!?;]*\s*/g) || [t]).filter(Boolean); }
function waveBars(seed) {
  let h = hashCode(seed);
  return Array.from({ length: 56 }, () => { h = (h * 1103515245 + 12345) >>> 0; return `<i style="height:${22 + (h % 78)}%"></i>`; }).join('');
}
function mountSpread() { /* hook for future per-spread work */ }

/* ------------------------------------------------------------------ real-audio player (never synthetic) */
const Player = {
  a: null, cid: null, raf: 0,
  async toggle(cid) {
    if (this.a && this.cid === cid) { if (this.a.paused) { await this.a.play().catch(e => toast('Could not play: ' + e.message)); } else this.a.pause(); return this.ui(); }
    this.stop();
    const b = bookById(BK.bid), s = BK.L[BK.i], f = pById(b, s.pid), c = f.ch.find(x => x.id === cid);
    const rec = recFor(c); if (!rec) return;
    const a = new Audio(); a.preload = 'auto';
    const src = rec.sources.find(x => !x.type || a.canPlayType(x.type)) || rec.sources[0];
    a.src = src.src; this.a = a; this.cid = cid;
    a.addEventListener('ended', () => { this.ui(); this.paint(1); });
    a.addEventListener('error', () => { toast('This browser could not play the recording file. Try Chrome or Edge.'); this.stop(); });
    try { await a.play(); } catch (e) { toast('Playback blocked: ' + e.message); }
    this.ui(); this.loop();
  },
  loop() { cancelAnimationFrame(this.raf); const step = () => { if (!this.a) return; const d = this.a.duration || 0; this.paint(d ? this.a.currentTime / d : 0); if (!this.a.paused) this.raf = requestAnimationFrame(step); }; this.raf = requestAnimationFrame(step); },
  paint(p) {
    const bars = $$('#wave i'), n = Math.round(p * bars.length);
    bars.forEach((x, k) => x.classList.toggle('p', k < n));
    const t = $('#ptime'); if (t && this.a) t.textContent = fmt(this.a.currentTime) + ' / ' + fmt(this.a.duration || 0);
    const cl = $$('#orig .cl'); if (!cl.length) return;
    const w = cl.map(x => x.textContent.replace(/\s/g, '').length), tot = w.reduce((a, b) => a + b, 0);
    let acc = 0, cur = -1; const pos = p * tot * 1.03; // tiny lead so the line lights as she starts it
    for (let k = 0; k < w.length; k++) { if (pos >= acc) cur = k; acc += w[k]; }
    if (p >= 1 || !this.a || this.a.ended) cur = -1;
    cl.forEach((x, k) => { x.classList.toggle('now', k === cur && !this.a.paused); x.classList.toggle('done', k < cur || p >= 1); });
  },
  seek(e) { if (!this.a || !this.a.duration) return; const r = e.currentTarget.getBoundingClientRect(); this.a.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * this.a.duration; this.paint(this.a.currentTime / this.a.duration); },
  ui() { const btn = $('.pbtn'); if (btn) btn.textContent = this.a && !this.a.paused ? '❚❚' : '▶'; if (this.a && !this.a.paused) this.loop(); else if (this.a) this.paint(this.a.duration ? this.a.currentTime / this.a.duration : 0); },
  stop() { if (this.a) { this.a.pause(); this.a.src = ''; } this.a = null; this.cid = null; cancelAnimationFrame(this.raf); },
};
const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

/* ------------------------------------------------------------------ elderly mode */
function elderPerson(b) {
  const u = U();
  if (u.elder) { const f = b.films.find(x => x.user === u.id); if (f) return f; }
  return b.films.find(f => f.user && userOf(f.user)?.elder) || null;
}
function toggleElder() {
  S.elder = !S.elder; save();
  document.body.classList.toggle('elder', S.elder);
  if (S.elder) {
    const b = bookById(S.book) || S.books[0];
    const f = elderPerson(b);
    nav(f ? `#/elder/${b.id}/${f.id}` : `#/elder/${b.id}`);
    toast('Elderly mode on: bigger buttons, fewer choices');
  } else {
    const h = location.hash.split('/');
    if (h[1] === 'elder') { const b = bookById(h[2]); nav(b ? `#/book/${b.id}` : '#/shelf'); } else route();
    toast('Elderly mode off');
  }
}
async function showElder(bid, pid) {
  const b = bookById(bid) || S.books[0];
  setView('elder');
  S.book = b.id;
  const f = pid && pById(b, pid);
  if (!f) {
    const elders = people(b).filter(x => (x.gen ?? 0) <= -1).slice(0, 4);
    $('#vElder').innerHTML = `<div class="elderwrap"><h1>谁要讲故事？ <span class="dim" style="font-size:.5em">Who is telling a story?</span></h1><div class="epick">${elders.map(x => `<button data-act="elderPick" data-b="${esc(b.id)}" data-id="${esc(x.id)}"><div class="portrait">${face(x)}</div><div style="font-family:var(--serif);font-size:30px">${esc(x.call)}</div><div class="zh" style="color:var(--amb);font-size:20px">${esc(x.zh || '')}</div></button>`).join('')}</div>
      <div class="esub" style="margin-top:30px"><button class="btn" data-act="elderOff">退出 · Exit elderly mode</button></div></div>`;
    return;
  }
  let last = null;
  try { const ss = await api(`/api/sessions?book=${encodeURIComponent(b.id)}&person=${encodeURIComponent(f.id)}`); last = ss.find(s => s.status === 'unfinished' || s.status === 'active'); } catch {}
  const lastMe = last && [...last.messages].reverse().find(m => m.role === 'me');
  const chs = chOf(f);
  $('#vElder').innerHTML = `<div class="elderwrap">
    <div class="portrait">${face(f)}</div>
    <h1 data-i18n-skip>${esc(f.call)} <span class="zh">${esc(f.zh || '')}</span></h1>
    <p class="dim" style="font-size:20px;margin:0">${esc(b.title)} · ${chs.length} 个故事 stories</p>
    <div class="ebtns">
      <button class="ebig prim" data-act="elderContinue" data-b="${esc(b.id)}" data-id="${esc(f.id)}" ${last ? '' : 'disabled style="opacity:.5"'}><span class="zh">继续上次的故事</span><small>Continue last story</small>${lastMe ? `<span class="mem2 zh">上次讲到：「${esc(lastMe.text.slice(-22))}」</span>` : '<span class="mem2">没有未讲完的故事</span>'}</button>
      <button class="ebig" data-act="elderNew" data-b="${esc(b.id)}" data-id="${esc(f.id)}"><span class="zh">讲一个新故事</span><small>Tell a new story</small></button>
    </div>
    <div class="esub"><button class="btn" data-act="elderListen" data-b="${esc(b.id)}" data-id="${esc(f.id)}">📖 听我的故事 · My stories</button><button class="btn" data-act="elderOff">退出 · Exit elderly mode</button></div></div>`;
}

/* ------------------------------------------------------------------ modals: users, settings, people, stories */
function usersModal() {
  openModal(`<div class="kick">Who's using Rooted?</div><h2>Switch user</h2>
   <p class="lead">Each person in a family book can be linked to one user. Switching changes whose books you see and what "you" means in each tree.</p>
   ${S.users.map(u => { const bs = S.books.filter(b => b.films.some(f => f.user === u.id)); const by = u.by && userOf(u.by); return `<div class="urow"><div class="av">${esc(u.name[0])}</div><div class="nm"><b>${esc(u.name)}</b>${u.elder ? ' <span class="chip" style="margin:0 0 0 6px">Elderly mode</span>' : ''}<small>${bs.length ? 'In ' + bs.map(b => esc(b.title)).join(', ') : 'Not in a book yet'}${by ? ' · created by ' + esc(by.name) : ''}</small></div>${u.id === S.cur ? '<span class="chip">Using now</span>' : `<button class="btn sm" data-act="switchUser" data-id="${esc(u.id)}">Switch</button>`}</div>`; }).join('')}
   <p class="lead" style="font-size:14px;margin-top:16px">Sample users, made up for the demo.</p>`);
}
function switchUser(id) {
  const u = userOf(id); if (!u) return;
  S.cur = id; S.elder = !!u.elder; save(); closeModal();
  toast('Now using Rooted as ' + u.name);
  if (u.elder) { const b = S.books.find(x => x.films.some(f => f.user === id)); const f = b && b.films.find(x => x.user === id); return nav(b ? `#/elder/${b.id}/${f.id}` : '#/shelf'); }
  nav('#/shelf'); route();
}
function settingsModal() {
  const c = APP.config || {};
  openModal(`<div class="kick">Settings</div><h2>Rooted settings</h2>
   <div class="urow"><div class="nm"><b style="font-size:18px">Reduce motion</b><small>Turn pages instantly instead of animating them.</small></div><button class="btn sm ${S.reduced ? 'on' : ''}" data-act="toggleReduced">${S.reduced ? 'On' : 'Off'}</button></div>
   <div class="urow"><div class="nm"><b style="font-size:18px">Conversation AI</b><small>${c.live ? `Live: ${esc(c.provider)} · ${esc(c.model)}` : '<span style="color:#ffcf8a">Demo fallback: no API key on the server, replies are scripted and labelled as demo.</span>'}${c.missingKey ? ' · ' + esc(c.missingKey) + ' is missing' : ''}</small></div></div>
   <div class="urow"><div class="nm"><b style="font-size:18px">Live transcript</b><small>${c.stt === 'elevenlabs' ? 'ElevenLabs Scribe realtime (streams interim text as she speaks).' : 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window ? 'Available in this browser (Web Speech API, streams interim text as she speaks).' : '<span style="color:#ffcf8a">Not available in this browser. Use Chrome or Edge on a laptop; typing still works.</span>'}</small></div></div>
   <div class="urow"><div class="nm"><b style="font-size:18px">Companion voice</b><small>${c.tts === 'ilmu' ? 'ILMU text-to-speech (a separate Malaysian computer voice).' : c.tts === 'elevenlabs' ? 'ElevenLabs text-to-speech (a separate computer voice).' : c.tts === 'openai' ? 'OpenAI text-to-speech (a separate computer voice).' : 'This laptop\'s built-in computer voice.'} Never Ah Ma's voice.</small></div></div>
   <div class="urow"><div class="nm"><b style="font-size:18px">Restore default settings</b><small>Turns off Elderly mode and Reduce motion, sets the translation back to English, switches back to Jia Hui and forgets saved reading places. Books, stories and drafts are kept.</small></div><button class="btn sm" data-act="resetSettings">Restore defaults</button></div>
   <div class="urow"><div class="nm"><b style="font-size:18px">Reset demo</b><small>Clears this browser's book changes, saved drafts, call sessions and call recordings, and restores the sample family.</small></div><button class="btn sm" data-act="resetDemo">Reset demo</button></div>`);
}
const RELS = [['Grandmother', -2], ['Grandfather', -2], ['Great-grandmother', -3], ['Great-grandfather', -3], ['Mother', -1], ['Father', -1], ['Aunt', -1], ['Uncle', -1], ['Sibling', 0], ['Cousin', 0], ['Spouse', 0], ['Child', 1], ['Other', 0]];
function personForm(b, f) {
  const opts = (sel) => `<option value="">—</option>` + b.films.filter(x => !f || x.id !== f.id).map(x => `<option value="${esc(x.id)}" ${sel === x.id ? 'selected' : ''}>${esc(x.call)}</option>`).join('');
  return `<div class="mrow" style="grid-template-columns:1fr 1fr 1fr"><label class="field"><span>What the family calls them</span><input name="call" required value="${esc(f?.call || '')}" placeholder="e.g. Ah Ma"></label><label class="field"><span>Full name</span><input name="name" value="${esc(f?.name || '')}" placeholder="e.g. Tan Siew Lan"></label><label class="field"><span>Chinese name (optional)</span><input name="zh" value="${esc(f?.zh || '')}" placeholder="陈秀兰"></label></div>
   <div class="mrow" style="grid-template-columns:1fr .6fr 1fr"><label class="field"><span>Relationship (to you)</span><select name="rel">${RELS.map(r => `<option ${f?.rel === r[0] ? 'selected' : ''}>${r[0]}</option>`).join('')}${f && !RELS.some(r => r[0] === f.rel) ? `<option selected>${esc(f.rel)}</option>` : ''}</select></label><label class="field"><span>Born</span><input name="born" inputmode="numeric" value="${esc(f?.born || '')}" placeholder="1945"></label><label class="field"><span>Birthplace / home</span><input name="place" value="${esc(f?.place || '')}" placeholder="Ipoh"></label></div>
   <div class="mrow" style="grid-template-columns:1fr 1fr 1fr"><label class="field"><span>Child of</span><select name="par">${opts(f?.par)}</select></label><label class="field"><span>Married to</span><select name="sp">${opts(f?.sp)}</select></label><label class="field"><span>Languages</span><input name="lang" value="${esc(f?.lang || '')}" placeholder="Hokkien, Malay"></label></div>
   ${f ? `<label class="field"><span>Portrait photo (optional, stays in this browser)</span><input type="file" name="photo" accept="image/*"></label>` : ''}`;
}
function readPersonForm(form, b, f) {
  const fd = new FormData(form), g = k => String(fd.get(k) || '').trim();
  const rel = g('rel'), gen = (RELS.find(r => r[0] === rel) || ['', f?.gen ?? 0])[1];
  const x = f || P('p_' + Math.random().toString(36).slice(2, 8), '', '', '', null, '', '', 0);
  Object.assign(x, { call: g('call'), name: g('name') || g('call'), zh: g('zh'), rel, gen: rel === 'Other' || rel === 'Spouse' ? (f?.gen ?? 0) : gen, born: Number(g('born')) || null, place: g('place'), lang: g('lang'), par: g('par') || undefined });
  const sp = g('sp');
  if (sp !== (x.sp || '')) { const old = x.sp && pById(b, x.sp); if (old && old.sp === x.id) old.sp = ''; x.sp = sp; const n = sp && pById(b, sp); if (n) { n.sp = x.id; if (rel === 'Spouse') x.gen = n.gen; } }
  return x;
}
function addPersonModal() {
  const b = bookById(BK.bid);
  openModal(`<div class="kick">${esc(b.title)}</div><h2>Add a family member</h2><p class="lead">They get their own page in the book.</p><form id="pf">${personForm(b)}<div class="rbtns"><button class="btn amb" type="submit">Add to the book</button></div></form>`, el => {
    $('#pf', el).onsubmit = e => { e.preventDefault(); const x = readPersonForm(e.target, b); if (!x.call) return; b.films.push(x); save(); closeModal(); BK.L = spreads(b); toast(x.call + ' added'); go(personIdx(x.id)); };
  });
}
function editPersonModal(pid) {
  const b = bookById(BK.bid), f = pById(b, pid);
  openModal(`<div class="kick">${esc(b.title)}</div><h2>Edit ${esc(f.call)}</h2><form id="pf">${personForm(b, f)}<div class="rbtns"><button class="btn amb" type="submit">Save</button>${f.user === S.cur ? '' : '<button class="btn ghost" type="button" id="rmP">Remove from book</button>'}</div></form>`, el => {
    $('#pf', el).onsubmit = async e => {
      e.preventDefault(); readPersonForm(e.target, b, f);
      const file = e.target.photo?.files?.[0]; if (file) { f.photo = await shrinkImage(file, 500); delete f.photoCss; }
      save(); closeModal(); BK.L = spreads(b); draw(); toast('Saved');
    };
    const rm = $('#rmP', el); if (rm) rm.onclick = () => confirm2(rm, 'Tap again to remove', () => { b.films = b.films.filter(x => x.id !== pid); b.films.forEach(x => { if (x.sp === pid) x.sp = ''; if (x.par === pid) x.par = undefined; }); save(); closeModal(); BK.L = spreads(b); go(1); });
  });
}
function addStoryModal(pid) {
  const b = bookById(BK.bid), f = pById(b, pid);
  openModal(`<div class="kick">${esc(f.call)}'s page</div><h2>Add a story</h2>
   <div class="ebtns" style="margin:16px 0"><button class="ebig prim" data-act="talk" data-id="${esc(pid)}" style="min-height:130px"><span style="font-size:30px">📞</span><b style="font-size:22px;color:#1b140c">Talk it through</b><small>A voice call with live transcript. Saved as a draft page.</small></button>
   <button class="ebig" id="typeIt" style="min-height:130px"><span style="font-size:30px">✍️</span><b style="font-size:22px">Type it in</b><small>Write down a story you already know.</small></button></div>
   <form id="sf" hidden><div class="mrow" style="grid-template-columns:.5fr 1.5fr 1fr"><label class="field"><span>Year</span><input name="y" inputmode="numeric" placeholder="1962"></label><label class="field"><span>Title</span><input name="title" required placeholder="Kuih at the morning market"></label><label class="field"><span>Place</span><input name="place" placeholder="Pasar Besar Ipoh"></label></div>
   <label class="field"><span>${esc(f.call)}'s own words (原文), exactly as said</span><textarea name="original" required placeholder="天还没亮就起身做 kuih…"></textarea></label>
   <label class="field"><span>English translation (optional, kept separately)</span><textarea name="en"></textarea></label>
   <label class="field"><span>Scene</span><select name="scene">${SCENES.map(k => `<option value="${k}">${SCENE_LBL[k]}</option>`).join('')}</select></label>
   ${window.TopicGuide ? TopicGuide.choices() : ''}<div class="rbtns"><button class="btn amb" type="submit">Save as a draft page</button></div></form>`, el => {
    $('#typeIt', el).onclick = () => { $('#sf', el).hidden = false; $('#sf input', el).focus(); };
    $('#sf', el).onsubmit = async e => {
      e.preventDefault(); const fd = new FormData(e.target), g = k => String(fd.get(k) || '').trim();
      const d = await api('/api/drafts', { method: 'POST', body: { book: b.id, person: pid, title: g('title'), y: g('y'), place: g('place'), original: g('original'), en: g('en'), scene: g('scene'), origin: 'typed', topicIds: fd.getAll('topicIds'), by: U().name } });
      closeModal(); await loadDrafts(b.id); BK.L = spreads(b); toast('Saved as a draft page'); go(draftIdx(d.id));
    };
  });
}
function moreModal(pid, cid) {
  const b = bookById(BK.bid), f = pById(b, pid), c = f.ch.find(x => x.id === cid), n = chOf(f).findIndex(x => x.id === cid) + 1;
  const locked = !!c.src;
  openModal(`<div class="kick">Chapter ${n} · ${esc(yl(c))}</div><h2>${esc(c.title)}</h2><p class="dim">${esc(c.place || '')}</p>
   ${c.sum ? `<p data-i18n-skip style="font-family:var(--serif);font-size:20px;border-left:2px solid var(--amb);padding-left:14px">${esc(c.sum)}</p><p class="dim" style="font-size:14px">Story notes: edited prose written by the family, not ${esc(f.call)}'s words.</p>` : ''}
   ${(c.people || []).length ? `<div class="kick" style="margin-top:16px">People in this chapter</div><div style="margin-top:8px">${c.people.map(p => `<span class="chip">${esc(p)}</span>`).join('')}</div>` : ''}
   ${(c.ask || []).length ? `<div class="kick" style="margin-top:16px">Ask ${esc(f.call)} next time</div>${c.ask.map(q => `<p style="font-family:var(--serif);font-size:19px;border-left:2px solid var(--amb);padding-left:12px;margin:8px 0">${esc(q)}</p>`).join('')}` : ''}
   <div class="rbtns"><button class="btn" data-act="talkMore" data-pid="${esc(pid)}" data-cid="${esc(cid)}">Add more to this story</button></div>
   <div class="kick" style="margin-top:24px">Edit this chapter</div>
   <form id="cf"><div class="mrow" style="grid-template-columns:.5fr 1.5fr 1fr"><label class="field"><span>Year</span><input name="y" value="${esc(c.today ? '' : c.y || '')}" ${c.today ? 'placeholder="Today"' : ''}></label><label class="field"><span>Title</span><input name="title" value="${esc(c.title)}"></label><label class="field"><span>Place</span><input name="place" value="${esc(c.place || '')}"></label></div>
   <label class="field"><span>Story notes (edited prose)</span><textarea name="sum">${esc(c.sum || '')}</textarea></label>
   <label class="field"><span>原文 · exact words${locked ? ' (locked: comes from ' + esc(c.src) + ', edit that file to change it)' : ''}</span><textarea name="o" ${locked ? 'readonly' : ''}>${esc(c.o || '')}</textarea></label>
   <label class="field"><span>English translation</span><textarea name="en">${esc(c.en || '')}</textarea></label>
   ${window.TopicGuide ? TopicGuide.choices(TopicGuide.tagsFor(c)) : ''}<div class="rbtns"><button class="btn amb" type="submit">Save changes</button></div></form>
   <div class="kick" style="margin-top:24px">${esc(f.call)}'s real voice</div><p class="lead" style="font-size:14px">${recFor(c) ? 'This chapter already plays a real recording. You can replace it with another real recording.' : 'Attach a real recording of ' + esc(f.call) + ' telling this story (for example a WhatsApp voice note). It will be labelled as attached by the family.'}</p>
   <label class="btn" style="display:inline-block">Attach recording<input type="file" accept="audio/*,video/mp4" id="recUp" hidden></label>
   <div class="kick" style="margin-top:24px">A real photo</div><p class="lead" style="font-size:14px">Replace the drawn scene with a photo from the family album (kept in this browser).</p>
   <div class="rbtns" style="justify-content:space-between"><label class="btn" style="display:inline-block">Choose photo<input type="file" accept="image/*" id="phUp" hidden></label><button class="btn ghost" id="rmC">Remove chapter</button></div>`, el => {
    $('#cf', el).onsubmit = e => {
      e.preventDefault(); const fd = new FormData(e.target), g = k => String(fd.get(k) || '').trim();
      const y = Number(g('y')); if (y) { c.y = y; c.today = false; }
      c.title = g('title') || c.title; c.place = g('place'); c.sum = g('sum'); c.en = g('en'); if (!locked) c.o = g('o'); c.edited = true; c.topicIds = fd.getAll('topicIds');
      save(); closeModal(); BK.L = spreads(b); go(chIdx(pid, cid)); draw(); toast('Chapter saved');
    };
    $('#recUp', el).onchange = async e => {
      const file = e.target.files[0]; if (!file) return;
      const ext = (file.name.split('.').pop() || 'm4a').toLowerCase();
      const r = await fetch('/api/upload?ext=' + encodeURIComponent(ext), { method: 'POST', body: file }).then(r => r.json());
      c.rec = r.url; save(); closeModal(); draw(); toast('Recording attached');
    };
    $('#phUp', el).onchange = async e => { const file = e.target.files[0]; if (!file) return; c.photo = await shrinkImage(file); save(); closeModal(); draw(); toast('Photo added'); };
    const rm = $('#rmC', el); rm.onclick = () => confirm2(rm, 'Tap again to remove', () => { f.ch = f.ch.filter(x => x.id !== cid); save(); closeModal(); BK.L = spreads(b); go(personIdx(pid)); });
  });
}
function editDraftModal(did) {
  const b = bookById(BK.bid), d = APP.drafts[b.id].find(x => x.id === did);
  openModal(`<div class="kick">Draft page</div><h2>Edit details</h2>
   <form id="df"><div class="mrow" style="grid-template-columns:.5fr 1.5fr 1fr"><label class="field"><span>Year</span><input name="y" value="${esc(d.y || '')}"></label><label class="field"><span>Title</span><input name="title" value="${esc(d.title)}"></label><label class="field"><span>Place</span><input name="place" value="${esc(d.place || '')}"></label></div>
   <label class="field"><span>Story notes (edited prose)</span><textarea name="sum">${esc(d.sum || '')}</textarea></label>
   <label class="field"><span>English translation</span><textarea name="en">${esc(d.en || '')}</textarea></label>
   <label class="field"><span>原文 · fix speech-recognition mistakes only (keep her words)</span><textarea name="original">${esc(d.original || '')}</textarea></label>
   <label class="field"><span>Scene</span><select name="scene">${SCENES.map(k => `<option value="${k}" ${d.scene === k ? 'selected' : ''}>${SCENE_LBL[k]}</option>`).join('')}</select></label>
   ${window.TopicGuide ? TopicGuide.choices(d.topicIds) : ''}<div class="rbtns"><button class="btn amb" type="submit">Save</button></div></form>`, el => {
    $('#df', el).onsubmit = async e => {
      e.preventDefault(); const fd = new FormData(e.target), body = Object.fromEntries(fd.entries()); body.y = Number(body.y) || null; body.topicIds = fd.getAll('topicIds');
      await api('/api/drafts/' + did, { method: 'PUT', body }); await loadDrafts(b.id); closeModal(); BK.L = spreads(b); go(draftIdx(did)); draw(); toast('Draft updated');
    };
  });
}

/* ------------------------------------------------------------------ start your family */
function startFamilyModal() {
  const u = U();
  const row = (k) => `<div class="mrow" data-row="${k}"><label class="field"><span>Called</span><input name="call${k}" placeholder="${['Ah Ma', 'Papa', 'Mama'][k] || ''}"></label><label class="field"><span>Full name</span><input name="name${k}" placeholder="optional"></label><label class="field"><span>Relationship to you</span><select name="rel${k}">${RELS.map(r => `<option ${r[0] === (['Grandmother', 'Father', 'Mother'][k] || 'Aunt') ? 'selected' : ''}>${r[0]}</option>`).join('')}</select></label><label class="field"><span>Born</span><input name="born${k}" placeholder="year"></label><span></span></div>`;
  openModal(`<div class="kick">Start your family</div><h2>Tell me who's in your family</h2>
   <form id="ff"><div class="mrow" style="grid-template-columns:1fr 1fr 1fr"><label class="field"><span>Family name</span><input name="title" required placeholder="The Tan family"></label><label class="field"><span>Chinese name (optional)</span><input name="zh" placeholder="陈家"></label><label class="field"><span>Your name</span><input name="me" required value="${esc(u.name)}"></label></div>
   <div class="kick" style="margin-top:14px">Family members</div><div id="rows">${row(0)}${row(1)}${row(2)}</div><button type="button" class="btn sm" id="addRow">+ Another person</button>
   <div class="kick" style="margin-top:20px">A first story (optional)</div>
   <div class="mrow" style="grid-template-columns:1fr .5fr 1.4fr 1fr"><label class="field"><span>Whose story</span><select name="who" id="who"></select></label><label class="field"><span>Year</span><input name="sy" placeholder="1975"></label><label class="field"><span>Title</span><input name="st" placeholder="The first bicycle"></label><label class="field"><span>Place</span><input name="sp"></label></div>
   <label class="field"><span>Their words, exactly as said</span><textarea name="so"></textarea></label>
   <div class="rbtns"><button class="btn amb" type="submit">Create our family book →</button></div></form>`, el => {
    let n = 3;
    const fillWho = () => { const f = $('#ff', el), cur = f.who.value; f.who.innerHTML = `<option value="me">${esc(f.me.value || 'Me')}</option>` + $$('[data-row]', el).map(r => { const k = r.dataset.row, v = f['call' + k].value.trim(); return v ? `<option value="${k}" ${cur === k ? 'selected' : ''}>${esc(v)}</option>` : ''; }).join(''); };
    $('#addRow', el).onclick = () => { $('#rows', el).insertAdjacentHTML('beforeend', row(n++)); };
    el.addEventListener('input', e => { if (/^call|^me$/.test(e.target.name)) fillWho(); });
    fillWho();
    $('#ff', el).onsubmit = e => {
      e.preventDefault(); const f = e.target, g = k => String(f[k]?.value || '').trim();
      const id = 'b_' + Math.random().toString(36).slice(2, 8);
      const me = P('me', g('me'), g('me'), '', null, '', 'You', 0, { user: S.cur });
      const films = [me], byRow = {};
      for (const r of $$('[data-row]', el)) {
        const k = r.dataset.row, call = g('call' + k); if (!call) continue;
        const rel = g('rel' + k), gen = (RELS.find(x => x[0] === rel) || ['', 0])[1];
        const x = P('p' + k, call, g('name' + k) || call, '', Number(g('born' + k)) || null, '', rel, gen); films.push(x); byRow[k] = x;
      }
      const find = (...rels) => films.find(x => rels.includes(x.rel));
      const dad = find('Father'), mum = find('Mother'), gma = find('Grandmother'), gpa = find('Grandfather');
      if (dad && mum) { dad.sp = mum.id; mum.sp = dad.id; }
      if (gma && gpa) { gma.sp = gpa.id; gpa.sp = gma.id; }
      const parent = dad || mum; if (parent) { me.par = parent.id; films.filter(x => x.rel === 'Sibling').forEach(x => x.par = parent.id); }
      const gp = gma || gpa; if (gp) films.filter(x => ['Father', 'Aunt', 'Uncle'].includes(x.rel) || (x.rel === 'Mother' && !dad)).forEach(x => x.par = gp.id);
      films.filter(x => x.rel === 'Child').forEach(x => x.par = me.id);
      const who = g('who'), owner = who === 'me' ? me : byRow[who];
      if (owner && g('st') && g('so')) owner.ch.push({ id: 'c' + Date.now(), y: Number(g('sy')) || null, title: g('st'), place: g('sp'), scene: 'generic', o: g('so'), en: '', ms: '', sum: '', people: [], ask: [], by: g('me') });
      S.books.push({ id, title: g('title'), zh: g('zh'), c: BOOKC[S.books.length % 5], films, intro: '' });
      S.landed = true; save(); closeModal(); toast('Your family book is ready');
      nav(`#/book/${id}/-1`);
    };
  });
}

/* ------------------------------------------------------------------ actions */
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-act]'); if (!t) return;
  const a = t.dataset.act, id = t.dataset.id;
  if (t.tagName === 'A') e.preventDefault();
  switch (a) {
    case 'sample': S.landed = true; save(); return nav('#/shelf');
    case 'startFamily': return startFamilyModal();
    case 'openBook': return nav(`#/book/${id}`);
    case 'next': return go(BK.i + 1);
    case 'prev': return go(BK.i - 1);
    case 'goto': closeModal(); return go(Number(t.dataset.i));
    case 'person': return go(personIdx(id));
    case 'gotoCh': return go(chIdx(t.dataset.pid, t.dataset.cid));
    case 'play': return Player.toggle(t.dataset.cid);
    case 'seek': return Player.seek({ currentTarget: t, clientX: e.clientX });
    case 'more': return moreModal(t.dataset.pid, t.dataset.cid);
    case 'addPerson': return addPersonModal();
    case 'editPerson': return editPersonModal(id);
    case 'addStory': return addStoryModal(id);
    case 'editDraft': return editDraftModal(id);
    case 'talk': closeModal(); return talkChoice(BK.bid || S.book, id);
    case 'talkMore': { closeModal(); const b = bookById(BK.bid), f = pById(b, t.dataset.pid), c = f.ch.find(x => x.id === t.dataset.cid); return window.Call.startNew(b.id, f.id, { topic: `${yl(c)} · ${c.title}`, about: c }); }
    case 'publish': {
      t.disabled = true;
      try {
        await api('/api/drafts/' + id, { method: 'PUT', body: { status: 'published' } });
        await loadDrafts(BK.bid);
        BK.L = spreads(bookById(BK.bid)); draw();
        toast('Published to the family book');
      } catch (error) { toast(error.message); t.disabled = false; }
      return;
    }
    case 'discard': return confirm2(t, 'Tap again to discard', async () => { await api('/api/drafts/' + id, { method: 'DELETE' }); await loadDrafts(BK.bid); const pid = BK.L[BK.i].pid; BK.L = spreads(bookById(BK.bid)); BK.i = Math.min(personIdx(pid), BK.L.length - 1); draw(); toast('Draft discarded'); });
    case 'switchUser': return switchUser(id);
    case 'toggleReduced': S.reduced = !S.reduced; save(); document.body.classList.toggle('reduced', S.reduced); return settingsModal();
    case 'resetSettings': return confirm2(t, 'Tap again to restore defaults', () => { const d = freshState(); Object.assign(S, { elder: d.elder, lang: d.lang, reduced: d.reduced, cur: d.cur, pos: {}, book: d.book }); save(); closeModal(); toast('Settings restored to default'); nav('#/shelf'); route(); });
    case 'resetDemo': return confirm2(t, 'Tap again to reset everything', async () => {
      t.disabled = true; t.textContent = 'Resetting…';
      try { Player.stop(); } catch {} try { speechSynthesis.cancel(); } catch {}
      try { window.Call && window.Call.hangup && await window.Call.hangup(true); } catch {} // let a live call finish writing first
      RESETTING = true;
      try { await fetch('/api/reset', { method: 'POST' }); } catch {}
      clearBrowserState();
      location.replace('/'); // a clean address: no hash or query, so nothing re-saves the old place
    });
    case 'elderPick': return nav(`#/elder/${t.dataset.b}/${id}`);
    case 'elderNew': return window.Call.startNew(t.dataset.b, id, {});
    case 'elderContinue': return window.Call.startContinue(t.dataset.b, id);
    case 'elderListen': { const b = bookById(t.dataset.b); S.book = b.id; BK.bid = b.id; BK.L = spreads(b); const f = pById(b, id); const first = chOf(f)[0]; return nav(`#/book/${b.id}/${first ? chIdx(id, first.id) : personIdx(id)}`); }
    case 'elderOff': return toggleElder();
  }
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('cover')) { e.preventDefault(); go(BK.i + 1); } });
async function talkChoice(bid, pid) {
  const b = bookById(bid), f = pById(b, pid);
  let last = null;
  try { const ss = await api(`/api/sessions?book=${encodeURIComponent(bid)}&person=${encodeURIComponent(pid)}`); last = ss.find(s => s.status === 'unfinished' || s.status === 'active'); } catch {}
  const lastMe = last && [...last.messages].reverse().find(m => m.role === 'me');
  openModal(`<div class="kick">Talk with ${esc(f.call)}</div><h2>Which story?</h2><p class="lead">Pass the laptop to ${esc(f.call)}, or sit together. Recording starts only when you press Start call.</p>
   <div class="ebtns"><button class="ebig prim" data-act="cContinue" ${last ? '' : 'disabled style="opacity:.5"'}><span class="zh">继续上次的故事</span><small>Continue last story</small>${lastMe ? `<span class="mem2 zh">上次讲到：「${esc(lastMe.text.slice(-22))}」</span>` : '<span class="mem2">Nothing unfinished</span>'}</button>
   <button class="ebig" data-act="cNew"><span class="zh">讲一个新故事</span><small>Tell a new story</small></button></div>`, el => {
    el.addEventListener('click', ev => { const x = ev.target.closest('[data-act]'); if (!x) return; if (x.dataset.act === 'cContinue') { closeModal(); window.Call.startContinue(bid, pid); } if (x.dataset.act === 'cNew') { closeModal(); window.Call.startNew(bid, pid, {}); } });
  });
}

/* top bar */
$('#tBrand').onclick = () => nav(S.landed ? '#/shelf' : '#/');
$('#tBack').onclick = () => nav('#/shelf');
$('#tElder').onclick = toggleElder;
$('#tUser').onclick = usersModal;
$('#tGear').onclick = settingsModal;
const syncHeaderSpace = () => {
  const header = $('#top');
  const height = !header.hidden && getComputedStyle(header).position === 'fixed' ? header.getBoundingClientRect().height : 0;
  document.documentElement.style.setProperty('--header-space', height + 'px');
};
new ResizeObserver(syncHeaderSpace).observe($('#top'));
window.addEventListener('resize', syncHeaderSpace);

if ($('#tDiscover')) $('#tDiscover').onclick = () => nav('#/discover/' + S.book);
if ($('#tQuestions')) $('#tQuestions').onclick = () => nav('#/questions/' + S.book);
if ($('#tTimeline')) $('#tTimeline').onclick = () => nav('#/timeline/' + S.book);
$('#tLang').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.lang = b.dataset.l; save(); $$('#tLang button').forEach(x => x.classList.toggle('on', x === b)); if (document.body.classList.contains('v-book')) { const playing = Player.a && !Player.a.paused; if (!playing) draw(); else toast('Translation will switch when the recording stops'); } };

function updatePill() {
  const p = $('#pill');
  const onCall = /^#\/(call|review)\//.test(location.hash);
  if (S.activeCall && !onCall) { p.hidden = false; p.innerHTML = `● A call with ${esc(S.activeCall.name || 'family')} is paused. <u>Return to it</u>`; p.onclick = () => nav('#/call/' + S.activeCall.id); }
  else p.hidden = true;
}

/* ------------------------------------------------------------------ boot */
window.Rooted = { S: () => S, save, api, APP, nav, route, toast, bookById, pById, chOf, spreads, BK, loadDrafts, draftIdx, face, esc, $, $$, openModal, closeModal, confirm2, updatePill, setView, U, yl, fmt };
(async function boot() {
  if (RESET_P) await RESET_P;
  const [cfg, man, sc] = await Promise.all([api('/api/config').catch(() => null), api('/api/manifest').catch(() => ({})), api('/api/scripts').catch(() => null)]);
  APP.config = cfg; APP.manifest = man || {}; APP.scripts = sc;
  window.FamilyHistory?.install(S);
  if (!S.ahMaCondensedVersion && bookById('b_lim')) await loadDrafts('b_lim');
  applyScripts(); save();
  route();
})();
