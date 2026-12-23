/* বাংলা চর্চা — শিক্ষার্থীর অ্যাপ · app-cds.js
   CDS English বিভাগ: প্রথম পাতা, ধরন, টপিক ধরে শেখা, নিজের মতো পরীক্ষা, পুরো প্রশ্নপত্র, ব্যাখ্যাসহ পড়া
   শুধু শিক্ষক আর শিক্ষক যাদের অনুমতি দিয়েছেন তারা দেখে; যাচাই হয় সার্ভারে (cds_me, cds_start, cds_read)।
   ক্রম: … app-test → app-cds → app-main */
'use strict';
let CD=null;            // {on, chapters:[{id,n,cats}], tags:{…}} — সার্ভার থেকে
LCACHE.c_gram=CDS_LESSONS;
const cdsOn=()=>!!(SES&&CD&&CD.on&&CD.tok===tok());
const cdsCh=id=>cdsOn()&&CD.chapters.find(c=>c.id===id);
const cdsSum=ids=>ids.reduce((a,id)=>a+((cdsCh(id)||{}).n||0),0);
const enc=encodeURIComponent;
// কে দেখবে, তা জানতে সার্ভারকে জিজ্ঞেস করা; সার্ভার পুরোনো হলে বা অনুমতি না থাকলে বিভাগটি দেখাই যায় না
async function loadCds(force){
  if(!SES){ CD=null; return false; }
  const t=tok(); if(CD&&CD.tok===t&&!force&&Date.now()-CD.at<300000) return cdsOn();
  try{ const r=await rpc('cds_me',{p_token:t}); if(tok()!==t) return false;
    CD={tok:t,at:Date.now(),on:!!(r&&r.ok&&r.on),tags:r&&r.tags||{},chapters:(r&&r.chapters||[]).map(c=>({...c,name:CDS.name(c.id),paper:3,part:'cds',exam:'half',cats:c.cats||{},counts:{'mcq:general':c.n}}))}; }
  catch(e){ if(e.code==='network'||e.code==='server') return cdsOn(); CD={tok:t,at:Date.now(),on:false,chapters:[],tags:{}}; }
  return cdsOn();
}
const cdsTile=()=>cdsOn()?`<a class="tile cdst" href="#/cds"><div class="ic">🎖️</div><div><h3>CDS English</h3><p>${toBn(cdsSum(CD.chapters.map(c=>c.id)))}টি প্রশ্ন — গ্রামার, শব্দভান্ডার, passage, পুরো প্রশ্নপত্র</p></div><div class="rt">›</div></a>`:'';

async function routeCds(p){
  loading();
  if(!await loadCds()){ $view.innerHTML=`<div class="card"><h2 class="h2" style="margin-top:0">CDS English</h2><p>${SES?'এই বিভাগটি তোমার জন্য চালু নেই। আগ্রহী হলে স্যারের সঙ্গে কথা বলো।':'এই বিভাগ দেখতে আগে লগইন করো।'}</p><a class="btn" href="${SES?'#/':'#/login'}">${SES?'প্রথম পাতায় যাও':'লগইন'}</a></div>`; return; }
  switch(p[1]){
    case 'ch': return viewCdsType(decodeURIComponent(p[2]||''));
    case 'build': return viewCdsBuild();
    case 'papers': return viewCdsPapers();
    case 'read': return viewCdsRead(decodeURIComponent(p[2]||''),decodeURIComponent(p[3]||''));
    default: return viewCdsHome();
  }
}
// spec: {chapters,cats,tag,n,mode,ids}
const cdsRun=(label,spec,o)=>startRun(Object.assign({label,spec,instant:true,kind:'practice',back:'#/cds',cds:true},o));

function viewCdsHome(){
  const all=CD.chapters.filter(c=>c.id!=='c_gk'&&c.n), gram=CDS.CAT.map(([c,b])=>[c,b,all.reduce((a,x)=>a+(x.cats[c]||0),0)]).filter(x=>x[2]), w=WB?Object.keys(WB.by).filter(CDS.is).reduce((a,k)=>a+WB.by[k],0):0;
  $view.innerHTML=`<div class="chero"><h2>CDS English</h2><p>২০১৬ থেকে ২০২৬ সালের CDS আর একটি NDA প্রশ্নপত্রের সব প্রশ্ন, ধরন ধরে সাজানো।</p>
    <button class="btn block cgo" id="day">আজকের ২০টি প্রশ্ন</button></div>
  <div class="tiles2">
    <a class="tile" href="#/lrn/c_gram"><div class="ic" style="background:var(--pri-soft)">📖</div><div><h3>গ্রামার শিখি</h3><p>${toBn(CDS_LESSONS.length)}টি ছোট পাঠ, শেষে অনুশীলন</p></div></a>
    <a class="tile" href="#/cds/build"><div class="ic" style="background:var(--gold-soft)">🧩</div><div><h3>নিজের মতো পরীক্ষা</h3><p>ধরন, সংখ্যা, সময় বেছে নাও</p></div></a>
    <a class="tile" href="#/cds/papers"><div class="ic" style="background:var(--blue-soft)">📝</div><div><h3>পুরো প্রশ্নপত্র</h3><p>${toBn(Object.keys(CD.tags).length)}টি আসল প্রশ্নপত্র</p></div></a>
    <button class="tile" id="cw" ${w?'':'disabled'}><div class="ic" style="background:var(--bad-soft)">📕</div><div><h3>CDS-এর ভুল</h3><p>${w?toBn(w)+'টি জমা আছে, আবার দাও':'এখনো কোনো ভুল জমা নেই'}</p></div></button>
  </div>
  <div class="h3">টপিক ধরে গ্রামার</div><div class="chips" id="cg">${gram.map(([c,b,n])=>`<button class="chip" data-c="${esc(c)}">${esc(c)} <span class="muted small">${toBn(n)}</span></button>`).join('')}</div>
  ${CDS.G.map(g=>{ const l=g.ch.map(cdsCh).filter(c=>c&&c.n); return l.length?`<div class="row" style="justify-content:space-between;margin-top:18px"><div class="h3" style="margin:0">${g.i} ${esc(g.t)} <span class="small muted">— ${esc(g.b)}</span></div>${l.length>1?`<button class="btn sm" data-g="${g.id}" style="flex:none">মিলিয়ে ২০টি</button>`:''}</div>${l.map(c=>`<a class="tile" href="#/cds/ch/${c.id}"><div><h3>${esc(c.name)}</h3><p>${esc(CDS.T[c.id][1])} · ${toBn(c.n)}টি</p></div><div class="rt">${WB&&WB.by[c.id]?`<span class="tag r">ভুল ${toBn(WB.by[c.id])}</span>`:'›'}</div></a>`).join('')}`:''; }).join('')}`;
  $('day').onclick=()=>cdsRun('আজকের ২০টি',{chapters:all.map(c=>c.id),n:20});
  $('cw').onclick=()=>cdsRun('CDS-এর ভুলগুলো',{chapters:CD.chapters.map(c=>c.id),n:Math.min(50,w)},{mode:'wrong',kind:'wrong'});
  $('cg').onclick=e=>{ const b=e.target.closest('[data-c]'); if(b) cdsRun(b.dataset.c,{chapters:all.map(c=>c.id),cats:[b.dataset.c],n:10}); };
  $view.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{ const g=CDS.G.find(x=>x.id===b.dataset.g); cdsRun(g.t,{chapters:g.ch,n:20}); });
  if(!WB) refreshWB().then(x=>{ if(x&&x.total&&location.hash==='#/cds') viewCdsHome(); });
}

function viewCdsType(id){
  const c=cdsCh(id), t=CDS.T[id]; if(!c||!t){ location.hash='#/cds'; return; }
  const cats=Object.entries(c.cats).filter(([k])=>CDS.CAT.some(x=>x[0]===k)).sort((a,b)=>b[1]-a[1]), w=WB&&WB.by[id], back='#/cds/ch/'+id;
  $view.innerHTML=`<a href="#/cds" class="small">← CDS English</a><h2 class="h2" style="margin-top:6px">${esc(t[0])}</h2><p class="muted small" style="margin:-4px 0 6px">${esc(t[1])} · ${toBn(c.n)}টি প্রশ্ন</p>
  <div class="card tipb"><b>কীভাবে উত্তর করবে</b><p style="margin:4px 0">${esc(t[2])}</p><ul>${t[4].map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>
  ${w?`<button class="tile" id="tw" style="border-color:var(--bad-line)"><div class="ic" style="background:var(--bad-soft)">📕</div><div><h3>এখানে তোমার ভুল ${toBn(w)}টি</h3><p>শুধু ভুলগুলো আবার দাও</p></div></button>`:''}
  <div class="card"><b>অনুশীলন</b>
    <label class="f">কয়টি প্রশ্ন</label><div class="chips" id="tn">${[10,20,50].map((n,i)=>`<button class="chip ${i?'':'on'}" data-v="${n}">${toBn(n)}</button>`).join('')}</div>
    ${cats.length>1?`<label class="f">টপিক <span class="small muted">(না বাছলে সব)</span></label><div class="chips" id="tc">${cats.map(([k,n])=>`<button class="chip" data-v="${esc(k)}">${esc(k)} <span class="muted small">${toBn(n)}</span></button>`).join('')}</div>`:''}
    <button class="btn primary block" id="t1" style="margin-top:14px">শুরু করো — সঙ্গে সঙ্গে ব্যাখ্যা</button>
    <div class="row" style="margin-top:8px"><button class="btn" id="t2">পরীক্ষার মতো দাও</button><a class="btn" href="#/cds/read/${id}">ব্যাখ্যাসহ পড়ো</a></div></div>`;
  chipGroup('tn'); chipMulti('tc');
  const go=inst=>{ const n=+chipVal('tn'), k=chipVals('tc'); cdsRun(t[0]+(k.length?' · '+k.join(', '):''),{chapters:[id],cats:k,n},{instant:inst,timeSec:inst?0:n*60,neg:!inst,back}); };
  $('t1').onclick=()=>go(true); $('t2').onclick=()=>go(false);
  if(w) $('tw').onclick=()=>cdsRun(t[0]+' — ভুলগুলো',{chapters:[id],n:Math.min(50,w)},{mode:'wrong',kind:'wrong',back});
}

const CSETS=[['Vocabulary',{g:'voc',n:20,m:15}],['Grammar',{g:'gram',n:20,m:20}],['Preposition',{ch:['c_pr'],n:20,m:10}],['Fill in the Blanks',{ch:['c_fb'],n:20,m:15}],['CDS-এর ধাঁচে ৩০টি',{mix:30,m:30}],['CDS-এর ধাঁচে ৬০টি',{mix:60,m:60}]];
function viewCdsBuild(){
  const B=Object.assign({per:{},cats:[],m:20,neg:true,inst:false},store.get('bc_cdsb',{})), ids=CD.chapters.filter(c=>c.n).map(c=>c.id);
  const split=(l,n)=>{ const r={}; l=l.filter(x=>ids.includes(x)); l.forEach((x,i)=>r[x]=Math.floor(n/l.length)+(i<n%l.length?1:0)); return r; };
  const mix=n=>{ const e=Object.entries(CDS.MIX).filter(([k])=>ids.includes(k)), t=e.reduce((a,x)=>a+x[1],0), r={}; let left=n; e.forEach(([k,v])=>{ r[k]=Math.floor(n*v/t); left-=r[k]; }); e.forEach(([k])=>{ if(left>0){ r[k]++; left--; } }); return r; };
  const draw=()=>{ const tot=Object.values(B.per).reduce((a,x)=>a+x,0), y=scrollY;
    $view.innerHTML=`<a href="#/cds" class="small">← CDS English</a><h2 class="h2" style="margin-top:6px">নিজের মতো পরীক্ষা</h2>
    <div class="card"><b>তৈরি ছক</b><div class="chips" id="bs" style="margin-top:8px">${CSETS.map((s,i)=>`<button class="chip" data-i="${i}">${esc(s[0])}</button>`).join('')}</div></div>
    <div class="card"><b>কোন ধরনের কয়টি</b>${CDS.G.map(g=>{ const l=g.ch.filter(x=>ids.includes(x)); return l.length?`<div class="h3">${g.i} ${esc(g.t)}</div>${l.map(x=>`<div class="stq"><span>${esc(CDS.name(x))} <span class="small muted">${toBn(cdsCh(x).n)}</span></span><button type="button" data-d="-5" data-x="${x}" aria-label="${esc(CDS.name(x))} কমাও">−</button><input class="in num" inputmode="numeric" data-x="${x}" value="${toBn(B.per[x]||0)}" aria-label="${esc(CDS.name(x))} কয়টি"><button type="button" data-d="5" data-x="${x}" aria-label="${esc(CDS.name(x))} বাড়াও">+</button></div>`).join('')}`:''; }).join('')}
      <button class="btn sm" id="b0" style="margin-top:10px">সব শূন্য করো</button></div>
    <div class="card"><b>শুধু নির্দিষ্ট গ্রামার টপিক</b> <span class="small muted">(ঐচ্ছিক)</span><div class="chips" id="bc" style="margin-top:8px">${CDS.CAT.map(([c])=>`<button class="chip ${B.cats.includes(c)?'on':''}" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div></div>
    <div class="card"><label class="f" style="margin-top:0">সময় (মিনিট, খালি রাখলে সময় ছাড়া)</label><input class="in num" id="bm" inputmode="numeric" value="${B.m?toBn(B.m):''}">
      <label class="f">ফল কখন দেখবে</label><div class="chips" id="bi"><button class="chip ${B.inst?'':'on'}" data-v="0">শেষে একসঙ্গে</button><button class="chip ${B.inst?'on':''}" data-v="1">প্রতি প্রশ্নের পরেই</button></div>
      <label class="row small" style="margin-top:12px;gap:8px"><input type="checkbox" id="bn" ${B.neg?'checked':''} style="width:20px;height:20px"> ভুলে ১/৩ নম্বর কাটা যাবে (CDS-এর নিয়ম)</label></div>
    <div class="cbar"><button class="btn primary block" id="go" ${tot?'':'disabled'}>${tot?toBn(tot)+'টি প্রশ্নের পরীক্ষা শুরু করো':'আগে প্রশ্নের সংখ্যা দাও'}</button></div>`;
    window.scrollTo(0,y);
    const keep=()=>{ B.m=Math.min(300,parseInt(toEn($('bm').value),10)||0); B.neg=$('bn').checked; B.inst=chipVal('bi')==='1'; B.cats=chipVals('bc'); store.set('bc_cdsb',B); };
    const setN=(x,n)=>{ keep(); const oth=Object.entries(B.per).reduce((a,[k,v])=>a+(k===x?0:v),0); B.per[x]=Math.max(0,Math.min(n,cdsCh(x).n,120-oth)); store.set('bc_cdsb',B); draw(); };
    chipGroup('bi'); chipMulti('bc');
    $('bs').onclick=e=>{ const b=e.target.closest('[data-i]'); if(!b) return; const s=CSETS[+b.dataset.i][1]; keep(); B.per=s.mix?mix(s.mix):split(s.g?CDS.G.find(g=>g.id===s.g).ch:s.ch,s.n); B.m=s.m; B.cats=[]; store.set('bc_cdsb',B); draw(); toast('ছক বসানো হয়েছে। চাইলে সংখ্যা বদলাও।','ok'); };
    $view.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>setN(b.dataset.x,(B.per[b.dataset.x]||0)+(+b.dataset.d)));
    $view.querySelectorAll('input[data-x]').forEach(i=>i.onchange=()=>setN(i.dataset.x,parseInt(toEn(i.value),10)||0));
    $('b0').onclick=()=>{ keep(); B.per={}; store.set('bc_cdsb',B); draw(); };
    $('go').onclick=()=>{ keep(); const per=Object.fromEntries(Object.entries(B.per).filter(x=>x[1]>0)), l=Object.keys(per); cdsRun(l.length===1?CDS.name(l[0]):'নিজের মতো পরীক্ষা',{chapters:l,per,cats:B.cats,n:tot},{instant:B.inst,timeSec:B.m*60,neg:B.neg,back:'#/cds/build'}); };
  };
  draw();
}

function viewCdsPapers(){
  const best=store.get('bc_cdsp',{});
  $view.innerHTML=`<a href="#/cds" class="small">← CDS English</a><h2 class="h2" style="margin-top:6px">পুরো প্রশ্নপত্র</h2><p class="muted small" style="margin:-4px 0 6px">আসল পরীক্ষার নিয়মে: ১২০টি প্রশ্ন, ২ ঘণ্টা, ১০০ নম্বর, ভুলে ১/৩ কাটা। NDA-তে ১৫০টি প্রশ্ন, আড়াই ঘণ্টা, ৬০০ নম্বর।</p>
  ${CDS.PAPERS.filter(t=>CD.tags[t]).map(t=>`<div class="card" style="padding:12px 14px"><div class="row" style="justify-content:space-between"><b>${esc(t)}</b><span class="small muted">${toBn(CD.tags[t])}টি${best[t]!=null?' · সর্বোচ্চ <b>'+toBn(best[t])+'</b>':''}</span></div><div class="row" style="margin-top:8px"><button class="btn sm primary" data-t="${esc(t)}">পরীক্ষা দাও</button><a class="btn sm" href="#/cds/read/tag/${enc(t)}">ব্যাখ্যাসহ পড়ো</a></div></div>`).join('')}`;
  $view.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{ const t=b.dataset.t, nda=t.startsWith('NDA'); cdsRun(t,{tag:t,chapters:[],n:CD.tags[t]},{instant:false,neg:true,timeSec:nda?9000:7200,full:nda?600:100,tag:t,back:'#/cds/papers'}); });
}

// উত্তর ও ব্যাখ্যা একসঙ্গে পড়া
async function viewCdsRead(a,b){
  const tag=a==='tag'?b:'', id=tag?'':a, N=20, back=tag?'#/cds/papers':'#/cds/ch/'+id;
  let off=0, tot=0, items=[];
  $view.innerHTML=`<a href="${back}" class="small">← ফিরে যাও</a><div class="row" style="justify-content:space-between;margin:8px 0"><h2 class="h2" style="margin:0">${esc(tag||CDS.name(id))}</h2>${CDS.langHTML()}</div><div id="rl"></div><div id="rm" class="center" style="padding:16px"><span class="spin"></span></div>`;
  const more=async()=>{ $('rm').innerHTML='<span class="spin"></span>';
    try{ const r=await call('cds_read',{p:{s:tok(),chapters:id?[id]:[],tag,off,n:N}}); if(!r.ok) throw r.error; if(!$('rl')) return; tot=r.total;
      $('rl').insertAdjacentHTML('beforeend',r.items.map((q,i)=>{ const same=q.stem&&(i?r.items[i-1]:items[items.length-1]||{}).stem===q.stem; return `<div class="res r"><div class="small muted">${toBn(off+i+1)} · ${esc(tag?CDS.name(q.chapter):q.board||'')}</div>${q.stem?(same?'<div class="small muted">ওপরের passage</div>':`<details class="stem" ${i||off?'':'open'}><summary><b>Passage</b></summary>${para(q.stem)}</details>`):''}${tag?`<div class="cdir">${esc(CDS.T[q.chapter][2])}</div>`:''}<div class="qtext mcq enq">${para(CDS.strip(q.chapter,q.text))}</div>${optBtns(q.options,null,q.answer,'',true,true,true)}${CDS.exHTML(q.explain,1)||''}</div>`; }).join(''));
      items=items.concat(r.items); off+=r.items.length;
      $('rm').innerHTML=off<tot?`<button class="btn block" id="rb">আরও ${toBn(Math.min(N,tot-off))}টি দেখো <span class="small muted">(${toBn(off)}/${toBn(tot)})</span></button>`:'<span class="muted">শেষ</span>'; const x=$('rb'); if(x) x.onclick=more;
    }catch(e){ const m=$('rm'); if(m) m.innerHTML=`<p>${esc(errMsg(e))}</p>`; } };
  more();
}

// ফলের পাতায় CDS-এর নম্বর: ভুলে ১/৩ কাটা, পুরো প্রশ্নপত্রে ১০০ (NDA ৬০০)-তে
function cdsScore(){
  const c=R.cfg; if(!c.neg||!R.sum||!R.sum.m) return ''; const S=R.sum, v=c.nv||1/3, net=S.s-S.bad*v, f=x=>toBn(String(Math.round(x*100)/100));
  if(c.full){ const fv=Math.round(net*c.full/S.m*100)/100, b=store.get('bc_cdsp',{}); if(b[c.tag]==null||b[c.tag]<fv){ b[c.tag]=fv; store.set('bc_cdsp',b); } }
  return `<p class="cnet">${c.nv?'ভুলে অর্ধেক':'ভুলে ১/৩'} কাটার পর: <b>${f(net)}</b>/${toBn(S.m)}${c.full?` · পরীক্ষার নম্বর <b>${f(net*c.full/S.m)}</b>/${toBn(c.full)}`:''}</p>`;
}
