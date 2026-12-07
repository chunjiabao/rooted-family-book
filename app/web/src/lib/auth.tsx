/* Auth: thin wrapper over @supabase/supabase-js. If VITE_SUPABASE_URL /
   VITE_SUPABASE_ANON_KEY are absent the app runs in DEMO mode: no auth, the
   x-demo-user header identifies the sample user, and sample families are used. */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { setAccessToken, setDemoUser, demoUser } from './authStore';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || '';
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || '';
export const AUTH_MODE: 'supabase' | 'demo' = SUPABASE_URL && SUPABASE_ANON_KEY ? 'supabase' : 'demo';

const sb: SupabaseClient | null = AUTH_MODE === 'supabase' ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

export interface Profile {
  id: string;
  name: string;
  email?: string;
  families?: { id: string; title: string; zh?: string; colour?: string; demo?: boolean; role: string }[];
}

interface AuthCtx {
  mode: 'supabase' | 'demo';
  ready: boolean;
  session: Session | null;
  profile: Profile | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthCtx>({
  mode: 'demo', ready: true, session: null, profile: null,
  signIn: async () => {}, signUp: async () => {}, signOut: async () => {},
});

async function loadProfile(): Promise<Profile | null> {
  if (AUTH_MODE !== 'supabase') {
    const u = demoUser() || 'u_jh';
    return { id: u, name: u === 'u_jh' ? 'Jia Hui' : u === 'u_ahma' ? 'Ah Ma' : u, demo: true } as Profile;
  }
  try {
    const r = await fetch('/api/me', { headers: { Authorization: 'Bearer ' + ((await sb!.auth.getSession()).data.session?.access_token || '') } });
    if (!r.ok) return null;
    const me = await r.json();
    return { id: me.id, name: me.name || me.id, families: me.families || [] };
  } catch { return null; }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(AUTH_MODE === 'demo');
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(AUTH_MODE === 'demo' ? { id: demoUser() || 'u_jh', name: 'Jia Hui' } : null);

  useEffect(() => {
    setDemoUser(localStorage.getItem('rooted_demo_user') || 'u_jh');
    if (AUTH_MODE !== 'supabase') { setReady(true); return; }
    sb!.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAccessToken(data.session?.access_token || null);
      if (data.session) loadProfile().then(p => { setProfile(p); setReady(true); }); else setReady(true);
    });
    const { data: sub } = sb!.auth.onAuthStateChange((_ev, s) => {
      setSession(s);
      setAccessToken(s?.access_token || null);
      if (!s) setProfile(null); else loadProfile().then(setProfile);
    });
    return () => sub.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = useMemo<AuthCtx>(() => ({
    mode: AUTH_MODE,
    ready,
    session,
    profile,
    async signIn(email: string, password: string) {
      if (AUTH_MODE !== 'supabase') throw new Error('Sign-in is only available when Supabase is configured.');
      const { error } = await sb!.auth.signInWithPassword({ email, password });
      if (error) throw error;
    },
    async signUp(email: string, password: string, displayName: string) {
      if (AUTH_MODE !== 'supabase') throw new Error('Sign-up is only available when Supabase is configured.');
      // create the user through the server (admin API, email confirmed immediately)
      const r = await fetch('/api/auth/signup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, displayName }) });
      if (!r.ok) { const d = await r.json().catch(() => ({})); throw new Error(d.error || 'Sign-up failed'); }
      const { error } = await sb!.auth.signInWithPassword({ email, password });
      if (error) throw error;
    },
    async signOut() {
      if (AUTH_MODE === 'supabase') await sb!.auth.signOut();
      localStorage.removeItem('rooted_demo_user');
      setDemoUser('u_jh');
      setAccessToken(null);
    },
  }), [ready, session, profile]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);

export function setDemoUserId(id: string) {
  localStorage.setItem('rooted_demo_user', id);
  setDemoUser(id);
}
