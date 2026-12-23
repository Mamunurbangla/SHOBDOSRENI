/* বাংলা চর্চা — শিক্ষক প্যানেল · admin-paper.js
   কাগজে পরীক্ষার প্রশ্নপত্র তৈরি: ধরন বাছাই, প্রশ্ন বানানো, সম্পাদনা (শুধু শিক্ষক প্যানেলে)
   ছাপা, উত্তরমালা ও OMR: admin-print.js · সৃজনশীল ও লিখিত প্রশ্নের ভান্ডার: admin-written.js
   সার্ভার: update7.sql, update8.sql (admin_paper_*, admin_wq_*) */
'use strict';
const KKG=['ক','খ','গ','ঘ'], KHA=['ক','খ','গ','ঘ','ঙ','চ','ছ','জ','ঝ','ঞ','ট','ঠ'];
const ROM=['i','ii','iii','iv','v','vi','vii','viii','ix','x','xi','xii','xiii','xiv','xv','xvi','xvii','xviii','xix','xx'];
const LITP=['gadya','kobita','natok','upanyas'];
const bnWord=n=>['শূন্য','একটি','দুটি','তিনটি','চারটি','পাঁচটি','ছয়টি','সাতটি','আটটি','নয়টি','দশটি','এগারোটি','বারোটি','তেরোটি','চৌদ্দটি','পনেরোটি'][n]||toBn(n)+'টি';
const bnMin=m=>{ const h=Math.floor(m/60), r=m%60; return [h?toBn(h)+' ঘণ্টা':'',r?toBn(r)+' মিনিট':''].filter(Boolean).join(' ')||'—'; };
const shuf=a=>{ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const quoted=t=>{ const m=String(t).match(/‘(.+)’/); return m?m[1].split('’')[0]:String(t); };
const num=v=>Math.max(0,parseInt(toEn(String(v||'')),10)||0);

const PTPL=[
  {id:'class',i:'🎯',t:'অধ্যায় ধরে পরীক্ষা',m:0,d:'এক বা একাধিক অধ্যায় বেছে, যেমন শুধু ‘বিলাসী’',on:['cq','mcq'],title:'ক্লাস টেস্ট',join:true},
  {id:'cq',i:'📝',t:'সৃজনশীল পূর্ণ মডেল',m:70,d:'১ম পত্র · ১১টি থেকে ৭টি · ২ ঘণ্টা ৩০ মিনিট',on:['cq'],title:'মডেল টেস্ট'},
  {id:'mcq',i:'🔘',t:'বহুনির্বাচনি পূর্ণ মডেল',m:30,d:'১ম পত্র · ৩০টি · ৩০ মিনিট · OMR শিটসহ',on:['mcq'],title:'মডেল টেস্ট'},
  {id:'p1',i:'📘',t:'১ম পত্র পূর্ণ মডেল',m:100,d:'সৃজনশীল ৭০ + বহুনির্বাচনি ৩০',on:['cq','mcq'],title:'মডেল টেস্ট'},
  {id:'gram',i:'✒️',t:'ব্যাকরণ পূর্ণ মডেল',m:30,d:'২য় পত্র · লিখিত · প্রতি প্রশ্নে ‘অথবা’',on:['gram'],title:'মডেল টেস্ট'},
  {id:'p2',i:'📗',t:'২য় পত্র পূর্ণ মডেল',m:100,d:'ব্যাকরণ ৩০ + নির্মিতি ৭০ · ৩ ঘণ্টা',on:['gram','nir'],title:'মডেল টেস্ট'}
];
/* লিখিত প্রশ্নের ঘর। th = বর্ণনামূলক, ap = প্রয়োগমূলক (তালিকা থেকে যেকোনো কয়টি) */
const card=(ch,not)=>({src:'q',kinds:['card'],chapters:ch,n:1});
const mk=(q,a,r)=>({q,a,qid:r.id});
const APS={
  uccharon:{ch:['b_uccharon'],l:'শব্দের উচ্চারণ',t:n=>`যেকোনো ${n} শব্দের উচ্চারণ লেখো:`,req:{kinds:['mcq'],styles:['apply'],cats:['শব্দের উচ্চারণ']},f:r=>mk(quoted(r.text),r.answer,r)},
  banan:{ch:['b_banan'],l:'বানান শুদ্ধ করা',t:n=>`যেকোনো ${n} শব্দের বানান শুদ্ধ করে লেখো:`,req:{kinds:['mcq'],styles:['apply'],cats:['শুদ্ধ বানান']},f:r=>mk(quoted(r.text),r.answer,r)},
  shobdo:{ch:['b_shobdo'],l:'নিম্নরেখ শব্দের শ্রেণি',t:n=>`নিম্নরেখ যেকোনো ${n} শব্দের ব্যাকরণিক শব্দশ্রেণি নির্দেশ করো:`,req:{kinds:['identify']},over:5,cat:true,f:r=>mk(r.text,r.answer+(r.sub?' ('+r.sub+')':''),r),long:true},
  shobdo2:{ch:['b_shobdo'],l:'অনুচ্ছেদ থেকে শব্দ চিহ্নিত করা',para:true,req:{kinds:['pick'],styles:['general']},f:r=>({t:r.text,para:(r.payload.tokens||[]).join(' '),a:(r.akey.t||[]).map(i=>r.payload.tokens[i].replace(/[।,;!?]+$/,'')).join(', '),qid:r.id})},
  somash:{ch:['b_somash'],l:'ব্যাসবাক্যসহ সমাস নির্ণয়',t:n=>`ব্যাসবাক্যসহ সমাসের নাম লেখো (যেকোনো ${n}):`,req:{kinds:['two'],cats:['সমাস নির্ণয়']},f:r=>mk(quoted(r.text),`${r.akey.a2} = ${quoted(r.text)}; ${r.akey.a1}`,r)},
  protyoy:{ch:['b_protyoy'],l:'প্রকৃতি ও প্রত্যয় নির্ণয়',t:n=>`প্রত্যয়ের নামসহ প্রকৃতি ও প্রত্যয় নির্ণয় করো (যেকোনো ${n}):`,req:{kinds:['two'],cats:['প্রকৃতি-প্রত্যয় নির্ণয়']},f:r=>mk(quoted(r.text),`${r.akey.a1}; ${r.akey.a2}`,r)},
  upsorgo:{ch:['b_upsorgo'],l:'উপসর্গ শনাক্ত করা',t:n=>`নিচের যেকোনো ${n} শব্দের উপসর্গ শনাক্ত করে কোন শ্রেণির তা লেখো:`,req:{kinds:['two'],cats:['উপসর্গ শনাক্তকরণ']},f:r=>mk(quoted(r.text),`${r.akey.a1}; ${r.akey.a2}`,r)},
  bakko:{ch:['b_bakko'],l:'বাক্যান্তর',t:n=>`নির্দেশ অনুসারে যেকোনো ${n} বাক্যান্তর করো:`,req:{kinds:['card'],like:'বাক্যটিকে .+ বাক্যে রূপান্তর'},over:3,long:true,f:r=>{ const m=r.text.match(/^‘(.*)’ — বাক্যটিকে (.+?) বাক্যে রূপান্তর/); return mk(m?`${m[1]} (${m[2]})`:r.text,String(r.akey.model||'').split('\n')[0],r); }},
  opopro:{ch:['b_opoproyog'],l:'বাক্য শুদ্ধ করা',t:n=>`যেকোনো ${n} বাক্য শুদ্ধ করে লেখো:`,req:{kinds:['fix'],maxlen:14},long:true,f:r=>mk((r.payload.tokens||[]).join(' '),r.akey.full,r)},
  opopro2:{ch:['b_opoproyog'],l:'অনুচ্ছেদ শুদ্ধ করা',para:true,req:{kinds:['fix'],minlen:20},f:r=>({t:'নিচের অনুচ্ছেদের অপপ্রয়োগগুলো শুদ্ধ করে লেখো:',para:(r.payload.tokens||[]).join(' '),a:r.akey.full,qid:r.id})},
  poribhasha:{ch:['b_paribhashik'],l:'পারিভাষিক শব্দ',t:n=>`যেকোনো ${n} শব্দের পারিভাষিক রূপ লেখো:`,req:{kinds:['mcq'],styles:['apply'],cats:['ইংরেজি থেকে বাংলা']},f:r=>mk(quoted(r.text),r.answer,r)}
};
const WSL={uccharon_t:'উচ্চারণ (বর্ণনামূলক)',banan_t:'বানান (বর্ণনামূলক)',shobdo_t:'শব্দশ্রেণি (বর্ণনামূলক)',shobdo_p:'শব্দশ্রেণি (অনুচ্ছেদ)',upsorgo_t:'উপসর্গ (বর্ণনামূলক)',somash_t:'সমাস (বর্ণনামূলক)',protyoy_t:'প্রত্যয় (বর্ণনামূলক)',bakko_t:'বাক্যতত্ত্ব (বর্ণনামূলক)',opopro_t:'অপপ্রয়োগ (বর্ণনামূলক)',opopro_p:'অপপ্রয়োগ (অনুচ্ছেদ)',onubad:'অনুবাদ',dinlipi:'দিনলিপি',protibedon:'প্রতিবেদন',email:'বৈদ্যুতিন চিঠি/খুদে বার্তা',abedon:'আবেদনপত্র/পত্র',sarangsho:'সারাংশ/সারমর্ম',bhab:'ভাবসম্প্রসারণ',songlap:'সংলাপ',golpo:'খুদে গল্প',probondho:'প্রবন্ধ',onno:'অন্যান্য লিখিত'};
/* alts: প্রতিটি ঘরে ‘ক’ ও ‘অথবা খ’ — প্রতিটির সম্ভাব্য উৎস (প্রথমটি ডিফল্ট) */
const SLOTS=[
  {id:'uccharon',g:'gram',t:'উচ্চারণ',ch:['b_uccharon'],m:5,n:8,of:5,a:['w:uccharon_t','card:b_uccharon'],b:['uccharon']},
  {id:'banan',g:'gram',t:'বানান',ch:['b_banan'],m:5,n:8,of:5,a:['w:banan_t','card:b_banan'],b:['banan']},
  {id:'shobdo',g:'gram',t:'ব্যাকরণিক শব্দশ্রেণি',ch:['b_shobdo'],m:5,n:8,of:5,a:['w:shobdo_t'],b:['shobdo','shobdo2','w:shobdo_p']},
  {id:'gothon',g:'gram',t:'শব্দগঠন (উপসর্গ, সমাস, প্রত্যয়)',ch:['b_upsorgo','b_somash','b_protyoy'],m:5,n:8,of:5,a:['w:upsorgo_t','w:protyoy_t','w:somash_t','card:b_upsorgo','card:b_protyoy','card:b_somash'],b:['somash','protyoy','upsorgo']},
  {id:'bakko',g:'gram',t:'বাক্যতত্ত্ব',ch:['b_bakko'],m:5,n:8,of:5,a:['w:bakko_t'],b:['bakko']},
  {id:'opopro',g:'gram',t:'অপপ্রয়োগ ও শুদ্ধ প্রয়োগ',ch:['b_opoproyog'],m:5,n:8,of:5,a:['opopro2','w:opopro_p','w:opopro_t'],b:['opopro']},
  {id:'protyoy',g:'gram',t:'প্রকৃতি-প্রত্যয় (আলাদা প্রশ্ন)',ch:['b_protyoy'],m:5,n:8,of:5,a:['w:protyoy_t','card:b_protyoy'],b:['protyoy'],off:true},
  {id:'somash',g:'gram',t:'সমাস (আলাদা প্রশ্ন)',ch:['b_somash'],m:5,n:8,of:5,a:['w:somash_t','card:b_somash'],b:['somash'],off:true},
  {id:'poribhasha',g:'nir',t:'পারিভাষিক শব্দ / অনুবাদ',m:10,n:15,of:10,a:['poribhasha'],b:['w:onubad']},
  {id:'dinlipi',g:'nir',t:'দিনলিপি / প্রতিবেদন',m:10,a:['w:dinlipi'],b:['w:protibedon']},
  {id:'email',g:'nir',t:'বৈদ্যুতিন চিঠি / আবেদনপত্র',m:10,a:['w:email'],b:['w:abedon']},
  {id:'sarangsho',g:'nir',t:'সারাংশ / ভাবসম্প্রসারণ',m:10,a:['w:sarangsho'],b:['w:bhab']},
  {id:'songlap',g:'nir',t:'সংলাপ / খুদে গল্প',m:10,a:['w:songlap'],b:['w:golpo']},
  {id:'probondho',g:'nir',t:'প্রবন্ধ',m:20,n:5,of:1,a:['wl:probondho'],b:[]}
];
const slotOf=id=>SLOTS.find(s=>s.id===id);
// ব্যাকরণের বর্ণনামূলক প্রশ্ন: ভান্ডারে থাকলে সেখান থেকে (w:…_t), না থাকলে প্রশ্নব্যাংকের কার্ড থেকে (card:b_…)
const thSrc=s=>{ const m=/^(?:card:b_|w:)(uccharon|banan|upsorgo|somash|protyoy)(?:_t)?$/.exec(s||''); return !m?s:WR['wr:'+m[1]+'_t']?'w:'+m[1]+'_t':'card:b_'+m[1]; };
const srcLabel=s=>s.startsWith('card:')?'বর্ণনামূলক: '+chName(s.slice(5)):s.startsWith('w')?WSL[s.split(':')[1]]:APS[s].l;

let PP=null, ppT=null, WR={}, WP={};   // WR: ভান্ডারে সংখ্যা, WP: তার মধ্যে বিগত সালের
const TPX='t:';                          // “নিজের বিষয়” (অ্যাপের অধ্যায়ের বাইরে, যেমন হৈমন্তী) — id হয় 't:হৈমন্তী', ভান্ডারে slot-এ নাম থাকে
const topics=()=>[...new Set(Object.keys(WR).filter(k=>/^(cq|mcq):/.test(k)).map(k=>k.slice(k.indexOf(':')+1)))].filter(k=>!CH.some(c=>c.id===k)&&k&&!/^[a-z]_/.test(k)).map(t=>TPX+t);
const whereOf=id=>id.startsWith(TPX)?{slots:[id.slice(2)]}:{chapters:[id]};
const nmOf=id=>id&&id.startsWith(TPX)?id.slice(2):chName(id);
const mcqN=id=>id.startsWith(TPX)?(WR['mcq:'+id.slice(2)]||0):Object.entries((CH.find(c=>c.id===id)||{}).by||{}).filter(([k])=>k.startsWith('mcq:')).reduce((a,[,n])=>a+n,0);
const cqN=id=>WR['cq:'+(id.startsWith(TPX)?id.slice(2):id)]||0, cqP=id=>WP['cq:'+(id.startsWith(TPX)?id.slice(2):id)]||0;
const setWR=r=>{ WR=r.written||{}; WP=r.past||{}; };   // PP: খোলা প্রশ্নপত্র {id,title,data}
const paperErr=e=>/admin_paper|admin_wq|admin_prompts|schema cache|Could not find/i.test(String(e&&e.message||''))?new Error('প্রশ্নপত্রের অংশটি সার্ভারে চালু হয়নি — আগে Supabase-এ update7.sql ও update8.sql চালান।'):e;
const pfail=e=>{ if(e&&e.code==='signed_out') return viewLogin(); const x=paperErr(e); $v.innerHTML=`<div class="card"><p>${esc(x===e?errMsg(e):x.message)}</p><button class="btn" id="rt">আবার চেষ্টা</button></div>`; $('rt').onclick=route; };
const perr=e=>{ const x=paperErr(e); toast(x===e?errMsg(e):x.message,'err'); };

// ───────── তালিকা ও ধরন বাছাই ─────────
async function viewPapers(){
  loading(); let r; try{ [r]=await Promise.all([A('admin_paper_list'),chapters()]); }catch(e){ return pfail(e); }
  setWR(r);
  const cqn=Object.entries(WR).filter(([k])=>k.startsWith('cq:')).reduce((s,[,n])=>s+n,0), wrn=Object.entries(WR).filter(([k])=>k.startsWith('wr:')).reduce((s,[,n])=>s+n,0);
  const pn={cq:'সৃজনশীল',mcq:'বহুনির্বাচনি',wr:'লিখিত'};
  $v.innerHTML=`<h2 class="h2">প্রশ্নপত্র <span class="small muted">— কাগজে পরীক্ষার জন্য</span></h2>
  <h3>নতুন প্রশ্নপত্র</h3><div class="ptl">${PTPL.map(t=>`<a class="card ptile" href="#/paper/new/${t.id}"><span class="pi">${t.i}</span><span><b>${esc(t.t)}</b>${t.m?` <span class="badge b-g">${toBn(t.m)}</span>`:''}<br><span class="small muted">${esc(t.d)}</span></span></a>`).join('')}${CH.some(c=>CDS.is(c.id)&&c.approved)?`<a class="card ptile" href="#/paper/new/cds"><span class="pi">🎖️</span><span><b>CDS English</b><br><span class="small muted">শুধু Vocabulary, শুধু Preposition, শুধু Fill in the Blanks, বা পুরো মডেল</span></span></a>`:''}${Object.values(SECS).map(S=>CH.some(c=>S.is(c.id)&&c.approved)?`<a class="card ptile" href="#/paper/new/${S.k}"><span class="pi">${S.i}</span><span><b>${S.t}</b><br><span class="small muted">টপিক বেছে পড়ার PDF (শিখি), তারপর একই টপিকের MCQ প্রশ্নপত্র</span></span></a>`:'').join('')}<a class="card ptile" href="#/wrong"><span class="pi">📕</span><span><b>শিক্ষার্থীর ভুল থেকে</b><br><span class="small muted">যেগুলো বারবার ভুল হচ্ছে, শুধু সেগুলোর PDF ও নতুন প্রশ্নপত্র</span></span></a></div>
  <div class="row" style="margin-top:4px"><a class="btn" href="#/written">✍️ সৃজনশীল ও লিখিত ভান্ডার <span class="small muted">(${toBn(cqn)} + ${toBn(wrn)})</span></a><a class="btn" href="#/fromfile">🪄 নিজের নির্দেশে প্রশ্ন বানান</a><button class="btn" id="bomr">⚪ ফাঁকা OMR শিট</button></div>
  ${cqn+wrn?'':'<p class="note">সৃজনশীল আর নির্মিতির প্রশ্ন এখনো ভান্ডারে নেই। <b>প্রশ্নব্যাংক → আমদানি</b> থেকে “প্রশ্ন ২২ - সৃজনশীল ও লিখিত ভান্ডার.json” ফাইলটি দিন।</p>'}
  <h3>জমা রাখা প্রশ্নপত্র</h3>${r.papers.length?r.papers.map(p=>`<div class="card pitem"><a href="#/paper/${p.id}"><b>${esc(p.title||'শিরোনাম ছাড়া')}</b><br><span class="small muted">${(p.parts||[]).map(x=>pn[x.k]+' '+toBn(x.n)+'টি').join(' · ')} · ${esc(fmtDateTime(p.updated_at))}</span></a><div class="row"><button class="btn sm" data-dup="${p.id}">নকল</button><button class="btn sm" data-del="${p.id}" aria-label="মুছুন">🗑</button></div></div>`).join(''):'<div class="card muted">এখনো কোনো প্রশ্নপত্র বানানো হয়নি।</div>'}`;
  $('bomr').onclick=()=>blankOmr();
  $v.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{ if(!await confirmBox('প্রশ্নপত্রটি মুছবেন?','মুছলে আর ফেরত আনা যাবে না।','মুছুন','না',true)) return; try{ await A('admin_paper_delete',{p_id:+b.dataset.del}); b.closest('.pitem').remove(); }catch(e){ perr(e); } });
  $v.querySelectorAll('[data-dup]').forEach(b=>b.onclick=async()=>{ try{ const p=await A('admin_paper_get',{p_id:+b.dataset.dup}); const n=await A('admin_paper_save',{p:{title:p.title+' (নকল)',data:p.data}}); location.hash='#/paper/'+n.id; }catch(e){ perr(e); } });
}

// ───────── কী কী থাকবে ─────────
function defCfg(tpl,exam,cum){
  const T=PTPL.find(t=>t.id===tpl)||PTPL[0], cls=T.id==='class';
  const chs=CH.filter(c=>cum?EXO[c.exam]<=EXO[exam]:c.exam===exam).map(c=>c.id);
  const has=p=>CH.some(c=>c.part===p&&chs.includes(c.id)), full=has('upanyas')&&has('natok');
  const cq=cls?{gadya:[1,0],kobita:[0,0],natok:[0,0],upanyas:[0,0]}:full?{gadya:[4,2],kobita:[3,2],natok:[2,1],upanyas:[2,1]}:{gadya:[has('gadya')?6:0,3],kobita:[has('kobita')?5:0,3],natok:[has('natok')?2:0,1],upanyas:[has('upanyas')?2:0,1]};
  const mc=cls?{gadya:10,kobita:0,natok:0,upanyas:0,byakoron:0}:full?{gadya:12,kobita:10,natok:4,upanyas:4,byakoron:0}:{gadya:16,kobita:14,natok:0,upanyas:0,byakoron:0};
  const sl={}; SLOTS.forEach(s=>{ sl[s.id]={on:!s.off&&(!s.ch||s.ch.some(c=>chs.includes(c))),m:s.m,n:s.n||0,of:s.of||0,alt:s.b.length?'both':'a',a:thSrc(s.a[0]),b:s.b[0]||''};
    if(s.id==='gothon'){ sl.gothon.a=thSrc((['b_upsorgo','b_protyoy','b_somash'].filter(c=>chs.includes(c)).map(c=>'card:'+c))[0]||s.a[0]); sl.gothon.b=chs.includes('b_somash')?'somash':chs.includes('b_protyoy')?'protyoy':'upsorgo'; } });
  if(!['b_bakko','b_opoproyog'].some(c=>chs.includes(c))){ if(chs.includes('b_upsorgo')){ sl.gothon.a=thSrc('card:b_upsorgo'); sl.gothon.b='upsorgo'; ['somash','protyoy'].forEach(k=>{ sl[k].on=chs.includes('b_'+k); }); } }
  return {tpl:T.id,exam,cum:cum?1:0,chs,on:Object.fromEntries(['cq','mcq','gram','nir'].map(k=>[k,T.on.includes(k)])),
    cq:{rows:cq,ans:cls?1:7},mcq:{rows:mc,mix:{general:50,multi:20,stim:30,gyan:0,onudhabon:0},board:0},slots:sl,join:T.join?1:0,mode:cls?'pick':'syl',pick:[],per:{},tot:{cq:cls?1:cq.gadya[0]+cq.kobita[0]+cq.natok[0]+cq.upanyas[0],mcq:cls?10:30},past:0};
}
const cfgCalc=c=>{ const pk=c.mode==='pick', cqN=pk?c.pick.reduce((s,i)=>s+((c.per[i]||[0])[0]||0),0):LITP.reduce((s,p)=>s+c.cq.rows[p][0],0), cqA=Math.min(c.cq.ans,cqN), mc=pk?c.pick.reduce((s,i)=>s+((c.per[i]||[0,0])[1]||0),0):Object.values(c.mcq.rows).reduce((a,b)=>a+b,0);
  const wm=g=>SLOTS.filter(s=>s.g===g&&c.slots[s.id].on).reduce((a,s)=>a+c.slots[s.id].m,0);
  const m={cq:c.on.cq?cqA*10:0,mcq:c.on.mcq?mc:0,wr:(c.on.gram?wm('gram'):0)+(c.on.nir?wm('nir'):0)};
  const t={cq:cqA===7?150:Math.round(cqA*21/5)*5||0,mcq:mc,wr:m.wr===100?180:Math.ceil(m.wr*1.8/5)*5}; return {cqN,cqA,mc,m,t}; };

async function viewPaperNew(tpl){
  loading(); try{ await chapters(true); setWR(await A('admin_paper_list')); }catch(e){ return pfail(e); }
  const T=PTPL.find(t=>t.id===tpl)||PTPL.find(t=>t.id==='class');
  let C=defCfg(T.id,store.get('bc_pexam','half'),true), touched=false, ansEd=false;
  const partN={gadya:'গদ্য',kobita:'কবিতা',upanyas:'উপন্যাস',natok:'নাটক',byakoron:'ব্যাকরণ'}, isG=id=>(CH.find(c=>c.id===id)||{}).paper===2;
  // মোট সংখ্যা বাছা অধ্যায়গুলোর মধ্যে ভাগ (i: ০ সৃজনশীল, ১ বহুনির্বাচনি)
  function spread(i,min){ const ids=C.pick.filter(id=>i?(!isG(id)||!C.on.gram):!isG(id)), k=i?'mcq':'cq'; C.pick.forEach(id=>{ C.per[id]=C.per[id]||[0,0]; C.per[id][i]=0; }); if(!ids.length) return; if(min&&C.tot[k]) C.tot[k]=Math.max(C.tot[k],ids.length); let left=C.tot[k]; ids.forEach((id,j)=>{ const n=Math.ceil(left/(ids.length-j)); C.per[id][i]=n; left-=n; }); if(!i&&!ansEd) C.cq.ans=T.id==='cq'||T.id==='p1'?Math.min(7,C.tot.cq):C.tot.cq; }
  function syncPick(){ const g=C.pick.filter(isG), l=C.pick.filter(id=>!isG(id)); C.chs=C.pick.filter(id=>!id.startsWith(TPX));
    if(!touched&&C.pick.length&&(T.id==='class')){ C.on.gram=g.length>0; C.on.cq=l.length>0; C.on.mcq=l.length>0; }
    SLOTS.filter(s=>s.g==='gram').forEach(s=>{ C.slots[s.id].on=!s.off&&s.ch.some(c=>g.includes(c)); });
    const sg=['b_upsorgo','b_somash','b_protyoy'].filter(c=>g.includes(c)); if(sg.length){ C.slots.gothon.a=thSrc('card:'+sg[0]); C.slots.gothon.b=sg.length>1&&sg[0]==='b_upsorgo'?sg[1].slice(2):sg[0].slice(2); if(sg.length===3) C.slots.protyoy.on=true; }
    spread(0,1); spread(1,1); }
  function draw(){
    const pk=C.mode==='pick', chk=(k,t,d)=>`<label class="cbx sw"><input type="checkbox" data-on="${k}" ${C.on[k]?'checked':''}><span><b>${t}</b> <span class="small muted">${d}</span></span></label>`;
    const cqAv=p=>CH.filter(c=>c.part===p&&C.chs.includes(c.id)).reduce((s,c)=>s+(C.past==='1'?cqP(c.id):cqN(c.id)),0), tp=topics();
    const papers=[...(C.on.cq||C.on.mcq?[1]:[]),...(C.on.gram||C.mcq.rows.byakoron?[2]:[])];
    const chipsOf=l=>`<div class="chips">${l.map(([id,t])=>`<button class="chip ${C.pick.includes(id)?'on':''}" data-pk="${esc(id)}">${esc(t)}</button>`).join('')}</div>`;
    const perT=i=>{ const ids=C.pick.filter(id=>i||!isG(id)); return ids.length?`<table class="ptab"><tr><th>অধ্যায়</th><th>কয়টি</th><th>ভান্ডারে আছে</th></tr>${ids.map(id=>{ const av=i?mcqN(id):C.past==='1'?cqP(id):cqN(id), n=(C.per[id]||[0,0])[i]; return `<tr><td>${esc(nmOf(id))}</td><td><input class="in num" inputmode="numeric" data-per="${esc(id)}" data-i="${i}" value="${toBn(n)}"></td><td class="small ${av<n?'bad':'muted'}">${toBn(av)}টি${!i&&cqP(id)&&C.past!=='1'?' (বিগত '+toBn(cqP(id))+')':''}</td></tr>`; }).join('')}</table><label class="row" style="margin-top:8px">মোট <input class="in num" inputmode="numeric" data-tot-i="${i}" value="${toBn(C.tot[i?'mcq':'cq'])}">টি <span class="small muted">বদলালে সমান ভাগ হবে</span></label>`:'<p class="small muted">ওপরে অধ্যায় বাছুন।</p>'; };
    $v.innerHTML=`<a href="#/papers">← প্রশ্নপত্র</a><h2 class="h2">${T.i} ${esc(T.t)}</h2>
    <div class="card"><h3 style="margin-top:0">১. কোথা থেকে প্রশ্ন আসবে</h3>${chipsHTML('pmo',[['pick','নিজে অধ্যায় বাছব'],['syl','পুরো সিলেবাস থেকে']],C.mode)}
      ${pk?`<p class="small muted" style="margin:10px 0 0">এক বা একাধিক অধ্যায়ে চাপ দিন। শুধু একটি গল্প বা কবিতা থেকেও পরীক্ষা নেওয়া যায়।</p>${Object.keys(partN).map(x=>{ const l=CH.filter(c=>c.part===x); return l.length?`<div class="pgr">${partN[x]}</div>${chipsOf(l.map(c=>[c.id,c.name]))}`:''; }).join('')}<div class="pgr">নিজের বিষয় <span class="small muted">(সিলেবাসের বাইরের লেখা, যেমন ‘হৈমন্তী’)</span></div>${tp.length?chipsOf(tp.map(t=>[t,t.slice(2)])):''}<a class="btn sm" href="#/fromfile" style="margin-top:6px">+ নতুন বিষয়ের প্রশ্ন আনুন</a>${C.pick.length?`<p class="info" style="margin-top:12px">বাছা আছে: <b>${C.pick.map(id=>esc(nmOf(id))).join(', ')}</b> <button class="btn sm" data-pkx style="margin-left:6px">সব খালি</button></p>`:''}`
      :`<div style="height:8px"></div>${chipsHTML('px',EXAMS,C.exam)}<div style="height:8px"></div>${chipsHTML('pc2',[['1','আগের অংশসহ'],['0','শুধু নতুন অংশ']],String(C.cum))}
      <details id="pchs"><summary>কোনো অধ্যায় বাদ দিতে চাইলে <span class="small muted" id="pcn"></span></summary>
      <div class="row" style="margin:8px 0"><button class="btn sm" data-all="1">সব</button><button class="btn sm" data-all="0">সব খালি</button></div>
      ${(papers.length?papers:[1]).map(p=>Object.keys(partN).filter(x=>(x==='byakoron')===(p===2)).map(x=>{ const l=CH.filter(c=>c.part===x); return l.length?`<div class="pgr">${partN[x]}</div><div class="cols2">${l.map(c=>`<label class="chk"><input type="checkbox" data-ch="${c.id}" ${C.chs.includes(c.id)?'checked':''}>${esc(c.name)}<span class="n">${EXN[c.exam]}</span></label>`).join('')}</div>`:''; }).join('')).join('')}</details>`}</div>
    <div class="card"><h3 style="margin-top:0">২. কী কী থাকবে</h3>
      ${chk('cq','সৃজনশীল প্রশ্ন','প্রতিটি ১০ নম্বর')}
      <div class="sub" ${C.on.cq?'':'hidden'}>${pk?perT(0):`<table class="ptab"><tr><th></th><th>থাকবে</th><th>কমপক্ষে উত্তর</th><th>ভান্ডারে</th></tr>${LITP.map(p=>`<tr><td>${partN[p]}</td><td><input class="in num" inputmode="numeric" data-cq="${p}:0" value="${toBn(C.cq.rows[p][0])}"></td><td><input class="in num" inputmode="numeric" data-cq="${p}:1" value="${toBn(C.cq.rows[p][1])}"></td><td class="small ${cqAv(p)<C.cq.rows[p][0]?'bad':'muted'}">${toBn(cqAv(p))}টি</td></tr>`).join('')}</table>`}
        <label class="row" style="margin-top:8px">উত্তর দিতে হবে <input class="in num" inputmode="numeric" data-cqa value="${toBn(C.cq.ans)}">টি</label><div class="lbl">কোন প্রশ্ন নেব</div>${chipsHTML('pps',[['','সব'],['1','শুধু বিগত সালের'],['0','শুধু নতুন বানানো']],C.past||'')}</div>
      ${chk('mcq','বহুনির্বাচনি প্রশ্ন','প্রতিটি ১ নম্বর')}
      <div class="sub" ${C.on.mcq?'':'hidden'}>${pk?perT(1):`<table class="ptab"><tr><th></th><th>কয়টি</th></tr>${Object.keys(C.mcq.rows).map(p=>`<tr><td>${partN[p]}</td><td><input class="in num" inputmode="numeric" data-mc="${p}" value="${toBn(C.mcq.rows[p])}"></td></tr>`).join('')}</table>`}
        <div class="lbl">কোন ধরনের কত ভাগ (%)</div><div class="mixr">${Object.keys(C.mcq.mix).map(k=>`<label>${STYLES[k].replace(' সমাপ্তিসূচক','')}<input class="in num" inputmode="numeric" data-mx="${k}" value="${toBn(C.mcq.mix[k])}"></label>`).join('')}</div>
        <label class="cbx"><input type="checkbox" data-board ${C.mcq.board?'checked':''}>শুধু বোর্ডে বা বিগত পরীক্ষায় আসা প্রশ্ন</label></div>
      ${['gram','nir'].map(g=>chk(g,g==='gram'?'ব্যাকরণ (লিখিত)':'নির্মিতি',g==='gram'?'২য় পত্র':'পারিভাষিক শব্দ থেকে প্রবন্ধ')+`<div class="sub" ${C.on[g]?'':'hidden'}>${SLOTS.filter(s=>s.g===g).map(s=>{ const x=C.slots[s.id]; return `<div class="slot ${x.on?'':'off'}"><label class="cbx"><input type="checkbox" data-sl="${s.id}" ${x.on?'checked':''}><b>${esc(s.t)}</b></label>
        <div class="slb" ${x.on?'':'hidden'}><label>মান <input class="in num" inputmode="numeric" data-sv="${s.id}:m" value="${toBn(x.m)}"></label>${s.n?`<label>${s.id==='probondho'?'বিষয় থাকবে':'তালিকায়'} <input class="in num" inputmode="numeric" data-sv="${s.id}:n" value="${toBn(x.n)}"></label>${s.id==='probondho'?'':`<label>উত্তর <input class="in num" inputmode="numeric" data-sv="${s.id}:of" value="${toBn(x.of)}"></label>`}`:''}
        ${s.b.length?`<select class="in" data-sa="${s.id}"><option value="both" ${x.alt==='both'?'selected':''}>দুটোই (ক অথবা খ)</option><option value="a" ${x.alt==='a'?'selected':''}>শুধু ক</option><option value="b" ${x.alt==='b'?'selected':''}>শুধু খ</option></select>`:''}
        ${['a','b'].map(k=>s[k].length&&x.alt!==(k==='a'?'b':'a')?`<label class="wd">${k==='a'?'ক':'খ'}: ${s[k].length>1?`<select class="in" data-ss="${s.id}:${k}">${s[k].map(o=>`<option value="${o}" ${x[k]===o?'selected':''}>${esc(srcLabel(o))}</option>`).join('')}</select>`:`<span class="small muted">${esc(srcLabel(s[k][0]))}</span>`}</label>`:'').join('')}</div></div>`; }).join('')}</div>`).join('')}
      <div id="jbox"><label class="cbx"><input type="checkbox" data-join ${C.join?'checked':''}>সব অংশ একই কাগজে (এক শিরোনামে)</label></div></div>
    <div class="info" id="psum"></div><button class="btn primary" id="pgo" style="width:100%;margin-top:12px;min-height:50px">প্রশ্নপত্র তৈরি করুন</button>
    <p class="small muted">তৈরির পর প্রতিটি প্রশ্ন বদলানো, সম্পাদনা, বাদ দেওয়া বা নিজের প্রশ্ন যোগ করা যাবে। শিরোনাম, সময় ও পূর্ণমানও সেখানে বদলাবেন।</p>`;
    sum();
    chipBind('pmo',v=>{ C.mode=v; if(v==='pick') syncPick(); else { const o=C.on, x=defCfg(T.id,C.exam,C.cum===1); C={...x,on:T.id==='class'?{...x.on}:o,mode:'syl',pick:C.pick,per:C.per}; } keep(); });
    chipBind('px',v=>{ store.set('bc_pexam',v); C={...defCfg(T.id,v,C.cum===1),mode:'syl'}; draw(); }); chipBind('pc2',v=>{ C={...defCfg(T.id,C.exam,v==='1'),mode:'syl'}; draw(); }); chipBind('pps',v=>{ C.past=v; keep(); });
    $('pgo').onclick=go;
  }
  const keep=()=>{ const y=window.scrollY, d=$('pchs'), op=d&&d.open; draw(); if(op&&$('pchs')) $('pchs').open=true; window.scrollTo(0,y); };
  function sum(){ const k=cfgCalc(C), l=[]; if(C.on.cq) l.push(`সৃজনশীল ${toBn(k.cqN)}টি থেকে ${toBn(k.cqA)}টি = ${toBn(k.m.cq)}`); if(C.on.mcq) l.push(`বহুনির্বাচনি ${toBn(k.mc)}টি = ${toBn(k.m.mcq)}`); if(C.on.gram||C.on.nir) l.push(`লিখিত = ${toBn(k.m.wr)}`);
    $('psum').innerHTML=C.mode==='pick'&&!C.pick.length&&!C.on.nir?'আগে ওপর থেকে অন্তত একটি অধ্যায় বাছুন।':l.length?l.join(' · ')+`<br><b>মোট ${toBn(k.m.cq+k.m.mcq+k.m.wr)} নম্বর</b>`:'অন্তত একটি অংশ বাছুন।'; if($('pcn')) $('pcn').textContent='('+toBn(C.chs.filter(id=>{ const c=CH.find(x=>x.id===id); return c&&((C.on.cq||C.on.mcq)&&c.paper===1||(C.on.gram||C.mcq.rows.byakoron)&&c.paper===2); }).length)+'টি বাছা আছে)';
    $('jbox').hidden=[C.on.cq,C.on.mcq,C.on.gram||C.on.nir].filter(Boolean).length<2; }
  $v.onchange=e=>{ const d=e.target.dataset, v=e.target.value, on=e.target.checked; if(!$('psum')) return; let re=false;
    if(d.on){ C.on[d.on]=on; touched=true; if(C.mode==='pick'){ if(d.on==='cq') spread(0); else spread(1); } re=true; } else if(d.ch){ C.chs=on?[...C.chs,d.ch]:C.chs.filter(x=>x!==d.ch); }
    else if(d.per){ C.per[d.per][+d.i]=Math.min(100,num(v)); const k=+d.i?'mcq':'cq'; C.tot[k]=C.pick.reduce((a,x)=>a+C.per[x][+d.i],0); if(k==='cq'&&!ansEd) C.cq.ans=Math.max(1,C.tot.cq); re=true; } else if(d.totI){ C.tot[+d.totI?'mcq':'cq']=Math.min(200,num(v)); spread(+d.totI); re=true; }
    else if(d.cq){ const [p,i]=d.cq.split(':'); C.cq.rows[p][+i]=Math.min(20,num(v)); } else if('cqa' in d){ C.cq.ans=Math.max(1,num(v)); ansEd=true; }
    else if(d.mc) C.mcq.rows[d.mc]=Math.min(100,num(v)); else if(d.mx) C.mcq.mix[d.mx]=num(v); else if('board' in d) C.mcq.board=on?1:0; else if('join' in d) C.join=on?1:0;
    else if(d.sl){ C.slots[d.sl].on=on; re=true; } else if(d.sv){ const [s,k]=d.sv.split(':'); C.slots[s][k]=Math.min(50,num(v)); } else if(d.sa){ C.slots[d.sa].alt=v; re=true; } else if(d.ss){ const [s,k]=d.ss.split(':'); C.slots[s][k]=v; }
    if(re) keep(); else sum(); };
  $v.onclick=e=>{ if(!$('psum')) return; const c=e.target.closest('[data-pk]'), b=e.target.closest('[data-all]');
    if(c){ const id=c.dataset.pk; C.pick=C.pick.includes(id)?C.pick.filter(x=>x!==id):[...C.pick,id]; syncPick(); keep(); } else if(e.target.closest('[data-pkx]')){ C.pick=[]; syncPick(); keep(); }
    else if(b){ $v.querySelectorAll('[data-ch]').forEach(x=>{ x.checked=b.dataset.all==='1'; }); const vis=[...$v.querySelectorAll('[data-ch]')].map(x=>x.dataset.ch); C.chs=C.chs.filter(x=>!vis.includes(x)).concat(b.dataset.all==='1'?vis:[]); sum(); } };
  async function go(){
    const k=cfgCalc(C); if(C.mode==='pick'&&!C.pick.length&&!C.on.nir) return toast('আগে অন্তত একটি অধ্যায় বাছুন','err'); if(!(k.m.cq+k.m.mcq+k.m.wr)) return toast('অন্তত একটি অংশ ও প্রশ্নসংখ্যা দিন','err');
    const b=$('pgo'); b.disabled=true; b.innerHTML='<span class="spin"></span> প্রশ্ন বাছাই হচ্ছে…';
    try{ const {data,miss}=await buildPaper(C,T); if(!data.parts.length){ b.disabled=false; b.textContent='প্রশ্নপত্র তৈরি করুন'; return toast('এই বাছাইয়ে কোনো প্রশ্ন পাওয়া যায়নি','err'); } const t=[data.head.exam,data.head.subject].filter(Boolean).join(' — '); const r=await A('admin_paper_save',{p:{title:t,data}});
      if(miss.length) store.set('bc_pmiss',{id:r.id,miss}); location.hash='#/paper/'+r.id; }
    catch(e){ b.disabled=false; b.textContent='প্রশ্নপত্র তৈরি করুন'; perr(e); } }
  if(C.mode==='pick') syncPick(); draw();
}

// ───────── প্রশ্ন বাছাই ও সাজানো ─────────
const FIXO=/^(ক|খ|গ|ঘ|i)( |,|$)|সবগুলো|সব কটি|সব কয়টি|কোনোটি|উভয়|ওপরের|উপরের/;
const setOff=()=>PP&&PP.data&&PP.data.lang==='en';   // ইংরেজি প্রশ্নপত্র
const fixedOpts=o=>o.some(x=>FIXO.test(String(x).trim()));
// একাধিক রচনার প্রশ্নপত্রে “প্রাবন্ধিকের মতে…” ধরনের প্রশ্নে কোন রচনা, তা বলে দেওয়া দরকার
function withName(r){ const c=CH.find(x=>x.id===r.chapter_id); if(!c||c.paper!==1||r.stem||r.text.includes(c.name)||String(c.author||'').split(/[ :()]+/).some(a=>a.length>4&&r.text.includes(a))||c.name.length>18&&r.text.includes(c.name.slice(0,14))) return r.text;
  const t=r.text.replace(/[‘“][^’”]*[’”]\s*\S*/g,' ').replace(/(কোন|কোনো|কার|অন্য)\s+\S+/g,' '); return /(প্রাবন্ধিক|লেখক|কবি(র|কে)?(\s|—|-|$)|কথক|গল্প(ে|ের|টি|কার)|কবিতা(য়|র|টি|ংশ)|প্রবন্ধ(ে|ের|টি)|রচনা(য়|র|টি)|নাটক(ে|ের|টি)|উপন্যাস(ে|ের|টি))/.test(t)?`‘${c.name}’— ${r.text}`:r.text; }
function mkMcq(r,pos,nm){
  if(CDS.any(r.chapter_id)) return {k:'mcq',qid:r.id,ch:r.chapter_id,...(secOf(r.chapter_id)?{cat:r.category}:{}),st:r.style,text:CDS.strip(r.chapter_id,r.text),o:(r.options||[]).slice(),a:r.answer,ex:r.explain||'',tags:r.board_tags||[],...(CDS.fixed(r.chapter_id,r.options)?{fx:1}:{}),...(r.stem?{stem:r.stem,grp:r.grp_key||r.stem.slice(0,80)}:{})};
  let o=(r.options||[]).slice(); if(r.style==='multi'||o.every(x=>/^i/.test(x.trim()))){ const ord=['i ও ii','i ও iii','ii ও iii','i, ii ও iii']; o.sort((a,b)=>ord.indexOf(a.trim())-ord.indexOf(b.trim())); }
  else if(!fixedOpts(o)){ o=shuf(o.filter(x=>x!==r.answer)); o.splice(pos==null?Math.floor(Math.random()*(o.length+1)):Math.min(pos,o.length),0,r.answer); }
  return {k:'mcq',qid:r.id,...(r.wid?{wid:r.wid}:{}),ch:r.chapter_id,st:r.style,text:nm?withName(r):r.text,o,a:r.answer,ex:r.explain||'',tags:r.board_tags||[],...(r.stem?{stem:r.stem,grp:r.grp_key||'id'+r.id}:{})};
}
const mkCq=(w,ka,kha)=>{ const p=w.body.p||[], a=w.body.a||[]; return {k:'cq',wid:w.id,ch:w.chapter_id||(w.slot?TPX+w.slot:null),tags:w.body.src?[w.body.src]:[],stem:w.body.stem||'',m:[1,2,3,4],p:[0,1,2,3].map(i=>{ if(!p[i]&&i<2){ const r=i?kha:ka; if(r) return {t:r.text,a:r.answer,qid:r.id}; } return {t:p[i]||'',a:a[i]||''}; })}; };
const pickCat=(rows,n)=>{ const by={}; rows.forEach(r=>(by[r.category]=by[r.category]||[]).push(r)); const ks=shuf(Object.keys(by)), out=[]; while(out.length<n&&ks.some(k=>by[k].length)) ks.forEach(k=>{ if(out.length<n&&by[k].length) out.push(by[k].shift()); }); return out; };
function srcReq(id,src,n){ if(src.startsWith('card:')) return {id,...card([src.slice(5)])}; if(src.startsWith('w')) return {id,src:'w',kinds:['wr'],slots:[src.split(':')[1]],n:src.startsWith('wl:')?n:1};
  const x=APS[src]; return {id,src:'q',chapters:x.ch,...x.req,n:x.para?1:Math.min(200,n*(x.over||1))}; }
function srcAlt(src,rows,n,of){ if(!rows||!rows.length) return null;
  if(src.startsWith('card:')) return {src,t:rows[0].text,a:(rows[0].akey||{}).model||'',qid:rows[0].id};
  if(src.startsWith('wl:')) return {src,t:'যেকোনো একটি বিষয় অবলম্বনে প্রবন্ধ রচনা করো:',lab:'k',long:true,list:rows.map(r=>({q:r.body.text,a:r.body.a||'',wid:r.id}))};
  if(src.startsWith('w:')) return {src,t:rows[0].body.text,...(rows[0].body.para?{para:rows[0].body.para}:{}),a:rows[0].body.a||'',wid:rows[0].id};
  const x=APS[src]; if(x.para) return {src,...x.f(rows[0])};
  const l=(x.cat?pickCat(rows,n):src==='bakko'?pickCat(rows.map(r=>({...r,category:(r.text.match(/বাক্যটিকে (.+?) বাক্যে/)||[])[1]})),n):rows.slice(0,n)).map(x.f); return {src,t:x.t(bnWord(Math.min(of,l.length))),...(x.long?{long:true}:{}),list:shuf(l)}; }
function split(n,mix){ const ks=Object.keys(mix).filter(k=>mix[k]>0), tot=ks.reduce((s,k)=>s+mix[k],0)||1, r={}; let left=n; ks.map(k=>({k,x:n*mix[k]/tot})).map(o=>{ r[o.k]=Math.floor(o.x); left-=r[o.k]; return o; }).sort((a,b)=>(b.x%1)-(a.x%1)).forEach(o=>{ if(left>0){ r[o.k]++; left--; } }); if(!ks.length) r.general=n; return r; }

const w2q=w=>({id:null,wid:w.id,chapter_id:w.chapter_id||TPX+w.slot,style:w.body.stem?'stim':w.body.style||'general',text:w.body.text,options:w.body.options||[],answer:w.body.answer,explain:w.body.explain||'',board_tags:w.body.src?[w.body.src]:[],...(w.body.stem?{stem:w.body.stem,grp_key:'w'+w.body.stem.length+w.body.stem.slice(0,16)}:{})});
async function buildPaper(C,T){
  const K=cfgCalc(C), pk=C.mode==='pick', reqs=[], miss=[], chOf=p=>CH.filter(c=>c.part===p&&C.chs.includes(c.id)).map(c=>c.id), none=['-'];
  // G: যেখান থেকে প্রশ্ন আসবে — সিলেবাস ধরলে গদ্য/কবিতা…, নিজে বাছলে একেকটি অধ্যায়
  const G=pk?C.pick.map(id=>({id,l:nmOf(id),part:(CH.find(c=>c.id===id)||{part:'onno'}).part,own:id.startsWith(TPX),where:whereOf(id),cq:(C.per[id]||[0,0])[0],mcq:(C.per[id]||[0,0])[1]}))
    :[...LITP,'byakoron'].map(p=>({id:p,l:PARTS[p],part:p,where:{chapters:chOf(p).length?chOf(p):none},cq:(C.cq.rows[p]||[0])[0],min:(C.cq.rows[p]||[0,0])[1],mcq:C.mcq.rows[p]||0}));
  if(C.on.cq) G.forEach((g,i)=>{ if(g.cq&&g.part!=='byakoron') reqs.push({id:'cq_'+i,src:'w',kinds:['cq'],...g.where,n:g.cq,past:C.past||''}); });
  const bd=C.mcq.board?'only':'';
  if(C.on.mcq) G.forEach((g,i)=>{ if(!g.mcq) return; const id='mc_'+i+'_';
    if(g.own) reqs.push({id:id+'w',src:'w',kinds:['mcq'],...g.where,n:g.mcq,past:bd?'1':''}); else if(g.part==='byakoron') reqs.push({id:id+'g',src:'q',kinds:['mcq'],styles:['general','apply'],...g.where,n:g.mcq,board:bd});
    else Object.entries(split(g.mcq,C.mcq.mix)).forEach(([k,x])=>x&&reqs.push({id:id+k,src:'q',kinds:['mcq'],styles:[k],...g.where,n:x,board:bd})); });
  const sl=SLOTS.filter(s=>C.on[s.g]&&C.slots[s.id].on); sl.forEach(s=>{ const x=C.slots[s.id]; if(x.alt!=='b') reqs.push(srcReq('sa_'+s.id,x.a,x.n)); if(s.b.length&&x.alt!=='a') reqs.push(srcReq('sb_'+s.id,x.b,x.n)); });
  const R=await A('admin_paper_pick',{p:{reqs}});
  const mcOf=i=>Object.keys(R).filter(k=>k.startsWith('mc_'+i+'_')).flatMap(k=>k.endsWith('_w')?R[k].map(w2q):R[k]);
  if(C.on.mcq){ // কোনো ধরনে প্রশ্ন কম থাকলে অন্য ধরন দিয়ে পূরণ
    const ex=Object.keys(R).filter(k=>k.startsWith('mc_')&&!k.endsWith('_w')).flatMap(k=>R[k].map(x=>x.id)), fill=[]; G.forEach((g,i)=>{ if(g.mcq&&!g.own&&g.part!=='byakoron'){ const n=g.mcq-mcOf(i).length; if(n>0) fill.push({id:'mc_'+i+'_f',src:'q',kinds:['mcq'],styles:['general','multi','gyan','onudhabon'],...g.where,n,board:bd}); } });
    if(fill.length) Object.assign(R,await A('admin_paper_pick',{p:{reqs:fill,exclude:ex}})); }
  const parts=[];
  if(C.on.cq){
    const all=G.map((g,i)=>({g,l:R['cq_'+i]||[]})), flat=all.flatMap(x=>x.l), need=[];
    flat.forEach((w,i)=>{ const q=w.body.p||[]; if(!w.chapter_id) return; if(!q[0]) need.push({id:'ka'+i,src:'q',kinds:['mcq'],styles:['gyan'],chapters:[w.chapter_id],clean:'1',n:1}); if(!q[1]) need.push({id:'kh'+i,src:'q',kinds:['mcq'],styles:['onudhabon'],chapters:[w.chapter_id],clean:'1',n:1}); });
    const R2=need.length?await A('admin_paper_pick',{p:{reqs:need,exclude:Object.keys(R).filter(k=>k.startsWith('mc_')&&!k.endsWith('_w')).flatMap(k=>R[k].map(x=>x.id))}}):{}; let i=0; const by={};
    all.forEach(({g,l})=>{ if(g.cq&&g.part!=='byakoron'&&l.length<g.cq) miss.push(`সৃজনশীল ${g.l}: ${toBn(g.cq)}টির জায়গায় ${toBn(l.length)}টি`); l.forEach(w=>{ (by[g.part]=by[g.part]||{min:g.min||0,items:[]}).items.push(mkCq(w,(R2['ka'+i]||[])[0],(R2['kh'+i]||[])[0])); i++; }); });
    const sec=[...LITP,'onno'].filter(p=>by[p]).map(p=>({p,...by[p]})), N=flat.length, An=Math.min(K.cqA,N), small=N<=4||sec.length<2, L=['ক','খ','গ','ঘ','ঙ'];
    const secs=small?[{t:'',items:sec.flatMap(s=>s.items)}]:sec.map((s,j)=>({t:`${L[j]} বিভাগ — ${PARTS[s.p]||'অন্যান্য'}`,items:s.items}));
    if(N) parts.push({k:'cq',title:'সৃজনশীল প্রশ্ন',time:bnMin(K.t.cq),marks:toBn(An*10),note:cqNote(N,An,small?[]:sec.map((s,j)=>[L[j],s.min])),secs});
  }
  if(C.on.mcq){
    const items=[], nm=(pk?C.pick:CH.filter(c=>c.paper===1&&C.chs.includes(c.id))).length>1; const blocks=[];
    G.forEach((g,i)=>{ if(!g.mcq) return; const got=mcOf(i).slice(0,g.mcq); if(got.length<g.mcq) miss.push(`বহুনির্বাচনি ${g.l}: ${toBn(g.mcq)}টির জায়গায় ${toBn(got.length)}টি`);
      const m={}, b=[]; got.forEach(r=>{ if(r.style==='stim'&&r.stem){ if(!m[r.grp_key]){ m[r.grp_key]=[]; b.push(m[r.grp_key]); } m[r.grp_key].push(r); } else b.push([r]); }); blocks.push(...shuf(b)); });
    let pos=[]; blocks.flat().forEach(r=>{ if(!pos.length) pos=shuf([0,1,2,3]); items.push(mkMcq(r,pos.pop(),nm)); });
    if(items.length) parts.push({k:'mcq',title:'বহুনির্বাচনি প্রশ্ন',time:bnMin(K.t.mcq),marks:toBn(items.length),note:'সরবরাহকৃত বহুনির্বাচনি উত্তরপত্রে প্রশ্নের ক্রমিক নম্বরের বিপরীতে সঠিক উত্তরের বৃত্তটি কালো কালির বলপয়েন্ট কলম দিয়ে সম্পূর্ণ ভরাট করো। প্রতিটি প্রশ্নের মান ১। প্রশ্নপত্রে কোনো দাগ বা চিহ্ন দেওয়া যাবে না।',secs:[{t:'',items}]});
  }
  if(C.on.gram||C.on.nir){
    const secs=['gram','nir'].filter(g=>C.on[g]).map(g=>({t:g==='gram'?'ব্যাকরণ':'নির্মিতি',items:sl.filter(s=>s.g===g).map(s=>{ const x=C.slots[s.id]; const alts=[x.alt!=='b'?srcAlt(x.a,R['sa_'+s.id],x.n,x.of):null,s.b.length&&x.alt!=='a'?srcAlt(x.b,R['sb_'+s.id],x.n,x.of):null].filter(Boolean); if(!alts.length) miss.push('লিখিত — '+s.t+': প্রশ্ন পাওয়া যায়নি'); return {k:'wr',slot:s.id,m:x.m,n:x.n,of:x.of,alts}; }).filter(i=>i.alts.length)})).filter(s=>s.items.length);
    if(secs.length===1) secs[0].t=''; if(secs.length) parts.push({k:'wr',title:C.on.gram&&!C.on.nir?'ব্যাকরণ':'',time:bnMin(K.t.wr),marks:toBn(K.m.wr),note:'ডান পাশের সংখ্যা প্রশ্নের পূর্ণমান জ্ঞাপক। একই প্রশ্নের উত্তরে সাধু ও চলিত ভাষারীতির মিশ্রণ দূষণীয়।',secs});
  }
  let college=''; try{ college=((await A('admin_overview')).settings||{}).college||''; }catch(e){}
  const last=store.get('bc_phead',{}), p1=pk?C.pick.some(id=>(CH.find(c=>c.id===id)||{paper:1}).paper===1):C.on.cq||C.on.mcq&&!C.mcq.rows.byakoron, p2=C.on.gram||C.on.nir||pk&&!p1;
  const mix=p1&&p2, tot=parts.reduce((a,p)=>a+num(p.marks),0), sfx=pk&&C.pick.length&&C.pick.length<=2?': '+C.pick.map(nmOf).join(' ও '):'';
  const head={inst:last.inst||college||'কলারোয়া সরকারি কলেজ, কলারোয়া, সাতক্ষীরা',exam:T.id==='class'?'ক্লাস টেস্ট':EXN[C.exam]+' '+T.title,year:'',cls:T.id==='class'&&last.cls||(C.exam==='test'?'দ্বাদশ শ্রেণি':'একাদশ শ্রেণি'),subject:(mix?'বাংলা':p2?'বাংলা দ্বিতীয় পত্র':'বাংলা প্রথম পত্র')+sfx,code:mix?'':p2?'১০২':'১০১',date:'',time:bnMin(K.t.cq*(C.on.cq?1:0)+K.t.mcq*(C.on.mcq?1:0)+(C.on.gram||C.on.nir?K.t.wr:0)),marks:toBn(tot)};
  return {data:{v:1,cfg:C,head,join:parts.length>1?C.join:0,parts,opt:{font:'serif',size:11,cols:K.cqN>2||C.on.gram||C.on.nir?2:1,mcols:2,tags:0,sets:1},omr:{digits:3,per:1}},miss};
}
function cqNote(n,a,mins){
  let s='ডান পাশের সংখ্যা প্রশ্নের পূর্ণমান জ্ঞাপক। '+(n>1?'প্রদত্ত উদ্দীপকগুলো মনোযোগ দিয়ে পড়ো এবং সংশ্লিষ্ট প্রশ্নগুলোর যথাযথ উত্তর দাও। ':'উদ্দীপকটি মনোযোগ দিয়ে পড়ো এবং প্রশ্নগুলোর উত্তর দাও। ');
  const by=[]; mins.filter(x=>x[1]>0).forEach(([l,m])=>{ const g=by.find(x=>x.m===m); g?g.l.push(l):by.push({m,l:[l]}); });
  const j=l=>l.length<2?l[0]:l.slice(0,-1).join(', ')+' ও '+l[l.length-1];
  if(n>a) s+=by.length?by.map(g=>`${j(g.l)} বিভাগ থেকে কমপক্ষে ${bnWord(g.m)}${g.l.length>1?' করে':''}`).join(' এবং ')+(by[by.length-1].l.length>1?' ':'সহ ')+`মোট ${bnWord(a)} প্রশ্নের উত্তর দাও। `:`যেকোনো ${bnWord(a)} প্রশ্নের উত্তর দাও। `;
  else if(n>1) s+='সব প্রশ্নের উত্তর দাও। ';
  return s+'একই প্রশ্নের উত্তরে সাধু ও চলিত ভাষারীতির মিশ্রণ দূষণীয়।';
}

// ───────── সম্পাদনা ─────────
const allItems=()=>PP.data.parts.flatMap(p=>p.secs.flatMap(s=>s.items));
const usedIds=()=>{ const q=new Set(), w=new Set(); const go=o=>{ if(o&&typeof o==='object'){ if(o.qid) q.add(o.qid); if(o.wid) w.add(o.wid); Object.values(o).forEach(go); } }; go(PP.data.parts); return {exclude:[...q],wexclude:[...w],paper:PP.id}; };
function psave(now){ const st=$('pst'); if(st) st.textContent='জমা হচ্ছে…'; clearTimeout(ppT); const P=PP; ppT=setTimeout(async()=>{ try{ await A('admin_paper_save',{p:{id:P.id,title:P.title,data:P.data}}); const s=$('pst'); if(s) s.textContent='✓ জমা আছে'; }catch(e){ const s=$('pst'); if(s) s.textContent='⚠ জমা হয়নি'; perr(e); } },now?0:900); }
const rich=t=>sentence(t||'').replace(/\n/g,'<br>');

async function viewPaper(id){
  if(!PP||PP.id!==id){ loading(); try{ const [p]=await Promise.all([A('admin_paper_get',{p_id:id}),chapters()]); if(!p){ toast('প্রশ্নপত্রটি পাওয়া যায়নি','err'); location.hash='#/papers'; return; } PP=p; }catch(e){ return pfail(e); } }
  const D=PP.data, H=D.head, O=D.opt, ms=store.get('bc_pmiss',null), hasM=D.parts.some(p=>p.k==='mcq');
  const fi=(k,l,ph)=>`<div><label class="f">${l}</label><input class="in" data-h="${k}" value="${esc(H[k]||'')}" placeholder="${ph||''}"></div>`;
  $v.innerHTML=`<a href="#/papers">← প্রশ্নপত্র</a><div class="row" style="justify-content:space-between;margin:8px 0 0"><h2 class="h2" id="ptt" style="margin:0">${esc(PP.title)}</h2><span class="small muted" id="pst">✓ জমা আছে</span></div>
  ${ms&&ms.id===id?`<div class="note" style="margin-top:8px"><b>কিছু প্রশ্ন কম পাওয়া গেছে:</b><br>${ms.miss.map(esc).join('<br>')}<br>নিচে “+ প্রশ্ন যোগ” দিয়ে নিজে পূরণ করতে পারেন।</div>`:''}
  <div class="pact"><button class="btn primary" data-pr="q">📄 প্রশ্নপত্র (PDF)</button><button class="btn" data-pr="key">✅ উত্তরমালা</button>${hasM?'<button class="btn" data-pr="omr">⚪ OMR শিট</button><button class="btn" data-pr="omrkey">⚫ OMR উত্তর-ছাঁচ</button>':''}${SECS[(D.cfg||{}).mode]&&(D.cfg.tops||[]).length?'<button class="btn" id="plz">📖 এই টপিকের শিখি PDF</button>':''}</div>
  <details class="card" id="phd" open><summary><b>শিরোনাম, সময় ও মান</b></summary>
    ${fi('inst','প্রতিষ্ঠানের নাম')}<div class="pg2">${fi('exam','পরীক্ষার নাম')}${fi('cls','শ্রেণি')}${fi('subject','বিষয়')}${fi('code','বিষয় কোড','ফাঁকা রাখা যায়')}${fi('date','তারিখ','ফাঁকা রাখা যায়')}</div>
    ${D.parts.length>1?`<label class="cbx" style="margin-top:12px"><input type="checkbox" data-j ${D.join?'checked':''}>সব অংশ একই কাগজে (এক শিরোনামে)</label>`:''}
    ${D.join?`<div class="pg2">${fi('time','মোট সময়')}${fi('marks','পূর্ণমান')}</div>`:''}
    ${D.parts.map((p,i)=>`<div class="ppb"><div class="pgr">${esc(p.title||'লিখিত')} <span class="small muted" data-tot="${i}"></span></div><div class="pg2"><div class="wide"><label class="f">অংশের নাম</label><input class="in" data-pt="${i}:title" value="${esc(p.title)}"></div><div><label class="f">সময়</label><input class="in" data-pt="${i}:time" value="${esc(p.time)}"></div><div><label class="f">পূর্ণমান</label><input class="in" data-pt="${i}:marks" value="${esc(p.marks)}"></div></div><label class="f">নির্দেশনা (দ্রষ্টব্য)</label><textarea class="in" data-pt="${i}:note">${esc(p.note)}</textarea></div>`).join('')}</details>
  <details class="card"><summary><b>সেট ও বোর্ডের নাম</b></summary>
    <p class="small muted" style="margin:4px 0">অক্ষরের মাপ, ফাঁক, কলাম, কাগজ আর “১ পৃষ্ঠায় আঁটানো” আছে <b>📄 প্রশ্নপত্র (PDF)</b> চাপলে <b>⚙ সাজানো</b>-তে।</p>
    ${hasM?`<label class="f">বহুনির্বাচনির সেট</label>${chipsHTML('ox',D.lang==='en'?[['1','এক সেট'],['2','A, B'],['4','A, B, C, D']]:[['1','এক সেট'],['2','ক, খ'],['4','ক, খ, গ, ঘ']],String(O.sets||1))}<div class="small muted">প্রতি সেটে একই প্রশ্ন, কিন্তু প্রশ্ন ও বিকল্পের ক্রম আলাদা। উত্তরমালায় সব সেটের উত্তর থাকবে।</div>`:''}
    <label class="cbx" style="margin-top:10px"><input type="checkbox" id="otg" ${O.tags?'checked':''}>প্রশ্নের পাশে বোর্ডের নাম ও সাল দেখাও</label></details>
  <div id="pbody"></div>`;
  if(ms&&ms.id===id) store.del('bc_pmiss');
  if(store.get('bc_phclosed',0)) $('phd').open=false; $('phd').ontoggle=()=>store.set('bc_phclosed',$('phd').open?0:1);
  $v.onclick=null; $v.onchange=null;
  $v.querySelectorAll('[data-pr]').forEach(b=>b.onclick=()=>openPrint(b.dataset.pr));
  $v.querySelectorAll('[data-h]').forEach(i=>i.oninput=()=>{ const k=i.dataset.h; H[k]=i.value; if(k==='exam'||k==='subject'){ PP.title=[H.exam,H.subject].filter(Boolean).join(' — '); $('ptt').textContent=PP.title; } if(k==='inst'||k==='cls') store.set(D.lang==='en'?'bc_phead_en':'bc_phead',{inst:H.inst,cls:H.cls}); psave(); });
  $v.querySelectorAll('[data-pt]').forEach(i=>i.oninput=()=>{ const [a,k]=i.dataset.pt.split(':'); D.parts[+a][k]=i.value; psave(); });
  const j=$v.querySelector('[data-j]'); if(j) j.onchange=()=>{ D.join=j.checked?1:0; psave(); viewPaper(id); };
  chipBind('ox',v=>{ O.sets=+v; psave(); });
  if($('plz')) $('plz').onclick=async e=>{ const b=e.currentTarget; b.disabled=true; try{ await openLesson(SECS[D.cfg.mode],D.cfg.tops,{rev:SECS[D.cfg.mode].plain?0:1}); }catch(x){ perr(x); } b.disabled=false; };
  $('otg').onchange=()=>{ O.tags=$('otg').checked?1:0; psave(); };
  drawItems();
}
function itemHTML(it,n){
  const tag=(it.ch?`<span class="badge b-g">${esc(nmOf(it.ch))}</span>`:'')+(it.k==='cq'&&it.tags&&it.tags[0]?` <span class="badge b-board">${esc(it.tags[0])}</span>`:'');
  if(it.k==='mcq') return `<div class="small">${tag} <span class="badge">${esc(STYLES[it.st]||'নিজের')}</span>${it.tags&&it.tags.length?` <span class="badge b-board">${esc(it.tags[0])}${it.tags.length>1?' +'+toBn(it.tags.length-1):''}</span>`:''}</div>${it.stem?`<div class="stem">${rich(it.stem)}</div>`:''}<div><b>${toBn(n)}.</b> ${rich(it.text)}</div><div class="opts">${it.o.map((o,i)=>`<span class="${o===it.a?'c':''}">(${(CDS.any(it.ch)?'abcdef':KKG)[i]}) ${esc(o)}</span>`).join('')}</div>`;
  if(it.k==='cq') return `<div class="small">${tag}</div><div class="stem"><b>${toBn(n)}.</b> ${rich(it.stem)}</div>${it.p.map((p,i)=>`<div class="cql"><span>${KKG[i]}. ${p.t?rich(p.t):'<span class="bad">প্রশ্ন লেখা নেই</span>'}</span><b>${toBn(it.m[i])}</b></div>`).join('')}`;
  return `<div class="cql"><b>${toBn(n)}. ${esc((slotOf(it.slot)||{t:'লিখিত'}).t)}</b><b>${toBn(it.m)}</b></div>${it.alts.map((a,i)=>`${i?'<div class="or">অথবা</div>':''}<div>${it.alts.length>1?`(${KKG[i]}) `:''}${rich(a.t)}</div>${a.para?`<div class="stem">${rich(a.para)}</div>`:''}${a.list?`<div class="small lst">${a.list.map(x=>sentence(x.q)).join(a.long?'<br>':', ')}</div>`:''}`).join('')}`;
}
function drawItems(){
  const D=PP.data;
  $('pbody').innerHTML=D.parts.map((p,pi)=>{ let n=0; return `<h3>${esc(p.title||'লিখিত')}</h3>`+p.secs.map((s,si)=>`<div class="psec"><div class="row" style="gap:6px"><input class="in" data-st="${pi}:${si}" value="${esc(s.t)}" placeholder="বিভাগের নাম (ফাঁকা রাখা যায়)" style="flex:1;font-weight:700"></div>${s.items.map((it,ii)=>{ n++; const at=`${pi}:${si}:${ii}`; return `<div class="qitem pq">${itemHTML(it,n)}<div class="row pbt"><button class="btn sm" data-a="re:${at}">🔄 বদলান</button><button class="btn sm" data-a="ed:${at}">✏️ সম্পাদনা</button><button class="btn sm" data-a="up:${at}" aria-label="ওপরে" ${ii?'':'disabled'}>↑</button><button class="btn sm" data-a="dn:${at}" aria-label="নিচে" ${ii<s.items.length-1?'':'disabled'}>↓</button><button class="btn sm" data-a="rm:${at}" aria-label="বাদ দিন">🗑</button></div></div>`; }).join('')}<button class="btn" data-a="add:${pi}:${si}" style="width:100%">+ প্রশ্ন যোগ</button></div>`).join(''); }).join('');
  D.parts.forEach((p,i)=>{ const el=$v.querySelector(`[data-tot="${i}"]`); if(!el) return; const its=p.secs.flatMap(s=>s.items); el.textContent=p.k==='mcq'?`— ${toBn(its.length)}টি প্রশ্ন`:p.k==='cq'?`— ${toBn(its.length)}টি প্রশ্ন আছে`:`— প্রশ্নের মান যোগ করলে ${toBn(its.reduce((a,x)=>a+(+x.m||0),0))}`; });
  $('pbody').querySelectorAll('[data-st]').forEach(i=>i.oninput=()=>{ const [a,b]=i.dataset.st.split(':'); D.parts[+a].secs[+b].t=i.value; psave(); });
  $('pbody').onclick=async e=>{ const b=e.target.closest('[data-a]'); if(!b) return; const [op,...at]=b.dataset.a.split(':'); if(op==='re'){ b.disabled=true; b.innerHTML='<span class="spin"></span>'; } await itemOp(op,at.join(':'),()=>{ drawItems(); psave(); }); if(op==='re'&&b.isConnected) drawItems(); };
}
const itemAt=at=>{ const [a,s,i]=String(at).split(':').map(Number), S=((PP&&PP.data.parts[a]||{}).secs||[])[s]; return S&&S.items[i]; };
// প্রশ্নের ওপর কাজ (সম্পাদনা পাতা ও ছাপার পাতা — দুই জায়গা থেকেই); done(নতুন অবস্থান)
async function itemOp(op,at,done){ const [a,s,ix]=at.split(':').map(Number), L=PP.data.parts[a].secs[s].items;
  if(op==='up'||op==='dn'){ const j=op==='up'?ix-1:ix+1; if(j<0||j>=L.length) return; [L[ix],L[j]]=[L[j],L[ix]]; return done(`${a}:${s}:${j}`); }
  if(op==='rm'){ if(!await confirmBox('প্রশ্নটি বাদ দেবেন?','শুধু এই প্রশ্নপত্র থেকে বাদ যাবে; ভান্ডারে থাকবে।','বাদ দিন','না')) return; L.splice(ix,1); syncMarks(a); return done(null); }
  if(op==='re'){ try{ const x=await repick(L[ix]); if(!x) return toast('একই অধ্যায়ে আর অন্য প্রশ্ন নেই','err'); L[ix]={...x,...(L[ix].brk?{brk:L[ix].brk}:{}),...(L[ix].xg?{xg:L[ix].xg}:{})}; done(); }catch(e){ perr(e); } return; }
  if(op==='ed') return editItem(L[ix],x=>{ L[ix]=x; syncMarks(a); done(); });
  if(op==='add') return addItem(PP.data.parts[a].k,x=>{ L.push(...x); syncMarks(a); done(); });
}
function syncMarks(pi){ const p=PP.data.parts[pi]; if(p.k!=='mcq') return; if(PP.data.join){ const o=num(p.marks), n=p.secs.reduce((a,s)=>a+s.items.length,0); PP.data.head.marks=toBn(num(PP.data.head.marks)-o+n); const h=$v.querySelector('[data-h="marks"]'); if(h) h.value=PP.data.head.marks; } p.marks=setOff()?r2(p.secs.reduce((a,s)=>a+s.items.length,0)*(PP.data.mk||1)):toBn(p.secs.reduce((a,s)=>a+s.items.length,0)); const i=$v.querySelector(`[data-pt="${pi}:marks"]`); if(i) i.value=p.marks; }
const manyCh=()=>new Set(allItems().filter(x=>x.k==='mcq').map(x=>x.ch)).size>1;
async function pick1(reqs){ return A('admin_paper_pick',{p:{reqs,...usedIds()}}); }
async function repick(it){
  if(CDS.any(it.ch)){ if(it.stem) throw new Error('Passage-এর প্রশ্ন আলাদা করে বদলানো যায় না। “বাদ” দিয়ে নিচে “প্রশ্ন যোগ” করুন।'); const r=(await pick1([{id:'x',src:'q',kinds:['mcq'],styles:['general'],chapters:[it.ch],...(it.cat?{cats:[it.cat]}:{}),n:1}])).x; return r&&r.length?mkMcq(r[0]):null; }
  const cf=PP.data.cfg||{}, part=(CH.find(c=>c.id===it.ch)||{}).part, pool=cf.mode==='pick'?cf.pick||[]:CH.filter(c=>c.part===part&&(cf.chs||[]).includes(c.id)).map(c=>c.id), plain=pool.filter(id=>!id.startsWith(TPX));
  if(it.k==='mcq'){ const st=it.stem?['stim']:it.st&&it.st!=='own'?[it.st]:['general']; if(it.ch&&it.ch.startsWith(TPX)){ const r=(await pick1([{id:'x',src:'w',kinds:['mcq'],...whereOf(it.ch),n:1}])).x; return r.length?mkMcq(w2q(r[0])):null; }
    const rq=(c,s)=>pick1([{id:'x',src:'q',kinds:['mcq'],styles:s,chapters:c,n:1}]); let r=(await rq(it.ch?[it.ch]:[],st)).x; if(!r.length&&it.ch) r=(await rq([it.ch],['general','multi','gyan','onudhabon','apply'])).x; if(!r.length&&plain.length) r=(await rq(plain,st)).x; return r.length?mkMcq(r[0],null,manyCh()):null; }
  if(it.k==='cq'){ const past=cf.past||'', one=w=>pick1([{id:'x',src:'w',kinds:['cq'],...w,n:1,past}]); let r=[]; if(cf.mode==='pick'&&it.ch) r=(await one(whereOf(it.ch))).x; if(!r.length&&plain.length) r=(await one({chapters:plain})).x; if(!r.length&&it.ch) r=(await one(whereOf(it.ch))).x; return r.length?fillCq(r[0]):null; }
  const s=slotOf(it.slot); if(!s) return null; const srcs=it.alts.map(a=>a.src).filter(Boolean); if(!srcs.length) return null;
  const R=await pick1(srcs.map((x,i)=>srcReq('a'+i,x,it.n||s.n))); return {...it,alts:it.alts.map((a,i)=>a.src?srcAlt(a.src,R['a'+srcs.indexOf(a.src)],it.n||s.n,it.of||s.of)||a:a)};
}
async function fillCq(w){ const q=w.body.p||[], n=[]; if(!w.chapter_id) return mkCq(w); if(!q[0]) n.push({id:'ka',src:'q',kinds:['mcq'],styles:['gyan'],chapters:[w.chapter_id],clean:'1',n:1}); if(!q[1]) n.push({id:'kh',src:'q',kinds:['mcq'],styles:['onudhabon'],chapters:[w.chapter_id],clean:'1',n:1}); const R=n.length?await pick1(n):{}; return mkCq(w,(R.ka||[])[0],(R.kh||[])[0]); }

// ───────── জানালা (সম্পাদনা/যোগ) ─────────
function sheet(title,html){ const w=document.createElement('div'); w.className='modal-wrap'; w.innerHTML=`<div class="modal big" role="dialog" aria-modal="true"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><h3>${esc(title)}</h3><button class="btn sm" data-x aria-label="বন্ধ">✕</button></div><div class="mb">${html}</div></div>`; document.body.appendChild(w); w.querySelector('[data-x]').onclick=()=>w.remove(); return w; }
const ta=(id,l,v,h)=>`<label class="f">${l}</label><textarea class="in" data-f="${id}" style="min-height:${h||60}px">${esc(v||'')}</textarea>`;
const chSel=(v,paper)=>`<select class="in" data-f="ch"><option value="">— অধ্যায় ছাড়া —</option>${CH.filter(c=>!CDS.any(c.id)&&(!paper||c.paper===paper)).map(c=>`<option value="${c.id}" ${c.id===v?'selected':''}>${esc(c.name)}</option>`).join('')}${topics().concat(v&&v.startsWith(TPX)&&!topics().includes(v)?[v]:[]).map(t=>`<option value="${esc(t)}" ${t===v?'selected':''}>${esc(t.slice(2))}</option>`).join('')}</select>`;
const HINT='<p class="small muted">নিম্নরেখ দিতে শব্দটি [[ ]]-এর ভেতরে লিখুন।</p>';
const cqForm=it=>`<label class="f">অধ্যায়</label>${chSel(it.ch,1)}<input class="in" data-f="nt" maxlength="38" placeholder="অথবা নতুন বিষয়ের নাম লিখুন, যেমন: হৈমন্তী" style="margin-top:6px"><label class="f">কোথায় এসেছে <span class="small muted">(বিগত সালের হলে, যেমন যশোর বোর্ড ২০২৪)</span></label><input class="in" data-f="src" value="${esc((it.tags||[])[0]||'')}">${ta('stem','উদ্দীপক',it.stem,130)}${it.p.map((p,i)=>`<div class="row" style="flex-wrap:nowrap;align-items:flex-end"><div style="flex:1">${ta('p'+i,KKG[i]+' প্রশ্ন',p.t)}</div><div><label class="f">মান</label><input class="in num" style="width:58px" data-f="m${i}" value="${toBn(it.m[i])}"></div></div>${ta('a'+i,KKG[i]+'-এর উত্তর/সংকেত (শুধু উত্তরমালায়)',p.a,44)}`).join('')}`;
const cqRead=(g,it)=>({...it,ch:g('nt')?TPX+g('nt'):g('ch')||null,tags:g('src')?[g('src')]:[],stem:g('stem'),m:[0,1,2,3].map(i=>num(g('m'+i))),p:it.p.map((p,i)=>({...p,t:g('p'+i),a:g('a'+i)}))});
function editItem(it,cb,title){
  let html;
  if(it.k==='mcq') html=`${it.stem!=null?ta('stem','উদ্দীপক',it.stem,90)+'<p class="small muted">একই উদ্দীপকের সব প্রশ্নে এই লেখা বদলাবে।</p>':''}${ta('text','প্রশ্ন',it.text,80)}<label class="f">বিকল্প ও সঠিক উত্তর</label>${[0,1,2,3].map(i=>`<label class="row" style="flex-wrap:nowrap;margin:6px 0"><input type="radio" name="ans" value="${i}" ${it.o[i]===it.a&&it.a!=null&&it.a!==''?'checked':''} style="width:20px;height:20px">${KKG[i]}<input class="in" data-f="o${i}" value="${esc(it.o[i]||'')}"></label>`).join('')}`;
  else if(it.k==='cq') html=cqForm(it);
  else html=`<label class="row">মান <input class="in num" data-f="m" value="${toBn(it.m)}"></label>${it.alts.map((a,i)=>`<div class="ppb"><div class="row" style="justify-content:space-between"><b>${it.alts.length>1?KKG[i]+(i?' (অথবা)':''):'প্রশ্ন'}</b>${it.alts.length>1?`<button class="btn sm" data-ra="${i}">এই অংশ বাদ</button>`:''}</div>${ta('t'+i,'প্রশ্নের লেখা',a.t)}${a.para!=null?ta('para'+i,'অনুচ্ছেদ',a.para,110):''}${a.list?ta('l'+i,'তালিকা — প্রতি লাইনে একটি',a.list.map(x=>x.q).join('\n'),150):''}${a.list?ta('la'+i,'উত্তর — একই ক্রমে প্রতি লাইনে একটি',a.list.map(x=>String(x.a||'').replace(/\n/g,' ')).join('\n'),110):ta('a'+i,'উত্তর/সংকেত (শুধু উত্তরমালায়)',a.a)}</div>`).join('')}${it.alts.length<2?'<button class="btn sm" data-aa>+ অথবা প্রশ্ন যোগ</button>':''}`;
  const w=sheet(title||'প্রশ্ন সম্পাদনা',html+HINT+`<button class="btn primary" data-ok style="width:100%;margin-top:8px">ঠিক আছে</button>`);
  const g=id=>{ const e=w.querySelector(`[data-f="${id}"]`); return e?e.value.trim():''; };
  const readW=()=>({...it,m:num(g('m')),alts:it.alts.map((a,i)=>{ const x={...a,t:g('t'+i)}; if(a.para!=null) x.para=g('para'+i); if(a.list){ const q=g('l'+i).split('\n').map(s=>s.trim()).filter(Boolean), an=g('la'+i).split('\n'); x.list=q.map((s,k)=>({...((a.list[k]&&a.list[k].q===s)?a.list[k]:{}),q:s,a:(an[k]||'').trim()})); } else x.a=g('a'+i); return x; })});
  w.querySelectorAll('[data-ra]').forEach(b=>b.onclick=()=>{ const x=readW(); x.alts.splice(+b.dataset.ra,1); w.remove(); editItem(x,cb,title); });
  const aa=w.querySelector('[data-aa]'); if(aa) aa.onclick=()=>{ const x=readW(); x.alts.push({t:'',a:''}); w.remove(); editItem(x,cb,title); };
  w.querySelector('[data-ok]').onclick=()=>{ let x;
    if(it.k==='mcq'){ const o=[0,1,2,3].map(i=>g('o'+i)).filter(Boolean), r=w.querySelector('[name=ans]:checked'); if(!g('text')||o.length<2) return toast('প্রশ্ন ও অন্তত দুটি বিকল্প লিখুন','err'); if(!r||!g('o'+r.value)) return toast('সঠিক উত্তরের পাশে চাপ দিন','err'); x={...it,text:g('text'),o,a:g('o'+r.value)}; if(it.stem!=null){ x.stem=g('stem'); if(it.grp&&PP) allItems().forEach(q=>{ if(q.k==='mcq'&&q.grp===it.grp) q.stem=x.stem; }); } }
    else if(it.k==='cq'){ x=cqRead(g,it); if(!x.stem||!x.p[2].t) return toast('উদ্দীপক ও প্রশ্ন লিখুন','err'); }
    else { x=readW(); if(!x.alts[0].t) return toast('প্রশ্ন লিখুন','err'); }
    w.remove(); cb(x); };
}
const thBadge=b=>b&&b.th?`<span class="badge b-g">🏷 ${esc(b.th)}</span>`:'';   // প্রশ্নের বিষয় (শুধু প্যানেলে দেখা যায়, ছাপায় না)
const newCq=ch=>({k:'cq',ch:ch||null,stem:'',m:[1,2,3,4],p:[0,1,2,3].map(()=>({t:'',a:''}))});
function addItem(k,cb){
  const srcs=k==='wr'?SLOTS.map(s=>[s.id,s.t]):null; const lit=CH.filter(c=>setOff()||SECS[(PP.data.cfg||{}).mode]?(SECS[(PP.data.cfg||{}).mode]||CDS).is(c.id):!CDS.any(c.id)&&(k==='cq'?c.paper===1:true));
  const w=sheet('প্রশ্ন যোগ',k==='wr'?`<label class="f">কোন ধরনের প্রশ্ন</label><select class="in" id="ads">${srcs.map(([v,t])=>`<option value="${v}">${esc(t)}</option>`).join('')}</select><button class="btn primary" id="adr" style="width:100%;margin-top:12px">ভান্ডার থেকে যোগ করুন</button><button class="btn" id="ado" style="width:100%;margin-top:8px">✏️ নিজে লিখুন</button>`
    :`<button class="btn" id="ado" style="width:100%">✏️ নিজে লিখুন</button><label class="f">অথবা ভান্ডার থেকে বাছুন</label><select class="in" id="adc">${lit.map(c=>`<option value="${c.id}">${esc(chName(c.id))}${k==='cq'?` (${toBn(WR['cq:'+c.id]||0)})`:''}</option>`).join('')}${topics().map(t=>`<option value="${esc(t)}">${esc(t.slice(2))}</option>`).join('')}</select>${k==='cq'?'<label class="cbx" style="margin-top:8px"><input type="checkbox" id="adp">শুধু বিগত সালের প্রশ্ন</label>':''}${k==='mcq'?`<div class="row" style="flex-wrap:nowrap;margin-top:8px"><select class="in" id="adt"><option value="">সব ধরন</option>${['general','multi','stim','gyan','onudhabon','apply'].map(s=>`<option value="${s}">${STYLES[s]}</option>`).join('')}</select><input class="in" id="adq" placeholder="খুঁজুন"></div>`:''}<div id="adl" style="margin-top:8px"></div>`);
  const q=id=>w.querySelector('#'+id);
  q('ado').onclick=()=>{ w.remove(); const it=k==='mcq'?{k,st:'own',text:'',o:['','','',''],a:'',ex:'',tags:[]}:k==='cq'?newCq():{k,slot:'',m:10,alts:[{t:'',a:''}]};
    editItem(it,x=>{ cb([x]); if(k==='cq') saveCqBank(x); },'নিজের প্রশ্ন'); };
  if(k==='wr'){ q('adr').onclick=async()=>{ const s=slotOf(q('ads').value), srcs2=[thSrc(s.a[0]),s.b[0]].filter(Boolean); try{ const R=await pick1(srcs2.map((x,i)=>srcReq('a'+i,x,s.n||0))); const alts=srcs2.map((x,i)=>srcAlt(x,R['a'+i],s.n||0,s.of||0)).filter(Boolean); if(!alts.length) return toast('ভান্ডারে এই ধরনের প্রশ্ন নেই','err'); w.remove(); cb([{k,slot:s.id,m:s.m,n:s.n,of:s.of,alts}]); }catch(e){ perr(e); } }; return; }
  const U=usedIds(); let L=[], T0=0;
  const load=async()=>{ const my=++T0; q('adl').innerHTML='<span class="spin"></span>'; try{
      if(k==='cq') L=(await A('admin_wq_list',{p:{kind:'cq',...wqAt(q('adc').value),past:q('adp').checked?'1':''}})).filter(x=>!U.wexclude.includes(x.id));
      else if(q('adc').value.startsWith(TPX)) L=(await A('admin_wq_list',{p:{kind:'mcq',...wqAt(q('adc').value),q:q('adq').value.trim()}})).filter(x=>!U.wexclude.includes(x.id)).map(w2q);
      else L=(await A('admin_qlist',{p:{chapter:q('adc').value,status:'approved',kind:'mcq',style:q('adt').value,q:q('adq').value.trim(),limit:150}})).items.filter(x=>x.active&&!U.exclude.includes(x.id));
    }catch(e){ perr(e); L=[]; } if(my!==T0) return;
    q('adl').innerHTML=L.map((r,i)=>`<div class="qitem">${k==='cq'?`${thBadge(r.body)}<div class="stem">${rich(r.body.stem)}</div><div class="small">গ. ${rich(r.body.p[2])}<br>ঘ. ${rich(r.body.p[3])}</div>`:`${r.stem?`<div class="stem small">${rich(r.stem)}</div>`:''}<div>${rich(r.text)}</div><div class="opts small">${(r.options||[]).map(o=>`<span class="${o===r.answer?'c':''}">${esc(o)}</span>`).join('')}</div>`}<button class="btn sm primary" data-i="${i}" style="margin-top:6px">+ যোগ</button></div>`).join('')||'<p class="muted">এখানে আর কোনো প্রশ্ন নেই।</p>'; };
  q('adl').onclick=async e=>{ const b=e.target.closest('[data-i]'); if(!b) return; const r=L[+b.dataset.i]; b.disabled=true; try{ cb([k==='cq'?await fillCq(r):mkMcq(r,null,manyCh())]); b.textContent='✓ যোগ হয়েছে'; }catch(er){ b.disabled=false; perr(er); } };
  q('adc').onchange=load; if(q('adp')) q('adp').onchange=load; if(q('adt')){ q('adt').onchange=load; let t; q('adq').oninput=()=>{ clearTimeout(t); t=setTimeout(load,500); }; } load();
}
const wqAt=id=>id.startsWith(TPX)?{slot:id.slice(2)}:{chapter:id};
const wqRow=(kind,ch,body)=>({kind,...(ch.startsWith(TPX)?{slot:ch.slice(2)}:{chapter_id:ch}),body});
async function saveCqBank(x){ if(!x.ch) return; if(!await confirmBox('ভান্ডারেও রাখবেন?','রাখলে পরে অন্য প্রশ্নপত্রেও এই সৃজনশীল প্রশ্নটি ব্যবহার করা যাবে।','রাখুন','না')) return; try{ const r=await A('admin_wq_save',{p_rows:[wqRow('cq',x.ch,{stem:x.stem,p:x.p.map(p=>p.t),a:x.p.map(p=>p.a),...(x.tags&&x.tags[0]?{src:x.tags[0]}:{})})]}); if(r.id) x.wid=r.id; toast('ভান্ডারে রাখা হয়েছে','ok'); psave(); }catch(e){ perr(e); } }
