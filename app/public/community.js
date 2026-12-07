/* Questions, recently published stories, and a source-linked chronological view. */
'use strict';
(function () {
  const R = window.Rooted;
  const { $, esc, api } = R;
  function navigation(book, active) {
    return `<nav class="archive-nav" aria-label="Family archive"><a class="btn sm" href="#/book/${esc(book.id)}">Open book</a><a class="btn sm" href="#/discover/${esc(book.id)}">Discover</a><a class="btn sm ${active === 'questions' ? 'on' : ''}" href="#/questions/${esc(book.id)}">Family questions</a><a class="btn sm ${active === 'timeline' ? 'on' : ''}" href="#/timeline/${esc(book.id)}">Timeline</a></nav>`;
  }
  function draftLink(book, draft) {
    return `#/book/${book.id}/${R.spreads(book).findIndex(s => s.did === draft.id)}`;
  }
  async function load(book) {
    const [questions] = await Promise.all([api('/api/questions?book=' + encodeURIComponent(book.id)), R.loadDrafts(book.id)]);
    return questions;
  }
  async function dashboard(el, book) {
    try {
      const questions = await load(book);
      if (!el.isConnected) return;
      const recent = (R.APP.drafts[book.id] || []).filter(d => d.status === 'published').sort((a, b) => b.created - a.created).slice(0, 3);
      const pending = questions.filter(q => q.status === 'pending' && R.pById(book, q.person));
      el.innerHTML = `<div class="archive-heading"><div><h2>Keep the conversation going</h2><p class="dim">${esc(book.title)} · ${pending.length} questions waiting</p></div>${navigation(book)}</div>
        ${pending.slice(0, 2).map(q => `<p class="dashboard-question"><span ${q.sample ? '' : 'data-i18n-skip'}>${esc(q.text)}</span><a href="#/questions/${esc(book.id)}">Ask ${esc(R.pById(book, q.person).call)}</a></p>`).join('')}
        <h3>Recently added to the book</h3>${recent.length ? recent.map(d => `<p><a data-i18n-skip href="${draftLink(book, d)}">${esc(d.title)}</a> <span class="dim">· ${esc(R.pById(book, d.person)?.call || 'Family')}</span></p>`).join('') : '<p class="dim">Your next published story will appear here. Drafts stay in the book for review.</p>'}${window.Discovery ? Discovery.panel(book) : ''}`;
    } catch {
      if (el.isConnected) el.innerHTML = `<p role="status">Family updates could not load.</p><button class="btn sm" data-act="archiveRetry">Try again</button>`;
    }
  }
  async function showQuestions(bid) {
    const book = R.bookById(bid);
    if (!book) return R.nav('#/shelf');
    R.S().book = bid; R.save(); R.setView('questions');
    const el = $('#vQuestions');
    el.innerHTML = '<div class="archive-wrap"><p role="status">Loading family questions…</p></div>';
    try {
      const questions = (await load(book)).filter(q => R.pById(book, q.person));
      if (!document.body.classList.contains('v-questions')) return;
      el.innerHTML = `<div class="archive-wrap"><h1>What have you always wanted to ask?</h1><p class="lead">Leave a question for someone in ${esc(book.title)}. They can answer in their own time, in their own words.</p>${navigation(book, 'questions')}
        <form id="questionForm" class="question-form"><label class="field"><span>Who would you like to ask?</span><select name="person">${book.films.map(f => `<option value="${esc(f.id)}">${esc(f.call)} · ${esc(f.name)}</option>`).join('')}</select></label><label class="field"><span>Your question</span><textarea name="text" required maxlength="1000" placeholder="What did a normal morning look like when you were young?"></textarea></label><div class="form-footer"><p id="questionError" role="alert"></p><button class="btn amb" type="submit">Save question</button></div></form>
        <h2>Waiting for a story</h2><div class="question-list">${questions.filter(q => q.status === 'pending').map(q => questionHTML(book, q)).join('') || '<p class="dim">No questions waiting. Start with something you are curious about.</p>'}</div>
        <h2>Answered together</h2><div class="question-list">${questions.filter(q => q.status === 'answered').map(q => questionHTML(book, q)).join('') || '<p class="dim">Publish an answer in the book and it will appear here.</p>'}</div>${questions.some(q => q.status === 'dismissed') ? `<h2>Set aside</h2>${questions.filter(q => q.status === 'dismissed').map(q => `<article class="question-row"><h3 data-i18n-skip>${esc(q.text)}</h3><p class="dim">${esc(R.pById(book, q.person).call)} chose to set this question aside.</p><button class="btn sm" data-act="reopenQuestion" data-id="${esc(q.id)}">Return to waiting questions</button></article>`).join('')}` : ''}</div>`;
      $('#questionForm').onsubmit = async e => {
        e.preventDefault(); const form = e.target, button = form.querySelector('button'); button.disabled = true;
        try { await api('/api/questions', { method: 'POST', body: { book: bid, person: form.person.value, text: form.text.value, by: R.U().name } }); await showQuestions(bid); }
        catch (error) { $('#questionError').textContent = error.message; button.disabled = false; }
      };
    } catch (error) {
      // No server (or server error): show the seeded sample questions so the demo still works.
      const samples = sampleQuestionsFor(book);
      if (samples.length) {
        el.innerHTML = `<div class="archive-wrap"><h1>What have you always wanted to ask?</h1><p class="lead">Leave a question for someone in ${esc(book.title)}. They can answer in their own time, in their own words.</p>${navigation(book, 'questions')}
          <p class="dim">Offline demo: showing sample family questions.</p>
          <h2>Waiting for a story</h2><div class="question-list">${samples.filter(q => q.status === 'pending').map(q => questionHTML(book, q)).join('')}</div>
          <h2>Answered together</h2><div class="question-list">${samples.filter(q => q.status === 'answered').map(q => questionHTML(book, q)).join('')}</div></div>`;
        return;
      }
      el.innerHTML = `<div class="archive-wrap"><h1>Family questions</h1><p role="alert">${esc(error.message)}</p><button class="btn" data-act="archiveRetry">Try again</button></div>`;
    }
  }
  /* Sample questions from data.js, seeded so the demo shows them without a server.
     Answered samples link to the book chapter that answers them. */
  function sampleQuestionsFor(book) {
    const list = (window.ROOTED_SAMPLE_DATA?.SAMPLE_QUESTIONS || []).filter(q => q.book === book.id && R.pById(book, q.person));
    return list.map(q => {
      const out = Object.assign({}, q, { sample: true });
      if (out.answerCid) {
        const i = R.spreads(book).findIndex(s => s.k === 'ch' && s.pid === q.person && s.cid === out.answerCid);
        if (i >= 0) out.answerChIdx = i;
      }
      return out;
    });
  }
  function questionHTML(book, q) {
    const person = R.pById(book, q.person);
    const draft = (R.APP.drafts[book.id] || []).find(d => d.id === q.answerStory && d.status === 'published');
    const sampleLink = q.answerChIdx !== undefined ? `<a class="btn sm" href="#/book/${esc(book.id)}/${q.answerChIdx}">Read the story that answers this</a>` : null;
    return `<article class="question-row"><p class="dim">For ${esc(person.call)} · Asked by ${esc(q.by)}${q.sample ? ' · Sample question' : ''}${q.deferredUntil > Date.now() ? ' · Saved for another day' : ''}</p><h3 ${q.sample ? '' : 'data-i18n-skip'}>${esc(q.text)}</h3><div class="archive-actions">${draft ? `<a class="btn sm" href="${draftLink(book, draft)}">Read and listen to the answer</a>` : sampleLink || `<button class="btn sm amb" data-act="answerQuestion" data-id="${esc(q.id)}" data-book="${esc(book.id)}" data-person="${esc(q.person)}">Record an answer</button><button class="btn sm" data-act="typeAnswer" data-id="${esc(q.id)}" data-book="${esc(book.id)}" data-person="${esc(q.person)}">Write an answer</button>`}</div><p class="question-error" role="alert"></p></article>`;
  }
  async function typeAnswer(button) {
    const book = R.bookById(button.dataset.book);
    const questions = await api('/api/questions?book=' + encodeURIComponent(book.id));
    const q = questions.find(q => q.id === button.dataset.id);
    if (!q) throw new Error('This question is no longer available. Reload the page.');
    R.openModal(`<h2>A story for the family</h2><p ${q.sample ? '' : 'data-i18n-skip'}>${esc(q.text)}</p><form id="answerForm"><label class="field"><span>Title</span><input name="title" required maxlength="160"></label><label class="field"><span>Their words</span><textarea name="original" required></textarea></label><div class="mrow"><label class="field"><span>Year, if known</span><input name="year" type="number" min="1800" max="2100"></label><label class="field"><span>Place, if known</span><input name="place"></label></div>${window.TopicGuide ? TopicGuide.choices(q.topicIds) : ''}<p id="answerError" role="alert"></p><button class="btn amb" type="submit">Save draft to book</button></form>`, el => {
      const clientId = crypto.randomUUID();
      $('#answerForm', el).onsubmit = async e => {
        e.preventDefault(); const f = e.target, submit = f.querySelector('button'); submit.disabled = true;
        try {
          const d = await api('/api/drafts', { method: 'POST', body: { book: book.id, person: q.person, question: q.id, clientId, topicIds: new FormData(f).getAll('topicIds'), title: f.elements.title.value, original: f.elements.original.value, y: f.elements.year.value, place: f.elements.place.value, origin: 'typed', by: R.U().name } });
          await R.loadDrafts(book.id); R.closeModal(); R.nav(draftLink(book, d));
        } catch (error) { $('#answerError', el).textContent = error.message; submit.disabled = false; }
      };
    });
  }
  async function showTimeline(bid) {
    const book = R.bookById(bid);
    if (!book) return R.nav('#/shelf');
    R.S().book = bid; R.save(); R.setView('timeline');
    const el = $('#vTimeline');
    el.innerHTML = '<div class="archive-wrap"><p role="status">Opening the family timeline…</p></div>';
    try {
      await R.loadDrafts(bid);
      const rows = [];
      for (const person of book.films) {
        for (const c of person.ch) rows.push({ year: c.y || null, title: c.title, text: c.sample ? c.en : c.sum || c.en || c.o, person: person.call, place: c.place, sample: bid === 'b_lim' || bid === 'b_wong', url: `#/book/${bid}/${R.spreads(book).findIndex(s => s.pid === person.id && s.cid === c.id)}` });
      }
      for (const d of R.APP.drafts[bid] || []) if (d.status === 'published') rows.push({ year: d.y || null, title: d.title, text: d.sum || d.original, person: R.pById(book, d.person)?.call || 'Family', place: d.place, sample: d.origin === 'rehearsal', url: draftLink(book, d) });
      if (bid === 'b_lim') for (const c of window.FamilyHistory.contexts) rows.push({ year: c.year, title: c.title, text: c.text, context: c });
      rows.sort((a, b) => (a.year || Infinity) - (b.year || Infinity) || Number(!!b.context) - Number(!!a.context));
      if (!document.body.classList.contains('v-timeline')) return;
      el.innerHTML = `<div class="archive-wrap"><h1>A family through time</h1><p class="lead">${esc(book.title)}. Follow a memory back to the person who shared it.</p>${navigation(book, 'timeline')}<p class="timeline-note">Historical context has linked sources. Prepared family accounts are labelled as samples. New published stories appear here with the year you confirmed; unknown dates stay undated.</p><ol class="family-timeline">${rows.map(row => `<li class="timeline-entry ${row.context ? 'historical-context' : ''}"><div class="timeline-year">${row.context ? esc(row.context.date) : esc(row.year || 'Year unknown')}</div><article><p class="dim">${row.context ? 'Historical context' : `${esc(row.person)}${row.place ? ' · ' + esc(row.place) : ''}${row.sample ? ' · Sample story' : ''}`}</p><h2>${esc(row.title)}</h2><p data-i18n-skip>${esc(row.text || '')}</p>${row.context ? `<a href="${esc(row.context.url)}" target="_blank" rel="noopener noreferrer">Read the background · ${esc(row.context.source)}</a>` : `<a href="${esc(row.url)}">Open story in the book</a>`}</article></li>`).join('') || '<li>No stories yet. Publish your first memory to begin.</li>'}</ol></div>`;
    } catch (error) {
      el.innerHTML = `<div class="archive-wrap"><h1>Family timeline</h1><p role="alert">${esc(error.message)}</p><button class="btn" data-act="archiveRetry">Try again</button></div>`;
    }
  }
  document.addEventListener('click', async e => {
    const button = e.target.closest('[data-act]');
    if (!button) return;
    try {
      if (button.dataset.act === 'reopenQuestion') { await api('/api/questions/' + button.dataset.id + '/reopen', { method: 'POST', body: {} }); return R.route(); }
      if (button.dataset.act === 'archiveRetry') return R.route();
      if (button.dataset.act === 'typeAnswer') return await typeAnswer(button);
      if (button.dataset.act === 'answerQuestion') {
        button.disabled = true;
        await window.Call.startNew(button.dataset.book, button.dataset.person, { question: button.dataset.id });
      }
    } catch (error) {
      button.disabled = false;
      const message = button.closest('article')?.querySelector('[role="alert"]');
      if (message) message.textContent = error.message; else R.toast(error.message);
    }
  });
  window.Community = { dashboard, showQuestions, showTimeline };
})();
