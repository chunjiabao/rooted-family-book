/* Discover — port of discovery.js: topic coverage bars per person, ask-topic flow. */
import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { APP, esc, pById, people, chOf, draftsOf, state } from '../lib/store';
import { coverage, allTopics } from '../lib/topics';
import { loadDrafts } from '../lib/drafts';
import { useUi } from '../lib/ui';
import type { Book, Question } from '../types';

function storyLink(book: Book, personId: string, story: { id: string; savedKind?: string }) {
  const index = spreadsIndexOf(book, story.savedKind === 'chapter'
    ? (s => s.pid === personId && s.cid === story.id)
    : (s => s.did === story.id));
  return `#/book/${book.id}/${index}`;
}
function spreadsIndexOf(book: Book, pred: (s: { k: string; pid?: string; cid?: string; did?: string }) => boolean) {
  // avoid a circular import by recomputing the spread order locally
  const { people, chOf, draftsOf } = requireStore();
  const L: { k: string; pid?: string; cid?: string; did?: string; n?: number }[] = [{ k: 'intro' }, { k: 'tree' }];
  for (const f of people(book)) {
    L.push({ k: 'person', pid: f.id });
    chOf(f).forEach((c, i) => L.push({ k: 'ch', pid: f.id, cid: c.id, n: i + 1 }));
    draftsOf(book.id, f.id).forEach(d => L.push({ k: 'draft', pid: f.id, did: d.id }));
  }
  L.push({ k: 'end' });
  return L.findIndex(pred);
}
function requireStore() { return storeFns; }
const storeFns = { people, chOf, draftsOf };

function Panel({ book, pid, onAsk }: { book: Book; pid?: string; onAsk: (bookId: string, personId: string, topicId: string, btn: HTMLButtonElement, feedback: HTMLElement) => void }) {
  const [personId, setPersonId] = useState(pid || book.films[0]?.id);
  const person = pById(book, personId!) || book.films[0];
  if (!person) return null;
  const gs = coverage(person, APP.drafts[book.id] || []);
  return (
    <section className="discovery-panel" data-discovery-book={esc(book.id)}>
      <div className="discovery-heading"><div><h2>Discover the untold</h2><p>There is always another story to share.</p></div>
        <label>Whose stories?<select data-discovery-person aria-label="Choose whose topic coverage to explore" value={personId} onChange={e => setPersonId(e.target.value)}>
          {book.films.map(f => <option key={f.id} value={f.id}>{esc(f.call)}</option>)}
        </select></label></div>
      <p className="discovery-explainer">Each bar counts three conversation topics with saved stories. Open a topic to revisit stories or send a question. You can leave any topic unspoken.{['b_lim', 'b_wong'].includes(book.id) ? ' Prepared chapters contribute sample coverage.' : ''}</p>
      <div className="topic-bars">
        {gs.map(g => (
          <details className="topic-group" key={g.id}>
            <summary><span className="topic-name">{esc(g.title)}</span><progress value={g.count} max={g.total} aria-label={`${g.title} topics with a story`}>{g.count} / {g.total}</progress><span className="topic-count">{g.count} of {g.total}<small>{g.count === g.total ? 'Stories to revisit' : 'More to explore'}</small></span></summary>
            <div className="topic-prompts">
              {g.topics.map(t => (
                <article key={t.id}>
                  <h3>{esc(t.label)}</h3>
                  {t.stories.length ? <p>{t.stories.map(s => <a data-i18n-skip key={s.id} href={storyLink(book, person.id, s)}>{esc(s.title)}</a>).reduce<React.ReactNode[]>((acc, el, i) => (i ? [...acc, ' · ', el] : [el]), [])}</p> : <p className="dim">A story is waiting to be discovered.</p>}
                  <p>{esc(t.question)}</p>
                  <button className="btn sm" onClick={e => onAsk(book.id, person.id, t.id, e.currentTarget, e.currentTarget.parentElement!.querySelector<HTMLElement>('.topic-feedback')!)}>Send this question to {esc(person.call)}</button>
                  <p className="topic-feedback" role="status"></p>
                </article>
              ))}
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}

export function Discover({ bid, pid }: { bid?: string; pid?: string }) {
  const S = state();
  const book = bid ? S.books.find(x => x.id === bid) : S.books.find(x => x.id === S.book);
  const [ready, setReady] = useState(false);
  const { toast } = useUi();
  useEffect(() => { if (book) loadDrafts(book.id).then(() => setReady(true)); }, [book?.id]);
  const onAsk = useCallback(async (bookId: string, personId: string, topicId: string, btn: HTMLButtonElement, feedback: HTMLElement) => {
    const topic = allTopics().find(t => t.id === topicId);
    if (!topic) return;
    btn.disabled = true;
    try {
      const questions: Question[] = await api('/api/questions?book=' + encodeURIComponent(bookId));
      const existing = questions.find(q => q.person === personId && (q.topicIds || []).includes(topic.id) && q.status === 'pending');
      if (!existing) await api('/api/questions', { method: 'POST', body: { book: bookId, person: personId, text: topic.question, topicIds: [topic.id], by: S.users.find(u => u.id === S.cur)?.name } });
      feedback.innerHTML = `Question waiting in <a href="#/questions/${esc(bookId)}">Family questions</a>. They can answer whenever they feel ready.`;
      btn.textContent = 'Question sent';
    } catch (error) { feedback.textContent = (error as Error).message; btn.disabled = false; }
  }, []);
  if (!book) return <p className="dim">No book selected.</p>;
  if (!ready) return <div className="archive-wrap"><p role="status">Opening conversation topics…</p></div>;
  return (
    <div className="archive-wrap">
      <nav className="archive-nav" aria-label="Family archive">
        <a className="btn sm" href={`#/book/${book.id}`}>Open book</a>
        <a className="btn sm" href={`#/questions/${book.id}`}>Family questions</a>
        <a className="btn sm" href={`#/timeline/${book.id}`}>Timeline</a>
      </nav>
      <Panel book={book} pid={pid} onAsk={onAsk} />
    </div>
  );
}
export { requireStore };
