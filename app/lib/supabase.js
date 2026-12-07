// Supabase-backed data access layer, replacing app/lib/store.js (JSON file store).
// Same shapes as before (camelCase records the frontend already understands), plus familyId/userId.
import { createClient } from '@supabase/supabase-js';

const env = (k, d = '') => (process.env[k] ?? '').trim() || d;
const SUPABASE_URL = env('SUPABASE_URL');
const SUPABASE_SERVICE_KEY = env('SUPABASE_SERVICE_ROLE_KEY');

export const RECORDINGS_BUCKET = 'recordings';
export const PHOTOS_BUCKET = 'photos';

export function supabaseConfigured() { return !!(SUPABASE_URL && SUPABASE_SERVICE_KEY); }

let admin = null;
export function adminClient() {
  if (!admin) admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, { auth: { autoRefreshToken: false, persistSession: false } });
  return admin;
}

// Verify a browser access token and return the user id. Tokens come from Supabase Auth.
export async function authUser(req) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!token) return null;
  const sb = createClient(SUPABASE_URL, env('SUPABASE_ANON_KEY') || SUPABASE_SERVICE_KEY, { auth: { persistSession: false } });
  const { data, error } = await sb.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

export async function requireMembership(familyId, userId) {
  const sb = adminClient();
  const { data, error } = await sb.from('family_members').select('role').eq('family_id', familyId).eq('user_id', userId).maybeSingle();
  if (error) throw Object.assign(new Error(error.message), { status: 500 });
  return data?.role || null;
}

// Map DB rows to the shapes the existing frontend uses.
export const mapStory = r => ({
  id: r.id, book: r.family_id, person: r.person_id, status: r.status, title: r.title,
  y: r.today ? null : r.year, today: r.today, place: r.place || '', scene: r.scene || 'generic',
  original: r.original, sum: r.summary || '', en: r.en || '', ms: r.ms || '', aiSource: r.ai_source || '',
  origin: r.origin || 'call', by: r.by_name || '', src: r.script_source || '',
  topics: r.story_topics?.map(t => t.topic_id) || [], created: +new Date(r.created_at), updated: +new Date(r.updated_at),
  audio: r.audio || [],
});
export const mapQuestion = r => ({
  id: r.id, book: r.family_id, person: r.person_id, text: r.text, by: r.by_name,
  topicIds: r.topic_ids || [], status: r.status, answerStory: r.answer_story || undefined,
  deferredUntil: r.deferred_until ? +new Date(r.deferred_until) : undefined,
  sample: r.sample, created: +new Date(r.created_at),
});
export const mapSession = (r, messages, audio) => ({
  id: r.id, book: r.family_id, person: r.person_id, personName: r.person?.call_name || '',
  question: r.question, questionDecision: r.question_decision, mode: r.mode, status: r.status,
  memory: r.memory || '', topic: r.topic || '', lang: r.lang || '', consent: r.consent_at ? { agreed: true, at: +new Date(r.consent_at) } : null,
  messages: (messages || []).map(m => ({ role: m.role, text: m.text, t: +new Date(m.at) })),
  audio: (audio || []).map(a => ({ file: a.storage_path.split('/').pop(), path: a.storage_path, url: `/recordings/${a.storage_path}`, seg: a.seg, final: a.final, started: +new Date(a.created_at) })),
  created: +new Date(r.created_at), updated: +new Date(r.updated_at),
});
