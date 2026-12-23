/* বাংলা চর্চা — শিক্ষক প্যানেল · admin-wrong.js
   শিক্ষার্থীর ভুলের রেকর্ড: কোন টপিকে বারবার ভুল হচ্ছে, সেই ভুলগুলোর PDF, টপিকের শিখি PDF আর আবার পরীক্ষার প্রশ্নপত্র
   সার্ভারের ফাংশন: admin_wrong {} → {students}; {student} → {student,topics,items}  (শুধু পড়ে, কিছু বদলায় না)
   ক্রম: … admin-lit → admin-wrong → admin-settings */
'use strict';
const WS=[['bn','বাংলা'],['cds','CDS'],['bng','বিসিএস বাংলা'],['lit','Literature'],['gram','Grammar']];
const wsOf=ch=>secOf(ch)?secOf(ch).k:CDS.is(ch)?'cds':'bn';
const WL=[['wb','ভুলের খাতায় আছে'],['rep','বারবার ভুল (২+)'],['all','কখনো ভুল হয়েছে']];
const wrErr=e=>/admin_wrong|schema cache|Could not find/i.test(String(e&&e.message||''))?'ভুলের রেকর্ড সার্ভারে চালু হয়নি। আগে Supabase-এ update11.sql চালান।':errMsg(e);
const wrWho=s=>s.teacher?'<b>আপনি</b> <span class="small muted">নিজের চর্চা</span>':`<b>${esc(s.name)}</b> <span class="small muted">রোল ${toBn(s.roll)} · ${esc([s.class||'পুরোনো ব্যাচ',s.grp].filter(Boolean).join(' · '))}</span>`;
const wKey=(c,t)=>c+'|'+(t||'');
const inW=(q,l)=>l==='wb'?q.wb:l==='rep'?q.wrong_n>1:true;

async function viewWrong(id){
  loading(); let r; try{ [r]=await Promise.all([A('admin_wrong',{p:id?{student:id}:{}}),chapters()]); }
  catch(e){ if(e&&e.code==='signed_out') return viewLogin(); $v.innerHTML=`<div class="card"><p>${esc(wrErr(e))}</p></div>`; return; }
  return id?wrongOne(id,r):wrongList(r.students||[]);
}
function wrongList(L){
  $v.innerHTML=`<a href="#/papers">← প্রশ্নপত্র</a><h2 class="h2">📕 শিক্ষার্থীর ভুল</h2><p class="small muted" style="margin-top:-4px">চর্চায় যা ভুল হয় তা এখানে জমা থাকে। একজনকে বেছে শুধু তার ভুলগুলো ছাপান বা আবার পরীক্ষা নিন।</p>
  <div class="card"><input class="in" id="wq" type="search" placeholder="নাম বা রোল লিখুন" aria-label="শিক্ষার্থী খুঁজুন"><div id="wl" style="margin-top:8px"></div></div>`;
  const draw=()=>{ const q=toEn($('wq').value.trim()).toLowerCase(), l=L.filter(s=>!q||!s.teacher&&(s.name.toLowerCase().includes(q)||toEn(s.roll).startsWith(q)));
    $('wl').innerHTML=l.slice(0,60).map(s=>`<a class="acr" href="#/wrong/${s.id}" style="color:inherit;text-decoration:none"><span>${wrWho(s)}<br><span class="small muted">খাতায় ${toBn(s.wb)}টি · বারবার ভুল ${toBn(s.rep)}টি · শেষ চর্চা ${ago(s.last)}</span></span><span class="btn sm">দেখুন</span></a>`).join('')||`<p class="muted small">${L.length?'এই খোঁজে কেউ নেই।':'এখনো কারও ভুল জমা হয়নি। কেউ চর্চায় ভুল করলে এখানে আসবে।'}</p>`; };
  $('wq').oninput=draw; draw();
}
function wrongOne(id,r){
  const s=r.student; if(!s){ location.hash='#/wrong'; return; }
  const items=r.items.map(q=>({...q,sec:wsOf(q.chapter_id),key:wKey(q.chapter_id,q.category)})), tops=r.topics.map(t=>({...t,sec:wsOf(t.ch),key:wKey(t.ch,t.cat)}));
  const who=s.teacher?'শিক্ষক':s.name, have=WS.filter(([k])=>items.some(q=>q.sec===k));
  if(!items.length){ $v.innerHTML=`<a href="#/wrong">← শিক্ষার্থীর ভুল</a><h2 class="h2">${wrWho(s)}</h2><div class="card">এখনো কোনো ভুল জমা হয়নি।</div>`; return; }
  const C=Object.assign({old:20,fresh:10,mk:1,min:20,neg:0},store.get('bc_wrpc',{})), F={sec:'',l:items.some(q=>q.wb)?'wb':'all',sel:{}};
  const pool=()=>items.filter(q=>(!F.sec||q.sec===F.sec)&&inW(q,F.l)), pick=()=>pool().filter(q=>F.sel[q.key]);
  const rows=()=>{ const n={}; pool().forEach(q=>n[q.key]=(n[q.key]||0)+1); return tops.filter(t=>n[t.key]).map(t=>({...t,now:n[t.key]})).sort((a,b)=>b.now-a.now||b.wrong-a.wrong); };
  $v.innerHTML=`<a href="#/wrong">← শিক্ষার্থীর ভুল</a><h2 class="h2">📕 ${wrWho(s)}</h2>
  <div class="card"><div class="row">${chipsHTML('ws',[['','সব বিভাগ'],...have],'')}</div><div class="row" style="margin-top:8px">${chipsHTML('wm',WL.map(([k,t])=>[k,`${t} · ${toBn(items.filter(q=>inW(q,k)).length)}`]),F.l)}</div></div>
  <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:4px"><b>১. টপিক বাছুন</b><span class="row"><button class="btn sm" id="w5">সবচেয়ে দুর্বল ৫টি</button><button class="btn sm" id="wa">সব</button><button class="btn sm" id="w0">সব বাদ</button></span></div><p class="small muted" style="margin:0">বেশি ভুলের টপিক আগে।</p><div id="wt"></div></div>
  <div class="info" id="wi"></div>
  <div class="card"><b>২. ছাপিয়ে পড়তে দিন</b><div id="wp"></div></div>
  <div class="card"><b>৩. আবার পরীক্ষা নিন</b><p class="small muted" style="margin:2px 0 0">যে প্রশ্নগুলো ভুল হয়েছে সেগুলো, আর চাইলে একই টপিকের নতুন প্রশ্ন।</p>
    <div class="pg2"><div><label class="f">ভুল করা প্রশ্ন</label><input class="in num" id="wo" inputmode="numeric" value="${toBn(C.old)}"></div><div><label class="f">একই টপিকের নতুন প্রশ্ন</label><input class="in num" id="wf" inputmode="numeric" value="${toBn(C.fresh)}"></div></div>
    <div class="pg2"><div><label class="f">প্রতি প্রশ্নের মান</label><input class="in" id="wmk" inputmode="decimal" value="${toBn(C.mk)}"></div><div><label class="f">সময় (মিনিট)</label><input class="in" id="wmn" inputmode="numeric" value="${toBn(C.min)}"></div></div>
    <label class="cbx" style="margin-top:10px"><input type="checkbox" id="wng" ${C.neg?'checked':''}>নির্দেশনায় লেখা থাকবে: ভুলে অর্ধেক নম্বর কাটা যাবে</label>
    <button class="btn primary" id="wgo" style="width:100%;margin-top:12px;min-height:50px">📄 প্রশ্নপত্র তৈরি করুন</button>
    <p class="small muted">তৈরির পর প্রশ্ন বদলানো বা বাদ দেওয়া যাবে; উত্তরমালা ও OMR শিটও পাবেন।</p></div>`;
  const busy=async(b,t,f)=>{ const o=b.innerHTML; b.disabled=true; b.innerHTML='<span class="spin"></span> '+t; try{ await f(); }catch(e){ perr(e); } if(b.isConnected){ b.innerHTML=o; b.disabled=false; } };
  function list(){
    let ch=''; $('wt').innerHTML=rows().map(t=>{ const tot=t.right+t.wrong, p=tot?Math.round(t.wrong*100/tot):0;
      return `<label class="chk" style="align-items:center"><input type="checkbox" value="${esc(t.key)}" ${F.sel[t.key]?'checked':''}><span>${esc(t.cat||chName(t.ch))}<br><span class="small muted">${t.cat?esc(chName(t.ch))+' · ':''}${toBn(tot)} উত্তরে ${toBn(t.wrong)} ভুল (${toBn(p)}%)${t.rep?` · বারবার ভুল ${toBn(t.rep)}টি`:''}</span></span><span class="n">${toBn(t.now)}টি</span></label>`; }).join('')||'<p class="muted small">এই বাছাইয়ে কোনো ভুল নেই।</p>';
    upd(); }
  function upd(){
    const l=pick(), k=new Set(l.map(q=>q.key)), m=l.filter(q=>q.kind==='mcq').length;
    $('wi').innerHTML=l.length?`<b>${toBn(k.size)}টি টপিক</b>, ${toBn(l.length)}টি ভুল প্রশ্ন${m<l.length?` (এর ${toBn(m)}টি MCQ, প্রশ্নপত্রে শুধু MCQ যাবে)`:''}`:'এখনো কোনো টপিক বাছা হয়নি।';
    const secs=Object.values(SECS).map(S=>[S,[...k].filter(x=>S.is(S.un(x)[0]))]).filter(x=>x[1].length);
    $('wp').innerHTML=`<button class="btn primary" id="wx" style="width:100%;margin-top:8px;min-height:50px" ${l.length?'':'disabled'}>📕 ভুল প্রশ্নগুলোর PDF, উত্তর ও ব্যাখ্যাসহ</button>${secs.map(([S,ks])=>`<button class="btn" data-les="${S.k}" style="width:100%;margin-top:8px;min-height:48px">📖 ${S.t}: এই ${toBn(ks.length)}টি টপিকের শিখি PDF</button>`).join('')}`;
    $('wx').onclick=()=>openWrong(who,l); $('wp').querySelectorAll('[data-les]').forEach(b=>b.onclick=e=>{ const [S,ks]=secs.find(x=>x[0].k===b.dataset.les); busy(e.currentTarget,'পাঠ সাজানো হচ্ছে…',()=>openLesson(S,ks,{rev:S.plain?0:1})); });
    $('wgo').disabled=!l.length; }
  const setAll=l=>{ F.sel={}; l.forEach(t=>F.sel[t.key]=1); list(); };
  $('wt').onchange=e=>{ if(e.target.checked) F.sel[e.target.value]=1; else delete F.sel[e.target.value]; upd(); };
  $('wa').onclick=()=>setAll(rows()); $('w0').onclick=()=>setAll([]); $('w5').onclick=()=>setAll(rows().slice(0,5));
  chipBind('ws',v=>{ F.sec=v; setAll(rows()); }); chipBind('wm',v=>{ F.l=v; setAll(rows()); });
  const keep=()=>store.set('bc_wrpc',C), nI=(i,k,mx)=>$(i).onchange=e=>{ C[k]=Math.max(0,Math.min(mx,num(e.target.value)||0)); e.target.value=toBn(C[k]); if(k!=='min'){ C.min=Math.max(5,Math.ceil((C.old+C.fresh)*.6/5)*5); $('wmn').value=toBn(C.min); } keep(); };
  nI('wo','old',150); nI('wf','fresh',100); nI('wmn','min',300); $('wmk').onchange=e=>{ C.mk=Math.min(20,parseFloat(toEn(e.target.value))||1); e.target.value=toBn(C.mk); keep(); }; $('wng').onchange=e=>{ C.neg=e.target.checked?1:0; keep(); };
  $('wgo').onclick=e=>busy(e.currentTarget,'প্রশ্ন সাজানো হচ্ছে…',async()=>{ const {data,miss}=await buildWrong(C,who,pick(),items); if(!data.parts[0].secs[0].items.length) return toast('এই বাছাইয়ে MCQ প্রশ্ন নেই','err');
    const x=await A('admin_paper_save',{p:{title:data.head.exam+' — '+data.head.subject,data}}); if(miss.length) store.set('bc_pmiss',{id:x.id,miss}); location.hash='#/paper/'+x.id; });
  setAll(rows());
}
// বেশিবার ভুল হওয়া প্রশ্ন আগে; নতুন প্রশ্ন টপিকগুলোর মধ্যে পালা করে
async function buildWrong(C,who,l,all){
  const mc=l.filter(q=>q.kind==='mcq'), old=mc.slice().sort((a,b)=>b.wrong_n-a.wrong_n||(a.last_at<b.last_at?1:-1)).slice(0,C.old), miss=[];
  const ks=[...new Set(mc.map(q=>q.key))], nw=[];
  if(C.fresh&&ks.length){
    const per=Math.min(60,ks.length<=3?C.fresh+10:Math.ceil(C.fresh/ks.length)*3+4), rq=ks.slice(0,60).map((k,i)=>{ const j=k.indexOf('|'), c=k.slice(j+1); return {id:'t'+i,src:'q',kinds:['mcq'],chapters:[k.slice(0,j)],...(c?{cats:[c]}:{}),n:per}; });
    const R=await A('admin_paper_pick',{p:{reqs:rq,exclude:all.map(q=>q.id)}}), L=shuf(rq.map(x=>(R[x.id]||[]).filter(q=>q.style!=='stim')));   // উদ্দীপকের প্রশ্ন এখানে উদ্দীপক ছাড়া আসে
    while(nw.length<C.fresh&&L.some(x=>x.length)) L.forEach(x=>{ if(x.length&&nw.length<C.fresh) nw.push(x.shift()); });
    if(nw.length<C.fresh) miss.push(`একই টপিকের নতুন প্রশ্ন: ${toBn(C.fresh)}টির জায়গায় ${toBn(nw.length)}টি`); }
  // একই অনুচ্ছেদ বা উদ্দীপকের প্রশ্ন পাশাপাশি থাকে
  const g={}, bl=[]; [...old,...nw].forEach(q=>{ if(q.stem){ const k=q.chapter_id+q.stem; if(!g[k]) bl.push(g[k]=[]); g[k].push(q); } else bl.push([q]); });
  const bn=[...old,...nw].some(q=>!CDS.any(q.chapter_id)||BNG.is(q.chapter_id)), items=shuf(bl).flat().map(q=>mkMcq(q,null,true)), n=items.length, tot=r2(n*C.mk);
  const last=store.get(bn?'bc_phead':'bc_phead_en',{}), one=ks.length===1?ks[0].slice(ks[0].indexOf('|')+1):'', nm=who&&who!=='শিক্ষক'?who:'';
  const note=bn?`প্রতিটি প্রশ্নের মান ${toBn(C.mk)}। প্রতিটি প্রশ্নের একটিমাত্র সঠিক উত্তর আছে।${C.neg?' প্রতিটি ভুল উত্তরের জন্য অর্ধেক নম্বর কাটা যাবে।':''}`:`There are ${n} questions. Each question has only one correct answer. ${C.mk===1?'Each question carries 1 mark.':'All questions carry equal marks.'}${C.neg?' Half of the marks for a question will be deducted for each wrong answer.':''}`;
  const time=bn?bnMin(C.min):enTime(C.min), sec=WS.map(x=>x[0]).filter(k=>[...old,...nw].some(q=>wsOf(q.chapter_id)===k)), sn={bn:'বাংলা',bng:'বিসিএস বাংলা',cds:'CDS English',lit:'English Literature',gram:'Grammar & Vocabulary'};
  const tops=sec.length===1&&SECS[sec[0]]?{mode:sec[0],tops:ks}:{mode:'wrong'};
  return {miss,data:{v:1,...(bn?{}:{lang:'en'}),mk:C.mk,cfg:{...tops,pick:[]},head:{inst:last.inst||(bn?'কলারোয়া সরকারি কলেজ, কলারোয়া, সাতক্ষীরা':'Kalaroa Government College, Kalaroa, Satkhira'),exam:(bn?'ভুল থেকে আবার পরীক্ষা':'Revision Test')+(nm?' — '+nm:''),year:'',cls:last.cls||'',subject:(sec.length===1?sn[sec[0]]:sec.map(k=>sn[k]).join(', '))+(one?': '+one:''),code:'',date:'',time,marks:bn?toBn(tot):tot},join:0,parts:[{k:'mcq',title:'',time,marks:bn?toBn(tot):tot,note,secs:[{t:'',d:'',ch:'',items}]}],opt:{font:'serif',size:bn?11:10.5,cols:1,mcols:2,tags:0,sets:1},omr:{digits:3,per:1}}};
}
// শিখি PDF ও প্রশ্নপত্রের পাতায়: কোনো শিক্ষার্থীর ভুলের টপিকগুলো এক চাপে বাছা
async function wrongPicker(el,k,cb){
  let r; try{ r=await A('admin_wrong',{p:{}}); }catch(e){ return; } if(!el.isConnected||!r.students.length) return;
  el.innerHTML=`<label class="f" style="margin-top:0">শিক্ষার্থীর ভুল থেকে টপিক নিন</label><div class="row" style="flex-wrap:nowrap;margin-bottom:10px"><select class="in" id="lws" style="flex:1;min-width:0"><option value="">শিক্ষার্থী বাছুন</option>${r.students.map(s=>`<option value="${s.id}">${s.teacher?'আমার নিজের ভুল':esc(s.name)+' (রোল '+toBn(s.roll)+')'}</option>`).join('')}</select><a class="btn" id="lwa" hidden>রেকর্ড</a></div>`;
  $('lws').onchange=async e=>{ const id=+e.target.value, a=$('lwa'); a.hidden=!id; if(!id) return; a.href='#/wrong/'+id; e.target.disabled=true;
    try{ const x=await A('admin_wrong',{p:{student:id}}), l=x.topics.filter(t=>wsOf(t.ch)===k), w=l.filter(t=>t.wb), u=(w.length?w:l).map(t=>wKey(t.ch,t.cat)); if(u.length){ cb(u); toast(`ভুল হওয়া ${toBn(u.length)}টি টপিক বাছা হয়েছে`,'ok'); } else toast('এই বিভাগে তার কোনো ভুল জমা নেই','err'); }catch(x){ perr(x); }
    e.target.disabled=false; };
}
// ───────── ভুল প্রশ্নগুলোর PDF: প্রশ্ন, উত্তর, ব্যাখ্যা; টপিক ধরে সাজানো ─────────
function openWrong(who,l){
  const O=Object.assign({size:11,cols:2,ans:1,ex:1},store.get('bc_wrpv',{})), h=store.get('bc_phead',{}), inst=h.inst||'কলারোয়া সরকারি কলেজ, কলারোয়া, সাতক্ষীরা';
  const w=document.createElement('div'); w.id='pv'; const old=document.title, q=id=>w.querySelector('#'+id), on=(v,x)=>v===x?'on':'', KE='abcdef';
  const ans=x=>{ if(x.answer) return x.answer; const k=x.akey||{}; return k.model||k.answer||(Array.isArray(k.right)?k.right.join(', '):'')||''; };
  const one=(x,i,st)=>{ const en=CDS.en(x), o=x.options||[], a=ans(x), e=CDS.parse(x.explain), L=en?KE:KKG, N=j=>L[j]||''; let ex='';
    if(O.ex&&x.explain) ex=e?[e.m,e.b].filter(Boolean).join(' · ')||e.e:x.explain;
    return `${st?`<div class="wst">${rich(x.stem)}</div>`:''}<div class="wq"><div><b>${toBn(i)}.</b> ${rich(CDS.strip(x.chapter_id,x.text))}${x.wrong_n>1?` <small>(${toBn(x.wrong_n)} বার ভুল)</small>`:''}</div>${o.length?`<div class="wo">${o.map((y,j)=>`<span>${N(j)}) ${esc(y)}</span>`).join('')}</div>`:''}${O.ans&&a?`<div class="wa">উত্তর: <b>${o.includes(a)?N(o.indexOf(a))+') ':''}${rich(a)}</b></div>`:''}${ex?`<div class="wx">${rich(ex)}</div>`:''}</div>`; };
  const doc=()=>{ const g={}; l.forEach(x=>(g[x.key]=g[x.key]||[]).push(x)); Object.keys(g).forEach(k=>{ const o=[...new Set(g[k].map(x=>x.stem||''))]; g[k].sort((a,b)=>o.indexOf(a.stem||'')-o.indexOf(b.stem||'')); }); let i=0, key=[];
    const body=Object.values(g).sort((a,b)=>b.length-a.length).map(z=>`<div class="lz-t"><h3>${esc(z[0].category||chName(z[0].chapter_id))} <small>${esc(z[0].category?chName(z[0].chapter_id)+' · ':'')}${toBn(z.length)}টি</small></h3>${z.map((x,j)=>{ i++; const o=x.options||[], a=ans(x); key.push(`${toBn(i)}. ${o.includes(a)?(CDS.en(x)?KE:KKG)[o.indexOf(a)]:esc(a)}`); return one(x,i,x.stem&&(!j||z[j-1].stem!==x.stem)); }).join('')}</div>`).join('');
    return `<div class="ph"><div class="p1">${esc(inst)}</div><div class="p2 b">ভুলের খাতা${who?' — '+esc(who):''}</div><div class="p3">${toBn(l.length)}টি প্রশ্ন, ${toBn(Object.keys(g).length)}টি টপিক</div></div><div class="pm"><span></span><span>তারিখ: ${esc(fmtDateTime(new Date(serverNow()).toISOString()).split(' ')[0])}</span></div><div class="lz lz-${O.cols}">${body}</div>${O.ans?'':`<div class="lz-n"></div><div class="lz-c">উত্তর</div><div class="wk">${key.map(x=>`<span>${x}</span>`).join('')}</div>`}`; };
  w.innerHTML=`<div class="pvb"><div class="row" style="flex-wrap:nowrap"><button class="btn sm" id="pvx">← ফিরুন</button><b style="flex:1;text-align:center">ভুলের খাতা PDF</b><button class="btn sm primary" id="pvp">⬇ PDF / প্রিন্ট</button></div>
   <div class="row pvo"><span class="small">অক্ষর</span><button class="btn sm" data-z="-0.5" aria-label="অক্ষর ছোট">−</button><b id="lzz"></b><button class="btn sm" data-z="0.5" aria-label="অক্ষর বড়">+</button><div class="chips" id="lzc"><button class="chip ${on(O.cols,1)}" data-v="1">১ কলাম</button><button class="chip ${on(O.cols,2)}" data-v="2">২ কলাম</button></div></div>
   <div class="row pvo"><label class="cbx small"><input type="checkbox" id="w1" ${O.ans?'checked':''}>প্রশ্নের নিচেই উত্তর</label><label class="cbx small"><input type="checkbox" id="w2" ${O.ex?'checked':''}>ব্যাখ্যা</label></div></div>
   <div class="pvw"><div id="pvd0" class="sheet fs ks f-serif"></div><p class="pvh">“প্রশ্নের নিচেই উত্তর” তুলে দিলে উত্তরগুলো শেষ পাতায় যাবে। PDF পেতে “PDF / প্রিন্ট” চেপে প্রিন্টার হিসেবে <b>Save as PDF</b> বাছুন।</p></div><style>@page{size:A4;margin:12mm}</style>`;
  document.body.appendChild(w); document.body.classList.add('pvon');
  const draw=()=>{ store.set('bc_wrpv',{size:O.size,cols:O.cols,ans:O.ans,ex:O.ex}); q('lzz').textContent=toBn(O.size); const el=q('pvd0'); el.style.cssText=`--fs:${O.size}pt;--lh:1.42;--ws:0em;--gap:.5em`; el.innerHTML=`<div class="part np">${doc()}</div>`; el.style.zoom=Math.min(1,Math.min(window.innerWidth-16,900)/(210*MM)); };
  w.querySelectorAll('[data-z]').forEach(b=>b.onclick=()=>{ O.size=Math.max(8,Math.min(16,O.size+(+b.dataset.z))); draw(); });
  q('lzc').onclick=e=>{ const b=e.target.closest('.chip'); if(!b) return; O.cols=+b.dataset.v; q('lzc').querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x===b)); draw(); };
  q('w1').onchange=e=>{ O.ans=e.target.checked?1:0; draw(); }; q('w2').onchange=e=>{ O.ex=e.target.checked?1:0; draw(); };
  const close=()=>{ w.remove(); document.body.classList.remove('pvon'); document.title=old; window.removeEventListener('hashchange',close); }; q('pvx').onclick=close; window.addEventListener('hashchange',close);
  q('pvp').onclick=async()=>{ document.title=('ভুলের খাতা'+(who?' - '+who:'')).replace(/[\\/:*?"<>|]/g,' '); try{ await document.fonts.ready; }catch(e){} window.print(); };
  draw();
}
