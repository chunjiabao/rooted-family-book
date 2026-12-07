/* App shell — header #top, hash routing across the nine views, global data-act
   handling (book actions, modals), toast, pill, language/translation segment,
   elderly mode, demo reset, boot config fetch. Mirrors app.js behaviour. */
import { useCallback, useEffect, useMemo, useState } from 'react';
import './styles.css';
import { AuthProvider, useAuth, setDemoUserId } from './lib/auth';
import { UiProvider, useUi } from './lib/ui';
import { I18nContext, setLanguage } from './lib/i18n';
import {
  APP, esc, face, pById, save, spreads, state, loadState, freshState,
  clearBrowserState, markResetting, U, bookById,
} from './lib/store';
import { Landing } from './components/Landing';
import { Shelf } from './components/Shelf';
import { BookView, playChapter, seekPlayer, Player } from './components/Book';
import { ElderView } from './components/ElderView';
import { CallView, startNewCall, startContinueCall, callIsLive, stopCallForUnload, discardLiveCall } from './components/CallView';
import { Review } from './components/Review';
import { Discover } from './components/Discover';
import { Questions } from './components/Questions';
import { Timeline } from './components/Timeline';
import { SignInScreen, FamilyAdmin } from './components/AuthScreens';
import {
  usersModal, settingsModal, addPersonModal, editPersonModal, addStoryModal,
  moreModal, editDraftModal, startFamilyModal, talkChoiceModal, publishDraft, discardDraft,
} from './lib/modals';
import type { AppState, StoryLang } from './types';

type View = 'landing' | 'shelf' | 'book' | 'elder' | 'call' | 'discover' | 'questions' | 'timeline' | 'review' | 'signin' | 'family';

function App() {
  const auth = useAuth();
  const { toast, toastMsg, openModal, closeModal, modal } = useUi();
  const [uiLang, setUiLangState] = useState(localStorage.getItem('rooted_ui_language') || 'en');
  const [, setTick] = useState(0);
  const rerender = () => setTick(x => x + 1);
  const [route, setRoute] = useState(() => location.hash.replace(/^#\/?/, ''));
  const [showFamily, setShowFamily] = useState(false);
  const [pendingStory, setPendingStory] = useState<{ bid: string; pid: string; about?: { title: string; y?: number | null; today?: boolean; place?: string; o?: string; en?: string } } | null>(null);
  const S: AppState = state();

  const nav = useCallback((h: string) => { if (location.hash === h) setRoute(location.hash.replace(/^#\/?/, '')); else location.hash = h; }, []);
  const setActive = useCallback((id: string | null, name?: string) => { const s = state(); s.activeCall = id ? { id, name } : null; save(); rerender(); }, []);

  useEffect(() => {
    const onHash = () => { setRoute(location.hash.replace(/^#\/?/, '')); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // expose callbacks used by modals
  useEffect(() => {
    (window as unknown as Record<string, unknown>).__rootedNav = nav;
    (window as unknown as Record<string, unknown>).__rootedFreshState = freshState;
    (window as unknown as Record<string, unknown>).__rootedSwitchUser = (id: string) => {
      const s = state(); const u = s.users.find(x => x.id === id); if (!u) return;
      s.cur = id; s.elder = !!u.elder; save(); closeModal(); rerender();
      toast('Now using Rooted as ' + u.name);
      if (u.elder) {
        const b = s.books.find(x => x.films.some(f => f.user === id));
        const f = b && b.films.find(x => x.user === id);
        return nav(b ? `#/elder/${b.id}/${f!.id}` : '#/shelf');
      }
      nav('#/shelf');
    };
    (window as unknown as Record<string, unknown>).__rootedResetDemo = async () => {
      try { Player.stop(); } catch { /* ignore */ }
      try { speechSynthesis.cancel(); } catch { /* ignore */ }
      markResetting();
      try { await fetch('/api/reset', { method: 'POST' }); } catch { /* ignore */ }
      clearBrowserState();
      location.replace('/');
    };
  }, [nav, toast, closeModal]);

  // boot: load config/manifest/scripts
  useEffect(() => {
    (async () => {
      const [cfg, man, sc] = await Promise.all([
        api2('/api/config').catch(() => null),
        api2('/api/manifest').catch(() => ({})),
        api2('/api/scripts').catch(() => null),
      ]);
      APP.config = cfg; APP.manifest = man || {}; APP.scripts = sc;
      applyScripts(); save(); rerender();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function applyScripts() {
    const sc = APP.scripts;
    for (const b of S.books) {
      const ma = b.films.find(f => f.id === 'sample');
      if (ma) {
        ma.lang = 'Malaysian Mandarin and Hokkien';
        if (sc && (sc as { ok?: boolean; stories?: { id: string; original: string; en?: string; title?: string; today?: boolean; year?: number; place?: string }[] }).ok) {
          for (const st of (sc as { stories: { id: string; original: string; en?: string; title?: string; today?: boolean; year?: number; place?: string }[] }).stories) {
            const c = ma.ch.find(x => x.id === st.id);
            if (!c) continue;
            c.o = st.original; c.src = 'content/ah_ma_stories.md';
            if (!c.edited) { c.en = st.en || c.en; c.title = st.title || c.title; c.today = st.today; if (st.year) c.y = st.year; if (st.place && !/,/.test(c.place || '')) c.place = st.place; }
            c.lang = 'Malaysian Mandarin';
          }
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

  // parse route
  const parsed = useMemo(() => {
    const [v, a, b] = route.split('/');
    return { v, a: a ? decodeURIComponent(a) : undefined, b: b !== undefined ? decodeURIComponent(b) : undefined };
  }, [route]);
  const view: View = showFamily ? 'family' : (parsed.v && ['shelf', 'book', 'elder', 'call', 'discover', 'questions', 'timeline', 'review'].includes(parsed.v) ? parsed.v as View : 'landing');
  const onCallOrReview = view === 'call' || view === 'review';

  // save route except during call/review
  useEffect(() => {
    if (!onCallOrReview && parsed.v) { S.route = location.hash; save(); }
  }, [route]); // eslint-disable-line react-hooks/exhaustive-deps

  // body class mirrors the vanilla version
  useEffect(() => {
    document.body.className = 'v-' + view + (S.elder ? ' elder' : '') + (S.reduced ? ' reduced' : '');
    window.scrollTo(0, 0);
  }, [view, S.elder, S.reduced]);

  const setLang = (l: string) => { setLanguage(l); setUiLangState(l); const s = state(); if (['en', 'zh', 'ms'].includes(l)) s.lang = l as StoryLang; save(); rerender(); };

  const toggleElder = () => {
    const s = state();
    s.elder = !s.elder; save(); rerender();
    if (s.elder) {
      const b = bookById(s.book) || s.books[0];
      const f = b && b.films.find(x => x.user && state().users.find(u => u.id === x.user)?.elder);
      nav(f ? `#/elder/${b!.id}/${f.id}` : `#/elder/${b!.id}`);
      toast('Elderly mode on: bigger buttons, fewer choices');
    } else {
      const h = location.hash.split('/');
      if (h[1] === 'elder') { const b = bookById(h[2]); nav(b ? `#/book/${b.id}` : '#/shelf'); }
      toast('Elderly mode off');
    }
  };

  /* -------- book actions (delegated from BookView) -------- */
  const bookAction = (act: string, el: HTMLElement) => {
    const bid = bookBid;
    const S2 = state();
    const goBook = (b: string, i: number) => nav(`#/book/${b}/${i}`);
    switch (act) {
      case 'person': return goBook(bid, spreads(bookById(bid)!).findIndex(s => s.k === 'person' && s.pid === el.dataset.id));
      case 'gotoCh': {
        const b = bookById(bid);
        return goBook(bid, spreads(b!).findIndex(s => s.k === 'ch' && s.pid === el.dataset.pid && s.cid === el.dataset.cid));
      }
      case 'play': return playChapter(bid, el.dataset.cid!, toast);
      case 'seek': return seekPlayer({ currentTarget: el, clientX: el.getBoundingClientRect().left + el.getBoundingClientRect().width / 2 });
      case 'more': return moreModal(bid, el.dataset.pid!, el.dataset.cid!, openModal, closeModal, toast, rerender, goBook, (b, p, cid2) => { const bb = bookById(b); const ff = pById(bb!, p); const cc = ff!.ch.find(x => x.id === cid2); talkMore(b, p, cc); });
      case 'addPerson': return addPersonModal(bid, openModal, closeModal, toast, rerender, goBook);
      case 'editPerson': return editPersonModal(bid, el.dataset.id!, openModal, closeModal, toast, rerender, goBook);
      case 'addStory': return addStoryModal(bid, el.dataset.id!, openModal, closeModal, toast, rerender, goBook, (b, p) => talkChoiceModal(b, p, openModal, closeModal, nav, setActive, toast));
      case 'editDraft': return editDraftModal(bid, el.dataset.id!, openModal, closeModal, toast, rerender, goBook);
      case 'talk': return talkChoiceModal(bid, el.dataset.id!, openModal, closeModal, nav, setActive, toast);
      case 'talkMore': {
        const b = bookById(bid), f = pById(b!, el.dataset.pid!), c = f!.ch.find(x => x.id === el.dataset.cid);
        return talkMore(b!.id, f!.id, c);
      }
      case 'publish': return publishDraft(bid, el.dataset.id!, toast, rerender);
      case 'discard': {
        const btn = el as HTMLButtonElement & { dataset: { armed?: string } };
        if (!btn.dataset.armed) { btn.dataset.armed = '1'; const old = btn.textContent; btn.textContent = 'Tap again to discard'; btn.classList.add('red'); setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = old; btn.classList.remove('red'); } }, 3500); return; }
        return discardDraft(bid, el.dataset.id!, toast, rerender, goBook);
      }
      default: return;
    }
  };
  const talkMore = (bid: string, pid: string, c?: { title: string; y?: number | null; today?: boolean; place?: string; o?: string; en?: string }) => {
    if (!c) return;
    startNewCall(bid, pid, { topic: `${c.today ? 'Today' : c.y || ''} · ${c.title}`, about: c }, nav, setActive, toast);
  };

  const bookBid = (() => {
    if (view === 'book' && parsed.a) return parsed.a;
    if (view === 'book') return S.book;
    if (['discover', 'questions', 'timeline'].includes(view)) return parsed.a || S.book;
    return S.book;
  })();
  void bookAction;

  // discover/questions/timeline select the book
  useEffect(() => { if (parsed.a && ['discover', 'questions', 'timeline'].includes(view)) { S.book = parsed.a; save(); } }, [route]); // eslint-disable-line

  const uiLangSel = (labelKey: string) => (
    <label className="app-language">{labelKey} <select data-ui-language aria-label="App language" value={uiLang} onChange={e => setLang(e.target.value)}>
      <option value="en">English</option><option value="zh">中文</option><option value="ms">Bahasa Melayu</option>
    </select></label>
  );

  // language switch should not lose form values: the select is controlled and
  // inputs keep their DOM values across the re-render because components keep state.
  const tLangButtons: { l: StoryLang; label: string; title: string }[] = [
    { l: 'en', label: 'English', title: 'Show English translation' },
    { l: 'ms', label: 'Malay', title: 'Show Bahasa Melayu translation' },
    { l: 'none', label: 'Original', title: '原文 only' },
  ];
  const bTitle = view === 'book' && bookBid ? (() => { const b = bookById(bookBid); return b ? b.title + (b.zh ? ' · ' + b.zh : '') : ''; })() : '';

  const header = (
    <header id="top" className="top" hidden={view === 'landing' || view === 'signin'}>
      <div className="tl">
        <button className="brand" id="tBrand" title="Home" onClick={() => nav(S.landed || auth.mode === 'demo' ? '#/shelf' : '#/')}>Rooted <span>家史</span></button>
        <button className="btn sm ghost" id="tBack" hidden={!(view === 'book' || view === 'elder')} onClick={() => nav('#/shelf')}>← Books</button>
        <span className="tbook" id="tBook">{bTitle}</span>
      </div>
      <div className="tr">
        {uiLangSel('App language')}
        <div className="seg" id="tLang" role="group" aria-label="Translation" hidden={view !== 'book'}>
          <span className="control-caption">Story text</span>
          {tLangButtons.map(b => <button key={b.l} data-l={b.l} title={b.title} className={S.lang === b.l ? 'on' : ''} onClick={() => { S.lang = b.l; save(); rerender(); }}>{b.label}</button>)}
        </div>
        <button className="btn sm ghost" id="tDiscover" onClick={() => nav('#/discover/' + S.book)}>Discover</button>
        <button className="btn sm ghost" id="tQuestions" onClick={() => nav('#/questions/' + S.book)}>Questions</button>
        <button className="btn sm ghost" id="tTimeline" onClick={() => nav('#/timeline/' + S.book)}>Timeline</button>
        <button className={`btn sm ghost ${S.elder ? 'on' : ''}`} id="tElder" aria-pressed={S.elder ? 'true' : 'false'} onClick={toggleElder}>👵 Elderly mode</button>
        <button className="btn sm ghost" id="tUser" onClick={() => usersModal(openModal)}>👤 <span id="tUserName">{esc(U().name)}</span></button>
        <button className="btn sm ghost" id="tGear" aria-label="Settings" onClick={() => settingsModal(openModal, toast, rerender)}>⚙ <span>Settings</span></button>
        {auth.mode === 'supabase' ? <button className="btn sm ghost" id="tFamily" onClick={() => setShowFamily(true)}>👨‍👩‍👧 Family</button> : null}
        {auth.mode === 'supabase' ? <button className="btn sm ghost" id="tSignOut" onClick={async () => { await auth.signOut(); nav('#/'); location.reload(); }}>Sign out</button> : null}
      </div>
    </header>
  );

  const pill = S.activeCall && !onCallOrReview ? (
    <div id="pill" className="pill" onClick={() => nav('#/call/' + S.activeCall!.id)}>● A call with {esc(S.activeCall.name || 'family')} is paused. <u>Return to it</u></div>
  ) : <div id="pill" className="pill" hidden />;

  const main = (() => {
    if (auth.mode === 'supabase' && !auth.ready) return <p className="dim" style={{ padding: 40 }}>Loading…</p>;
    if (auth.mode === 'supabase' && !auth.session && !showFamily) {
      // allow the sample family behind a link? The task: sign-in screen shown when configured and no session.
      return <SignInScreen />;
    }
    switch (view) {
      case 'landing': return <Landing onStart={() => startFamilyModal(openModal, closeModal, toast, rerender, nav, auth.mode === 'supabase' ? async (title, zh) => { try { const fam = await (await import('./lib/api')).api('/api/families', { method: 'POST', body: { title, zh } }); return fam.id; } catch (e) { toast((e as Error).message); } } : undefined)} onSample={() => { S.landed = true; save(); nav('#/shelf'); }} />;
      case 'shelf': return <Shelf onOpenBook={id => nav(`#/book/${id}`)} onStartFamily={() => startFamilyModal(openModal, closeModal, toast, rerender, nav)} />;
      case 'book': {
        const bid = parsed.a || S.book;
        return <BookView bid={bid} initial={parsed.b === undefined ? null : Number(parsed.b)} lang={S.lang} reduced={S.reduced} onAction={bookAction} />;
      }
      case 'elder': return <ElderView bid={parsed.a} pid={parsed.b}
        onPick={(b, p) => nav(`#/elder/${b}/${p}`)}
        onNew={(b, p) => startNewCall(b, p, {}, nav, setActive, toast)}
        onContinue={(b, p) => startContinueCall(b, p, nav, setActive, toast)}
        onListen={(b, p) => { const bb = bookById(b)!; const f = pById(bb, p)!; const first = bb.films.find(x => x.id === p); const chs = first ? first.ch.slice().sort((a, b2) => (a.today ? 99999 : (a.y || 99990)) - (b2.today ? 99999 : (b2.y || 99990))) : []; const i = chs.length ? spreads(bb).findIndex(s => s.k === 'ch' && s.pid === p && s.cid === chs[0].id) : spreads(bb).findIndex(s => s.k === 'person' && s.pid === p); nav(`#/book/${b}/${i}`); }}
        onExit={toggleElder} />;
      case 'call': return parsed.a ? <CallView sid={parsed.a} nav={nav} setActive={setActive} toast={toast} onLeave={(b, p) => nav(b && p ? `#/elder/${b}/${p}` : '#/shelf')} /> : null;
      case 'review': return parsed.a ? <Review sid={parsed.a} nav={nav} setActive={setActive} toast={toast} /> : null;
      case 'discover': return <Discover bid={bookBid} pid={parsed.b} />;
      case 'questions': return <Questions bid={bookBid} onRecordAnswer={(b, p, q) => startNewCall(b, p, { question: q }, nav, setActive, toast)} />;
      case 'timeline': return <Timeline bid={bookBid} />;
      case 'family': return <FamilyAdmin onDone={() => { setShowFamily(false); location.reload(); }} />;
      default: return <Landing onStart={() => startFamilyModal(openModal, closeModal, toast, rerender, nav)} onSample={() => { S.landed = true; save(); nav('#/shelf'); }} />;
    }
  })();

  // landing buttons use data-act attributes; delegate clicks at the app level
  const onRootClick = (e: React.MouseEvent) => {
    const t = (e.target as HTMLElement).closest('[data-act]') as HTMLElement | null;
    if (!t) return;
    if (t.tagName === 'A') e.preventDefault();
    const act = t.dataset.act!;
    if (act === 'startFamily') startFamilyModal(openModal, closeModal, toast, rerender, nav, auth.mode === 'supabase' ? async (title, zh) => { const { api } = await import('./lib/api'); try { const fam = await api('/api/families', { method: 'POST', body: { title, zh } }); return fam.id; } catch (err) { toast((err as Error).message); } } : undefined);
    if (act === 'sample') { S.landed = true; save(); nav('#/shelf'); }
    if (act === 'seek') seekPlayer({ currentTarget: t, clientX: e.clientX });
  };

  const i18nValue = useMemo(() => ({ lang: uiLang as 'en' | 'zh' | 'ms', setLang, t: (s: string | null | undefined) => s ?? '' }), [uiLang]);

  return (
    <I18nContext.Provider value={i18nValue}>
      <a className="skip" href="#main">Skip to content</a>
      {view === 'landing' ? <div className="landing-language-wrap">{uiLangSel('App language')}</div> : null}
      {header}
      <main id="main" onClick={onRootClick}>{main}</main>
      {pill}
      <div id="toast" className={`toast ${toastMsg ? 'on' : ''}`} role="status" aria-live="polite">{toastMsg}</div>
      <div id="modal" className="modal" hidden={!modal} onClick={e => { if ((e.target as HTMLElement).id === 'modal') closeModal(); }}>
        <div className="mbox" role="dialog" aria-modal="true" aria-label={modal?.label || 'Rooted'}>
          <button className="mx" id="mClose" aria-label="Close" onClick={closeModal}>✕</button>
          <div className="app-language modal-language-wrap">{uiLangSel('App language')}</div>
          <div id="mBody">{modal?.body}</div>
        </div>
      </div>
    </I18nContext.Provider>
  );
}

async function api2(url: string) {
  const r = await fetch(url);
  return r.json();
}

export function Rooted() {
  // ?reset=1 handling before anything loads
  if (/[?&]reset=1/.test(location.search)) {
    clearBrowserState();
    fetch('/api/reset', { method: 'POST' }).catch(() => {});
    history.replaceState(null, '', '/');
  }
  loadState();
  return (
    <AuthProvider>
      <UiProvider>
        <App />
      </UiProvider>
    </AuthProvider>
  );
}
export { setDemoUserId, face as faceHtml, esc, pById, spreads, stopCallForUnload, callIsLive, discardLiveCall };
