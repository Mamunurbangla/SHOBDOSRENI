/* বাংলা চর্চা — শিক্ষার্থীর অ্যাপ · app-lit.js
   বিসিএস বাংলা, English Literature আর Grammar & Vocabulary বিভাগ: প্রথম পাতা, অধ্যায় ও টপিক, শেখা, নিজের মতো পরীক্ষা, আগের প্রশ্ন, ব্যাখ্যাসহ পড়া
   শুধু শিক্ষক আর শিক্ষক যাদের অনুমতি দিয়েছেন তারা দেখে; যাচাই হয় সার্ভারে (lit_me, lit_start, lit_check, lit_read; gram_…, bng_…)।
   তিন বিভাগ একই ছাঁচ (mkSecApp) থেকে তৈরি। ক্রম: … app-cds → app-lit → app-main */
'use strict';
const mkSecApp=(S,o)=>{
let LD=null;            // {on, chapters:[{id,n,cats}], tags:{…}} — সার্ভার থেকে
const BQ=S.bn?'বিসিএস':'BCS', H='#/'+S.k, BK='bc_'+S.k+'b';
const isOn=()=>!!(SES&&LD&&LD.on&&LD.tok===tok());
const chOf=id=>isOn()&&LD.chapters.find(c=>c.id===id)||undefined;
const sum=()=>LD.chapters.reduce((a,c)=>a+c.n,0);
async function load(force){
  if(!SES){ LD=null; return false; }
  const t=tok(); if(LD&&LD.tok===t&&!force&&Date.now()-LD.at<300000) return isOn();
  try{ const r=await rpc(S.k+'_me',{p_token:t}); if(tok()!==t) return false;
    LD={tok:t,at:Date.now(),on:!!(r&&r.ok&&r.on),tags:r&&r.tags||{},chapters:(r&&r.chapters||[]).map(c=>({...c,name:S.name(c.id),paper:S.paper,part:S.k,exam:'half',cats:c.cats||{},counts:{'mcq:general':c.n}}))}; }
  catch(e){ if(e.code==='network'||e.code==='server') return isOn(); LD={tok:t,at:Date.now(),on:false,chapters:[],tags:{}}; }
  return isOn();
}
const tile=()=>isOn()?`<a class="tile cdst" href="${H}"><div class="ic">${S.i}</div><div><h3>${S.t}</h3><p>${toBn(sum())}টি প্রশ্ন — ${o.sub}</p></div><div class="rt">›</div></a>`:'';
// spec: {chapters,tops,tag,bcs,n}; পরীক্ষার মতো দিলে BCS-এর নিয়মে ভুলে অর্ধেক নম্বর কাটা
const run=(label,spec,o)=>startRun(Object.assign({label,spec,instant:true,kind:'practice',back:H,cds:!S.bn,sec:S.k,nv:.5},o));
const minOf=n=>Math.max(5,Math.ceil(n*.6/5)*5);

async function route2(p){
  loading();
  if(!await load()){ $view.innerHTML=`<div class="card"><h2 class="h2" style="margin-top:0">${S.t}</h2><p>${SES?'এই বিভাগটি তোমার জন্য চালু নেই। আগ্রহী হলে স্যারের সঙ্গে কথা বলো।':'এই বিভাগ দেখতে আগে লগইন করো।'}</p><a class="btn" href="${SES?'#/':'#/login'}">${SES?'প্রথম পাতায় যাও':'লগইন'}</a></div>`; return; }
  const h=location.hash; try{ await S.load(); }catch(e){ return failBox(e,'#/'); } if(location.hash!==h) return;
  const d=x=>decodeURIComponent(x||'');
  switch(p[1]){
    case 'ch': return viewCh(d(p[2]));
    case 't': return viewTopic(d(p[2]),d(p[3]));
    case 'build': return viewBuild();
    case 'bcs': return viewOld();
    case 'read': return viewRead(d(p[2]),d(p[3]));
    default: return home();
  }
}

// গ্রামার ও Vocabulary আলাদা করে দেখার বোতাম; যেটি শেষে বেছেছিলে সেটিই থাকে
const parts=()=>(S.split||[]).filter(s=>LD.chapters.some(c=>s.re.test(c.id)));
function home(){
  const pt=parts(), pi=pt.length>1?Math.min(pt.length-1,+store.get('bc_'+S.k+'pt',0)||0):-1, inp=id=>pi<0||pt[pi].re.test(id);
  const w=WB?Object.keys(WB.by).filter(S.is).reduce((a,k)=>a+WB.by[k],0):0, tg=Object.keys(LD.tags).length;
  $view.innerHTML=`<div class="chero"><h2>${S.t}</h2><p>${o.hero}</p>
    <button class="btn block cgo" id="day">আজকের ২০টি প্রশ্ন</button></div>
  <div class="tiles2">
    ${S.bn?`<button class="tile" id="mdl"><div class="ic" style="background:var(--pri-soft)">🎯</div><div><h3>৩০ নম্বরের মডেল টেস্ট</h3><p>প্রিলির ভাগে: ভাষা ১৫, প্রাচীন ও মধ্যযুগ ৫, আধুনিক ১০ · ১৮ মিনিট</p></div></button>`:''}
    <a class="tile" href="${H}/build"><div class="ic" style="background:var(--gold-soft)">🧩</div><div><h3>নিজের মতো পরীক্ষা</h3><p>টপিক, সংখ্যা, সময় বেছে নাও</p></div></a>
    <a class="tile" href="${H}/bcs"><div class="ic" style="background:var(--blue-soft)">🏛️</div><div><h3>আগের ${BQ} প্রশ্ন</h3><p>${toBn(tg)}টি পরীক্ষার ${S.s} অংশ</p></div></a>
    <button class="tile" id="lw" ${w?'':'disabled'}><div class="ic" style="background:var(--bad-soft)">📕</div><div><h3>${S.s}${o.er} ভুল</h3><p>${w?toBn(w)+'টি জমা আছে, আবার দাও':'এখনো কোনো ভুল জমা নেই'}</p></div></button>
  </div>
  ${pi<0?'':`<div class="chips" id="hpt" style="margin:14px 0 0">${pt.map((s,i)=>`<button class="chip ${i===pi?'on':''}" aria-pressed="${i===pi}" data-v="${i}">${s.t} <small>${toBn(LD.chapters.reduce((a,c)=>a+(s.re.test(c.id)?c.n:0),0))}</small></button>`).join('')}</div>`}
  ${S.G.map(g=>{ const l=g.ch.filter(inp).map(chOf).filter(Boolean); return l.length?`<div class="h3">${g.i} ${esc(g.t)}</div>${l.map(c=>`<a class="tile" href="${H}/ch/${c.id}"><div><h3>${esc(c.name)}</h3><p>${esc(S.T[c.id][1])} · ${toBn(Object.keys(c.cats).length)}টি টপিক, ${toBn(c.n)}টি প্রশ্ন</p></div><div class="rt">${WB&&WB.by[c.id]?`<span class="tag r">ভুল ${toBn(WB.by[c.id])}</span>`:'›'}</div></a>`).join('')}`:''; }).join('')}`;
  $('day').onclick=()=>run('আজকের ২০টি',pi<0?{n:20}:{chapters:LD.chapters.map(c=>c.id).filter(inp),n:20});
  if($('hpt')) $('hpt').onclick=e=>{ const b=e.target.closest('.chip'); if(b){ const y=scrollY; store.set('bc_'+S.k+'pt',+b.dataset.v); home(); scrollTo(0,y); } };
  if($('mdl')) $('mdl').onclick=()=>run('৩০ নম্বরের মডেল টেস্ট',{n:30},{mode:'model',instant:false,timeSec:18*60,neg:true});
  $('lw').onclick=()=>run(S.s+o.er+' ভুলগুলো',{chapters:LD.chapters.map(c=>c.id),n:Math.min(50,w)},{mode:'wrong',kind:'wrong'});
  if(!WB) refreshWB().then(x=>{ if(x&&x.total&&location.hash===H) home(); });
}

function viewCh(id){
  const c=chOf(id); if(!c){ location.hash=H; return; } const back=H+'/ch/'+id, w=WB&&WB.by[id];
  $view.innerHTML=`<a href="${H}" class="small">← ${S.t}</a><h2 class="h2" style="margin-top:6px">${esc(c.name)}</h2><p class="muted small" style="margin:-4px 0 10px">${esc(S.T[id][1])} · ${toBn(c.n)}টি প্রশ্ন</p>
  <div class="card"><b>পুরো অধ্যায় মিলিয়ে</b><div class="row" style="margin-top:10px"><button class="btn primary" id="c1">২০টি অনুশীলন</button><button class="btn" id="c2">৫০টি পরীক্ষার মতো</button>${w?`<button class="btn" id="c3">ভুল ${toBn(w)}টি আবার</button>`:''}</div></div>
  <div class="h3">টপিক</div>${S.cats(c).map(([t,n])=>{ const L=S.les(S.key(id,t)); return `<a class="tile" href="${H}/t/${id}/${enc(t)}"><div><h3>${esc(t)}</h3><p>${L&&L.b!==t?esc(L.b)+' · ':''}${toBn(n)}টি প্রশ্ন</p></div><div class="rt">›</div></a>`; }).join('')}`;
  $('c1').onclick=()=>run(c.name,{chapters:[id],n:20},{back});
  $('c2').onclick=()=>{ const n=Math.min(50,c.n); run(c.name,{chapters:[id],n},{instant:false,timeSec:minOf(n)*60,neg:true,back}); };
  if(w) $('c3').onclick=()=>run(c.name+' — ভুলগুলো',{chapters:[id],n:Math.min(50,w)},{mode:'wrong',kind:'wrong',back});
}

function viewTopic(id,t){
  const c=chOf(id), n=c&&c.cats[t]; if(!n){ location.hash=H+(c?'/ch/'+id:''); return; }
  const k=S.key(id,t), L=S.les(k), ts=S.cats(c).map(x=>x[0]), i=ts.indexOf(t), base=H+'/t/'+id+'/', back=base+enc(t), pr=ts[i-1], nx=ts[i+1], m=Math.min(50,n);
  $view.innerHTML=`<a href="${H}/ch/${id}" class="small">← ${esc(c.name)}</a><h2 class="h2" style="margin-top:6px">${esc(t)}</h2>${L?`${L.b&&L.b!==t?`<p class="muted" style="margin:-4px 0 8px">${esc(L.b)}</p>`:''}<div class="card lz">${S.html(L,{tab:1})}</div>`:''}
  <div id="lzq"><button class="btn block" id="lzb">${o.rev(n)}</button></div>
  <div class="card" style="margin-top:12px"><b>এই টপিকের ${toBn(n)}টি প্রশ্ন</b><p class="small muted" style="margin:4px 0 10px">আগে পড়ো, তারপর নিজেকে যাচাই করো।</p>
    ${n>10?`<button class="btn primary block" id="t1">১০টি অনুশীলন করো</button>`:''}<div class="row" style="margin-top:8px"><button class="btn ${n>10?'':'primary'}" id="t2">${n>50?'৫০টি দাও':`সব ${toBn(n)}টি দাও`}</button><button class="btn" id="t3">পরীক্ষার মতো দাও</button><a class="btn" href="${H}/read/${id}/${enc(t)}">ব্যাখ্যাসহ পড়ো</a></div></div>
  <div class="navq">${pr?`<a class="btn" href="${base+enc(pr)}">← ${esc(pr)}</a>`:'<span></span>'}${nx?`<a class="btn" href="${base+enc(nx)}">${esc(nx)} →</a>`:''}</div>`;
  if($('t1')) $('t1').onclick=()=>run(t,{tops:[k],n:10},{back});
  $('t2').onclick=()=>run(t,{tops:[k],n:m},{back});
  $('t3').onclick=()=>run(t,{tops:[k],n:m},{instant:false,timeSec:minOf(m)*60,neg:true,back});
  $('lzb').onclick=async e=>{ e.target.disabled=true; e.target.innerHTML='<span class="spin"></span>';
    try{ const r=await call(S.k+'_read',{p:{s:tok(),d:DEV,tops:[k],n:100}}); if(!r.ok) throw r.error; const b=$('lzq'); if(b) b.innerHTML=`<div class="card lz">${S.html({c:id,t,p:[],w:L&&L.w,h:L&&L.h},{tab:0,qs:r.items})}</div>`; }
    catch(x){ toast(errMsg(x),'err'); const b=$('lzb'); if(b){ b.disabled=false; b.textContent='দ্রুত ঝালাই: আবার চেষ্টা করো'; } } };
}

function viewBuild(){
  const B=Object.assign({sel:{},n:20,m:15,bcs:0,neg:true,inst:false},store.get(BK,{})); Object.keys(B.sel).forEach(k=>{ const [c,t]=S.un(k), x=chOf(c); if(!x||!x.cats[t]) delete B.sel[k]; });
  $view.innerHTML=`<a href="${H}" class="small">← ${S.t}</a><h2 class="h2" style="margin-top:6px">নিজের মতো পরীক্ষা</h2>
  <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:8px"><b>কোন কোন টপিক</b><button class="btn sm" id="b0">সব বাদ</button></div><div id="bp"></div><p class="small muted" style="margin:8px 0 0">কিছু না বাছলে পুরো বিভাগ থেকে প্রশ্ন আসবে।</p></div>
  <div class="card"><label class="f" style="margin-top:0">কয়টি প্রশ্ন (সর্বোচ্চ ১৫০)</label><div class="row"><div class="chips" id="bn">${[10,20,30,50,100].map(n=>`<button class="chip ${B.n===n?'on':''}" data-v="${n}">${toBn(n)}</button>`).join('')}</div><input class="in num" id="bnx" inputmode="numeric" style="width:80px" value="${toBn(B.n)}" aria-label="প্রশ্নসংখ্যা"></div>
    <label class="f">সময় (মিনিট, খালি রাখলে সময় ছাড়া)</label><input class="in num" id="bm" inputmode="numeric" value="${B.m?toBn(B.m):''}">
    <label class="f">ফল কখন দেখবে</label><div class="chips" id="bi"><button class="chip ${B.inst?'':'on'}" data-v="0">শেষে একসঙ্গে</button><button class="chip ${B.inst?'on':''}" data-v="1">প্রতি প্রশ্নের পরেই</button></div>
    ${S.tag?`<label class="row small" style="margin-top:12px;gap:8px"><input type="checkbox" id="bb" ${B.bcs?'checked':''} style="width:20px;height:20px"> শুধু আগের BCS পরীক্ষায় আসা প্রশ্ন</label>`:`<label class="f">কোন প্রশ্ন</label><div class="chips" id="bo">${[[0,'সব প্রশ্ন'],[1,'আগের পরীক্ষায় আসা'],[2,`শুধু ${BQ}-এ আসা`.replace('বিসিএস-এ','বিসিএসে')]].map(([v,x])=>`<button class="chip ${+B.bcs===v?'on':''}" data-v="${v}">${x}</button>`).join('')}</div>`}
    <label class="row small" style="margin-top:10px;gap:8px"><input type="checkbox" id="bg" ${B.neg?'checked':''} style="width:20px;height:20px"> ভুলে অর্ধেক নম্বর কাটা যাবে (${S.bn?'বিসিএসের':'BCS-এর'} নিয়ম)</label></div>
  <div class="cbar"><button class="btn primary block" id="go"></button></div>`;
  const ks=()=>Object.keys(B.sel), num=x=>parseInt(toEn(x),10)||0;
  const pk=S.picker($('bp'),LD.chapters,B.sel,()=>upd());
  const upd=()=>{ store.set(BK,B); const av=ks().length?pk.count():sum(); $('go').textContent=(ks().length?toBn(ks().length)+'টি টপিক থেকে ':'সব টপিক থেকে ')+(B.bcs?'সর্বোচ্চ ':'')+toBn(Math.min(B.n,av))+'টি প্রশ্ন শুরু করো'; };
  $('b0').onclick=()=>pk.clear();
  const setN=n=>{ B.n=Math.max(1,Math.min(150,n||20)); $('bnx').value=toBn(B.n); if(B.m){ B.m=minOf(B.n); $('bm').value=toBn(B.m); } document.querySelectorAll('#bn .chip').forEach(c=>c.classList.toggle('on',+c.dataset.v===B.n)); upd(); };
  $('bn').onclick=e=>{ const b=e.target.closest('.chip'); if(b) setN(+b.dataset.v); }; $('bnx').onchange=e=>setN(num(e.target.value));
  $('bm').onchange=e=>{ B.m=Math.min(300,num(e.target.value)); upd(); }; chipGroup('bi'); $('bi').addEventListener('click',()=>{ B.inst=chipVal('bi')==='1'; upd(); });
  if($('bb')) $('bb').onchange=e=>{ B.bcs=e.target.checked?1:0; upd(); }; if($('bo')){ chipGroup('bo'); $('bo').addEventListener('click',()=>{ B.bcs=+chipVal('bo'); upd(); }); } $('bg').onchange=e=>{ B.neg=e.target.checked; upd(); };
  $('go').onclick=()=>run(S.title(ks(),LD.chapters)||'নিজের মতো পরীক্ষা',{tops:ks(),bcs:B.bcs?+B.bcs:'',n:B.n},{instant:B.inst,timeSec:B.m*60,neg:B.neg,back:H+'/build'});
  upd();
}

function viewOld(){
  const l=Object.entries(LD.tags).sort((a,b)=>S.tagNo(b[0])-S.tagNo(a[0])||(a[0]<b[0]?-1:1)), tot=l.reduce((a,x)=>a+x[1],0);
  $view.innerHTML=`<a href="${H}" class="small">← ${S.t}</a><h2 class="h2" style="margin-top:6px">আগের ${BQ} প্রশ্ন</h2><p class="muted small" style="margin:-4px 0 8px">${o.old}</p>
  <button class="btn primary block" id="mx">সব সাল মিলিয়ে ২০টি</button>
  ${l.map(([t,n])=>`<div class="card" style="padding:12px 14px"><div class="row" style="justify-content:space-between"><b>${esc(t)}</b><span class="small muted">${toBn(n)}টি</span></div><div class="row" style="margin-top:8px"><button class="btn sm primary" data-t="${esc(t)}">অনুশীলন করো</button><a class="btn sm" href="${H}/read/tag/${enc(t)}">ব্যাখ্যাসহ পড়ো</a></div></div>`).join('')}`;
  $('mx').onclick=()=>run('আগের '+BQ+' প্রশ্ন',{bcs:o.bcs,n:20},{back:H+'/bcs'});
  $view.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>run(b.dataset.t,{tag:b.dataset.t,n:LD.tags[b.dataset.t]},{back:H+'/bcs'}));
}

async function viewRead(a,b){
  const tag=a==='tag'?b:'', N=20, back=tag?H+'/bcs':H+'/t/'+a+'/'+enc(b); let off=0;
  $view.innerHTML=`<a href="${back}" class="small">← ফিরে যাও</a><div class="row" style="justify-content:space-between;margin:8px 0"><h2 class="h2" style="margin:0">${esc(b)}</h2>${S.bn?'':CDS.langHTML()}</div><div id="rl"></div><div id="rm" class="center" style="padding:16px"></div>`;
  const more=async()=>{ $('rm').innerHTML='<span class="spin"></span>';
    try{ const r=await call(S.k+'_read',{p:{s:tok(),d:DEV,tops:tag?[]:[S.key(a,b)],tag,off,n:N}}); if(!r.ok) throw r.error; if(!$('rl')) return;
      $('rl').insertAdjacentHTML('beforeend',r.items.map((q,i)=>`<div class="res r"><div class="small muted">${toBn(off+i+1)}${q.board&&!tag?' · '+esc(q.board):tag?' · '+esc(S.name(q.chapter)):''}</div><div class="qtext mcq ${S.bn?'':'enq'}">${para(q.text)}</div>${optBtns(q.options,null,q.answer,'',true,true,!S.bn)}${CDS.exHTML(q.explain,1)||(q.explain?`<div class="ex">${esc(q.explain)}</div>`:'')}</div>`).join(''));
      off+=r.items.length; $('rm').innerHTML=off<r.total&&r.items.length?`<button class="btn block" id="rb">আরও ${toBn(Math.min(N,r.total-off))}টি দেখো <span class="small muted">(${toBn(off)}/${toBn(r.total)})</span></button>`:'<span class="muted">শেষ</span>'; const x=$('rb'); if(x) x.onclick=more;
    }catch(e){ const m=$('rm'); if(m) m.innerHTML=`<p>${esc(errMsg(e))}</p>`; } };
  more();
}
return {S,on:isOn,ch:chOf,load,tile,run,route:route2,er:o.er};
};
const SAPP={
  bng:mkSecApp(BNG,{er:'র',sub:'ভাষা, ব্যাকরণ ও সাহিত্য; আগের বিসিএস প্রশ্ন',hero:'ভাষা আর সাহিত্যের টপিক ধরে পড়ো, তারপর ওই টপিকের MCQ দিয়ে যাচাই করো।',old:'কোন বিসিএসে বাংলা থেকে কী এসেছিল।',bcs:2,rev:n=>'দ্রুত ঝালাই: '+(n>100?'১০০টি':'সব')+' প্রশ্ন উত্তরসহ দেখো'}),
  lit:mkSecApp(LIT,{er:'ের',sub:'যুগ, লেখক, উক্তি, চরিত্র, আগের BCS প্রশ্ন',hero:'BCS-এর জন্য যুগ, লেখক আর টপিক ধরে পড়ো, তারপর MCQ দিয়ে যাচাই করো।',old:'কোন BCS-এ ইংরেজি সাহিত্য থেকে কী এসেছিল।',bcs:1,rev:()=>'দ্রুত ঝালাই: প্রশ্নে আসা সব তথ্য দেখো'}),
  gram:mkSecApp(GRM,{er:'ের',sub:'নিয়ম, শব্দ, idiom শেখা আর টপিক ধরে MCQ',hero:'নিয়ম আর শব্দ উদাহরণসহ পড়ো, তারপর ওই টপিকের MCQ দিয়ে যাচাই করো।',old:'কোন BCS-এ ইংরেজি গ্রামার ও শব্দভান্ডার থেকে কী এসেছিল।',bcs:2,rev:n=>'দ্রুত ঝালাই: '+(n>100?'১০০টি':'সব')+' প্রশ্নের বাক্য উত্তরসহ দেখো'})};
const SKEYS=Object.keys(SAPP), loadSecs=()=>Promise.all(SKEYS.map(k=>SAPP[k].load()));
const secAppOf=id=>{ const s=secOf(id); return s?SAPP[s.k]:null; };
// সার্ভারের কোন ফাংশন: pr_, cds_, bng_, lit_ বা gram_
const runFn=(c,f)=>(c.sec||(c.lit?'lit':c.cds?'cds':'pr'))+'_'+f;
