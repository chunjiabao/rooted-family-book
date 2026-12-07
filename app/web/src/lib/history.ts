/* Prepared stories are fiction. Linked sources support the historical context only. Port of history.js. */
import { P } from '../data/demoData';
import type { AppState, HistoryContext, Person } from '../types';

export const contexts: HistoryContext[] = [
  { id: 'malaya-1941', year: 1941, date: '8 December 1941', title: 'The invasion of Malaya',
    text: 'Japanese forces landed at Kota Bharu on 8 December 1941. The campaign advanced down the peninsula toward Singapore.',
    source: 'Australian War Memorial', url: 'https://www.awm.gov.au/collection/E84717' },
  { id: 'malaysia-1969', year: 1969, date: '13 May 1969', title: 'The May 13 riots',
    text: 'Racial violence broke out in Kuala Lumpur on 13 May 1969. Survivors have described its lasting effects on their lives and neighbourhoods.',
    source: 'The Star / R.AGE · May 13: 50 Years Later', url: 'https://www.rage.com.my/may13/' },
];

export function installHistory(state: AppState) {
  if ((state as unknown as { historyVersion?: number }).historyVersion === 1) return;
  const book = state.books.find(b => b.id === 'b_lim');
  if (!book) return;
  if (!book.films.some(f => f.id === 'greatgrandma')) {
    const grandmother: Person = P('greatgrandma', 'Great-grandma', 'Tan Mei Lin', '陈美莲', 1920, 'Mandarin', 'Great-grandmother', -3, {
      place: 'Ipoh', sample: true,
      ch: [{
        id: 'sample_wartime_1941', y: 1941, title: 'The things we carried', place: 'Ipoh, Perak', scene: 'kampung',
        o: '消息传来的时候，我还很年轻。我们把重要的东西放进一个小布袋。后来我最记得的，是一家人坐在一起，把明天要做的事慢慢讲清楚。',
        en: 'I was still young when the news reached us. We put the things that mattered into a small cloth bag. What stayed with me was sitting together as a family, quietly working out what we would do the next day.',
        ms: 'Saya masih muda ketika berita itu sampai. Kami menyimpan barang yang penting di dalam sebuah beg kain kecil. Yang paling saya ingat ialah kami duduk sekeluarga, berbincang dengan tenang tentang apa yang hendak dilakukan esok.',
        sum: 'A fictional family account of preparing for uncertainty during the war. The personal details are written for this demo.',
        sample: true, context: 'malaya-1941', by: 'Rooted sample collection',
        ask: ['What objects did your own family keep through difficult times?'],
      }],
    });
    book.films.push(grandmother);
    const ma = book.films.find(f => f.id === 'sample');
    if (ma && !ma.par) ma.par = grandmother.id;
  }
  const kong = book.films.find(f => f.id === 'ahkong');
  if (kong && !kong.ch.some(c => c.id === 'sample_may13_1969')) kong.ch.push({
    id: 'sample_may13_1969', y: 1969, title: 'Waiting for word from home', place: 'Kuala Lumpur', scene: 'shophouse',
    o: '那年五月，我去吉隆坡探亲。外面很不安静，我们留在屋里，等家人的消息。后来我总跟孩子说，平平安安坐在一起吃一餐饭，是很珍贵的事。',
    en: 'That May, I was visiting relatives in Kuala Lumpur. There was unrest outside, and we stayed indoors, waiting for news from family. Afterwards, I would tell the children how precious it is to sit together and share a meal in peace.',
    ms: 'Pada bulan Mei itu, saya melawat saudara di Kuala Lumpur. Keadaan di luar tidak tenteram. Kami berada di dalam rumah, menunggu khabar keluarga. Selepas itu, saya selalu memberitahu anak-anak betapa berharganya dapat makan bersama dalam keadaan aman.',
    sum: 'A fictional account of a family waiting for news during May 1969, written to invite a gentle conversation about everyday life and peace.',
    sample: true, context: 'malaysia-1969', by: 'Rooted sample collection',
    ask: ['Is there a memory from that time you feel comfortable sharing? It is fine to skip.'],
  });
  (state as unknown as { historyVersion?: number }).historyVersion = 1;
}
