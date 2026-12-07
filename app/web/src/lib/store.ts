/* Central store: port of app.js state + helpers (books, users, drafts, spread
   computation, modals, toast, confirm2, player support helpers). */
import { sampleState } from '../data/demoData';
import { installHistory, contexts } from './history';
import type { AppState, Book, Chapter, Draft, Person, User } from '../types';
import { svgScene } from '../data/demoData';

export const KEY = 'rooted_book_v1';
export const BOOKC = ['#5e2c26', '#1f3a4a', '#3d3a1e', '#3a2448', '#24402f'];
export const RELS: [string, number][] = [['Grandmother', -2], ['Grandfather', -2], ['Great-grandmother', -3], ['Great-grandfather', -3], ['Mother', -1], ['Father', -1], ['Aunt', -1], ['Uncle', -1], ['Sibling', 0], ['Cousin', 0], ['Spouse', 0], ['Child', 1], ['Other', 0]];

export function freshState(): AppState {
  const s = sampleState() as unknown as AppState;
  return { landed: false, cur: s.cur || 'u_jh', users: s.users, books: s.books, elder: false, lang: 'en', reduced: false, theme: 'dark', pos: {}, route: '', activeCall: null, book: 'b_lim' };
}
let RESETTING = false;
export function clearBrowserState() { try { localStorage.clear(); } catch { /* ignore */ } try { sessionStorage.clear(); } catch { /* ignore */ } }

let S: AppState;
export const state = () => S;
export function loadState(): AppState {
  let s: AppState | null = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { s = null; }
  if (!s || !s.books || !s.users) s = freshState();
  if (s.theme !== 'light') s.theme = 'dark';
  if ((s as unknown as { shelfLibraryVersion?: number }).shelfLibraryVersion === 1) {
    const previewBooks = new Set(['b_tan', 'b_rahman', 'b_desilva', 'b_nair']);
    s.books = s.books.filter(book => !(book.sampleCollection && previewBooks.has(book.id)));
    for (const id of previewBooks) if (s.pos) delete s.pos[id];
    if (previewBooks.has(s.book)) s.book = 'b_lim';
    delete (s as unknown as { shelfLibraryVersion?: number }).shelfLibraryVersion;
  }
  S = s;
  installHistory(S);
  return S;
}
export function save() {
  if (RESETTING) return;
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage full */ }
}
export function markResetting() { RESETTING = true; }

/* server-side app data */
export const APP: {
  config: Record<string, unknown> | null;
  manifest: Record<string, { sources: { src: string; type: string }[]; origin: string }>;
  scripts: { ok?: boolean; stories?: { id: string; original: string; en?: string; title?: string; today?: boolean; year?: number; place?: string }[] } | null;
  drafts: Record<string, Draft[]>;
} = { config: null, manifest: {}, scripts: null, drafts: {} };

/* ---------------------------------------------------------------- selectors */
export const U = (): User => S.users.find(u => u.id === S.cur) || S.users[0];
export const bookById = (id: string): Book | undefined => S.books.find(b => b.id === id);
export const booksOf = (uid: string): Book[] => S.books.filter(b => b.films.some(f => f.user === uid));
export const meIn = (b: Book): Person | undefined => b.films.find(f => f.user === S.cur);
export const pById = (b: Book, id: string): Person | undefined => b.films.find(f => f.id === id);
export const userOf = (id: string): User | undefined => S.users.find(u => u.id === id);
export const yl = (c: Chapter): string => c.today ? 'Today' : (c.y ? String(c.y) : '');
export const ckey = (c: Chapter): number => c.today ? 99999 : (c.y || 99990);
export function people(b: Book) { return b.films.slice().sort((x, y) => (x.gen ?? 0) - (y.gen ?? 0)); }
export function chOf(f: Person) { return f.ch.slice().sort((a, b) => ckey(a) - ckey(b)); }
export function draftsOf(bid: string, pid: string) { return (APP.drafts[bid] || []).filter(d => d.person === pid).sort((a, b) => (a.created || 0) - (b.created || 0)); }
export interface Spread { k: string; pid?: string; cid?: string; did?: string; n?: number }
export function spreads(b: Book): Spread[] {
  const L: Spread[] = [{ k: 'intro' }, { k: 'tree' }];
  for (const f of people(b)) {
    L.push({ k: 'person', pid: f.id });
    chOf(f).forEach((c, i) => L.push({ k: 'ch', pid: f.id, cid: c.id, n: i + 1 }));
    draftsOf(b.id, f.id).forEach(d => L.push({ k: 'draft', pid: f.id, did: d.id }));
  }
  L.push({ k: 'end' });
  return L;
}
export function recFor(c: Chapter) {
  if (c.rec) return { sources: [{ src: c.rec, type: '' }], origin: 'attached' };
  return /^am\d$/.test(c.id) ? (APP.manifest[c.id] || null) : null;
}
export function face(f: Person, big?: boolean): string {
  if (f.photo) return `<img src="${esc(f.photo)}" alt=""${f.photoCss ? ` style="${esc(f.photoCss)}"` : ''}>`;
  const c = (f.ch || []).slice().sort((a, b) => ckey(a) - ckey(b))[0];
  return c ? svgScene(c.scene) : esc((f.call || f.name || '?').trim()[0]);
}
export { face as faceHtml };

/* ---------------------------------------------------------------- misc helpers */
export function esc(s: unknown): string {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
}
export function hashCode(s: string) { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; }
export function splitClauses(t: string) { return (t.match(/[^，。！？；、,.!?;]+[，。！？；、,.!?;]*\s*/g) || [t]).filter(Boolean); }
export function waveBars(seed: string) {
  let h = hashCode(seed);
  return Array.from({ length: 56 }, () => { h = (h * 1103515245 + 12345) >>> 0; return `<i style="height:${22 + (h % 78)}%"></i>`; }).join('');
}
export const fmt = (s: number) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
export function readFileAsDataURL(file: File) { return new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.onerror = rej; r.readAsDataURL(file); }); }
export async function shrinkImage(file: File, max = 1100): Promise<string> {
  const url = await readFileAsDataURL(file);
  const img = new Image(); img.src = url; await img.decode();
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k;
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .82);
}
export function newId(prefix: string) { return prefix + '_' + Math.random().toString(36).slice(2, 8); }
export function makePerson(id: string, call: string, name: string, zh: string, born: number | null, lang: string, rel: string, gen: number, extra: Partial<Person> = {}): Person {
  return { id, call, name, zh, born, lang, rel, gen, place: '', mem: [], ch: [], traits: [], ...extra };
}
export { contexts as historyContexts };
