/* বাংলা চর্চা — শিক্ষার্থীর অ্যাপ */
(function(){
'use strict';
const {CLASSES,GROUPS,LEVELS,store,deviceId,toBn,toEn,esc,sentence,rpc,rpcRetry,serverNow,cfg,toast,confirmBox,fmtClock,fmtDateTime}=SS;
const $view=document.getElementById('view');
const DEV=deviceId();
const PARTS={gadya:'গদ্য',kobita:'কবিতা',upanyas:'উপন্যাস',natok:'নাটক',byakoron:'ব্যাকরণ'};
const EXAMS=[['half','অর্ধবার্ষিক'],['annual','বার্ষিক'],['test','নির্বাচনি']];
const EXN={half:'অর্ধবার্ষিক',annual:'বার্ষিক',test:'নির্বাচনি'};
const EXO={half:0,annual:1,test:2};
const STYLES={general:'সাধারণ বহুনির্বাচনি',multi:'বহুপদী সমাপ্তিসূচক',stim:'উদ্দীপকভিত্তিক',gyan:'জ্ঞানমূলক',onudhabon:'অনুধাবন',apply:'প্রয়োগ'};
const KINDS={mcq:'বহুনির্বাচনি',identify:'নিম্নরেখ শব্দের শ্রেণি',two:'দুই ধাপে নির্ণয়',pick:'অনুচ্ছেদ থেকে চিহ্নিত করা',fix:'অপপ্রয়োগ শুদ্ধকরণ',card:'লিখে অনুশীলন'};
const TYPE_ORDER=['mcq:general','mcq:multi','mcq:stim','mcq:gyan','mcq:onudhabon','mcq:apply','identify:general','two:apply','two:general','pick:apply','pick:general','fix:apply','fix:general','card:general'];
const OPT='কখগঘঙচ';
let META=store.get('bc_meta',null);
let SES=store.get('bc_ses',null);
let WB=null;          // ভুলের খাতার সারাংশ
let R=null;           // চলমান চর্চা
let T=null;           // চলমান স্যারের টেস্ট
let tickTimer=null;

const ERR={
  code:'এই কোডে কোনো চলমান টেস্ট পাওয়া যায়নি। কোডটা আবার দেখে লেখো।',
  over:'এই টেস্টের সময় শেষ হয়ে গেছে।',
  need_both:'নাম ও রোল দুটোই লিখতে হবে।', need_one:'নাম অথবা রোল — অন্তত একটি লেখো।',
  roll_done:'এই রোল দিয়ে এই টেস্ট আগেই জমা হয়েছে। ভুল মনে হলে স্যারকে জানাও।',
  roll_busy:'এই রোল দিয়ে অন্য একটি ফোনে টেস্ট চলছে। ভুল মনে হলে স্যারকে জানাও।',
  no_questions:'টেস্টে প্রশ্ন পাওয়া যায়নি — স্যারকে জানাও।',
  class:'শ্রেণি বাছাই করো।', group:'বিভাগ বাছাই করো।', roll:'রোল লেখো।', name:'নাম লেখো।',
  pin:'পিন হবে ৪ অঙ্কের।', dob:'জন্মতারিখ মেলেনি।', exists:'এই শ্রেণি-বিভাগ-রোলে আগেই অ্যাকাউন্ট খোলা হয়েছে। লগইন করো। অন্য কেউ খুলে থাকলে স্যারকে জানাও।',
  not_found:'এই শ্রেণি-বিভাগ-রোলে কোনো অ্যাকাউন্ট নেই। আগে অ্যাকাউন্ট খোলো।', locked:'অনেকবার ভুল হয়েছে। ১০ মিনিট পর আবার চেষ্টা করো।',
  batch:'শ্রেণির তথ্য পাওয়া যায়নি — স্যারকে জানাও।', old:'পুরোনো পিন ভুল।', session:'আবার লগইন করো।',
  device:'ফোনের তথ্য পড়া যাচ্ছে না। পাতাটি আবার খোলো।',
  in_test:'তোমার একটি টেস্ট চলছে। টেস্ট শেষ না হওয়া পর্যন্ত চর্চা বন্ধ থাকবে।',
  network:'ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না। সংযোগ দেখে আবার চেষ্টা করো।',
  server:'সার্ভার এখন ব্যস্ত। কয়েক সেকেন্ড পর আবার চেষ্টা করো।',
  config:'অ্যাপটি এখনো পুরোপুরি চালু হয়নি। স্যারকে জানাও।',
  reg_closed:'এখন নতুন অ্যাকাউন্ট খোলা বন্ধ আছে। স্যারকে জানাও।',
  not_in_roster:'এই শ্রেণি-বিভাগ-রোল শিক্ষার্থী তালিকায় নেই। রোল ঠিক আছে কি না দেখো, না হলে স্যারকে জানাও।',
  disabled:'তোমার অ্যাকাউন্ট এখন স্থগিত আছে। স্যারের সঙ্গে যোগাযোগ করো।',
  maintenance:'অ্যাপটি এখন সাময়িকভাবে বন্ধ আছে। একটু পরে আবার চেষ্টা করো।', too_many:'অনেকগুলো রিপোর্ট পাঠানো হয়েছে। পরে আবার চেষ্টা করো।'
};
const errMsg=e=>{ if(!e) return 'কিছু একটা সমস্যা হয়েছে।'; if(typeof e==='string') return ERR[e]||e; return ERR[e.code]||ERR[e.error]||('সমস্যা: '+(e.message||'অজানা')); };
const loading=(t)=>{ $view.innerHTML=`<div class="center" style="padding:40px"><span class="spin"></span>${t?`<p>${esc(t)}</p>`:''}</div>`; };
const failBox=(e,back)=>{ $view.innerHTML=`<div class="card"><p>${esc(errMsg(e))}</p><a class="btn" href="${back||'#/'}">ফিরে যাও</a></div>`; };
const para=s=>sentence(s).replace(/\n/g,'<br>');
const $=id=>document.getElementById(id);

// ───── সেশন ─────
function setSes(s){ SES=s; if(s) store.set('bc_ses',s); else { store.del('bc_ses'); WB=null; } renderHeader(); }
const tok=()=>SES&&SES.token||null;
async function call(fn,args,opts){
  const r=await rpcRetry(fn,args,opts);
  if(r&&r.ok===false&&r.error==='session'&&SES){ setSes(null); toast('আবার লগইন করো।','err'); }
  return r;
}
function renderHeader(){
  const a=$('acct'); if(!a) return;
  a.textContent=SES&&SES.me?(SES.me.is_teacher?'👤 শিক্ষক':'👤 '+SES.me.name):'লগইন';
  const b=$('wbn'); const n=WB?WB.total:0;
  if(b){ b.hidden=!n; b.textContent=toBn(n>99?'৯৯+':n); }
}
async function refreshWB(){
  if(!SES){ WB=null; renderHeader(); return null; }
  try{ const r=await call('wb_summary',{p_token:tok()}); if(r&&r.ok){ WB={chapters:r.chapters,mastered:r.mastered,total:r.chapters.reduce((a,c)=>a+c.n,0),by:{}}; r.chapters.forEach(c=>WB.by[c.chapter]=c.n); } }catch(e){}
  renderHeader(); return WB;
}
const activity=()=>R&&!R.done?('চর্চা: '+R.cfg.label):T?'স্যারের টেস্ট':null;
setInterval(()=>{ if(SES&&document.visibilityState==='visible') rpc('st_ping',{p_token:tok(),p_activity:activity()}).catch(()=>{}); },60000);

// ───── অধ্যায় ও সিলেবাস ─────
async function ensureMeta(force){
  if(META&&!force&&META._at&&Date.now()-META._at<10*60*1000) return META;
  try{ const r=await rpcRetry('app_meta',{},{tries:3}); if(r&&r.chapters){ r._at=Date.now(); META=r; store.set('bc_meta',r); applyMeta(); } }
  catch(e){ if(!META) throw e; }
  return META;
}
function applyMeta(){ if(!META) return; if(META.app_name){ $('appname').textContent=META.app_name; document.title=META.app_name; } if(META.college) $('college').textContent=META.college; }
const chap=id=>META&&META.chapters.find(c=>c.id===id);
const qCount=c=>Object.values(c.counts||{}).reduce((a,b)=>a+b,0);
const scope=()=>{ const s=store.get('bc_scope',{exam:'half',cum:true}); const a=(typeof allowedExams==='function'&&META)?allowedExams():null; if(a&&!a.includes(s.exam)) s.exam=a[a.length-1]; return s; };
const inScope=(c,sc)=>sc.cum?EXO[c.exam]<=EXO[sc.exam]:c.exam===sc.exam;
const allowedExams=()=>{ const me=SES&&SES.me, m=META&&META.class_exams; if(!me||me.is_teacher||!m||!Array.isArray(m[me.class])||!m[me.class].length) return EXAMS.map(e=>e[0]); return m[me.class]; };
const visCh=()=>{ const a=allowedExams(); return META.chapters.filter(c=>a.includes(c.exam)); };
const chaptersOf=(paper,sc)=>visCh().filter(c=>c.paper===paper&&(!sc||inScope(c,sc)));
function typeLabel(k){ const [kind,style]=k.split(':'); return kind==='mcq'?(STYLES[style]||style):(KINDS[kind]||kind); }
const typeSort=(a,b)=>{ const x=TYPE_ORDER.indexOf(a), y=TYPE_ORDER.indexOf(b); return (x<0?99:x)-(y<0?99:y); };
function scopeHTML(sc){
  return `<div class="chips" id="scx">${EXAMS.filter(e=>!META||allowedExams().includes(e[0])).map(([v,t])=>`<button class="chip ${sc.exam===v?'on':''}" data-v="${v}">${t}</button>`).join('')}</div>
  <div class="chips" id="scc" style="margin-top:8px"><button class="chip ${sc.cum?'on':''}" data-v="1">আগের অংশসহ পুরো সিলেবাস</button><button class="chip ${!sc.cum?'on':''}" data-v="0">শুধু এই পরীক্ষার নতুন অংশ</button></div>
  <p class="small muted" style="margin:8px 0 0">${sc.cum?(sc.exam==='half'?'অর্ধবার্ষিক পরীক্ষার অধ্যায়গুলো।':sc.exam==='annual'?'বার্ষিক = অর্ধবার্ষিক + বার্ষিকের অধ্যায়।':'নির্বাচনি = তিন পরীক্ষার সব অধ্যায়।'):'আগের পরীক্ষার অধ্যায় বাদ দিয়ে শুধু '+EXN[sc.exam]+' পরীক্ষার নতুন অধ্যায়।'}</p>`;
}
function bindScope(onChange){
  const cur=scope();
  chipGroup('scx',v=>{ cur.exam=v; store.set('bc_scope',cur); onChange(cur); });
  chipGroup('scc',v=>{ cur.cum=v==='1'; store.set('bc_scope',cur); onChange(cur); });
}
function chipGroup(id,onChange){
  const el=$(id); if(!el) return;
  el.addEventListener('click',e=>{ const b=e.target.closest('.chip'); if(!b||b.disabled) return; el.querySelectorAll('.chip').forEach(c=>c.classList.remove('on')); b.classList.add('on'); onChange&&onChange(b.dataset.v); });
}
function chipMulti(id,onChange){
  const el=$(id); if(!el) return;
  el.addEventListener('click',e=>{ const b=e.target.closest('.chip'); if(!b||b.disabled) return; b.classList.toggle('on'); onChange&&onChange(); });
}
const chipVal=id=>{ const b=document.querySelector('#'+id+' .chip.on'); return b?b.dataset.v:null; };
const chipVals=id=>Array.from(document.querySelectorAll('#'+id+' .chip.on')).map(b=>b.dataset.v);

// ───── রাউটিং ─────
function setNav(r){ document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('on',a.dataset.r===r)); }
function lock(on){ document.body.classList.toggle('locked',!!on); }
function stopTick(){ if(tickTimer){ clearInterval(tickTimer); tickTimer=null; } }
function startTick(fn){ stopTick(); tickTimer=setInterval(fn,250); fn(); }
async function route(){
  const h=(location.hash||'#/').slice(2); const parts=h.split('/');
  if(T&&T.state==='running'&&h!=='test/run'){ location.hash='#/test/run'; toast('টেস্ট চলাকালীন অন্য পাতায় যাওয়া যাবে না।','err'); return; }
  stopTick();
  if(R&&parts[0]!=='run') R=null;
  window.scrollTo(0,0); lock(false);
  if(!cfg().ok){ $view.innerHTML='<div class="card"><h2>অ্যাপ এখনো চালু হয়নি</h2><p>'+esc(ERR.config)+'</p></div>'; return; }
  if(parts[0]==='teacher') return teacherEntry(parts[1]);
  const needMeta=['','p1','p2','ch','build','model','wb','progress'].includes(parts[0]);
  if(needMeta&&!META){ loading(); try{ await ensureMeta(); }catch(e){ return failBox(e); } }
  else if(needMeta) ensureMeta().catch(()=>{});
  if(META&&META.maintenance&&!(SES&&SES.me&&SES.me.is_teacher)&&!['test','mytests'].includes(parts[0])){
    setNav(''); $view.innerHTML=`<div class="card" style="text-align:center;padding:28px 16px"><div style="font-size:42px">🛠️</div><h2 style="margin:8px 0">অ্যাপটি সাময়িকভাবে বন্ধ</h2><p>${esc(META.maint_msg||'কাজ চলছে। একটু পরে আবার এসো।')}</p><p class="small muted">স্যারের টেস্টে অংশ নেওয়া যাবে।</p><a class="btn" href="#/test">🔑 স্যারের টেস্ট</a></div>`;
    if(!needMeta) ensureMeta(true).catch(()=>{}); return; }
  setNav(['wb','progress','test'].includes(parts[0])?parts[0]:parts[0]==='mytests'?'test':'');
  switch(parts[0]){
    case '': return viewHome();
    case 'p1': return viewPaper(1);
    case 'p2': return viewPaper(2);
    case 'ch': return viewChapter(decodeURIComponent(parts[1]||''));
    case 'build': return viewBuild();
    case 'model': return viewModel();
    case 'run': return viewRun();
    case 'wb': return parts[1]?viewWBChapter(decodeURIComponent(parts[1])):viewWB();
    case 'progress': return viewProgress();
    case 'learn': return parts[1]?viewLesson(decodeURIComponent(parts[1])):viewLearn();
    case 'lrn': return viewLrn(decodeURIComponent(parts[1]||''),parts[2]?decodeURIComponent(parts[2]):null);
    case 'login': return viewLogin();
    case 'register': return viewRegister();
    case 'reset': return viewReset();
    case 'me': return viewMe();
    case 'test': return parts[1]==='run'?viewTestRun():viewTestJoin();
    case 'mytests': return parts[1]?viewMyResult(parts[1]):viewMyTests();
    default: location.hash='#/';
  }
}
window.addEventListener('hashchange',route);

async function teacherEntry(t){
  loading();
  try{
    const r=await rpcRetry('st_me',{p_token:t});
    if(r&&r.ok){ setSes({token:t,me:r.me}); toast('শিক্ষকের নিজের চর্চা — এর হিসাব ক্লাসের হিসাবে যোগ হবে না।','ok'); }
    else toast('লিংকটি আর কাজ করছে না। শিক্ষক প্যানেল থেকে আবার খোলো।','err');
  }catch(e){ toast(errMsg(e),'err'); }
  history.replaceState(null,'',location.pathname+location.search+'#/');
  route();
}

// ───── প্রথম পাতা ─────
function viewHome(){
  const act=store.get('ss_active',null);
  const me=SES&&SES.me;
  $view.innerHTML=`
  ${META&&META.notice?`<div class="card" style="border-color:var(--acc);background:var(--acc-soft)"><b>📢 নোটিশ</b><div style="margin-top:4px;white-space:pre-line">${esc(META.notice)}</div></div>`:''}
  ${act?`<a class="tile" href="#/test/run" style="border-color:var(--acc);background:var(--acc-soft)"><div class="ic" style="background:#fff">⏳</div><div><h3>তোমার টেস্ট চলছে</h3><p>${esc(act.title||'')} — ফিরে যেতে চাপো</p></div></a>`:''}
  ${me?`<div class="card" style="padding:12px 16px"><div class="row" style="justify-content:space-between"><div><b>${esc(me.name)}</b><div class="small muted">${me.is_teacher?'শিক্ষকের নিজের চর্চা':esc(me.class+' · '+me.grp+' · রোল '+toBn(me.roll))}</div></div>
    <a class="btn sm" href="#/wb" id="hwb">📕 ভুলের খাতা</a></div></div>`
  :`<div class="card"><b>নিজের অ্যাকাউন্ট খোলো</b><p class="small muted" style="margin:4px 0 10px">অ্যাকাউন্ট থাকলে তোমার ভুলগুলো অধ্যায় ধরে “ভুলের খাতা”য় জমা থাকবে, আর কোন অধ্যায়ে কতটা এগোলে তা দেখতে পাবে। অ্যাকাউন্ট ছাড়াও চর্চা করা যায়।</p>
    <div class="row"><a class="btn primary" href="#/register">অ্যাকাউন্ট খোলো</a><a class="btn" href="#/login">লগইন</a></div></div>`}
  <a class="tile" href="#/p1"><div class="ic" style="background:var(--pri-soft)">📘</div><div><h3>বাংলা প্রথম পত্র</h3><p>গদ্য, কবিতা, উপন্যাস ও নাটক — বহুনির্বাচনি, জ্ঞানমূলক, অনুধাবন</p></div></a>
  <a class="tile" href="#/p2"><div class="ic" style="background:#fff7ed">📗</div><div><h3>বাংলা দ্বিতীয় পত্র</h3><p>ব্যাকরণ — সমাস, প্রত্যয়, শব্দশ্রেণি, বানান, অপপ্রয়োগ…</p></div></a>
  <a class="tile" href="#/model"><div class="ic" style="background:var(--blue-soft)">📝</div><div><h3>মডেল টেস্ট</h3><p>পরীক্ষার সিলেবাস ধরে বোর্ডের অনুপাতে প্রশ্ন</p></div></a>
  <a class="tile" href="#/build"><div class="ic" style="background:#f3f4f6">🧩</div><div><h3>নিজের মতো টেস্ট</h3><p>অধ্যায়, প্রশ্নের ধরন, সংখ্যা আর সময় তুমি বেছে নাও</p></div></a>
  <a class="tile" href="#/test"><div class="ic" style="background:var(--acc-soft)">🔑</div><div><h3>স্যারের টেস্ট</h3><p>বোর্ডে লেখা কোড দিয়ে ঢোকো</p></div></a>`;
  if(me) refreshWB().then(w=>{ const b=$('hwb'); if(b&&w&&w.total) b.textContent='📕 ভুলের খাতা ('+toBn(w.total)+')'; });
}

// ───── পত্র ও অধ্যায় ─────
function viewPaper(paper){
  const sc=scope();
  $view.innerHTML=`<h2 class="h2">বাংলা ${paper===1?'প্রথম':'দ্বিতীয়'} পত্র</h2>
  <div class="card"><div class="lab" style="margin-bottom:6px">কোন পরীক্ষার প্রস্তুতি নিচ্ছ?</div>${scopeHTML(sc)}
  <button class="btn primary block" id="mix" style="margin-top:12px">এই সিলেবাসে মিশ্র টেস্ট দাও</button></div>
  <div id="chl"></div>`;
  const draw=s=>{
    const list=chaptersOf(paper,s);
    const parts=paper===1?['gadya','kobita','upanyas','natok']:['byakoron'];
    let h='';
    parts.forEach(p=>{ const cs=list.filter(c=>c.part===p); if(!cs.length) return;
      if(paper===1) h+=`<div class="h3">${PARTS[p]}</div>`;
      h+=cs.map(c=>{ const n=qCount(c), w=WB&&WB.by[c.id];
        return `<a class="tile ${n?'':'dim'}" href="#/ch/${encodeURIComponent(c.id)}"><div><h3>${esc(c.name)}</h3><p>${c.author?esc(c.author)+' · ':''}${n?toBn(n)+'টি প্রশ্ন':'প্রশ্ন যোগ হচ্ছে'}</p></div>
        <div class="rt">${s.cum&&c.exam!==s.exam?`<span class="tag">${EXN[c.exam]}</span>`:''}${w?`<div><span class="tag r">ভুল ${toBn(w)}</span></div>`:''}</div></a>`; }).join('');
    });
    $('chl').innerHTML=h||'<p class="muted">এই বাছাইয়ে কোনো অধ্যায় নেই।</p>';
  };
  draw(sc);
  bindScope(()=>viewPaper(paper));
  $('mix').onclick=()=>{
    const s=scope(); const ids=chaptersOf(paper,s).filter(c=>qCount(c)).map(c=>c.id);
    if(!ids.length){ toast('এই সিলেবাসে এখনো প্রশ্ন যোগ হয়নি।','err'); return; }
    store.set('bc_build',Object.assign(buildDefaults(),{chapters:ids,types:paper===1?['mcq:general','mcq:multi','mcq:stim']:[],alloc:paper===1?'weight':'equal'}));
    location.hash='#/build';
  };
  if(SES&&!WB) refreshWB().then(()=>{ if(location.hash==='#/p'+paper) draw(scope()); });
}

function viewChapter(id){
  const c=chap(id); if(!c){ location.hash='#/'; return; }
  const keys=Object.keys(c.counts||{}).sort(typeSort);
  const total=qCount(c);
  const w=WB&&WB.by[id];
  $view.innerHTML=`<a href="#/p${c.paper}" class="small">← বাংলা ${c.paper===1?'প্রথম':'দ্বিতীয়'} পত্র</a>
  <h2 class="h2" style="margin-top:6px">${esc(c.name)}</h2>
  <p class="muted small" style="margin:-4px 0 6px">${c.author?esc(c.author)+' · ':''}${PARTS[c.part]} · <span class="tag">${EXN[c.exam]} পরীক্ষা</span></p>
  ${id!=='b_shobdo'&&(META.learn||[]).includes(id)?`<a class="tile" href="#/lrn/${encodeURIComponent(id)}"><div class="ic" style="background:var(--pri-soft)">📖</div><div><h3>শিখি</h3><p>নিয়ম, উদাহরণ আর বোর্ডের ফাঁদ — ধাপে ধাপে, প্রতিটির শেষে অনুশীলন</p></div><div class="rt">›</div></a>`:''}
  ${id==='b_shobdo'?`<a class="tile" href="#/learn"><div class="ic" style="background:var(--pri-soft)">📖</div><div><h3>শিখি</h3><p>আটটি শব্দশ্রেণির সংজ্ঞা, উপশ্রেণি, উদাহরণ আর বোর্ডের ফাঁদ</p></div></a>`:''}
  <div id="wbc">${w?`<a class="tile" href="#/wb/${encodeURIComponent(id)}" style="border-color:#f3c4c4"><div class="ic" style="background:var(--bad-soft)">📕</div><div><h3>এই অধ্যায়ে তোমার ভুল ${toBn(w)}টি</h3><p>উত্তর দেখো বা শুধু ভুলগুলো আবার দাও</p></div></a>`:''}</div>
  ${total?`<div class="card"><b>অনুশীলন</b><p class="small muted" style="margin:2px 0 8px">প্রতিটি উত্তরের সঙ্গে সঙ্গে ঠিক-ভুল আর ব্যাখ্যা দেখবে। একবারে ১০টি করে প্রশ্ন আসবে; আগে না-দেখা প্রশ্ন আগে।</p>
    ${keys.map(k=>`<button class="tile" data-k="${esc(k)}" style="margin:8px 0;padding:11px 14px"><div><h3 style="font-size:17px">${esc(typeLabel(k))}</h3><p>${toBn(c.counts[k])}টি ${k.startsWith('card')?'কার্ড':'প্রশ্ন'}</p></div><div class="rt">▶</div></button>`).join('')}
    ${keys.length>1?`<button class="btn primary block" data-k="" style="margin-top:6px">সব ধরন মিলিয়ে ১০টি</button>`:''}
    <label class="row small" style="margin-top:10px;gap:8px"><input type="checkbox" id="bo" style="width:20px;height:20px"> শুধু বোর্ড প্রশ্ন</label></div>
  <a class="btn block" href="#/build" id="cb">🧩 এই অধ্যায় দিয়ে নিজের মতো টেস্ট</a>`
  :`<div class="note">এই অধ্যায়ের প্রশ্ন শিগগিরই যোগ হবে।</div>`}`;
  $view.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{
    const k=b.dataset.k;
    const spec={chapters:[id],n:10,board_only:$('bo').checked};
    if(k) spec.types=[k]; else spec.types=keys.filter(x=>!x.startsWith('card'));
    startRun({label:c.name+(k?' · '+typeLabel(k):''),spec,instant:true,kind:'practice',back:'#/ch/'+encodeURIComponent(id)});
  });
  const cb=$('cb'); if(cb) cb.onclick=()=>store.set('bc_build',Object.assign(buildDefaults(),{chapters:[id]}));
  if(SES&&!WB) refreshWB().then(()=>{ const n=WB&&WB.by[id]; if(n&&$('wbc')) viewChapter(id); });
}

// ───── নিজের মতো টেস্ট ─────
const buildDefaults=()=>({chapters:[],types:[],n:20,timeMin:0,instant:false,board:false,alloc:'weight'});
function viewBuild(){
  const B=Object.assign(buildDefaults(),store.get('bc_build',{}));
  const sc=scope();
  let h=`<h2 class="h2">নিজের মতো টেস্ট</h2>
  <div class="card"><b>১. অধ্যায় বাছাই</b> <span class="small muted" id="chn"></span>
    <div style="margin-top:8px">${scopeHTML(sc)}</div>
    <div class="row" style="margin-top:10px"><button class="btn sm" id="s1">১ম পত্রের অধ্যায়</button><button class="btn sm" id="s2">২য় পত্রের অধ্যায়</button><button class="btn sm ghost" id="s0">সব খালি</button></div>
    <div id="chs" style="margin-top:8px">`;
  [1,2].forEach(p=>{
    h+=`<div class="h3">বাংলা ${p===1?'প্রথম':'দ্বিতীয়'} পত্র</div>`;
    visCh().filter(c=>c.paper===p).forEach(c=>{ const n=qCount(c);
      h+=`<label class="chk"><input type="checkbox" value="${esc(c.id)}" ${B.chapters.includes(c.id)?'checked':''} ${n?'':'disabled'}><span>${esc(c.name)}</span><span class="n">${EXN[c.exam]} · ${n?toBn(n):'—'}</span></label>`; });
  });
  h+=`</div></div>
  <div class="card" id="bsubc" style="display:none"><b>উপবিভাগ বাছাই</b> <span class="small muted">(ঐচ্ছিক — কিছু না বাছলে পুরো অধ্যায়)</span><p class="small muted" style="margin:4px 0 0">যেটুকু পড়েছ শুধু সেটুকু থেকে প্রশ্ন নিতে চাইলে বাছাই করো।</p><div class="chips" id="bsub" style="margin-top:8px"></div></div>
  <div class="card"><b>২. প্রশ্নের ধরন</b> <span class="small muted">(কিছু না বাছলে সব ধরন)</span><div class="chips" id="bt" style="margin-top:8px"></div></div>
  <div class="card"><b>৩. প্রশ্নসংখ্যা ও সময়</b>
    <label class="f">কয়টি প্রশ্ন</label><div class="row"><div class="chips" id="bn">${[10,20,30,50].map(n=>`<button class="chip ${B.n===n?'on':''}" data-v="${n}">${toBn(n)}</button>`).join('')}</div><input class="in num" id="bnn" inputmode="numeric" value="${toBn(B.n)}" aria-label="প্রশ্নসংখ্যা"></div>
    <label class="f">সময় (মিনিট)</label><div class="row"><div class="chips" id="bm">${[[0,'সময় ছাড়া'],[10,'১০'],[20,'২০'],[30,'৩০']].map(([v,t])=>`<button class="chip ${B.timeMin===v?'on':''}" data-v="${v}">${t}</button>`).join('')}</div><input class="in num" id="bmm" inputmode="numeric" value="${B.timeMin?toBn(B.timeMin):''}" placeholder="অন্য" aria-label="সময়"></div>
    <label class="f">ফল কখন দেখবে</label><div class="chips" id="bi"><button class="chip ${!B.instant?'on':''}" data-v="0">পরীক্ষার মতো — শেষে একসঙ্গে</button><button class="chip ${B.instant?'on':''}" data-v="1">প্রতি প্রশ্নের পরেই</button></div>
    <label class="f">অধ্যায়ের মধ্যে প্রশ্ন ভাগ</label><div class="chips" id="ba"><button class="chip ${B.alloc!=='equal'?'on':''}" data-v="weight">বোর্ডের গুরুত্ব অনুযায়ী</button><button class="chip ${B.alloc==='equal'?'on':''}" data-v="equal">সব অধ্যায়ে সমান</button></div>
    <label class="row small" style="margin-top:12px;gap:8px"><input type="checkbox" id="bb" ${B.board?'checked':''} style="width:20px;height:20px"> শুধু বোর্ড প্রশ্ন</label>
    <button class="btn primary block" id="go" style="margin-top:16px">শুরু করো</button>
  </div>`;
  $view.innerHTML=h;
  const boxes=()=>Array.from($view.querySelectorAll('#chs input[type=checkbox]'));
  const sel=()=>boxes().filter(b=>b.checked).map(b=>b.value);
  const drawTypes=()=>{
    const ids=sel(); $('chn').textContent=ids.length?'('+toBn(ids.length)+'টি বাছাই)':'';
    const keys=new Set(); ids.forEach(id=>{ const c=chap(id); Object.keys(c.counts||{}).forEach(k=>{ if(!k.startsWith('card')) keys.add(k); }); });
    const cur=new Set(chipVals('bt').length?chipVals('bt'):B.types);
    $('bt').innerHTML=Array.from(keys).sort(typeSort).map(k=>`<button class="chip ${cur.has(k)?'on':''}" data-v="${esc(k)}">${esc(typeLabel(k))}</button>`).join('')||'<span class="small muted">আগে অধ্যায় বাছাই করো</span>';
  };
  const drawSub=async()=>{ const ids=sel(), box=$('bsubc');
    if(ids.length!==1||!(META.learn||[]).includes(ids[0])){ box.style.display='none'; $('bsub').innerHTML=''; return; }
    const ch=ids[0]; let list=LCACHE[ch]; if(!list){ try{ list=await call('lessons_get',{p_chapter:ch}); LCACHE[ch]=Array.isArray(list)?list:[]; list=LCACHE[ch]; }catch(e){ list=[]; } }
    if(sel().length!==1||sel()[0]!==ch) return;
    const hasF=l=>l.practice&&['ans','kw','cats'].some(k=>Array.isArray(l.practice[k])&&l.practice[k].length); const subs=list.filter(hasF);
    if(!subs.length){ box.style.display='none'; return; }
    const cur=new Set((B.subs&&B.subs[ch])||[]);
    $('bsub').innerHTML=subs.map(l=>`<button class="chip ${cur.has(l.id)?'on':''}" data-v="${esc(l.id)}">${esc(l.title)}</button>`).join(''); box.style.display=''; };
  const subAns=()=>{ const ids=sel(); if(ids.length!==1||$('bsubc').style.display==='none') return null; const ch=ids[0], v=chipVals('bsub'); if(!v.length) return null;
    const U={ans:new Set(),kw:new Set(),cats:new Set()}; (LCACHE[ch]||[]).filter(l=>v.includes(l.id)).forEach(l=>['ans','kw','cats'].forEach(k=>(l.practice[k]||[]).forEach(a=>U[k].add(a)))); return {ch,ids:v,ans:[...U.ans],kw:[...U.kw],cats:[...U.cats]}; };
  chipMulti('bsub');
  $('chs').addEventListener('change',drawSub); drawSub();
  $('chs').addEventListener('change',drawTypes);
  chipMulti('bt');
  const fill=p=>{ const s=scope(); boxes().forEach(b=>{ const c=chap(b.value); if(c.paper===p&&!b.disabled) b.checked=inScope(c,s); }); drawTypes(); };
  $('s1').onclick=()=>fill(1); $('s2').onclick=()=>fill(2);
  $('s0').onclick=()=>{ boxes().forEach(b=>b.checked=false); drawTypes(); };
  bindScope(()=>{});
  chipGroup('bn',v=>{ $('bnn').value=toBn(v); }); chipGroup('bm',v=>{ $('bmm').value=+v?toBn(v):''; }); chipGroup('bi'); chipGroup('ba');
  $('bnn').oninput=()=>$view.querySelectorAll('#bn .chip').forEach(c=>c.classList.remove('on'));
  $('bmm').oninput=()=>$view.querySelectorAll('#bm .chip').forEach(c=>c.classList.remove('on'));
  drawTypes();
  $('go').onclick=()=>{
    const ids=sel();
    if(!ids.length){ toast('অন্তত একটি অধ্যায় বাছাই করো।','err'); return; }
    const n=Math.min(100,Math.max(1,parseInt(toEn($('bnn').value),10)||20));
    const tm=Math.min(300,Math.max(0,parseInt(toEn($('bmm').value),10)||0));
    const sa=subAns(); const subs=Object.assign({},B.subs||{}); if(ids.length===1&&$('bsubc').style.display!=='none') subs[ids[0]]=sa?sa.ids:[];
    const S={chapters:ids,types:chipVals('bt'),n,timeMin:tm,instant:chipVal('bi')==='1',board:$('bb').checked,alloc:chipVal('ba')||'weight',subs};
    store.set('bc_build',S);
    let label=ids.length===1?chap(ids[0]).name:'নিজের মতো টেস্ট';
    if(sa){ const t=(LCACHE[sa.ch]||[]).filter(l=>sa.ids.includes(l.id)).map(l=>l.title.replace(/\s*সমাস$/,'').replace(/^.*?:\s*/,'')); label+=' — '+t.join(', '); }
    startRun({label,spec:{chapters:ids,types:S.types,n,board_only:S.board,alloc:S.alloc,ans:sa?sa.ans:[],kw:sa?sa.kw:[],cats:sa?sa.cats:[]},timeSec:tm*60,instant:S.instant,kind:'practice',back:'#/build'});
  };
}

// ───── মডেল টেস্ট ─────
const MODELS=[
  {id:'m1',icon:'📘',title:'প্রথম পত্র বহুনির্বাচনি',desc:'বোর্ড পরীক্ষার মতো ৩০টি প্রশ্ন, ৩০ মিনিট। গদ্য-কবিতা-উপন্যাস-নাটক বোর্ডের অনুপাতে।',paper:1,types:['mcq:general','mcq:multi','mcq:stim'],n:30,min:30,alloc:'weight'},
  {id:'m2',icon:'💡',title:'প্রথম পত্র জ্ঞানমূলক',desc:'সৃজনশীলের ‘ক’ অংশ — বহুনির্বাচনি আকারে।',paper:1,types:['mcq:gyan'],n:20,min:10,alloc:'weight'},
  {id:'m3',icon:'🧠',title:'প্রথম পত্র অনুধাবন',desc:'সৃজনশীলের ‘খ’ অংশ — উক্তির সঠিক ব্যাখ্যা বাছাই।',paper:1,types:['mcq:onudhabon'],n:15,min:15,alloc:'weight'},
  {id:'m4',icon:'📗',title:'দ্বিতীয় পত্র ব্যাকরণ',desc:'সিলেবাসের প্রতিটি ব্যাকরণ অধ্যায় থেকে প্রয়োগমূলক প্রশ্ন, পারিভাষিক শব্দসহ।',paper:2,types:[],n:0,min:0,alloc:'equal'}
];
function viewModel(){
  const sc=scope();
  $view.innerHTML=`<h2 class="h2">মডেল টেস্ট</h2>
  <div class="card"><div class="lab" style="margin-bottom:6px">কোন পরীক্ষার সিলেবাসে?</div>${scopeHTML(sc)}</div><div id="ml"></div>`;
  const draw=s=>{
    $('ml').innerHTML=MODELS.map(m=>{
      const chs=chaptersOf(m.paper,s);
      const avail=chs.reduce((a,c)=>a+Object.entries(c.counts||{}).filter(([k])=>m.types.length?m.types.includes(k):!k.startsWith('card')).reduce((x,[,v])=>x+v,0),0);
      let n=m.n, min=m.min;
      if(m.id==='m4'){ n=Math.max(5,chs.filter(c=>qCount(c)).length*5); min=Math.round(n*1.5); }
      const saved=store.get('bc_model_'+m.id,null); if(saved){ n=saved.n; min=saved.min; }
      return `<div class="card"><div class="row" style="gap:12px;flex-wrap:nowrap;align-items:flex-start"><div class="ic" style="font-size:26px">${m.icon}</div><div style="flex:1"><b>${esc(m.title)}</b><p class="small muted" style="margin:2px 0 6px">${esc(m.desc)}</p>
      <div class="small">${avail?`প্রশ্নব্যাংকে আছে: ${toBn(avail)}টি`:'<span style="color:var(--bad)">এই সিলেবাসে এখনো প্রশ্ন যোগ হয়নি</span>'}</div></div></div>
      <div class="row small" style="margin-top:10px;gap:6px">প্রশ্ন/নম্বর <input class="in num" data-n="${m.id}" inputmode="numeric" value="${toBn(n)}"> সময় <input class="in num" data-m="${m.id}" inputmode="numeric" value="${toBn(min)}"> মিনিট</div>
      <button class="btn primary block" data-go="${m.id}" style="margin-top:10px" ${avail?'':'disabled'}>শুরু করো</button></div>`;
    }).join('');
    $('ml').querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{
      const m=MODELS.find(x=>x.id===b.dataset.go), s=scope();
      const n=Math.min(100,Math.max(1,parseInt(toEn($view.querySelector(`[data-n="${m.id}"]`).value),10)||m.n||20));
      const min=Math.min(300,Math.max(1,parseInt(toEn($view.querySelector(`[data-m="${m.id}"]`).value),10)||m.min||30));
      store.set('bc_model_'+m.id,{n,min});
      const ids=chaptersOf(m.paper,s).filter(c=>qCount(c)).map(c=>c.id);
      startRun({label:'মডেল টেস্ট · '+m.title+' ('+EXN[s.exam]+(s.cum?'':', নতুন অংশ')+')',spec:{chapters:ids,types:m.types,n,alloc:m.alloc},timeSec:min*60,instant:false,kind:'model',back:'#/model'});
    });
  };
  draw(sc); bindScope(draw);
}

// ───── প্রশ্ন দেখানো ─────
function isAns(q,a){
  if(a==null) return false;
  switch(q.kind){
    case 'two': return !!(a[1]&&a[2]);
    case 'pick': return Array.isArray(a)&&a.length>0;
    case 'fix': return !!(a.p&&a.p.length);
    case 'card': return !!a.mark;
    default: return typeof a==='string'&&a!=='';
  }
}
const resState=(q,res)=>!res||!res.g?null:res.g.blank?'b':res.g.ok?'r':(res.g.s>0?'p':'w');
function optBtns(opts,sel,ans,attr,off,list){
  return (opts||[]).map((o,i)=>{ let cls='opt'+(list?' optl':''); if(ans!=null){ if(o===ans) cls+=' right'; else if(o===sel) cls+=' wrong'; } else if(o===sel) cls+=' sel';
    const lab=o==='আবেগ'&&!list?'আবেগ শব্দ':o;
    return `<button class="${cls}" ${attr} data-a="${esc(o)}" ${off?'disabled':''}>${list?OPT[i]+') ':''}${esc(lab)}</button>`; }).join('');
}
// q: প্রশ্ন, a: উত্তর, res: {g,key} (যাচাই হলে), x: {off, fix: বিকল্প, card: {model,explain}}
function qView(q,a,res,x){
  x=x||{};
  const off=!!res||!!x.off, key=res&&res.key||{};
  let h='';
  if(q.stem) h+=`<div class="stem"><div class="lab">উদ্দীপক</div>${para(q.stem)}</div>`;
  switch(q.kind){
    case 'identify':
      h+=`<div class="qtext">${para(q.text)}</div><div class="muted small" style="margin:-6px 0 10px">নিম্নরেখ শব্দটির ব্যাকরণিক শব্দশ্রেণি কোনটি?</div><div class="opts8">${optBtns(CLASSES,a,res?key.answer:null,'',off,false)}</div>`;
      break;
    case 'mcq':
      h+=`<div class="qtext mcq">${para(q.text)}</div>${optBtns(q.options,a,res?key.answer:null,'',off,true)}`;
      break;
    case 'two': {
      const a1=a&&a[1], a2=a&&a[2];
      h+=`<div class="qtext">${para(q.text)}</div>
      <div class="step"><div class="sh">ধাপ ১: ${esc(q.s1&&q.s1.prompt||'')}</div><div class="opts8" style="margin:6px 0">${optBtns(q.s1&&q.s1.options,a1,res?key.a1:null,'data-s="1"',off,false)}</div></div>
      <div class="step ${a1||off?'':'wait'}"><div class="sh">ধাপ ২: ${esc(q.s2&&q.s2.prompt||'')}</div>${a1||off?`<div style="margin:2px 0 6px">${optBtns(q.s2&&q.s2.options,a2,res?key.a2:null,'data-s="2"',off,true)}</div>`:'<div class="small muted" style="margin:2px 0 6px">আগে ধাপ ১-এর উত্তর দাও</div>'}</div>`;
      break; }
    case 'pick': {
      const s=Array.isArray(a)?a:[], t=new Set((key.t||[]).map(Number));
      h+=`<div class="qtext mcq">${para(q.text)}</div>${off?'':`<div class="small muted">শব্দে চাপ দিয়ে চিহ্নিত করো — যেকোনো ${toBn(q.n)}টি (${toBn(s.length)}/${toBn(q.n)})</div>`}
      <div class="para">${(q.tokens||[]).map((w,i)=>{ let c='tok'; if(res){ if(s.includes(i)) c+=t.has(i)?' right':' wrong'; else if(t.has(i)) c+=' miss'; } else if(s.includes(i)) c+=' sel';
        return `<button class="${c}" data-t="${i}" ${off?'disabled':''}>${esc(w)}</button>`; }).join(' ')}</div>`;
      if(!off&&x.instant) h+=`<button class="btn primary block" data-act="check" ${s.length?'':'disabled'}>যাচাই করো</button>`;
      break; }
    case 'fix': {
      const p=a&&a.p||[], ch=a&&a.c||{}, locked=!!(a&&a.L), E=key.e||{};
      h+=`<div class="qtext mcq">${para(q.text)}</div>`;
      h+=`<div class="para">${(q.tokens||[]).map((w,i)=>{ let c='tok'; const pk=p.includes(i);
        if(res){ if(pk) c+=E[i]?(ch[i]===E[i].c?' right':' wrong'):' wrong'; else if(E[i]) c+=' miss'; } else if(pk) c+=' sel';
        return `<button class="${c}" data-t="${i}" ${off||locked?'disabled':''}>${esc(w)}</button>`; }).join(' ')}</div>`;
      if(!locked&&!off){
        h+=`<div class="small muted">যে অংশে ভুল আছে, সেখানে চাপ দাও — সর্বোচ্চ ${toBn(q.n)}টি (${toBn(p.length)}/${toBn(q.n)})। তারপর বাছাই চূড়ান্ত করো; এরপর আর বদলানো যাবে না।</div>
        <button class="btn primary block" data-act="lock" style="margin-top:8px" ${p.length?'':'disabled'}>বাছাই চূড়ান্ত করো → শুদ্ধ রূপ বাছাই</button>`;
      } else if(!res){
        const opts=x.fix;
        if(!opts) h+='<div class="center"><span class="spin"></span></div>';
        else h+=`<div class="small muted">প্রতিটি চিহ্নিত অংশের শুদ্ধ রূপ বাছাই করো:</div>`+opts.map(o=>`<div class="fixrow"><span class="w">${esc(o.w)}</span> →<div class="opts">${o.o.map(v=>`<button class="opt ${ch[o.i]===v?'sel':''}" data-f="${o.i}" data-a="${esc(v)}" ${off?'disabled':''}>${esc(v)}</button>`).join('')}</div></div>`).join('');
        if(opts&&!off&&x.instant) h+=`<button class="btn primary block" data-act="check" style="margin-top:6px">যাচাই করো</button>`;
      }
      break; }
    case 'card': {
      const cd=x.card||{};
      h+=`<div class="qtext mcq">${para(q.text)}</div><div class="small muted">খাতায় বা মনে মনে উত্তরটি গুছিয়ে নাও, তারপর নমুনা উত্তরের সঙ্গে মিলিয়ে দেখো।</div>`;
      if(!cd.model) h+=`<button class="btn primary block" data-act="show" style="margin-top:10px">নমুনা উত্তর দেখো</button>`;
      else{
        h+=`<div class="lab" style="margin-top:10px">নমুনা উত্তর</div><div class="model">${esc(cd.model)}</div>${cd.explain?`<div class="small muted">${esc(cd.explain)}</div>`:''}
        <div class="lab" style="margin-top:8px">তুমি কতটা পেরেছিলে?</div><div class="row" style="margin-top:4px">${[['ok','✅ পেরেছি'],['part','🟡 আংশিক'],['no','❌ পারিনি']].map(([m,t])=>`<button class="btn sm ${a&&a.mark===m?'primary':''}" data-m="${m}" ${a&&a.mark?'disabled':''}>${t}</button>`).join('')}</div>
        ${a&&a.mark&&a.mark!=='ok'?'<p class="small muted">এটি ভুলের খাতায় রাখা হলো — পরে আবার চেষ্টা করো।</p>':''}`;
      }
      break; }
  }
  if(res&&res.g) h+=fbHTML(q,a,res);
  return h;
}
function fbHTML(q,a,res){
  const g=res.g, k=res.key||{}, st=resState(q,res);
  const multi=g.m>1;
  let h=`<div class="fb ${st==='r'?'okbox':st==='p'?'partbox':'badbox'}"><b>${st==='r'?'✅ ঠিক হয়েছে!':st==='b'?'উত্তর দাওনি।':st==='p'?'🟡 আংশিক ঠিক।':'❌ হয়নি।'}</b>${multi?` প্রাপ্ত: <b>${toBn(g.s)}/${toBn(g.m)}</b>`:''}`;
  if(q.kind==='mcq'||q.kind==='identify') h+=` সঠিক উত্তর: <b>${esc(k.answer==='আবেগ'?'আবেগ শব্দ':k.answer||'')}</b>${k.sub?` <span class="small">· ${esc(k.sub)}</span>`:''}`;
  if(q.kind==='two'){ const d=g.d||{}; h+=`<div style="margin-top:4px">ধাপ ১: <b>${esc(k.a1||'')}</b> ${d.s1?'✓':'✗'} · ধাপ ২: <b>${esc(k.a2||'')}</b> ${d.s2?'✓':'✗'}</div>`; }
  if(q.kind==='pick'&&k.t) h+=`<div style="margin-top:4px">সঠিক শব্দ: <b>${k.t.map(i=>esc(q.tokens[i])).join(', ')}</b></div>`;
  if(q.kind==='fix'&&k.e){
    const ch=a&&a.c||{}, p=a&&a.p||[];
    h+=`<div style="margin-top:6px">${Object.keys(k.e).map(i=>{ const e=k.e[i], got=p.includes(+i)&&ch[i]===e.c;
      return `<div>${got?'✓':'✗'} <s>${esc(q.tokens[i])}</s> → <b>${esc(e.c)}</b>${e.t?` <span class="small muted">(${esc(e.t)})</span>`:''}</div>`; }).join('')}</div>`;
    const extra=p.filter(i=>!k.e[i]); if(extra.length) h+=`<div class="small" style="margin-top:4px">যেখানে ভুল ছিল না কিন্তু চিহ্নিত করেছ: ${extra.map(i=>esc(q.tokens[i])).join(', ')}</div>`;
    if(k.full) h+=`<div class="lab" style="margin-top:8px">শুদ্ধ অনুচ্ছেদ</div><div class="model" style="background:#fff">${esc(k.full)}</div>`;
  }
  if(k.explain) h+=`<div class="ex">${esc(k.explain)}</div>`;
  return h+`</div><button class="rep" data-act="report">⚑ প্রশ্নে বা উত্তরে ভুল মনে হলে জানাও</button>`;
}
function reportQ(qid){
  const wrap=document.createElement('div'); wrap.className='modal-wrap';
  wrap.innerHTML='<div class="modal"><h3>প্রশ্নে সমস্যা জানাও</h3><p class="small muted">কী ভুল মনে হচ্ছে লেখো। স্যার দেখে ঠিক করবেন।</p><textarea class="in" rows="3" maxlength="300" id="rpn"></textarea><div class="modal-actions"><button class="btn ghost" data-v="0">বাদ দাও</button><button class="btn primary" data-v="1">পাঠাও</button></div></div>';
  document.body.appendChild(wrap);
  wrap.addEventListener('click',async e=>{ const b=e.target.closest('[data-v]'); if(!b&&e.target!==wrap) return;
    const note=wrap.querySelector('#rpn').value.trim(); wrap.remove();
    if(b&&b.dataset.v==='1'){ try{ const r=await call('q_report',{p:{s:tok(),q:qid,note}}); if(r.ok) toast('ধন্যবাদ, স্যারের কাছে পৌঁছেছে।','ok'); else toast(errMsg(r.error),'err'); }catch(err){ toast(errMsg(err),'err'); } }
  });
  wrap.querySelector('#rpn').focus();
}

// ───── চর্চা চালানো ─────
async function startRun(c){
  loading('প্রশ্ন আনা হচ্ছে…');
  try{
    const p=Object.assign({s:tok(),d:DEV,label:c.label},c.spec||{});
    if(c.mode) p.mode=c.mode;
    if(c.ids) p.ids=c.ids;
    const mx=c.mix&&Array.isArray(c.mix.ans)&&c.mix.ans.length&&c.mix.n>0&&!c.ids?c.mix:null;
    if(mx) p.n=Math.max(1,(parseInt(p.n)||10)-mx.n);
    const r=await call('pr_start',{p});
    if(!r.ok) throw r.error;
    if(mx){ try{ const r2=await call('pr_start',{p:Object.assign({},p,{ans:mx.ans,cats:[],kw:[],n:mx.n})});
      if(r2&&r2.ok&&r2.items.length){ const seen=new Set(r.items.map(x=>x.id)); const extra=r2.items.filter(x=>!seen.has(x.id));
        const all=r.items.concat(extra); for(let i=all.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [all[i],all[j]]=[all[j],all[i]]; } r.items=all; } }catch(e){} }
    if(!r.items.length){ const sp=c.spec||{}; const why=sp.board_only?'বাছাই করা অধ্যায়ে এখনো কোনো <b>বোর্ড প্রশ্ন</b> নেই (নতুন পাঠে বোর্ড প্রশ্ন থাকে না)। “শুধু বোর্ড প্রশ্ন” টিক তুলে দিয়ে আবার চেষ্টা করো।':(sp.types&&sp.types.length?'বাছাই করা অধ্যায়ে এই ধরনের প্রশ্ন নেই। প্রশ্নের ধরন বদলে বা খালি রেখে আবার চেষ্টা করো।':'এই বাছাইয়ে এখনো কোনো প্রশ্ন নেই। অন্যভাবে বাছাই করে দেখো।');
      $view.innerHTML=`<div class="card"><p>${why}</p><a class="btn" href="${c.back||'#/'}">ফিরে যাও</a></div>`; return; }
    R={cfg:c,items:r.items,ans:{},res:{},fix:{},card:{},cur:0,start:Date.now(),done:false,multi:new Set(r.items.map(x=>x.chapter)).size>1};
    if(location.hash==='#/run') viewRun(); else location.hash='#/run';
  }catch(e){ failBox(e,c.back); }
}
function viewRun(){
  if(!R){ location.hash='#/'; return; }
  if(R.done) return renderRunResult();
  lock(true);
  if(R.cfg.timeSec>0) startTick(()=>{
    const left=R.start+R.cfg.timeSec*1000-Date.now();
    const el=$('ptime'); if(el){ el.textContent=fmtClock(left); el.classList.toggle('low',left<30000); }
    if(left<=0&&!R.done&&!R.finishing){ stopTick(); toast('সময় শেষ!'); finishRun(); }
  });
  renderRunQ();
}
function dotsHTML(items,get,cur){
  return '<div class="dots">'+items.map((q,i)=>{ const st=get(i); return `<button class="dot ${st||''} ${i===cur?'cur':''}" data-go="${i}">${toBn(i+1)}</button>`; }).join('')+'</div>';
}
function renderRunQ(){
  const n=R.items.length, i=R.cur, q=R.items[i], res=R.res[i], inst=R.cfg.instant;
  const done=R.items.filter((x,j)=>isAns(x,R.ans[j])).length;
  const c=chap(q.chapter);
  $view.innerHTML=`<div class="bar"><div><div class="s">${esc(R.cfg.label)}</div><div class="s">${toBn(done)}/${toBn(n)} উত্তর</div></div>
    <div class="row" style="gap:8px;flex-wrap:nowrap">${R.cfg.timeSec>0?`<div class="t" id="ptime">${fmtClock(R.start+R.cfg.timeSec*1000-Date.now())}</div>`:''}<button class="x" id="quit">✕</button></div></div>
  ${dotsHTML(R.items,j=>inst?(R.res[j]?(resState(R.items[j],R.res[j])==='r'?'r':'w'):(R.items[j].kind==='card'&&R.ans[j]&&R.ans[j].mark?(R.ans[j].mark==='ok'?'r':'w'):'')):(isAns(R.items[j],R.ans[j])?'done':''),i)}
  <div class="card"><div class="qhead"><span>প্রশ্ন ${toBn(i+1)} / ${toBn(n)}${q.marks>1?` · মান ${toBn(q.marks)}`:''}</span><span>${c&&R.multi?`<span class="tag g">${esc(c.name)}</span> `:''}${q.board?`<span class="tag">${esc(q.board)}</span>`:q.source?`<span class="tag">${esc(q.source)}</span>`:''}</span></div>
  <div id="qbox">${qView(q,R.ans[i],res,{instant:inst,fix:R.fix[i],card:R.card[i]})}</div></div>
  <div class="navq"><button class="btn" id="pv" ${i===0?'disabled':''}>← আগের</button>${i<n-1?`<button class="btn ${inst&&res?'primary':''}" id="nx">পরের →</button>`:''}</div>
  <button class="btn ${inst?'primary':'acc'} block" id="fin" style="margin-top:12px">${inst?'শেষ করো ও ফল দেখো':'জমা দাও'}</button>`;
  $('qbox').onclick=e=>runClick(e);
  $view.querySelector('.dots').onclick=e=>{ const b=e.target.closest('[data-go]'); if(b){ R.cur=+b.dataset.go; renderRunQ(); } };
  $('pv').onclick=()=>{ R.cur--; renderRunQ(); window.scrollTo(0,0); };
  const nx=$('nx'); if(nx) nx.onclick=()=>{ R.cur++; renderRunQ(); window.scrollTo(0,0); };
  $('fin').onclick=async()=>{
    const left=R.items.filter((x,j)=>!isAns(x,R.ans[j])).length;
    if(left>0&&!(await confirmBox(inst?'শেষ করবে?':'জমা দেবে?',`${toBn(left)}টি প্রশ্নের উত্তর দাওনি। এগুলো ভুলের খাতায় যাবে।`,inst?'শেষ করো':'জমা দাও','ফিরে যাও'))) return;
    finishRun();
  };
  $('quit').onclick=async()=>{ if(await confirmBox('বাদ দেবে?','এই চর্চার উত্তরগুলো জমা হবে না।','বাদ দাও','ফিরে যাও',true)){ const b=R.cfg.back||'#/'; R=null; location.hash=b; } };
  if(q.kind==='fix'&&R.ans[i]&&R.ans[i].L&&!R.fix[i]&&!res) loadFixOpts(i);
}
async function loadFixOpts(i){
  const q=R.items[i];
  try{ const r=await call('q_fix_opts',{p_q:q.id,p_picks:R.ans[i].p,p_s:tok()}); if(!r.ok) throw 'server'; R.fix[i]=r.opts; }
  catch(e){ toast(errMsg(e),'err'); R.ans[i].L=false; }
  if(R&&R.cur===i&&!R.done) renderRunQ();
}
async function runClick(e){
  const i=R.cur, q=R.items[i];
  if(R.res[i]&&!e.target.closest('[data-act="report"]')) return;
  const b=e.target.closest('button'); if(!b||b.disabled) return;
  const act=b.dataset.act;
  if(act==='report') return reportQ(q.id);
  if(act==='lock'){ R.ans[i].L=true; R.fix[i]=null; renderRunQ(); return; }
  if(act==='check') return checkOne(i);
  if(act==='show'){
    b.disabled=true;
    try{ const r=await call('q_card',{p_q:q.id,p_s:tok()}); if(!r.ok) throw 'server'; R.card[i]={model:r.model,explain:r.explain}; }catch(err){ toast(errMsg(err),'err'); }
    return renderRunQ();
  }
  if(b.dataset.m){
    R.ans[i]={mark:b.dataset.m}; renderRunQ();
    call('card_mark',{p:{s:tok(),q:q.id,mark:b.dataset.m}}).catch(()=>{});
    return;
  }
  if(b.dataset.t!=null){
    const t=+b.dataset.t;
    if(q.kind==='pick'){ const s=Array.isArray(R.ans[i])?R.ans[i].slice():[]; const k=s.indexOf(t);
      if(k>=0) s.splice(k,1); else { if(s.length>=q.n){ toast('সর্বোচ্চ '+toBn(q.n)+'টি বাছাই করা যাবে। আগে একটি বাদ দাও।','err'); return; } s.push(t); }
      R.ans[i]=s; }
    else if(q.kind==='fix'){ const a=R.ans[i]||{p:[],c:{}}; if(a.L) return; const s=a.p.slice(), k=s.indexOf(t);
      if(k>=0) s.splice(k,1); else { if(s.length>=q.n){ toast('সর্বোচ্চ '+toBn(q.n)+'টি অংশ চিহ্নিত করা যাবে।','err'); return; } s.push(t); }
      R.ans[i]={p:s,c:{}}; }
    return renderRunQ();
  }
  if(b.dataset.f!=null){ const a=R.ans[i]; a.c=Object.assign({},a.c,{[b.dataset.f]:b.dataset.a}); return renderRunQ(); }
  if(b.dataset.a!=null){
    if(q.kind==='two'){ const a=Object.assign({},R.ans[i]||{}); a[b.dataset.s]=b.dataset.a; R.ans[i]=a;
      if(R.cfg.instant&&a[1]&&a[2]) return checkOne(i);
      return renderRunQ(); }
    R.ans[i]=b.dataset.a;
    if(R.cfg.instant) return checkOne(i);
    renderRunQ();
    const n=R.items.length;
    if(i<n-1) setTimeout(()=>{ if(R&&!R.done&&R.cur===i){ R.cur++; renderRunQ(); window.scrollTo(0,0); } },280);
  }
}
async function checkOne(i){
  const q=R.items[i];
  $view.querySelectorAll('#qbox button').forEach(x=>x.disabled=true);
  try{ const r=await call('pr_check',{p:{s:tok(),d:DEV,items:[{q:q.id,a:R.ans[i]??null}]}}); if(!r.ok) throw r.error; R.res[i]=r.results[0]; }
  catch(e){ toast(errMsg(e),'err'); }
  if(R&&!R.done) renderRunQ();
}
async function finishRun(){
  if(!R||R.done||R.finishing) return; R.finishing=true; stopTick();
  loading('ফল তৈরি হচ্ছে…');
  const pend=[]; R.items.forEach((q,i)=>{ if(q.kind!=='card'&&!R.res[i]) pend.push(i); });
  try{
    for(let k=0;k<pend.length;k+=100){
      const part=pend.slice(k,k+100);
      const r=await call('pr_check',{p:{s:tok(),d:DEV,items:part.map(i=>({q:R.items[i].id,a:R.ans[i]??null}))}});
      if(!r.ok) throw r.error;
      const by={}; r.results.forEach(x=>by[x.q]=x); part.forEach(i=>{ R.res[i]=by[R.items[i].id]; });
    }
  }catch(e){ R.finishing=false; $view.innerHTML=`<div class="card"><p>${esc(errMsg(e))}</p><p class="small muted">তোমার উত্তরগুলো এখনো আছে। সংযোগ পেলে আবার চাপো।</p><button class="btn primary block" id="rt">আবার চেষ্টা করো</button></div>`; $('rt').onclick=finishRun; return; }
  let s=0,m=0,ok=0,bad=0,bl=0;
  R.items.forEach((q,i)=>{ const x=R.res[i]; if(!x||!x.g) return; s+=x.g.s; m+=x.g.m; if(x.g.blank) bl++; else if(x.g.ok) ok++; else bad++; });
  R.sum={s,m,ok,bad,bl}; R.done=true; R.finishing=false;
  call('pr_log',{p:{s:tok(),d:DEV,kind:R.cfg.kind,label:R.cfg.label,scope:(R.cfg.spec&&R.cfg.spec.chapters||[]).slice(0,3).join(','),total:m,score:s,items:R.items.length,seconds:Math.round((Date.now()-R.start)/1000)}}).catch(()=>{});
  if(SES) refreshWB();
  renderRunResult();
}
function remark(c,n){ const p=n?c/n:0; return p>=.9?'🌟 চমৎকার! প্রায় সব পারো।':p>=.7?'👍 ভালো হয়েছে। ভুলগুলোর ব্যাখ্যা একবার পড়ে নাও।':p>=.4?'চলবে — ভুলগুলো ভুলের খাতা থেকে আবার দাও।':'চিন্তা কোরো না। ব্যাখ্যাগুলো পড়ে আবার চেষ্টা করো।'; }
function renderRunResult(){
  lock(false);
  const S=R.sum, wrongIds=R.items.filter((q,i)=>q.kind!=='card'&&R.res[i]&&R.res[i].g&&!R.res[i].g.ok).map(q=>q.id);
  let h=`<div class="card score"><div class="muted">${esc(R.cfg.label)}</div><div class="big">${toBn(S.s)}/${toBn(S.m)}</div>
  <div class="stat"><span class="ok">সঠিক ${toBn(S.ok)}</span><span class="bad">ভুল ${toBn(S.bad)}</span><span class="bl">ফাঁকা ${toBn(S.bl)}</span></div>
  <p style="margin:12px 0 0">${remark(S.s,S.m)}</p>${!SES&&S.m?'<p class="small muted">অ্যাকাউন্ট খুললে ভুলগুলো ভুলের খাতায় জমা থাকবে।</p>':''}</div>
  <div class="row">${wrongIds.length?`<button class="btn acc" id="rw">শুধু ভুলগুলো আবার (${toBn(wrongIds.length)})</button>`:''}<button class="btn primary" id="again">${R.cfg.mode?'আবার দাও':'নতুন প্রশ্নে আবার'}</button></div>
  <a class="btn block" href="${R.cfg.back||'#/'}" style="margin-top:10px">ফিরে যাও</a>
  <h3 class="h2">প্রশ্ন ও ব্যাখ্যা</h3>`;
  R.items.forEach((q,i)=>{ const st=q.kind==='card'?(R.ans[i]&&R.ans[i].mark==='ok'?'r':'b'):resState(q,R.res[i])||'b';
    h+=`<div class="res ${st}" data-i="${i}"><div class="small muted">প্রশ্ন ${toBn(i+1)}${q.board?' · '+esc(q.board):''}</div>${q.kind==='card'?`<div>${para(q.text)}</div>`:qView(q,R.ans[i],R.res[i],{off:true})}</div>`; });
  $view.innerHTML=h;
  const c=R.cfg;
  $('again').onclick=()=>startRun(c);
  const rw=$('rw'); if(rw) rw.onclick=()=>startRun(Object.assign({},c,{label:'ভুলগুলো আবার',mode:'ids',ids:wrongIds,spec:{n:wrongIds.length},instant:true,timeSec:0}));
  $view.querySelectorAll('[data-act="report"]').forEach(b=>b.onclick=()=>{ const i=+b.closest('[data-i]').dataset.i; reportQ(R.items[i].id); });
}

// ───── ভুলের খাতা ─────
function needLogin(what){
  $view.innerHTML=`<h2 class="h2">${what}</h2><div class="card"><p>${what} দেখতে অ্যাকাউন্টে লগইন করতে হবে। অ্যাকাউন্টে তোমার ভুল আর অগ্রগতি জমা থাকে — ফোন বদলালেও হারায় না।</p>
  <div class="row"><a class="btn primary" href="#/login">লগইন</a><a class="btn" href="#/register">অ্যাকাউন্ট খোলো</a></div></div>`;
}
async function viewWB(){
  if(!SES) return needLogin('ভুলের খাতা');
  loading();
  const w=await refreshWB();
  if(!w){ return failBox('network'); }
  if(!w.total){ $view.innerHTML=`<h2 class="h2">ভুলের খাতা</h2><div class="card center"><div style="font-size:40px">🎉</div><p>খাতা এখন খালি। চর্চা বা টেস্টে ভুল হলে বা উত্তর না দিলে প্রশ্নটি নিজে থেকে এখানে জমা হবে।</p>${w.mastered?`<p class="small muted">এ পর্যন্ত শিখে ফেলেছ: ${toBn(w.mastered)}টি</p>`:''}</div>`; return; }
  const byPaper={1:[],2:[]};
  w.chapters.forEach(x=>{ const c=chap(x.chapter); if(c) byPaper[c.paper].push(x); });
  let h=`<h2 class="h2">ভুলের খাতা</h2><p class="small muted" style="margin-top:0">মোট ${toBn(w.total)}টি · শিখে ফেলেছ ${toBn(w.mastered)}টি। কোনো প্রশ্ন পরপর ${toBn(2)} বার ঠিক হলে “শিখে ফেলেছি” হয়ে খাতা থেকে সরে যায়।</p>
  <div class="card">`;
  [1,2].forEach(p=>{ if(!byPaper[p].length) return;
    h+=`<div class="h3" style="margin-top:4px">বাংলা ${p===1?'প্রথম':'দ্বিতীয়'} পত্র</div>`+byPaper[p].map(x=>`<label class="chk"><input type="checkbox" value="${esc(x.chapter)}" checked><a href="#/wb/${encodeURIComponent(x.chapter)}">${esc(x.name)}</a><span class="n">${toBn(x.n)}টি ›</span></label>`).join(''); });
  h+=`<button class="btn acc block" id="wr" style="margin-top:12px">বাছাই করা অধ্যায়ের ভুলগুলো আবার দাও</button></div>
  <p class="small muted">অধ্যায়ের নামে চাপ দিলে প্রশ্নগুলো দেখবে; উত্তর লুকানো থাকবে, চাপ দিলে দেখা যাবে।</p>`;
  $view.innerHTML=h;
  $('wr').onclick=()=>{
    const ids=Array.from($view.querySelectorAll('.chk input:checked')).map(b=>b.value);
    if(!ids.length){ toast('অন্তত একটি অধ্যায় বাছাই করো।','err'); return; }
    const n=w.chapters.filter(x=>ids.includes(x.chapter)).reduce((a,x)=>a+x.n,0);
    startRun({label:'ভুলের খাতা',spec:{chapters:ids,n:Math.min(100,n),alloc:'equal'},mode:'wrong',instant:true,kind:'wrong',back:'#/wb'});
  };
}
async function viewWBChapter(id){
  if(!SES) return needLogin('ভুলের খাতা');
  const c=chap(id); loading();
  let r; try{ r=await call('wb_list',{p_token:tok(),p_chapter:id}); if(!r.ok) throw r.error; }catch(e){ return failBox(e,'#/wb'); }
  const items=r.items;
  let h=`<a href="#/wb" class="small">← ভুলের খাতা</a><h2 class="h2" style="margin-top:6px">${esc(c?c.name:id)}</h2>`;
  if(!items.length){ $view.innerHTML=h+'<div class="card">এই অধ্যায়ে এখন কোনো ভুল নেই। 🎉</div>'; return; }
  h+=`<button class="btn acc block" id="wr">এই ${toBn(items.length)}টি আবার দাও</button>`;
  items.forEach((q,i)=>{
    h+=`<div class="res w" data-i="${i}"><div class="small muted">${toBn(i+1)} · ভুল হয়েছে ${toBn(q.wrong_n)} বার${q.board?' · '+esc(q.board):''}</div>
    ${q.stem?`<div class="stem"><div class="lab">উদ্দীপক</div>${para(q.stem)}</div>`:''}<div style="margin:6px 0">${para(q.text)}</div>
    ${q.kind==='mcq'?`<div class="small">${(q.options||[]).map((o,j)=>OPT[j]+') '+esc(o)).join(' &nbsp; ')}</div>`:''}
    ${q.kind==='pick'||q.kind==='fix'?`<div class="small">${esc((q.tokens||[]).join(' '))}</div>`:''}
    <div class="row" style="margin-top:8px"><button class="btn sm" data-show="${i}">উত্তর দেখো</button><button class="btn sm ghost" data-rm="${i}">খাতা থেকে সরাও</button></div><div class="ansbox" hidden></div></div>`;
  });
  $view.innerHTML=h;
  $('wr').onclick=()=>startRun({label:'ভুলের খাতা · '+(c?c.name:''),spec:{chapters:[id],n:Math.min(100,items.length)},mode:'wrong',instant:true,kind:'wrong',back:'#/wb/'+encodeURIComponent(id)});
  $view.querySelectorAll('[data-show]').forEach(b=>b.onclick=()=>{
    const q=items[+b.dataset.show], box=b.closest('.res').querySelector('.ansbox'), k=q.key||{};
    if(!box.hidden){ box.hidden=true; b.textContent='উত্তর দেখো'; return; }
    let a='';
    if(q.kind==='mcq'||q.kind==='identify') a=`সঠিক উত্তর: <b>${esc(k.answer==='আবেগ'?'আবেগ শব্দ':k.answer)}</b>${k.sub?` · ${esc(k.sub)}`:''}`;
    else if(q.kind==='two') a=`ধাপ ১: <b>${esc(k.a1)}</b> · ধাপ ২: <b>${esc(k.a2)}</b>`;
    else if(q.kind==='pick') a=`সঠিক শব্দ: <b>${(k.t||[]).map(i=>esc(q.tokens[i])).join(', ')}</b>`;
    else if(q.kind==='fix') a=Object.keys(k.e||{}).map(i=>`<div><s>${esc(q.tokens[i])}</s> → <b>${esc(k.e[i].c)}</b>${k.e[i].t?` <span class="small muted">(${esc(k.e[i].t)})</span>`:''}</div>`).join('')+(k.full?`<div class="model" style="background:#fff">${esc(k.full)}</div>`:'');
    else if(q.kind==='card') a=`<div class="model">${esc(k.model||'')}</div>`;
    box.innerHTML=`<div class="reveal">${a}${k.explain?`<div class="small" style="margin-top:4px">${esc(k.explain)}</div>`:''}</div>`;
    box.hidden=false; b.textContent='উত্তর লুকাও';
  });
  $view.querySelectorAll('[data-rm]').forEach(b=>b.onclick=async()=>{
    const q=items[+b.dataset.rm];
    if(!(await confirmBox('খাতা থেকে সরাবে?','প্রশ্নটি “শিখে ফেলেছি” তালিকায় যাবে। পরে আবার ভুল হলে খাতায় ফিরবে।','সরাও','না'))) return;
    try{ await call('wb_remove',{p_token:tok(),p_q:q.id}); b.closest('.res').remove(); refreshWB(); }catch(e){ toast(errMsg(e),'err'); }
  });
}

// ───── অগ্রগতি ─────
async function viewProgress(){
  if(!SES) return needLogin('অগ্রগতি');
  loading();
  let r; try{ r=await call('st_progress',{p_token:tok()}); if(!r.ok) throw r.error; }catch(e){ return failBox(e); }
  const t=r.totals, acc=t.seen?Math.round(t.right*100/t.seen):0;
  const days={}; r.days.forEach(d=>days[d.day]=d);
  const today=new Date(); const list=[];
  for(let k=29;k>=0;k--){ const d=new Date(today.getTime()-k*864e5); const key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); list.push({key,secs:days[key]?days[key].seconds:0,ans:days[key]?days[key].answered:0}); }
  const maxS=Math.max(60,...list.map(x=>x.secs));
  const week=list.slice(-7).reduce((a,x)=>a+x.secs,0);
  let h=`<h2 class="h2">আমার অগ্রগতি</h2>
  <div class="grid2"><div class="kpi"><b>${toBn(t.seen)}</b><span>মোট উত্তর দিয়েছ</span></div><div class="kpi"><b>${toBn(acc)}%</b><span>সঠিক উত্তরের হার</span></div>
  <div class="kpi"><b>${toBn(Math.round(week/60))} মি.</b><span>গত ৭ দিনে চর্চা</span></div><div class="kpi"><b>${toBn(r.active_days)}</b><span>দিন চর্চা করেছ</span></div>
  <div class="kpi"><b>${toBn(t.wb)}</b><span>ভুলের খাতায়</span></div><div class="kpi"><b>${toBn(t.mastered)}</b><span>শিখে ফেলেছ</span></div></div>
  <div class="card"><b>গত ৩০ দিনের চর্চার সময়</b><div class="bars">${list.map(x=>`<div class="${x.secs?'':'z'}" style="height:${Math.max(2,Math.round(x.secs*100/maxS))}%" title="${esc(x.key)}"></div>`).join('')}</div><div class="row small muted" style="justify-content:space-between"><span>৩০ দিন আগে</span><span>আজ</span></div></div>`;
  const ch=r.chapters.map(x=>Object.assign({},x,{c:chap(x.chapter),p:x.seen?x.right/x.seen:0})).filter(x=>x.c).sort((a,b)=>a.p-b.p);
  if(ch.length){
    h+=`<div class="card"><b>অধ্যায়ভিত্তিক সঠিকের হার</b> <span class="small muted">(দুর্বল অধ্যায় আগে)</span>`+ch.map(x=>{ const pc=Math.round(x.p*100);
      return `<div style="margin:10px 0"><div class="row small" style="justify-content:space-between"><a href="#/ch/${encodeURIComponent(x.chapter)}">${esc(x.c.name)}</a><span>${toBn(pc)}% · ${toBn(x.seen)}টি উত্তর${x.wb?` · <span style="color:var(--bad)">খাতায় ${toBn(x.wb)}</span>`:''}</span></div><div class="meter"><i class="${pc<50?'lo':pc<75?'md':''}" style="width:${pc}%"></i></div></div>`; }).join('')+'</div>';
  }
  const sty=Object.entries(r.styles||{}).filter(([k,v])=>v.seen).sort((a,b)=>typeSort(a[0],b[0]));
  if(sty.length) h+=`<div class="card"><b>প্রশ্নের ধরন অনুযায়ী</b>`+sty.map(([k,v])=>{ const pc=Math.round(v.right*100/v.seen); return `<div style="margin:8px 0"><div class="row small" style="justify-content:space-between"><span>${esc(typeLabel(k))}</span><span>${toBn(pc)}%</span></div><div class="meter"><i class="${pc<50?'lo':pc<75?'md':''}" style="width:${pc}%"></i></div></div>`; }).join('')+'</div>';
  const ss=(r.sessions||[]).slice().reverse().slice(0,20);
  if(ss.length) h+=`<div class="card"><b>সাম্প্রতিক চর্চা ও টেস্ট</b>`+ss.map(x=>`<div class="chk"><span>${esc(x.label||'')}<div class="small muted">${esc(fmtDateTime(x.at))}${x.seconds?' · '+toBn(Math.round(x.seconds/60))+' মিনিট':''}</div></span><span class="n" style="font-size:15px;color:var(--ink)"><b>${toBn(+x.score||0)}/${toBn(+x.total||0)}</b></span></div>`).join('')+'</div>';
  if(!t.seen) h+='<div class="note">এখনো কোনো চর্চা হয়নি। প্রথম পাতা থেকে একটি অধ্যায় বেছে শুরু করো।</div>';
  $view.innerHTML=h;
}

// ───── অ্যাকাউন্ট ─────
function idFields(p){
  p=p||{};
  return `<label class="f">শ্রেণি</label><div class="chips" id="ac">${LEVELS.map(c=>`<button class="chip ${p.class===c?'on':''}" data-v="${c}">${c}</button>`).join('')}</div>
  <label class="f">বিভাগ</label><div class="chips" id="ag">${GROUPS.map(c=>`<button class="chip ${p.grp===c?'on':''}" data-v="${c}">${c}</button>`).join('')}</div>
  <label class="f" for="ar">রোল</label><input class="in" id="ar" inputmode="numeric" maxlength="12" value="${esc(p.roll?toBn(p.roll):'')}">`;
}
function idVals(){ return {class:chipVal('ac'),grp:chipVal('ag'),roll:toEn($('ar').value).replace(/\D/g,'')}; }
function idCheck(v,box){ const e=!v.class?'class':!v.grp?'group':!v.roll?'roll':null; if(e){ box.innerHTML=`<div class="badbox">${esc(ERR[e])}</div>`; return false; } return true; }
const lastId=()=>store.get('bc_lastid',{});
function viewLogin(){
  if(SES){ location.hash='#/me'; return; }
  $view.innerHTML=`<h2 class="h2">লগইন</h2><div class="card">${idFields(lastId())}
  <label class="f" for="ap">৪ অঙ্কের পিন</label><input class="in pin-in" id="ap" type="password" inputmode="numeric" maxlength="4" autocomplete="current-password">
  <button class="btn primary block" id="go" style="margin-top:16px">লগইন</button><div id="er" style="margin-top:10px"></div></div>
  <div class="row"><a class="btn ghost" href="#/reset">পিন ভুলে গেছ?</a><a class="btn ghost" href="#/register">নতুন অ্যাকাউন্ট</a></div>`;
  chipGroup('ac'); chipGroup('ag');
  $('ap').addEventListener('keydown',e=>{ if(e.key==='Enter') $('go').click(); });
  $('go').onclick=async()=>{
    const v=idVals(), er=$('er'); if(!idCheck(v,er)) return;
    v.pin=toEn($('ap').value).replace(/\D/g,''); if(v.pin.length!==4){ er.innerHTML=`<div class="badbox">${ERR.pin}</div>`; return; }
    $('go').disabled=true; er.innerHTML='<span class="spin"></span>';
    try{ const r=await rpcRetry('st_login',{p:v}); if(!r.ok) throw r.error;
      store.set('bc_lastid',{class:v.class,grp:v.grp,roll:v.roll}); setSes({token:r.token,me:r.me}); toast('স্বাগতম, '+r.me.name,'ok'); location.hash='#/'; }
    catch(e){ $('go').disabled=false; er.innerHTML=`<div class="badbox">${esc(errMsg(e))}</div>`; }
  };
}
function viewRegister(){
  if(SES){ location.hash='#/me'; return; }
  $view.innerHTML=`<h2 class="h2">অ্যাকাউন্ট খোলো</h2><div class="card">${idFields(lastId())}
  <label class="f" for="an">নাম</label><input class="in" id="an" maxlength="60" autocomplete="name">
  <label class="f" for="ad">জন্মতারিখ <span class="small muted">(পিন ভুলে গেলে লাগবে)</span></label><input class="in" id="ad" type="date" min="1990-01-01" max="2015-12-31">
  <label class="f" for="ap">৪ অঙ্কের একটি পিন বানাও</label><input class="in pin-in" id="ap" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password">
  <label class="f" for="ap2">পিনটি আবার লেখো</label><input class="in pin-in" id="ap2" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password">
  <div class="info" style="margin-top:14px"><b>জেনে রাখো:</b> তোমার চর্চার হিসাব — কত প্রশ্নের উত্তর দিয়েছ, কোন অধ্যায়ে কী ভুল হচ্ছে, কতক্ষণ চর্চা করেছ, কখন অ্যাপ খোলা ছিল — স্যার দেখতে পাবেন, যাতে দুর্বল জায়গায় সাহায্য করতে পারেন। অন্য শিক্ষার্থীরা তা দেখবে না।
  <label class="row" style="margin-top:8px;gap:8px"><input type="checkbox" id="aok" style="width:20px;height:20px"> বুঝেছি</label></div>
  <p class="small muted">পিন কাউকে বলবে না। একই রোলে অন্য কেউ যেন অ্যাকাউন্ট খুলতে না পারে, তাই নিজের সঠিক রোল দাও।</p>
  <button class="btn primary block" id="go">অ্যাকাউন্ট খোলো</button><div id="er" style="margin-top:10px"></div></div>`;
  chipGroup('ac'); chipGroup('ag');
  $('go').onclick=async()=>{
    const v=idVals(), er=$('er'); if(!idCheck(v,er)) return;
    v.name=$('an').value.trim(); v.dob=$('ad').value; v.pin=toEn($('ap').value).replace(/\D/g,'');
    const bad=!v.name?ERR.name:!/^\d{4}-\d{2}-\d{2}$/.test(v.dob)?'জন্মতারিখ দাও।':v.pin.length!==4?ERR.pin:v.pin!==toEn($('ap2').value).replace(/\D/g,'')?'দুইবারের পিন মেলেনি।':!$('aok').checked?'“বুঝেছি” ঘরে টিক দাও।':null;
    if(bad){ er.innerHTML=`<div class="badbox">${esc(bad)}</div>`; return; }
    $('go').disabled=true; er.innerHTML='<span class="spin"></span>';
    try{ const r=await rpcRetry('st_register',{p:v}); if(!r.ok) throw r.error;
      store.set('bc_lastid',{class:v.class,grp:v.grp,roll:v.roll}); setSes({token:r.token,me:r.me}); toast('অ্যাকাউন্ট খোলা হয়েছে','ok'); location.hash='#/'; }
    catch(e){ $('go').disabled=false; er.innerHTML=`<div class="badbox">${esc(errMsg(e))}</div>`; }
  };
}
function viewReset(){
  $view.innerHTML=`<h2 class="h2">পিন ভুলে গেছ?</h2><div class="card">${idFields(lastId())}
  <label class="f" for="ad">জন্মতারিখ (অ্যাকাউন্ট খোলার সময় যা দিয়েছিলে)</label><input class="in" id="ad" type="date">
  <label class="f" for="ap">নতুন ৪ অঙ্কের পিন</label><input class="in pin-in" id="ap" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password">
  <button class="btn primary block" id="go" style="margin-top:16px">পিন বদলাও</button><div id="er" style="margin-top:10px"></div></div>
  <p class="small muted">জন্মতারিখও মনে না থাকলে স্যারকে বলো — তিনি নতুন পিন দিয়ে দেবেন।</p>`;
  chipGroup('ac'); chipGroup('ag');
  $('go').onclick=async()=>{
    const v=idVals(), er=$('er'); if(!idCheck(v,er)) return;
    v.dob=$('ad').value; v.pin=toEn($('ap').value).replace(/\D/g,'');
    if(!v.dob||v.pin.length!==4){ er.innerHTML=`<div class="badbox">জন্মতারিখ আর ৪ অঙ্কের নতুন পিন দাও।</div>`; return; }
    $('go').disabled=true; er.innerHTML='<span class="spin"></span>';
    try{ const r=await rpcRetry('st_reset_pin',{p:v}); if(!r.ok) throw r.error; toast('পিন বদলেছে। নতুন পিন দিয়ে লগইন করো।','ok'); location.hash='#/login'; }
    catch(e){ $('go').disabled=false; er.innerHTML=`<div class="badbox">${esc(errMsg(e))}</div>`; }
  };
}
function viewMe(){
  if(!SES){ location.hash='#/login'; return; }
  const me=SES.me;
  $view.innerHTML=`<h2 class="h2">আমার অ্যাকাউন্ট</h2><div class="card"><b style="font-size:19px">${esc(me.name)}</b>
  <div class="muted">${me.is_teacher?'শিক্ষকের নিজের চর্চা (ক্লাসের হিসাবে আসে না)':esc(me.class+' · '+me.grp+' · রোল '+toBn(me.roll))}</div></div>
  ${me.is_teacher?'':`<div class="card"><b>পিন বদলাও</b>
  <label class="f" for="po">এখনকার পিন</label><input class="in pin-in" id="po" type="password" inputmode="numeric" maxlength="4">
  <label class="f" for="pn">নতুন পিন</label><input class="in pin-in" id="pn" type="password" inputmode="numeric" maxlength="4">
  <button class="btn block" id="pc" style="margin-top:12px">বদলাও</button></div>
  <div class="info small">তোমার চর্চার হিসাব স্যার দেখতে পান, অন্য শিক্ষার্থীরা দেখে না।</div>`}
  <button class="btn danger block" id="lo" style="margin-top:14px">লগআউট</button>`;
  const pc=$('pc'); if(pc) pc.onclick=async()=>{
    try{ const r=await call('st_change_pin',{p_token:tok(),p_old:toEn($('po').value),p_new:toEn($('pn').value)}); if(!r.ok) throw r.error; toast('পিন বদলেছে','ok'); $('po').value=''; $('pn').value=''; }
    catch(e){ toast(errMsg(e),'err'); }
  };
  $('lo').onclick=async()=>{ if(!(await confirmBox('লগআউট করবে?','আবার ঢুকতে রোল ও পিন লাগবে।','লগআউট','না'))) return; const t=tok(); setSes(null); rpc('st_logout',{p_token:t}).catch(()=>{}); location.hash='#/'; };
}

// ───── শিখি (শব্দশ্রেণি) ─────
function viewLearn(){
  $view.innerHTML=`<a href="#/ch/b_shobdo" class="small">← ব্যাকরণিক শব্দশ্রেণি</a><h2 class="h2">শিখি</h2><p class="muted small">প্রতিটি অধ্যায়ের শেষে ছোট অনুশীলনী আছে।</p>`+
  LESSONS.map(l=>`<a class="tile" href="#/learn/${encodeURIComponent(l.id)}"><div class="lnum">${l.no}</div><div><h3>${esc(l.title)}</h3><p><span class="ask">${esc(l.ask)}</span></p></div></a>`).join('');
}
function viewLesson(id){
  const i=LESSONS.findIndex(l=>l.id===id); if(i<0){ location.hash='#/learn'; return; }
  const L=LESSONS[i], prev=LESSONS[i-1], next=LESSONS[i+1];
  const isClass=CLASSES.includes(L.id);
  let h=`<div class="lesson"><div class="row" style="justify-content:space-between"><a href="#/learn" class="small">← সব অধ্যায়</a><span class="ask">${esc(L.ask)}</span></div>
  <h2 class="h2">${L.no}. ${esc(L.title)}</h2>
  <div class="card"><div class="def">${isClass?'<b>সংজ্ঞা: </b>':''}${esc(L.def)}</div>
  ${L.examples.length?`<div style="margin-top:8px"><b>উদাহরণ:</b>${L.examples.map(e=>`<div class="ex">${sentence(e)}</div>`).join('')}</div>`:''}
  ${L.exNote?`<p class="small muted">${esc(L.exNote)}</p>`:''}</div>`;
  if(L.points&&L.points.length) h+=`<div class="card"><b>${isClass?'চেনার উপায় ও বৈশিষ্ট্য':'মনে রাখো'}</b><ul>${L.points.map(p=>`<li>${p}</li>`).join('')}</ul></div>`;
  (L.groups||[]).forEach(g=>{ h+=`<div class="basis">${esc(g.basis)}</div>`; g.items.forEach(it=>{ h+=`<div class="sub"><h4>${esc(it.name)}</h4>${it.def?`<div class="d">${esc(it.def)}</div>`:''}${(it.ex||[]).map(e=>`<div class="e">• ${sentence(e)}</div>`).join('')}</div>`; }); });
  if(L.traps&&L.traps.length) h+=`<div class="basis">যেখানে ভুল হয়</div>`+L.traps.map(t=>`<div class="trap"><div>${esc(t[0])}</div><div>${esc(t[1])}</div><div class="why">💡 ${esc(t[2])}</div></div>`).join('');
  if(L.exam) h+=`<div class="examtip">📝 <b>পরীক্ষায়: </b>${esc(L.exam)}</div>`;
  h+=`<div class="card"><b>${isClass?'এই অধ্যায়ের ৫টি প্রশ্ন':'মিশ্র ১০টি প্রশ্ন'}</b><p class="small muted">প্রতিটি উত্তরের সঙ্গে সঙ্গে ঠিক-ভুল আর ব্যাখ্যা দেখবে।</p>
  <button class="btn primary block" id="lq">অনুশীলন শুরু করো</button></div>
  <div class="navq">${prev?`<a class="btn" href="#/learn/${encodeURIComponent(prev.id)}">← ${esc(prev.title)}</a>`:'<span></span>'}${next?`<a class="btn" href="#/learn/${encodeURIComponent(next.id)}">${esc(next.title)} →</a>`:''}</div></div>`;
  $view.innerHTML=h;
  $('lq').onclick=()=>startRun({label:isClass?L.title:'শব্দশ্রেণি',spec:{chapters:['b_shobdo'],cats:isClass?[L.id]:[],n:isClass?5:10},instant:true,kind:'practice',back:'#/learn/'+encodeURIComponent(id)});
}

// ───── শিখি (অধ্যায়ভিত্তিক, প্যানেল থেকে আমদানি করা পাঠ) ─────
const LCACHE={};
const rich=t=>esc(t==null?'':String(t)).replace(/&lt;(\/?)(b|i|u|br)&gt;/g,'<$1$2>');
async function viewLrn(ch,lid){
  if(!ch){ location.hash='#/'; return; }
  let list=LCACHE[ch];
  if(!list){ loading(); try{ if(!META) await ensureMeta(); list=await call('lessons_get',{p_chapter:ch}); if(!Array.isArray(list)) list=[]; LCACHE[ch]=list; }catch(e){ return failBox(e,'#/ch/'+encodeURIComponent(ch)); } }
  const c=chap(ch)||{name:''};
  if(!list.length){ $view.innerHTML=`<div class="card"><p>এই অধ্যায়ের শিখি অংশ এখনো যোগ হয়নি।</p><a class="btn" href="#/ch/${encodeURIComponent(ch)}">ফিরে যাও</a></div>`; return; }
  if(!lid){
    $view.innerHTML=`<a href="#/ch/${encodeURIComponent(ch)}" class="small">← ${esc(c.name)}</a><h2 class="h2">শিখি — ${esc(c.name)}</h2><p class="muted small">ক্রম অনুযায়ী পড়ো; প্রতিটি পাঠের শেষে ছোট অনুশীলনী আছে।</p>`+
      list.map(l=>`<a class="tile" href="#/lrn/${encodeURIComponent(ch)}/${encodeURIComponent(l.id)}"><div class="lnum">${esc(l.no||'')}</div><div><h3>${esc(l.title)}</h3><p><span class="ask">${esc(l.ask||'')}</span></p></div></a>`).join('');
    return;
  }
  const i=list.findIndex(l=>l.id===lid); if(i<0){ location.hash='#/lrn/'+encodeURIComponent(ch); return; }
  const L=list[i], prev=list[i-1], next=list[i+1], base='#/lrn/'+encodeURIComponent(ch)+'/';
  let h=`<div class="lesson"><div class="row" style="justify-content:space-between"><a href="#/lrn/${encodeURIComponent(ch)}" class="small">← সব পাঠ</a><span class="ask">${esc(L.ask||'')}</span></div>
  <h2 class="h2">${esc(L.no||'')}. ${esc(L.title)}</h2>
  <div class="card"><div class="def">${rich(L.def)}</div>
  ${(L.examples||[]).length?`<div style="margin-top:8px"><b>উদাহরণ:</b>${L.examples.map(e=>`<div class="ex">${sentence(e)}</div>`).join('')}</div>`:''}
  ${L.exNote?`<p class="small muted">${rich(L.exNote)}</p>`:''}</div>`;
  if(L.points&&L.points.length) h+=`<div class="card"><b>মনে রাখো</b><ul>${L.points.map(p=>`<li>${rich(p)}</li>`).join('')}</ul></div>`;
  (L.groups||[]).forEach(g=>{ h+=`<div class="basis">${esc(g.basis)}</div>`; (g.items||[]).forEach(it=>{ h+=`<div class="sub"><h4>${esc(it.name)}</h4>${it.def?`<div class="d">${rich(it.def)}</div>`:''}${(it.ex||[]).map(e=>`<div class="e">• ${sentence(e)}</div>`).join('')}</div>`; }); });
  if(L.traps&&L.traps.length) h+=`<div class="basis">যেখানে ভুল হয়</div>`+L.traps.map(t=>`<div class="trap"><div>${esc(t[0])}</div><div>${esc(t[1])}</div><div class="why">💡 ${esc(t[2])}</div></div>`).join('');
  if(L.exam) h+=`<div class="examtip">📝 <b>পরীক্ষায়: </b>${rich(L.exam)}</div>`;
  const pr=L.practice||{}, n=Math.min(Math.max(parseInt(pr.n)||10,1),50);
  const mixOn=pr.mix&&Array.isArray(pr.mix.ans)&&pr.mix.ans.length&&(+pr.mix.share>0);
  const mk=mixOn?Math.min(n-1,Math.max(1,Math.round(n*(+pr.mix.share)))):0;
  h+=`<div class="card"><b>এই পাঠের ${toBn(n)}টি প্রশ্ন</b><p class="small muted">${mk?`এর মধ্যে প্রায় ${toBn(mk)}টি এমন অন্য শ্রেণির প্রশ্ন, যেগুলো এই পাঠের সঙ্গে গুলিয়ে যায় — সাবধানে উত্তর দাও। `:''}প্রতিটি উত্তরের সঙ্গে সঙ্গে ঠিক-ভুল আর ব্যাখ্যা দেখবে।</p>
  <button class="btn primary block" id="lq">অনুশীলন শুরু করো</button></div>
  <div class="navq">${prev?`<a class="btn" href="${base+encodeURIComponent(prev.id)}">← ${esc(prev.title)}</a>`:'<span></span>'}${next?`<a class="btn" href="${base+encodeURIComponent(next.id)}">${esc(next.title)} →</a>`:''}</div></div>`;
  $view.innerHTML=h; window.scrollTo(0,0);
  $('lq').onclick=()=>startRun({label:L.title,spec:{chapters:[ch],ans:Array.isArray(pr.ans)?pr.ans:[],cats:Array.isArray(pr.cats)?pr.cats:[],types:Array.isArray(pr.types)?pr.types:[],kw:Array.isArray(pr.kw)?pr.kw:[],n},mix:mk?{ans:pr.mix.ans,n:mk}:null,instant:true,kind:'practice',back:base+encodeURIComponent(lid)});
}

// ───── স্যারের টেস্ট ─────
function viewTestJoin(){
  if(store.get('ss_active',null)){ location.hash='#/test/run'; return; }
  $view.innerHTML=`<h2 class="h2">স্যারের টেস্ট</h2>
  <div class="card"><label class="f" for="code">বোর্ডে লেখা কোড</label>
  <input class="in code-in" id="code" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="••••••">
  <button class="btn primary block" id="chk" style="margin-top:14px">এগিয়ে যাও</button><div id="cerr" style="margin-top:10px"></div></div>
  <a class="btn block" href="#/mytests">📋 আমার টেস্টের ফল</a>`;
  const ci=$('code'); ci.focus();
  ci.addEventListener('keydown',e=>{ if(e.key==='Enter') $('chk').click(); });
  $('chk').onclick=async()=>{
    const code=toEn(ci.value).replace(/\D/g,''), ce=$('cerr');
    if(code.length!==6){ ce.innerHTML=`<div class="badbox">৬ অঙ্কের কোড লেখো।</div>`; return; }
    ce.innerHTML='<span class="spin"></span>';
    try{ const r=await rpcRetry('test_info',{p_code:code}); if(!r.ok) throw r.error; viewTestIdentity(code,r.test); }
    catch(e){ ce.innerHTML=`<div class="badbox">${esc(errMsg(e))}</div>`; }
  };
}
function viewTestIdentity(code,t){
  const me=SES&&SES.me, lk=lastId();
  const lockC=t.class_filter!=='সব', lockG=t.group_filter!=='সব', im=t.identity_mode;
  const cls=lockC?t.class_filter:lk.class, grp=lockG?t.group_filter:lk.grp;
  $view.innerHTML=`<h2 class="h2">${esc(t.title)}</h2>
  <div class="card small">📝 প্রশ্ন: <b>${toBn(t.num_questions)}টি</b> · ⏱️ সময়: <b>${toBn(t.duration_min)} মিনিট</b><br>
  ${t.timer_mode==='common'?'সবার সময় একসঙ্গে শেষ হবে। দেরিতে ঢুকলে সময় কম পাবে।':'তুমি প্রশ্ন দেখা শুরু করার মুহূর্ত থেকে তোমার সময় গোনা হবে।'}</div>
  <div class="card">${me?`<div>তুমি ঢুকছ: <b>${esc(me.name)}</b> <span class="muted">(${me.is_teacher?'শিক্ষক':esc(me.class+' · '+me.grp+' · রোল '+toBn(me.roll))})</span></div>
    <p class="small muted">টেস্ট বন্ধ হলে তোমার ভুলগুলো ভুলের খাতায় যোগ হবে।</p>`:`
    <label class="f">শ্রেণি</label><div class="chips" id="jc">${LEVELS.map(c=>`<button class="chip ${cls===c?'on':''}" data-v="${c}" ${lockC&&c!==t.class_filter?'disabled':''}>${c}</button>`).join('')}</div>
    <label class="f">বিভাগ</label><div class="chips" id="jg">${GROUPS.map(c=>`<button class="chip ${grp===c?'on':''}" data-v="${c}" ${lockG&&c!==t.group_filter?'disabled':''}>${c}</button>`).join('')}</div>
    ${im==='anonymous'?`<div class="note" style="margin-top:14px">এই টেস্টে নাম বা রোল লাগবে না।</div>`:`
    <label class="f" for="jr">রোল</label><input class="in" id="jr" inputmode="numeric" maxlength="12" value="${esc(lk.roll?toBn(lk.roll):'')}">
    <label class="f" for="jn">নাম</label><input class="in" id="jn" maxlength="60">
    <div id="rhint" class="small" style="margin-top:6px"></div>
    <p class="small muted" style="margin:10px 0 0">${im==='both'?'নাম ও রোল দুটোই লিখতে হবে।':'নাম অথবা রোল — অন্তত একটি লেখো।'} অ্যাকাউন্টে <a href="#/login">লগইন</a> করে ঢুকলে এসব লিখতে হয় না।</p>`}`}
    <button class="btn primary block" id="join" style="margin-top:16px">টেস্টে ঢোকো</button><div id="jerr" style="margin-top:10px"></div>
  </div><p class="small muted">টেস্ট শুরু হলে এই পাতা ছেড়ে অন্য অ্যাপে গেলে তা স্যারের তালিকায় উঠে যাবে।</p>`;
  const jr=$('jr'); let lt=null;
  function lookup(){
    if(!jr) return; clearTimeout(lt);
    lt=setTimeout(async()=>{ const hint=$('rhint'); if(!hint) return;
      const roll=toEn(jr.value).replace(/\D/g,''), c=chipVal('jc'), g=chipVal('jg');
      if(!roll||!c||!g){ hint.textContent=''; return; }
      try{ const r=await rpc('roster_name',{p_code:code,p_class:c,p_group:g,p_roll:roll}); if(!$('rhint')) return;
        if(r&&r.ok&&r.name){ const jn=$('jn'); if(!jn.value.trim()) jn.value=r.name; hint.innerHTML='✅ তালিকায় নাম পাওয়া গেছে: <b>'+esc(r.name)+'</b>'; } else hint.textContent=''; }catch(e){}
    },500);
  }
  if(!me){ chipGroup('jc',lookup); chipGroup('jg',lookup); if(jr){ jr.addEventListener('input',lookup); lookup(); } }
  $('join').onclick=async()=>{
    const je=$('jerr'), btn=$('join'); let p={code,d:DEV};
    if(me) p.s=tok();
    else{
      const c=chipVal('jc'), g=chipVal('jg');
      if(!c){ je.innerHTML=`<div class="badbox">${ERR.class}</div>`; return; }
      if(!g){ je.innerHTML=`<div class="badbox">${ERR.group}</div>`; return; }
      const name=im==='anonymous'?'':$('jn').value.trim(), roll=im==='anonymous'?'':toEn(jr.value).replace(/\D/g,'');
      if(im==='both'&&(!name||!roll)){ je.innerHTML=`<div class="badbox">${ERR.need_both}</div>`; return; }
      if(im==='either'&&!name&&!roll){ je.innerHTML=`<div class="badbox">${ERR.need_one}</div>`; return; }
      Object.assign(p,{class:c,grp:g,name:name||null,roll:roll||null});
      if(roll) store.set('bc_lastid',{class:c,grp:g,roll});
    }
    btn.disabled=true; je.innerHTML='<span class="spin"></span>';
    try{
      const r=await rpcRetry('join_test2',{p},{tries:6});
      if(!r.ok){ if(r.error==='class_mismatch') throw 'এই টেস্ট শুধু '+r.expected+' শ্রেণির জন্য।'; if(r.error==='group_mismatch') throw 'এই টেস্ট শুধু '+r.expected+' বিভাগের জন্য।'; throw r.error; }
      store.set('ss_active',{token:r.token,title:t.title});
      const my=store.get('ss_tests',[]); if(!my.find(x=>x.token===r.token)){ my.unshift({token:r.token,title:t.title,at:new Date().toISOString()}); store.set('ss_tests',my.slice(0,50)); }
      location.hash='#/test/run';
    }catch(e){ btn.disabled=false; je.innerHTML=`<div class="badbox">${esc(errMsg(e))}</div>`; }
  };
}
async function viewTestRun(){
  const act=store.get('ss_active',null);
  if(!act){ location.hash='#/test'; return; }
  if(!T||T.token!==act.token) T={token:act.token,title:act.title,state:'loading',answers:{},fix:{},cur:0,leaves:0,dirty:false};
  loading('টেস্ট খোলা হচ্ছে…');
  await loadAttempt();
}
async function loadAttempt(){
  let r;
  try{ r=await rpcRetry('get_attempt',{p_token:T.token},{tries:8}); }
  catch(e){ $view.innerHTML=`<div class="card"><p>${esc(errMsg(e))}</p><button class="btn primary" id="rt">আবার চেষ্টা করো</button></div>`; $('rt').onclick=loadAttempt; return; }
  if(!r.ok){ store.del('ss_active'); T=null; $view.innerHTML=`<div class="card"><p>এই টেস্টটি আর পাওয়া যাচ্ছে না (স্যার হয়তো মুছে দিয়েছেন বা নতুন করে দিতে বলেছেন)।</p><a class="btn" href="#/test">আবার কোড দাও</a></div>`; return; }
  T.title=r.title||T.title;
  if(r.state==='submitted') return showSubmitted();
  if(r.state==='waiting') return showWaiting(r);
  T.state='running'; T.items=r.items; T.deadline=Date.parse(r.deadline);
  T.info={name:r.name,roll:r.roll};
  const local=store.get('ss_ans_'+T.token,null);
  T.answers=Object.assign({},r.answers||{},local&&local.answers||{});
  // অপপ্রয়োগে সার্ভারে লক হওয়া বাছাই সবসময় অগ্রাধিকার পাবে
  Object.keys(r.answers||{}).forEach(k=>{ const v=r.answers[k]; if(v&&v.L) T.answers[k]=Object.assign({},T.answers[k],{L:true,p:v.p}); });
  T.leaves=Math.max(r.tab_leaves||0,local&&local.leaves||0);
  if(local&&JSON.stringify(local.answers||{})!==JSON.stringify(r.answers||{})){ T.dirty=true; saveSoon(200); }
  lock(true); renderTestQ(); startTick(testTick);
}
function showWaiting(r){
  lock(false); T.state='waiting';
  const startAt=Date.parse(r.starts_at);
  $view.innerHTML=`<div class="card center"><h2 style="margin-top:0">${esc(r.title)}</h2>
  <p>তুমি টেস্টে ঢুকেছ${r.name||r.roll?` — <b>${esc(r.name||'')}</b>${r.roll?' (রোল '+toBn(r.roll)+')':''}`:''}।</p>
  <p class="muted">প্রশ্ন খুলবে আর</p><div class="countdown" id="cd">--:--</div>
  <p class="small muted">${toBn(r.num_questions)}টি প্রশ্ন · ${toBn(r.duration_min)} মিনিট। এই পাতা খোলা রাখো।</p></div>`;
  const jitter=Math.random()*2500; let fired=false;
  startTick(()=>{ const left=startAt-serverNow(); const el=$('cd'); if(el) el.textContent=fmtClock(left); if(left<=-jitter&&!fired){ fired=true; stopTick(); loadAttempt(); } });
  clearTimeout(T.poll); T.poll=setTimeout(()=>{ if(T&&T.state==='waiting'){ stopTick(); loadAttempt(); } },30000);
}
function testTick(){
  if(!T||T.state!=='running') return;
  const left=T.deadline-serverNow(); const el=$('ttime');
  if(el){ el.textContent=fmtClock(left); el.classList.toggle('low',left<60000); }
  if(left<=0){ stopTick(); T.state='timeup'; renderTestQ(); toast('সময় শেষ! উত্তর জমা হচ্ছে…'); setTimeout(()=>submitTest(true),Math.random()*6000); }
}
function persistLocal(){ store.set('ss_ans_'+T.token,{answers:T.answers,leaves:T.leaves,at:Date.now()}); }
function saveSoon(ms){ clearTimeout(T.saveT); T.saveT=setTimeout(saveNow,ms==null?1200:ms); }
async function saveNow(){
  if(!T||T.state!=='running'||!T.dirty||T.saving) return;
  T.saving=true; setSave('saving'); const snap=JSON.stringify(T.answers);
  try{ const r=await rpc('save_answers',{p_token:T.token,p_answers:T.answers,p_tab_leaves:T.leaves});
    if(r&&r.ok){ if(JSON.stringify(T.answers)===snap) T.dirty=false; if(r.deadline) T.deadline=Date.parse(r.deadline); setSave('ok'); }
    else if(r&&(r.error==='submitted'||r.error==='time')) T.dirty=false; else setSave('err'); }
  catch(e){ setSave('err'); }
  T.saving=false;
  if(T&&T.dirty&&T.state==='running') saveSoon(4000+Math.random()*3000);
}
function setSave(s){ const el=$('sv'); if(el) el.textContent=s==='saving'?'সংরক্ষণ হচ্ছে…':s==='ok'?'✓ সংরক্ষিত':'⚠ ইন্টারনেট নেই — উত্তর ফোনে রাখা আছে'; }
function renderTestQ(){
  const n=T.items.length, q=T.items[T.cur], off=T.state!=='running';
  const done=T.items.filter((x,j)=>isAns(x,T.answers[j])).length;
  $view.innerHTML=`<div class="bar"><div><div class="s">${esc(T.title)}</div><div class="savebadge" id="sv">${T.dirty?'':'✓ সংরক্ষিত'}</div></div>
    <div style="text-align:right"><div class="t" id="ttime">${fmtClock(T.deadline-serverNow())}</div><div class="s">${toBn(done)}/${toBn(n)} উত্তর</div></div></div>
  ${dotsHTML(T.items,j=>isAns(T.items[j],T.answers[j])?'done':'',T.cur)}
  <div class="card"><div class="qhead"><span>প্রশ্ন ${toBn(T.cur+1)} / ${toBn(n)}${q.marks>1?` · মান ${toBn(q.marks)}`:''}</span>${T.info&&(T.info.name||T.info.roll)?`<span>${esc(T.info.name||'')}${T.info.roll?' · রোল '+toBn(T.info.roll):''}</span>`:''}</div>
  <div id="qbox">${qView(q,T.answers[T.cur],null,{off,fix:T.fix[T.cur]})}</div></div>
  <div class="navq"><button class="btn" id="pv" ${T.cur===0?'disabled':''}>← আগের</button>${T.cur<n-1?`<button class="btn" id="nx">পরের →</button>`:''}</div>
  <button class="btn acc block" id="sub" style="margin-top:12px" ${off?'disabled':''}>${off?'জমা হচ্ছে…':'জমা দাও'}</button>
  ${T.leaves?`<p class="small center" style="color:var(--bad)">তুমি ${toBn(T.leaves)} বার টেস্ট ছেড়ে অন্য অ্যাপে গিয়েছ — স্যার এটা দেখতে পাবেন।</p>`:''}`;
  $('qbox').onclick=testClick;
  $view.querySelector('.dots').onclick=e=>{ const b=e.target.closest('[data-go]'); if(b){ T.cur=+b.dataset.go; renderTestQ(); } };
  $('pv').onclick=()=>{ T.cur--; renderTestQ(); };
  const nx=$('nx'); if(nx) nx.onclick=()=>{ T.cur++; renderTestQ(); };
  $('sub').onclick=async()=>{ const left=n-done;
    if(await confirmBox('জমা দেবে?',left>0?`${toBn(left)}টি প্রশ্নের উত্তর দাওনি। জমা দিলে আর বদলানো যাবে না।`:'জমা দিলে আর বদলানো যাবে না।','জমা দাও','ফিরে যাও')) submitTest(false); };
  const a=T.answers[T.cur];
  if(q.kind==='fix'&&a&&a.L&&!T.fix[T.cur]&&!off) lockFix(T.cur,a.p);
}
async function lockFix(i,picks){
  try{ const r=await rpcRetry('attempt_fix_opts',{p_token:T.token,p_i:i,p_picks:picks}); if(!r.ok) throw r.error||'server';
    T.fix[i]=r.opts; T.answers[i]=Object.assign({c:{}},T.answers[i],{L:true,p:r.p}); persistLocal(); }
  catch(e){ toast(errMsg(e),'err'); if(T.answers[i]&&!T.fix[i]) T.answers[i].L=false; }
  if(T&&T.state==='running'&&T.cur===i) renderTestQ();
}
function testClick(e){
  if(!T||T.state!=='running') return;
  const b=e.target.closest('button'); if(!b||b.disabled) return;
  const i=T.cur, q=T.items[i], n=T.items.length;
  const changed=()=>{ T.dirty=true; persistLocal(); saveSoon(); };
  if(b.dataset.act==='lock'){ const a=T.answers[i]; a.L=true; renderTestQ(); return; }
  if(b.dataset.t!=null){
    const t=+b.dataset.t;
    if(q.kind==='pick'){ const s=Array.isArray(T.answers[i])?T.answers[i].slice():[]; const k=s.indexOf(t);
      if(k>=0) s.splice(k,1); else { if(s.length>=q.n){ toast('সর্বোচ্চ '+toBn(q.n)+'টি বাছাই করা যাবে।','err'); return; } s.push(t); }
      T.answers[i]=s; }
    else if(q.kind==='fix'){ const a=T.answers[i]||{p:[],c:{}}; if(a.L) return; const s=(a.p||[]).slice(), k=s.indexOf(t);
      if(k>=0) s.splice(k,1); else { if(s.length>=q.n){ toast('সর্বোচ্চ '+toBn(q.n)+'টি অংশ চিহ্নিত করা যাবে।','err'); return; } s.push(t); }
      T.answers[i]={p:s,c:{}}; }
    changed(); return renderTestQ();
  }
  if(b.dataset.f!=null){ const a=T.answers[i]; a.c=Object.assign({},a.c,{[b.dataset.f]:b.dataset.a}); changed(); return renderTestQ(); }
  if(b.dataset.a!=null){
    if(q.kind==='two'){ const a=Object.assign({},T.answers[i]||{}); a[b.dataset.s]=b.dataset.a; T.answers[i]=a; changed(); return renderTestQ(); }
    T.answers[i]=b.dataset.a; changed(); renderTestQ();
    if(i<n-1) setTimeout(()=>{ if(T&&T.state==='running'&&T.cur===i){ T.cur++; renderTestQ(); } },300);
  }
}
async function submitTest(auto){
  if(!T||T.submitting) return;
  T.submitting=true; T.state='submitting'; stopTick();
  loading('উত্তর জমা হচ্ছে… পাতা বন্ধ কোরো না।');
  try{
    const r=await rpcRetry('submit_attempt',{p_token:T.token,p_answers:T.answers,p_tab_leaves:T.leaves},{tries:8});
    if(!r||!r.ok) throw (r&&r.error)||'server';
    store.del('ss_ans_'+T.token); store.del('ss_active');
    const tk=T.token; T=null; lock(false); renderResult(r,tk);
  }catch(e){
    T.submitting=false; T.state='running';
    $view.innerHTML=`<div class="card"><p>${esc(errMsg(e))}</p><p class="small muted">তোমার উত্তর ফোনে রাখা আছে। সংযোগ পেলে আবার চাপো।</p><button class="btn primary block" id="rt">আবার জমা দাও</button></div>`;
    $('rt').onclick=()=>submitTest(auto);
  }
}
async function showSubmitted(){
  const tk=T.token; store.del('ss_ans_'+tk); store.del('ss_active'); T=null; lock(false);
  try{ const r=await rpcRetry('get_result',{p_token:tk}); renderResult(r,tk); }
  catch(e){ $view.innerHTML=`<div class="card"><p>টেস্ট জমা হয়েছে। ফল দেখতে পরে “আমার টেস্টের ফল” খোলো।</p></div>`; }
}
function renderResult(r,tk){
  let h=`<div class="card score"><div class="muted">${esc(r.title||'')}</div>`;
  if(r.show_score&&r.score!=null) h+=`<div class="big">${toBn(r.score)}/${toBn(r.total)}</div><div class="stat"><span class="ok">সঠিক ${toBn(r.correct)}</span><span class="bad">ভুল ${toBn(r.wrong)}</span><span class="bl">ফাঁকা ${toBn(r.blank)}</span></div>`;
  else h+=`<div style="font-size:22px;font-weight:700;color:var(--pri)">✅ জমা হয়েছে</div><p class="muted">নম্বর দেখা যাবে স্যার টেস্ট বন্ধ করার পর।</p>`;
  if(r.auto) h+=`<p class="small muted">সময় শেষ হওয়ায় বা স্যার টেস্ট বন্ধ করায় তোমার দেওয়া উত্তরগুলো স্বয়ংক্রিয়ভাবে জমা হয়েছে।</p>`;
  h+='</div>';
  if(r.closed&&r.details){
    h+='<h3 class="h2">প্রশ্ন ও ব্যাখ্যা</h3>'+r.details.map((d,i)=>{ const res={g:d.g,key:Object.assign({answer:d.answer,sub:d.sub,explain:d.explain},d.key)};
      return `<div class="res ${resState(d,res)||'b'}" data-q="${d.id}"><div class="small muted">প্রশ্ন ${toBn(i+1)}${d.board?' · '+esc(d.board):''}</div>${qView(d,d.yours,res,{off:true})}</div>`; }).join('');
  } else h+=`<div class="note">সঠিক উত্তর ও ব্যাখ্যা দেখা যাবে স্যার টেস্ট বন্ধ করার পর। তখন “আমার টেস্টের ফল” থেকে দেখে নিয়ো।</div><button class="btn block" id="rf" style="margin-top:12px">🔄 আবার দেখো</button>`;
  h+=`<a class="btn primary block" href="#/" style="margin-top:12px">প্রথম পাতায় যাও</a>`;
  $view.innerHTML=h;
  const rf=$('rf'); if(rf) rf.onclick=()=>viewMyResult(tk);
  $view.querySelectorAll('[data-act="report"]').forEach(b=>b.onclick=()=>reportQ(+b.closest('[data-q]').dataset.q));
}
async function viewMyTests(){
  let my=store.get('ss_tests',[]).slice();
  $view.innerHTML=`<h2 class="h2">আমার টেস্টের ফল</h2><div id="mt"><span class="spin"></span></div>`;
  if(SES){ try{ const r=await call('my_tests',{p_token:tok()}); if(r&&r.ok) r.items.forEach(x=>{ if(!my.find(y=>y.token===x.token)) my.push({token:x.token,title:x.title,at:x.at}); }); }catch(e){} }
  my.sort((a,b)=>String(b.at).localeCompare(String(a.at)));
  $('mt').innerHTML=my.length?my.map(x=>`<a class="tile" href="#/mytests/${esc(x.token)}"><div class="ic" style="background:var(--blue-soft)">📋</div><div><h3>${esc(x.title)}</h3><p>${esc(fmtDateTime(x.at))}</p></div></a>`).join(''):'<p class="muted">এখনো কোনো টেস্ট দাওনি।</p>';
}
async function viewMyResult(tk){
  loading();
  try{ const r=await rpcRetry('get_result',{p_token:tk});
    if(!r.ok){ if(r.error==='not_submitted'){ store.set('ss_active',{token:tk,title:''}); location.hash='#/test/run'; return; } $view.innerHTML='<div class="card"><p>এই টেস্টটি আর পাওয়া যাচ্ছে না।</p></div>'; return; }
    renderResult(r,tk);
  }catch(e){ failBox(e,'#/mytests'); }
}

// ───── টেস্ট চলাকালীন সুরক্ষা ─────
document.addEventListener('visibilitychange',()=>{
  if(!T||T.state!=='running') return;
  if(document.visibilityState==='hidden'){ T.leaves++; T.dirty=true; persistLocal(); saveNow(); }
  else { toast('টেস্ট চলাকালীন অন্য অ্যাপে গিয়েছিলে — স্যার এটা দেখতে পাবেন।','err'); renderTestQ(); saveSoon(300); }
});
window.addEventListener('beforeunload',e=>{ if(T&&T.state==='running'){ persistLocal(); e.preventDefault(); e.returnValue=''; } else if(R&&!R.done){ e.preventDefault(); e.returnValue=''; } });
setInterval(()=>{ if(T&&T.state==='running'&&T.dirty) saveNow(); },20000);

// ───── শুরু ─────
applyMeta(); renderHeader();
route();
if(SES){ rpc('st_me',{p_token:tok()}).then(r=>{ if(r&&r.ok){ SES.me=r.me; store.set('bc_ses',SES); renderHeader(); } else if(r&&r.error==='session') setSes(null); }).catch(()=>{}); refreshWB(); rpc('st_ping',{p_token:tok(),p_activity:null}).catch(()=>{}); }
})();
