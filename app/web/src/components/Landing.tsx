/* Landing view — port of showLanding() with the same hero SVG scene. */
import { mini } from '../data/demoData';

export function Landing({ onStart, onSample }: { onStart: () => void; onSample: () => void }) {
  const hero = `<svg class="bg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="lg1" x1="0" x2="1"><stop offset="0" stop-color="#2b2a44"/><stop offset=".3" stop-color="#9a6a5e"/><stop offset=".55" stop-color="#b39a76"/><stop offset=".78" stop-color="#5b3242"/><stop offset="1" stop-color="#141220"/></linearGradient><linearGradient id="lg2" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#0e0c0a" stop-opacity="0"/><stop offset="1" stop-color="#0e0c0a"/></linearGradient></defs>
   <rect width="1600" height="900" fill="url(#lg1)"/><circle cx="1220" cy="250" r="190" fill="#ffd59a" opacity=".14"/><circle cx="1220" cy="250" r="30" fill="#fff1d6" opacity=".8"/>
   <path d="M0 560 Q 200 500 400 545 T 800 530 T 1200 548 T 1600 520 V900 H0Z" fill="#1a1612"/>
   <g transform="translate(250 560)">${mini('kampung', false)}</g><g transform="translate(700 545)">${mini('stall', false)}</g><g transform="translate(1150 552)">${mini('bus', true)}</g><g transform="translate(1450 530)">${mini('today', true)}</g>
   <rect width="1600" height="900" fill="url(#lg2)"/></svg>`;
  return (
    <>
      <section className="hero">
        <div dangerouslySetInnerHTML={{ __html: hero }} />
        <div className="hero-copy">
          <div className="kick">Rooted · 家史 · an AI family historian</div>
          <h1>Before the stories are gone.</h1>
          <p className="sub">Just talk. Rooted chats with your family in the language they're comfortable with, listens like a friend, and keeps every memory as a chapter in a family book, in their own voice and their own words.</p>
          <div className="langs"><span>Hokkien</span><span>广东话</span><span>华语</span><span>Bahasa Melayu</span><span>தமிழ்</span><span>English</span><span>Manglish also can</span></div>
          <div className="cta"><button className="btn amb" data-act="startFamily">Start your family →</button><button className="btn ghost" data-act="sample">See a sample family</button></div>
        </div>
      </section>
      <section className="sec"><div className="kick">How it works</div><h2>Three steps, no typing needed</h2>
        <div className="steps3">
          <div className="st3"><div className="n">1</div><b>Talk</b><p>Tap once and just talk, like a phone call. Rooted listens, answers like a Malaysian kawan, and every word shows on screen as it's said.</p><div className="demo">"Wah, selling kuih before dawn? Who helped you make them?"</div></div>
          <div className="st3"><div className="n">2</div><b>Rooted keeps it</b><p>Her recording and her exact words are kept together as a draft page. Translations and notes are kept separately, never mixed into her words.</p><div className="demo">1962 · Pasar Besar Ipoh · "天还没亮就起身做 kuih"</div></div>
          <div className="st3"><div className="n">3</div><b>The family book grows</b><p>Every person has their own page and chapters inside the family book. Ah Ma, Papa, the aunties, you: everyone tells their own.</p><div className="demo">Ah Ma's page · 9 chapters, in her own voice</div></div>
        </div></section>
      <section className="sec"><div className="kick">Why</div><h2>Most of us never asked</h2>
        <p className="lead" style={{ maxWidth: 1000, fontSize: 17 }}>Grandparents tell their stories in Hokkien or Cantonese; grandchildren reply in English. Voice notes sit in WhatsApp and nobody replays them. Rooted keeps their real words and makes them understandable to every generation.</p>
        <div className="cta"><button className="btn amb" data-act="startFamily">Start your family →</button></div></section>
    </>
  );
}

/* Landing + Shelf delegate their data-act clicks upward; App handles them. */
export function landingActs(): string[] { return ['startFamily', 'sample']; }
