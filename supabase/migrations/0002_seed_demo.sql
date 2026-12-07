-- Demo families seed (labelled demo data — never presented as a real user's memories).
-- Applied by `supabase db reset` (seeds run as postgres, so auth.users inserts are allowed).
-- The full labelled Lim/Wong sample content lives in frontend/demoData.ts and is loaded
-- through the server's demo-import endpoint into a family the demo user joins.
insert into auth.users (id, email, encrypted_password, email_confirmed_at, created_at, updated_at)
values
 ('00000000-0000-0000-0000-0000000000a1','jiahui@demo.rooted.local','a',now(),now(),now()),
 ('00000000-0000-0000-0000-0000000000a2','mama@demo.rooted.local','a',now(),now(),now())
on conflict (id) do nothing;

insert into public.profiles (id, display_name, elder) values
 ('00000000-0000-0000-0000-0000000000a1','Jia Hui',false),
 ('00000000-0000-0000-0000-0000000000a2','Mama',false)
on conflict (id) do nothing;

insert into public.families (id, title, zh, colour, demo, created_by) values
 ('00000000-0000-0000-0000-0000000000f1','The Lim family (demo)','林家','#5e2c26',true,'00000000-0000-0000-0000-0000000000a1'),
 ('00000000-0000-0000-0000-0000000000f2','The Wong family (demo)','黄家','#1f3a4a',true,'00000000-0000-0000-0000-0000000000a1')
on conflict (id) do nothing;

insert into public.family_members (family_id, user_id, role) values
 ('00000000-0000-0000-0000-0000000000f1','00000000-0000-0000-0000-0000000000a1','owner'),
 ('00000000-0000-0000-0000-0000000000f1','00000000-0000-0000-0000-0000000000a2','member'),
 ('00000000-0000-0000-0000-0000000000f2','00000000-0000-0000-0000-0000000000a1','owner')
on conflict do nothing;

insert into public.people (id, family_id, call_name, full_name, zh_name, born_year, languages, relation, generation, place) values
 ('00000000-0000-0000-0000-0000000000p1','00000000-0000-0000-0000-0000000000f1','Ah Ma','Tan Siew Lan','陈秀兰',1945,'Malaysian Mandarin and Hokkien','Grandmother',-2,'Ipoh'),
 ('00000000-0000-0000-0000-0000000000p2','00000000-0000-0000-0000-0000000000f1','Mama','Wong Pei Shan','黄佩珊',1973,'Cantonese','Mother',-1,'Kuala Lumpur'),
 ('00000000-0000-0000-0000-0000-0000000000p3','00000000-0000-0000-0000-0000000000f2','Por Por','Chan Mui Ying','陈美英',1948,'Cantonese','Grandmother',-2,'Kampar')
on conflict (id) do nothing;

insert into public.questions (id, family_id, person_id, text, by_name, status, sample) values
 ('00000000-0000-0000-0000-0000000000q1','00000000-0000-0000-0000-0000000000f1','00000000-0000-0000-0000-0000000000p1',
  'Ah Ma, how did you and Ah Kong first get to know each other at the kuih stall?','Jia Hui','pending',true),
 ('00000000-0000-0000-0000-0000000000q2','00000000-0000-0000-0000-0000000000f1','00000000-0000-0000-0000-0000000000p2',
  'What is one family recipe you would like us to remember?','Jia Hui','pending',true)
on conflict (id) do nothing;

insert into public.stories (id, family_id, person_id, status, title, year, place, scene, original, summary, en, ms, by_name) values
 ('00000000-0000-0000-0000-0000000000s1','00000000-0000-0000-0000-0000000000f1','00000000-0000-0000-0000-0000000000p1','published',
  'Kuih at the morning market','1962','Pasar Besar Ipoh','stall',
  '天还没亮就起身做 kuih，一块卖五分钱。全部卖完，才可以回家。',
  'As a teenager Ah Ma rose before dawn to make kuih and sold them at Pasar Besar Ipoh for five cents each.',
  'I got up before dawn to make kuih, five cents a piece. Only when everything was sold could I go home.',
  'Sebelum subuh dah bangun buat kuih, sebiji lima sen. Bila semua habis dijual, barulah boleh balik rumah.','Jia Hui')
on conflict (id) do nothing;

insert into public.story_topics (story_id, topic_id) values ('00000000-0000-0000-0000-0000000000s1','market')
on conflict do nothing;

-- Expanded sample question set (fictional demo content), matching the frontend
-- sample data in frontend demoData.ts / public data.js.
insert into public.people (id, family_id, call_name, full_name, zh_name, born_year, languages, relation, generation, place) values
 ('00000000-0000-0000-0000-0000000000p4','00000000-0000-0000-0000-0000000000f1','Ah Kong','Lim Ah Kow','林亚九',1942,'Hokkien','Grandfather',-2,'Ipoh')
on conflict (id) do nothing;

insert into public.questions (id, family_id, person_id, text, by_name, status, sample) values
 ('00000000-0000-0000-0000-0000000000q3','00000000-0000-0000-0000-0000000000f1','00000000-0000-0000-0000-0000000000p1','阿嬷，那个银手镯现在还在吗？','Jia Hui','pending',true),
 ('00000000-0000-0000-0000-0000000000q4','00000000-0000-0000-0000-0000000000f1','00000000-0000-0000-0000-0000000000p1','Can you teach me how to make ang ku kuih?','Xin Yi','pending',true),
 ('00000000-0000-0000-0000-0000000000q5','00000000-0000-0000-0000-0000000000f1','00000000-0000-0000-0000-0000000000p1','妈，你那时候为什么决定跟爸爸搬来 KL？','Papa','answered',true),
 ('00000000-0000-0000-0000-0000000000q6','00000000-0000-0000-0000-0000000000f1','00000000-0000-0000-0000-0000000000p4','爸，你第一次见到妈妈的时候是什么样子的？','Auntie Mei','answered',true),
 ('00000000-0000-0000-0000-0000000000q7','00000000-0000-0000-0000-0000000000f1','00000000-0000-0000-0000-0000000000p1','为什么以前的人要搬进新村？','Cousin Jia Yi','answered',true),
 ('00000000-0000-0000-0000-0000000000q8','00000000-0000-0000-0000-0000000000f1','00000000-0000-0000-0000-0000000000p4','What was life like before everyone had a telephone?','Cousin Ethan','pending',true),
 ('00000000-0000-0000-0000-0000000000q9','00000000-0000-0000-0000-0000000000f1','00000000-0000-0000-0000-0000000000p1','有没有一句福建话，是你妈妈以前常常跟你讲的？','Jia Hui','pending',true),
 ('00000000-0000-0000-0000-0000000000q10','00000000-0000-0000-0000-0000000000f1','00000000-0000-0000-0000-0000000000p1','以前做年糕的手艺是谁教你的？','Auntie Lin','pending',true)
on conflict (id) do nothing;
