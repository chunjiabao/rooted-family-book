/* Sample data and drawn scenes, carried over from reference/Rooted - Family Film.html (sample family, made up for the demo). */
const sky=(a,b)=>`<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="1600" height="900" fill="url(#s)"/>`;
const palm=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="#2a241d"><path d="M0 0 C 10 -120, 30 -240, 20 -330" stroke="#2a241d" stroke-width="16" fill="none"/>${[0,1,2,3,4,5].map(i=>`<path d="M20 -330 q ${-160+i*64} ${-60+Math.abs(i-2.5)*30} ${-200+i*80} ${40+Math.abs(i-2.5)*25}" stroke="#2a241d" stroke-width="10" fill="none"/>`).join('')}</g>`;
const SC={
 kampung:`${sky('#cdbb9c','#8d7a5f')}<rect y="640" width="1600" height="260" fill="#5d5141"/>${palm(180,700,1.1)}${palm(1380,690,1)}
  <g fill="#3b3128">${[520,620,980,1080].map(x=>`<rect x="${x}" y="520" width="14" height="150"/>`).join('')}<rect x="480" y="360" width="640" height="190"/></g>
  <path d="M430 380 L800 230 L1170 380 Z" fill="#6b6256"/><g fill="#211b16"><rect x="560" y="410" width="90" height="100"/><rect x="950" y="410" width="90" height="100"/></g>
  <g stroke="#3b3128" stroke-width="10">${[0,1,2,3,4].map(i=>`<line x1="${720+i*14}" y1="${560+i*28}" x2="${840+i*14}" y2="${560+i*28}"/>`).join('')}</g>
  <g stroke="#e9dfcc" stroke-opacity=".35" stroke-width="2">${Array.from({length:70},(_,i)=>`<line x1="${(i*97)%1600}" y1="${(i*53)%600}" x2="${(i*97)%1600-12}" y2="${(i*53)%600+40}"/>`).join('')}</g>`,
 school:`${sky('#e3d6bd','#a8977a')}<rect y="600" width="1600" height="300" fill="#6d604e"/><path d="M0 760 Q 800 620 1600 700 L1600 900 L0 900Z" fill="#8a7a62"/>
  <rect x="820" y="330" width="620" height="270" fill="#d8ccb4"/><rect x="800" y="300" width="660" height="40" fill="#4a4034"/>${[0,1,2,3,4].map(i=>`<rect x="${860+i*115}" y="390" width="70" height="80" fill="#3b3128"/>`).join('')}
  <rect x="1480" y="200" width="8" height="400" fill="#3b3128"/><rect x="1488" y="205" width="90" height="56" fill="#5b4e3f"/>
  <g transform="translate(420 560)" fill="#2a241d"><circle cx="0" cy="0" r="22"/><rect x="-20" y="22" width="40" height="70" rx="12"/><rect x="-18" y="90" width="12" height="60"/><rect x="6" y="90" width="12" height="60"/><rect x="18" y="30" width="34" height="40" rx="6"/></g>
  <circle cx="300" cy="200" r="70" fill="#f3e9d3" opacity=".7"/>`,
 stall:`${sky('#d9cbb0','#9c8a6d')}<rect y="620" width="1600" height="280" fill="#5f5243"/>${[0,1,2].map(i=>`<g transform="translate(${180+i*480} 0)"><path d="M0 380 L360 380 L330 300 L30 300Z" fill="${['#7a5a46','#5f4e3e','#6e5a49'][i]}"/><rect x="30" y="380" width="8" height="260" fill="#2a241d"/><rect x="322" y="380" width="8" height="260" fill="#2a241d"/><rect x="40" y="520" width="280" height="24" fill="#3b3128"/>${[0,1,2,3,4,5].map(k=>`<circle cx="${70+k*45}" cy="505" r="16" fill="#b8a68a"/>`).join('')}</g>`).join('')}
  ${[300,760,1240].map((x,i)=>`<g transform="translate(${x} 600)" fill="#231d18"><circle cx="0" cy="-130" r="20"/><rect x="-24" y="-110" width="48" height="80" rx="14"/><rect x="-18" y="-32" width="14" height="40"/><rect x="4" y="-32" width="14" height="40"/></g>`).join('')}`,
 shophouse:`${sky('#c9b493','#8a7556')}<rect y="680" width="1600" height="220" fill="#4f4436"/>${[0,1,2,3].map(i=>`<g transform="translate(${80+i*370} 0)"><rect x="0" y="260" width="350" height="420" fill="${['#8a7863','#7a6a57','#94826b','#806e5a'][i]}"/><rect x="0" y="440" width="350" height="20" fill="#3b3128"/>${[0,1].map(k=>`<path d="M${60+k*150} 400 v-80 a40 40 0 0 1 80 0 v80z" fill="#2c251f"/>`).join('')}<rect x="40" y="500" width="270" height="180" fill="#2c251f"/></g>`).join('')}
  ${[260,560,980,1280].map(x=>`<g><line x1="${x}" y1="440" x2="${x}" y2="470" stroke="#2a241d" stroke-width="3"/><ellipse cx="${x}" cy="500" rx="26" ry="32" fill="#c9774f"/></g>`).join('')}
  <rect x="660" y="300" width="160" height="90" fill="#a14b33"/><text x="740" y="372" font-size="74" text-anchor="middle" fill="#e8c77a" font-family="Noto Serif SC,serif">囍</text>`,
 bus:`${sky('#ddcfb4','#a39276')}<g fill="#7b6d5b">${[0,1,2,3,4,5,6].map(i=>`<rect x="${80+i*220}" y="${260+(i%3)*50}" width="${150+(i%2)*40}" height="${400-(i%3)*50}"/>`).join('')}</g><rect y="660" width="1600" height="240" fill="#4a4034"/><rect y="760" width="1600" height="10" fill="#8a7a62"/>
  <g transform="translate(520 470)"><rect width="560" height="210" rx="30" fill="#5a5245"/><rect y="150" width="560" height="22" fill="#cfc2a8"/>${[0,1,2,3,4].map(i=>`<rect x="${40+i*100}" y="35" width="74" height="70" rx="8" fill="#2a241d"/>`).join('')}<circle cx="110" cy="215" r="34" fill="#1d1813"/><circle cx="450" cy="215" r="34" fill="#1d1813"/></g>
  <rect x="1180" y="600" width="80" height="60" rx="6" fill="#3b3128"/><rect x="1270" y="615" width="60" height="45" rx="6" fill="#5b4e3f"/>`,
 today:`${sky('#6b5a52','#2a221f')}<rect y="640" width="1600" height="260" fill="#2b241f"/><rect x="420" y="330" width="760" height="310" fill="#5d5045"/><path d="M380 350 L800 170 L1220 350Z" fill="#3e332c"/>
  <rect x="520" y="420" width="150" height="120" fill="#f2c98a" opacity=".85"/><rect x="930" y="420" width="150" height="120" fill="#f2c98a" opacity=".85"/><rect x="740" y="450" width="110" height="190" fill="#231d18"/>
  <g transform="translate(990 560)" fill="#1a1512"><rect x="-60" y="20" width="140" height="18"/><rect x="-50" y="38" width="10" height="44"/><rect x="60" y="38" width="10" height="44"/><circle cx="10" cy="-50" r="24"/><rect x="-16" y="-28" width="52" height="56" rx="16"/></g>
  ${[520,1080].map(x=>`<ellipse cx="${x}" cy="380" rx="18" ry="22" fill="#c9774f" opacity=".9"/>`).join('')}<circle cx="1350" cy="160" r="40" fill="#efe1c8" opacity=".5"/>`,
 generic:`${sky('#b7a78e','#5e5243')}<rect y="620" width="1600" height="280" fill="#3f362c"/><circle cx="800" cy="360" r="120" fill="#e9dcc4" opacity=".35"/>`,

 factory:`${sky('#cfc0a3','#8f7d62')}<rect y="640" width="1600" height="260" fill="#4f4436"/><g fill="#5d5141"><rect x="240" y="380" width="1000" height="260"/>${[0,1,2,3,4,5,6,7].map(i=>`<path d="M${240+i*125} 380 l0 -90 l125 90z"/>`).join('')}</g>
  <rect x="1300" y="180" width="60" height="460" fill="#3b3128"/>${[0,1,2,3].map(i=>`<circle cx="${1330+i*40}" cy="${150-i*45}" r="${40+i*14}" fill="#e9dfcc" opacity="${.35-i*.07}"/>`).join('')}
  ${[0,1,2,3,4,5].map(i=>`<rect x="${300+i*150}" y="470" width="90" height="70" fill="#2a241d"/>`).join('')}
  ${[420,700,980].map(x=>`<g transform="translate(${x} 640)" fill="#231d18"><circle cx="0" cy="-130" r="20"/><rect x="-24" y="-110" width="48" height="80" rx="14"/><rect x="-18" y="-32" width="14" height="40"/><rect x="4" y="-32" width="14" height="40"/></g>`).join('')}`,
 festival:`${sky('#4a3a3a','#1f1a18')}<rect y="660" width="1600" height="240" fill="#221c18"/>${[0,1,2,3].map(i=>`<rect x="${100+i*380}" y="${330+(i%2)*40}" width="330" height="${330-(i%2)*40}" fill="#3a302a"/>`).join('')}
  <path d="M0 230 Q 400 320 800 240 T 1600 250" stroke="#2a241d" stroke-width="3" fill="none"/>${Array.from({length:14},(_,i)=>{const x=60+i*110,y=230+Math.sin(i*.9)*30+30;return `<g><line x1="${x}" y1="${y-30}" x2="${x}" y2="${y-14}" stroke="#2a241d" stroke-width="3"/><ellipse cx="${x}" cy="${y+10}" rx="24" ry="28" fill="#c9774f"/><ellipse cx="${x}" cy="${y+10}" rx="40" ry="44" fill="#f2b36a" opacity=".18"/></g>`}).join('')}
  ${[380,520,900,1040,1180].map((x,i)=>`<g transform="translate(${x} 660)" fill="#14110f"><circle cx="0" cy="-${120-(i%2)*40}" r="${20-(i%2)*4}"/><rect x="-24" y="-${100-(i%2)*40}" width="48" height="${80-(i%2)*20}" rx="14"/></g>`).join('')}`};
let sid=0;const svgScene=k=>{const id='s'+(++sid);return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${(SC[k]||SC.generic).replace('id="s"',`id="${id}"`).replace('url(#s)',`url(#${id})`)}</svg>`};
const SCENES=['kampung','school','stall','shophouse','bus','factory','festival','today','generic'];
const SCENE_LBL={kampung:'Village home',school:'School',stall:'Market / small business',shophouse:'Love / marriage',bus:'Moving / city',factory:'Work',festival:'Celebration',today:'Today',generic:'Other'};

/* ---------- sample film (made up) ---------- */
// Fold brief/overlapping chapters into the seven-chapter reading sequence.
const AH_MA_MERGED_CHAPTERS = {am2:'am_tree',am3:'am_tree',am4:'am_five_cents',am6:'am_trays',am7:'am_trays',am9:'am_spoonful'};
const SAMPLE=()=>({id:'sample',sample:true,call:'Ah Ma',name:'Tan Siew Lan',zh:'陈秀兰',born:1945,lang:'Hokkien',place:'Ipoh',photos:{},mem:[['Auntie Mei','She still packs extra kuih for every visitor, even when we say we are full.'],['Cousin Jia Yi','She taught me to count in Hokkien using coins from her purse.'],['Auntie Lin','Every Chinese New Year she wakes up at 4am to make nian gao, and still says it is not enough.']],
 ch:[
 {id:'am1',y:1945,title:'Born as the Japanese left',place:'Ipoh, Perak',scene:'kampung',o:'我妈妈讲，我出世那年，日本兵刚刚走。家里没有米，天天吃 ubi kayu，吃到怕。可是她讲，至少不用再躲了。',en:'My mother said that the year I was born, the Japanese soldiers had just left. There was no rice, so we ate tapioca every day until we were sick of it. But she said at least we didn\'t have to hide anymore.',ms:'Mak saya kata, tahun saya lahir, askar Jepun baru saja pergi. Tak ada beras di rumah, hari-hari makan ubi kayu sampai muak. Tapi dia kata, sekurang-kurangnya tak perlu bersembunyi lagi.',sum:'Ah Ma was born in Ipoh in 1945, just as the Japanese occupation ended. Rice was scarce and the family lived on tapioca, but her mother remembered the relief of no longer having to hide.',people:['Ah Tai'],ask:['What did your mother tell you about the war years?','Where did the family hide during the occupation?'],by:'Jia Hui'},
 {id:'am_spoonful',y:1945,title:'One more spoonful',place:'Ipoh, Perak',scene:'kampung',sample:true,lang:'Malaysian Mandarin',topicIds:['food','hardship'],
   en:'You ask why Ah Ma always tells you to eat a little more? Come, sit here. This part I know from my mother; I was only born in 1945. She told me that during the Japanese occupation, rice was so hard to find. Day after day, ubi kayu. Even when nobody wanted another mouthful, there was nothing else to put on the table. When I was older, she would tell me how she saved the softer pieces for the little ones. I asked, “Then what did you eat?” She waved her hand. “Aiyah, enough lah.” Only after I had children did I understand that answer. When the soldiers left, the rice jar did not suddenly fill up. But she said they could finally stop hiding. She could hear someone outside without immediately gathering the children close. So when you leave one spoonful in your bowl, sometimes I nag. I know, I know. You are full already. It is just that I still remember my mother saying she had enough, and I wish I could give her a little more.',
   o:'你问阿嬷，为什么每次都叫你多吃一点？来，坐这里。这一段是我妈妈讲给我听的，我一九四五年才出世。她讲，日本兵来的那几年，米很难找。天天吃 ubi kayu，吃到谁都不想再吃，桌上还是只有那个。后来我大了，她讲起以前，总是把比较软的留给小孩子。我问她：“那你吃什么？”她摆摆手：“哎呀，够吃啦。”等我自己有了孩子，才明白那个“够”是什么意思。日本兵走了，米缸也不是马上就满的。可是她讲，终于不用再躲了，听到屋外有人，也不用马上把孩子拉到身边。所以看到你碗里留一口饭，我有时候会念。知道啦，你吃饱了。只是我还记得我妈妈讲她够吃了，心里总想，如果还能夹多一点给她就好了。',
    ms:'Kamu tanya kenapa Ah Ma selalu suruh makan lebih sikit? Mari, duduk sini. Bahagian ini mak saya yang cerita; saya baru lahir pada tahun 1945. Katanya, masa pendudukan Jepun, beras susah sangat hendak dicari. Hari-hari ubi kayu. Walaupun semua sudah tak lalu makan, itu saja yang ada di atas meja. Bila saya besar, dia cerita bagaimana dia simpan bahagian yang lebih lembut untuk anak-anak kecil. Saya tanya, “Habis, Mak makan apa?” Dia kibas tangan saja. “Aiyah, cukup lah.” Selepas saya sendiri ada anak, barulah saya faham jawapan itu. Bila askar pergi, tempayan beras bukannya terus penuh. Tapi mak kata, akhirnya tak perlu bersembunyi lagi. Bila terdengar orang di luar, dia tak perlu terus menarik anak-anak rapat kepadanya. Sebab itu, bila kamu tinggalkan sesudu nasi, kadang-kadang saya membebel. Tahu lah, kamu dah kenyang. Cuma saya masih ingat mak kata dia cukup makan, dan saya teringin sangat hendak tambah sedikit lagi ke dalam mangkuknya.',
  sum:'Ah Ma reflects on her mother’s wartime hunger and the sacrifices she only understood after having children of her own.',people:['Ah Tai'],ask:['What did your mother tell you about the war years?','What do you remember about sharing meals with her?'],by:'Rooted sample collection'},
 {id:'am2',y:1951,title:'Barbed wire around the new village',place:'A New Village, Ipoh',scene:'kampung',o:'打 Emergency 的时候，政府把我们全部搬进新村，四周围都是铁线网。早上出门，马打要检查，连米都不可以多带，怕拿去给山里的人。',en:'During the Emergency, the government moved all of us into a new village with barbed wire all around. Every morning the police checked us at the gate. We couldn\'t even carry extra rice, in case it went to the people in the jungle.',ms:'Masa Darurat, kerajaan pindahkan kami semua ke kampung baru, keliling semuanya dawai berduri. Pagi-pagi nak keluar, mata-mata periksa. Beras pun tak boleh bawa lebih, takut dibawa kepada orang dalam hutan.',sum:'During the Malayan Emergency, Ah Ma\'s family was resettled into a fenced New Village. Police checked everyone at the gate each morning, and even rice was controlled so none could reach the guerrillas in the jungle.',people:['Ah Tai','Ah Hock'],ask:['What was daily life like inside the fence?','Did you make friends in the new village?'],by:'Cousin Jia Yi'},
 {id:'am_tree',y:1951,title:'The tree we could not take',place:'A New Village, Ipoh',scene:'kampung',sample:true,lang:'Malaysian Mandarin',topicIds:['home','neighbourhood'],o:'那时候打 Emergency，我才六岁，哪里懂大人在怕什么。只知道要搬家，妈妈把衣服包在布里面，我一直问，门口那棵树可以带走吗？到了新村，四周围都是铁线网。早上跟妈妈出门，马打要检查，连米都不可以多带，怕拿去给山里的人。我拉着她的衣角，不敢出声。妈妈的手本来就粗，那天她握得特别紧。晚上我问，几时可以回家？她讲，先睡啦，明天还要起身。后来我跟 Ah Hock 在屋边玩，拿几粒小石头也可以玩半天。隔壁煮了东西，会隔着门叫我们去拿一点。慢慢才没有那么怕。你问苦不苦？苦咯。可是六岁的我，最记得的不是那些大人的话，是每次检查完，妈妈都会低头看我一下，确认我还在她旁边。',en:'During the Emergency I was only six. What did I know about what frightened the grown-ups? I just knew we had to move. Ma wrapped our clothes in a cloth bundle, and I kept asking whether we could bring the tree outside our door. The new village had barbed wire all around. When I went out with Ma in the morning, the police checked us. We could not even take extra rice, in case it went to the people in the jungle. I held her blouse and kept quiet. Her hands were always rough, but that day she held mine especially tightly. At night I asked when we could go home. “Sleep first lah. Tomorrow we have to get up again.” Later, Ah Hock and I played beside the house. A few little stones could keep us busy half the day. When the neighbours cooked, they sometimes called us over for a little food. Slowly, I felt less afraid. Was it hard? Of course. But what I remember most is how, after every inspection, Ma looked down to make sure I was still beside her.',ms:'Masa Darurat itu saya baru enam tahun. Mana saya faham apa yang orang dewasa takutkan? Saya cuma tahu kami kena pindah. Mak bungkus pakaian dalam kain, dan saya asyik tanya, pokok di depan rumah boleh bawa sekali tak? Di kampung baru, keliling semuanya dawai berduri. Pagi-pagi bila saya ikut mak keluar, mata-mata periksa kami. Beras pun tak boleh bawa lebih, takut dibawa kepada orang dalam hutan. Saya pegang hujung baju mak, tak berani bersuara. Tangan mak memang kasar, tapi hari itu dia genggam tangan saya kuat sangat. Malam saya tanya, bila boleh balik rumah? Dia kata, “Tidur dulu lah. Esok kena bangun lagi.” Kemudian saya dengan Ah Hock main di tepi rumah. Beberapa biji batu kecil pun boleh buat kami leka setengah hari. Bila jiran memasak, kadang-kadang mereka panggil kami ambil sedikit makanan. Lama-lama kuranglah rasa takut. Susah tak? Susah, memang susah. Tapi yang paling saya ingat, setiap kali selesai diperiksa, mak akan pandang ke bawah, pastikan saya masih di sisinya.',sum:'At six, Ah Ma could not understand why the family had to leave home for a fenced New Village. She remembers holding her mother’s blouse during police checks, finding small comforts with Ah Hock and the neighbours, and her mother always checking that she was still beside her.',people:['Ah Tai','Ah Hock'],ask:['What helped you feel at home in the new village?','What games did you play with Ah Hock?'],by:'Rooted sample collection'},
 {id:'am3',y:1957,title:'Shouting Merdeka at the coffee shop',place:'A kopitiam in Ipoh',scene:'festival',o:'独立那天，大家挤在咖啡店听收音机。东姑喊 "Merdeka!" 七次，我们也跟着喊，喊到喉咙都哑了。',en:'On Independence Day, everyone crowded into the coffee shop to listen to the radio. Tunku shouted "Merdeka!" seven times, and we shouted along until our throats went hoarse.',ms:'Hari Merdeka, semua orang berasak di kedai kopi dengar radio. Tunku laung "Merdeka!" tujuh kali, kami pun ikut laung sampai serak suara.',sum:'On 31 August 1957, twelve-year-old Ah Ma crowded into an Ipoh coffee shop to hear the independence broadcast, shouting "Merdeka!" with everyone until her voice gave out.',people:['Ah Hock'],ask:['Who else was in the coffee shop that day?','What did you hope Merdeka would change?'],by:'Jia Hui'},
 {id:'am4',y:1962,title:'Kuih at the morning market',place:'Pasar Besar Ipoh',scene:'stall',o:'天还没亮就起身做 kuih，一块卖五分钱。全部卖完，才可以回家。',en:'I got up before dawn to make kuih, five cents a piece. Only when everything was sold could I go home.',ms:'Sebelum subuh dah bangun buat kuih, sebiji lima sen. Bila semua habis dijual, barulah boleh balik rumah.',sum:'As a teenager Ah Ma rose before dawn to make kuih and sold them at Pasar Besar Ipoh for five cents each, staying until every piece was gone.',people:['Ah Tai'],ask:['Which kuih sold the fastest?','What did you do on rainy days?'],by:'Auntie Mei'},
 {id:'am_five_cents',y:1962,title:'Five cents before sunrise',place:'Pasar Besar Ipoh',scene:'stall',sample:true,lang:'Malaysian Mandarin',topicIds:['routine','food'],o:'十七岁的时候，天还黑黑我就起来做 kuih。妈妈刨椰丝，我顾蒸笼，困到眼睛都要关了，又怕火不够。到了巴刹，一块卖五分钱。你现在掉五分钱，可能都没有听到；那时候我一枚一枚数，要留多少买米，多少买明天的糖。有一天下雨，人走得快，我一直喊，还有 kuih，还有 kuih。喊到后来，自己都觉得不好意思。篮子还重，就不能回。妈妈留了一块边角不整齐的给我，讲这个卖相不好，我们吃。我后来才想，她是不是看到我一直吞口水。卖完走回家，脚酸到不想讲话。可是钱交到她手里，她讲一句，今天辛苦你了，我就觉得她知道。阿嬷也不是天生那么能吃苦的。那时候我也很想多睡一下，跟别的女孩子出去走走。只是家里的米，不能等咯。',en:'At seventeen I was up making kuih while it was still dark. Ma grated coconut and I watched the steamer, my eyes closing, worried the fire would go low. At the pasar, each piece sold for five cents. These days you might drop five cents and not even hear it. I counted every coin: some for rice, some for tomorrow’s sugar. One rainy morning, everyone hurried past. “Kuih, still got kuih!” I kept calling until I felt shy hearing my own voice. If the basket was still heavy, I could not go home. Ma kept a piece with an uneven edge for me. “This one not pretty enough to sell. We eat.” Later I wondered whether she had noticed me swallowing while I watched the food. When everything was sold, my feet hurt too much to talk on the walk home. But when I put the coins in her hand, she said, “You worked hard today.” Then I knew she had noticed. Ah Ma was not born knowing how to endure everything, you know. I wanted to sleep a little longer too, go out with the other girls. But the rice at home could not wait lah.',ms:'Umur tujuh belas, saya dah bangun buat kuih waktu hari masih gelap. Mak parut kelapa, saya jaga pengukus. Mata hampir terpejam, tapi takut api jadi kecil. Di pasar, sepotong lima sen. Sekarang kalau lima sen jatuh pun mungkin kamu tak dengar. Dulu saya kira satu-satu: berapa untuk beras, berapa untuk gula esok. Satu pagi hujan, semua orang berjalan cepat. “Kuih, ada kuih lagi!” Saya panggil sampai malu dengar suara sendiri. Selagi bakul masih berat, belum boleh balik. Mak simpan sepotong yang tepinya tak rata untuk saya. “Yang ini tak cantik untuk dijual. Kita makan.” Kemudian saya terfikir, mungkin dia nampak saya asyik telan air liur tengok makanan. Bila habis dijual, kaki sakit sampai tak mahu bercakap sepanjang jalan balik. Tapi bila saya letak duit dalam tangannya, dia kata, “Penat kamu hari ini.” Barulah saya tahu dia nampak usaha saya. Ah Ma bukannya lahir-lahir terus pandai tahan susah. Saya pun teringin tidur lama sikit, keluar berjalan dengan budak perempuan lain. Tapi beras di rumah tak boleh tunggu lah.',sum:'Seventeen-year-old Ah Ma counted five-cent kuih sales against the cost of rice and the next day’s ingredients. What stayed with her was her mother saving a piece for her to eat, and noticing the tired girl behind the day’s earnings.',people:['Ah Tai'],ask:['What did your mother teach you in the kitchen?','What do you remember about walking home from the market?'],by:'Rooted sample collection'},
 {id:'am5',y:1968,title:'Meeting Ah Kong',place:'Pasar Besar Ipoh',scene:'shophouse',o:'你阿公每天来买 kuih，买到第三十天，才敢跟我讲话。',en:'Your Ah Kong came to buy kuih every day. Only on the thirtieth day did he dare to speak to me.',ms:'Ah Kong kamu datang beli kuih setiap hari. Hari ketiga puluh barulah dia berani bercakap dengan saya.',sum:'Ah Kong bought Ah Ma\'s kuih every day for thirty days before he finally dared to talk to her.',people:['Ah Kong'],ask:['What were his first words to you?','What food was at the wedding?'],by:'Jia Hui'},
 {id:'am6',y:1980,title:'Two bags and three children',place:'Pudu, Kuala Lumpur',scene:'bus',o:'我们坐巴士来吉隆坡，只带了两个箱子，还有三个孩子。第一间屋子在 Pudu，跟别人分租一个房间。',en:'We came to Kuala Lumpur by bus with only two bags and three children. Our first home was in Pudu: one room, shared with another family.',ms:'Kami datang ke Kuala Lumpur naik bas, bawa dua beg dan tiga orang anak saja. Rumah pertama di Pudu, sewa satu bilik dengan keluarga lain.',sum:'In 1980 the family moved to Kuala Lumpur by bus with two bags and three children, starting out in a single rented room in Pudu shared with another family.',people:['Ah Kong','Papa','Auntie Mei','Uncle Wei'],ask:['What was that first room like?','Why did you decide to move to KL?'],by:'Papa'},
 {id:'am7',y:1997,title:'Back to the market',place:'Pudu, Kuala Lumpur',scene:'stall',o:'九七年经济很坏，钱一下子不值钱。你阿公的生意差点关门，我又回去巴刹卖 kuih，一样天还没亮就起身。',en:'In 1997 the economy was very bad and money suddenly lost its value. Your Ah Kong\'s business nearly closed, so I went back to the market to sell kuih, up before dawn just like before.',ms:'Tahun 97 ekonomi teruk, duit tiba-tiba hilang nilai. Perniagaan Ah Kong kamu hampir tutup, jadi saya balik ke pasar jual kuih, sama macam dulu, bangun sebelum subuh.',sum:'When the 1997 Asian financial crisis nearly closed Ah Kong\'s business, Ah Ma went back to selling kuih at the market, rising before dawn just as she had as a girl.',people:['Ah Kong'],ask:['Which kuih sold best that time?','How long did the hard times last?'],by:'Auntie Lin'},
 {id:'am_trays',y:1997,title:'He washed the trays',place:'Pudu, Kuala Lumpur',scene:'stall',sample:true,lang:'Malaysian Mandarin',topicIds:['hardship','connection','familyhome'],o:'一九八零年，我跟你阿公带着三个孩子、两个箱子来到 Pudu，租一间房，日子慢慢过起来。到了九七年啊，你阿公晚上一直对着那本账簿，翻来翻去。同一页，看很久。我问吃饭没有，他讲等一下。饭热了又凉，我知道他不是不饿，是吃不下。生意差点关门，我们辛苦存的钱，好像一下就不够用了。我把蒸笼拿出来，他问，你还要做啊？我讲，手还会，做一点先啦。其实五十二岁了，哪里像十七岁，站久了腰会痛。有天下大雨，kuih lapis 和 seri muka 剩了很多。我坐着看那篮 kuih，真的有想哭。回到家，你阿公没有问卖了多少，只是把篮子接过去，倒一杯水给我。第二天我起身，他已经在洗盘。他讲，你教我，我帮你。那阵子不是两个人努力一下，事情就马上好了。我们省了很久，怕了很久。可是后来想到那时候，我也记得厨房那盏灯，和他站在我旁边，学着把 kuih 切整齐的样子。',en:'In 1980, your Ah Kong and I came to Pudu with three children and two bags. We rented one room and slowly made a life there. By 1997, your Ah Kong kept turning the pages of his account book at night. He would stare at the same page for so long. I asked whether he had eaten. “In a while.” The rice got warm, then cold again. I knew he was hungry; he just could not swallow. The business nearly closed, and suddenly the money we had worked so hard to save did not seem enough. I took out the steamer. “You want to do this again?” he asked. “My hands still remember. Make a little first lah.” But I was fifty-two, not seventeen. My back hurt if I stood too long. One day it rained hard and so much kuih lapis and seri muka went unsold. I sat looking at the basket and really wanted to cry. At home, your Ah Kong did not ask how much I had earned. He took the basket and poured me water. The next morning, he was already washing the trays. “Teach me. I help you.” Things did not become all right just because we both worked hard. We scrimped for a long time, worried for a long time. But I also remember the kitchen light, and him beside me, learning to cut the kuih neatly.',ms:'Tahun 1980, saya dan Ah Kong kamu datang ke Pudu dengan tiga orang anak dan dua beg. Kami sewa satu bilik dan perlahan-lahan membina kehidupan di situ. Bila sampai tahun 97, Ah Kong kamu asyik membelek buku akaun pada waktu malam. Halaman yang sama, lama dia tengok. Saya tanya dah makan belum. “Sekejap lagi.” Nasi dipanaskan, kemudian sejuk semula. Saya tahu dia lapar, cuma tak lalu makan. Perniagaan hampir tutup, dan duit yang kami susah-susah simpan tiba-tiba terasa tak cukup. Saya keluarkan pengukus. Dia tanya, “Nak buat lagi?” Saya kata, “Tangan masih ingat. Buat sikit dulu lah.” Tapi umur dah lima puluh dua, bukan tujuh belas. Berdiri lama sikit, pinggang sakit. Satu hari hujan lebat, banyak kuih lapis dan seri muka tak habis dijual. Saya duduk tengok bakul, memang rasa nak menangis. Sampai rumah, Ah Kong kamu tak tanya berapa saya dapat. Dia ambil bakul dan tuangkan air untuk saya. Esok pagi bila saya bangun, dia dah basuh dulang. “Ajar saya. Saya tolong.” Bukannya bila kami berdua bekerja kuat, semua terus baik. Lama kami berjimat, lama kami risau. Tapi saya juga ingat lampu dapur itu, dan dia berdiri di sebelah saya, belajar potong kuih supaya kemas.',sum:'After moving to Pudu with three children in 1980, Ah Ma and Ah Kong faced the 1997 financial crisis together. She returned to selling kuih at fifty-two, and he began washing the trays before dawn so he could help.',people:['Ah Kong'],ask:['How did you and Ah Kong share the work?','What helped you get through a difficult morning?'],by:'Rooted sample collection'},
 {id:'am8',y:2020,title:'Seeing their faces again',place:'Cheras, Kuala Lumpur',scene:'today',o:'MCO 的时候，不可以去看孙子。佳慧教我用手机 video call，我看到他们的脸，就哭了。',en:'During the MCO I couldn\'t visit my grandchildren. Jia Hui taught me to video call on my phone. When I saw their faces, I cried.',ms:'Masa PKP, tak boleh pergi jumpa cucu. Jia Hui ajar saya buat video call guna telefon. Bila nampak muka mereka, saya menangis.',sum:'Cut off from her grandchildren during the 2020 MCO, Ah Ma learned to video call from Jia Hui, and cried when she finally saw their faces on the screen.',people:['Jia Hui'],ask:['Who was the first person you called?','What did you cook when you could visit again?'],by:'Jia Hui'},
 {id:'am9',today:true,title:'What she wants us to remember',place:'Cheras, Kuala Lumpur',scene:'today',o:'我这一世没读多少书，但是我的孩子个个都比我好。做人要勤劳，也要懂得感恩。',en:'I didn\'t get much schooling in my life, but every one of my children turned out better than me. Work hard, and never forget to be grateful.',ms:'Seumur hidup saya tak banyak sekolah, tapi anak-anak saya semua lebih baik daripada saya. Rajin bekerja, dan jangan lupa bersyukur.',sum:'Looking back, Ah Ma is proud that all her children did better than she could, and her advice is simple: work hard and be grateful.',people:['Papa','Auntie Mei','Uncle Wei','Auntie Lin','Jia Hui'],ask:['What are you most proud of?','What do you wish you had done?'],by:'Jia Hui'}].filter(c=>!AH_MA_MERGED_CHAPTERS[c.id]),
  traits:[{zh:'勤劳',en:'Hardworking',why:'Twice in her life she rose before dawn to sell kuih, as a girl and again in 1997.',cid:'am_trays'},{zh:'坚强',en:'Quietly strong',why:'She found small comforts with her mother and neighbours in the New Village.',cid:'am_tree'},{zh:'顾家',en:'Family first',why:'She crossed to KL with two bags so her three children could have more.',cid:'am_trays'},{zh:'感恩',en:'Grateful',why:'She still remembers the food her mother saved for the little ones.',cid:'am_spoonful'}]});
const st=(id,y,title,place,scene,o,en,ms,sum,people,ask,by)=>({id,y,title,place,scene,o,en,ms,sum,people,ask,by});
const P=(id,call,name,zh,born,lang,rel,gen,extra={})=>({id,call,name,zh,born,lang,rel,gen,place:'',photos:{},mem:[],ch:[],traits:[],...extra});
/* Permanent Lim family portraits (app/public/photos/). Part of the sample family, so Reset demo brings them back.
   photoCss frames each face inside the round portrait. */
const LIM_PHOTOS={
 "sample": {
  "photo": "/photos/sample.jpeg",
  "photoCss": "object-position:50% 6.5%;transform-origin:51.8% 50%;transform:translate(-1.8%,0%) scale(1.079)"
 },
 "ahkong": {
  "photo": "/photos/ahkong.jpeg",
  "photoCss": "object-position:50% 0%;transform-origin:52.2% 47%;transform:translate(-2.2%,3%) scale(1.161)"
 },
 "papa": {
  "photo": "/photos/papa.jpeg",
  "photoCss": "object-position:100% 50%;transform-origin:50% 22.1%;transform:translate(0%,27.9%) scale(2.59)"
 },
 "mama": {
  "photo": "/photos/mama.jpeg",
  "photoCss": "object-position:50% 50%;transform-origin:50% 24.3%;transform:translate(0%,12.7%) scale(1.5219999999999998)"
 },
 "mei": {
  "photo": "/photos/mei.webp",
  "photoCss": "object-position:0% 50%;transform-origin:47% 38%;transform:translate(3%,12%) scale(1.3159999999999998)"
 },
 "chong": {
  "photo": "/photos/chong.jpeg",
  "photoCss": "object-position:58.9% 50%;transform-origin:50% 29.3%;transform:translate(0%,8.5%) scale(1.291)"
 },
 "wei": {
  "photo": "/photos/wei.webp",
  "photoCss": "object-position:45.5% 50%;transform-origin:50% 28.6%;transform:translate(0%,13.5%) scale(1.474)"
 },
 "huimin": {
  "photo": "/photos/huimin.jpeg",
  "photoCss": "object-position:34.4% 50%;transform-origin:50% 45.1%;transform:translate(0%,4.9%) scale(1.22)"
 },
 "lin": {
  "photo": "/photos/lin.jpeg",
  "photoCss": "object-position:50% 0%;transform-origin:69.7% 37.6%;transform:translate(-19.7%,12.4%) scale(1.7380000000000002)"
 },
 "tan": {
  "photo": "/photos/tan.jpeg",
  "photoCss": "object-position:50% 0%;transform-origin:40.9% 32.1%;transform:translate(9.1%,17.9%) scale(2.055)"
 },
 "me": {
  "photo": "/photos/me.jpeg",
  "photoCss": "object-position:8.4% 50%;transform-origin:50% 18.8%;transform:translate(0%,13.9%) scale(1.7380000000000002)"
 },
 "xinyi": {
  "photo": "/photos/xinyi.jpeg",
  "photoCss": "object-position:50% 0%;transform-origin:46.9% 49%;transform:translate(3.1%,1%) scale(1.6)"
 },
 "jiayi": {
  "photo": "/photos/jiayi.jpeg",
  "photoCss": "object-position:50% 0%;transform-origin:53.1% 34.3%;transform:translate(-3.1%,15.7%) scale(1.5590000000000002)"
 },
 "kx": {
  "photo": "/photos/kx.jpeg",
  "photoCss": "object-position:50% 0%;transform-origin:51% 29.9%;transform:translate(-1%,20.1%) scale(1.804)"
 },
 "ethan": {
  "photo": "/photos/ethan.avif"
 }
};
function sampleFamily(){const ma=SAMPLE();Object.assign(ma,{rel:'Grandmother',gen:-2,sp:'ahkong',linked:true});ma.user='u_ahma';
  // an unfinished conversation from three days ago, so "Continue" has something real to pick up
  const c7=ma.ch.find(c=>c.id==='am_trays');c7.updated=Date.now()-3*864e5;
  c7.convo=[{role:'ai',text:'Ah Ma，九七年那时候，家里怎样了？'},{role:'me',text:'你阿公的生意差点关门，我又回去巴刹卖 kuih，一样天还没亮就起身。'},{role:'ai',text:'哇，又要天还没亮就起身。那时候你卖什么 kuih？'},{role:'me',text:'卖 kuih lapis 和 seri muka。有一天下大雨，我……'}];
  return [ma,
   P('ahkong','Ah Kong','Lim Ah Kow','林亚九',1942,'Hokkien','Grandfather',-2,{place:'Ipoh',sp:'sample',ch:[{"id":"k1","y":1968,"title":"The Girl at the Morning Market","place":"Pasar Besar Ipoh","scene":"stall","o":"以前我去做工的时候，常常会经过一个巴刹。那里有一个卖糕的女孩，每天很早就到了。别人还没有开档，她已经把糕点排得整整齐齐。那个就是你们阿嬷。我每次买糕，她都以为我是买给一起做工的人。其实有时候，我只是想找一个理由过去。我不太会讲话，也没有什么钱可以买礼物。所以看到她需要帮忙的时候，我就帮她搬东西。下雨的时候，帮她收摊。有什么事情做得到的，就去做。后来我们要结婚，她每天多做糕来存钱。我知道她很辛苦，就尽量多接一些工作。我们年轻的时候，没有想过以后会住什么大屋子，也没有想过要赚很多钱。只想有一个属于自己的家。现在回头看，那个时候我们什么都没有，却敢一起去想以后的生活。","en":"I used to stop at the morning market on my way to work. Your grandmother thought I bought extra kuih for my colleagues, but sometimes I simply wanted an excuse to see her. I did not know how to express my feelings through words, so I helped her whenever I could. When we decided to marry, we both worked a little harder to build a home together.","ms":"Dulu saya selalu lalu di pasar pagi dalam perjalanan ke tempat kerja. Nenek kamu sangka saya beli kuih lebih untuk rakan sekerja, tetapi kadangkala saya hanya ingin ada alasan untuk berjumpa dia. Saya tidak pandai berckap, jadi saya tolong dia sedaya upaya. Ketika kami memutuskan untuk berkahwin, kami sama-sama bekerja lebih keras untuk membina rumah bersama.","sum":"A fictional account of how Ah Kong courted Ah Ma at her kuih stall in 1968: quiet help instead of words, and two young people daring to imagine a life together with very little.","people":["Ah Ma"],"ask":["What did you finally say to her?","How much did a kuih cost back then?"],"by":"Papa","sample":true,"eventId":"e_marriage","obj":"o_wedding","link":{"pid":"sample","cid":"am5","label":"Ah Ma's side of 1968: Thirty Days of Kuih"}},{"id":"k2","y":1969,"title":"Waiting for Word from Home","place":"Kuala Lumpur","scene":"kampung","o":"那时候我刚好去吉隆坡探亲，本来打算过几天就回怡保。后来外面的情况变得不安定，很多店没有开，大家也被要求留在家里面。我最担心的不是自己，是不知道秀兰有没有收到我的消息。那个年代要联系一个人很麻烦。你不知道消息什么时候会传到，也不知道对方有没有听到什么让她担心的事情。我们暂时住在亲戚家，家里有什么食物就一起吃。附近有不同种族的邻居，大家也会互相关心，问有没有什么需要帮忙。等情况慢慢稳定下来，我才终于回到家。秀兰看到我的时候，第一句不是问我外面发生了什么。她问我，你有没有吃饭？我到现在还记得这句话。","en":"I was visiting relatives in Kuala Lumpur when the situation became unsettled in May 1969. My greatest concern was whether Siew Lan knew I was safe. Communication was difficult, and I could only hope that news would reach her. When I finally returned home, the first thing she asked was whether I had eaten. I still remember those words.","ms":"Saya sedang melawat saudara di Kuala Lumpur ketika keadaan menjadi tidak tenteram pada Mei 1969. Kebimbangan terbesar saya ialah sama ada Siew Lan tahu saya selamat. Apabila saya akhirnya pulang, perkara pertama yang dia tanya ialah sama ada saya sudah makan. Saya masih ingat kata-kata itu.","sum":"A fictional account of May 1969 from Ah Kong's side: stranded in Kuala Lumpur, worried that Ah Ma could not reach him. Back home, her first question was whether he had eaten.","people":["Ah Ma"],"ask":["How did you finally get home?","How long were you away?"],"by":"Jia Hui","sample":true,"eventId":"e_may13","context":"malaysia-1969","link":{"pid":"sample","cid":"am1969","label":"Ah Ma's side of May 1969: The Night We Waited"}}]}),
   P('papa','Papa','Lim Wei Ming','林伟明',1970,'Cantonese and English','Father',-1,{place:'Kuala Lumpur',par:'sample',sp:'mama',ch:[{"id":"pa1997","y":1997,"title":"The First Salary","place":"Cheras, Kuala Lumpur","scene":"stall","o":"九七年的时候，我出来工作已经有几年了。原本以为只要努力工作，以后的生活就会越来越好。后来经济突然变差，才知道有些事情不是你一个人努力就可以控制的。那段时间，我开始注意到妈妈又在做糕了。小时候觉得妈妈做糕是很普通的事情，回家看到桌上有东西吃，还会嫌每天都是差不多的东西。长大以后才知道，她每天比我们早几个小时起床，不是因为她喜欢那么早起来，而是因为家里需要她。有一次发薪水，我留下一点给自己搭车吃饭，剩下的拿给妈妈。她不要，说你自己收着，以后还有很多东西需要用钱。最后她还是收了一点，说帮我存起来。我以前一直以为，长大赚钱以后，就可以开始照顾父母。后来才发现，即使我们已经出来工作了，他们还是用自己的方式在照顾我们。","en":"During the financial crisis, I noticed that my mother had started making kuih again. As a child, I had taken her cooking for granted. Only after entering the working world did I understand how much effort went into supporting our family. When I tried to give her part of my salary, she insisted that I save it for my own future. Even as adults, we were still being cared for in her own quiet way.","ms":"Semasa krisis kewangan, saya perasan ibu saya mula membuat kuih lagi. Sebagai kanak-kanak, saya menganggap masakan dia sebagai sesuatu yang biasa. Apabila saya cuba memberikan sebahagian gaji saya kepada dia, dia enggan menerimanya dan menyuruh saya menjimaknya untuk masa depan saya.","sum":"A fictional account of 1997 from Papa's side: watching his mother quietly return to kuih-making during the crisis, and realising that parents never stop caring for their children, even when the children have grown.","people":["Ah Ma"],"ask":["妈，那时候你为什么不肯收我的薪水？","Did the kuih business really help that much?"],"by":"Jia Hui","sample":true,"eventId":"e_crisis1997","obj":"o_mould","link":{"pid":"sample","cid":"am7","label":"Ah Ma's side of 1997: Back to the Market"}},{"id":"pa1","y":1988,"title":"Two hundred ringgit and a sore back","place":"Jalan Pudu, Kuala Lumpur","scene":"stall","o":"十八岁我喺 Pudu 嘅五金铺做嘢，一个月得两百蚊。搬水泥搬到条腰断咗咁，但係个 tauke 成日请食饭，都几开心。","en":"At eighteen I worked at a hardware shop in Pudu, only two hundred ringgit a month. I carried cement until my back nearly broke, but the boss kept treating us to meals, so it was quite happy.","ms":"Umur lapan belas saya kerja di kedai hardware di Pudu, gaji dua ratus ringgit sebulan. Angkat simen sampai sakit pinggang, tapi tauke selalu belanja makan, seronok juga.","sum":"Papa's first job, at eighteen, was carrying cement at a hardware shop in Pudu for RM200 a month. It was back-breaking, but the boss always fed the workers and he remembers it fondly.","people":["Ah Ma","Ah Kong"],"ask":["What did you buy with your first pay?","What was the tauke like?"],"by":"Jia Hui"}]}),
   P('mama','Mama','Wong Pei Shan','黄佩珊',1973,'Cantonese','Mother',-1,{place:'Kuala Lumpur',sp:'papa',user:'u_mama',ch:[st('mm1',1996,'Lost on purpose at the pasar malam','SS2, Petaling Jaya','shophouse','嗰晚喺 pasar malam，你爸帮我拎晒啲嘢，仲扮唔识路，要我带佢出去。后尾先知佢住隔离条街！','That night at the pasar malam, your Papa carried all my things, then pretended not to know the way so I had to lead him out. Only later I found out he lived on the next street!','Malam itu di pasar malam, ayah kamu tolong bawa semua barang saya, lepas itu buat-buat tak tahu jalan supaya saya bawa dia keluar. Lepas itu baru tahu dia tinggal di jalan sebelah!','Mama met Papa at the SS2 pasar malam. He carried her shopping and pretended to be lost so she would walk him out, though he actually lived one street away.',['Papa'],['What did you buy that night?','When did you find out he was pretending?'],'Xin Yi')]}),
   P('mei','Auntie Mei','Lim Mei Ling','林美玲',1972,'Mandarin','Aunt',-1,{place:'Kuala Lumpur',par:'sample',sp:'chong',ch:[st('me1',1990,'Typing class after the night shift','Sungai Way, Petaling Jaya','factory','白天在电子厂做 shift，晚上还去读 typing 班。很累咯，可是我跟自己讲，有一天一定要坐 office，吹冷气。','In the day I worked shifts at the electronics factory, and at night I went to typing class. So tiring, but I told myself one day I must sit in an office with air-con.','Siang saya kerja syif di kilang elektronik, malam pergi kelas menaip pula. Penat sangat, tapi saya cakap dengan diri sendiri, satu hari nanti mesti duduk pejabat, ada aircond.','At eighteen Auntie Mei worked shifts at an electronics factory and took typing classes at night, determined to one day work in an air-conditioned office.',['Ah Ma'],['Did you get the office job?','Who did you go to class with?'],'Cousin Jia Yi')]}),
   P('chong','Uncle Chong','Chong Kok Wai','张国伟',1970,'Hakka and Manglish','Uncle',-1,{place:'Seremban',sp:'mei',ch:[st('ch1',1999,'Curry puffs from Tapah','North-South Highway','bus','Last time I drive lorry outstation, Penang to JB, sleep inside the lorry also got. Every time stop at Tapah, sure must tapau curry puff for Mei, if not kena scolding.','Back then I drove a lorry out of town, Penang to JB, and sometimes even slept in the lorry. Every time I stopped at Tapah I had to take away curry puffs for Mei, or I would get scolded.','Dulu saya bawa lori ke luar kawasan, Penang ke JB, kadang-kadang tidur dalam lori pun ada. Setiap kali berhenti di Tapah, mesti bungkus karipap untuk Mei, kalau tidak kena marah.','Uncle Chong spent years driving a lorry up and down the North-South Highway, sometimes sleeping in the cab. He never forgot to bring Auntie Mei curry puffs from Tapah.',['Auntie Mei'],['What was the longest trip you ever drove?','How did you meet Auntie Mei?'],'Cousin Jia Yi')]}),
   P('wei','Uncle Wei','Lim Wei Jie','林伟杰',1975,'Cantonese and Manglish','Uncle',-1,{place:'Kuala Lumpur',par:'sample',sp:'huimin',ch:[{id:'w1',y:1980,title:'Asleep all the way to KL',place:'Ipoh to Pudu, Kuala Lumpur',scene:'bus',o:'That time I only five. Whole bus ride I sleep on Ma lap, wake up already KL. Wah, so many car, I scared until cannot talk.',en:'I was only five. I slept on Ma\'s lap the whole bus ride and woke up in KL. So many cars, I was too scared to say a word.',ms:'Masa itu saya baru lima tahun. Sepanjang perjalanan bas saya tidur di riba Mak, bangun-bangun sudah sampai KL. Banyaknya kereta, saya takut sampai tak boleh bercakap.',sum:'Uncle Wei was five when the family moved to KL. He slept on Ah Ma\'s lap the whole way and woke up amazed, and a little scared, by the city traffic.',people:['Ah Ma','Papa','Auntie Mei'],ask:['What was the first thing you ate in KL?','Where did you sleep the first night?'],by:'Uncle Wei'}]}),
   P('huimin','Auntie Hui Min','Lee Hui Min','李慧敏',1978,'English and Bahasa Melayu','Aunt',-1,{place:'Melaka',sp:'wei',ch:[st('hm1',1988,'Nenek\'s Nyonya kitchen','Jalan Tun Tan Cheng Lock, Melaka','kampung','My nenek is Nyonya, so her kitchen all campur: Malay, Hokkien, English. She always say, "Hui Min ah, buat kuih kena sabar, cannot cincai one."','My grandmother is Nyonya, so in her kitchen everything was mixed: Malay, Hokkien, English. She always said, "Hui Min, making kuih takes patience, you can\'t just do it anyhow."','Nenek saya orang Nyonya, jadi dalam dapur dia semua bahasa bercampur: Melayu, Hokkien, English. Dia selalu cakap, "Hui Min, buat kuih kena sabar, tak boleh buat sambil lewa."','Auntie Hui Min grew up in her Nyonya grandmother\'s kitchen in Melaka, where Malay, Hokkien and English mixed freely, and learned that good kuih needs patience.',['Nenek'],['What was the first kuih you learned to make?','How did you meet Uncle Wei?'],'Cousin Kai Xuan')]}),
   P('lin','Auntie Lin','Lim Siew Lin','林秀玲',1982,'Mandarin and Bahasa Melayu','Aunt',-1,{place:'Kuala Lumpur',par:'sample',sp:'tan',ch:[{id:'l1',y:1992,title:'Folding kuih for Chinese New Year',place:'Pudu, Kuala Lumpur',scene:'festival',o:'我是家里唯一在吉隆坡出世的。每年新年，阿嬷叫我帮忙包 kuih，包不好看也没关系，她说有心就好。',en:'I am the only one in the family born in KL. Every Chinese New Year, Ma asked me to help fold kuih. Even if mine looked ugly, she said what matters is the heart.',ms:'Saya satu-satunya dalam keluarga yang lahir di KL. Setiap Tahun Baru Cina, Mak minta saya tolong lipat kuih. Walaupun tak cantik, dia kata yang penting ikhlas.',sum:'Auntie Lin, the youngest and the only child born in KL, helped Ah Ma fold kuih every Chinese New Year. Ah Ma never minded how they looked; she said the heart was what counted.',people:['Ah Ma','Auntie Mei'],ask:['Which kuih was the hardest to fold?','Who ate the most during New Year?'],by:'Auntie Lin'}]}),
   P('tan','Uncle Tan','Tan Boon Keat','陈文杰',1980,'Hokkien and English','Uncle',-1,{place:'Penang',sp:'lin',ch:[st('tn1',2006,'The upside-down ang pow','Cheras, Kuala Lumpur','festival','第一次去 Lin 家拜年，我紧张到 ang pow 都拿反。阿嬷看了我很久，然后讲："会吃就好，来，甲饭。"','The first time I visited Lin\'s family for Chinese New Year, I was so nervous I handed over the ang pow upside down. Ah Ma looked at me for a long time, then said: "As long as you can eat, good. Come, eat."','Kali pertama saya pergi beraya Tahun Baru Cina di rumah keluarga Lin, saya gemuruh sampai hulur ang pow terbalik. Ah Ma pandang saya lama-lama, lepas itu dia kata: "Asal pandai makan, okay. Mari, makan."','On his first Chinese New Year visit to Auntie Lin\'s family, Uncle Tan was so nervous he handed Ah Ma his ang pow upside down. She studied him, then simply told him to come and eat.',['Auntie Lin','Ah Ma'],['What did Ah Ma cook that day?','When did you know you were accepted?'],'Cousin Ethan')]}),
   P('me','Jia Hui','Lim Jia Hui','林佳慧',2004,'English and Mandarin','You',0,{place:'Kuala Lumpur',par:'papa',user:'u_jh',ch:[{"id":"yo2026","y":2026,"title":"The Things I Never Asked","place":"Cheras, Kuala Lumpur","scene":"today","o":"从小到大，我一直以为我很了解阿嬷。我知道她喜欢煮什么，知道她不喜欢我们浪费食物，也知道每次离开她家，她一定会拿一些东西叫我们带回去。但是有一天，我突然发现，我根本不知道她年轻的时候是什么样子的。不知道她第一次做工是几岁，不知道她跟阿公怎样认识，也不知道为什么我们一家人会从怡保搬到吉隆坡。有些事情我问爸爸，他也说不太清楚。我以前觉得这些问题以后有机会再问就好了。可是每个人都在忙，阿嬷也一年一年变老。有一天，我拿了一张旧照片去问她。她看了很久，突然开始讲照片里面的人，还告诉我很多以前没有听过的事情。原来我们家里面，有那么多故事是我不知道的。我不想等到以后，只剩下一张照片，却没有人可以告诉我照片里面发生了什么。所以我想从现在开始，慢慢把这些故事留下来。","en":"Growing up, I thought I knew my grandmother well. I knew what she liked to cook and how she always packed food for us to take home. But I realised I knew very little about the person she was before becoming my grandmother. One day, I showed her an old photograph, and she began telling me stories I had never heard before. I did not want to reach a point where all we had left were photographs without anyone to explain them. So I decided to start preserving our family's memories, one conversation at a time.","ms":"Sejak kecil saya fikir saya mengenali nenek saya dengan baik. Tetapi satu hari, apabila saya menunjukkan sepucuk foto lama, dia mula bercerita tentang perkara yang tidak pernah saya dengar. Saya tidak mung sampai satu hari tinggal foto sahaja tanpa sesiapa yang boleh menjelaskannya. Jadi saya memutuskan untuk mula menyimpan kenangan keluarga kami, satu perbualan pada satu masa.","sum":"A fictional account of why Jia Hui started Rooted: a realisation that she barely knew her grandmother's younger self, and a decision to preserve the family's memories one conversation at a time.","people":["Ah Ma"],"ask":["What do you most want to ask Ah Ma?","Which photograph would you show her first?"],"by":"Jia Hui","sample":true,"eventId":"e_marriage"},{"id":"yo1","y":2020,"title":"Kicked out of Zoom every day","place":"Cheras, Kuala Lumpur","scene":"school","o":"MCO time all online class, my wifi so lousy, kena kick out of Zoom every day. Ah Ma think I talking to the laptop for fun, keep asking me \"you makan already or not?\"","en":"During the MCO everything was online classes, and my wifi was so bad I got kicked out of Zoom every day. Ah Ma thought I was talking to the laptop for fun and kept asking, \"Have you eaten yet?\"","ms":"Masa PKP semua kelas dalam talian, wifi saya teruk sangat, setiap hari terkeluar dari Zoom. Ah Ma ingat saya bercakap dengan laptop saja-saja, asyik tanya \"dah makan ke belum?\"","sum":"During the 2020 lockdown you studied online with terrible wifi, getting dropped from Zoom daily, while Ah Ma kept checking whether you had eaten.","people":["Ah Ma"],"ask":["What did you miss most about school?","What did Ah Ma cook during the MCO?"],"by":"Jia Hui"}]}),
   P('xinyi','Xin Yi','Lim Xin Yi','林欣怡',2009,'English and Mandarin','Sibling',0,{place:'Kuala Lumpur',par:'papa',ch:[st('xy1',2023,'Trumpet, stage fright and a shaky video','SMK in Cheras, Kuala Lumpur','school','I play trumpet for the school band. Concert day I so scared until stomach pain, but Papa Mama sit front row. Papa record the whole thing on his phone, shaky until cannot watch, haha.','I play the trumpet in the school band. On concert day I was so scared I had a stomach ache, but Papa and Mama sat in the front row. Papa recorded everything on his phone, so shaky you can\'t watch it.','Saya main trompet dalam band sekolah. Hari konsert saya takut sampai sakit perut, tapi Papa dan Mama duduk barisan depan. Papa rakam semua guna telefon, goyang sampai tak boleh tengok, haha.','Xin Yi was terrified before her first school band concert, but Papa and Mama were in the front row, with Papa filming the whole thing on a very shaky phone.',['Papa','Mama'],['What song did the band play?','Why did you choose the trumpet?'],'Xin Yi')]}),
   P('jiayi','Cousin Jia Yi','Chong Jia Yi','张佳仪',2001,'Mandarin and English','Cousin',0,{place:'Petaling Jaya',par:'mei',ch:[st('jy1',2019,'Two hours that felt like overseas','UTAR, Kampar','bus','我去 Kampar 读大学那天，我妈哭到好像我要去 oversea 酱。其实开车才两个钟头罢了，我爸还一直讲 "okay what, can balik every weekend"。','The day I left for university in Kampar, my mum cried as if I was going overseas. It\'s only a two-hour drive, and my dad kept saying, "It\'s fine, you can come back every weekend."','Hari saya pergi ke Kampar untuk masuk universiti, mak saya menangis macam saya nak pergi luar negara. Padahal dua jam saja memandu, ayah saya asyik cakap "okay apa, boleh balik setiap hujung minggu."','When Jia Yi left for university in Kampar, Auntie Mei cried as if she were going abroad, while Uncle Chong reminded everyone it was only a two-hour drive.',['Auntie Mei','Uncle Chong'],['What did you pack that you never used?','Did you balik every weekend?'],'Cousin Jia Yi')]}),
   P('kx','Cousin Kai Xuan','Lim Kai Xuan','林楷轩',2007,'Cantonese and English','Cousin',0,{place:'Kuala Lumpur',par:'wei',ch:[st('kx1',2023,'Futsal, then mamak till midnight','Taman Connaught, Cheras','festival','Every Friday night futsal with the geng. Lose also never mind lah, after that sure lepak at mamak, teh tarik with roti telur until midnight. Best gila.','Every Friday night it is futsal with the gang. Losing doesn\'t matter, because afterwards we always hang out at the mamak, teh tarik and roti telur until midnight. The best.','Setiap malam Jumaat main futsal dengan geng. Kalah pun tak apa, lepas itu mesti lepak mamak, teh tarik dengan roti telur sampai tengah malam. Best gila.','Kai Xuan\'s Friday nights are futsal with his friends, win or lose, followed by teh tarik and roti telur at the mamak until midnight.',['Uncle Wei'],['Who is the best player in your geng?','What does your mum say when you come home late?'],'Cousin Kai Xuan')]}),
   P('ethan','Cousin Ethan','Tan Jun Hao (Ethan)','陈俊豪',2013,'English and Hokkien','Cousin',0,{place:'Kuala Lumpur',par:'lin',ch:[st('et1',2024,'Still Ipoh?!','North-South Highway to Penang','bus','Every holiday we balik kampung to Penang to see my Penang Ah Ma. Jam until five hours! I sleep, wake up, ask Daddy where already, he say "Ipoh only". Walao.','Every holiday we go back to Penang to see my other Ah Ma. The jam lasts five hours! I fell asleep, woke up, asked Daddy where we were, and he said, "Only Ipoh." Unbelievable.','Setiap cuti kami balik kampung ke Penang jumpa Ah Ma sebelah ayah. Jem sampai lima jam! Saya tidur, bangun, tanya Daddy dah sampai mana, dia cakap "baru Ipoh". Aduh.','Ethan dreads the holiday drive to his father\'s family in Penang: five hours of jams, and when he wakes up from a nap they have only reached Ipoh.',['Uncle Tan','Auntie Lin'],['What do you eat first when you reach Penang?','What games do you play in the car?'],'Cousin Ethan')]})].map(x=>(x.linked=true,Object.assign(x,LIM_PHOTOS[x.id]),x))}

/* Connected family events: stories sharing an eventId describe the same event
   from different perspectives. Neither account replaces the other. */
const EVENTS={
 "e_occupation": {
  "title": "The Japanese occupation and its aftermath",
  "year": "1941–1945"
 },
 "e_marriage": {
  "title": "Ah Ma and Ah Kong's marriage",
  "year": "1968"
 },
 "e_may13": {
  "title": "The May 13 incident",
  "year": "May 1969"
 },
 "e_move1980": {
  "title": "The family's move from Ipoh to Cheras",
  "year": "1980"
 },
 "e_crisis1997": {
  "title": "The Asian financial crisis",
  "year": "1997–1998"
 }
};
/* Objects That Remember — seeded heritage cards. Missing details are marked as
   unknown, with suggested questions instead of invented answers. */
const HERITAGE_OBJECTS=[
 {
  "id": "o_bracelet",
  "name": "The Silver Bracelet",
  "zh": "银手镯",
  "era": "1941 → passed to Ah Ma",
  "holder": "Great-grandma 陈美莲",
  "storyIds": [
   "sample_wartime_1941",
   "am1"
  ],
  "passed": "Carried through the Japanese occupation by Great-grandma, who never sold it. She later passed it down to Ah Ma.",
  "unknown": "The records do not say who made the bracelet, or who holds it today.",
  "ask": [
   "阿嬷，那个银手镯现在还在吗？",
   "Who keeps the silver bracelet now?"
  ]
 },
 {
  "id": "o_mould",
  "name": "The Wooden Kuih Mould",
  "zh": "木制糕模",
  "era": "1962 → 1980 → 1997",
  "holder": "Ah Ma 陈秀兰",
  "storyIds": [
   "am4",
   "am6",
   "am7",
   "pa1"
  ],
  "passed": "Great-grandma taught Ah Ma to use it in Ipoh in 1962. Ah Ma insisted on carrying it to Cheras in 1980, and brought it out again during the 1997 crisis.",
  "unknown": "How old the mould is, and whether it was bought or given, has not been recorded.",
  "ask": [
   "阿嬷，这个糕模是外婆买给你的，还是别人送的？",
   "Who else has learned to use the kuih mould?"
  ]
 },
 {
  "id": "o_radio",
  "name": "The Coffee Shop Radio",
  "zh": "收音机",
  "era": "1957 · Merdeka",
  "holder": "The Ipoh coffee shop",
  "storyIds": [
   "am3"
  ],
  "passed": "Not a family object, but the radio in the kopitiam is how the family first heard the news of independence.",
  "unknown": "When the family bought their own radio has not been recorded.",
  "ask": [
   "那时候家里什么时候才买到第一台收音机？",
   "What programmes did the family listen to?"
  ]
 },
 {
  "id": "o_wedding",
  "name": "The Wedding Photograph",
  "zh": "结婚照",
  "era": "1968",
  "holder": "Ah Ma & Ah Kong",
  "storyIds": [
   "am5",
   "k1"
  ],
  "passed": "Kept by Ah Ma and Ah Kong since their simple 1968 wedding in Ipoh. The same photograph holds two different tellings.",
  "unknown": "Who took the photograph, and who else appears in it, has not been recorded.",
  "ask": [
   "照片里还有谁？",
   "What do you remember about that day?"
  ]
 },
 {
  "id": "o_angukuih",
  "name": "Traditional Ang Ku Kuih Preparation",
  "zh": "红龟糕做法",
  "era": "1962 → today",
  "holder": "Great-grandma → Ah Ma",
  "storyIds": [
   "am4",
   "am7"
  ],
  "passed": "A family recipe learned through observation, touch and practice, passed from Great-grandma to Ah Ma.",
  "unknown": "Ingredient quantities, the filling preparation and the steaming duration are still unknown — no complete recipe exists yet, and none is invented here.",
  "ask": [
   "阿嬷，糯米皮要揉到什么程度才算好？",
   "How long do you steam the kuih?",
   "What goes inside the filling?"
  ]
 }
];
/* Sample family questions, seeded so the demo shows them without a server.
   Answered ones point at the story chapter that answers them. */
const SAMPLE_QUESTIONS=[
 {
  "id": "sq_bracelet",
  "book": "b_lim",
  "person": "sample",
  "text": "阿嬷，那个银手镯现在还在吗？",
  "by": "Jia Hui",
  "status": "pending"
 },
 {
  "id": "sq_angku",
  "book": "b_lim",
  "person": "sample",
  "text": "Can you teach me how to make ang ku kuih?",
  "by": "Xin Yi",
  "status": "pending"
 },
 {
  "id": "sq_move",
  "book": "b_lim",
  "person": "sample",
  "text": "妈，你那时候为什么决定跟爸爸搬来 KL？",
  "by": "Papa",
  "status": "answered",
  "answerCid": "am6"
 },
 {
  "id": "sq_firstmeet",
  "book": "b_lim",
  "person": "ahkong",
  "text": "爸，你第一次见到妈妈的时候是什么样子的？",
  "by": "Auntie Mei",
  "status": "answered",
  "answerCid": "k1"
 },
 {
  "id": "sq_newvillage",
  "book": "b_lim",
  "person": "sample",
  "text": "为什么以前的人要搬进新村？",
  "by": "Cousin Jia Yi",
  "status": "answered",
  "answerCid": "am2"
 },
 {
  "id": "sq_telephone",
  "book": "b_lim",
  "person": "ahkong",
  "text": "What was life like before everyone had a telephone?",
  "by": "Cousin Ethan",
  "status": "pending"
 },
 {
  "id": "sq_hokkien",
  "book": "b_lim",
  "person": "sample",
  "text": "有没有一句福建话，是你妈妈以前常常跟你讲的？",
  "by": "Jia Hui",
  "status": "pending"
 },
 {
  "id": "sq_niangao",
  "book": "b_lim",
  "person": "sample",
  "text": "以前做年糕的手艺是谁教你的？",
  "by": "Auntie Lin",
  "status": "pending"
 }
];
function wongFamily(){return [
   P('gg','Gong Gong','Wong Ah Seng','黄亚成',1944,'Cantonese and Manglish','Grandfather',-2,{place:'Kampar',sp:'pp',ch:[st('gg1',1962,'Knee-deep at the tin mine','Kampar, Perak','factory','Last time I work at the tin mine in Kampar, 1962 I only fifteen. Very hot, water until here, knee. My boss call me "budak kecil" because I so skinny. All the money I give my mother.','Back then I worked at the tin mine in Kampar. In 1962 I was only fifteen. Very hot, the water came up to my knees. My boss called me "little boy" because I was so skinny. I gave all my pay to my mother.','Dulu saya kerja di lombong bijih timah di Kampar. Tahun 1962 saya baru lima belas tahun. Panas sangat, air sampai lutut. Bos panggil saya "budak kecil" sebab saya kurus sangat. Semua duit saya bagi mak saya.','At fifteen, Gong Gong worked knee-deep in water at a Kampar tin mine. His boss teased him for being skinny, and he handed every cent of his pay to his mother.',['His mother'],['What did you eat at the mine?','How long did you work there?'],'Jia Hui')]}),
   P('pp','Por Por','Chan Mui Ying','陈美英',1948,'Cantonese','Grandmother',-2,{place:'Kampar',sp:'gg',ch:[st('pp1',1970,'Lunch in a tiffin carrier','Kampar town','stall','你公公开脚车铺，得一张台摆喺 kopitiam 门口。我日日带 tiffin 去畀佢食，落雨都去。','Your Gong Gong opened a bicycle repair shop, just one table outside the kopitiam. Every day I brought him lunch in a tiffin carrier, even when it rained.','Gong Gong kamu buka kedai baiki basikal, satu meja saja di depan kopitiam. Setiap hari saya bawa makan tengah hari dalam mangkuk tingkat, hujan pun saya pergi.','When Gong Gong started his bicycle repair business at a single table outside a Kampar kopitiam, Por Por brought him lunch in a tiffin carrier every day, rain or shine.',['Gong Gong'],['What did you usually cook for him?','How did the shop grow?'],'Mama')]}),
   P('mama','Mama','Wong Pei Shan','黄佩珊',1973,'Cantonese','Mother',-1,{place:'Kuala Lumpur',par:'gg',sp:'papa',user:'u_mama',ch:[st('mm2',1981,'Homework in the bicycle shop','Kampar town','kampung','细个放学就喺爸爸间脚车铺做功课，周围都係机油味。啲客人仲会教我数学，好得意。','As a child I did my homework in Papa\'s bicycle shop after school, with the smell of engine oil everywhere. Even the customers helped me with my maths, so funny.','Masa kecil, lepas sekolah saya buat kerja rumah di kedai basikal ayah, bau minyak enjin di mana-mana. Pelanggan pun tolong ajar saya matematik, kelakar betul.','Mama grew up doing homework at Gong Gong\'s bicycle shop, surrounded by the smell of oil, with friendly customers helping her with sums.',['Gong Gong','Por Por'],['Which customer do you remember most?','Did you ever fix a bicycle yourself?'],'Mama')]}),
   P('papa','Papa','Lim Wei Ming','林伟明',1970,'Cantonese and English','Father',-1,{place:'Kuala Lumpur',sp:'mama',ch:[st('pa2',1997,'One glass of beer','Kampar, Perak','festival','First time I go Kampar meet your Gong Gong, whole dinner he don\'t talk to me. Then he pour me one glass of beer, say "eat more". That\'s it, pass already.','The first time I went to Kampar to meet your Gong Gong, he didn\'t say a word to me the whole dinner. Then he poured me a glass of beer and said, "Eat more." That was it, I had passed.','Kali pertama saya ke Kampar jumpa Gong Gong kamu, sepanjang makan malam dia tak bercakap dengan saya. Lepas itu dia tuang segelas bir dan kata, "makan lagi". Itu saja, saya dah lulus.','Papa\'s first dinner with Gong Gong was silent and nerve-racking, until Gong Gong poured him a beer and told him to eat more: his way of saying yes.',['Gong Gong','Mama'],['What food was on the table?','What did Por Por say about you?'],'Jia Hui')]}),
   P('hoe','Uncle Kah Hoe','Wong Kah Hoe','黄家豪',1976,'Cantonese and English','Uncle',-1,{place:'Singapore',par:'gg',sp:'joanne',ch:[st('kh1',2001,'Five hours for one bowl of soup','Singapore to Kampar','bus','Last time I work in Singapore, every Friday night take bus balik Kampar, five hours, just to drink Por Por\'s soup. My colleagues all say I gila.','When I worked in Singapore, every Friday night I took the bus back to Kampar, five hours, just to drink Por Por\'s soup. My colleagues all said I was crazy.','Dulu masa kerja di Singapura, setiap malam Jumaat saya naik bas balik Kampar, lima jam, semata-mata nak minum sup Por Por. Kawan sekerja semua kata saya gila.','While working in Singapore, Uncle Kah Hoe rode the bus five hours home to Kampar every Friday night, just for a bowl of Por Por\'s soup.',['Por Por'],['Which soup was your favourite?','What made you come back to Malaysia?'],'Cousin Zi Xuan')]}),
   P('joanne','Auntie Joanne','Joanne Lau','刘慧玲',1979,'English and Cantonese','Aunt',-1,{place:'Ipoh',sp:'hoe',ch:[st('jo1',2009,'"Agak-agak lah"','Kampar, Perak','kampung','Por Por took ten years to teach me her soup. Every time I ask how much salt, she say "agak-agak lah". Until now I also don\'t know the exact amount.','Por Por took ten years to teach me her soup. Every time I asked how much salt, she said, "Just estimate." Until today I still don\'t know the exact amount.','Por Por ambil masa sepuluh tahun untuk ajar saya sup dia. Setiap kali saya tanya berapa banyak garam, dia kata "agak-agak lah". Sampai sekarang saya pun tak tahu sukatan sebenar.','Auntie Joanne spent ten years learning Por Por\'s famous soup, which has no written recipe; the salt is always "agak-agak", just by feel.',['Por Por'],['What goes into the soup?','When did Por Por finally say it tasted right?'],'Auntie Joanne')]}),
   P('me','Jia Hui','Lim Jia Hui','林佳慧',2004,'English and Mandarin','You',0,{place:'Kuala Lumpur',par:'mama',user:'u_jh',ch:[st('jh2',2016,'One Cantonese word every new year','Kampar, Perak','festival','Por Por cannot speak English, I cannot speak Cantonese well. So every Chinese New Year she teach me one new word. Now I can order dim sum myself already!','Por Por can\'t speak English and my Cantonese is poor. So every Chinese New Year she teaches me one new word. Now I can order dim sum by myself!','Por Por tak pandai cakap English, saya pula tak pandai Kantonis. Jadi setiap Tahun Baru Cina dia ajar saya satu perkataan baru. Sekarang saya dah boleh order dim sum sendiri!','Jia Hui and Por Por share little common language, so every Chinese New Year Por Por teaches her one Cantonese word. These days Jia Hui can order dim sum on her own.',['Por Por'],['What was the first word she taught you?','Which word is your favourite?'],'Jia Hui')]}),
   P('xinyi','Xin Yi','Lim Xin Yi','林欣怡',2009,'English and Mandarin','Sibling',0,{place:'Kuala Lumpur',par:'mama',ch:[st('xy2',2015,'Ant bites and sweet rambutans','Kampar, Perak','kampung','Every school holiday go Gong Gong house, climb the rambutan tree until kena ant bite. Pain, but the rambutan sweet gila.','Every school holiday we went to Gong Gong\'s house, and I climbed the rambutan tree until the ants bit me. It hurt, but the rambutans were super sweet.','Setiap cuti sekolah pergi rumah Gong Gong, panjat pokok rambutan sampai kena gigit semut. Sakit, tapi rambutan manis gila.','Xin Yi\'s school holidays in Kampar meant climbing Gong Gong\'s rambutan tree, ant bites and all, for the sweetest fruit.',['Gong Gong'],['Who planted the rambutan tree?','What else did you do in Kampar?'],'Xin Yi')]}),
   P('zx','Cousin Zi Xuan','Wong Zi Xuan','黄梓轩',2010,'English and Cantonese','Cousin',0,{place:'Ipoh',par:'hoe',ch:[st('zx1',2022,'A bicycle built to last fifty years','Kampar, Perak','today','Gong Gong give me his old bicycle from the shop. Very heavy, but he say this one can last fifty years, not like your phone, two years spoil already.','Gong Gong gave me his old bicycle from the shop. It\'s very heavy, but he says it will last fifty years, unlike my phone, which breaks in two.','Gong Gong bagi saya basikal lama dari kedai dia. Berat sangat, tapi dia kata basikal ini boleh tahan lima puluh tahun, bukan macam telefon kamu, dua tahun dah rosak.','Gong Gong handed Zi Xuan his heavy old bicycle from the shop, promising it would outlast any phone by decades.',['Gong Gong'],['Where do you ride it?','Did Gong Gong teach you to fix it?'],'Cousin Zi Xuan')]})
 ].map(x=>(x.linked=true,x))}
function sampleState(){return {landed:false,sample:true,cur:'u_jh',book:'b_lim',active:'sample',
  users:[{id:'u_jh',name:'Jia Hui',elder:false},{id:'u_ahma',name:'Ah Ma',elder:true,by:'u_jh'},{id:'u_mama',name:'Mama',elder:false,by:'u_jh'}],
  books:[{id:'b_lim',title:'The Lim family',zh:'林家',c:'#5e2c26',films:sampleFamily()},{id:'b_wong',title:'The Wong family',zh:'黄家',c:'#1f3a4a',films:wongFamily()}]}}
function mini(k,lit){const w=lit?'#f2c98a':'#2a231d',d='#0d0b09';
  const M={kampung:`<rect x="-46" y="-20" width="6" height="22" fill="${d}"/><rect x="40" y="-20" width="6" height="22" fill="${d}"/><rect x="-52" y="-56" width="104" height="38" fill="${d}"/><path d="M-62 -54 L0 -88 L62 -54Z" fill="${d}"/><rect x="-30" y="-46" width="14" height="14" fill="${w}"/><rect x="16" y="-46" width="14" height="14" fill="${w}"/>`,
   school:`<rect x="-70" y="-50" width="140" height="50" fill="${d}"/><rect x="-74" y="-56" width="148" height="8" fill="${d}"/>${[0,1,2,3].map(i=>`<rect x="${-58+i*32}" y="-40" width="16" height="16" fill="${w}"/>`).join('')}<rect x="80" y="-96" width="3" height="96" fill="${d}"/><rect x="83" y="-94" width="22" height="14" fill="${d}"/>`,
   stall:`<path d="M-60 -50 L60 -50 L50 -68 L-50 -68Z" fill="${d}"/><rect x="-52" y="-50" width="4" height="50" fill="${d}"/><rect x="48" y="-50" width="4" height="50" fill="${d}"/><rect x="-48" y="-22" width="96" height="8" fill="${d}"/>${lit?'<circle cx="0" cy="-40" r="5" fill="#f2c98a"/>':''}`,
   shophouse:`<rect x="-80" y="-80" width="160" height="80" fill="${d}"/>${[0,1,2,3].map(i=>`<path d="M${-68+i*40} -48 v-14 a8 8 0 0 1 16 0 v14z" fill="${w}"/>`).join('')}<rect x="-80" y="-36" width="160" height="4" fill="#000"/>`,
   bus:`<rect x="-90" y="-110" width="40" height="110" fill="${d}"/><rect x="-46" y="-140" width="34" height="140" fill="${d}"/><rect x="60" y="-90" width="36" height="90" fill="${d}"/><rect x="-14" y="-34" width="80" height="30" rx="8" fill="${d}"/>${[0,1,2].map(i=>`<rect x="${-4+i*22}" y="-28" width="14" height="10" fill="${w}"/>`).join('')}${lit?[0,1,2,3,4].map(i=>`<rect x="${-40}" y="${-130+i*22}" width="6" height="8" fill="#f2c98a"/>`).join(''):''}`,
   factory:`<rect x="-70" y="-44" width="140" height="44" fill="${d}"/>${[0,1,2,3].map(i=>`<path d="M${-70+i*35} -44 l0 -18 l35 18z" fill="${d}"/>`).join('')}<rect x="54" y="-100" width="12" height="60" fill="${d}"/>`,
   festival:`${[0,1,2,3,4].map(i=>`<circle cx="${-56+i*28}" cy="${-62+Math.abs(i-2)*6}" r="7" fill="#c9774f"/>`).join('')}<path d="M-70 -72 Q0 -54 70 -72" stroke="${d}" fill="none" stroke-width="2"/><rect x="-60" y="-40" width="120" height="40" fill="${d}"/>`,
   today:`<rect x="-56" y="-50" width="112" height="50" fill="${d}"/><path d="M-66 -48 L0 -86 L66 -48Z" fill="${d}"/><rect x="-36" y="-38" width="20" height="18" fill="#f2c98a"/><rect x="16" y="-38" width="20" height="18" fill="#f2c98a"/>`,
   generic:`<rect x="-3" y="-40" width="6" height="40" fill="${d}"/><circle cx="0" cy="-58" r="26" fill="${d}"/>`};return M[k]||M.generic}
/* Expose shared datasets to the app and other scripts (legacy global mode). */
window.ROOTED_SAMPLE_DATA = { EVENTS, HERITAGE_OBJECTS, SAMPLE_QUESTIONS };
