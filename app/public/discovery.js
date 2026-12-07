'use strict';
(function () {
  const R = window.Rooted;
  const { esc, api, $ } = R;
  function storyLink(book, person, story) {
    const index = R.spreads(book).findIndex(s => story.savedKind === 'chapter' ? s.pid === person.id && s.cid === story.id : s.did === story.id);
    return `#/book/${book.id}/${index}`;
  }
  function panel(book, pid) {
    const person = R.pById(book, pid) || book.films[0];
    if (!person) return '';
    const groups = TopicGuide.coverage(person, R.APP.drafts[book.id] || []);
    return `<section class="discovery-panel" data-discovery-book="${esc(book.id)}"><div class="discovery-heading"><div><h2>Discover the untold</h2><p>There is always another story to share.</p></div><label>Whose stories?<select data-discovery-person aria-label="Choose whose topic coverage to explore">${book.films.map(f => `<option value="${esc(f.id)}" ${f.id === person.id ? 'selected' : ''}>${esc(f.call)}</option>`).join('')}</select></label></div>
      <p class="discovery-explainer">Each bar counts three conversation topics with saved stories. Open a topic to revisit stories or send a question. You can leave any topic unspoken.${['b_lim', 'b_wong'].includes(book.id) ? ' Prepared chapters contribute sample coverage.' : ''}</p>
      <div class="topic-bars">${groups.map(group => `<details class="topic-group"><summary><span class="topic-name">${esc(group.title)}</span><progress value="${group.count}" max="${group.total}" aria-label="${esc(group.title)} topics with a story">${group.count} / ${group.total}</progress><span class="topic-count">${group.count} of ${group.total}<small>${group.count === group.total ? 'Stories to revisit' : 'More to explore'}</small></span></summary><div class="topic-prompts">${group.topics.map(topic => `<article><h3>${esc(topic.label)}</h3>${topic.stories.length ? `<p>${topic.stories.map(story => `<a data-i18n-skip href="${storyLink(book, person, story)}">${esc(story.title)}</a>`).join(' · ')}</p>` : '<p class="dim">A story is waiting to be discovered.</p>'}<p>${esc(topic.question)}</p><button class="btn sm" data-act="askTopic" data-book="${esc(book.id)}" data-person="${esc(person.id)}" data-topic="${topic.id}">Send this question to ${esc(person.call)}</button><p class="topic-feedback" role="status"></p></article>`).join('')}</div></details>`).join('')}</div></section>`;
  }
  async function show(bid, pid) {
    const book = R.bookById(bid);
    if (!book) return R.nav('#/shelf');
    R.S().book = bid; R.save(); R.setView('discover');
    const el = $('#vDiscover');
    el.innerHTML = '<div class="archive-wrap"><p role="status">Opening conversation topics…</p></div>';
    try {
      await R.loadDrafts(bid);
      if (!document.body.classList.contains('v-discover')) return;
      el.innerHTML = `<div class="archive-wrap"><nav class="archive-nav" aria-label="Family archive"><a class="btn sm" href="#/book/${esc(bid)}">Open book</a><a class="btn sm" href="#/questions/${esc(bid)}">Family questions</a><a class="btn sm" href="#/timeline/${esc(bid)}">Timeline</a></nav>${panel(book, pid)}</div>`;
    } catch (error) {
      el.innerHTML = `<div class="archive-wrap"><h1>Discover the untold</h1><p role="alert">${esc(error.message)}</p><button class="btn" data-act="archiveRetry">Try again</button></div>`;
    }
  }
  document.addEventListener('change', e => {
    if (!e.target.matches('[data-discovery-person]')) return;
    const el = e.target.closest('[data-discovery-book]');
    const book = R.bookById(el.dataset.discoveryBook);
    el.outerHTML = panel(book, e.target.value);
  });
  document.addEventListener('click', async e => {
    const button = e.target.closest('[data-act="askTopic"]');
    if (!button) return;
    const topic = TopicGuide.groups.flatMap(g => g.topics).find(t => t.id === button.dataset.topic);
    button.disabled = true;
    const feedback = button.parentElement.querySelector('.topic-feedback');
    try {
      const questions = await api('/api/questions?book=' + encodeURIComponent(button.dataset.book));
      const existing = questions.find(q => q.person === button.dataset.person && (q.topicIds || []).includes(topic.id) && q.status === 'pending');
      if (!existing) await api('/api/questions', { method: 'POST', body: { book: button.dataset.book, person: button.dataset.person, text: window.I18n ? I18n.translate(topic.question) : topic.question, topicIds: [topic.id], by: R.U().name } });
      feedback.innerHTML = `Question waiting in <a href="#/questions/${esc(button.dataset.book)}">Family questions</a>. They can answer whenever they feel ready.`;
      button.textContent = 'Question sent';
    } catch (error) { feedback.textContent = error.message; button.disabled = false; }
  });
  window.Discovery = { panel, show };
})();
