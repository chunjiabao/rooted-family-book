/* Questions — port of community.js showQuestions + typeAnswer (clientId dedupe). */
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { APP, esc, pById, state, spreads } from '../lib/store';
import { loadDrafts } from '../lib/drafts';
import { useUi } from '../lib/ui';
import { TopicChoices } from './TopicChoices';
import * as demoData from '../data/demoData';
import type { Book, Draft, Question } from '../types';

function Navigation({ book, active }: { book: Book; active?: string }) {
  return (
    <nav className="archive-nav" aria-label="Family archive">
      <a className="btn sm" href={`#/book/${book.id}`}>Open book</a>
      <a className="btn sm" href={`#/discover/${book.id}`}>Discover</a>
      <a className={`btn sm ${active === 'questions' ? 'on' : ''}`} href={`#/questions/${book.id}`}>Family questions</a>
      <a className={`btn sm ${active === 'timeline' ? 'on' : ''}`} href={`#/timeline/${book.id}`}>Timeline</a>
    </nav>
  );
}

/* Sample questions, seeded so the demo shows them without a server. Answered
   samples link to the book chapter that answers them. */
function sampleQuestionsFor(book: Book): Question[] {
  const { SAMPLE_QUESTIONS } = demoData;
  const out: Question[] = [];
  for (const q of SAMPLE_QUESTIONS) {
    if (q.book !== book.id) continue;
    const person = pById(book, q.person);
    if (!person) continue;
    let answerStory: string | undefined = q.answerStory;
    if (answerStory) {
      const cid = answerStory;
      const i = spreads(book).findIndex(s => s.k === 'ch' && s.pid === q.person && s.cid === cid);
      answerStory = i >= 0 ? `ch:${i}` : undefined;
    }
    out.push({ id: q.id, book: q.book, person: q.person, text: q.text, by: q.by, status: q.status, sample: true, answerStory });
  }
  return out;
}

export function draftLink(book: Book, draft: Draft) {
  return `#/book/${book.id}/${spreads(book).findIndex(s => s.did === draft.id)}`;
}

function QuestionRow({ book, q, onAnswer, onType, onReopen }: { book: Book; q: Question; onAnswer: (q: Question) => void; onType: (q: Question) => void; onReopen?: (q: Question) => void }) {
  const person = pById(book, q.person);
  const draft = (APP.drafts[book.id] || []).find(d => d.id === q.answerStory && d.status === 'published');
  const sampleCh = q.answerStory && q.answerStory.startsWith('ch:') ? Number(q.answerStory.slice(3)) : null;
  if (!person) return null;
  return (
    <article className="question-row">
      <p className="dim">For {esc(person.call)} · Asked by {esc(q.by || '')}{q.sample ? ' · Sample question' : ''}{(q.deferredUntil || 0) > Date.now() ? ' · Saved for another day' : ''}</p>
      <h3 data-i18n-skip>{esc(q.text)}</h3>
      <div className="archive-actions">
        {draft ? <a className="btn sm" href={draftLink(book, draft)}>Read and listen to the answer</a>
          : sampleCh !== null && sampleCh >= 0 ? <a className="btn sm" href={`#/book/${book.id}/${sampleCh}`}>Read the story that answers this</a>
          : <>
            <button className="btn sm amb" onClick={() => onAnswer(q)}>Record an answer</button>
            <button className="btn sm" onClick={() => onType(q)}>Write an answer</button>
          </>}
        {onReopen && q.status === 'dismissed' ? <button className="btn sm" onClick={() => onReopen(q)}>Return to waiting questions</button> : null}
      </div>
    </article>
  );
}

export function Questions({ bid, onRecordAnswer }: { bid?: string; onRecordAnswer: (bookId: string, personId: string, questionId: string) => void }) {
  const S = state();
  const book = bid ? S.books.find(x => x.id === bid) : S.books.find(x => x.id === S.book);
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const { openModal, closeModal, toast } = useUi();
  const [tick, setTick] = useState(0);
  const [personSel, setPersonSel] = useState('');
  const [text, setText] = useState('');

  useEffect(() => {
    if (!book) return;
    api('/api/questions?book=' + encodeURIComponent(book.id)).then(qs => { setQuestions(qs); return loadDrafts(book.id); }).then(() => setTick(x => x + 1)).catch(() => {
      // No server (or server error): show the seeded sample questions so the demo still works.
      setQuestions(sampleQuestionsFor(book));
      setError('');
    });
  }, [book?.id]);

  if (!book) return <p className="dim">No book selected.</p>;

  const typeAnswer = (q: Question) => {
    let clientId = crypto.randomUUID();
    openModal((
      <div>
        <h2>A story for the family</h2>
        <p data-i18n-skip>{esc(q.text)}</p>
        <form id="answerForm" onSubmit={async e => {
          e.preventDefault();
          const f = e.target as HTMLFormElement;
          const g = (k: string) => (f.elements.namedItem(k) as HTMLInputElement).value;
          try {
            const d: Draft = await api('/api/drafts', { method: 'POST', body: {
              book: book.id, person: q.person, question: q.id, clientId,
              topicIds: Array.from(f.querySelectorAll<HTMLInputElement>('[name=topicIds]:checked')).map(i => i.value),
              title: g('title'), original: g('original'), y: g('year'), place: g('place'), origin: 'typed', by: S.users.find(u => u.id === S.cur)?.name,
            } });
            await loadDrafts(book.id);
            closeModal();
            location.hash = draftLink(book, d);
          } catch (err) { clientId = crypto.randomUUID(); toast((err as Error).message); }
        }}>
          <label className="field"><span>Title</span><input name="title" required maxLength={160} /></label>
          <label className="field"><span>Their words</span><textarea name="original" required /></label>
          <div className="mrow">
            <label className="field"><span>Year, if known</span><input name="year" type="number" min={1800} max={2100} /></label>
            <label className="field"><span>Place, if known</span><input name="place" /></label>
          </div>
          <TopicChoices selected={q.topicIds || []} />
          <button className="btn amb" type="submit">Save draft to book</button>
        </form>
      </div>
    ), 'A story for the family');
  };

  const reopen = async (q: Question) => {
    await api('/api/questions/' + q.id + '/reopen', { method: 'POST', body: {} });
    const qs = await api('/api/questions?book=' + encodeURIComponent(book.id));
    setQuestions(qs);
  };

  if (error) return <div className="archive-wrap"><h1>Family questions</h1><p role="alert">{esc(error)}</p></div>;
  if (!questions) return <div className="archive-wrap"><p role="status">Loading family questions…</p></div>;
  const filtered = questions.filter(q => pById(book, q.person));

  return (
    <div className="archive-wrap">
      <h1>What have you always wanted to ask?</h1>
      <p className="lead">Leave a question for someone in {esc(book.title)}. They can answer in their own time, in their own words.</p>
      <Navigation book={book} active="questions" />
      <form className="question-form" onSubmit={async e => {
        e.preventDefault();
        try { await api('/api/questions', { method: 'POST', body: { book: book.id, person: personSel, text, by: S.users.find(u => u.id === S.cur)?.name } }); setPersonSel(''); setText(''); const qs = await api('/api/questions?book=' + encodeURIComponent(book.id)); setQuestions(qs); }
        catch (err) { setFormError((err as Error).message); }
      }}>
        <label className="field"><span>Who would you like to ask?</span>
          <select name="person" value={personSel} onChange={e => setPersonSel(e.target.value)}>
            {book.films.map(f => <option key={f.id} value={f.id}>{esc(f.call)} · {esc(f.name || '')}</option>)}
          </select></label>
        <label className="field"><span>Your question</span><textarea name="text" required maxLength={1000} placeholder="What did a normal morning look like when you were young?" value={text} onChange={e => setText(e.target.value)} /></label>
        <div className="form-footer"><p id="questionError" role="alert">{formError}</p><button className="btn amb" type="submit">Save question</button></div>
      </form>
      <h2>Waiting for a story</h2>
      <div className="question-list">
        {filtered.filter(q => q.status === 'pending').map(q => <QuestionRow key={q.id} book={book} q={q} onAnswer={q2 => onRecordAnswer(book.id, q2.person, q2.id)} onType={typeAnswer} />) || null}
        {filtered.filter(q => q.status === 'pending').length === 0 ? <p className="dim">No questions waiting. Start with something you are curious about.</p> : null}
      </div>
      <h2>Answered together</h2>
      <div className="question-list">
        {filtered.filter(q => q.status === 'answered').map(q => <QuestionRow key={q.id} book={book} q={q} onAnswer={q2 => onRecordAnswer(book.id, q2.person, q2.id)} onType={typeAnswer} />)}
        {filtered.filter(q => q.status === 'answered').length === 0 ? <p className="dim">Publish an answer in the book and it will appear here.</p> : null}
      </div>
      {filtered.some(q => q.status === 'dismissed') ? <>
        <h2>Set aside</h2>
        {filtered.filter(q => q.status === 'dismissed').map(q => (
          <article className="question-row" key={q.id}>
            <h3 data-i18n-skip>{esc(q.text)}</h3>
            <p className="dim">{esc(pById(book, q.person)?.call || '')} chose to set this question aside.</p>
            <button className="btn sm" onClick={() => reopen(q)}>Return to waiting questions</button>
          </article>
        ))}
      </> : null}
      <span style={{ display: 'none' }}>{tick}</span>
    </div>
  );
}
export { Navigation };
