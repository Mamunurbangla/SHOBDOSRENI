/* বাংলা চর্চা — বিসিএস বাংলা, English Literature আর Grammar & Vocabulary বিভাগের সাধারণ অংশ (lit.js)
   শিক্ষার্থীর অ্যাপ ও শিক্ষক প্যানেল দুই জায়গাতেই cds.js-এর ঠিক পরে লোড হয়।
   অধ্যায়ের নাম, টপিক বাছাইয়ের তালিকা, আর পর্দা ও ছাপা দুই জায়গার পাঠের ছাঁচ এখানে।
   তিন বিভাগ একই ছাঁচ (mkSec) থেকে তৈরি: BNG, LIT আর GRM। পাঠের লেখা (bcs-lessons.js, lit-lessons.js, gram-lessons.js, voc-lessons.js)
   বড় ফাইল, তাই দরকার হলে তবেই আনা হয়। */
'use strict';
const mkSec=o=>{
  const {esc,toBn}=SS, {T,G}=o, PL=o.plain;
  const ALL=G.flatMap(g=>g.ch), is=id=>o.re.test(id||''), name=id=>T[id]?T[id][0]:id;
  const key=(ch,cat)=>ch+'|'+cat, un=k=>{ const i=k.indexOf('|'); return [k.slice(0,i),k.slice(i+1)]; };
  // ── পাঠ আনা ──
  let P=null, AL=null; const list=()=>AL||[];
  const add=f=>new Promise((ok,no)=>{ const me=document.querySelector('script[src*="lit.js"]'), s=document.createElement('script'); s.src=me?me.getAttribute('src').replace('lit.js',f):f; s.onload=ok; s.onerror=()=>{ s.remove(); no({code:'network'}); }; document.head.appendChild(s); });
  // আগে আসা ফাইল দ্বিতীয়বার আনা হয় না (একই const দুবার হলে ভুল হয়)
  const got={}, load=()=>AL?Promise.resolve(AL):P||(P=Promise.all(o.file.map(f=>got[f]||(got[f]=add(f).catch(e=>{ delete got[f]; throw e; })))).then(()=>AL=o.list(),e=>{ P=null; throw e; }));
  const les=k=>{ const [c,t]=un(k); return list().find(l=>l.c===c&&l.t===t); };
  // টপিকের ক্রম পাঠের ক্রম; পাঠ না থাকা টপিক শেষে
  const cats=c=>{ const o=list().filter(l=>l.c===c.id).map(l=>l.t), at=x=>o.indexOf(x)<0?999:o.indexOf(x); return Object.entries(c.cats||{}).sort((a,b)=>at(a[0])-at(b[0])||(a[0]<b[0]?-1:1)); };
  // ── একটি প্রশ্ন থেকে মনে রাখার এক লাইন ──
  const GEN=/^(Which of the following was written by|Which of these is a work of|Which title belongs to|Find the work of)|is the author of —$/;
  const covered=(l,q)=>{ if(!l) return false; const s=q.text+' '+q.answer, m=/‘([^‘]+)’/.exec(q.text);
    if(l.w){ const has=t=>l.w.some(x=>x[1].some(r=>r[0]===t)); if(m&&has(m[1])||GEN.test(q.text)&&has(q.answer)) return true; }
    return !!(l.h&&l.h.some(h=>s.includes(h[0]))); };
  const fact=q=>{ const a=`<b>${esc(q.answer)}</b>`, x=CDS.parse(q.explain)||{}, t=String(q.text).trim(), qu=/^(‘.+’) — (In which play|Who wrote or said|This line)/.exec(t);
    let h=qu?`${esc(qu[1])} → ${a}`:t.includes('——')?esc(t).replace('——',a):/—$/.test(t)?esc(t.replace(/\s*—$/,''))+' '+a:`${esc(t)} → ${a}`;
    if(t.includes('____')){ const k=(t.match(/_{3,}/g)||[]).length, p=String(q.answer).split(/\s*(?:,|;|\/|…|\.\.\.|&)\s*/); let i=0; h=k===1?esc(t).replace(/_{3,}/,()=>a):p.length===k?esc(t).replace(/_{3,}/g,()=>`<b>${esc(p[i++])}</b>`):`${esc(t)} → ${a}`; }
    h=h.replace(/\[\[(.+?)\]\]/g,'<u>$1</u>');
    return `<div class="lz-f">${h}${x.b&&!o.plain?` <span>(${esc(x.b.replace(/।$/,''))})</span>`:''}</div>`; };
  // শব্দের এক সারি: [শব্দ, পদ, বাংলা, English অর্থ, উদাহরণ, সমার্থক, বিপরীত]
  const vrow=([w,p,b,d,e,s,a])=>`<div class="lz-v"><b>${esc(w)}</b>${p?` <i>${esc(p)}</i>`:''}${b?` <em>${esc(b)}</em>`:''}${d?`<span>${esc(d)}</span>`:''}${e?`<span class="ex">${esc(e)}</span>`:''}${s||a?`<span class="sa">${s?'= '+esc(s):''}${s&&a?' &nbsp; ':''}${a?'≠ '+esc(a):''}</span>`:''}</div>`;
  // “রচনার নাম (সাল): …” ধরনের অনুচ্ছেদে শুরুর নামটুকু মোটা
  const para=x=>{ const m=/^(.{2,70}?): (?=\S)/.exec(x); return m&&!/।/.test(m[1])?`<b>${esc(m[1])}:</b> ${esc(x.slice(m[0].length))}`:esc(x); };
  // বিসিএস বাংলার পাঠ: গুরুত্ব, অনুচ্ছেদ, লেখক ও উক্তির তালিকা, বেশি আসা প্রশ্ন
  const bnTop=l=>(l.g?`<div class="lz-g">📊 ${esc(l.g)}</div>`:'')+(l.s||[]).map(([t,p,x])=>`<div class="lz-s">${esc(t)}</div>${p.map(y=>`<p>${para(y)}</p>`).join('')}${x?`<div class="lz-x">${x.map(y=>`<div>${esc(y)}</div>`).join('')}</div>`:''}`).join('');
  const bnTab=l=>(l.a?`<div class="lz-h">লেখক পরিচিতি</div>`+l.a.map(([a,y,b,f])=>`<div class="lz-r"><b>${esc(a)}</b> <span>${esc([y,b].filter(Boolean).join(' · '))}${f?(y||b?' · ':'')+esc(f):''}</span></div>`).join(''):'')+(l.q?`<div class="lz-h">পরীক্ষায় আসা উক্তি ও পঙ্‌ক্তি</div>`+l.q.map(([t,a])=>`<div class="lz-r">‘${esc(t)}’ <b>— ${esc(a)}</b></div>`).join(''):'');
  const bnTopQ=l=>l.m?`<div class="lz-h">সবচেয়ে বেশি আসা প্রশ্ন</div>`+l.m.map(([t,a,n,b])=>`<div class="lz-f">${esc(t)} → <b>${esc(a)}</b> <small>${b?`বিসিএসে ${toBn(b)} বার, `:''}মোট ${toBn(n)}টি পরীক্ষায়</small></div>`).join(''):'';
  // o: {tab: তালিকা দেখাবে, qs: ঝালাইয়ের প্রশ্ন}
  const html=(l,o)=>{ const n=y=>y?toBn(y):''; let h=bnTop(l);
    if(l.p.length) h+=`<ul class="lz-p">${l.p.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;
    if(l.v) h+=l.v.map(vrow).join('');
    if(l.x) h+=`<div class="lz-x">${l.x.map(x=>`<div>${esc(x)}</div>`).join('')}</div>`;
    if(o.tab) h+=bnTab(l);
    if(o.tab&&l.w) h+=`<div class="lz-h">রচনার তালিকা</div>`+l.w.map(([a,r])=>`${l.w.length>1?`<div class="lz-a">${esc(a)}</div>`:''}${r.map(x=>`<div class="lz-r"><b>${esc(x[0])}</b> <span>${esc([x[1],n(x[2])].filter(Boolean).join(', '))}${x[3]?' · '+esc(x[3]):''}</span></div>`).join('')}`).join('');
    if(o.tab&&l.h) h+=`<div class="lz-h">চরিত্রের তালিকা</div>`+l.h.map(x=>`<div class="lz-r"><b>${esc(x[0])}</b> <span>${esc(x[1])} (${esc(x[2])})${x[3]?' · '+esc(x[3]):''}</span></div>`).join('');
    const f=(o.qs||[]).filter(q=>!(o.tab&&!PL&&covered(l,q))); if(f.length) h+=`<div class="lz-h">${PL?'প্রশ্নে যেভাবে আসে':'দ্রুত ঝালাই'}</div>`+f.map(fact).join(''); else h+=bnTopQ(l);
    return h; };
  // ── টপিক বাছাই: el-এ অধ্যায় ধরে টপিকের চিপ; sel হলো {key:1} ──
  const picker=(el,chs,sel,cb)=>{ let q='', open={};
    const count=()=>chs.reduce((a,c)=>a+Object.entries(c.cats).reduce((s,[t,n])=>s+(sel[key(c.id,t)]?n:0),0),0);
    const body=()=>G.map(g=>{ const l=g.ch.map(id=>chs.find(c=>c.id===id)).filter(Boolean).map(c=>{ let ts=cats(c); if(q) ts=ts.filter(([t])=>{ const L=les(key(c.id,t)); return (t+' '+(L?L.b:'')+' '+name(c.id)).toLowerCase().includes(q); }); if(!ts.length) return '';
        const on=ts.filter(([t])=>sel[key(c.id,t)]).length;
        return `<details class="lpk" data-ch="${c.id}" ${q||open[c.id]?'open':''}><summary><span>${esc(name(c.id))}<small>${esc(T[c.id][1])}</small></span><em>${on?toBn(on)+'/'+toBn(ts.length):toBn(ts.length)+'টি টপিক'}</em></summary><button type="button" class="btn sm" data-all="${c.id}">${on===ts.length?'সব বাদ':'সব বাছো'.replace('বাছো',document.getElementById('tabs')?'বাছুন':'বাছো')}</button><div class="chips">${ts.map(([t,n])=>`<button type="button" class="chip ${sel[key(c.id,t)]?'on':''}" aria-pressed="${!!sel[key(c.id,t)]}" data-k="${esc(key(c.id,t))}">${esc(t)} <small>${toBn(n)}</small></button>`).join('')}</div></details>`; }).join(''); return l?`<div class="lpg">${g.i} ${esc(g.t)}</div>${l}`:''; }).join('')||'<p class="muted small">এই নামে কোনো টপিক নেই।</p>';
    el.innerHTML='<input class="in" type="search" placeholder="'+o.ph+'" aria-label="টপিক খুঁজুন"><div class="lpb"></div>'; const b=el.querySelector('.lpb'), draw=()=>{ b.innerHTML=body(); };
    el.querySelector('input').oninput=e=>{ q=e.target.value.trim().toLowerCase(); draw(); };
    b.addEventListener('toggle',e=>{ if(!q&&e.target.dataset.ch) open[e.target.dataset.ch]=e.target.open; },true);
    b.onclick=e=>{ const c=e.target.closest('[data-k]'), a=e.target.closest('[data-all]'); if(!c&&!a) return;
      if(c){ if(sel[c.dataset.k]) delete sel[c.dataset.k]; else sel[c.dataset.k]=1; } else { const ks=[...a.closest('details').querySelectorAll('[data-k]')].map(x=>x.dataset.k), all=ks.every(k=>sel[k]); ks.forEach(k=>{ if(all) delete sel[k]; else sel[k]=1; }); open[a.dataset.all]=1; }
      draw(); cb(); };
    draw(); return {draw,count,clear(){ Object.keys(sel).forEach(k=>delete sel[k]); draw(); cb(); }}; };
  // বাছাইয়ের নাম: এক টপিক হলে টপিক, এক অধ্যায়ের সব হলে অধ্যায়
  const title=(ks,chs)=>{ if(ks.length===1) return un(ks[0])[1]; const c=[...new Set(ks.map(k=>un(k)[0]))]; if(c.length===1){ const x=(chs||[]).find(y=>y.id===c[0]); return x&&Object.keys(x.cats).length===ks.length?name(c[0]):ks.length<=3?ks.map(k=>un(k)[1]).join(', '):name(c[0]); } return ks.length<=3?ks.map(k=>un(k)[1]).join(', '):''; };
  // শিরোনামের নাম: বাছাই পুরোটাই এক ভাগের হলে (যেমন শুধু শব্দভান্ডার) সেই ভাগের নাম
  const tt=ks=>{ const x=(o.split||[]).find(s=>ks.length&&ks.every(k=>s.re.test(k))); return x?x.f:o.t; };
  const tagNo=t=>+SS.toEn((/^[০-৯]+/.exec(t)||['0'])[0]);
  return {k:o.k,t:o.t,s:o.s,i:o.i,paper:o.paper,tag:o.tag,plain:!!o.plain,bn:!!o.bn,tabs:!o.plain||!!o.bn,list,split:o.split,tt,T,G,ALL,is,name,key,un,load,les,cats,html,fact,picker,title,tagNo};
};
// T-এ id: [English নাম, বাংলা পরিচয়]
const LIT=mkSec({k:'lit',t:'English Literature',s:'সাহিত্য',i:'📜',paper:4,re:/^l_/,tag:'BCS',file:['lit-lessons.js'],list:()=>LIT_LESSONS,ph:'টপিক খুঁজুন: Keats, Hamlet, elegy…',
  T:{
    l_age:['Literary Periods & Movements','যুগবিভাগ, সাল ও আন্দোলন'], l_old:['Old & Middle English','৪৫০–১৫০০ · Beowulf, Chaucer'],
    l_eliz:['Elizabethan Age','১৫৫৮–১৬০৩ · Marlowe, Spenser, Sidney'], l_shak:['William Shakespeare','নাটক, সনেট, কাহিনি'],
    l_jac:['Jacobean to Commonwealth','১৬০৩–১৬৬০ · Jonson, Bacon, Donne'], l_res:['Milton & Restoration','১৬৬০–১৭০০ · Milton, Dryden, Congreve'],
    l_aug:['Augustan Age & Age of Sensibility','১৭০০–১৭৮৫ · Pope, Swift, Johnson, Gray'], l_rom:['Romantic Period','১৭৯৮–১৮৩২ · Wordsworth থেকে Jane Austen'],
    l_vic:['Victorian Period','১৮৩২–১৯০১ · Tennyson, Dickens, Hardy'], l_mod:['Modern Period','১৯০১–১৯৩৯ · Yeats, Eliot, Shaw, Joyce'],
    l_post:['Postmodern Period','১৯৩৯ থেকে · Orwell, Beckett, Heaney'], l_ame:['American Literature','Twain, Frost, Hemingway, Miller'],
    l_wor:['World Literature','গ্রিক, রুশ, ফরাসি, ভারতীয়, আফ্রিকান'], l_nob:['Prizes & Honours','নোবেল, বুকার, Poet Laureate'],
    l_quo:['Famous Quotations','কোন উক্তি কার, কোন লেখার'], l_cha:['Famous Characters','কোন চরিত্র কোন লেখার'],
    l_ter:['Literary Terms','কবিতা, নাটক ও উপন্যাসের পরিভাষা'], l_fig:['Figures of Speech','simile, metaphor ও অন্য অলংকার'],
    l_tit:['Titles, Pen Names & Epithets','ছদ্মনাম, উপাধি, একই রকম নাম'] },
  G:[{t:'যুগ ধরে ইংরেজি সাহিত্য',i:'🕰️',ch:['l_age','l_old','l_eliz','l_shak','l_jac','l_res','l_aug','l_rom','l_vic','l_mod','l_post']},
    {t:'বিশ্বসাহিত্য ও পুরস্কার',i:'🌍',ch:['l_ame','l_wor','l_nob']},
    {t:'উক্তি, চরিত্র, পরিভাষা ও নাম',i:'💬',ch:['l_quo','l_cha','l_ter','l_fig','l_tit']}]});
// গ্রামারের অধ্যায় e_, শব্দভান্ডারের অধ্যায় v_; অনুমতি ও সার্ভারের ফাংশন একই
const GRM=mkSec({k:'gram',t:'Grammar & Vocabulary',s:'গ্রামার ও শব্দ',i:'✍️',paper:5,re:/^[ev]_/,tag:'',plain:1,file:['gram-lessons.js','voc-lessons.js','oxford-lessons.js'],list:()=>GRAM_LESSONS.concat(VOC_LESSONS,OXF_LESSONS),
  split:[{t:'✍️ গ্রামার',f:'English Grammar',re:/^e_(?!ox)/},{t:'🔤 Vocabulary',f:'English Vocabulary',re:/^v_/},{t:'📘 Oxford Phrasal Verbs & Idioms',f:'Oxford Phrasal Verbs & Idioms',re:/^e_ox/}],ph:'টপিক খুঁজুন: tense, idiom, Word Smart…',
  T:{
    e_pos:['Parts of Speech & Word Formation','পদ চেনা ও শব্দ গঠন'], e_noun:['Noun, Number, Gender & Case','বিশেষ্য, বচন, লিঙ্গ ও কারক'],
    e_art:['Articles & Determiners','a, an, the ও few, little, much'], e_pro:['Pronoun','সর্বনাম'],
    e_adj:['Adjective, Adverb & Degree','বিশেষণ, ক্রিয়াবিশেষণ ও তুলনা'], e_verb:['Verb: Kinds & Forms','ক্রিয়ার প্রকার ও রূপ'],
    e_sva:['Subject-Verb Agreement','কর্তা ও ক্রিয়ার মিল'], e_con:['Conditionals & Subjunctive','if, unless, wish, as if'],
    e_ten:['Tense & Sequence of Tense','কাল ও কালের ধারাবাহিকতা'], e_rfv:['Right Form of Verbs & Modals','ক্রিয়ার সঠিক রূপ, can, must, should'],
    e_nf:['Gerund, Participle & Infinitive','অসমাপিকা ক্রিয়া'], e_voi:['Voice','বাচ্য'], e_nar:['Narration','উক্তি'],
    e_inv:['Tag Question, Agreement & Inversion','tag question, so do I, উল্টো ক্রম'], e_cla:['Phrase & Clause','বাক্যাংশ ও উপবাক্য'],
    e_sen:['Sentence & Transformation','বাক্যের প্রকার ও রূপান্তর'], e_conj:['Conjunctions & Linkers','সংযোজক'],
    e_pre:['Preposition','in, on, at ও শব্দের সঙ্গে বসা preposition'], e_phv:['Phrasal Verbs','ক্রিয়া + preposition/adverb'],
    e_err:['Error Detection & Common Mistakes','ভুল ধরা ও শুদ্ধ বাক্য'], e_com:['Punctuation & Composition','যতিচিহ্ন, বড় হাতের অক্ষর, চিঠি ও অনুচ্ছেদ'],
    e_oxsingle:['Single Phrasal Verbs','particle ও key verb ধরে ফ্রেজাল ভার্ব'],
    v_ws:['Word Smart: Word Meanings','শব্দের অর্থ ও ব্যবহার'], v_syn:['Synonyms','সমার্থক শব্দ'], v_ant:['Antonyms','বিপরীত শব্দ'],
    v_idi:['Idioms & Phrases','বাগধারা'], v_one:['One Word Substitution','এক কথায় প্রকাশ'], v_spl:['Spelling','বানান'],
    v_ana:['Analogy & Odd One Out','শব্দের সম্পর্ক'], v_con:['Confusing & Foreign Words','কাছাকাছি ও বিদেশি শব্দ'], v_pro:['Proverbs & Translation','প্রবাদ ও অনুবাদ'] },
  G:[{t:'Parts of Speech',i:'🧱',ch:['e_pos','e_noun','e_art','e_pro','e_adj','e_verb','e_conj']},
    {t:'Verb, Tense ও মিল',i:'⏱️',ch:['e_sva','e_ten','e_rfv','e_nf','e_con']},
    {t:'বাক্য ও রূপান্তর',i:'🔁',ch:['e_cla','e_sen','e_voi','e_nar','e_inv']},
    {t:'Preposition ও Phrasal Verb',i:'🧷',ch:['e_pre','e_phv']},
    {t:'ভুল ধরা ও লেখা',i:'🔎',ch:['e_err','e_com']},
    {t:'Vocabulary',i:'🔤',ch:['v_ws','v_syn','v_ant','v_idi','v_one','v_spl','v_ana','v_con','v_pro']},
    {t:'Oxford Phrasal Verbs & Idioms',i:'📘',ch:['e_oxsingle']}]});
// বিসিএস বাংলা: ভাষা pl_, প্রাচীন ও মধ্যযুগ po_, আধুনিক যুগ pm_ (প্রিলির ভাগ: ১৫ + ৫ + ১০)
const BNG=mkSec({k:'bng',t:'বিসিএস বাংলা',s:'বাংলা',i:'🪔',paper:6,re:/^p[lom]_/,tag:'',plain:1,bn:1,file:['bcs-lessons.js'],list:()=>BCS_LESSONS,
  split:[{t:'🗣️ ভাষা ও ব্যাকরণ',f:'বিসিএস বাংলা ভাষা',re:/^pl_/},{t:'📜 প্রাচীন ও মধ্যযুগ',f:'বিসিএস বাংলা সাহিত্য',re:/^po_/},{t:'🖋️ আধুনিক যুগ',f:'বিসিএস বাংলা সাহিত্য',re:/^pm_/}],ph:'টপিক খুঁজুন: চর্যাপদ, নজরুল, সমাস…',
  T:{
    pl_dhoni:['ভাষা, ধ্বনি ও বর্ণ','ভাষারীতি, উচ্চারণ, যুক্তবর্ণ, ধ্বনি পরিবর্তন'],
    pl_banan:['বানান, শুদ্ধি ও প্রয়োগ','ণত্ব-ষত্ব, শুদ্ধ বাক্য, প্রয়োগ-অপপ্রয়োগ'],
    pl_shobdo:['শব্দ ও শব্দ গঠন','উৎস, উপসর্গ, প্রত্যয়, সন্ধি, সমাস'],
    pl_pod:['পদ, কারক ও বাক্য','পদ, কাল, কারক, বাক্য, যতিচিহ্ন'],
    pl_ortho:['শব্দার্থ ও শব্দভান্ডার','সমার্থক, বিপরীত, পরিভাষা, এক কথা, বাগধারা'],
    pl_alo:['ছন্দ, অলংকার ও রচনা','ছন্দ, রস, পত্র, সারাংশ'],
    po_adi:['প্রাচীন যুগ','যুগবিভাগ, অন্ধকার যুগ, চর্যাপদ'],
    po_moddho:['মধ্যযুগ','শ্রীকৃষ্ণকীর্তন, মঙ্গলকাব্য, আরাকান, লোকসাহিত্য'],
    pm_unish:['উনিশ শতক','গদ্যের শুরু, বিদ্যাসাগর, মধুসূদন, বঙ্কিম, মীর'],
    pm_robi:['রবীন্দ্রনাথ ও তাঁর সমকাল','রবীন্দ্রনাথ, প্রমথ চৌধুরী, শরৎচন্দ্র, রোকেয়া'],
    pm_nojrul:['নজরুল থেকে তিরিশের দশক','নজরুল, জসীমউদ্‌দীন, জীবনানন্দ, মানিক'],
    pm_bd:['বাংলাদেশের সাহিত্য','কবি, কথাসাহিত্যিক, নাট্যকার, একুশ, মুক্তিযুদ্ধ'],
    pm_ek:['এক নজরে: পত্রিকা, উপাধি, উক্তি','পত্রিকা, ছদ্মনাম, উক্তি, চরিত্র, প্রথম'] },
  G:[{t:'ভাষা ও ব্যাকরণ',i:'🗣️',ch:['pl_dhoni','pl_banan','pl_shobdo','pl_pod','pl_ortho','pl_alo']},
    {t:'প্রাচীন ও মধ্যযুগ',i:'📜',ch:['po_adi','po_moddho']},
    {t:'আধুনিক যুগ',i:'🖋️',ch:['pm_unish','pm_robi','pm_nojrul','pm_bd','pm_ek']}]});
const SECS={bng:BNG,lit:LIT,gram:GRM}, secOf=id=>Object.values(SECS).find(s=>s.is(id))||null;
// বাংলার বাইরের যেকোনো বিভাগের নাম (CDS English, বিসিএস বাংলা, English Literature, Grammar & Vocabulary)
const xName=id=>{ const s=secOf(id); return s?s.name(id):CDS.name(id); };
