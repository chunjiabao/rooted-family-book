/* Auth + family screens: sign-in/sign-up when Supabase is configured, plus the
   family management panel (create family, invite code, join by invite code).
   In demo mode a clear "Sample family (fictional)" label is always shown. */
import { useState } from 'react';
import { useAuth, setDemoUserId } from '../lib/auth';
import { api } from '../lib/api';

export function SignInScreen({ onBack }: { onBack?: () => void }) {
  const { signIn, signUp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <div className="authwrap">
      <div className="kick">Rooted · 家史 · an AI family historian</div>
      <h1>{mode === 'in' ? 'Welcome back' : 'Create your account'}</h1>
      <p className="lead">Sign in to keep your family books safe and to invite the rest of the family.</p>
      <form className="authform" onSubmit={async e => {
        e.preventDefault();
        setBusy(true); setError('');
        try {
          if (mode === 'in') await signIn(email, password);
          else await signUp(email, password, displayName);
        } catch (err) { setError((err as Error).message); }
        setBusy(false);
      }}>
        {mode === 'up' ? <label className="field"><span>Your name</span><input value={displayName} onChange={e => setDisplayName(e.target.value)} required placeholder="e.g. Jia Hui" /></label> : null}
        <label className="field"><span>Email</span><input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="you@example.com" /></label>
        <label className="field"><span>Password</span><input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} placeholder="At least 6 characters" /></label>
        <p role="alert">{error}</p>
        <div className="rbtns">
          <button className="btn amb" type="submit" disabled={busy}>{busy ? '…' : mode === 'in' ? 'Sign in' : 'Create account'}</button>
          <button className="btn ghost" type="button" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>
            {mode === 'in' ? 'New here? Create an account' : 'Already have an account? Sign in'}
          </button>
          {onBack ? <button className="btn ghost" type="button" onClick={onBack}>Continue with the sample family →</button> : null}
        </div>
      </form>
    </div>
  );
}

/* Family management: create a family (Supabase mode), invite codes, join by code. */
export function FamilyAdmin({ onDone }: { onDone?: () => void }) {
  const { mode, profile } = useAuth();
  const { toast } = { toast: (s: string) => alert(s) };
  const [title, setTitle] = useState('');
  const [zh, setZh] = useState('');
  const [colour, setColour] = useState('#5e2c26');
  const [code, setCode] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [busy, setBusy] = useState(false);
  const families = profile?.families || [];

  return (
    <div className="authwrap">
      <div className="kick">Your families</div>
      <h1>Family books</h1>
      {mode === 'demo' ? <p className="lead demo">Sample family (fictional). Create a family and invite codes need Supabase to be configured on the server.</p> : null}
      {families.length ? (
        <div className="urow-list">{families.map(f => <div className="urow" key={f.id}><div className="nm"><b>{f.title}</b>{f.zh ? ` ${f.zh}` : ''}<small>{f.role}</small></div><span className="chip">{f.demo ? 'Sample family (fictional)' : f.role}</span></div>)}</div>
      ) : <p className="dim">You have not joined a family yet.</p>}
      <h2>Create a family</h2>
      <form className="authform" onSubmit={async e => {
        e.preventDefault();
        setBusy(true);
        try {
          const fam = await api('/api/families', { method: 'POST', body: { title, zh, colour } });
          const inv = await api(`/api/families/${fam.id}/invite`, { method: 'POST', body: {} });
          setCode(inv.code);
          toast('Family created. Share the invite code.');
          onDone?.();
        } catch (err) { toast((err as Error).message); }
        setBusy(false);
      }}>
        <label className="field"><span>Family name</span><input value={title} onChange={e => setTitle(e.target.value)} required placeholder="The Tan family" /></label>
        <label className="field"><span>Chinese name (optional)</span><input value={zh} onChange={e => setZh(e.target.value)} placeholder="陈家" /></label>
        <label className="field"><span>Book colour</span><input type="color" value={colour} onChange={e => setColour(e.target.value)} /></label>
        <div className="rbtns"><button className="btn amb" type="submit" disabled={busy || !title}>Create family</button></div>
      </form>
      {code ? <p className="lead">Invite code for your family: <b className="invite-code">{code}</b> — share it with family members so they can join below.</p> : null}
      <h2>Join a family</h2>
      <form className="authform" onSubmit={async e => {
        e.preventDefault();
        setBusy(true);
        try { await api('/api/join', { method: 'POST', body: { code: joinCode } }); toast('Joined the family.'); onDone?.(); }
        catch (err) { toast((err as Error).message); }
        setBusy(false);
      }}>
        <label className="field"><span>Invitation code</span><input value={joinCode} onChange={e => setJoinCode(e.target.value)} required placeholder="e.g. 3f9ac2b1" /></label>
        <div className="rbtns"><button className="btn" type="submit" disabled={busy || !joinCode}>Join family</button></div>
      </form>
    </div>
  );
}

/* invite-code display helper used from the shelf header (owner only, Supabase mode) */
export async function makeInviteCode(familyId: string): Promise<string> {
  const r = await api(`/api/families/${familyId}/invite`, { method: 'POST', body: {} });
  return r.code;
}
export { setDemoUserId };
