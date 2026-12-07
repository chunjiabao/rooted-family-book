// A tiny JSON-file store for call sessions and draft chapters. Lives in data/ (git-ignored).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export class Store {
  constructor(dir) {
    this.dir = dir;
    this.file = path.join(dir, 'store.json');
    this.recDir = path.join(dir, 'recordings');
    fs.mkdirSync(this.recDir, { recursive: true });
    this.load();
  }
  load() {
    try { this.db = JSON.parse(fs.readFileSync(this.file, 'utf8')); } catch { this.db = null; }
    if (!this.db || !this.db.sessions) this.reset();
    if (!Array.isArray(this.db.questions)) { this.db.questions = seedQuestions(); this.save(); }
  }
  save() {
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(this.db, null, 1));
    fs.renameSync(tmp, this.file);
  }
  reset() {
    for (const f of fs.existsSync(this.recDir) ? fs.readdirSync(this.recDir) : []) fs.rmSync(path.join(this.recDir, f), { force: true });
    this.db = { version: 2, sessions: seedSessions(), drafts: [], questions: seedQuestions() };
    this.save();
  }
  id(prefix) { return prefix + '_' + crypto.randomBytes(6).toString('hex'); }
}

function seedQuestions() {
  return [
    { id: 'q_sample_kuih', book: 'b_lim', person: 'sample', text: 'Ah Ma, how did you and Ah Kong first get to know each other at the kuih stall?', by: 'Jia Hui', status: 'pending', sample: true, created: Date.now() },
    { id: 'q_sample_recipe', book: 'b_lim', person: 'mama', text: 'What is one family recipe you would like us to remember?', by: 'Jia Hui', status: 'pending', sample: true, created: Date.now() },
  ];
}

// One unfinished conversation with Ah Ma from three days before, so "继续上次的故事" has something real to pick up.
function seedSessions() {
  const t = Date.now() - 3 * 864e5;
  return [{
    id: 's_seed_ahma_1997',
    book: 'b_lim', person: 'sample', personName: 'Ah Ma',
    mode: 'new', status: 'unfinished', seeded: true,
    created: t, updated: t + 6 * 60e3,
    topic: '1997 · back to the market',
    memory: 'Last time Ah Ma talked about 1997: the economy was very bad, Ah Kong\'s business nearly closed, and she went back to the market to sell kuih, up before dawn like when she was young. She sold kuih lapis and seri muka. She had just started to say "one day there was heavy rain, I..." and stopped there.',
    messages: [
      { role: 'ai', text: 'Ah Ma，九七年那时候，家里怎样了？', t: t },
      { role: 'me', text: '九七年经济很坏，钱一下子不值钱。你阿公的生意差点关门，我又回去巴刹卖 kuih，一样天还没亮就起身。', t: t + 60e3 },
      { role: 'ai', text: '哇，又要天还没亮就起身。那时候你卖什么 kuih？', t: t + 120e3 },
      { role: 'me', text: '卖 kuih lapis 和 seri muka。有一天下大雨，我……', t: t + 180e3 },
    ],
    audio: [],
  }];
}
