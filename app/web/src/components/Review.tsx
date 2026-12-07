/* Review — port of call.js review + savedPanel: check transcript, save draft with
   AI suggestions (kept separate from her words), keep talking, discard deletes session. */
import { useEffect, useRef, useState } from 'react';
import { api, authFetch } from '../lib/api';
import { APP, esc, face, pById, save, spreads, state } from '../lib/store';
import { useUi, confirm2 } from '../lib/ui';
import { loadDrafts } from '../lib/drafts';
import { TopicChoices } from './TopicChoices';
import type { CallSession, Draft, Person } from '../types';

function sceneFor(t: string) {
  return /kuih|巴刹|pasar|market|卖|糕/i.test(t) ? 'stall' : /巴士|bus|搬|吉隆坡/i.test(t) ? 'bus' : /结婚|阿公|wedding|kahwin/i.test(t) ? 'shophouse' : /新年|merdeka|独立|过年/i.test(t) ? 'festival' : /学校|school|读书/i.test(t) ? 'school' : /厂|factory|kilang/i.test(t) ? 'factory' : /video call|手机|MCO|孙/i.test(t) ? 'today' : 'generic';
}

export function Review({ sid, nav, setActive, toast }: { sid: string; nav: (h: string) => void; setActive: (id: string | null, name?: string) => void; toast: (s: string) => void }) {
  const [session, setSession] = useState<CallSession | null>(null);
  const [saved, setSaved] = useState<{ draftId?: string } | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [sugSource, setSugSource] = useState('');
  const [sug, setSug] = useState<{ title?: string; year?: string; place?: string; summary?: string; en?: string; ms?: string; source?: string } | null>(null);
  const [answersQuestion, setAnswersQuestion] = useState(true);
  const { confirmDialog } = useUiExtra();
  const refs = {
    original: useRef<HTMLTextAreaElement>(null),
    title: useRef<HTMLInputElement>(null),
    year: useRef<HTMLInputElement>(null),
    place: useRef<HTMLInputElement>(null),
    sum: useRef<HTMLTextAreaElement>(null),
    en: useRef<HTMLTextAreaElement>(null),
    ms: useRef<HTMLInputElement>(null),
    topicBox: useRef<HTMLDivElement>(null),
  };
  const [, force] = useState(0);
  const rerender = () => force(x => x + 1);

  useEffect(() => {
    let alive = true;
    api('/api/sessions/' + sid).then(s => { if (alive) setSession(s); }).catch(() => { nav('#/shelf'); });
    return () => { alive = false; };
  }, [sid]);

  if (!session) return <div className="review"><p className="dim">Loading the call…</p></div>;
  const b = state().books.find(x => x.id === session.book);
  const f: Person | undefined = b ? pById(b, session.person) : undefined;
  if (!f || !b) { nav('#/shelf'); return <div className="review"><p className="dim">Loading…</p></div>; }

  if (session.status === 'saved') return SavedPanel({ f, b, draftId: session.draftId, nav });

  const her = session.messages.filter(m => m.role === 'me' && !m.control);
  const original = her.map(m => m.text).join('\n');
  const rehearsal = her.length > 0 && her.every(m => m.rehearsal || m.typed);
  const elder = state().elder;

  // load AI suggestions once
  useEffect(() => {
    let alive = true;
    (async () => {
      const s = await api('/api/suggest', { method: 'POST', body: {
        person: { call: f.call, name: f.name, zh: f.zh, born: f.born, place: f.place, lang: f.lang },
        transcript: session.messages.filter(m => !m.control), memory: session.seeded ? session.memory : '',
      } }).catch(() => ({}));
      if (!alive) return;
      setSug(s);
      setSugSource(s.source || '');
    })();
    return () => { alive = false; };
  }, []);

  const doSave = async () => {
    setSaving(true);
    try {
      const topicIds = Array.from((refs.topicBox.current || document).querySelectorAll<HTMLInputElement>('[name=topicIds]:checked')).map(i => i.value);
      const d: Draft = await api('/api/drafts', { method: 'POST', body: {
        book: b!.id, person: f!.id, session: sid, answersQuestion,
        topicIds,
        title: refs.title.current!.value.trim() || `A new story from ${f!.call}`,
        y: refs.year.current!.value.trim(), place: refs.place.current!.value.trim(),
        sum: refs.sum.current!.value.trim(), en: refs.en.current!.value.trim(), ms: refs.ms.current?.value.trim() || '',
        original: refs.original.current!.value.trim(), transcript: session!.messages, aiSource: sugSource,
        origin: rehearsal ? (her.every(m => m.rehearsal) ? 'rehearsal' : 'typed') : 'call',
        by: state().users.find(u => u.id === state().cur)?.name, scene: sceneFor(refs.original.current!.value.trim()),
      } });
      setActive(null);
      await loadDrafts(b!.id);
      setSaved({ draftId: d.id });
    } catch (err) {
      setError('Your call is kept. ' + (err as Error).message + ' Try saving again.');
      setSaving(false);
    }
  };

  if (saved) return SavedPanel({ f, b, draftId: saved.draftId, nav });

  return (
    <div className="review">
      <div className="kick">Call ended · {esc(f.call)}</div>
      <h1>{elder ? '要存进你的书吗？' : 'Review and save'}</h1>
      <p className="lead">{elder ? 'Save this as a draft page in your book? 存成草稿，家人可以再看看。' : <>Listen back, check the transcript, then save it as a <b>draft</b> page in {esc(f.call)}'s chapters. Her recording and exact words stay together; the title and notes are suggestions you can edit.</>}</p>
      {session.question ? (
        <label className="answer-confirm"><input type="checkbox" checked={answersQuestion} onChange={e => setAnswersQuestion(e.target.checked)} /> This story answers {esc(session.questionBy || 'the family')}’s question: {esc(session.questionText || '')}</label>
      ) : null}
      <p id="reviewError" role="alert">{error}</p>
      <div className="rbtns">
        <button className="btn amb" style={{ fontSize: elder ? 22 : 16 }} disabled={saving} onClick={doSave}>{saving ? 'Saving…' : `💾 Save as a draft page in ${esc(f.call)}'s book`}</button>
        <button className="btn" onClick={async () => { await api('/api/sessions/' + sid, { method: 'PUT', body: { status: 'active' } }); setActive(sid, f.call); nav('#/call/' + sid); }}>🎙 Keep talking</button>
        <button className="btn ghost" onClick={e => confirmDialog(e.currentTarget, 'Tap again to discard this call', async () => {
          try { await api('/api/sessions/' + sid, { method: 'DELETE' }); }
          catch (err) { setError((err as Error).message); return; }
          setActive(null); toast('Call discarded');
          nav(`#/book/${b.id}/${spreads(b).findIndex(x => x.k === 'person' && x.pid === f.id)}`);
        })}>Discard</button>
      </div>
      <div className="rgrid">
        <div className="card">
          <div className="lab">🎙 Recording</div>
          {(session.audio || []).length ? session.audio!.map((a, k) => <audio controls preload="metadata" key={k} src={esc(a.url)} aria-label={`Recording part ${k + 1}`} />) : <p className="dim">{rehearsal ? 'Rehearsal or typed call: no recording.' : 'No audio was recorded in this call.'}</p>}
          <div className="lab" style={{ marginTop: 16 }}>原文 · {esc(f.call)}'s exact words (live transcript)</div>
          <label className="field"><span>Correct recognition mistakes while keeping their meaning</span><textarea ref={refs.original} className="zh" rows={5} defaultValue={original} /></label>
          <details style={{ marginTop: 12 }}>
            <summary className="dim" style={{ cursor: 'pointer' }}>Full transcript with both speakers</summary>
            {session.messages.map((m, k) => (
              <div key={k} className={`tline ${m.role}`} style={{ color: 'var(--ink)' }}>
                <b style={{ color: m.role === 'me' ? 'var(--amb)' : '#9fb3d9' }}>{m.control ? 'Question choice' : m.role === 'me' ? esc(f.call) : 'Rooted'}</b>{esc(m.text)}
              </div>
            ))}
          </details>
        </div>
        <div className="card">
          <div className="lab" id="sugLab">{sug ? (['anthropic', 'ilmu', 'openai'].includes(sug.source || '') ? 'Suggested by AI · edit freely' : 'Basic suggestion (demo mode, no AI) · edit freely') : 'Suggested details · loading…'}</div>
          <label className="field"><span>Title</span><input ref={refs.title} defaultValue={sug?.title || ''} placeholder={`A new story from ${f.call}`} /></label>
          <div className="mrow" style={{ gridTemplateColumns: '.6fr 1.4fr' }}>
            <label className="field"><span>Year (only if she said it)</span><input ref={refs.year} defaultValue={sug?.year || ''} /></label>
            <label className="field"><span>Place (only if she said it)</span><input ref={refs.place} defaultValue={sug?.place || ''} /></label>
          </div>
          <label className="field"><span>Story notes (edited prose, not her words)</span><textarea ref={refs.sum} defaultValue={sug?.summary || ''} /></label>
          <label className="field"><span>English translation (supporting copy)</span><textarea ref={refs.en} defaultValue={sug?.en || ''} /></label>
          <input type="hidden" ref={refs.ms} defaultValue={sug?.ms || ''} />
          <div ref={refs.topicBox}><TopicChoices selected={session.topicIds || []} /></div>
        </div>
      </div>
    </div>
  );
}

function SavedPanel({ f, b, draftId, nav }: { f: Person; b: NonNullable<ReturnType<typeof state>['books'][number]>; draftId?: string; nav: (h: string) => void }) {
  const elder = state().elder;
  const di = draftId ? spreads(b).findIndex(x => x.k === 'draft' && x.did === draftId) : -1;
  return (
    <div className="review" style={{ textAlign: 'center' }}>
      <div className="kick">Saved as a draft · 已经存好了</div>
      <div className="portrait" style={{ margin: '24px auto' }} dangerouslySetInnerHTML={{ __html: face(f) }} />
      <h1>A new page in {esc(f.call)}'s book</h1>
      <p className="lead">Her recording and her exact words are kept together on the draft page. The family can edit, publish or discard it.</p>
      <p className="ending">Her family can still hear how she told it, in her own words.</p>
      <div className="rbtns" style={{ justifyContent: 'center' }}>
        <button className="btn amb" onClick={() => nav(`#/book/${b.id}/${di >= 0 ? di : 0}`)}>Open the draft page →</button>
        {elder ? <button className="btn" onClick={() => nav(`#/elder/${b.id}/${f.id}`)}>回去 · Back</button> : null}
      </div>
    </div>
  );
}

function useUiExtra() {
  return { confirmDialog: confirm2 };
}
