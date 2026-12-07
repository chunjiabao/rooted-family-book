/* Prepared stories are fiction. Linked sources support the historical context only. Port of history.js. */
import { P } from '../data/demoData';
import type { AppState, HistoryContext, Person } from '../types';

export const contexts: HistoryContext[] = [
  { id: 'malaya-1941', year: 1941, date: 'December 1941 – 1945', title: 'The Japanese occupation of Malaya',
    text: 'The Japanese invasion of Malaya began in December 1941. Japanese occupation continued until 1945, profoundly disrupting civilian life and the economy.',
    source: 'Australian War Memorial · Oxford Academic — Malaya Transformed', url: 'https://www.awm.gov.au/collection/E84717' },
  { id: 'malaysia-1969', year: 1969, date: '13 May 1969', title: 'The May 13 incident',
    text: 'The May 13, 1969 incident was a period of communal violence in Kuala Lumpur that led to emergency measures and curfews. It remains a sensitive and significant event in Malaysian history.',
    source: 'The Malaysian Bar — May 13: Truth and Reconciliation', url: 'https://www.malaysianbar.org.my/article/news/legal-and-general-news/general-news/may-13-1969-truth-and-reconciliation' },
  { id: 'emergency-1951', year: 1951, date: '1948–1960', title: 'The Malayan Emergency and the New Villages',
    text: 'During the Malayan Emergency (1948–1960), the Briggs Plan led to the relocation of many rural residents into controlled settlements known as New Villages, particularly from 1950 onwards.',
    source: 'Universiti Malaya — Development of Chinese New Villages', url: 'https://jpmm.um.edu.my/index.php/JCLC/article/view/29320' },
];

export function installHistory(state: AppState) {
  if ((state as unknown as { historyVersion?: number }).historyVersion === 2) return;
  const book = state.books.find(b => b.id === 'b_lim');
  if (!book) return;
  if (!book.films.some(f => f.id === 'greatgrandma')) {
    const grandmother: Person = P('greatgrandma', 'Great-grandma', 'Tan Mei Lin', '陈美莲', 1920, 'Mandarin', 'Great-grandmother', -3, {
      place: 'Ipoh', sample: true,
      ch: [{
        id: 'sample_wartime_1941', y: 1941, title: 'The Things We Carried', place: 'Ipoh, Perak', scene: 'kampung',
        o: '那时候我才二十一岁，哪里懂什么叫战争。我们只知道外面越来越乱，街上的店一间一间关起来，平时熟悉的地方突然变得很陌生。家里没有什么值钱的东西。真要离开的时候，我就拿了一块旧布，把几件衣服、一点米，还有妈妈留给我的银手镯包起来。那个布包很小，却已经是我们当时所有舍不得丢下的东西。日本人统治的那几年，白米不是天天都有得吃的。我们在屋子旁边种番薯和木薯，有什么就煮什么。有时候一锅粥煮得很稀，大家却还是互相问，你吃饱了吗？那时候用过一种印着香蕉树的钞票，我们叫它香蕉钱。后来钱越来越不值钱，你手里拿着一大叠，也未必买得到一家人吃的东西。我记得隔壁有一户马来人家，知道我们家缺粮，偶尔会拿一点东西过来。我们有多余的木薯，也会分给他们。大家讲话不一样，但是肚子饿的时候，都是一样的。后来战争结束了，我才慢慢明白，活下来已经是一件很不容易的事情。那个银手镯我一直没有卖掉。以后如果你们看到它，不要只觉得它是一件旧东西。它跟着我们一家人走过了最难过的那些年。',
        en: 'I was only twenty-one when the war reached our lives. We packed a few clothes, some rice and my mother\'s silver bracelet into a small cloth bundle. During the occupation, we survived on whatever we could grow, sharing food with neighbours whenever possible. Money lost its value, but the kindness between families did not. I kept that silver bracelet because it had survived the hardest years with us.',
        ms: 'Saya baru berumur dua puluh satu tahun ketika perang sampai ke kehidupan kami. Kami membungkus beberapa helai pakaian, sedikit beras dan gelang perak ibu saya ke dalam sebungkus kain kecil. Semasa pendudukan, kami hidup dengan apa sahaja yang boleh ditanam, dan berkongsi makanan dengan jiran apabila boleh. Wang kehilangan nilainya, tetapi kebaikan antara keluarga tidak. Saya menyimpan gelang perak itu kerana ia bersama kami pada tahun-tahun yang paling sukar.',
        sum: 'A fictional family account of surviving the Japanese occupation in Ipoh: a small cloth bundle, home-grown tapioca and sweet potato, worthless banana money, and kindness shared between neighbours of different races. The silver bracelet she never sold became the family\'s oldest heirloom.',
        sample: true, context: 'malaya-1941', by: 'Rooted sample collection', eventId: 'e_occupation', obj: 'o_bracelet',
        ask: ['当时你们用什么东西代替白米？', '那个银手镯后来传给了谁？', 'What objects did your own family keep through difficult times?'],
      }],
    });
    book.films.push(grandmother);
  }
  // Content refresh: replace Great-grandma's fictional 1941 chapter with the expanded oral history.
  const gg = book.films.find(f => f.id === 'greatgrandma');
  if (gg) {
    const existing = gg.ch.find(c => c.id === 'sample_wartime_1941');
    if (existing) Object.assign(existing, {
      y: 1941, title: 'The Things We Carried', place: 'Ipoh, Perak', scene: 'kampung',
      o: '那时候我才二十一岁，哪里懂什么叫战争。我们只知道外面越来越乱，街上的店一间一间关起来，平时熟悉的地方突然变得很陌生。家里没有什么值钱的东西。真要离开的时候，我就拿了一块旧布，把几件衣服、一点米，还有妈妈留给我的银手镯包起来。那个布包很小，却已经是我们当时所有舍不得丢下的东西。日本人统治的那几年，白米不是天天都有得吃的。我们在屋子旁边种番薯和木薯，有什么就煮什么。有时候一锅粥煮得很稀，大家却还是互相问，你吃饱了吗？那时候用过一种印着香蕉树的钞票，我们叫它香蕉钱。后来钱越来越不值钱，你手里拿着一大叠，也未必买得到一家人吃的东西。我记得隔壁有一户马来人家，知道我们家缺粮，偶尔会拿一点东西过来。我们有多余的木薯，也会分给他们。大家讲话不一样，但是肚子饿的时候，都是一样的。后来战争结束了，我才慢慢明白，活下来已经是一件很不容易的事情。那个银手镯我一直没有卖掉。以后如果你们看到它，不要只觉得它是一件旧东西。它跟着我们一家人走过了最难过的那些年。',
      en: 'I was only twenty-one when the war reached our lives. We packed a few clothes, some rice and my mother\'s silver bracelet into a small cloth bundle. During the occupation, we survived on whatever we could grow, sharing food with neighbours whenever possible. Money lost its value, but the kindness between families did not. I kept that silver bracelet because it had survived the hardest years with us.',
      ms: 'Saya baru berumur dua puluh satu tahun ketika perang sampai ke kehidupan kami. Kami membungkus beberapa helai pakaian, sedikit beras dan gelang perak ibu saya ke dalam sebungkus kain kecil. Semasa pendudukan, kami hidup dengan apa sahaja yang boleh ditanam, dan berkongsi makanan dengan jiran apabila boleh. Wang kehilangan nilainya, tetapi kebaikan antara keluarga tidak. Saya menyimpan gelang perak itu kerana ia bersama kami pada tahun-tahun yang paling sukar.',
      sum: 'A fictional family account of surviving the Japanese occupation in Ipoh: a small cloth bundle, home-grown tapioca and sweet potato, worthless banana money, and kindness shared between neighbours of different races. The silver bracelet she never sold became the family\'s oldest heirloom.',
      sample: true, context: 'malaya-1941', by: 'Rooted sample collection', eventId: 'e_occupation', obj: 'o_bracelet',
      ask: ['当时你们用什么东西代替白米？', '那个银手镯后来传给了谁？', 'What objects did your own family keep through difficult times?'],
    });
  }
  const ma = book.films.find(f => f.id === 'sample');
  const grandmother = book.films.find(f => f.id === 'greatgrandma');
  if (ma && grandmother && !ma.par) ma.par = grandmother.id;
  const kong = book.films.find(f => f.id === 'ahkong');
  if (kong && !kong.ch.some(c => c.id === 'sample_may13_1969')) kong.ch.push({
    id: 'sample_may13_1969', y: 1969, title: 'Waiting for word from home', place: 'Kuala Lumpur', scene: 'shophouse',
    o: '那年五月，我去吉隆坡探亲。外面很不安静，我们留在屋里，等家人的消息。后来我总跟孩子说，平平安安坐在一起吃一餐饭，是很珍贵的事。',
    en: 'That May, I was visiting relatives in Kuala Lumpur. There was unrest outside, and we stayed indoors, waiting for news from family. Afterwards, I would tell the children how precious it is to sit together and share a meal in peace.',
    ms: 'Pada bulan Mei itu, saya melawat saudara di Kuala Lumpur. Keadaan di luar tidak tenteram. Kami berada di dalam rumah, menunggu khabar keluarga. Selepas itu, saya selalu memberitahu anak-anak betapa berharganya dapat makan bersama dalam keadaan aman.',
    sum: 'A fictional account of a family waiting for news during May 1969, written to invite a gentle conversation about everyday life and peace.',
    sample: true, context: 'malaysia-1969', by: 'Rooted sample collection', eventId: 'e_may13',
    ask: ['Is there a memory from that time you feel comfortable sharing? It is fine to skip.'],
  });
  (state as unknown as { historyVersion?: number }).historyVersion = 2;
}
