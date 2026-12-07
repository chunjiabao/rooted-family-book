/* Modal bodies — ports of app.js modals: users, settings, person add/edit,
   add story (typed), chapter "more", edit draft, start-family form, talk choice. */
import { useState } from 'react';
import { api, authFetch } from './api';
import {
  APP, BOOKC, RELS, esc, makePerson, pById, save, shrinkImage,
  spreads, state, U, userOf,
} from './store';
import { SCENES, SCENE_LBL } from '../data/demoData';
import { loadDrafts } from './drafts';
import { TopicChoices } from '../components/TopicChoices';
import { startContinueCall, startNewCall } from '../components/CallView';
import { useUi } from './ui';
import type { Book, Person } from '../types';

/* ------------------------------------------------------------------ users */
export function usersModal(openModal: (b: React.ReactNode, label?: string) => void) {
  const S = state();
  openModal((
    <div>
      <div className="kick">Who's using Rooted?</div>
      <h2>Switch user</h2>
      <p className="lead">Each person in a family book can be linked to one user. Switching changes whose books you see and what "you" means in each tree.</p>
      {S.users.map(u => {
        const bs = S.books.filter(b => b.films.some(f => f.user === u.id));
        const by = u.by && userOf(u.by);
        return (
          <div className="urow" key={u.id}>
            <div className="av">{esc(u.name[0])}</div>
            <div className="nm"><b>{esc(u.name)}</b>{u.elder ? <span className="chip">Elderly mode</span> : null}<small>{bs.length ? 'In ' + bs.map(b => esc(b.title)).join(', ') : 'Not in a book yet'}{by ? ' · created by ' + esc(by.name) : ''}</small></div>
            {u.id === S.cur ? <span className="chip">Using now</span> : <button className="btn sm" onClick={() => (window as unknown as { __rootedSwitchUser: (id: string) => void }).__rootedSwitchUser(u.id)}>Switch</button>}
          </div>
        );
      })}
      <p className="lead" style={{ fontSize: 14, marginTop: 16 }}>Sample users, made up for the demo.</p>
    </div>
  ), 'Switch user');
}

/* ------------------------------------------------------------------ settings */
export function settingsModal(openModal: (b: React.ReactNode, label?: string) => void, toast: (s: string) => void, rerenderAll: () => void) {
  const S = state();
  const c = (APP.config || {}) as { live?: boolean; provider?: string; model?: string; missingKey?: string; stt?: string; tts?: string };
  const sttAvailable = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
  openModal((
    <div>
      <div className="kick">Settings</div>
      <h2>Rooted settings</h2>
      <div className="urow"><div className="nm"><b style={{ fontSize: 18 }}>Reduce motion</b><small>Turn pages instantly instead of animating them.</small></div>
        <button className={`btn sm ${S.reduced ? 'on' : ''}`} onClick={() => { S.reduced = !S.reduced; save(); rerenderAll(); settingsModal(openModal, toast, rerenderAll); }}>{S.reduced ? 'On' : 'Off'}</button></div>
      <div className="urow"><div className="nm"><b style={{ fontSize: 18 }}>Light mode</b><small>Warm cream background for bright rooms. The book pages stay the same.</small></div>
        <button className={`btn sm ${S.theme === 'light' ? 'on' : ''}`} onClick={() => { S.theme = S.theme === 'light' ? 'dark' : 'light'; save(); rerenderAll(); settingsModal(openModal, toast, rerenderAll); }}>{S.theme === 'light' ? 'On' : 'Off'}</button></div>
      <div className="urow"><div className="nm"><b style={{ fontSize: 18 }}>Conversation AI</b><small>{c.live ? `Live: ${esc(c.provider || '')} · ${esc(c.model || '')}` : <span style={{ color: '#ffcf8a' }}>Demo fallback: no API key on the server, replies are scripted and labelled as demo.</span>}{c.missingKey ? ' · ' + esc(c.missingKey) + ' is missing' : ''}</small></div></div>
      <div className="urow"><div className="nm"><b style={{ fontSize: 18 }}>Live transcript</b><small>{c.stt === 'elevenlabs' ? 'ElevenLabs Scribe realtime (streams interim text as she speaks).' : sttAvailable ? 'Available in this browser (Web Speech API, streams interim text as she speaks).' : <span style={{ color: '#ffcf8a' }}>Not available in this browser. Use Chrome or Edge on a laptop; typing still works.</span>}</small></div></div>
      <div className="urow"><div className="nm"><b style={{ fontSize: 18 }}>Companion voice</b><small>{c.tts === 'ilmu' ? 'ILMU text-to-speech (a separate Malaysian computer voice).' : c.tts === 'elevenlabs' ? 'ElevenLabs text-to-speech (a separate computer voice).' : c.tts === 'openai' ? 'OpenAI text-to-speech (a separate computer voice).' : 'This laptop\'s built-in computer voice.'} Never Ah Ma's voice.</small></div></div>
      <div className="urow"><div className="nm"><b style={{ fontSize: 18 }}>Restore default settings</b><small>Turns off Elderly mode and Reduce motion, sets the translation back to English, switches back to Jia Hui and forgets saved reading places. Books, stories and drafts are kept.</small></div>
        <button className="btn sm" onClick={e => {
          const btn = e.currentTarget as HTMLButtonElement & { dataset: { armed?: string } };
          if (!btn.dataset.armed) { btn.dataset.armed = '1'; btn.textContent = 'Tap again to restore defaults'; btn.classList.add('red'); setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = 'Restore defaults'; btn.classList.remove('red'); } }, 3500); return; }
          const d = (window as unknown as { __rootedFreshState: () => typeof S }).__rootedFreshState();
          Object.assign(S, { elder: d.elder, lang: d.lang, reduced: d.reduced, cur: d.cur, pos: {}, book: d.book });
          save(); rerenderAll(); toast('Settings restored to default'); (window as unknown as { __rootedNav: (h: string) => void }).__rootedNav('#/shelf');
        }}>Restore defaults</button></div>
      <div className="urow"><div className="nm"><b style={{ fontSize: 18 }}>Reset demo</b><small>Clears this browser's book changes, saved drafts, call sessions and call recordings, and restores the sample family.</small></div>
        <button className="btn sm" onClick={e => {
          const btn = e.currentTarget as HTMLButtonElement & { dataset: { armed?: string } };
          if (!btn.dataset.armed) { btn.dataset.armed = '1'; btn.textContent = 'Tap again to reset everything'; btn.classList.add('red'); setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = 'Reset demo'; btn.classList.remove('red'); } }, 3500); return; }
          btn.disabled = true; btn.textContent = 'Resetting…';
          (window as unknown as { __rootedResetDemo: () => Promise<void> }).__rootedResetDemo();
        }}>Reset demo</button></div>
    </div>
  ), 'Rooted settings');
}

/* ------------------------------------------------------------------ person form */
function personFormFields(b: Book, f?: Person) {
  const opts = (sel?: string) => [<option key="_" value="">—</option>, ...b.films.filter(x => !f || x.id !== f.id).map(x => <option key={x.id} value={x.id}>{esc(x.call)}</option>)];
  return (
    <>
      <div className="mrow" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
        <label className="field"><span>What the family calls them</span><input name="call" required defaultValue={f?.call || ''} placeholder="e.g. Ah Ma" /></label>
        <label className="field"><span>Full name</span><input name="name" defaultValue={f?.name || ''} placeholder="e.g. Tan Siew Lan" /></label>
        <label className="field"><span>Chinese name (optional)</span><input name="zh" defaultValue={f?.zh || ''} placeholder="陈秀兰" /></label>
      </div>
      <div className="mrow" style={{ gridTemplateColumns: '1fr .6fr 1fr' }}>
        <label className="field"><span>Relationship (to you)</span>
          <select name="rel" defaultValue={f?.rel || 'Grandmother'}>
            {RELS.map(r => <option key={r[0]}>{r[0]}</option>)}
            {f && !RELS.some(r => r[0] === f.rel) ? <option>{esc(f.rel)}</option> : null}
          </select></label>
        <label className="field"><span>Born</span><input name="born" inputMode="numeric" defaultValue={f?.born || ''} placeholder="1945" /></label>
        <label className="field"><span>Birthplace / home</span><input name="place" defaultValue={f?.place || ''} placeholder="Ipoh" /></label>
      </div>
      <div className="mrow" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
        <label className="field"><span>Child of</span><select name="par" defaultValue={f?.par || ''}>{opts(f?.par)}</select></label>
        <label className="field"><span>Married to</span><select name="sp" defaultValue={f?.sp || ''}>{opts(f?.sp)}</select></label>
        <label className="field"><span>Languages</span><input name="lang" defaultValue={f?.lang || ''} placeholder="Hokkien, Malay" /></label>
      </div>
      {f ? <label className="field"><span>Portrait photo (optional, stays in this browser)</span><input type="file" name="photo" accept="image/*" /></label> : null}
    </>
  );
}
function readPersonForm(form: HTMLFormElement, b: Book, f?: Person): Person {
  const fd = new FormData(form), g = (k: string) => String(fd.get(k) || '').trim();
  const rel = g('rel');
  const gen = (RELS.find(r => r[0] === rel) || ['', f?.gen ?? 0])[1];
  const x: Person = f || makePerson('p_' + Math.random().toString(36).slice(2, 8), '', '', '', null, '', '', 0);
  Object.assign(x, { call: g('call'), name: g('name') || g('call'), zh: g('zh'), rel, gen: rel === 'Other' || rel === 'Spouse' ? (f?.gen ?? 0) : gen, born: Number(g('born')) || null, place: g('place'), lang: g('lang'), par: g('par') || undefined });
  const sp = g('sp');
  if (sp !== (x.sp || '')) {
    const old = x.sp && pById(b, x.sp); if (old && old.sp === x.id) old.sp = '';
    x.sp = sp;
    const n = sp && pById(b, sp); if (n) { n.sp = x.id; if (rel === 'Spouse') x.gen = n.gen; }
  }
  return x;
}

export function addPersonModal(bid: string, openModal: (b: React.ReactNode, label?: string) => void, closeModal: () => void, toast: (s: string) => void, rerenderAll: () => void, goBook: (bid: string, i: number) => void) {
  const b = state().books.find(x => x.id === bid);
  if (!b) return;
  openModal((
    <div>
      <div className="kick">{esc(b.title)}</div>
      <h2>Add a family member</h2>
      <p className="lead">They get their own page in the book.</p>
      <form id="pf" onSubmit={e => {
        e.preventDefault();
        const x = readPersonForm(e.target as HTMLFormElement, b);
        if (!x.call) return;
        b.films.push(x); save(); closeModal(); rerenderAll();
        toast(x.call + ' added');
        goBook(b.id, spreads(b).findIndex(s => s.k === 'person' && s.pid === x.id));
      }}>
        {personFormFields(b)}
        <div className="rbtns"><button className="btn amb" type="submit">Add to the book</button></div>
      </form>
    </div>
  ), 'Add a family member');
}

export function editPersonModal(bid: string, pid: string, openModal: (b: React.ReactNode, label?: string) => void, closeModal: () => void, toast: (s: string) => void, rerenderAll: () => void, goBook: (bid: string, i: number) => void) {
  const b = state().books.find(x => x.id === bid);
  const f = b && pById(b, pid);
  if (!b || !f) return;
  openModal((
    <div>
      <div className="kick">{esc(b.title)}</div>
      <h2>Edit {esc(f.call)}</h2>
      <form id="pf" onSubmit={async e => {
        e.preventDefault();
        const form = e.target as HTMLFormElement & { photo?: HTMLInputElement };
        readPersonForm(form, b, f);
        const file = form.photo?.files?.[0];
        if (file) { f.photo = await shrinkImage(file, 500); delete f.photoCss; }
        save(); closeModal(); rerenderAll(); toast('Saved');
      }}>
        {personFormFields(b, f)}
        <div className="rbtns">
          <button className="btn amb" type="submit">Save</button>
          {f.user === state().cur ? null : <button className="btn ghost" type="button" onClick={e => {
            const btn = e.currentTarget as HTMLButtonElement & { dataset: { armed?: string } };
            if (!btn.dataset.armed) { btn.dataset.armed = '1'; btn.textContent = 'Tap again to remove'; btn.classList.add('red'); setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = 'Remove from book'; btn.classList.remove('red'); } }, 3500); return; }
            b.films = b.films.filter(x => x.id !== pid);
            b.films.forEach(x => { if (x.sp === pid) x.sp = ''; if (x.par === pid) x.par = undefined; });
            save(); closeModal(); rerenderAll(); goBook(b.id, 1);
          }}>Remove from book</button>}
        </div>
      </form>
    </div>
  ), `Edit ${f.call}`);
}

/* ------------------------------------------------------------------ add story (typed) */
export function addStoryModal(bid: string, pid: string, openModal: (b: React.ReactNode, label?: string) => void, closeModal: () => void, toast: (s: string) => void, rerenderAll: () => void, goBook: (bid: string, i: number) => void, startCall: (bid: string, pid: string) => void) {
  const b = state().books.find(x => x.id === bid);
  const f = b && pById(b, pid);
  if (!b || !f) return;
  openModal(<AddStoryBody b={b} f={f} openModal={openModal} closeModal={closeModal} toast={toast} rerenderAll={rerenderAll} goBook={goBook} startCall={startCall} />, `Add a story for ${f.call}`);
}
function AddStoryBody({ b, f, closeModal, toast, rerenderAll, goBook, startCall }: { b: Book; f: Person; openModal?: unknown; closeModal: () => void; toast: (s: string) => void; rerenderAll: () => void; goBook: (bid: string, i: number) => void; startCall: (bid: string, pid: string) => void }) {
  const [typeOpen, setTypeOpen] = useState(false);
  return (
    <div>
      <div className="kick">{esc(f.call)}'s page</div>
      <h2>Add a story</h2>
      <div className="ebtns" style={{ margin: '16px 0' }}>
        <button className="ebig prim" style={{ minHeight: 130 }} onClick={() => startCall(b.id, f.id)}>
          <span style={{ fontSize: 30 }}>📞</span><b style={{ fontSize: 22, color: '#1b140c' }}>Talk it through</b><small>A voice call with live transcript. Saved as a draft page.</small>
        </button>
        <button className="ebig" style={{ minHeight: 130 }} onClick={() => setTypeOpen(true)}>
          <span style={{ fontSize: 30 }}>✍️</span><b style={{ fontSize: 22 }}>Type it in</b><small>Write down a story you already know.</small>
        </button>
      </div>
      <form id="sf" hidden={!typeOpen} onSubmit={async e => {
        e.preventDefault();
        const fd = new FormData(e.target as HTMLFormElement), g = (k: string) => String(fd.get(k) || '').trim();
        const d = await api('/api/drafts', { method: 'POST', body: {
          book: b.id, person: f.id, title: g('title'), y: g('y'), place: g('place'),
          original: g('original'), en: g('en'), scene: g('scene'),
          topicIds: fd.getAll('topicIds'), by: U().name,
        } });
        closeModal(); await loadDrafts(b.id); rerenderAll();
        toast('Saved as a draft page');
        goBook(b.id, spreads(b).findIndex(s => s.k === 'draft' && s.did === d.id));
      }}>
        <div className="mrow" style={{ gridTemplateColumns: '.5fr 1.5fr 1fr' }}>
          <label className="field"><span>Year</span><input name="y" inputMode="numeric" placeholder="1962" /></label>
          <label className="field"><span>Title</span><input name="title" required placeholder="Kuih at the morning market" /></label>
          <label className="field"><span>Place</span><input name="place" placeholder="Pasar Besar Ipoh" /></label>
        </div>
        <label className="field"><span>{esc(f.call)}'s own words (原文), exactly as said</span><textarea name="original" required placeholder="天还没亮就起身做 kuih…" /></label>
        <label className="field"><span>English translation (optional, kept separately)</span><textarea name="en" /></label>
        <label className="field"><span>Scene</span><select name="scene">{SCENES.map(k => <option key={k} value={k}>{SCENE_LBL[k]}</option>)}</select></label>
        <TopicChoices />
        <div className="rbtns"><button className="btn amb" type="submit">Save as a draft page</button></div>
      </form>
    </div>
  );
}

/* ------------------------------------------------------------------ chapter "more" */
export function moreModal(bid: string, pid: string, cid: string, openModal: (b: React.ReactNode, label?: string) => void, closeModal: () => void, toast: (s: string) => void, rerenderAll: () => void, goBook: (bid: string, i: number) => void, talkMore: (bid: string, pid: string, cid: string) => void) {
  const b = state().books.find(x => x.id === bid);
  const f = b && pById(b, pid);
  const c = f?.ch.find(x => x.id === cid);
  if (!b || !f || !c) return;
  const n = f.ch.filter(() => true).length && 0; // chapter number computed below
  const sorted = f.ch.slice().sort((a, b2) => (a.today ? 99999 : (a.y || 99990)) - (b2.today ? 99999 : (b2.y || 99990)));
  const chapterNo = sorted.findIndex(x => x.id === cid) + 1;
  void n;
  const locked = !!c.src;
  const yl2 = (cc: typeof c) => cc.today ? 'Today' : String(cc.y || '');
  openModal((
    <div>
      <div className="kick">Chapter {chapterNo} · {esc(yl2(c))}</div>
      <h2>{esc(c.title)}</h2>
      <p className="dim">{esc(c.place || '')}</p>
      {c.sum ? <><p data-i18n-skip style={{ fontFamily: 'var(--serif)', fontSize: 20, borderLeft: '2px solid var(--amb)', paddingLeft: 14 }}>{esc(c.sum)}</p><p className="dim" style={{ fontSize: 14 }}>Story notes: edited prose written by the family, not {esc(f.call)}'s words.</p></> : null}
      {(c.people || []).length ? <><div className="kick" style={{ marginTop: 16 }}>People in this chapter</div><div style={{ marginTop: 8 }}>{c.people!.map(p => <span className="chip" key={p}>{esc(p)}</span>)}</div></> : null}
      {(c.ask || []).length ? <><div className="kick" style={{ marginTop: 16 }}>Ask {esc(f.call)} next time</div>{c.ask!.map((q, i) => <p key={i} style={{ fontFamily: 'var(--serif)', fontSize: 19, borderLeft: '2px solid var(--amb)', paddingLeft: 12, margin: '8px 0' }}>{esc(q)}</p>)}</> : null}
      <div className="rbtns"><button className="btn" onClick={() => talkMore(b.id, pid, cid)}>Add more to this story</button></div>
      <div className="kick" style={{ marginTop: 24 }}>Edit this chapter</div>
      <form id="cf" onSubmit={e => {
        e.preventDefault();
        const fd = new FormData(e.target as HTMLFormElement), g = (k: string) => String(fd.get(k) || '').trim();
        const y = Number(g('y')); if (y) { c.y = y; c.today = false; }
        c.title = g('title') || c.title; c.place = g('place'); c.sum = g('sum'); c.en = g('en'); if (!locked) c.o = g('o'); c.edited = true; c.topicIds = fd.getAll('topicIds') as string[];
        save(); closeModal(); rerenderAll();
        goBook(b.id, spreads(b).findIndex(s => s.k === 'ch' && s.pid === pid && s.cid === cid));
        toast('Chapter saved');
      }}>
        <div className="mrow" style={{ gridTemplateColumns: '.5fr 1.5fr 1fr' }}>
          <label className="field"><span>Year</span><input name="y" defaultValue={c.today ? '' : c.y || ''} placeholder={c.today ? 'Today' : ''} /></label>
          <label className="field"><span>Title</span><input name="title" defaultValue={c.title} /></label>
          <label className="field"><span>Place</span><input name="place" defaultValue={c.place || ''} /></label>
        </div>
        <label className="field"><span>Story notes (edited prose)</span><textarea name="sum" defaultValue={c.sum || ''} /></label>
        <label className="field"><span>原文 · exact words{locked ? ' (locked: comes from ' + esc(c.src || '') + ', edit that file to change it)' : ''}</span><textarea name="o" readOnly={locked} defaultValue={c.o || ''} /></label>
        <label className="field"><span>English translation</span><textarea name="en" defaultValue={c.en || ''} /></label>
        <TopicChoices selected={c.topicIds || []} />
        <div className="rbtns"><button className="btn amb" type="submit">Save changes</button></div>
      </form>
      <div className="kick" style={{ marginTop: 24 }}>{esc(f.call)}'s real voice</div>
      <p className="lead" style={{ fontSize: 14 }}>{'This chapter already plays a real recording. You can replace it with another real recording.'}</p>
      <label className="btn" style={{ display: 'inline-block' }}>Attach recording<input type="file" accept="audio/*,video/mp4" hidden onChange={async e => {
        const file = (e.target as HTMLInputElement).files?.[0]; if (!file) return;
        const ext = (file.name.split('.').pop() || 'm4a').toLowerCase();
        const r = await authFetch('/api/upload?ext=' + encodeURIComponent(ext), file).then(r2 => r2.json());
        c.rec = r.url; save(); closeModal(); rerenderAll(); toast('Recording attached');
      }} /></label>
      <div className="kick" style={{ marginTop: 24 }}>A real photo</div>
      <p className="lead" style={{ fontSize: 14 }}>Replace the drawn scene with a photo from the family album (kept in this browser).</p>
      <div className="rbtns" style={{ justifyContent: 'space-between' }}>
        <label className="btn" style={{ display: 'inline-block' }}>Choose photo<input type="file" accept="image/*" hidden onChange={async e => {
          const file = (e.target as HTMLInputElement).files?.[0]; if (!file) return;
          c.photo = await shrinkImage(file); save(); closeModal(); rerenderAll(); toast('Photo added');
        }} /></label>
        <button className="btn ghost" onClick={e => {
          const btn = e.currentTarget as HTMLButtonElement & { dataset: { armed?: string } };
          if (!btn.dataset.armed) { btn.dataset.armed = '1'; btn.textContent = 'Tap again to remove'; btn.classList.add('red'); setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = 'Remove chapter'; btn.classList.remove('red'); } }, 3500); return; }
          f.ch = f.ch.filter(x => x.id !== cid); save(); closeModal(); rerenderAll();
          goBook(b.id, spreads(b).findIndex(s => s.k === 'person' && s.pid === pid));
        }}>Remove chapter</button>
      </div>
    </div>
  ), `Chapter ${chapterNo} · ${c.title}`);
}

/* ------------------------------------------------------------------ edit draft */
export function editDraftModal(bid: string, did: string, openModal: (b: React.ReactNode, label?: string) => void, closeModal: () => void, toast: (s: string) => void, rerenderAll: () => void, goBook: (bid: string, i: number) => void) {
  const b = state().books.find(x => x.id === bid);
  const d = (APP.drafts[bid] || []).find(x => x.id === did);
  if (!b || !d) return;
  openModal((
    <div>
      <div className="kick">Draft page</div>
      <h2>Edit details</h2>
      <form id="df" onSubmit={async e => {
        e.preventDefault();
        const fd = new FormData(e.target as HTMLFormElement);
        const body = Object.fromEntries(fd.entries()) as Record<string, unknown>;
        body.y = Number(body.y) || null;
        body.topicIds = fd.getAll('topicIds');
        await api('/api/drafts/' + did, { method: 'PUT', body });
        await loadDrafts(bid); closeModal(); rerenderAll();
        goBook(bid, spreads(b).findIndex(s => s.k === 'draft' && s.did === did));
        toast('Draft updated');
      }}>
        <div className="mrow" style={{ gridTemplateColumns: '.5fr 1.5fr 1fr' }}>
          <label className="field"><span>Year</span><input name="y" defaultValue={d.y || ''} /></label>
          <label className="field"><span>Title</span><input name="title" defaultValue={d.title} /></label>
          <label className="field"><span>Place</span><input name="place" defaultValue={d.place || ''} /></label>
        </div>
        <label className="field"><span>Story notes (edited prose)</span><textarea name="sum" defaultValue={d.sum || ''} /></label>
        <label className="field"><span>English translation</span><textarea name="en" defaultValue={d.en || ''} /></label>
        <label className="field"><span>原文 · fix speech-recognition mistakes only (keep her words)</span><textarea name="original" defaultValue={d.original || ''} /></label>
        <label className="field"><span>Scene</span><select name="scene" defaultValue={d.scene || 'generic'}>{SCENES.map(k => <option key={k} value={k}>{SCENE_LBL[k]}</option>)}</select></label>
        <TopicChoices selected={d.topicIds || []} />
        <div className="rbtns"><button className="btn amb" type="submit">Save</button></div>
      </form>
    </div>
  ), 'Edit details');
}

/* ------------------------------------------------------------------ start your family */
export function startFamilyModal(openModal: (b: React.ReactNode, label?: string) => void, closeModal: () => void, toast: (s: string) => void, rerenderAll: () => void, nav: (h: string) => void, onCreatedFamily?: (title: string, zh: string) => Promise<string | void>) {
  const u = U();
  openModal(<StartFamilyBody u={u} closeModal={closeModal} toast={toast} rerenderAll={rerenderAll} nav={nav} onCreatedFamily={onCreatedFamily} />, 'Start your family');
}
function StartFamilyBody({ u, closeModal, toast, rerenderAll, nav, onCreatedFamily }: { u: { name: string }; closeModal: () => void; toast: (s: string) => void; rerenderAll: () => void; nav: (h: string) => void; onCreatedFamily?: (title: string, zh: string) => Promise<string | void> }) {
  const [rows, setRows] = useState([0, 1, 2]);
  const [whoKey, setWhoKey] = useState('me');
  const [calls, setCalls] = useState<Record<number, string>>({});
  const [meName, setMeName] = useState(u.name);
  return (
    <div>
      <div className="kick">Start your family</div>
      <h2>Tell me who's in your family</h2>
      <form id="ff" onSubmit={async e => {
        e.preventDefault();
        const f = e.target as HTMLFormElement & Record<string, HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>;
        const g = (k: string) => String((f[k] as HTMLInputElement)?.value || '').trim();
        const id = 'b_' + Math.random().toString(36).slice(2, 8);
        const S = state();
        const serverId = onCreatedFamily ? await onCreatedFamily(g('title'), g('zh')) : undefined;
        const me = makePerson('me', g('me'), g('me'), '', null, '', 'You', 0, { user: S.cur });
        const films: Person[] = [me]; const byRow: Record<string, Person> = {};
        for (const r of rows) {
          const call = g('call' + r); if (!call) continue;
          const rel = g('rel' + r), gen = (RELS.find(x => x[0] === rel) || ['', 0])[1];
          const x = makePerson('p' + r, call, g('name' + r) || call, '', Number(g('born' + r)) || null, '', rel, gen);
          films.push(x); byRow[String(r)] = x;
        }
        const find = (...rels: string[]) => films.find(x => rels.includes(x.rel || ''));
        const dad = find('Father'), mum = find('Mother'), gma = find('Grandmother'), gpa = find('Grandfather');
        if (dad && mum) { dad.sp = mum.id; mum.sp = dad.id; }
        if (gma && gpa) { gma.sp = gpa.id; gpa.sp = gma.id; }
        const parent = dad || mum; if (parent) { me.par = parent.id; films.filter(x => x.rel === 'Sibling').forEach(x => x.par = parent.id); }
        const gp = gma || gpa; if (gp) films.filter(x => ['Father', 'Aunt', 'Uncle'].includes(x.rel || '') || (x.rel === 'Mother' && !dad)).forEach(x => x.par = gp.id);
        films.filter(x => x.rel === 'Child').forEach(x => x.par = me.id);
        const who = (f as unknown as { who: HTMLSelectElement }).who.value;
        const owner = who === 'me' ? me : byRow[who];
        if (owner && g('st') && g('so')) owner.ch.push({ id: 'c' + Date.now(), y: Number(g('sy')) || null, title: g('st'), place: g('sp'), scene: 'generic', o: g('so'), en: '', ms: '', sum: '', people: [], ask: [], by: g('me') });
        S.books.push({ id: serverId || id, title: g('title'), zh: g('zh'), c: BOOKC[S.books.length % 5], films, intro: '' });
        S.landed = true; save(); closeModal(); rerenderAll();
        toast('Your family book is ready');
        nav(`#/book/${serverId || id}/-1`);
      }}>
        <div className="mrow" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
          <label className="field"><span>Family name</span><input name="title" required placeholder="The Tan family" /></label>
          <label className="field"><span>Chinese name (optional)</span><input name="zh" placeholder="陈家" /></label>
          <label className="field"><span>Your name</span><input name="me" required value={meName} onChange={e => setMeName(e.target.value)} /></label>
        </div>
        <div className="kick" style={{ marginTop: 14 }}>Family members</div>
        <div id="rows">
          {rows.map(k => (
            <div className="mrow" key={k} data-row={k}>
              <label className="field"><span>Called</span><input name={`call${k}`} placeholder={['Ah Ma', 'Papa', 'Mama'][k] || ''} onChange={e => setCalls(c => ({ ...c, [k]: e.target.value }))} /></label>
              <label className="field"><span>Full name</span><input name={`name${k}`} placeholder="optional" /></label>
              <label className="field"><span>Relationship to you</span>
                <select name={`rel${k}`} defaultValue={['Grandmother', 'Father', 'Mother'][k] || 'Aunt'}>
                  {RELS.map(r => <option key={r[0]}>{r[0]}</option>)}
                </select></label>
              <label className="field"><span>Born</span><input name={`born${k}`} placeholder="year" /></label>
              <span></span>
            </div>
          ))}
        </div>
        <button type="button" className="btn sm" onClick={() => setRows(r => [...r, r.length])}>+ Another person</button>
        <div className="kick" style={{ marginTop: 20 }}>A first story (optional)</div>
        <div className="mrow" style={{ gridTemplateColumns: '1fr .5fr 1.4fr 1fr' }}>
          <label className="field"><span>Whose story</span>
            <select name="who" id="who" value={whoKey} onChange={e => setWhoKey(e.target.value)}>
              <option value="me">{esc(meName || 'Me')}</option>
              {rows.map(k => calls[k] ? <option key={k} value={String(k)}>{esc(calls[k])}</option> : null)}
            </select></label>
          <label className="field"><span>Year</span><input name="sy" placeholder="1975" /></label>
          <label className="field"><span>Title</span><input name="st" placeholder="The first bicycle" /></label>
          <label className="field"><span>Place</span><input name="sp" /></label>
        </div>
        <label className="field"><span>Their words, exactly as said</span><textarea name="so" /></label>
        <div className="rbtns"><button className="btn amb" type="submit">Create our family book →</button></div>
      </form>
    </div>
  );
}

/* ------------------------------------------------------------------ talk choice (continue / new) */
export function talkChoiceModal(bid: string, pid: string, openModal: (b: React.ReactNode, label?: string) => void, closeModal: () => void, nav: (h: string) => void, setActive: (id: string | null, name?: string) => void, toast: (s: string) => void) {
  const b = state().books.find(x => x.id === bid);
  const f = b && pById(b, pid);
  if (!b || !f) return;
  (async () => {
    let last = null;
    try { const ss = await api(`/api/sessions?book=${encodeURIComponent(bid)}&person=${encodeURIComponent(pid)}`); last = ss.find((s: { status: string }) => s.status === 'unfinished' || s.status === 'active'); } catch { /* ignore */ }
    const lastMe = last && [...last.messages].reverse().find((m: { role: string }) => m.role === 'me');
    openModal((
      <div>
        <div className="kick">Talk with {esc(f.call)}</div>
        <h2>Which story?</h2>
        <p className="lead">Pass the laptop to {esc(f.call)}, or sit together. Recording starts only when you press Start call.</p>
        <div className="ebtns">
          <button className="ebig prim" disabled={!last} style={!last ? { opacity: .5 } : undefined} onClick={() => { closeModal(); startContinueCall(bid, pid, nav, setActive, toast); }}>
            <span className="zh">继续上次的故事</span><small>Continue last story</small>
            {lastMe ? <span className="mem2 zh">上次讲到：「{esc(lastMe.text.slice(-22))}」</span> : <span className="mem2">Nothing unfinished</span>}
          </button>
          <button className="ebig" onClick={() => { closeModal(); startNewCall(bid, pid, {}, nav, setActive, toast); }}>
            <span className="zh">讲一个新故事</span><small>Tell a new story</small>
          </button>
        </div>
      </div>
    ), `Talk with ${f.call}`);
  })();
}

export function publishDraft(bid: string, did: string, toast: (s: string) => void, rerenderAll: () => void) {
  (async () => {
    try {
      await api('/api/drafts/' + did, { method: 'PUT', body: { status: 'published' } });
      await loadDrafts(bid);
      rerenderAll();
      toast('Published to the family book');
    } catch (error) { toast((error as Error).message); }
  })();
}
export function discardDraft(bid: string, did: string, toast: (s: string) => void, rerenderAll: () => void, goBook: (bid: string, i: number) => void, currentPid?: string) {
  (async () => {
    try {
      await api('/api/drafts/' + did, { method: 'DELETE' });
      await loadDrafts(bid);
      rerenderAll();
      const pid = currentPid || (APP.drafts[bid] || [])[0]?.person;
      goBook(bid, Math.max(0, spreads(state().books.find(x => x.id === bid)!).findIndex(s => s.k === 'person' && s.pid === pid)));
      toast('Draft discarded');
    } catch (error) { toast((error as Error).message); }
  })();
}
export { esc as _esc };
