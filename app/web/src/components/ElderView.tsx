/* Elderly mode view — port of showElder(). */
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { chOf, esc, face, people, pById, state } from '../lib/store';
import type { CallSession, Book } from '../types';

export function ElderView({
  bid, pid, onPick, onNew, onContinue, onListen, onExit,
}: {
  bid?: string; pid?: string;
  onPick: (bid: string, pid: string) => void;
  onNew: (bid: string, pid: string) => void;
  onContinue: (bid: string, pid: string) => void;
  onListen: (bid: string, pid: string) => void;
  onExit: () => void;
}) {
  const S = state();
  const b: Book | undefined = (bid && S.books.find(x => x.id === bid)) || S.books[0];
  const [loading, setLoading] = useState(false);
  const [last, setLast] = useState<CallSession | null>(null);

  useEffect(() => { setLast(null); if (pid && b) {
    setLoading(true);
    api(`/api/sessions?book=${encodeURIComponent(b.id)}&person=${encodeURIComponent(pid)}`)
      .then((ss: CallSession[]) => setLast(ss.find(s => s.status === 'unfinished' || s.status === 'active') || null))
      .catch(() => setLast(null))
      .finally(() => setLoading(false));
  } }, [bid, pid, b?.id]);

  if (!b) return null;
  const f = pid ? pById(b, pid) : undefined;

  if (!f) {
    const elders = people(b).filter(x => (x.gen ?? 0) <= -1).slice(0, 4);
    return (
      <div className="elderwrap">
        <h1>谁要讲故事？ <span className="dim" style={{ fontSize: '.5em' }}>Who is telling a story?</span></h1>
        <div className="epick">
          {elders.map(x => (
            <button key={x.id} onClick={() => onPick(b.id, x.id)}>
              <div className="portrait" dangerouslySetInnerHTML={{ __html: face(x) }} />
              <div style={{ fontFamily: 'var(--serif)', fontSize: 30 }}>{esc(x.call)}</div>
              <div className="zh" style={{ color: 'var(--amb)', fontSize: 20 }}>{esc(x.zh || '')}</div>
            </button>
          ))}
        </div>
        <div className="esub" style={{ marginTop: 30 }}><button className="btn" onClick={onExit}>退出 · Exit elderly mode</button></div>
      </div>
    );
  }

  const lastMe = last && [...last.messages].reverse().find(m => m.role === 'me');
  const chs = chOf(f);
  return (
    <div className="elderwrap">
      <div className="portrait" dangerouslySetInnerHTML={{ __html: face(f) }} />
      <h1 data-i18n-skip>{esc(f.call)} <span className="zh">{esc(f.zh || '')}</span></h1>
      <p className="dim" style={{ fontSize: 20, margin: 0 }}>{esc(b.title)} · {chs.length} 个故事 stories</p>
      <div className="ebtns">
        <button className="ebig prim" onClick={() => onContinue(b.id, f.id)} disabled={!last || loading} style={!last ? { opacity: .5 } : undefined}>
          <span className="zh">继续上次的故事</span><small>Continue last story</small>
          {lastMe ? <span className="mem2 zh">上次讲到：「{esc(lastMe.text.slice(-22))}」</span> : <span className="mem2">没有未讲完的故事</span>}
        </button>
        <button className="ebig" onClick={() => onNew(b.id, f.id)}><span className="zh">讲一个新故事</span><small>Tell a new story</small></button>
      </div>
      <div className="esub">
        <button className="btn" onClick={() => onListen(b.id, f.id)}>📖 听我的故事 · My stories</button>
        <button className="btn" onClick={onExit}>退出 · Exit elderly mode</button>
      </div>
    </div>
  );
}
