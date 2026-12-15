/* বাংলা চর্চা — শিক্ষক প্যানেল */
(function(){
'use strict';
const {CLASSES,GROUPS,LEVELS,store,toBn,toEn,esc,sentence,plain,cfg,auth,toast,confirmBox,fmtDateTime,serverNow,fmtClock}=SS;
const $v=document.getElementById('view');
const $=id=>document.getElementById(id);
let refreshT=null, tickT=null, CH=null;
const IDM={anonymous:'বেনামি (শুধু কোড)',either:'নাম বা রোল — যেকোনো একটি',both:'নাম ও রোল — দুটোই'};
const STAT={ready:'প্রস্তুত (চালু হয়নি)',running:'চলছে',closed:'বন্ধ'};
const PARTS={gadya:'গদ্য',kobita:'কবিতা',upanyas:'উপন্যাস',natok:'নাটক',byakoron:'ব্যাকরণ'};
const EXAMS=[['half','অর্ধবার্ষিক'],['annual','বার্ষিক'],['test','নির্বাচনি']];
const EXN={half:'অর্ধবার্ষিক',annual:'বার্ষিক',test:'নির্বাচনি'};
const EXO={half:0,annual:1,test:2};
const STYLES={general:'সাধারণ',multi:'বহুপদী সমাপ্তিসূচক',stim:'উদ্দীপকভিত্তিক',gyan:'জ্ঞানমূলক',onudhabon:'অনুধাবন',apply:'প্রয়োগ'};
const KINDS={mcq:'বহুনির্বাচনি',identify:'নিম্নরেখ শব্দের শ্রেণি',two:'দুই ধাপে নির্ণয়',pick:'অনুচ্ছেদ থেকে চিহ্নিত করা',fix:'অপপ্রয়োগ শুদ্ধকরণ',card:'লিখে অনুশীলন'};
const TYPE_ORDER=['mcq:general','mcq:multi','mcq:stim','mcq:gyan','mcq:onudhabon','mcq:apply','identify:general','two:apply','two:general','pick:apply','pick:general','fix:apply','fix:general','card:general'];
const typeLabel=k=>{ const [kind,style]=k.split(':'); return kind==='mcq'?(style==='general'?'সাধারণ বহুনির্বাচনি':STYLES[style]||style):(KINDS[kind]||kind); };
const typeSort=(a,b)=>{ const x=TYPE_ORDER.indexOf(a), y=TYPE_ORDER.indexOf(b); return (x<0?99:x)-(y<0?99:y); };
const A=(fn,args)=>auth.rpc(fn,args||{});
const errMsg=e=>{ if(!e) return 'সমস্যা হয়েছে'; if(e.code==='signed_out') return 'আবার লগইন করুন।'; if(e.code==='network') return 'ইন্টারনেট সংযোগ নেই।';
  const m=String(e.message||e);
  const map={not_admin:'আপনি অ্যাডমিন নন।',no_questions:'এই বাছাইয়ে প্রশ্ন পাওয়া যায়নি।',answer_not_in_options:'সঠিক উত্তরটি বিকল্পগুলোর মধ্যে নেই।',need_options:'বিকল্পগুলো দিন।',need_marker:'বাক্যে [[ ]] দিয়ে নিম্নরেখ অংশ দেখান।',need_tokens:'অনুচ্ছেদ লিখুন।',need_targets:'অন্তত একটি সঠিক শব্দ চিহ্নিত করুন।',need_errors:'অন্তত একটি ভুল অংশ চিহ্নিত করুন।',bad_error_options:'প্রতিটি ভুল অংশের শুদ্ধ রূপ ও বিকল্প দিন।',need_model:'নমুনা উত্তর লিখুন।',missing_text:'প্রশ্ন লিখুন।',bad_chapter:'অধ্যায় বাছাই করুন।',batch_in_use:'এই ব্যাচ এখনো একাদশ বা দ্বাদশে আছে — মোছা যাবে না।',bad_map:'ব্যাচের সাল ঠিক নয়।',bad_pin:'পিন হবে ৪ অঙ্কের।'};
  for(const k in map) if(m.includes(k)) return map[k];
  return 'সমস্যা: '+m; };
function clearTimers(){ clearInterval(refreshT); clearInterval(tickT); refreshT=tickT=null; }
const chipsHTML=(id,list,val,multi)=>`<div class="chips" id="${id}" data-multi="${multi?1:''}">${list.map(([v,t])=>`<button class="chip ${(multi?val.includes(v):val===v)?'on':''}" data-v="${esc(v)}">${esc(t)}</button>`).join('')}</div>`;
function chipBind(id,cb){ const el=$(id); if(!el) return; el.onclick=e=>{ const b=e.target.closest('.chip'); if(!b) return; if(el.dataset.multi){ b.classList.toggle('on'); } else { el.querySelectorAll('.chip').forEach(c=>c.classList.remove('on')); b.classList.add('on'); } cb&&cb(b.dataset.v); }; }
const chipV=id=>{ const el=$(id); const on=[...el.querySelectorAll('.chip.on')].map(b=>b.dataset.v); return el.dataset.multi?on:(on[0]||null); };
const studentUrl=()=>location.href.replace(/admin\.html.*$/,'').replace(/#.*$/,'').replace(/\/?$/,'/');
const loading=()=>{ $v.innerHTML='<div style="text-align:center;padding:40px"><span class="spin"></span></div>'; };
function fail(e){ if(e&&e.code==='signed_out'){ viewLogin(); return; } $v.innerHTML=`<div class="card"><p>${esc(errMsg(e))}</p><button class="btn" id="rt">আবার চেষ্টা</button></div>`; $('rt').onclick=route; }
function copy(t){ (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('কপি হয়েছে','ok')).catch(()=>{ const ta=document.createElement('textarea'); ta.value=t; document.body.appendChild(ta); ta.select(); try{document.execCommand('copy'); toast('কপি হয়েছে','ok');}catch(e){} ta.remove(); }); }
const avg=a=>a.length?Math.round(a.reduce((s,x)=>s+(+x||0),0)/a.length*10)/10:0;
const mins=s=>toBn(Math.round((s||0)/60));
const pctCls=p=>p<50?'lo':p<75?'md':'';
function ago(iso){ if(!iso) return '—'; const s=Math.max(0,(serverNow()-Date.parse(iso))/1000);
  return s<60?'এইমাত্র':s<3600?toBn(Math.floor(s/60))+' মিনিট আগে':s<86400?toBn(Math.floor(s/3600))+' ঘণ্টা আগে':toBn(Math.floor(s/86400))+' দিন আগে'; }
const bnDigitsToEn=s=>String(s).replace(/[০-৯]/g,d=>'০১২৩৪৫৬৭৮৯'.indexOf(d));
async function chapters(force){ if(!CH||force) CH=await A('admin_chapters'); return CH; }
const chName=id=>{ const c=CH&&CH.find(x=>x.id===id); return c?c.name:id; };
function chapterSelect(id,val,withAll){
  let h=`<select class="in" id="${id}">${withAll?'<option value="">সব অধ্যায়</option>':''}`;
  [1,2].forEach(p=>{ h+=`<optgroup label="বাংলা ${p===1?'প্রথম':'দ্বিতীয়'} পত্র">`+CH.filter(c=>c.paper===p).map(c=>`<option value="${c.id}" ${val===c.id?'selected':''}>${esc(c.name)} (${toBn(c.approved)}${c.draft?' + খসড়া '+toBn(c.draft):''})</option>`).join('')+'</optgroup>'; });
  return h+'</select>';
}

// ───────── লগইন ─────────
async function boot(){
  if(!cfg().ok){ $v.innerHTML='<div class="card"><h2>সংযোগ-তথ্য নেই</h2><p>config.js ফাইলে Supabase-এর ঠিকানা ও কী বসানো হয়নি।</p></div>'; return; }
  if(!auth.session()) return viewLogin();
  try{
    let w=await A('admin_whoami');
    if(!w.is_admin&&w.claimable){ w=await A('admin_claim'); toast('আপনি এই অ্যাপের অ্যাডমিন হলেন।','ok'); }
    if(!w.is_admin){ $v.innerHTML='<div class="card login"><h2>অনুমতি নেই</h2><p>এই অ্যাকাউন্টটি অ্যাডমিন নয়।</p><button class="btn" id="lo2">অন্য অ্যাকাউন্টে ঢুকুন</button></div>'; $('lo2').onclick=async()=>{ await auth.signOut(); boot(); }; return; }
    $('who').textContent=(auth.session()||{}).email||'';
    $('tabs').style.display=''; $('logout').style.display='';
    window.addEventListener('hashchange',route); route(); badges();
  }catch(e){ if(e.code==='signed_out') return viewLogin(); $v.innerHTML=`<div class="card"><p>${esc(errMsg(e))}</p><button class="btn" onclick="location.reload()">আবার চেষ্টা</button></div>`; }
}
async function badges(){ try{ const ov=await A('admin_overview'); const b=$('tb-bank'); const n=(ov.drafts||0)+(ov.reports||0); b.hidden=!n; b.textContent=toBn(n); }catch(e){} }
function viewLogin(){
  $('tabs').style.display='none'; $('logout').style.display='none';
  $v.innerHTML=`<div class="card login"><h2 style="margin-top:0">লগইন</h2>
  <label class="f" for="em">ইমেইল</label><input class="in" id="em" type="email" autocomplete="username">
  <label class="f" for="pw">পাসওয়ার্ড</label><input class="in" id="pw" type="password" autocomplete="current-password">
  <button class="btn primary" id="lg" style="width:100%;margin-top:16px">ঢুকুন</button><div id="le" style="margin-top:10px"></div></div>`;
  const go=async()=>{ const le=$('le'); le.innerHTML='<span class="spin"></span>';
    try{ await auth.signIn($('em').value.trim(),$('pw').value); boot(); }
    catch(e){ le.innerHTML=`<div class="note">${e.status===400?'ইমেইল বা পাসওয়ার্ড ভুল।':esc(errMsg(e))}</div>`; } };
  $('lg').onclick=go; $('pw').addEventListener('keydown',e=>{ if(e.key==='Enter') go(); });
}
$('logout').onclick=async()=>{ await auth.signOut(); location.hash=''; location.reload(); };

function route(){
  clearTimers();
  const p=(location.hash||'#/live').slice(2).split('/');
  const tab={new:'tests',test:'tests',import:'bank',learnset:'bank',reports:'bank',student:'students',roster:'students',practice:'settings'}[p[0]]||p[0]||'live';
  document.querySelectorAll('#tabs a').forEach(a=>a.classList.toggle('on',a.dataset.t===tab));
  window.scrollTo(0,0);
  switch(p[0]){
    case 'tests': return viewTests();
    case 'new': return viewNewTest();
    case 'test': return viewTest(+p[1]);
    case 'bank': return p[1]?viewQEdit(p[1]):viewBank();
    case 'import': return viewImport();
    case 'learnset': return viewLearnSet();
    case 'reports': return viewReports();
    case 'students': return viewStudents();
    case 'student': return viewStudent(+p[1]);
    case 'roster': return viewRoster();
    case 'practice': return viewPractice();
    case 'syllabus': return viewSyllabus();
    case 'mine': return viewMine();
    case 'settings': return viewSettings();
    default: return viewLive();
  }
}

// ───────── শিখি পাঠ: প্রশ্নসংখ্যা ─────────
async function viewLearnSet(){
  loading();
  let L; try{ L=await A('admin_lessons'); await chapters(); }catch(e){ return fail(e); }
  const by={}; L.forEach(l=>{ (by[l.chapter_id]=by[l.chapter_id]||[]).push(l); });
  let h=`<a href="#/bank" class="small">← প্রশ্নব্যাংক</a><h2 class="h2">শিখি পাঠ — অনুশীলনের প্রশ্নসংখ্যা</h2>
  <p class="small muted">প্রতিটি পাঠের শেষে “অনুশীলন শুরু করো” চাপলে কয়টি প্রশ্ন আসবে, এখানে ঠিক করুন। “গুলিয়ে যায় এমন” ঘরে লিখুন মোট প্রশ্নের কত ভাগ অন্য (বিভ্রান্তিকর) শ্রেণি থেকে আসবে — ০ দিলে শুধু ওই পাঠের প্রশ্ন আসবে। নতুন পাঠ যোগ করতে <a href="#/import">আমদানি</a> থেকে শিখি ফাইল দিন।</p>`;
  if(!L.length) h+=`<div class="card"><p>এখনো কোনো শিখি পাঠ আমদানি করা হয়নি।</p></div>`;
  Object.keys(by).forEach(ch=>{
    h+=`<div class="card"><b>${esc(chName(ch))}</b><table class="tb" style="margin-top:8px"><tr><th>পাঠ</th><th style="width:90px">প্রশ্নসংখ্যা</th><th style="width:120px">গুলিয়ে যায় এমন (%)</th></tr>`+
      by[ch].map(l=>`<tr data-ch="${esc(ch)}" data-id="${esc(l.id)}"><td>${esc(l.no||'')}. ${esc(l.title)}</td><td><input class="in num" data-k="n" value="${toBn(l.n)}" style="width:70px"></td><td>${l.has_mix?`<input class="in num" data-k="s" value="${toBn(Math.round(l.share*100))}" style="width:70px">`:'<span class="small muted">—</span>'}</td></tr>`).join('')+
      `</table><button class="btn primary" data-save="${esc(ch)}" style="margin-top:10px">সংরক্ষণ করুন</button></div>`;
  });
  $v.innerHTML=h;
  $v.querySelectorAll('[data-save]').forEach(b=>b.onclick=async()=>{ b.disabled=true;
    try{ for(const tr of $v.querySelectorAll(`tr[data-ch="${b.dataset.save}"]`)){
        const n=parseInt(toEn(tr.querySelector('[data-k=n]').value),10); if(!(n>=1&&n<=50)){ toast('প্রশ্নসংখ্যা ১ থেকে ৫০-এর মধ্যে দিন','err'); b.disabled=false; return; }
        const si=tr.querySelector('[data-k=s]'); let sh=null; if(si){ const v=parseInt(toEn(si.value),10); sh=Math.min(60,Math.max(0,isNaN(v)?0:v))/100; }
        await A('admin_lesson_set',{p_chapter:tr.dataset.ch,p_id:tr.dataset.id,p_n:n,p_share:sh}); }
      toast('সংরক্ষিত — শিক্ষার্থীরা অ্যাপ নতুন করে খুললে পরিবর্তন দেখবে','ok'); }
    catch(e){ toast(errMsg(e),'err'); } b.disabled=false; });
}

// ───────── আজকের চিত্র ─────────
async function viewLive(soft){
  if(!soft) loading();
  let lv,ov,hard,cc;
  try{ [lv,ov,hard,cc]=await Promise.all([A('admin_live'),A('admin_overview'),A('admin_hard_questions',{p_batch:null}),A('admin_class_chapters',{p_batch:null}),chapters()]); }
  catch(e){ if(!soft) fail(e); return; }
  if(location.hash&&!location.hash.startsWith('#/live')&&location.hash!=='#/') return;
  const y=window.scrollY, t=lv.today;
  const days={}; lv.days.forEach(d=>days[d.day]=d);
  const list=[]; const now=new Date(serverNow());
  for(let k=13;k>=0;k--){ const d=new Date(now.getTime()-k*864e5); const key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); list.push(Object.assign({key,d},days[key]||{active:0,seconds:0,answered:0})); }
  const maxA=Math.max(1,...list.map(x=>x.active));
  const ch=cc.map(x=>Object.assign(x,{p:x.seen?Math.round(x.right*100/x.seen):0,name:chName(x.chapter)})).sort((a,b)=>a.p-b.p);
  let h=`<h2 class="h2">আজকের চিত্র</h2>
  <div class="stats"><div class="stat"><b>${toBn(lv.online.length)}</b>এখন অ্যাপে</div><div class="stat"><b>${toBn(lv.in_test)}</b>এখন টেস্টে</div>
  <div class="stat"><b>${toBn(t.active)}</b>আজ চর্চা করেছে</div><div class="stat"><b>${mins(t.seconds)} মি.</b>আজ মোট সময়</div><div class="stat"><b>${toBn(t.answered)}</b>আজ উত্তর</div><div class="stat"><b>${toBn(lv.accounts)}</b>অ্যাকাউন্ট</div></div>
  ${ov.drafts||ov.reports?`<div class="row" style="margin-top:10px">${ov.drafts?`<a class="btn" href="#/bank" id="gdraft">📝 অনুমোদনের অপেক্ষায় ${toBn(ov.drafts)}টি প্রশ্ন</a>`:''}${ov.reports?`<a class="btn" href="#/reports">⚑ শিক্ষার্থীদের রিপোর্ট ${toBn(ov.reports)}টি</a>`:''}</div>`:''}
  <div class="grid2"><div class="card"><b><span class="dot"></span>এখন অ্যাপে আছে (${toBn(lv.online.length)})</b>
  ${lv.online.length?`<table class="tb" style="margin-top:6px"><tr><th>শিক্ষার্থী</th><th>কী করছে</th></tr>${lv.online.map(s=>`<tr class="click" data-st="${s.id}"><td>${esc(s.name)}<div class="small muted">${esc((s.class||'')+' · '+s.grp+' · রোল '+toBn(s.roll))}</div></td><td class="small">${esc(s.activity||'অ্যাপ খোলা')}<div class="muted">${ago(s.last_seen)}</div></td></tr>`).join('')}</table>`:'<p class="muted small">এখন কেউ অ্যাপে নেই।</p>'}
  <p class="small muted" style="margin-bottom:0">প্রতি ৩০ সেকেন্ডে নিজে থেকে হালনাগাদ হয়।</p></div>
  <div class="card"><b>গত ১৪ দিন — প্রতিদিন কতজন চর্চা করেছে</b><div class="bars">${list.map(x=>`<div class="${x.active?'':'z'}" style="height:${Math.max(2,Math.round(x.active*100/maxA))}%" title="${toBn(x.d.getDate())}: ${toBn(x.active)} জন, ${mins(x.seconds)} মিনিট"></div>`).join('')}</div>
  <div class="row small muted" style="justify-content:space-between"><span>১৪ দিন আগে</span><span>আজ</span></div>
  <p class="small">আজ নামবিহীন (অ্যাকাউন্ট ছাড়া) চর্চা: ${toBn(t.anon)} বার</p></div></div>
  <div class="grid2"><div class="card"><b>অধ্যায়ভিত্তিক ক্লাসের সঠিকের হার</b> <span class="small muted">(দুর্বল আগে)</span>
  ${ch.length?ch.map(x=>`<div style="margin:8px 0"><div class="row small" style="justify-content:space-between"><span>${esc(x.name)}</span><span>${toBn(x.p)}% · ${toBn(x.students)} জন · ${toBn(x.seen)} উত্তর</span></div><div class="barline"><i class="${pctCls(x.p)}" style="width:${x.p}%"></i></div></div>`).join(''):'<p class="muted small">এখনো তথ্য জমেনি।</p>'}</div>
  <div class="card"><b>যে প্রশ্নে সবচেয়ে বেশি ভুল</b> <span class="small muted">(কমপক্ষে ৩ বার দেওয়া)</span>
  ${hard.length?hard.slice(0,12).map(q=>`<div class="qitem small"><div>${sentence(q.text)}</div><div class="muted">${esc(chName(q.chapter))} · ভুলের হার ${toBn(Math.round(q.rate*100))}% · ${toBn(q.students)} জন <a href="#/bank/${q.qid}">দেখুন</a></div></div>`).join(''):'<p class="muted small">এখনো তথ্য জমেনি।</p>'}</div></div>
  <div class="card"><b>৭ দিনের বেশি অ্যাপ খোলেনি (${toBn(lv.idle.length)} জন)</b>
  ${lv.idle.length?`<details><summary style="cursor:pointer">তালিকা দেখুন</summary><table class="tb" style="margin-top:6px"><tr><th>শ্রেণি</th><th>বিভাগ</th><th>রোল</th><th>নাম</th><th>শেষ এসেছিল</th></tr>${lv.idle.map(s=>`<tr><td>${esc(s.class)}</td><td>${esc(s.grp)}</td><td>${toBn(s.roll)}</td><td>${esc(s.name)}</td><td>${s.last_seen?esc(fmtDateTime(s.last_seen)):'কখনো না'}</td></tr>`).join('')}</table></details>`:'<p class="muted small">সবাই নিয়মিত।</p>'}</div>`;
  $v.innerHTML=h;
  if(soft) window.scrollTo(0,y);
  $v.querySelectorAll('[data-st]').forEach(r=>r.onclick=()=>location.hash='#/student/'+r.dataset.st);
  const gd=$('gdraft'); if(gd) gd.onclick=()=>store.set('bc_bankf',Object.assign(store.get('bc_bankf',{}),{status:'draft'}));
  if(!soft){ clearInterval(refreshT); refreshT=setInterval(()=>{ if(!document.hidden) viewLive(true); },30000); }
}

// ───────── টেস্টের তালিকা ─────────
async function viewTests(){
  loading();
  try{
    const [list,ov]=await Promise.all([A('admin_list_tests'),A('admin_overview')]);
    let h=`<div class="row" style="justify-content:space-between"><h2 class="h2">টেস্ট</h2><a class="btn primary" href="#/new">＋ নতুন টেস্ট</a></div>
    <div class="stats"><div class="stat"><b>${toBn(ov.questions)}</b>অনুমোদিত প্রশ্ন (বোর্ড ${toBn(ov.board)})</div><div class="stat"><b>${toBn(ov.tests)}</b>মোট টেস্ট</div><div class="stat"><b>${toBn(ov.attempts)}</b>অংশগ্রহণ</div><div class="stat"><b>${toBn(ov.students)}</b>অ্যাকাউন্ট</div></div>
    <div class="note" style="margin-top:12px">শিক্ষার্থীদের লিংক: <b>${esc(studentUrl())}</b> <button class="btn sm" id="cp">কপি</button></div><div class="tlist">`;
    if(!list.length) h+='<div class="card muted">এখনো কোনো টেস্ট বানানো হয়নি। “নতুন টেস্ট” চাপুন।</div>';
    list.forEach(t=>{ h+=`<div class="card t" data-id="${t.id}"><div><b>${esc(t.title)}</b> <span class="badge b-${t.status}">${STAT[t.status]}</span>
      <div class="small muted">কোড ${toBn(t.code)} · ${t.class_filter==='সব'?'সব শ্রেণি':esc(t.class_filter)} · ${t.group_filter==='সব'?'সব বিভাগ':esc(t.group_filter)} · ${toBn(t.num_questions)}টি প্রশ্ন/নম্বর · ${toBn(t.duration_min)} মিনিট · ${esc(fmtDateTime(t.created_at))}</div></div>
      <div style="text-align:right;white-space:nowrap"><b>${toBn(t.submitted)}</b>/${toBn(t.joined)}<div class="small muted">জমা/ঢুকেছে</div></div></div>`; });
    $v.innerHTML=h+'</div>';
    $v.querySelectorAll('.t[data-id]').forEach(el=>el.onclick=()=>location.hash='#/test/'+el.dataset.id);
    $('cp').onclick=()=>copy(studentUrl());
  }catch(e){ fail(e); }
}

// ───────── নতুন টেস্ট ─────────
const PRESETS=[
  {id:'p1',t:'১ম পত্র বহুনির্বাচনি',paper:1,types:['mcq:general','mcq:multi','mcq:stim'],n:30,min:30,alloc:'weight'},
  {id:'p2',t:'১ম পত্র জ্ঞানমূলক',paper:1,types:['mcq:gyan'],n:20,min:10,alloc:'weight'},
  {id:'p3',t:'১ম পত্র অনুধাবন',paper:1,types:['mcq:onudhabon'],n:15,min:15,alloc:'weight'},
  {id:'p4',t:'২য় পত্র ব্যাকরণ',paper:2,types:[],n:0,min:0,alloc:'equal'}
];
async function viewNewTest(){
  loading();
  try{ await chapters(true); }catch(e){ return fail(e); }
  const d=new Date(); const today=toBn(String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0'));
  let picked=new Set(), qcache={};
  $v.innerHTML=`<a href="#/tests">← সব টেস্ট</a><h2 class="h2">নতুন টেস্ট</h2>
  <div class="card"><div class="grid2">
    <div><label class="f">শিরোনাম</label><input class="in" id="tt" value="ক্লাস টেস্ট — ${today}" maxlength="120"></div>
    <div><label class="f">প্রত্যেকে কয়টি প্রশ্ন / কত নম্বর</label><input class="in" id="tn" type="number" min="1" max="200" value="20"><div class="small muted">অপপ্রয়োগ, শব্দশ্রেণি বাছাই ইত্যাদিতে একটি প্রশ্নে একাধিক নম্বর থাকে।</div></div>
  </div>
  <label class="f">শ্রেণি</label>${chipsHTML('tc',[['সব','সব শ্রেণি'],...LEVELS.map(x=>[x,x])],'সব')}
  <label class="f">বিভাগ</label>${chipsHTML('tg',[['সব','সব বিভাগ'],...GROUPS.map(x=>[x,x])],'সব')}
  <label class="f">অ্যাকাউন্ট ছাড়া যারা ঢুকবে, তারা কীভাবে পরিচয় দেবে</label>${chipsHTML('ti',Object.entries(IDM),'either')}
  <div class="small muted">অ্যাকাউন্টে লগইন করা শিক্ষার্থীদের নাম-রোল নিজে থেকে যায়, আর টেস্ট বন্ধের পর তাদের ভুল ভুলের খাতায় যোগ হয়।</div>
  <label class="f">সময় (মিনিট)</label><div class="row">${chipsHTML('td',[['10','১০'],['20','২০'],['30','৩০'],['40','৪০'],['c','অন্য']],'20')}<input class="in num" id="tdc" type="number" min="1" max="180" placeholder="মিনিট" style="display:none"></div>
  <label class="f">ঘড়ি</label>${chipsHTML('tm',[['common','সবার একসঙ্গে (ক্লাসে)'],['individual','প্রত্যেকের আলাদা (বাড়ির কাজ)']],'common')}
  <label class="f">জমা দেওয়ার পরপরই শিক্ষার্থী নম্বর দেখবে?</label>${chipsHTML('ts',[['1','হ্যাঁ'],['0','না, টেস্ট বন্ধের পর']],'1')}
  </div>
  <div class="card"><h3 style="margin-top:0">প্রশ্ন</h3>${chipsHTML('qm',[['spec','অধ্যায় ধরে — প্রত্যেকে আলাদা প্রশ্ন পাবে'],['pick','নির্দিষ্ট প্রশ্ন নিজে বেছে']],'spec')}
  <div id="specbox"><div class="row" style="margin-top:12px"><span class="small muted">দ্রুত বাছাই:</span>${PRESETS.map(p=>`<button class="btn sm" data-pre="${p.id}">${esc(p.t)}</button>`).join('')}</div>
    <label class="f">কোন পরীক্ষার সিলেবাস</label><div class="row">${chipsHTML('sx',EXAMS,'half')}${chipsHTML('sc',[['1','আগের অংশসহ'],['0','শুধু নতুন অংশ']],'1')}</div>
    <div class="row" style="margin-top:8px"><button class="btn sm" data-fill="1">১ম পত্রের অধ্যায় বাছাই</button><button class="btn sm" data-fill="2">২য় পত্রের অধ্যায় বাছাই</button><button class="btn sm ghost" data-fill="0">সব খালি</button></div>
    <div class="cols2" id="chs" style="margin-top:8px">${[1,2].map(p=>`<div class="small" style="font-weight:700;color:var(--pri);margin-top:6px">বাংলা ${p===1?'প্রথম':'দ্বিতীয়'} পত্র</div>`+CH.filter(c=>c.paper===p).map(c=>`<label class="chk"><input type="checkbox" value="${c.id}" ${c.approved?'':'disabled'}>${esc(c.name)}<span class="n">${EXN[c.exam]} · ${toBn(c.approved)}</span></label>`).join('')).join('')}</div>
    <label class="f">প্রশ্নের ধরন <span class="small muted">(কিছু না বাছলে সব ধরন; লিখে অনুশীলনের কার্ড টেস্টে আসে না)</span></label><div class="chips" id="qt" data-multi="1"></div>
    <label class="f">অধ্যায়ের মধ্যে ভাগ</label>${chipsHTML('qa',[['weight','বোর্ডের গুরুত্ব অনুযায়ী (সিলেবাস পাতার “গুরুত্ব”)'],['equal','সব অধ্যায়ে সমান']],'weight')}
    <label class="cbx" style="margin-top:10px"><input type="checkbox" id="qb">শুধু বোর্ড প্রশ্ন</label>
    <p class="note" id="avail" style="margin-top:10px"></p></div>
  <div id="pickbox" style="display:none"><div class="row" style="margin-top:12px"><div style="flex:1;min-width:240px">${chapterSelect('pc','',false)}</div><span class="small" id="pn"></span></div>
    <div class="row" style="margin:8px 0"><button class="btn sm" id="pa1">এই অধ্যায়ের সব</button><button class="btn sm" id="pa0">এই অধ্যায়ের সব বাদ</button></div>
    <div id="plist" class="scroll" style="padding:6px;max-height:55vh"></div>
    <label class="cbx" style="margin-top:10px"><input type="checkbox" id="same">সবাই একই প্রশ্ন পাবে (ক্রম আলাদা)। না দিলে প্রত্যেকে বাছাই থেকে এলোমেলো আলাদা প্রশ্ন পাবে।</label></div>
  </div>
  <button class="btn primary" id="create" style="width:100%">টেস্ট তৈরি করুন</button>`;
  ['tc','tg','ti','tm','ts','qa'].forEach(i=>chipBind(i));
  chipBind('td',()=>{ $('tdc').style.display=chipV('td')==='c'?'':'none'; });
  chipBind('qm',v=>{ $('specbox').style.display=v==='spec'?'':'none'; $('pickbox').style.display=v==='pick'?'':'none'; if(v==='pick') loadPick(); });
  chipBind('sx'); chipBind('sc');
  const boxes=()=>[...$v.querySelectorAll('#chs input')];
  const selCh=()=>boxes().filter(b=>b.checked).map(b=>b.value);
  function drawTypes(keep){
    const keys=new Set(); selCh().forEach(id=>{ const c=CH.find(x=>x.id===id); Object.keys(c.by||{}).forEach(k=>{ if(!k.startsWith('card')) keys.add(k); }); });
    const cur=new Set(keep||chipV('qt'));
    $('qt').innerHTML=[...keys].sort(typeSort).map(k=>`<button class="chip ${cur.has(k)?'on':''}" data-v="${k}">${esc(typeLabel(k))}</button>`).join('')||'<span class="small muted">আগে অধ্যায় বাছাই করুন</span>';
    avail();
  }
  function avail(){
    const types=chipV('qt'); let n=0;
    selCh().forEach(id=>{ const c=CH.find(x=>x.id===id); Object.entries(c.by||{}).forEach(([k,v])=>{ if(!k.startsWith('card')&&(!types.length||types.includes(k))) n+=v; }); });
    $('avail').innerHTML=selCh().length?`বাছাই করা ${toBn(selCh().length)}টি অধ্যায়ে এই ধরনের অনুমোদিত প্রশ্ন আছে প্রায় <b>${toBn(n)}টি</b>। প্রত্যেক শিক্ষার্থী এখান থেকে অধ্যায়ের অনুপাতে আলাদা প্রশ্ন পাবে।`:'অধ্যায় বাছাই করুন।';
  }
  $('chs').onchange=()=>drawTypes(); chipBind('qt',avail);
  const fill=p=>{ const ex=chipV('sx'), cum=chipV('sc')==='1'; boxes().forEach(b=>{ const c=CH.find(x=>x.id===b.value); if(p===0) b.checked=false; else if(c.paper===p&&!b.disabled) b.checked=cum?EXO[c.exam]<=EXO[ex]:c.exam===ex; }); drawTypes(); };
  $v.querySelectorAll('[data-fill]').forEach(b=>b.onclick=()=>fill(+b.dataset.fill));
  $v.querySelectorAll('[data-pre]').forEach(b=>b.onclick=()=>{
    const p=PRESETS.find(x=>x.id===b.dataset.pre);
    boxes().forEach(x=>x.checked=false); fill(p.paper); drawTypes(p.types);
    document.querySelectorAll('#qa .chip').forEach(c=>c.classList.toggle('on',c.dataset.v===p.alloc));
    let n=p.n, mn=p.min; if(!n){ n=Math.max(5,selCh().length*5); mn=Math.round(n*1.5); }
    $('tn').value=n; document.querySelectorAll('#td .chip').forEach(c=>c.classList.toggle('on',c.dataset.v==='c')); $('tdc').style.display=''; $('tdc').value=mn;
    $('tt').value=p.t+' মডেল টেস্ট — '+today;
  });
  drawTypes();
  async function loadPick(){
    const ch=$('pc').value; const pl=$('plist');
    if(!qcache[ch]){ pl.innerHTML='<span class="spin"></span>'; try{ const r=await A('admin_qlist',{p:{chapter:ch,status:'approved',limit:1000}}); qcache[ch]=r.items.filter(q=>q.active&&q.in_test&&q.kind!=='card'); }catch(e){ pl.innerHTML=esc(errMsg(e)); return; } }
    pl.innerHTML=qcache[ch].map(q=>`<label class="cbx qitem" style="align-items:flex-start"><input type="checkbox" data-id="${q.id}" ${picked.has(q.id)?'checked':''}><div style="flex:1">${qPreview(q,true)}</div></label>`).join('')||'<p class="muted">এই অধ্যায়ে টেস্টের উপযোগী অনুমোদিত প্রশ্ন নেই।</p>';
    $('pn').textContent='বাছাই হয়েছে মোট '+toBn(picked.size)+'টি';
  }
  $('pc').onchange=loadPick;
  $('plist').onchange=e=>{ const c=e.target.closest('[data-id]'); if(!c) return; c.checked?picked.add(+c.dataset.id):picked.delete(+c.dataset.id); $('pn').textContent='বাছাই হয়েছে মোট '+toBn(picked.size)+'টি'; };
  $('pa1').onclick=()=>{ (qcache[$('pc').value]||[]).forEach(q=>picked.add(q.id)); loadPick(); };
  $('pa0').onclick=()=>{ (qcache[$('pc').value]||[]).forEach(q=>picked.delete(q.id)); loadPick(); };
  $('create').onclick=async()=>{
    const dur=chipV('td')==='c'?+$('tdc').value:+chipV('td'), n=+$('tn').value, mode=chipV('qm');
    if(!(n>=1&&n<=200)) return toast('প্রশ্ন/নম্বর ১ থেকে ২০০ দিন','err');
    if(!(dur>=1&&dur<=180)) return toast('সময় ১ থেকে ১৮০ মিনিট দিন','err');
    const p={title:$('tt').value,num_questions:n,duration_min:dur,class_filter:chipV('tc'),group_filter:chipV('tg'),identity_mode:chipV('ti'),timer_mode:chipV('tm'),show_score:chipV('ts')==='1'};
    if(mode==='spec'){ if(!selCh().length) return toast('অধ্যায় বাছাই করুন','err'); p.spec={chapters:selCh(),types:chipV('qt'),alloc:chipV('qa'),board_only:$('qb').checked}; }
    else { if(!picked.size) return toast('কোনো প্রশ্ন বাছাই হয়নি','err'); p.question_ids=[...picked]; p.same_questions=$('same').checked; }
    const btn=$('create'); btn.disabled=true;
    try{ const r=await A('admin_create_test',{p}); toast('টেস্ট তৈরি হয়েছে','ok'); location.hash='#/test/'+r.id; }catch(e){ btn.disabled=false; toast(errMsg(e),'err'); }
  };
}

// ───────── একটি টেস্ট ─────────
async function viewTest(id){
  loading();
  let d;
  const load=async()=>{ d=await A('admin_test_detail',{p_id:id}); };
  try{ await load(); await chapters(); }catch(e){ return fail(e); }
  render();
  refreshT=setInterval(async()=>{ if(document.hidden) return; try{ await load(); render(true); }catch(e){} },8000);
  tickT=setInterval(tick,1000);
  function tick(){
    const el=$('clk'); if(!el||!d) return; const t=d.test, now=serverNow();
    if(t.status!=='running') return;
    const st=Date.parse(t.starts_at), en=t.ends_at?Date.parse(t.ends_at):null;
    if(now<st) el.innerHTML='প্রশ্ন খুলবে আর <b>'+fmtClock(st-now)+'</b> পরে';
    else if(en&&now<en) el.innerHTML='শেষ হতে বাকি <b>'+fmtClock(en-now)+'</b>';
    else if(en) el.innerHTML='<b>সময় শেষ।</b> সবার উত্তর জমা হয়েছে কি না দেখে “টেস্ট বন্ধ করুন” চাপুন।';
    else el.innerHTML='চলছে — প্রত্যেকে প্রশ্ন খোলার সময় থেকে '+toBn(t.duration_min)+' মিনিট পাবে।';
  }
  function render(soft){
    const t=d.test, at=d.attempts, sub=at.filter(a=>a.submitted_at).length, y=window.scrollY;
    const spec=t.spec;
    let h=`<div class="row" style="justify-content:space-between"><a href="#/tests">← সব টেস্ট</a><span class="badge b-${t.status}">${STAT[t.status]}</span></div>
    <h2 class="h2">${esc(t.title)}</h2>
    <div class="card" style="text-align:center"><div class="muted small">শিক্ষার্থীরা এই কোড দিয়ে ঢুকবে</div><div class="code">${esc(t.code)}</div><div class="codebn">${toBn(t.code)}</div>
    <div class="small muted" style="margin-top:6px">${t.class_filter==='সব'?'সব শ্রেণি':esc(t.class_filter)} · ${t.group_filter==='সব'?'সব বিভাগ':esc(t.group_filter)} · ${esc(IDM[t.identity_mode])} · ${toBn(t.num_questions)}টি প্রশ্ন/নম্বর · ${toBn(t.duration_min)} মিনিট · ${t.timer_mode==='common'?'সবার ঘড়ি একসঙ্গে':'প্রত্যেকের আলাদা ঘড়ি'}</div>
    <div class="small muted">${spec?'অধ্যায়: '+esc((spec.chapters||[]).map(chName).join(', '))+((spec.types||[]).length?' · ধরন: '+esc(spec.types.map(typeLabel).join(', ')):''):'বাছাই করা প্রশ্ন: '+toBn(t.pool_size)+'টি'}</div>
    <div id="clk" style="margin-top:8px;font-size:18px"></div></div>`;
    if(t.status==='ready') h+=`<div class="card"><b>টেস্ট চালু করুন</b><p class="small muted">চালু করলে কোডটি কাজ শুরু করবে। শিক্ষার্থীদের ঢোকার সময় দিতে চাইলে কয়েক মিনিট পরে প্রশ্ন খোলার ব্যবস্থা রাখুন — তারা অপেক্ষার পাতায় উল্টো গণনা দেখবে।</p>
      ${chipsHTML('dl',[['0','এখনই প্রশ্ন খুলুক'],['1','১ মিনিট পর'],['2','২ মিনিট পর'],['3','৩ মিনিট পর'],['5','৫ মিনিট পর']],'2')}
      <button class="btn primary" id="start" style="margin-top:12px;width:100%">▶ চালু করুন</button></div>`;
    h+=`<div class="stats"><div class="stat"><b>${toBn(at.length)}</b>ঢুকেছে</div><div class="stat"><b>${toBn(sub)}</b>জমা দিয়েছে</div><div class="stat"><b>${toBn(at.length-sub)}</b>চলছে</div>
    ${sub?`<div class="stat"><b>${toBn(avg(at.filter(a=>a.submitted_at).map(a=>a.score)))}</b>গড় নম্বর</div>`:''}</div>
    <div class="row" style="margin:12px 0">${t.status==='running'?'<button class="btn danger" id="close">■ টেস্ট বন্ধ করুন</button>':''}${at.length?'<button class="btn acc" id="xl">⬇ Excel ফাইল নামান</button>':''}${t.status!=='running'?'<button class="btn" id="del">টেস্ট মুছুন</button>':''}</div>
    ${t.status==='closed'?'<div class="note">টেস্ট বন্ধ। শিক্ষার্থীরা এখন “আমার টেস্টের ফল”-এ সঠিক উত্তর ও ব্যাখ্যা দেখতে পাচ্ছে; অ্যাকাউন্টধারীদের ভুল তাদের ভুলের খাতায় যোগ হয়েছে।</div>':''}
    <div id="ana"></div>
    <h3>শিক্ষার্থী (${toBn(at.length)})</h3>
    <div class="scroll"><table class="tb"><thead><tr><th>#</th><th>শ্রেণি</th><th>বিভাগ</th><th>রোল</th><th>নাম</th><th>উত্তর</th><th>অবস্থা</th><th>নম্বর</th><th title="টেস্ট চলাকালীন অন্য অ্যাপে যাওয়া বা পাতা বন্ধ করা">অ্যাপ ছেড়েছে</th><th>মন্তব্য</th><th></th></tr></thead><tbody>
    ${at.map((a,i)=>`<tr><td>${toBn(i+1)}</td><td>${esc(a.class||'')}</td><td>${esc(a.grp||'')}</td><td>${a.roll?toBn(a.roll):'—'}</td><td>${esc(a.name||'—')}</td><td>${toBn(a.answered)}/${toBn(a.items)}</td>
      <td>${a.submitted_at?(a.auto?'<span class="muted">স্বয়ংক্রিয় জমা</span>':'<span class="ok">জমা ✓</span>'):(a.started_at&&Date.parse(a.started_at)<=serverNow()?'চলছে':'অপেক্ষায়')}</td>
      <td>${a.score!=null?`<b>${toBn(a.score)}</b>/${toBn(a.total)}`:''}</td><td>${a.tab_leaves?`<span class="bad">${toBn(a.tab_leaves)} বার</span>`:'—'}</td><td class="small">${esc(a.flags||'')}</td>
      <td><button class="btn sm" data-reset="${a.id}" title="এই শিক্ষার্থীর প্রচেষ্টা মুছে আবার দিতে দিন">আবার দিতে দিন</button></td></tr>`).join('')||'<tr><td colspan="11" class="muted">এখনো কেউ ঢোকেনি</td></tr>'}
    </tbody></table></div>`;
    $v.innerHTML=h; if(soft) window.scrollTo(0,y); tick();
    if(t.status==='ready'){ chipBind('dl'); $('start').onclick=async()=>{ try{ await A('admin_start_test',{p_id:id,p_delay_min:+chipV('dl')}); toast('টেস্ট চালু হয়েছে','ok'); await load(); render(); }catch(e){ toast(errMsg(e),'err'); } }; }
    const cl=$('close'); if(cl) cl.onclick=async()=>{
      if(!(await confirmBox('টেস্ট বন্ধ করবেন?','যারা এখনো জমা দেয়নি, তাদের যতটুকু উত্তর দেওয়া আছে তা স্বয়ংক্রিয়ভাবে জমা হবে। এরপর শিক্ষার্থীরা সঠিক উত্তর ও ব্যাখ্যা দেখতে পাবে।','বন্ধ করুন','না',true))) return;
      try{ await A('admin_close_test',{p_id:id}); toast('টেস্ট বন্ধ হয়েছে','ok'); await load(); render(); }catch(e){ toast(errMsg(e),'err'); } };
    const xl=$('xl'); if(xl) xl.onclick=()=>exportTest(id);
    const del=$('del'); if(del) del.onclick=async()=>{
      if(!(await confirmBox('টেস্ট মুছবেন?','এই টেস্ট ও সব শিক্ষার্থীর উত্তর চিরতরে মুছে যাবে। আগে Excel নামিয়ে রাখা ভালো।','মুছে ফেলুন','না',true))) return;
      try{ await A('admin_delete_test',{p_id:id}); toast('মুছে ফেলা হয়েছে'); location.hash='#/tests'; }catch(e){ toast(errMsg(e),'err'); } };
    $v.querySelectorAll('[data-reset]').forEach(b=>b.onclick=async()=>{
      if(!(await confirmBox('আবার দিতে দেবেন?','এই শিক্ষার্থীর বর্তমান উত্তর ও নম্বর মুছে যাবে; সে আবার কোড দিয়ে ঢুকতে পারবে।','হ্যাঁ, মুছুন','না',true))) return;
      try{ await A('admin_reset_attempt',{p_attempt:b.dataset.reset}); toast('মুছে দেওয়া হয়েছে'); await load(); render(); }catch(e){ toast(errMsg(e),'err'); } });
    if(!soft&&sub) loadAnalysis();
  }
  async function loadAnalysis(){
    try{ const ex=await A('admin_test_export',{p_id:id}); const an=analyse(ex); const el=$('ana'); if(!el) return;
      el.innerHTML=`<div class="card"><h3 style="margin-top:0">অধ্যায়ভিত্তিক ফল</h3>${an.chs.map(c=>`<div class="row" style="margin:6px 0"><span style="width:200px">${esc(c.name)}</span><div class="barline" style="flex:1"><i class="${pctCls(c.pct)}" style="width:${c.pct}%"></i></div><span style="width:60px;text-align:right">${toBn(c.pct)}%</span></div>`).join('')}
      <h3>সবচেয়ে বেশি ভুল হয়েছে</h3>${an.qs.filter(q=>q.n).sort((a,b)=>a.pct-b.pct).slice(0,8).map(q=>`<div class="qitem small">${q.stem?`<div class="stem">${sentence(q.stem)}</div>`:''}${sentence(q.text)}<div class="muted">সঠিক: ${esc(q.answer||'')} · পূর্ণ নম্বর পেয়েছে ${toBn(q.pct)}% (${toBn(q.n)} জনের মধ্যে)${q.topWrong?` · বেশি দেওয়া ভুল উত্তর: ${esc(q.topWrong)}`:''}</div></div>`).join('')}</div>`;
    }catch(e){}
  }
}
function analyse(ex){
  const Q={}; ex.questions.forEach(q=>Q[q.id]=Object.assign({n:0,right:0,wrong:0,blank:0,s:0,m:0,wrongs:{}},q));
  ex.attempts.forEach(a=>(a.items||[]).forEach(it=>{ const q=Q[it.q]; if(!q) return; q.n++; q.s+=it.s||0; q.m+=it.m||0;
    if(it.blank) q.blank++; else if(it.ok) q.right++; else { q.wrong++; if(it.a) q.wrongs[it.a]=(q.wrongs[it.a]||0)+1; } }));
  const qs=Object.values(Q).map(q=>{ const tw=Object.entries(q.wrongs).sort((a,b)=>b[1]-a[1])[0]; return Object.assign(q,{pct:q.n?Math.round(q.right/q.n*100):0,topWrong:tw?tw[0]:''}); });
  const cm={}; qs.forEach(q=>{ const k=q.chapter||'—'; const c=cm[k]||(cm[k]={name:q.chapter_name||k,s:0,m:0}); c.s+=q.s; c.m+=q.m; });
  const chs=Object.values(cm).filter(c=>c.m).map(c=>Object.assign(c,{pct:Math.round(c.s/c.m*100)})).sort((a,b)=>a.pct-b.pct);
  return {qs,chs};
}
async function exportTest(id){
  try{
    toast('Excel তৈরি হচ্ছে…');
    const ex=await A('admin_test_export',{p_id:id}); const t=ex.test; const an=analyse(ex);
    const dm=(a,b)=>a&&b?Math.round((Date.parse(b)-Date.parse(a))/6000)/10:'';
    const R=[['ক্রম','শ্রেণি','বিভাগ','রোল','নাম','অ্যাকাউন্ট','প্রাপ্ত নম্বর','মোট','পুরো ঠিক','ভুল/আংশিক','ফাঁকা','শতকরা','সময় লেগেছে (মিনিট)','জমার ধরন','জমার সময়','অ্যাপ ছেড়েছে (বার)','মন্তব্য']];
    ex.attempts.forEach((a,i)=>R.push([i+1,a.class||'',a.grp||'',a.roll?(isNaN(+a.roll)?a.roll:+a.roll):'',a.name||'',a.account?'হ্যাঁ':'না',a.score??'',a.total??'',a.correct??'',a.wrong??'',a.blank??'',a.total?Math.round((a.score||0)/a.total*100):'',dm(a.started_at,a.submitted_at),a.submitted_at?(a.auto?'স্বয়ংক্রিয়':'নিজে'):'জমা হয়নি',a.submitted_at?bnDigitsToEn(fmtDateTime(a.submitted_at)):'',a.tab_leaves||0,a.flags||'']));
    const Qs=[['অধ্যায়','ধরন','উদ্দীপক','প্রশ্ন','সঠিক উত্তর','উৎস','কতজন পেয়েছে','পুরো ঠিক','ভুল','ফাঁকা','পুরো ঠিকের হার (%)','সবচেয়ে বেশি দেওয়া ভুল উত্তর']];
    an.qs.sort((a,b)=>a.pct-b.pct).forEach(q=>Qs.push([q.chapter_name||'',typeLabel(q.kind+':'+(q.style||'general')),plain(q.stem||''),plain(q.text),q.answer||'',q.source||'',q.n,q.right,q.wrong,q.blank,q.pct,q.topWrong]));
    const C=[['অধ্যায়','প্রাপ্ত নম্বর','পূর্ণমান','হার (%)']]; an.chs.forEach(c=>C.push([c.name,c.s,c.m,c.pct]));
    const QM={}; ex.questions.forEach(q=>QM[q.id]=q);
    const D=[['শ্রেণি','বিভাগ','রোল','নাম','প্রশ্ন নং','অধ্যায়','প্রশ্ন','শিক্ষার্থীর উত্তর','সঠিক উত্তর','প্রাপ্ত','পূর্ণমান','ফল']];
    ex.attempts.forEach(a=>(a.items||[]).forEach((it,k)=>{ const q=QM[it.q]||{}; D.push([a.class||'',a.grp||'',a.roll||'',a.name||'',k+1,q.chapter_name||'',plain(q.text||''),it.a||'',q.answer||'',it.s,it.m,it.blank?'ফাঁকা':it.ok?'সঠিক':it.s?'আংশিক':'ভুল']); }));
    const info=[['বিষয়','তথ্য'],['টেস্ট',t.title],['কোড',t.code],['শ্রেণি',t.class_filter],['বিভাগ',t.group_filter],['প্রশ্ন/নম্বর (প্রত্যেকে)',t.num_questions],['সময় (মিনিট)',t.duration_min],['শুরু',fmtDateTime(t.starts_at)],['অবস্থা',STAT[t.status]],['অংশগ্রহণকারী',ex.attempts.length],['গড় নম্বর',avg(ex.attempts.filter(a=>a.score!=null).map(a=>a.score))]];
    XLSX.download(`${t.title} - ফলাফল`,[
      {name:'ফলাফল',rows:R,widths:[6,9,14,8,24,9,11,7,9,10,7,8,12,12,18,12,26]},
      {name:'প্রশ্নভিত্তিক বিশ্লেষণ',rows:Qs,widths:[20,16,40,50,22,20,12,9,8,8,14,24],wrap:[2,3]},
      {name:'অধ্যায়ভিত্তিক',rows:C,widths:[28,12,10,10]},
      {name:'বিস্তারিত উত্তর',rows:D,widths:[9,14,8,22,8,18,50,24,24,7,8,8],wrap:[6]},
      {name:'টেস্টের তথ্য',rows:info,widths:[22,40]}
    ]);
  }catch(e){ toast(errMsg(e),'err'); }
}

// ───────── প্রশ্নের ছোট রূপ ─────────
function qPreview(q,compact){
  const P=q.payload||{}, K=q.akey||{};
  let h='';
  if(q.stem) h+=`<div class="stem">${compact&&q.stem.length>160?esc(q.stem.slice(0,160))+'…':sentence(q.stem).replace(/\n/g,'<br>')}</div>`;
  h+=`<div>${sentence(q.text).replace(/\n/g,'<br>')}</div>`;
  if(q.kind==='mcq') h+=`<div class="opts small">${(q.options||[]).map((o,i)=>`<span class="${o===q.answer?'c':''}">${'কখগঘঙচ'[i]}) ${esc(o)}</span>`).join('')}</div>`;
  if(q.kind==='identify') h+=`<div class="small">উত্তর: <b class="ok">${esc(q.answer)}</b>${q.sub?' · '+esc(q.sub):''}</div>`;
  if(q.kind==='two'){ const s1=P.s1||{}, s2=P.s2||{};
    h+=`<div class="opts small">১. ${esc(s1.prompt||'')}: ${(s1.options||[]).map(o=>`<span class="${o===K.a1?'c':''}">${esc(o)}</span>`).join('')}</div><div class="opts small">২. ${esc(s2.prompt||'')}: ${(s2.options||[]).map(o=>`<span class="${o===K.a2?'c':''}">${esc(o)}</span>`).join('')}</div>`; }
  if(q.kind==='pick'){ const t=new Set((K.t||[]).map(Number)); h+=`<div>${(P.tokens||[]).map((w,i)=>`<span class="tok ${t.has(i)?'t':''}">${esc(w)}</span>`).join(' ')}</div>`; }
  if(q.kind==='fix'){ const E=K.e||{}; h+=`<div>${(P.tokens||[]).map((w,i)=>`<span class="tok ${E[i]?'e':''}">${esc(w)}</span>`).join(' ')}</div><div class="small">${Object.keys(E).map(i=>`${esc(P.tokens[i])} → <b class="ok">${esc(E[i].c)}</b>${E[i].t?' ('+esc(E[i].t)+')':''}`).join(' · ')}</div>${!compact&&K.full?`<div class="model small">${esc(K.full)}</div>`:''}`; }
  if(q.kind==='card'&&!compact) h+=`<div class="model small">${esc(K.model||'')}</div>`;
  if(q.explain&&!compact) h+=`<div class="small muted">ব্যাখ্যা: ${esc(q.explain)}</div>`;
  return h;
}

// ───────── প্রশ্নব্যাংক ─────────
async function viewBank(){
  loading();
  let ov; try{ await chapters(true); ov=await A('admin_overview'); }catch(e){ return fail(e); }
  const f=Object.assign({chapter:'',status:'',kind:'',style:'',q:''},store.get('bc_bankf',{}));
  $v.innerHTML=`<div class="row" style="justify-content:space-between"><h2 class="h2">প্রশ্নব্যাংক</h2><div class="row"><a class="btn" href="#/reports">⚑ রিপোর্ট${ov.reports?' ('+toBn(ov.reports)+')':''}</a><a class="btn" href="#/learnset">📖 শিখি পাঠ</a><a class="btn" href="#/import">⬆ আমদানি</a><a class="btn primary" href="#/bank/new">＋ নতুন প্রশ্ন</a></div></div>
  ${ov.drafts?`<div class="info">অনুমোদনের অপেক্ষায় <b>${toBn(ov.drafts)}টি</b> খসড়া প্রশ্ন আছে। খসড়া প্রশ্ন শিক্ষার্থীরা দেখে না। দেখে ঠিক থাকলে টিক দিয়ে “অনুমোদন দিন” চাপুন।</div>`:''}
  <div class="card"><div class="grid3">
   <div><label class="f">অধ্যায়</label>${chapterSelect('fc',f.chapter,true)}</div>
   <div><label class="f">অবস্থা</label><select class="in" id="fs"><option value="">সব</option><option value="approved" ${f.status==='approved'?'selected':''}>অনুমোদিত</option><option value="draft" ${f.status==='draft'?'selected':''}>খসড়া</option></select></div>
   <div><label class="f">ধরন</label><select class="in" id="fk"><option value="">সব</option>${Object.entries(KINDS).map(([k,t])=>`<option value="${k}" ${f.kind===k?'selected':''}>${t}</option>`).join('')}</select></div>
   <div><label class="f">শৈলী</label><select class="in" id="fy"><option value="">সব</option>${Object.entries(STYLES).map(([k,t])=>`<option value="${k}" ${f.style===k?'selected':''}>${t}</option>`).join('')}</select></div>
   <div style="grid-column:span 2"><label class="f">খুঁজুন</label><input class="in" id="fq" value="${esc(f.q)}" placeholder="প্রশ্ন বা উদ্দীপকের কোনো শব্দ"></div>
  </div></div>
  <div class="sticky row"><label class="cbx"><input type="checkbox" id="all">সব</label><span class="small muted" id="selN"></span>
   <button class="btn sm primary" data-bulk="approved">✓ অনুমোদন দিন</button><button class="btn sm" data-bulk="draft">খসড়ায় ফেরান</button><button class="btn sm" data-bulk="inactive">নিষ্ক্রিয়</button><button class="btn sm" data-bulk="active">সক্রিয়</button><button class="btn sm danger" data-bulk="delete">খসড়া মুছুন</button></div>
  <div id="bl"></div>`;
  let items=[], total=0, off=0;
  const sel=new Set();
  const getF=()=>({chapter:$('fc').value,status:$('fs').value,kind:$('fk').value,style:$('fy').value,q:$('fq').value.trim()});
  async function load(more){
    const F=getF(); store.set('bc_bankf',F);
    if(!more){ off=0; items=[]; sel.clear(); $('bl').innerHTML='<span class="spin"></span>'; }
    try{ const r=await A('admin_qlist',{p:Object.assign({limit:100,offset:off},F)}); total=r.total; items=items.concat(r.items); off+=r.items.length; }catch(e){ $('bl').innerHTML=esc(errMsg(e)); return; }
    draw();
  }
  function draw(){
    $('bl').innerHTML=`<p class="muted small">${toBn(total)}টি প্রশ্নের মধ্যে ${toBn(items.length)}টি দেখানো হচ্ছে</p>`+items.map(q=>`<div class="qitem ${q.active?'':'off'} ${q.status==='draft'?'draft':''}"><div class="row" style="align-items:flex-start;flex-wrap:nowrap">
      <input type="checkbox" data-sel="${q.id}" ${sel.has(q.id)?'checked':''} style="width:18px;height:18px;margin-top:4px;flex:none">
      <div style="flex:1;min-width:0"><div class="row small" style="gap:6px;margin-bottom:3px"><span class="muted">#${toBn(q.id)}</span><span class="badge b-g">${esc(chName(q.chapter_id))}</span><span class="badge">${esc(typeLabel(q.kind+':'+q.style))}</span>${q.status==='draft'?'<span class="badge b-draft">খসড়া</span>':''}${(q.board_tags||[]).length?`<span class="badge b-board">${esc(q.board_tags.join(' · '))}</span>`:q.is_board&&q.source?`<span class="badge b-board">${esc(q.source)}</span>`:''}${q.reports?`<span class="badge b-rep">⚑ ${toBn(q.reports)}</span>`:''}${q.marks>1?`<span class="badge">মান ${toBn(q.marks)}</span>`:''}</div>
      ${qPreview(q,true)}
      <div class="row small" style="margin-top:4px"><label class="cbx"><input type="checkbox" data-f="active" data-id="${q.id}" ${q.active?'checked':''}>সক্রিয়</label><label class="cbx"><input type="checkbox" data-f="in_practice" data-id="${q.id}" ${q.in_practice?'checked':''}>চর্চায়</label><label class="cbx"><input type="checkbox" data-f="in_test" data-id="${q.id}" ${q.in_test?'checked':''}>টেস্টে</label><a class="btn sm" href="#/bank/${q.id}">সম্পাদনা</a></div></div></div></div>`).join('')
      +(items.length<total?`<button class="btn" id="more" style="width:100%">আরও দেখুন</button>`:'');
    const m=$('more'); if(m) m.onclick=()=>load(true);
    $('selN').textContent=sel.size?toBn(sel.size)+'টি বাছাই':'';
  }
  let qt=null;
  ['fc','fs','fk','fy'].forEach(i=>$(i).onchange=()=>load());
  $('fq').oninput=()=>{ clearTimeout(qt); qt=setTimeout(()=>load(),450); };
  $('all').onchange=e=>{ items.forEach(q=>e.target.checked?sel.add(q.id):sel.delete(q.id)); draw(); };
  $('bl').onchange=async e=>{
    const s=e.target.closest('[data-sel]'); if(s){ s.checked?sel.add(+s.dataset.sel):sel.delete(+s.dataset.sel); $('selN').textContent=sel.size?toBn(sel.size)+'টি বাছাই':''; return; }
    const c=e.target.closest('[data-f]'); if(!c) return; const q=items.find(x=>x.id===+c.dataset.id); q[c.dataset.f]=c.checked;
    try{ await A('admin_set_question_flags',{p_id:q.id,p_active:q.active,p_in_practice:q.in_practice,p_in_test:q.in_test}); toast('সংরক্ষিত','ok'); c.closest('.qitem').classList.toggle('off',!q.active); }catch(err){ toast(errMsg(err),'err'); }
  };
  $v.querySelectorAll('[data-bulk]').forEach(b=>b.onclick=async()=>{
    if(!sel.size) return toast('আগে প্রশ্ন বাছাই করুন','err');
    const k=b.dataset.bulk;
    if(k==='delete'&&!(await confirmBox('খসড়া মুছবেন?','বাছাই করা প্রশ্নের মধ্যে যেগুলো খসড়া, শুধু সেগুলো চিরতরে মুছে যাবে।','মুছুন','না',true))) return;
    try{ const r=await A('admin_set_status',{p_ids:[...sel],p_status:k}); toast(toBn(r.count)+'টি প্রশ্ন হালনাগাদ হয়েছে','ok'); badges(); load(); }catch(e){ toast(errMsg(e),'err'); }
  });
  load();
}

// ───────── প্রশ্ন লেখা ও সম্পাদনা ─────────
const TWO_DEF={b_somash:['কোন সমাস?','ব্যাসবাক্য কোনটি?'],b_protyoy:['প্রকৃতি-প্রত্যয় কোনটি?','কোন প্রত্যয়?']};
async function viewQEdit(idp){
  loading();
  try{ await chapters(); }catch(e){ return fail(e); }
  const isNew=idp==='new';
  let q;
  if(isNew){ const last=store.get('bc_lastq',{}); q={kind:last.kind||'mcq',style:last.style||'general',chapter_id:last.chapter_id||'',text:'',options:['','','',''],answer:'',payload:{},akey:{},status:'approved',active:true,in_practice:true,in_test:true,board_tags:[],category:'',explain:'',stem:'',grp_key:''}; }
  else { try{ const r=await A('admin_qlist',{p:{id:+idp,limit:1}}); q=r.items[0]; }catch(e){ return fail(e); } }
  if(!q){ toast('প্রশ্নটি পাওয়া যায়নি','err'); location.hash='#/bank'; return; }
  const P=q.payload||{}, K=q.akey||{};
  const st={tokens:(P.tokens||[]).slice(),t:new Set((K.t||[]).map(Number)),e:JSON.parse(JSON.stringify(K.e||{}))};
  $v.innerHTML=`<a href="#/bank">← প্রশ্নব্যাংক</a><h2 class="h2">${isNew?'নতুন প্রশ্ন':'প্রশ্ন সম্পাদনা #'+toBn(q.id)}</h2>
  <div class="card"><div class="grid2"><div><label class="f">অধ্যায়</label>${chapterSelect('ech',q.chapter_id,false)}</div>
    <div><label class="f">অবস্থা</label>${chipsHTML('est',[['approved','অনুমোদিত (শিক্ষার্থীরা দেখবে)'],['draft','খসড়া']],q.status)}</div></div>
  <label class="f">প্রশ্নের ধরন</label>${chipsHTML('ek',Object.entries(KINDS),q.kind)}
  <div id="stylebox"><label class="f">শৈলী</label>${chipsHTML('ey',Object.entries(STYLES),q.style)}</div>
  <div id="stembox"><label class="f">উদ্দীপক <span class="small muted">(উদ্দীপকভিত্তিক প্রশ্নে; একই উদ্দীপকের প্রশ্নগুলোয় একই “দল-চিহ্ন” দিন, তারা একসঙ্গে আসবে)</span></label><textarea class="in" id="estem">${esc(q.stem||'')}</textarea>
    <input class="in" id="egrp" style="margin-top:6px" placeholder="দল-চিহ্ন, যেমন: oporichita-2019-ka" value="${esc(q.grp_key||'')}"></div>
  <label class="f" id="etxl">প্রশ্ন</label><textarea class="in" id="etx" style="min-height:70px">${esc(q.text)}</textarea>
  <div class="small muted" id="ethint"></div>
  <div id="kbox"></div>
  <div class="grid2"><div><label class="f">বিষয়/উপবিভাগ <span class="small muted">(ঐচ্ছিক)</span></label><input class="in" id="ecat" value="${esc(q.category||'')}" placeholder="যেমন: বহুব্রীহি, ণ-ত্ব বিধান"></div>
  <div><label class="f">বোর্ড <span class="small muted">(কমা দিয়ে; যেমন: ঢা. বো. ২০২৫, য. বো. ২০১৬)</span></label><input class="in" id="ebt" value="${esc((q.board_tags||[]).join(', '))}"></div></div>
  <label class="f">ব্যাখ্যা <span class="small muted">(সংক্ষেপে, মূল কথাটুকু)</span></label><textarea class="in" id="eex" style="min-height:60px">${esc(q.explain||'')}</textarea>
  <div class="row" style="margin-top:10px"><label class="cbx"><input type="checkbox" id="eac" ${q.active?'checked':''}>সক্রিয়</label><label class="cbx"><input type="checkbox" id="eip" ${q.in_practice?'checked':''}>চর্চায়</label><label class="cbx"><input type="checkbox" id="eit" ${q.in_test?'checked':''}>টেস্টে</label></div>
  <div class="row" style="margin-top:16px"><button class="btn primary" id="esv" style="flex:1">সংরক্ষণ করুন</button>${isNew?'<button class="btn" id="esv2">সংরক্ষণ করে আরেকটি</button>':''}</div></div>
  <div class="card"><b>শিক্ষার্থী যেমন দেখবে (উত্তরসহ)</b><div id="prev" style="margin-top:6px"></div></div>`;
  chipBind('est'); chipBind('ey',()=>{ ui(); prev(); });
  chipBind('ek',()=>{ kindUI(); prev(); });
  $('ech').onchange=()=>{ kindUI(); prev(); };
  const optRows=(id,opts,ans,n)=>{ opts=(opts||[]).concat(Array(n).fill('')).slice(0,Math.max(n,(opts||[]).length));
    return opts.map((o,i)=>`<div class="row" style="margin:4px 0;flex-wrap:nowrap"><input type="radio" name="${id}" value="${i}" ${o&&o===ans?'checked':''} style="width:20px;height:20px;flex:none"><span style="width:22px">${'কখগঘঙচ'[i]})</span><input class="in" data-${id}="${i}" value="${esc(o)}"></div>`).join(''); };
  const getOpts=id=>{ const all=[...$v.querySelectorAll(`[data-${id}]`)].map(i=>i.value.trim()); const r=$v.querySelector(`input[name=${id}]:checked`); return {opts:all.filter(Boolean),ans:r?all[+r.value]:''}; };
  function ui(){ const k=chipV('ek'), y=chipV('ey'); $('stylebox').style.display=k==='mcq'||k==='two'||k==='pick'||k==='fix'?'':'none'; $('stembox').style.display=k==='mcq'&&y==='stim'||q.stem?'':'none'; }
  function kindUI(){
    const k=chipV('ek'), kb=$('kbox'), ch=$('ech').value;
    ui();
    $('etxl').textContent=k==='identify'?'বাক্য (নিম্নরেখ অংশ [[ ]] দিয়ে)':k==='two'?'শব্দ (প্রয়োজনে অর্থ বা প্রসঙ্গ বন্ধনীতে)':k==='pick'||k==='fix'?'নির্দেশনা':k==='card'?'প্রশ্ন':'প্রশ্ন';
    $('ethint').textContent=k==='identify'?'যেমন: আমাদের যাত্রা সমুদ্র [[অভিমুখে]]।':k==='two'?'যেমন: নীলকণ্ঠ (শিব অর্থে)':k==='pick'?'যেমন: অনুচ্ছেদ থেকে পাঁচটি বিশেষণ শব্দ চিহ্নিত করো।':k==='fix'?'যেমন: নিচের অনুচ্ছেদের অপপ্রয়োগগুলো শুদ্ধ করো।':k==='mcq'?'বহুপদী প্রশ্নে i, ii, iii আলাদা লাইনে লিখুন।':'';
    if(k==='mcq') kb.innerHTML=`<label class="f">বিকল্প (সঠিকটিতে টিক)</label>${optRows('o',q.kind==='mcq'?q.options:[],q.kind==='mcq'?q.answer:'',4)}`;
    else if(k==='identify') kb.innerHTML=`<label class="f">সঠিক শব্দশ্রেণি</label><select class="in" id="eans">${CLASSES.map(c=>`<option ${q.answer===c?'selected':''}>${c}</option>`).join('')}</select><label class="f">উপশ্রেণি (ঐচ্ছিক)</label><input class="in" id="esub" value="${esc(q.sub||'')}">`;
    else if(k==='two'){ const d=TWO_DEF[ch]||['ধাপ ১','ধাপ ২'], s1=P.s1||{}, s2=P.s2||{};
      kb.innerHTML=`<div class="erow"><label class="f" style="margin-top:0">ধাপ ১ — প্রশ্ন</label><input class="in" id="s1p" value="${esc(s1.prompt||d[0])}">${optRows('a',s1.options,K.a1,4)}</div>
      <div class="erow"><label class="f" style="margin-top:0">ধাপ ২ — প্রশ্ন</label><input class="in" id="s2p" value="${esc(s2.prompt||d[1])}">${optRows('b',s2.options,K.a2,4)}</div>`; }
    else if(k==='pick'||k==='fix'){
      kb.innerHTML=`<label class="f">${k==='pick'?'অনুচ্ছেদ':'অশুদ্ধ অনুচ্ছেদ (বোর্ডে যেমন ছিল)'}</label><textarea class="in" id="epara">${esc(st.tokens.join(' '))}</textarea>
      <div class="small muted">লিখে বা পেস্ট করে নিচের “শব্দগুলো ভাগ করুন” চাপুন, তারপর ${k==='pick'?'সঠিক শব্দগুলোতে':'ভুল অংশগুলোতে'} চাপ দিন। ${k==='fix'?'একাধিক শব্দ মিলে একটি ভুল হলে (যেমন “গান শোনায়” → “গান গেয়ে শোনায়”) অনুচ্ছেদে সেগুলো _ দিয়ে জুড়ে লিখুন: গান_শোনায়।':''}</div>
      <button class="btn sm" id="etok" style="margin-top:6px">শব্দগুলো ভাগ করুন</button><div id="etoks" style="margin:8px 0;line-height:2.2"></div><div id="eerr"></div>
      ${k==='fix'?`<label class="f">শুদ্ধ অনুচ্ছেদ (পুরোটা)</label><textarea class="in" id="efull">${esc(K.full||'')}</textarea>`:''}`;
      $('etok').onclick=()=>{ st.tokens=$('epara').value.trim().split(/\s+/).filter(Boolean); st.t.clear(); st.e={}; drawToks(); prev(); };
      drawToks();
    }
    else if(k==='card') kb.innerHTML=`<label class="f">নমুনা উত্তর</label><textarea class="in" id="emodel" style="min-height:160px">${esc(K.model||'')}</textarea>`;
    kb.oninput=prev; kb.onchange=prev;
  }
  function drawToks(){
    const k=chipV('ek'), box=$('etoks'); if(!box) return;
    box.innerHTML=st.tokens.map((w,i)=>`<button class="tok ${k==='pick'&&st.t.has(i)?'t':''} ${k==='fix'&&st.e[i]?'e':''}" data-ti="${i}">${esc(w.replace(/_/g,' '))}</button>`).join(' ')+(st.tokens.length?`<div class="small muted">${k==='pick'?'চিহ্নিত: '+toBn(st.t.size)+'টি (এটাই নম্বর)':'ভুল অংশ: '+toBn(Object.keys(st.e).length)+'টি (এটাই নম্বর)'}</div>`:'');
    box.onclick=e=>{ const b=e.target.closest('[data-ti]'); if(!b) return; const i=+b.dataset.ti;
      if(k==='pick'){ st.t.has(i)?st.t.delete(i):st.t.add(i); }
      else { if(st.e[i]) delete st.e[i]; else st.e[i]={c:'',o:['','',''],t:''}; }
      drawToks(); prev(); };
    if(k==='fix'){
      $('eerr').innerHTML=Object.keys(st.e).sort((a,b)=>a-b).map(i=>{ const e=st.e[i], wrong=(e.o||[]).filter(x=>x!==e.c);
        return `<div class="erow" data-ei="${i}"><b class="bad">${esc(st.tokens[i].replace(/_/g,' '))}</b> →
        <div class="grid2" style="margin-top:4px"><div><span class="small">শুদ্ধ রূপ</span><input class="in" data-ec="${i}" value="${esc(e.c||'')}"></div><div><span class="small">ভুলের ধরন (ঐচ্ছিক)</span><input class="in" data-et="${i}" value="${esc(e.t||'')}" placeholder="বানান / অনুসর্গ / সাধু-চলিত মিশ্রণ…"></div></div>
        <span class="small">আরও ৩টি বিকল্প (একটিতে মূল ভুল রূপটিই রাখা ভালো)</span><div class="grid3">${[0,1,2].map(j=>`<input class="in" data-eo="${i}" value="${esc(wrong[j]!=null?wrong[j]:(j===0?st.tokens[i].replace(/_/g,' ').replace(/[।,;:?!]+$/,''):''))}">`).join('')}</div></div>`; }).join('');
    }
  }
  function collect(){
    const k=chipV('ek');
    const p={id:isNew?null:q.id,kind:k,chapter_id:$('ech').value,style:['mcq','two','pick','fix'].includes(k)?chipV('ey'):'general',status:chipV('est'),
      text:$('etx').value.trim(),stem:$('estem').value.trim(),grp_key:$('egrp').value.trim(),category:$('ecat').value.trim(),
      board_tags:$('ebt').value.split(/[,،;]/).map(s=>s.trim()).filter(Boolean),explain:$('eex').value.trim(),
      active:$('eac').checked,in_practice:$('eip').checked,in_test:$('eit').checked};
    if(k==='mcq'){ const o=getOpts('o'); p.options=o.opts; p.answer=o.ans; }
    else if(k==='identify'){ p.answer=$('eans').value; p.sub=$('esub').value.trim(); }
    else if(k==='two'){ const a=getOpts('a'), b=getOpts('b'); p.s1={prompt:$('s1p').value.trim(),options:a.opts}; p.a1=a.ans; p.s2={prompt:$('s2p').value.trim(),options:b.opts}; p.a2=b.ans; }
    else if(k==='pick'){ p.tokens=st.tokens.map(w=>w.replace(/_/g,' ')); p.t=[...st.t].sort((a,b)=>a-b); if(P.n) p.n=P.n; }
    else if(k==='fix'){ p.tokens=st.tokens.map(w=>w.replace(/_/g,' ')); p.full=($('efull')||{}).value||''; p.e={};
      Object.keys(st.e).forEach(i=>{ const c=($v.querySelector(`[data-ec="${i}"]`)||{}).value||''; const t=($v.querySelector(`[data-et="${i}"]`)||{}).value||'';
        const o=[c.trim(),...[...$v.querySelectorAll(`[data-eo="${i}"]`)].map(x=>x.value.trim())].filter(Boolean);
        st.e[i]={c:c.trim(),o:[...new Set(o)],t:t.trim()}; p.e[i]=st.e[i]; }); }
    else if(k==='card'){ p.model=$('emodel').value.trim(); p.in_test=false; }
    return p;
  }
  function prev(){
    try{ const p=collect(); const fake={kind:p.kind,style:p.style,text:p.text||'…',stem:p.stem,options:p.options,answer:p.answer,sub:p.sub,explain:p.explain,
      payload:{s1:p.s1,s2:p.s2,tokens:p.tokens},akey:{a1:p.a1,a2:p.a2,t:p.t,e:p.e,full:p.full,model:p.model}};
      $('prev').innerHTML=qPreview(fake,false); }catch(e){}
  }
  async function save(again){
    const p=collect();
    if(!p.chapter_id) return toast('অধ্যায় বাছাই করুন','err');
    try{ const r=await A('admin_save_q',{p}); store.set('bc_lastq',{kind:p.kind,style:p.style,chapter_id:p.chapter_id}); CH=null; badges();
      toast('সংরক্ষিত','ok'); if(again){ viewQEdit('new'); } else location.hash='#/bank'; }catch(e){ toast(errMsg(e),'err'); }
  }
  $('esv').onclick=()=>save(false); const s2=$('esv2'); if(s2) s2.onclick=()=>save(true);
  $('etx').oninput=prev; $('estem').oninput=()=>{ prev(); }; $('eex').oninput=prev;
  kindUI(); prev();
}
// ───────── আমদানি ─────────
function viewImport(){
  $v.innerHTML=`<a href="#/bank">← প্রশ্নব্যাংক</a><h2 class="h2">প্রশ্ন আমদানি</h2>
  <div class="card"><p>Claude বা অন্য কোথাও থেকে তৈরি প্রশ্নের ফাইল (<b>.json</b>) এখানে দিন। সব প্রশ্ন <b>খসড়া</b> হিসেবে যোগ হবে — শিক্ষার্থীরা দেখবে না, যতক্ষণ না আপনি প্রশ্নব্যাংকে দেখে অনুমোদন দেন।</p>
  <input type="file" id="ifile" accept=".json,application/json" class="in">
  <label class="f">অথবা লেখাটি এখানে পেস্ট করুন</label><textarea class="in" id="itext" style="min-height:160px;font-family:monospace;font-size:13px" placeholder='[{"kind":"mcq","chapter_id":"g_oporichita","text":"…","options":["…","…","…","…"],"answer":"…"}]'></textarea>
  <div id="iinfo" class="small muted" style="margin-top:6px"></div>
  <button class="btn primary" id="igo" style="width:100%;margin-top:12px">খসড়া হিসেবে যোগ করুন</button><div id="ires" style="margin-top:12px"></div></div>`;
  let rows=null, LES=null;
  const parse=txt=>{ try{ const j=JSON.parse(txt); LES=null;
    if(j&&j.type==='lessons'&&Array.isArray(j.lessons)){ LES=j; rows=null; $('iinfo').innerHTML='এটি <b>শিখি পাঠের</b> ফাইল — <b>'+esc(chName(j.chapter_id))+'</b> অধ্যায়ের '+toBn(j.lessons.length)+'টি পাঠ। আমদানি করলে এই অধ্যায়ের আগের শিখি পাঠ বদলে যাবে এবং সঙ্গে সঙ্গে শিক্ষার্থীরা দেখতে পাবে।'; return; }
    rows=Array.isArray(j)?j:(j.questions||null); if(!Array.isArray(rows)) throw 0;
    const by={}; rows.forEach(r=>{ by[r.chapter_id]=(by[r.chapter_id]||0)+1; });
    $('iinfo').innerHTML='পড়া গেছে <b>'+toBn(rows.length)+'টি</b> প্রশ্ন — '+Object.entries(by).map(([k,v])=>esc(chName(k))+' '+toBn(v)).join(', '); }
    catch(e){ rows=null; $('iinfo').innerHTML='<span class="bad">ফাইলটি পড়া যায়নি — ঠিক ফাইল কি না দেখুন।</span>'; } };
  chapters().catch(()=>{});
  $('ifile').onchange=e=>{ const f=e.target.files[0]; if(!f) return; const rd=new FileReader(); rd.onload=()=>{ $('itext').value=rd.result; parse(rd.result); }; rd.readAsText(f,'utf-8'); };
  $('itext').oninput=()=>parse($('itext').value);
  $('igo').onclick=async()=>{
    if(LES){ const btn=$('igo'); btn.disabled=true;
      try{ const r=await A('admin_import_lessons',{p:LES}); $('ires').innerHTML=`<div class="info">✅ ${esc(chName(r.chapter))} অধ্যায়ে ${toBn(r.count)}টি শিখি পাঠ যোগ হয়েছে। শিক্ষার্থীর অ্যাপে অধ্যায়টি খুললেই “শিখি” দেখা যাবে।</div>`; }
      catch(e){ toast(errMsg(e),'err'); } btn.disabled=false; return; }
    if(!rows||!rows.length) return toast('আগে ফাইল দিন','err');
    const btn=$('igo'); btn.disabled=true; let added=0, bad=[];
    try{ for(let i=0;i<rows.length;i+=500){ const r=await A('admin_import',{p_rows:rows.slice(i,i+500),p_status:'draft'}); added+=r.added; r.bad.forEach(b=>bad.push({row:b.row+i,error:b.error})); $('ires').innerHTML='<span class="spin"></span> '+toBn(Math.min(rows.length,i+500))+'/'+toBn(rows.length); } }
    catch(e){ toast(errMsg(e),'err'); }
    btn.disabled=false; CH=null; badges();
    $('ires').innerHTML=`<div class="info">${toBn(added)}টি প্রশ্ন খসড়া হিসেবে যোগ হয়েছে। <a href="#/bank" id="igob">প্রশ্নব্যাংকে দেখুন</a></div>${bad.length?`<div class="note" style="margin-top:8px">${toBn(bad.length)}টি সারি যোগ হয়নি:<br>${bad.slice(0,30).map(b=>'সারি '+toBn(b.row)+': '+esc(errMsg(b.error))).join('<br>')}</div>`:''}`;
    const gb=$('igob'); if(gb) gb.onclick=()=>store.set('bc_bankf',{status:'draft'});
  };
}

// ───────── রিপোর্ট ─────────
async function viewReports(){
  loading();
  let list; try{ [list]=await Promise.all([A('admin_reports'),chapters()]); }catch(e){ return fail(e); }
  $v.innerHTML=`<a href="#/bank">← প্রশ্নব্যাংক</a><h2 class="h2">শিক্ষার্থীদের রিপোর্ট</h2><p class="small muted">শিক্ষার্থীরা কোনো প্রশ্নে বা উত্তরে ভুল মনে করলে এখানে জানায়।</p>`+
  (list.length?list.map(r=>`<div class="qitem"><div class="small muted">${esc(fmtDateTime(r.at))} · ${esc(r.who||'নাম ছাড়া')} · ${esc(chName(r.chapter))}</div><div>${sentence(r.text)}</div>
    <div class="note small" style="margin:6px 0">“${esc(r.note||'(মন্তব্য নেই)')}”</div><div class="row"><a class="btn sm" href="#/bank/${r.qid}">প্রশ্নটি দেখুন/ঠিক করুন</a><button class="btn sm primary" data-res="${r.id}">✓ সমাধান হয়েছে</button></div></div>`).join(''):'<div class="card muted">কোনো রিপোর্ট নেই।</div>');
  $v.querySelectorAll('[data-res]').forEach(b=>b.onclick=async()=>{ try{ await A('admin_resolve_report',{p_id:+b.dataset.res}); b.closest('.qitem').remove(); badges(); }catch(e){ toast(errMsg(e),'err'); } });
}

// ───────── শিক্ষার্থী ─────────
async function viewStudents(){
  loading();
  let bt; try{ bt=await A('admin_batches'); }catch(e){ return fail(e); }
  const map=bt.map||{}; const f=Object.assign({batch:String(map['একাদশ']||''),grp:'',sort:'roll'},store.get('bc_stf',{}));
  const bopts=[...new Set([map['একাদশ'],map['দ্বাদশ'],...bt.batches.map(b=>b.batch)].filter(Boolean))].sort((a,b)=>b-a);
  const blabel=b=>(b==map['একাদশ']?'একাদশ':b==map['দ্বাদশ']?'দ্বাদশ':'পুরোনো')+' (HSC '+toBn(b)+')';
  $v.innerHTML=`<div class="row" style="justify-content:space-between"><h2 class="h2">শিক্ষার্থী</h2><div class="row"><a class="btn" href="#/roster">শিক্ষার্থী তালিকা (রোল-নাম)</a><button class="btn acc" id="sxl">⬇ Excel</button></div></div>
  <div class="card"><div class="row">${chipsHTML('fb',bopts.map(b=>[String(b),blabel(b)]),f.batch)}</div>
  <div class="row" style="margin-top:8px">${chipsHTML('fg',[['','সব বিভাগ'],...GROUPS.map(g=>[g,g])],f.grp)}
  <select class="in" id="fso" style="width:auto"><option value="roll">রোল অনুযায়ী</option><option value="seen">শেষ এসেছে</option><option value="today">আজকের সময়</option><option value="week">সপ্তাহের সময়</option><option value="acc">সঠিকের হার (কম আগে)</option><option value="ans">মোট উত্তর</option></select></div></div>
  <div id="sl"><span class="spin"></span></div>
  <div class="card"><b>শিক্ষাবর্ষ ও ব্যাচ</b><p class="small">এখন: একাদশ = HSC <b>${toBn(map['একাদশ']||'—')}</b> ব্যাচ · দ্বাদশ = HSC <b>${toBn(map['দ্বাদশ']||'—')}</b> ব্যাচ। শিক্ষার্থীর অ্যাকাউন্ট তার HSC সাল ধরে রাখা হয়, তাই শ্রেণি উন্নয়নে কারও কিছু করতে হয় না।</p>
  <button class="btn" id="promote">নতুন শিক্ষাবর্ষ শুরু করুন (একাদশ → দ্বাদশ)</button>
  ${bt.batches.filter(b=>!b.class).map(b=>`<div class="row small" style="margin-top:8px">পুরোনো ব্যাচ HSC ${toBn(b.batch)} — ${toBn(b.students)} জন <button class="btn sm danger" data-delb="${b.batch}">এই ব্যাচ মুছুন</button></div>`).join('')}</div>`;
  $('fso').value=f.sort;
  let list=[];
  async function load(){
    const F={batch:chipV('fb')||'',grp:chipV('fg')||'',sort:$('fso').value}; store.set('bc_stf',F);
    $('sl').innerHTML='<span class="spin"></span>';
    try{ list=await A('admin_students',{p:{batch:F.batch,grp:F.grp}}); }catch(e){ $('sl').innerHTML=esc(errMsg(e)); return; }
    const acc=s=>s.seen?Math.round(s.right*100/s.seen):0;
    const S={roll:(a,b)=>0,seen:(a,b)=>String(b.last_seen||'').localeCompare(String(a.last_seen||'')),today:(a,b)=>b.secs_today-a.secs_today,week:(a,b)=>b.secs_week-a.secs_week,acc:(a,b)=>acc(a)-acc(b),ans:(a,b)=>b.seen-a.seen}[F.sort];
    list.sort(S);
    const online=s=>s.last_seen&&serverNow()-Date.parse(s.last_seen)<180000;
    $('sl').innerHTML=list.length?`<p class="small muted">${toBn(list.length)} জন · আজ সক্রিয় ${toBn(list.filter(s=>s.secs_today>0).length)} জন</p><div class="scroll"><table class="tb"><thead><tr><th>রোল</th><th>নাম</th><th>বিভাগ</th><th>শেষ এসেছে</th><th>আজ</th><th>৭ দিন</th><th>মোট সময়</th><th>উত্তর</th><th>সঠিক</th><th>খাতায়</th></tr></thead><tbody>
      ${list.map(s=>`<tr class="click" data-st="${s.id}"><td>${toBn(s.roll)}</td><td>${online(s)?'<span class="dot"></span>':''}${esc(s.name)}${s.locked?' <span class="badge b-rep">লক</span>':''}${s.disabled?' <span class="badge b-draft">স্থগিত</span>':''}${online(s)&&s.activity?`<div class="small muted">${esc(s.activity)}</div>`:''}</td><td class="small">${esc(s.grp)}</td><td class="small">${ago(s.last_seen)}</td><td>${mins(s.secs_today)} মি.</td><td>${mins(s.secs_week)} মি.</td><td>${mins(s.secs_all)} মি.</td><td>${toBn(s.seen)}</td><td>${s.seen?toBn(acc(s))+'%':'—'}</td><td>${toBn(s.wb)}</td></tr>`).join('')}</tbody></table></div>`
      :'<div class="card muted">এই বাছাইয়ে কোনো অ্যাকাউন্ট নেই। শিক্ষার্থীরা অ্যাপে “অ্যাকাউন্ট খোলো” থেকে নিজেরাই অ্যাকাউন্ট খোলে।</div>';
    $v.querySelectorAll('[data-st]').forEach(r=>r.onclick=()=>location.hash='#/student/'+r.dataset.st);
  }
  chipBind('fb',load); chipBind('fg',load); $('fso').onchange=load;
  $('sxl').onclick=()=>{ const R=[['HSC ব্যাচ','শ্রেণি','বিভাগ','রোল','নাম','অ্যাকাউন্ট খোলা','শেষ এসেছে','আজ (মিনিট)','৭ দিন (মিনিট)','মোট সময় (মিনিট)','সক্রিয় দিন','মোট উত্তর','সঠিক','সঠিকের হার (%)','ভুলের খাতায়']];
    list.forEach(s=>R.push([s.batch,s.class||'',s.grp,isNaN(+s.roll)?s.roll:+s.roll,s.name,bnDigitsToEn(fmtDateTime(s.created_at)),s.last_seen?bnDigitsToEn(fmtDateTime(s.last_seen)):'',Math.round(s.secs_today/60),Math.round(s.secs_week/60),Math.round(s.secs_all/60),s.days,s.seen,s.right,s.seen?Math.round(s.right*100/s.seen):'',s.wb]));
    XLSX.download('শিক্ষার্থীদের চর্চা',[{name:'শিক্ষার্থী',rows:R,widths:[9,9,14,7,24,18,18,9,10,11,9,9,8,12,10]}]); };
  $('promote').onclick=async()=>{
    const a=+map['একাদশ'], b=+map['দ্বাদশ'];
    if(!(await confirmBox('নতুন শিক্ষাবর্ষ শুরু করবেন?',`এখনকার একাদশ (HSC ${toBn(a)}) দ্বাদশ হবে, আর নতুন একাদশ হবে HSC ${toBn(a+1)} ব্যাচ। এখনকার দ্বাদশ (HSC ${toBn(b)}) “পুরোনো ব্যাচ” হয়ে যাবে — তাদের অ্যাকাউন্ট থাকবে, চাইলে পরে মুছতে পারবেন। সাধারণত নতুন একাদশের ক্লাস শুরু হলে এটা করবেন।`,'হ্যাঁ, শুরু করুন','না'))) return;
    try{ await A('admin_set_batches',{p_map:{'একাদশ':a+1,'দ্বাদশ':a}}); toast('নতুন শিক্ষাবর্ষ শুরু হয়েছে','ok'); store.del('bc_stf'); viewStudents(); }catch(e){ toast(errMsg(e),'err'); }
  };
  $v.querySelectorAll('[data-delb]').forEach(btn=>btn.onclick=async()=>{
    if(!(await confirmBox('পুরোনো ব্যাচ মুছবেন?',`HSC ${toBn(btn.dataset.delb)} ব্যাচের সব অ্যাকাউন্ট, ভুলের খাতা ও অগ্রগতির হিসাব চিরতরে মুছে যাবে। আগে Excel নামিয়ে রাখুন।`,'মুছে ফেলুন','না',true))) return;
    try{ const r=await A('admin_delete_batch',{p_batch:+btn.dataset.delb}); toast(toBn(r.deleted)+'টি অ্যাকাউন্ট মুছে ফেলা হয়েছে'); viewStudents(); }catch(e){ toast(errMsg(e),'err'); } });
  load();
}
function progressHTML(r){
  const t=r.totals, acc=t.seen?Math.round(t.right*100/t.seen):0;
  const days={}; (r.days||[]).forEach(d=>days[d.day]=d);
  const list=[]; const now=new Date(serverNow());
  for(let k=29;k>=0;k--){ const d=new Date(now.getTime()-k*864e5); const key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); list.push(Object.assign({key,d},days[key]||{seconds:0,answered:0})); }
  const maxS=Math.max(60,...list.map(x=>x.seconds));
  const ch=(r.chapters||[]).map(x=>Object.assign({},x,{name:chName(x.chapter),p:x.seen?Math.round(x.right*100/x.seen):0})).sort((a,b)=>a.p-b.p);
  const sty=Object.entries(r.styles||{}).filter(([k,v])=>v.seen).sort((a,b)=>typeSort(a[0],b[0]));
  return `<div class="stats"><div class="stat"><b>${toBn(t.seen)}</b>মোট উত্তর</div><div class="stat"><b>${toBn(acc)}%</b>সঠিকের হার</div><div class="stat"><b>${toBn(r.active_days)}</b>দিন চর্চা</div><div class="stat"><b>${mins(list.slice(-7).reduce((a,x)=>a+x.seconds,0))} মি.</b>গত ৭ দিন</div><div class="stat warn"><b>${toBn(t.wb)}</b>ভুলের খাতায়</div><div class="stat"><b>${toBn(t.mastered)}</b>শিখে ফেলেছে</div></div>
  <div class="card"><b>গত ৩০ দিনের সময় (মিনিট)</b><div class="bars">${list.map(x=>`<div class="${x.seconds?'':'z'}" style="height:${Math.max(2,Math.round(x.seconds*100/maxS))}%" title="${toBn(x.d.getDate())}/${toBn(x.d.getMonth()+1)}: ${mins(x.seconds)} মিনিট, ${toBn(x.answered)} উত্তর"></div>`).join('')}</div><div class="row small muted" style="justify-content:space-between"><span>৩০ দিন আগে</span><span>আজ</span></div></div>
  <div class="grid2"><div class="card"><b>অধ্যায়ভিত্তিক</b> <span class="small muted">(দুর্বল আগে)</span>${ch.map(x=>`<div style="margin:8px 0"><div class="row small" style="justify-content:space-between"><span>${esc(x.name)}</span><span>${toBn(x.p)}% · ${toBn(x.seen)} উত্তর${x.wb?' · খাতায় '+toBn(x.wb):''}</span></div><div class="barline"><i class="${pctCls(x.p)}" style="width:${x.p}%"></i></div></div>`).join('')||'<p class="muted small">এখনো চর্চা নেই।</p>'}</div>
  <div class="card"><b>প্রশ্নের ধরন অনুযায়ী</b>${sty.map(([k,v])=>{ const p=Math.round(v.right*100/v.seen); return `<div style="margin:8px 0"><div class="row small" style="justify-content:space-between"><span>${esc(typeLabel(k))}</span><span>${toBn(p)}% · ${toBn(v.seen)}</span></div><div class="barline"><i class="${pctCls(p)}" style="width:${p}%"></i></div></div>`; }).join('')||'<p class="muted small">—</p>'}</div></div>
  <div class="card"><b>সাম্প্রতিক চর্চা ও টেস্ট</b><table class="tb" style="margin-top:6px"><tr><th>সময়</th><th>কী</th><th>নম্বর</th><th>সময় লেগেছে</th></tr>${(r.sessions||[]).slice().reverse().slice(0,40).map(x=>`<tr><td class="small">${esc(fmtDateTime(x.at))}</td><td>${esc(x.label||'')}</td><td>${toBn(+x.score||0)}/${toBn(+x.total||0)}</td><td>${x.seconds?mins(x.seconds)+' মি.':'—'}</td></tr>`).join('')||'<tr><td colspan="4" class="muted">নেই</td></tr>'}</table></div>`;
}
async function viewStudent(id){
  loading();
  let r; try{ [r]=await Promise.all([A('admin_student_report',{p_id:id}),chapters()]); }catch(e){ return fail(e); }
  const s=r.student; if(!s){ location.hash='#/students'; return; }
  $v.innerHTML=`<a href="#/students">← শিক্ষার্থী</a><h2 class="h2">${esc(s.name)}</h2>
  <p class="muted" style="margin-top:-4px">${esc((s.class||'পুরোনো ব্যাচ')+' · '+s.grp+' · রোল '+toBn(s.roll)+' · HSC '+toBn(s.batch))} · অ্যাকাউন্ট খোলা ${esc(fmtDateTime(s.created_at))} · শেষ এসেছে ${ago(s.last_seen)}</p>
  ${progressHTML(r)}
  <div class="card"><b>অ্যাকাউন্ট</b><p class="small muted">শিক্ষার্থী পিন ও জন্মতারিখ দুটোই ভুলে গেলে এখান থেকে নতুন পিন দিন।</p>
  <div class="row"><input class="in num" id="npin" inputmode="numeric" maxlength="4" placeholder="নতুন পিন"><button class="btn" id="spin">পিন বদলান</button><span style="flex:1"></span><button class="btn danger" id="sdel">অ্যাকাউন্ট মুছুন</button></div>
  <div class="row" style="margin-top:12px">${s.disabled?'<span class="badge b-draft">অ্যাকাউন্ট স্থগিত আছে</span>':''}<button class="btn" id="sdis">${s.disabled?'অ্যাকাউন্ট আবার চালু করুন':'অ্যাকাউন্ট স্থগিত করুন'}</button></div>
  <p class="small muted" style="margin:4px 0 0">স্থগিত থাকলে শিক্ষার্থী লগইন বা অনুশীলন করতে পারবে না; তার হিসাব মুছবে না।</p></div>`;
  $('sdis').onclick=async()=>{ const on=!s.disabled; if(on&&!(await confirmBox('অ্যাকাউন্ট স্থগিত করবেন?','শিক্ষার্থী সঙ্গে সঙ্গে লগআউট হয়ে যাবে।','স্থগিত করুন','না',true))) return;
    try{ await A('admin_student_disable',{p_id:id,p_on:on}); toast(on?'স্থগিত করা হয়েছে':'আবার চালু হয়েছে','ok'); viewStudent(id); }catch(e){ toast(errMsg(e),'err'); } };
  $('spin').onclick=async()=>{ const p=toEn($('npin').value).replace(/\D/g,''); if(p.length!==4) return toast('৪ অঙ্কের পিন দিন','err');
    try{ await A('admin_student_pin',{p_id:id,p_pin:p}); toast('পিন বদলেছে — শিক্ষার্থীকে নতুন পিনটি জানিয়ে দিন','ok'); $('npin').value=''; }catch(e){ toast(errMsg(e),'err'); } };
  $('sdel').onclick=async()=>{ if(!(await confirmBox('অ্যাকাউন্ট মুছবেন?','এই শিক্ষার্থীর ভুলের খাতা ও অগ্রগতির হিসাব চিরতরে মুছে যাবে। টেস্টের ফল থেকে যাবে।','মুছুন','না',true))) return;
    try{ await A('admin_student_delete',{p_id:id}); toast('মুছে ফেলা হয়েছে'); location.hash='#/students'; }catch(e){ toast(errMsg(e),'err'); } };
}

// ───────── শিক্ষার্থী তালিকা (রোল-নাম) ─────────
async function viewRoster(){
  loading();
  let list; try{ list=await A('admin_roster'); }catch(e){ return fail(e); }
  const groups={}; list.forEach(r=>{ const k=r.class+' · '+r.grp; (groups[k]=groups[k]||[]).push(r); });
  $v.innerHTML=`<a href="#/students">← শিক্ষার্থী</a><h2 class="h2">শিক্ষার্থী তালিকা (রোল-নাম)</h2>
  <p class="muted small">তালিকা দিলে অ্যাকাউন্ট খোলার সময় বা টেস্টে রোল লিখলেই তালিকার নাম বসবে, আর নাম না মিললে টেস্টের তালিকায় দেখাবে। তালিকা না দিলেও অ্যাপ চলবে।</p>
  <div class="card"><b>তালিকা যোগ করুন</b>
  <label class="f">শ্রেণি</label>${chipsHTML('rc',LEVELS.map(x=>[x,x]),'একাদশ')}
  <label class="f">বিভাগ</label>${chipsHTML('rg',GROUPS.map(x=>[x,x]),'বিজ্ঞান')}
  <label class="f">রোল ও নাম</label><textarea class="in" id="rt" placeholder="প্রতি লাইনে একজন: রোল তারপর নাম। Excel থেকে দুটি কলাম (রোল, নাম) কপি করে এখানে পেস্ট করতে পারেন।&#10;১	আয়েশা সিদ্দিকা&#10;২	মোঃ তানভীর হাসান"></textarea>
  <div id="rp" class="small muted" style="margin-top:6px"></div>
  <label class="cbx"><input type="checkbox" id="rr">এই শ্রেণি ও বিভাগের আগের তালিকা মুছে নতুনটি বসান</label>
  <button class="btn primary" id="radd" style="margin-top:10px">যোগ করুন</button></div>
  ${Object.keys(groups).length?Object.entries(groups).map(([k,rows])=>`<div class="card"><div class="row" style="justify-content:space-between"><b>${esc(k)} — ${toBn(rows.length)} জন</b><button class="btn sm" data-del="${esc(k)}">এই তালিকা মুছুন</button></div>
    <details><summary style="cursor:pointer">দেখুন</summary><div class="scroll" style="max-height:340px;margin-top:6px"><table class="tb"><tr><th>রোল</th><th>নাম</th></tr>${rows.map(r=>`<tr><td>${toBn(r.roll)}</td><td>${esc(r.name)}</td></tr>`).join('')}</table></div></details></div>`).join(''):'<p class="muted">এখনো কোনো তালিকা নেই।</p>'}`;
  chipBind('rc'); chipBind('rg');
  const parse=()=>$('rt').value.split(/\r?\n/).map(l=>l.trim()).filter(Boolean).map(l=>{ const m=toEn(l).match(/^(\d+)[\s,;।:.\-–]+(.+)$/); return m?{roll:m[1],name:l.replace(/^[\d০-৯]+[\s,;।:.\-–]+/,'').trim()}:null; });
  $('rt').oninput=()=>{ const p=parse(); const ok=p.filter(Boolean).length, bad=p.length-ok; $('rp').textContent=`${toBn(ok)} জন পড়া গেছে${bad?` · ${toBn(bad)}টি লাইন বোঝা যায়নি (রোল আগে, তারপর নাম দিন)`:''}`; };
  $('radd').onclick=async()=>{ const rows=parse().filter(Boolean); if(!rows.length) return toast('কোনো সারি পড়া যায়নি','err');
    try{ const r=await A('admin_roster_upsert',{p_class:chipV('rc'),p_group:chipV('rg'),p_rows:rows,p_replace:$('rr').checked}); toast(toBn(r.count)+' জন যোগ হয়েছে','ok'); viewRoster(); }catch(e){ toast(errMsg(e),'err'); } };
  $v.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{ const [c,g]=b.dataset.del.split(' · ');
    if(!(await confirmBox('তালিকা মুছবেন?',b.dataset.del+' — এর পুরো তালিকা মুছে যাবে।','মুছুন','না',true))) return;
    try{ await A('admin_roster_delete',{p_class:c,p_group:g}); viewRoster(); }catch(e){ toast(errMsg(e),'err'); } });
}

// ───────── অ্যাকাউন্ট ছাড়া চর্চার পুরোনো হিসাব ─────────
async function viewPractice(){
  loading();
  const days=store.get('ss_pdays',30);
  let list; try{ list=await A('admin_practice_log',{p_days:days}); }catch(e){ return fail(e); }
  const who=a=>(a.name||'')+(a.roll?' (রোল '+toBn(a.roll)+')':'');
  $v.innerHTML=`<a href="#/settings">← সেটিংস</a><h2 class="h2">অ্যাকাউন্ট ছাড়া চর্চার হিসাব</h2><p class="small muted">অ্যাকাউন্ট খোলার ব্যবস্থা চালুর আগের, বা লগইন না করে করা চর্চা। অ্যাকাউন্টধারীদের হিসাব “শিক্ষার্থী” পাতায়।</p>
  <div class="row">${chipsHTML('pd',[['7','৭ দিন'],['30','৩০ দিন'],['90','৯০ দিন'],['365','১ বছর']],String(days))}<button class="btn" id="pclr">সব মুছুন</button></div>
  <div class="scroll" style="margin-top:10px"><table class="tb"><tr><th>সময়</th><th>শিক্ষার্থী</th><th>ধরন</th><th>বিষয়</th><th>নম্বর</th><th>সময় লেগেছে</th></tr>
  ${list.slice(0,500).map(a=>`<tr><td>${esc(fmtDateTime(a.created_at))}</td><td>${esc(who(a)||'—')} <span class="small muted">${esc([a.class,a.grp].filter(Boolean).join(' · '))}</span></td><td>${esc(a.mode||'')}</td><td>${esc(a.category||'')}</td><td>${toBn(a.correct??'')}/${toBn(a.total??'')}</td><td>${toBn(Math.round((a.seconds||0)/60*10)/10)} মি.</td></tr>`).join('')||'<tr><td colspan="6" class="muted">নেই</td></tr>'}</table></div>`;
  chipBind('pd',()=>{ store.set('ss_pdays',+chipV('pd')); viewPractice(); });
  $('pclr').onclick=async()=>{ if(!(await confirmBox('সব মুছবেন?','এটি আর ফেরানো যাবে না।','মুছুন','না',true))) return; try{ await A('admin_clear_practice_log'); viewPractice(); }catch(e){ toast(errMsg(e),'err'); } };
}

// ───────── সিলেবাস ─────────
async function viewSyllabus(){
  loading();
  try{ await chapters(true); }catch(e){ return fail(e); }
  $v.innerHTML=`<h2 class="h2">সিলেবাস ও অধ্যায়</h2>
  <div class="info small">কোন অধ্যায় কোন পরীক্ষার — এখান থেকে বদলানো যায়। শিক্ষার্থীরা “বার্ষিক” বাছলে অর্ধবার্ষিক + বার্ষিক, আর “নির্বাচনি” বাছলে তিনটিরই অধ্যায় পায়।<br><b>গুরুত্ব</b>: প্রথম পত্রের বহুনির্বাচনি মডেল টেস্টে কোন অধ্যায় থেকে কত প্রশ্ন আসবে, তার অনুপাত (বোর্ডে উপন্যাস ও নাটক থেকে বেশি প্রশ্ন আসে বলে এদের গুরুত্ব ৩)। <b>চালু</b> টিক তুলে দিলে অধ্যায়টি শিক্ষার্থীদের কাছে লুকানো থাকবে।</div>
  ${[1,2].map(p=>`<h3>বাংলা ${p===1?'প্রথম':'দ্বিতীয়'} পত্র</h3><div class="scroll" style="max-height:none"><table class="tb"><tr><th>অধ্যায়</th><th>ভাগ</th><th>পরীক্ষা</th><th>গুরুত্ব</th><th>চালু</th><th>অনুমোদিত</th><th>খসড়া</th><th>বোর্ড</th><th>ধরন</th></tr>
  ${CH.filter(c=>c.paper===p).map(c=>`<tr data-ch="${c.id}"><td><b>${esc(c.name)}</b>${c.author?`<div class="small muted">${esc(c.author)}</div>`:''}</td><td class="small">${PARTS[c.part]}</td>
   <td><select class="in" data-k="exam" style="width:auto">${EXAMS.map(([v,t])=>`<option value="${v}" ${c.exam===v?'selected':''}>${t}</option>`).join('')}</select></td>
   <td><input class="in num" data-k="weight" type="number" min="0" max="20" step="0.5" value="${c.weight}" style="width:70px"></td><td><input type="checkbox" data-k="active" ${c.active?'checked':''} style="width:18px;height:18px"></td>
   <td>${toBn(c.approved)}</td><td>${c.draft?`<span class="badge b-draft">${toBn(c.draft)}</span>`:'—'}</td><td>${toBn(c.board)}</td><td class="small">${Object.entries(c.by||{}).sort((a,b)=>typeSort(a[0],b[0])).map(([k,v])=>esc(typeLabel(k))+' '+toBn(v)).join(', ')||'—'}</td></tr>`).join('')}</table></div>`).join('')}`;
  $v.querySelectorAll('tr[data-ch]').forEach(tr=>tr.onchange=async()=>{
    const p={id:tr.dataset.ch,exam:tr.querySelector('[data-k=exam]').value,weight:tr.querySelector('[data-k=weight]').value,active:tr.querySelector('[data-k=active]').checked};
    try{ await A('admin_save_chapter',{p}); toast('সংরক্ষিত','ok'); CH=null; }catch(e){ toast(errMsg(e),'err'); } });
}

// ───────── আমার চর্চা ─────────
async function viewMine(){
  loading();
  let r; try{ [r]=await Promise.all([A('admin_teacher_progress'),chapters()]); }catch(e){ return fail(e); }
  $v.innerHTML=`<h2 class="h2">আমার চর্চা</h2>
  <div class="card"><p style="margin-top:0">শিক্ষার্থীর অ্যাপটি আপনি নিজে ব্যবহার করে দেখতে পারেন — প্রশ্ন, ব্যাখ্যা, মডেল টেস্ট, ভুলের খাতা সব। আপনার চর্চার হিসাব আলাদা থাকবে, ক্লাসের হিসাবে বা “শিক্ষার্থী” তালিকায় আসবে না।</p>
  <button class="btn primary" id="go">▶ শিক্ষার্থীর অ্যাপে চর্চা শুরু করুন</button><p class="small muted">নতুন ট্যাবে খুলবে; এই ফোন/কম্পিউটারে আপনি “শিক্ষক” হিসেবে লগইন থাকবেন।</p></div>
  <h3>আমার অগ্রগতি</h3>${r.ok?progressHTML(r):'<p class="muted">এখনো চর্চা শুরু করেননি।</p>'}`;
  $('go').onclick=async()=>{
    const w=window.open('about:blank','_blank');
    try{ const s=await A('admin_teacher_session'); const url=studentUrl()+'#/teacher/'+s.token; if(w) w.location.href=url; else location.href=url; }
    catch(e){ if(w) w.close(); toast(errMsg(e),'err'); }
  };
}

// ───────── সেটিংস ─────────
async function viewSettings(){
  loading();
  let ov,sg; try{ [ov,sg]=await Promise.all([A('admin_overview'),A('admin_storage')]); }catch(e){ return fail(e); }
  const s=ov.settings||{}, url=studentUrl();
  const pct=Math.round(sg.db_bytes*100/sg.limit_bytes), mb=b=>toBn((b/1048576).toFixed(1));
  $v.innerHTML=`<h2 class="h2">সেটিংস</h2>
  <div class="card"><b>শিক্ষার্থীদের লিংক</b><p style="word-break:break-all"><a href="${esc(url)}" target="_blank" rel="noopener">${esc(url)}</a></p>
  <div class="row"><button class="btn" id="cp">লিংক কপি করুন</button><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent((s.app_name||'বাংলা চর্চা')+' — বাংলা ১ম ও ২য় পত্রের চর্চা, মডেল টেস্ট আর স্যারের টেস্ট: '+url)}">WhatsApp-এ পাঠান</a></div></div>
  <div class="card"><b>অ্যাপে যা দেখাবে</b>
  <label class="f">অ্যাপের নাম</label><input class="in" id="sa" value="${esc(s.app_name||'বাংলা চর্চা')}">
  <label class="f">কলেজের নাম</label><input class="in" id="sc" value="${esc(s.college||'')}">
  <label class="f">শিক্ষকের নাম</label><input class="in" id="st" value="${esc(s.teacher||'')}">
  <label class="f">ভুলের খাতা থেকে সরবে পরপর কতবার ঠিক হলে</label><select class="in" id="sw" style="width:auto">${[1,2,3].map(n=>`<option value="${n}" ${+s.wb_master===n||(!s.wb_master&&n===2)?'selected':''}>${toBn(n)} বার</option>`).join('')}</select>
  <label class="cbx" style="margin-top:12px"><input type="checkbox" id="sl" ${s.log_practice!==false?'checked':''}>অ্যাকাউন্ট ছাড়া চর্চার হিসাবও রাখা হবে</label>
  <button class="btn primary" id="ss" style="margin-top:12px">সংরক্ষণ করুন</button></div>
  <div class="card"><b>শিক্ষার্থীদের নোটিশ</b><p class="small muted">এখানে যা লিখবেন, শিক্ষার্থীদের অ্যাপের প্রথম পাতায় উপরে দেখাবে। খালি রাখলে কিছু দেখাবে না।</p>
  <textarea class="in" id="snot" rows="3" placeholder="যেমন: আগামীকাল সমাস অধ্যায়ের টেস্ট হবে।">${esc(s.notice||'')}</textarea>
  <button class="btn primary" id="snots" style="margin-top:8px">নোটিশ সংরক্ষণ করুন</button></div>
  <div class="card"><b>অ্যাকাউন্ট খোলা ও প্রবেশ</b>
  <label class="cbx" style="margin-top:8px"><input type="checkbox" id="sro" ${s.reg_open!==false?'checked':''}>নতুন অ্যাকাউন্ট খোলা যাবে</label>
  <label class="cbx" style="margin-top:8px"><input type="checkbox" id="srr" ${s.roster_only===true?'checked':''}>শুধু শিক্ষার্থী তালিকায় (রোল-নাম) থাকা রোলেই অ্যাকাউন্ট খোলা যাবে</label>
  <p class="small muted" style="margin:4px 0 0">দ্বিতীয়টি চালুর আগে <a href="#/roster">শিক্ষার্থী তালিকা</a> পূরণ করে নিন — নইলে কেউ অ্যাকাউন্ট খুলতে পারবে না।</p>
  <button class="btn primary" id="sreg" style="margin-top:10px">সংরক্ষণ করুন</button>
  <hr style="margin:14px 0;border:0;border-top:1px solid var(--line)">
  <b>সব শিক্ষার্থীকে লগআউট</b><p class="small muted">কোনো ফোন হারালে বা সন্দেহজনক কিছু ঘটলে ব্যবহার করুন। শিক্ষার্থীদের আবার রোল ও পিন দিয়ে ঢুকতে হবে; তাদের হিসাব মুছবে না।</p>
  <button class="btn danger" id="slo">সবাইকে লগআউট করুন</button></div>
  <div class="card"><b>ক্লাসভিত্তিক অধ্যায় দেখানো</b><p class="small muted">কোন শ্রেণির শিক্ষার্থী অনুশীলনে কোন পরীক্ষার অধ্যায় দেখবে। (অ্যাকাউন্ট ছাড়া চর্চায় ও শিক্ষকের নিজের চর্চায় সব দেখাবে।)</p>
  ${['একাদশ','দ্বাদশ'].map(c=>{ const cur=(s.class_exams&&s.class_exams[c])||['half','annual','test']; return `<div class="row" style="margin-top:6px"><b style="min-width:60px">${c}</b>${[['half','অর্ধবার্ষিক'],['annual','বার্ষিক'],['test','নির্বাচনি']].map(([v,t])=>`<label class="cbx"><input type="checkbox" data-ce="${c}" value="${v}" ${cur.includes(v)?'checked':''}>${t}</label>`).join('')}</div>`; }).join('')}
  <button class="btn primary" id="sce" style="margin-top:10px">সংরক্ষণ করুন</button></div>
  <div class="card"><b>রক্ষণাবেক্ষণ (অ্যাপ সাময়িক বন্ধ)</b><p class="small muted">চালু করলে শিক্ষার্থীরা অনুশীলন, লগইন বা নতুন অ্যাকাউন্ট খুলতে পারবে না — শুধু নিচের বার্তাটি দেখবে। স্যারের টেস্ট ও শিক্ষকের নিজের চর্চা চলবে।</p>
  <label class="cbx"><input type="checkbox" id="smn" ${s.maintenance===true?'checked':''}>অ্যাপ সাময়িক বন্ধ রাখুন</label>
  <input class="in" id="smm" style="margin-top:8px" value="${esc(s.maint_msg||'')}" placeholder="যেমন: নতুন প্রশ্ন যোগ হচ্ছে, সন্ধ্যা ৭টায় আবার চালু হবে।">
  <button class="btn primary" id="smns" style="margin-top:8px">সংরক্ষণ করুন</button></div>
  <div class="card"><b>ব্যাকআপ</b><p class="small muted">সব প্রশ্ন, অধ্যায়, সেটিংস, শিক্ষার্থী তালিকা ও অ্যাকাউন্টের তালিকা একটি ফাইলে নেমে আসবে। মাসে অন্তত একবার নামিয়ে কম্পিউটার বা গুগল ড্রাইভে রেখে দিন। প্রশ্নগুলো দরকার হলে এই ফাইল থেকেই “আমদানি” করা যাবে। (শিক্ষার্থীদের পিন ব্যাকআপে থাকে না।)</p>
  <button class="btn acc" id="sbk">⬇ ব্যাকআপ নামান</button></div>
  <div class="card"><b>জায়গা (বিনামূল্যের সীমা ${mb(sg.limit_bytes)} MB)</b>
  <div class="barline" style="margin:8px 0"><i class="${pct>80?'lo':pct>60?'md':''}" style="width:${Math.max(1,pct)}%"></i></div>
  <div class="small">ব্যবহার হয়েছে ${mb(sg.db_bytes)} MB (${toBn(pct)}%) · প্রশ্ন ${toBn(sg.rows.questions)} · অ্যাকাউন্ট ${toBn(sg.rows.students)} · উত্তরের হিসাব ${toBn(sg.rows.qstat)} · টেস্টের প্রচেষ্টা ${toBn(sg.rows.attempts)}</div>
  <details style="margin-top:8px"><summary style="cursor:pointer">পুরোনো তথ্য মুছে জায়গা খালি করুন</summary>
   <p class="small muted">মোছার আগে দরকারি টেস্টের Excel নামিয়ে রাখুন।</p>
   <div class="row"><select class="in" id="ck" style="width:auto"><option value="tests">বন্ধ হওয়া টেস্ট ও তার উত্তর</option><option value="sess_log">চর্চার সারাংশ</option><option value="daily_act">দৈনিক সময়ের হিসাব</option><option value="practice_log">অ্যাকাউন্ট ছাড়া চর্চার হিসাব</option><option value="sessions">পুরোনো লগইন</option></select>
   <select class="in" id="cd" style="width:auto"><option value="365">১ বছরের বেশি পুরোনো</option><option value="180">৬ মাসের বেশি পুরোনো</option><option value="90">৩ মাসের বেশি পুরোনো</option></select><button class="btn danger" id="cgo">মুছুন</button></div></details></div>
  <div class="card small"><a href="#/practice">অ্যাকাউন্ট ছাড়া চর্চার হিসাব দেখুন</a> · <a href="#/roster">শিক্ষার্থী তালিকা (রোল-নাম)</a></div>`;
  $('cp').onclick=()=>copy(url);
  $('ss').onclick=async()=>{ try{
    for(const [k,v] of [['app_name',$('sa').value.trim()||'বাংলা চর্চা'],['college',$('sc').value.trim()],['teacher',$('st').value.trim()],['wb_master',+$('sw').value],['log_practice',$('sl').checked]]) await A('admin_set_setting',{p_key:k,p_value:v});
    toast('সংরক্ষিত','ok'); }catch(e){ toast(errMsg(e),'err'); } };
  const SV=async(pairs)=>{ try{ for(const [k,v] of pairs) await A('admin_set_setting',{p_key:k,p_value:v}); toast('সংরক্ষিত','ok'); }catch(e){ toast(errMsg(e),'err'); } };
  $('snots').onclick=()=>SV([['notice',$('snot').value.trim()]]);
  $('sreg').onclick=async()=>{ if($('srr').checked&&!(ov.roster>0)){ if(!(await confirmBox('শিক্ষার্থী তালিকা খালি','তালিকা খালি থাকলে কেউ নতুন অ্যাকাউন্ট খুলতে পারবে না। তবুও চালু করবেন?','চালু করুন','না'))) return; }
    SV([['reg_open',$('sro').checked],['roster_only',$('srr').checked]]); };
  $('slo').onclick=async()=>{ if(!(await confirmBox('সবাইকে লগআউট করবেন?','সব শিক্ষার্থীকে আবার রোল ও পিন দিয়ে ঢুকতে হবে।','লগআউট করুন','না',true))) return;
    try{ const r=await A('admin_logout_all'); toast(toBn(r.count)+'টি সেশন বন্ধ হয়েছে','ok'); }catch(e){ toast(errMsg(e),'err'); } };
  $('sce').onclick=()=>{ const m={}; ['একাদশ','দ্বাদশ'].forEach(c=>{ m[c]=[...$v.querySelectorAll(`[data-ce="${c}"]:checked`)].map(x=>x.value); });
    if(!m['একাদশ'].length||!m['দ্বাদশ'].length) return toast('প্রতিটি শ্রেণির জন্য অন্তত একটি পরীক্ষা বাছুন','err'); SV([['class_exams',m]]); };
  $('smns').onclick=async()=>{ if($('smn').checked&&!(await confirmBox('অ্যাপ বন্ধ রাখবেন?','শিক্ষার্থীরা অনুশীলন করতে পারবে না, যতক্ষণ না আপনি আবার টিক তুলে দেন।','বন্ধ রাখুন','না',true))) return;
    SV([['maintenance',$('smn').checked],['maint_msg',$('smm').value.trim()]]); };
  $('sbk').onclick=async()=>{ try{ const b=await A('admin_backup'); const d=new Date(serverNow()); const ymd=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    const blob=new Blob([JSON.stringify(b,null,1)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='bangla-chorcha-backup-'+ymd+'.json'; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },1000);
    toast('ব্যাকআপ নেমেছে — প্রশ্ন '+toBn(b.questions.length)+'টি','ok'); }catch(e){ toast(errMsg(e),'err'); } };
  $('cgo').onclick=async()=>{ const k=$('ck'), d=$('cd');
    if(!(await confirmBox('মুছবেন?',k.options[k.selectedIndex].text+' — '+d.options[d.selectedIndex].text+'। এটি আর ফেরানো যাবে না।','মুছুন','না',true))) return;
    try{ const r=await A('admin_cleanup',{p_kind:k.value,p_days:+d.value}); toast(toBn(r.deleted)+'টি সারি মুছে ফেলা হয়েছে','ok'); viewSettings(); }catch(e){ toast(errMsg(e),'err'); } };
}

boot();
})();
