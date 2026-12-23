/* বাংলা চর্চা — CDS English বিভাগের সাধারণ অংশ (cds.js)
   শিক্ষার্থীর অ্যাপ ও শিক্ষক প্যানেল দুই জায়গাতেই common.js-এর ঠিক পরে লোড হয়।
   প্রশ্নের ধরন, দল, নির্দেশনা, ব্যাখ্যার ছাঁচ আর NDA-র চারটি ছবি এখানে। */
'use strict';
const CDS=(()=>{
  const {esc,toBn,store}=SS;
  // id: [English নাম, বাংলা পরিচয়, শিক্ষার্থীর নির্দেশনা, ছাপার নির্দেশনা, কৌশল]
  const T={
    c_se:['Spotting Errors','বাক্যের ভুল অংশ খোঁজা','বাক্যের কোন অংশে ভুল আছে? ভুল না থাকলে “No error” বেছে নাও।','Each sentence is divided into parts. Find the part that has an error. If there is no error, choose “No error”.',['আগে subject আর verb মেলাও, তারপর preposition, article ও tense দেখো।','চারটির মধ্যে একটিতে “No error” ঠিক হতেই পারে; জোর করে ভুল বের কোরো না।']],
    c_fb:['Fill in the Blanks','শূন্যস্থানে সঠিক শব্দ','শূন্যস্থানে সবচেয়ে মানানসই শব্দটি বসাও।','Fill in the blank with the most suitable word.',['আগে নিজে একটি শব্দ ভাবো, তারপর বিকল্প দেখো।','শূন্যস্থানের আগে-পরের শব্দের সঙ্গে কোনটি স্বাভাবিকভাবে বসে, সেটি খেয়াল করো।']],
    c_pr:['Prepositions & Determiners','Preposition, article ও determiner','শূন্যস্থানে সঠিক preposition বা determiner বসাও।','Fill in the blank with the correct preposition or determiner.',['verb বা adjective-এর সঙ্গে কোন preposition বসে, সেটি জোড়া ধরে মনে রাখো: afraid of, depend on।','জায়গা ও সময়ের ক্ষেত্রে: at ছোট বিন্দু, on তল বা দিন, in ভেতর বা লম্বা সময়।']],
    c_si:['Sentence Improvement','দাগ দেওয়া অংশ শুদ্ধ করা','দাগ দেওয়া অংশের বদলে কোনটি বসলে বাক্যটি শুদ্ধ হয়?','Choose the option that improves the underlined part. If it is already correct, choose “No improvement”.',['দাগের অংশে একই অর্থের দুটি শব্দ আছে কি না দেখো।','বিকল্প বসিয়ে পুরো বাক্যটি একবার পড়ো।']],
    c_sc:['Sentence Completion','অসমাপ্ত বাক্য শেষ করা','বাক্যটি সঠিকভাবে সম্পূর্ণ করো।','Complete the sentence with the correct option.',['প্রথম অংশের tense আর ভাবের সঙ্গে শেষ অংশ মেলাও।','বৈপরীত্যে but বা although, কারণে because, ফলে so।']],
    c_ps:['Parts of Speech','শব্দের শ্রেণি চেনা','দাগ দেওয়া শব্দটি কোন part of speech?','Identify the part of speech of the underlined word.',['শব্দ দেখে নয়, বাক্যে তার কাজ দেখে ঠিক করো।','noun-এর আগে বসে তাকে বোঝালে adjective, verb-কে বোঝালে adverb।']],
    c_di:['Reported Speech','Direct থেকে indirect','সঠিক indirect speech কোনটি?','Choose the correct reported speech.',['আদেশে ordered বা told + to, প্রশ্নে asked + if বা wh-word।','reporting verb past হলে ভেতরের tense সাধারণত এক ধাপ পেছায়।']],
    c_av:['Active & Passive Voice','Voice পরিবর্তন','সঠিক voice পরিবর্তন কোনটি?','Choose the correct change of voice.',['tense বদলাবে না: eats হলে is eaten, ate হলে was eaten।','object থেকে subject হলে verb নতুন subject-এর সঙ্গে মেলাও।']],
    c_tf:['Combining Sentences','দুটি বাক্য জোড়া দেওয়া','বাক্য দুটিকে সঠিকভাবে কোনটি জোড়া দিয়েছে?','Choose the correct combination of the two sentences.',['জোড়া দেওয়ার পর মূল অর্থ যেন না বদলায়।','when, before, after-এর পরে ভবিষ্যৎ বোঝাতে simple present বসে।']],
    c_dm:['Discourse Markers','However, moreover ধরনের সংযোজক','শূন্যস্থানে সঠিক discourse marker বসাও।','Choose the most suitable discourse marker.',['আগের কথার সঙ্গে সম্পর্ক দেখো: যোগ, বৈপরীত্য, কারণ না ফল।']],
    c_syn:['Synonyms','সমার্থক শব্দ','দাগ দেওয়া শব্দের সবচেয়ে কাছের অর্থ কোনটি?','Choose the option nearest in meaning to the underlined word.',['বাক্যের ভেতরে শব্দটি কোন অর্থে বসেছে, আগে সেটি ধরো।','বিকল্পটি বাক্যে বসিয়ে দেখো অর্থ একই থাকে কি না।']],
    c_ant:['Antonyms','বিপরীত শব্দ','দাগ দেওয়া শব্দের বিপরীত অর্থ কোনটি?','Choose the option opposite in meaning to the underlined word.',['বিকল্পে সমার্থক শব্দও ফাঁদ হিসেবে থাকে; “বিপরীত” চাওয়া হয়েছে, মনে রেখো।']],
    c_id:['Idioms & Phrases','বাগধারার অর্থ','বাগধারাটির সঠিক অর্থ কোনটি?','Choose the correct meaning of the idiom or phrase.',['শব্দ ধরে ধরে অনুবাদ করলে প্রায়ই ভুল উত্তরটি পাওয়া যায়।','প্রতিদিন পাঁচটি বাগধারা নিজের বাক্যে লেখো।']],
    c_ph:['Phrasal Verbs','Phrasal verb ও phrase','দাগ দেওয়া অংশের অর্থ বা সঠিক phrasal verb কোনটি?','Choose the correct meaning or phrasal verb.',['একই verb-এর পরে preposition বদলালে অর্থও বদলায়: put off, put on, put up with।']],
    c_hm:['Word Usage','কাছাকাছি শব্দের সঠিক ব্যবহার','শব্দটির সঠিক ব্যবহার বেছে নাও।','Choose the correct use of the given word.',['affect/effect, principal/principle-এর মতো জোড়া একসঙ্গে শেখো।']],
    c_pw:['Paired Words','দুটি শব্দের অর্থের পার্থক্য','শব্দ দুটির সঠিক অর্থ কোনটিতে আছে?','Choose the option that gives the correct meanings of both words.',['একটি শব্দের অর্থ নিশ্চিত জানলেই সাধারণত দুটি বিকল্প বাদ দেওয়া যায়।']],
    c_wm:['Word Meaning','শব্দের অর্থ','সবচেয়ে সঠিক অর্থটি বেছে নাও।','Choose the correct meaning of the word.',['শব্দের মূল ও প্রত্যয় দেখো: -phobia ভয়, -cracy শাসন, -logy বিদ্যা।']],
    c_ml:['Match the List','তালিকা মেলানো','List I-এর সঙ্গে List II মেলাও।','Match List I with List II and choose the correct answer.',['যেটি নিশ্চিত জানো, সেটি দিয়ে বিকল্প বাদ দাও। প্রায়ই দুটি মিললেই উত্তর পাওয়া যায়।']],
    c_lw:['Loan Words','ইংরেজিতে বিদেশি শব্দ','List I-এর সঙ্গে List II মেলাও।','Match the loan words in List I with their meanings in List II.',['ফরাসি ও লাতিন থেকে আসা শব্দগুলো অর্থসহ তালিকা করে পড়ো।']],
    c_sp:['Spelling','শুদ্ধ বানান','কোন বানানটি শুদ্ধ?','Choose the correct spelling.',['জোড়া অক্ষর খেয়াল করো: accommodate, committee, embarrass।']],
    c_so:['Ordering of Sentences','P, Q, R, S বাক্য সাজানো','S1 ও S6 ঠিক আছে। মাঝের P, Q, R, S বাক্যগুলোর সঠিক ক্রম কোনটি?','The first (S1) and the last (S6) sentences are given. Choose the proper order of P, Q, R and S.',['this, they, it যার কথা বলছে, সেই বাক্যটি আগে বসবে।','প্রথম বাক্য থেকে কোনটি সরাসরি আসে, সেটি আগে ঠিক করো।']],
    c_wo:['Ordering of Words','বাক্যের টুকরো সাজানো','P, Q, R, S টুকরোগুলো কোন ক্রমে সাজালে সঠিক বাক্য হয়?','Rearrange the parts P, Q, R and S to make a correct sentence.',['আগে subject-এর সঙ্গে verb-এর টুকরোটি মেলাও, তারপর object।','relative pronoun (who, which) তার noun-এর ঠিক পরে বসে।']],
    c_rc:['Reading Comprehension','Passage পড়ে উত্তর','Passage পড়ে উত্তর দাও।','Read the passage and answer the questions that follow.',['আগে প্রশ্ন দেখে নাও, তারপর passage পড়ো।','উত্তর passage থেকেই হবে; নিজের জ্ঞান থেকে নয়।']],
    c_cl:['Cloze Passage','Passage-এর শূন্যস্থান','Passage-এর এই নম্বরের শূন্যস্থানে সঠিক শব্দ কোনটি?','Read the passage and choose the best word for each numbered blank.',['ফাঁকা রেখেই একবার পুরোটা পড়ে মূল ভাব ধরো।','a না an, একবচন না বহুবচন: পাশের শব্দ থেকেই ইঙ্গিত পাবে।']],
    c_cs:['Sentence Relation','দুটি বাক্যের সম্পর্ক','প্রথম বাক্যের সঙ্গে দ্বিতীয় বাক্যের সম্পর্ক কী?','Choose how the second sentence is related to the first.',['দ্বিতীয় বাক্যটি উদাহরণ, কারণ, ফল, না উল্টো কথা, আগে নিজে ঠিক করো।']],
    c_gk:['NDA General Ability','বিজ্ঞান, ইতিহাস, ভূগোল, সংবিধান (NDA)','সঠিক উত্তরটি বেছে নাও।','Choose the correct answer.',['এগুলো NDA-র সাধারণ জ্ঞানের প্রশ্ন; CDS English-এ আসে না।']]
  };
  const G=[
    {id:'voc',t:'Vocabulary',b:'শব্দভান্ডার',i:'📚',ch:['c_syn','c_ant','c_id','c_ph','c_hm','c_pw','c_wm','c_ml','c_lw','c_sp']},
    {id:'gram',t:'Grammar',b:'ব্যাকরণ',i:'✏️',ch:['c_se','c_fb','c_pr','c_si','c_sc','c_ps','c_di','c_av','c_tf','c_dm']},
    {id:'ord',t:'Ordering',b:'বাক্য সাজানো',i:'🔀',ch:['c_so','c_wo']},
    {id:'read',t:'Reading',b:'পাঠ ও অনুধাবন',i:'📖',ch:['c_rc','c_cl','c_cs']},
    {id:'gk',t:'NDA General Ability',b:'NDA সাধারণ জ্ঞান',i:'🌍',ch:['c_gk']}
  ];
  const CAT=[['Tense','কাল'],['Subject–Verb Agreement','কর্তা-ক্রিয়ার মিল'],['Preposition','in, on, at, of'],['Article','a, an, the'],['Pronoun & Relative','সর্বনাম'],['Noun & Number','বচন'],['Adjective & Comparison','তুলনা'],['Adverb','ক্রিয়াবিশেষণ'],['Quantifier','few, little, much'],['Conjunction','সংযোজক'],['Conditional & Wish','শর্ত'],['Modal Verb','may, must'],['Gerund, Infinitive, Participle','to না -ing'],['Voice','বাচ্য'],['Narration','উক্তি'],['Phrasal Verb & Phrase','শব্দজোট'],['Word Usage','কাছাকাছি শব্দ'],['Redundancy & Parallelism','বাড়তি শব্দ'],['Question, Tag & Order','শব্দক্রম']];
  const YR=[]; for(let y=2026;y>=2016;y--) ['II','I'].forEach(k=>{ if(y!==2016||k==='II') YR.push(`CDS ${y} (${k})`); });
  const PAPERS=[...YR,'NDA 2026 (I)'];
  // সাম্প্রতিক CDS প্রশ্নপত্রে (২০২৪–২৬) কোন ধরন গড়ে কয়টি করে আসে — মডেল টেস্টের অনুপাত
  const MIX={c_hm:12,c_ml:11,c_so:10,c_se:9,c_id:8,c_pr:8,c_cs:8,c_pw:8,c_wo:7,c_ps:6,c_rc:6,c_syn:5,c_ant:5,c_wm:5,c_cl:3,c_fb:3,c_dm:2,c_lw:2,c_si:1,c_tf:1};
  const is=id=>/^c_/.test(id||''), bn6=id=>/^p[lom]_/.test(id||''), any=id=>/^[clev]_/.test(id||'')||bn6(id), name=id=>T[id]?T[id][0]:id;
  const FIX=/^(no error|no improvement|both\b|neither\b|none of|all of|all the|\d.* only$|only )/i, FIXB=/সব ?(গুলো|কটি|ক’টি|কয়টি)|কোনো?টি(ই|র কোনোটিই)? ?নয়|উভয়|^[ওউ]পরের/;
  const fixed=(ch,o)=>['c_se','c_so','c_wo','c_ml','c_lw','c_ps'].includes(ch)||(o||[]).some(x=>(bn6(ch)?FIXB:FIX).test(String(x).trim()));
  const noBn=s=>!/[\u0980-\u09ff]/.test(String(s||''));
  const en=q=>{ const c=q.chapter||q.chapter_id||q.ch; return bn6(c)?false:any(c)||noBn(q.text)&&(q.options||[]).every(noBn)&&/[a-z]/i.test(q.text||''); };
  const strip=(ch,t)=>is(ch)?String(t).replace(/^(Synonym|Antonym|Idiom|Meaning): /,''):t;
  // ব্যাখ্যার ছাঁচ: “অর্থ: … / ব্যাখ্যা: … / Explanation: … / বিকল্পের অর্থ: … / সারাংশ: … / সতর্কতা: … / সূত্র: …”
  const KEY={'অর্থ':'m','ব্যাখ্যা':'b','Explanation':'e','বিকল্পের অর্থ':'o','সারাংশ':'p','সতর্কতা':'w','সূত্র':'s'};
  // বিসিএস বাংলার ব্যাখ্যায় শুধু বাংলা থাকে: “ব্যাখ্যা: … / সতর্কতা: … / সূত্র: …”
  const BX=/^ব্যাখ্যা: [^\n]*(\n(সতর্কতা|সূত্র): [^\n]*)*$/;
  const parse=x=>{ if(!/^Explanation: /m.test(x||'')&&!BX.test(x||'')) return null; const r={}; String(x).split('\n').forEach(l=>{ const m=/^([^:]{3,14}): (.*)$/.exec(l); if(m&&KEY[m[1]]) r[KEY[m[1]]]=m[2]; }); return r; };
  const num=x=>{ const m=/প্রশ্ন ([০-৯]+)\s*$/.exec(x||''); return m?+SS.toEn(m[1]):0; };
  const LANG=[['bn','বাংলা'],['en','English'],['both','দুটোই']], lang=()=>store.get('bc_cdslang','bn');
  const applyLang=()=>{ document.body.dataset.cl=lang(); document.querySelectorAll('.cdl button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.cl===lang())); };
  const langHTML=()=>`<div class="cdl" role="group" aria-label="ব্যাখ্যার ভাষা">${LANG.map(([k,t])=>`<button type="button" data-cl="${k}" aria-pressed="${lang()===k}">${t}</button>`).join('')}</div>`;
  const exHTML=(x,noLang)=>{ const r=parse(x); if(!r) return null; const B=r.e?'bn':''; const row=(k,l,c)=>r[k]?`<div class="${c}"><b>${l}</b><span>${esc(r[k])}</span></div>`:'';
    return `<div class="cdx">${noLang||!r.e?'':langHTML()}${row('m','অর্থ',B)}${row('b','ব্যাখ্যা',B)}${row('e','Explanation','en')}${r.o?`<div class="bn"><b>বিকল্পের অর্থ</b><span>${r.o.split(' | ').map(esc).join('<br>')}</span></div>`:''}${r.p?`<details class="bn"><summary>Passage-এর সারাংশ (বাংলা)</summary><span>${esc(r.p)}</span></details>`:''}${r.w?`<div class="wn">⚠ ${esc(r.w)}</div>`:''}${r.s?`<div class="sr">${esc(r.s)}</div>`:''}</div>`; };
  document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('.cdl [data-cl]'); if(!b) return; e.stopPropagation(); store.set('bc_cdslang',b.dataset.cl); applyLang(); },true);
  if(document.body) applyLang(); else document.addEventListener('DOMContentLoaded',applyLang);
  const figs=(()=>{
const A = '<defs><marker id="ar" markerWidth="8" markerHeight="8" refX="6" refY="3.5" orient="auto"><path d="M0 0 7 3.5 0 7z" fill="currentColor"/></marker></defs>';
const svg = (w, h, b, max) => `<svg class="fig" viewBox="0 0 ${w} ${h}" style="max-width:${max || w}px" fill="none" stroke="currentColor" stroke-width="2" role="img">${A}${b}</svg>`;
const T = (x, y, s, a = 'middle') => `<text x="${x}" y="${y}" text-anchor="${a}" fill="currentColor" stroke="none" font-size="15">${s}</text>`;
const tri = (x, y) => `<path d="M${x} ${y + 104} L${x + 60} ${y} L${x + 120} ${y + 104}z"/>`;
const inn = (x, y) => `<path d="M${x - 2} ${y + 34} L${x + 30} ${y + 52}" marker-end="url(#ar)"/>`;
const prism = (x, y, l, rest) => tri(x, y) + inn(x, y) + `<path d="M${x + 30} ${y + 52} L${x + 105} ${y + 78}"/>` + rest + T(x + 60, y + 158, l);
return {
  wires: svg(420, 150, `<path d="M10 75H90M250 75H400"/><path d="M90 75C120 10 220 10 250 75C220 140 120 140 90 75"/><circle cx="90" cy="75" r="4" fill="currentColor"/><circle cx="250" cy="75" r="4" fill="currentColor"/><circle cx="400" cy="75" r="4" fill="currentColor"/>` + T(170, 18, 'L, A') + T(170, 48, 'Wire') + T(170, 114, 'Wire') + T(170, 143, 'L, A') + T(325, 66, 'Wire') + T(325, 96, 'L, A') + T(82, 98, 'X') + T(262, 98, 'Y') + T(404, 98, 'Z')),
  prism: svg(180, 130, tri(30, 10) + inn(30, 10) + `<path d="M60 62 L135 88"/>` + T(90, 46, '60°') + T(76, 84, '90°') + T(90, 106, 'Glass'), 220),
  prisms: svg(560, 175, prism(10, 10, '(a)', '<path d="M115 88 L92 114 L112 138" marker-end="url(#ar)"/>') + prism(150, 10, '(b)', '<path d="M255 88 L240 114 L170 142" marker-end="url(#ar)"/>') + prism(290, 10, '(c)', '<path d="M395 88 L382 114 V142" marker-end="url(#ar)"/><path d="M382 120h6v-6"/>') + prism(430, 10, '(d)', '<path d="M535 88 V142" marker-end="url(#ar)"/><path d="M535 120h6v-6"/>')),
  slab: svg(300, 150, `<path d="M70 25H270L230 125H30z"/><path d="M270 25 230 125" stroke-width="4"/><path d="M272 34l8 5M267 46l8 5M262 58l8 5M257 70l8 5M252 82l8 5M247 94l8 5M242 106l8 5M237 118l8 5"/><path d="M240 25A30 30 0 0 0 259 53"/>` + T(62, 22, 'A') + T(280, 22, 'B') + T(236, 145, 'C') + T(24, 145, 'D') + T(236, 52, 'θ')),
  graph: svg(400, 240, `<path d="M60 200H385" marker-end="url(#ar)"/><path d="M60 200V18" marker-end="url(#ar)"/><path d="M60 200 110 40H260L310 200" stroke-width="3"/><path d="M110 40V200M260 40V200" stroke-dasharray="5 5"/><path d="M55 160h10M55 120h10M55 80h10M55 40h10M110 196v8M160 196v8M210 196v8M260 196v8M310 196v8M360 196v8"/>` + [[5, 165], [10, 125], [15, 85], [20, 45]].map(a => T(46, a[1], a[0], 'end')).join('') + [0, 5, 10, 15, 20, 25, 30].map((v, i) => T(60 + i * 50, 220, v)).join('') + T(220, 238, 't (s)') + T(20, 24, 'F (N)', 'start')),
};
  })();
  // স্যারের টেস্টে সার্ভার বিকল্প এলোমেলো করে; "No error", "1 and 2 only" ধরনের বিকল্প আবার নিজের জায়গায় বসে
  const tidy=q=>{ if(!q||!any(q.chapter)||!Array.isArray(q.options)||!fixed(q.chapter,q.options)) return q;
    const at=o=>(bn6(q.chapter)?FIXB:FIX).test(String(o).trim())?1e6:q.chapter==='c_se'?(i=>i<0?1e5:i)(String(q.text).indexOf(o)):0;
    return {...q,options:q.options.slice().sort((a,b)=>at(a)-at(b)||(a<b?-1:a>b?1:0))}; };
  return {T,G,CAT,PAPERS,MIX,is,any,name,tidy,fixed,en,strip,parse,num,exHTML,langHTML,applyLang,figs};
})();
