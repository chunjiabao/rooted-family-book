/* Timeline — port of community.js showTimeline. */
import { useEffect, useState } from 'react';
import { APP, esc, state } from '../lib/store';
import { historyContexts, spreads } from '../lib/store';
import { loadDrafts } from '../lib/drafts';
import { Navigation } from './Questions';
import type { Book } from '../types';

interface Row { year: number | null; title: string; text: string; person?: string; place?: string; sample?: boolean; url?: string; context?: typeof historyContexts[0] }

export function Timeline({ bid }: { bid?: string }) {
  const S = state();
  const book = bid ? S.books.find(x => x.id === bid) : S.books.find(x => x.id === S.book);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!book) return;
    loadDrafts(book.id).then(() => setReady(true)).catch(e => setError(e.message));
  }, [book?.id]);
  if (!book) return <p className="dim">No book selected.</p>;
  if (error) return <div className="archive-wrap"><h1>Family timeline</h1><p role="alert">{esc(error)}</p></div>;
  if (!ready) return <div className="archive-wrap"><p role="status">Opening the family timeline…</p></div>;

  const rows: Row[] = [];
  for (const person of book.films) {
    for (const c of person.ch) rows.push({
      year: c.y || null, title: c.title, text: c.sample ? (c.en || '') : c.sum || c.en || c.o || '',
      person: person.call, place: c.place, sample: book.id === 'b_lim' || book.id === 'b_wong',
      url: `#/book/${book.id}/${spreads(book).findIndex(s => s.pid === person.id && s.cid === c.id)}`,
    });
  }
  for (const d of APP.drafts[book.id] || []) if (d.status === 'published') rows.push({
    year: (d.y as number) || null, title: d.title, text: d.sum || d.original || '',
    person: book.films.find(f => f.id === d.person)?.call || 'Family', place: d.place,
    sample: d.origin === 'rehearsal',
    url: `#/book/${book.id}/${spreads(book).findIndex(s => s.did === d.id)}`,
  });
  if (book.id === 'b_lim') for (const c of historyContexts) rows.push({ year: c.year, title: c.title, text: c.text, context: c });
  rows.sort((a, b) => (a.year || Infinity) - (b.year || Infinity) || Number(!!b.context) - Number(!!a.context));

  return (
    <div className="archive-wrap">
      <h1>A family through time</h1>
      <p className="lead">{esc(book.title)}. Follow a memory back to the person who shared it.</p>
      <Navigation book={book} active="timeline" />
      <p className="timeline-note">Historical context has linked sources. Prepared family accounts are labelled as samples. New published stories appear here with the year you confirmed; unknown dates stay undated.</p>
      <ol className="family-timeline">
        {rows.map((row, i) => (
          <li className={`timeline-entry ${row.context ? 'historical-context' : ''}`} key={i}>
            <div className="timeline-year">{row.context ? esc(row.context.date) : esc(row.year ? String(row.year) : 'Year unknown')}</div>
            <article>
              <p className="dim">{row.context ? 'Historical context' : `${esc(row.person || '')}${row.place ? ' · ' + esc(row.place) : ''}${row.sample ? ' · Sample story' : ''}`}</p>
              <h2>{esc(row.title)}</h2>
              <p data-i18n-skip>{esc(row.text || '')}</p>
              {row.context ? <a href={esc(row.context.url)} target="_blank" rel="noopener noreferrer">Read the background · {esc(row.context.source)}</a> : <a href={esc(row.url || '#')}>Open story in the book</a>}
            </article>
          </li>
        ))}
        {rows.length === 0 ? <li>No stories yet. Publish your first memory to begin.</li> : null}
      </ol>
    </div>
  );
}
