// Types shared across the React port of Rooted.
export type Lang = 'en' | 'zh' | 'ms';
export type StoryLang = 'en' | 'ms' | 'none';

export interface Chapter {
  id: string;
  y?: number | null;
  today?: boolean;
  title: string;
  place?: string;
  scene?: string;
  photo?: string;
  o?: string;
  en?: string;
  ms?: string;
  sum?: string;
  people?: string[];
  ask?: string[];
  by?: string;
  lang?: string;
  src?: string;
  sample?: boolean;
  context?: string;
  edited?: boolean;
  rec?: string;
  link?: { pid: string; cid: string; label: string };
  eventId?: string;
  bg?: string;
  bgSource?: string;
  bgUrl?: string;
  obj?: string;
  inherited?: boolean;
  topicIds?: string[];
  updated?: number;
  convo?: { role: string; text: string }[];
}

export interface Trait { zh: string; en: string; why?: string; cid?: string }
export interface Mem { 0: string; 1: string; length: 2 }

export interface Person {
  id: string;
  call: string;
  name?: string;
  zh?: string;
  born?: number | null;
  lang?: string;
  rel?: string;
  gen?: number;
  place?: string;
  photo?: string;
  photoCss?: string;
  user?: string | null;
  par?: string;
  sp?: string;
  mem?: [string, string][];
  ch: Chapter[];
  traits?: Trait[];
  sample?: boolean;
  linked?: boolean;
  topicIds?: string[];
}

export interface Book {
  id: string;
  title: string;
  zh?: string;
  c?: string;
  films: Person[];
  intro?: string;
  sampleCollection?: boolean;
  demo?: boolean;
}

export interface User {
  id: string;
  name: string;
  elder?: boolean;
  by?: string;
}

export interface Draft {
  id: string;
  book: string;
  person: string;
  title: string;
  y?: string | number | null;
  place?: string;
  original?: string;
  en?: string;
  ms?: string;
  sum?: string;
  scene?: string;
  origin?: string;
  status?: string;
  created?: number;
  by?: string;
  audio?: { file?: string; url: string; seg?: number }[];
  transcript?: { role: string; text: string; typed?: boolean; control?: boolean; rehearsal?: boolean; source?: string; t?: number }[];
  questionText?: string;
  questionBy?: string;
  aiSource?: string;
  topicIds?: string[];
}

export interface CallMessage {
  role: 'me' | 'ai';
  text: string;
  t?: number;
  typed?: boolean;
  control?: boolean;
  rehearsal?: boolean;
  source?: string;
}

export interface CallSession {
  id: string;
  book: string;
  person: string;
  personName?: string;
  status: string;
  mode: 'new' | 'continue' | 'more';
  lang?: string;
  memory?: string;
  topic?: string;
  question?: string | null;
  questionText?: string;
  questionBy?: string;
  questionSample?: boolean;
  questionOffer?: { by: string; text: string; sample?: boolean } | null;
  questionDecision?: string | null;
  consent?: boolean;
  draftId?: string;
  topicIds?: string[];
  seeded?: boolean;
  messages: CallMessage[];
  audio?: { file?: string; url: string; seg?: number }[];
}

export interface Question {
  id: string;
  book: string;
  person: string;
  text: string;
  by?: string;
  status: string;
  sample?: boolean;
  answerStory?: string;
  topicIds?: string[];
  deferredUntil?: number;
  created?: number;
}

export interface AppConfig {
  provider?: string;
  model?: string;
  live?: boolean;
  missingKey?: string;
  tts?: string;
  stt?: string;
  auth?: string;
  linkVersion?: boolean;
}

export interface HeritageObject {
  id: string;
  name: string;
  zh: string;
  era: string;
  holder: string;
  storyIds: string[];
  passed: string;
  unknown: string;
  ask: string[];
}

export interface HistoryContext {
  id: string;
  year: number;
  date: string;
  title: string;
  text: string;
  source: string;
  url: string;
}

export interface AppState {
  landed: boolean;
  cur: string;
  users: User[];
  books: Book[];
  elder: boolean;
  lang: StoryLang;
  reduced: boolean;
  pos: Record<string, number>;
  route: string;
  activeCall: { id: string; name?: string } | null;
  book: string;
}
