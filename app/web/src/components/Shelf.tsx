/* Shelf — port of showShelf() + Community.dashboard() family updates panel. */
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { APP, BOOKC, booksOf, draftsOf, esc, face, meIn, pById, state, spreads, U } from '../lib/store';
import { svgScene } from '../data/demoData';
import { loadDrafts } from '../lib/drafts';
import type { Book } from '../types';

function draftLink(book: Book, draftId: string) {
  return `#/book/${book.id}/${spreads(book).findIndex(s => s.did === draftId)}`;
}

function FamilyUpdates({ book }: { book: Book }) {
  const [content, setContent] = useState<string | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const questions = await api('/api/questions?book=' + encodeURIComponent(book.id));
        await loadDrafts(book.id);
        if (!alive) return;
        const drafts = APP.drafts[book.id] || [];
        const recent = drafts.filter(d => d.status === 'published').sort((a, b) => (b.created || 0) - (a.created || 0)).slice(0, 3);
        const pending = questions.filter((q: { status: string; person: string }) => q.status === 'pending' && pById(book, q.person));
        const discovery = DiscoveryPanel(book, pending.length);
        setContent(`<div class="archive-heading"><div><h2>Keep the conversation going</h2><p class="dim">${esc(book.title)} · ${pending.length} questions waiting</p></div>
          <nav class="archive-nav" aria-label="Family archive"><a class="btn sm" href="#/book/${esc(book.id)}">Open book</a><a class="btn sm" href="#/discover/${esc(book.id)}">Discover</a><a class="btn sm" href="#/questions/${esc(book.id)}">Family questions</a><a class="btn sm" href="#/timeline/${esc(book.id)}">Timeline</a></nav></div>
          ${pending.slice(0, 2).map((q: unknown) => { const qq = q as { text: string; sample?: boolean; person: string }; return `<p class="dashboard-question"><span ${qq.sample ? '' : 'data-i18n-skip'}>${esc(qq.text)}</span><a href="#/questions/${esc(book.id)}">Ask ${esc(pById(book, qq.person)!.call)}</a></p>`; }).join('')}
          <h3>Recently added to the book</h3>${recent.length ? recent.map(d => `<p><a data-i18n-skip href="${draftLink(book, d.id)}">${esc(d.title)}</a> <span class="dim">· ${esc(pById(book, d.person)?.call || 'Family')}</span></p>`).join('') : '<p class="dim">Your next published story will appear here. Drafts stay in the book for review.</p>'}${discovery}`);
      } catch { if (alive) setError(true); }
    })();
    return () => { alive = false; };
  }, [book.id]);
  if (error) return <p role="status">Family updates could not load.</p>;
  return <div dangerouslySetInnerHTML={{ __html: content || '<p role="status">Loading family updates…</p>' }} />;
}

/* discovery coverage panel, port of Discovery.panel() */
function DiscoveryPanel(book: Book, _pending: number) {
  const person = book.films[0];
  if (!person) return '';
  const drafts = APP.drafts[book.id] || [];
  const gs = coverageFn(person, drafts);
  return `<section class="discovery-panel"><div class="discovery-heading"><div><h2>Discover the untold</h2><p>There is always another story to share.</p></div></div>
    <p class="discovery-explainer">Each bar counts three conversation topics with saved stories. Open a topic to revisit stories or send a question. You can leave any topic unspoken.${['b_lim', 'b_wong'].includes(book.id) ? ' Prepared chapters contribute sample coverage.' : ''}</p>
    <div class="topic-bars">${gs.map(g => `<details class="topic-group"><summary><span class="topic-name">${esc(g.title)}</span><progress value="${g.count}" max="${g.total}">${g.count} / ${g.total}</progress><span class="topic-count">${g.count} of ${g.total}<small>${g.count === g.total ? 'Stories to revisit' : 'More to explore'}</small></span></summary><div class="topic-prompts">${g.topics.map(t => `<article><h3>${esc(t.label)}</h3>${t.stories.length ? `<p>${t.stories.map((s: { id: string; title: string; savedKind?: string }) => `<a data-i18n-skip href="#/book/${esc(book.id)}/${spreads(book).findIndex(sp => s.savedKind === 'chapter' ? (sp.pid === person.id && sp.cid === s.id) : sp.did === s.id)}">${esc(s.title)}</a>`).join(' · ')}</p>` : '<p class="dim">A story is waiting to be discovered.</p>'}<p>${esc(t.question)}</p></article>`).join('')}</div></details>`).join('')}</div></section>`;
}
// small indirection so the shelf module stays tidy
import { coverage as coverageFn } from '../lib/topics';

export function Shelf({ onOpenBook, onStartFamily }: { onOpenBook: (id: string) => void; onStartFamily: () => void }) {
  const S = state();
  const u = U();
  const bs = booksOf(u.id);
  const sample = S.books.some(b => b.id === 'b_lim');
  const selected = bs.find(b => b.id === S.book) || bs[0];
  return (
    <div className="shelfwrap">
      <div className="kick">{sample ? 'Sample · made up for the demo' : 'Your books'}</div>
      <h1>{esc(u.name)}'s family books</h1>
      <p className="lead">Every family you belong to has its own book. Open a book to see its family tree, people and stories. Using someone else's device? Tap 👤 to switch user.</p>
      <div className="shelf">
        {bs.map((b, i) => {
          const stories = b.films.reduce((a, f) => a + f.ch.length, 0) + (APP.drafts[b.id] || []).length;
          return (
            <div key={b.id}>
              <button className="bk" onClick={() => onOpenBook(b.id)} aria-label={`Open ${b.title}`}>
                <div className="cv" style={{ background: `linear-gradient(160deg,${b.c || BOOKC[i % 5]},#14100c)` }}>
                  <div className="art" dangerouslySetInnerHTML={{ __html: svgScene(b.id === 'b_lim' ? 'stall' : b.id === 'b_wong' ? 'factory' : 'kampung') }} />
                  <div className="tt">{b.zh ? <div className="zh">{esc(b.zh)}</div> : null}<b>{esc(b.title)}</b><small>{b.films.length} people · {stories} stories</small></div>
                </div>
              </button>
              <div className="bk who">You are <b>{esc((meIn(b) || {} as { call?: string }).call || u.name)}</b> in this book</div>
            </div>
          );
        })}
        <button className="bk new" onClick={onStartFamily}>
          <div className="cv"><b>+ New family book</b><small>Add names and relationships, then a first story</small></div>
        </button>
      </div>
      <section id="familyUpdates" className="family-updates" aria-label="Family updates">
        {selected ? <FamilyUpdates book={selected} /> : null}
      </section>
    </div>
  );
}
export { draftsOf };
