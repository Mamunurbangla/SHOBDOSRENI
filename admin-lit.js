/* বাংলা চর্চা — শিক্ষক প্যানেল · admin-lit.js
   বিসিএস বাংলা, English Literature আর Grammar & Vocabulary: টপিক বেছে “শিখি” অংশের PDF আর একই টপিকের MCQ প্রশ্নপত্র
   চালু/বন্ধ ও অনুমতির পাতা admin-cds.js-এর সঙ্গে ভাগ করা (viewSecAdmin)। সার্ভারের ফাংশন: admin_bng, admin_lit, admin_gram
   ক্রম: … admin-cds → admin-lit → admin-wrong → admin-settings */
'use strict';
const secPcKey=k=>'bc_'+k+'pc';
const secLast=k=>Object.assign({sel:{},n:30,mk:1,min:20,neg:1,bcs:0,tab:1,rev:SECS[k].plain?0:1},store.get(secPcKey(k),{}));

async function viewSecPaperNew(k){
  const S=SECS[k];
  loading(); let r; try{ [r]=await Promise.all([A('admin_'+k,{p:{}}),S.load(),chapters(true)]); }catch(e){ if(e&&e.code==='signed_out') return viewLogin(); $v.innerHTML=`<div class="card"><p>${esc(secErr(e,k))}</p></div>`; return; }
  const chs=r.chapters||[]; if(!chs.length){ $v.innerHTML='<a href="#/papers">← প্রশ্নপত্র</a><div class="card">'+S.t+(S.bn?'র':'-এর')+' অনুমোদিত প্রশ্ন এখনো প্রশ্নব্যাংকে নেই।</div>'; return; }
  const C=secLast(k); const has=x=>{ const [c,t]=S.un(x), y=chs.find(z=>z.id===c); return !!(y&&y.cats[t]); }; Object.keys(C.sel).forEach(x=>{ if(!has(x)) delete C.sel[x]; });
  const ks=()=>Object.keys(C.sel);
  $v.innerHTML=`<a href="#/papers">← প্রশ্নপত্র</a><h2 class="h2">${S.i} ${S.t}: শিখি PDF ও প্রশ্নপত্র</h2>
  <p class="small muted" style="margin-top:-4px">টপিক বাছুন, আগে পড়ার PDF ছাপিয়ে দিন, তারপর ঠিক ওই টপিকগুলো থেকেই পরীক্ষা নিন।</p>
  <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:8px"><b>১. টপিক বাছুন</b><button class="btn sm" id="l0">সব বাদ</button></div><div id="lw"></div><div id="lp"></div></div>
  <div class="info" id="lt"></div>
  <div class="card"><b>২. পড়ার PDF (শিখি)</b><p class="small muted" style="margin:2px 0 6px">প্রতিটি টপিকের ${S.bn?'ব্যাখ্যাসহ পাঠ':'মূল কথা'} থাকবেই। সঙ্গে যা চান:</p>
    ${S.tabs?`<label class="cbx" style="margin-bottom:8px"><input type="checkbox" id="ltab" ${C.tab?'checked':''}>${S.bn?'লেখক, রচনা, চরিত্র ও উক্তির তালিকা':'রচনা ও চরিত্রের তালিকা'}</label>`:''}<label class="cbx"><input type="checkbox" id="lrev" ${C.rev?'checked':''}>${S.plain?`আগের পরীক্ষার প্রশ্ন${S.bn?'':'ের বাক্য'}, উত্তরসহ (প্রতি টপিকে সর্বোচ্চ ${toBn(REVMAX)}টি)`:'দ্রুত ঝালাই: প্রশ্নে আসা তথ্য এক লাইনে'}</label>
    <button class="btn primary" id="lgo" style="width:100%;margin-top:12px;min-height:50px">📖 শিখি PDF বানান</button></div>
  <div class="card"><b>৩. একই টপিকের MCQ প্রশ্নপত্র</b>
    <label class="f">কয়টি প্রশ্ন (সর্বোচ্চ ২০০)</label><div class="row">${chipsHTML('ln',[10,20,30,50,100].map(n=>[String(n),toBn(n)]),String(C.n))}<input class="in num" id="lnx" inputmode="numeric" style="width:80px" value="${toBn(C.n)}" aria-label="প্রশ্নসংখ্যা"></div>
    <div class="pg2"><div><label class="f">প্রতি প্রশ্নের মান</label><input class="in" id="lmk" inputmode="decimal" value="${toBn(C.mk)}"></div><div><label class="f">সময় (মিনিট)</label><input class="in" id="lmn" inputmode="numeric" value="${toBn(C.min)}"></div></div>
    ${S.tag?`<label class="cbx" style="margin-top:10px"><input type="checkbox" id="lbc" ${C.bcs?'checked':''}>শুধু আগের BCS পরীক্ষায় আসা প্রশ্ন</label>`:`<label class="f">কোন প্রশ্ন</label><div class="row">${chipsHTML('lbo',[['0','সব প্রশ্ন'],['1','আগের পরীক্ষায় আসা'],['2',S.bn?'শুধু বিসিএসে আসা':'শুধু BCS-এ আসা']],String(+C.bcs))}</div>`}
    <label class="cbx" style="margin-top:8px"><input type="checkbox" id="lng" ${C.neg?'checked':''}>নির্দেশনায় লেখা থাকবে: ভুলে অর্ধেক নম্বর কাটা যাবে (${S.bn?'বিসিএসের':'BCS-এর'} নিয়ম)</label>
    <button class="btn primary" id="lqp" style="width:100%;margin-top:12px;min-height:50px">📄 MCQ প্রশ্নপত্র তৈরি করুন</button>
    <p class="small muted">তৈরির পর প্রশ্ন বদলানো, বাদ দেওয়া বা যোগ করা যাবে; সেট, উত্তরমালা ও OMR শিটও পাবেন।</p></div>
  ${S.bn?`<div class="card"><b>৩০ নম্বরের বিসিএস মডেল প্রশ্নপত্র</b><p class="small muted" style="margin:2px 0 8px">প্রিলির ভাগ মেনে সব টপিক থেকে: ভাষা ১৫, প্রাচীন ও মধ্যযুগ ৫, আধুনিক যুগ ১০। টপিক বাছতে হবে না, প্রতিবার নতুন প্রশ্ন আসবে।</p><button class="btn" id="lmd" style="width:100%;min-height:50px">🎯 মডেল প্রশ্নপত্র তৈরি করুন</button></div>`:''}`;
  const pk=S.picker($('lp'),chs,C.sel,()=>upd());
  const upd=()=>{ store.set(secPcKey(k),C); const n=ks().length; $('lt').innerHTML=n?`<b>${toBn(n)}টি টপিক</b>, মোট ${toBn(pk.count())}টি প্রশ্ন আছে`:'এখনো কোনো টপিক বাছা হয়নি।'; ['lgo','lqp'].forEach(i=>$(i).disabled=!n); };
  $('l0').onclick=()=>pk.clear();
  const setN=n=>{ C.n=Math.max(1,Math.min(200,n||30)); C.min=Math.max(5,Math.ceil(C.n*.6/5)*5); $('lnx').value=toBn(C.n); $('lmn').value=toBn(C.min); document.querySelectorAll('#ln .chip').forEach(c=>c.classList.toggle('on',+c.dataset.v===C.n)); upd(); };
  chipBind('ln',v=>setN(+v)); $('lnx').onchange=e=>setN(num(e.target.value));
  $('lmk').onchange=e=>{ C.mk=Math.min(20,parseFloat(toEn(e.target.value))||1); e.target.value=toBn(C.mk); upd(); }; $('lmn').onchange=e=>{ C.min=Math.min(300,num(e.target.value)); upd(); };
  [['ltab','tab'],['lrev','rev'],['lbc','bcs'],['lng','neg']].forEach(([i,x])=>{ if($(i)) $(i).onchange=e=>{ C[x]=e.target.checked?1:0; upd(); }; }); if($('lbo')) chipBind('lbo',v=>{ C.bcs=+v; upd(); });
  wrongPicker($('lw'),k,l=>{ Object.keys(C.sel).forEach(x=>delete C.sel[x]); l.filter(has).forEach(x=>C.sel[x]=1); pk.draw(); upd(); });
  const busy=async(b,t,f)=>{ const o=b.innerHTML; b.disabled=true; b.innerHTML='<span class="spin"></span> '+t; try{ await f(); }catch(e){ perr(e); } if(b.isConnected){ b.innerHTML=o; b.disabled=false; } };
  $('lgo').onclick=e=>busy(e.currentTarget,'পাঠ সাজানো হচ্ছে…',()=>openLesson(S,ks(),{tab:C.tab,rev:C.rev,chs}));
  const mk=(e,D)=>busy(e.currentTarget,'প্রশ্ন বাছাই হচ্ছে…',async()=>{ const {data,miss}=await D(); if(!data.parts[0].secs[0].items.length) return toast('এই বাছাইয়ে কোনো প্রশ্ন পাওয়া যায়নি','err');
    const s=await A('admin_paper_save',{p:{title:data.head.exam+' — '+data.head.subject,data}}); if(miss.length) store.set('bc_pmiss',{id:s.id,miss}); location.hash='#/paper/'+s.id; });
  $('lqp').onclick=e=>mk(e,()=>buildSec(S,C,chs)); if($('lmd')) $('lmd').onclick=e=>mk(e,()=>buildModel(S,C,chs));
  upd();
}
// টপিকগুলোর মধ্যে পালা করে সমান ভাগে প্রশ্ন; শেষে এলোমেলো, যাতে পাশের প্রশ্ন দেখে উত্তর আন্দাজ না করা যায়
async function buildSec(S,C,chs){
  const ks=Object.keys(C.sel), N=C.n, per=Math.min(200,ks.length<=3?N:Math.ceil(N/ks.length)*4);
  const reqs=ks.map((k,i)=>{ const [ch,t]=S.un(k); return {id:'t'+i,src:'q',kinds:['mcq'],styles:['general'],chapters:[ch],cats:[t],n:per,board:C.bcs?'only':''}; });
  // শুধু BCS: পুরো অধ্যায় এনে ট্যাগ দেখে বাছা (সার্ভারের বাছাইয়ে এই ছাঁকনি নেই)
  const R=C.bcs===2?await bcsOnly(S,ks):await A('admin_paper_pick',{p:{reqs}}), L=shuf(reqs.map(r=>(R[r.id]||[]).slice())), out=[]; while(out.length<N&&L.some(l=>l.length)) L.forEach(l=>{ if(l.length&&out.length<N) out.push(l.shift()); });
  return secPaper(S,C,ks,chs,shuf(out),N);
}
// বিসিএস প্রিলির ভাগে ৩০টি: বড় টপিক বেশিবার আসে, এক টপিক থেকে একটির বেশি নয়
async function buildModel(S,C,chs){
  const reqs=[]; [[/^pl_/,15],[/^po_/,5],[/^pm_/,10]].forEach(([re,m])=>{ const l=chs.filter(c=>re.test(c.id)).flatMap(c=>Object.entries(c.cats).map(([t,n])=>({c:c.id,t,r:Math.pow(Math.random(),1/n)}))).sort((a,b)=>b.r-a.r);
    for(let i=0;i<m&&l.length;i++){ const x=l[i%l.length]; reqs.push({id:'t'+reqs.length,src:'q',kinds:['mcq'],styles:['general'],chapters:[x.c],cats:[x.t],n:1}); } });
  const R=await A('admin_paper_pick',{p:{reqs}});
  return secPaper(S,{mk:1,neg:1,min:18},[],chs,reqs.flatMap(r=>R[r.id]||[]),30);
}
function secPaper(S,C,ks,chs,qs,N){
  const items=qs.map(q=>mkMcq(q)), n=items.length, miss=n<N?[`${S.t}: ${toBn(N)}টির জায়গায় ${toBn(n)}টি (এই টপিকগুলোতে আর প্রশ্ন নেই)`]:[], last=store.get(S.bn?'bc_phead':'bc_phead_en',{}), t=S.title(ks,chs), tot=r2(n*C.mk);
  if(S.bn){ const time=bnMin(C.min), marks=toBn(tot), sub=ks.length?S.tt(ks)+(t?': '+t:''):'বাংলা ভাষা ও সাহিত্য';
    return {miss,data:{v:1,mk:C.mk,cfg:ks.length?{mode:S.k,pick:[],tops:ks}:{mode:S.k,pick:[]},head:{inst:last.inst||'কলারোয়া সরকারি কলেজ, কলারোয়া, সাতক্ষীরা',exam:ks.length?'বিসিএস প্রস্তুতি পরীক্ষা':'বিসিএস প্রিলিমিনারি মডেল টেস্ট',year:'',cls:'',subject:sub,code:'',date:'',time,marks},join:0,parts:[{k:'mcq',title:'',time,marks,note:`প্রতিটি প্রশ্নের মান ${toBn(C.mk)}। প্রতিটি প্রশ্নের একটিমাত্র সঠিক উত্তর আছে।${C.neg?' প্রতিটি ভুল উত্তরের জন্য অর্ধেক নম্বর কাটা যাবে।':''}`,secs:[{t:'',d:'',ch:'',items}]}],opt:{font:'serif',size:11,cols:1,mcols:2,tags:0,sets:1},omr:{digits:3,per:1}}}; }
  const note=`There are ${n} questions. Each question has only one correct answer. ${C.mk===1?'Each question carries 1 mark.':'All questions carry equal marks.'}${C.neg?' Half of the marks for a question will be deducted for each wrong answer.':''}`;
  return {miss,data:{v:1,lang:'en',mk:C.mk,cfg:{mode:S.k,pick:[],tops:ks},head:{inst:last.inst||'Kalaroa Government College, Kalaroa, Satkhira',exam:S.tt(ks)+' Test',year:'',cls:last.cls||'',subject:S.tt(ks)+(t?': '+t:''),code:'',date:'',time:enTime(C.min),marks:r2(n*C.mk)},join:0,parts:[{k:'mcq',title:'',time:enTime(C.min),marks:r2(n*C.mk),note,secs:[{t:'',d:'',ch:'',items}]}],opt:{font:'serif',size:10.5,cols:1,mcols:2,tags:0,sets:1},omr:{digits:3,per:1}}};
}

// ───────── শিখি PDF: টপিকগুলোর পাঠ A4 পাতায় ─────────
const LQ={};
// একবারে সর্বোচ্চ ১০০০ সারি আসে, তাই বড় অধ্যায় কয়েক দফায়
const litQs=async ch=>{ if(LQ[ch]&&Date.now()-LQ[ch].at<600000) return LQ[ch].l; const l=[]; for(let off=0;;off+=1000){ const r=await A('admin_qlist',{p:{chapter:ch,status:'approved',limit:1000,offset:off}}); l.push(...r.items); if(r.items.length<1000) break; } LQ[ch]={at:Date.now(),l:l.filter(q=>q.active!==false)}; return LQ[ch].l; };
const isBcs=q=>(q.board_tags||[]).some(t=>t.includes('বিসিএস')), REVMAX=40;
async function bcsOnly(S,ks){ const out={}; await Promise.all([...new Set(ks.map(k=>S.un(k)[0]))].map(litQs)); ks.forEach((k,i)=>{ const [ch,t]=S.un(k); out['t'+i]=shuf(LQ[ch].l.filter(q=>q.category===t&&isBcs(q))); }); return out; }
// গ্রামারে এক টপিকে শত শত প্রশ্ন, তাই আগের পরীক্ষারগুলো থেকে BCS আগে রেখে সীমিত সংখ্যা
const revQs=(S,l)=>l.filter(q=>(q.board_tags||[]).length).sort((a,b)=>isBcs(b)-isBcs(a)||b.board_tags.length-a.board_tags.length||a.id-b.id).slice(0,REVMAX);
async function openLesson(S,ks,o){
  await S.load(); const ord=S.ALL.flatMap(c=>S.list().filter(l=>l.c===c).map(l=>S.key(l.c,l.t))), at=k=>ord.indexOf(k)<0?1e6:ord.indexOf(k); ks=ks.slice().sort((a,b)=>at(a)-at(b));
  const O=Object.assign({size:11,cols:2,brk:0},store.get('bc_litpv',{}),{tab:o.tab!==0,rev:o.rev!==0});
  const h=store.get('bc_phead',{}), inst=h.inst||'কলারোয়া সরকারি কলেজ, কলারোয়া, সাতক্ষীরা', name=S.title(ks,o.chs)||toBn(ks.length)+'টি টপিক';
  // গ্রামার ও শব্দে অধ্যায়গুলো বড়, তাই শুধু বাছা টপিকের আগের পরীক্ষার প্রশ্নই আনা হয়
  const RQ={}, need=async()=>{ if(!O.rev) return; if(S.plain){ const l=ks.filter(k=>!RQ[k]); for(let i=0;i<l.length;i+=8){ const g=l.slice(i,i+8), R=await A('admin_paper_pick',{p:{reqs:g.map((k,j)=>({id:'t'+j,src:'q',kinds:['mcq'],styles:['general'],chapters:[S.un(k)[0]],cats:[S.un(k)[1]],n:200,board:'only'}))}}); g.forEach((k,j)=>RQ[k]=R['t'+j]||[]); } return; }
    const c=[...new Set(ks.map(k=>S.un(k)[0]))]; for(let i=0;i<c.length;i+=4) await Promise.all(c.slice(i,i+4).map(litQs)); }; await need();
  const w=document.createElement('div'); w.id='pv'; const old=document.title, q=id=>w.querySelector('#'+id), on=(v,x)=>v===x?'on':'';
  const topic=k=>{ const [ch,t]=S.un(k), L=S.les(k)||{p:[],b:''}, qs=!O.rev?[]:S.plain?revQs(S,RQ[k]||[]):LQ[ch]?LQ[ch].l.filter(x=>x.category===t):[]; return `<section class="lz-t"><h3>${esc(t)}${L.b&&L.b!==t?` <small>${esc(L.b)}</small>`:''}</h3>${S.html(L,{tab:O.tab,qs})}</section>`; };
  const doc=()=>{ const g=[]; ks.forEach(k=>{ const ch=S.un(k)[0], l=g[g.length-1]; if(l&&l.ch===ch&&!O.brk) l.k.push(k); else g.push({ch,k:[k],hd:!l||l.ch!==ch}); });
    // এক অধ্যায়ের সব টপিক একই কলাম-ধারায়, যাতে এক টপিক শেষ হলে তবেই পরেরটি শুরু হয়
    const many=new Set(g.map(x=>x.ch)).size>1, body=g.map((x,i)=>`${i&&O.brk?'<div class="lz-n"></div>':''}${x.hd&&many?`<div class="lz-c">${esc(S.name(x.ch))}</div>`:''}<div class="lz lz-${O.cols}">${x.k.map(topic).join('')}</div>`).join('');
    return `<div class="ph"><div class="p1">${esc(inst)}</div><div class="p2 b">${esc(S.tt(ks))} — শিখি</div><div class="p3">${esc(name)}</div></div><div class="pm"><span>নাম: ______________________</span><span>তারিখ: ______________</span></div>${body}`; };
  w.innerHTML=`<div class="pvb"><div class="row" style="flex-wrap:nowrap"><button class="btn sm" id="pvx">← ফিরুন</button><b style="flex:1;text-align:center">শিখি PDF</b><button class="btn sm primary" id="pvp">⬇ PDF / প্রিন্ট</button></div>
   <div class="row pvo"><span class="small">অক্ষর</span><button class="btn sm" data-z="-0.5" aria-label="অক্ষর ছোট">−</button><b id="lzz"></b><button class="btn sm" data-z="0.5" aria-label="অক্ষর বড়">+</button><div class="chips" id="lzc"><button class="chip ${on(O.cols,1)}" data-v="1">১ কলাম</button><button class="chip ${on(O.cols,2)}" data-v="2">২ কলাম</button></div></div>
   <div class="row pvo"><label class="cbx small" ${S.tabs?'':'hidden'}><input type="checkbox" id="lz1" ${O.tab?'checked':''}>তালিকা</label><label class="cbx small"><input type="checkbox" id="lz2" ${O.rev?'checked':''}>${S.plain?'আগের প্রশ্ন':'দ্রুত ঝালাই'}</label><label class="cbx small"><input type="checkbox" id="lz3" ${O.brk?'checked':''}>প্রতি টপিক নতুন পাতায়</label></div></div>
   <div class="pvw"><div id="pvd0" class="sheet fs ks f-serif"></div><p class="pvh">PDF পেতে “PDF / প্রিন্ট” চেপে প্রিন্টার হিসেবে <b>Save as PDF</b> বাছুন।</p></div><style>@page{size:A4;margin:12mm}</style>`;
  document.body.appendChild(w); document.body.classList.add('pvon');
  const draw=()=>{ store.set('bc_litpv',{size:O.size,cols:O.cols,brk:O.brk}); q('lzz').textContent=toBn(O.size); const el=q('pvd0'); el.style.cssText=`--fs:${O.size}pt;--lh:1.42;--ws:0em;--gap:.5em`; el.innerHTML=`<div class="part np">${doc()}</div>`; el.style.zoom=Math.min(1,Math.min(window.innerWidth-16,900)/(210*MM)); };
  w.querySelectorAll('[data-z]').forEach(b=>b.onclick=()=>{ O.size=Math.max(8,Math.min(16,O.size+(+b.dataset.z))); draw(); });
  q('lzc').onclick=e=>{ const b=e.target.closest('.chip'); if(!b) return; O.cols=+b.dataset.v; q('lzc').querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x===b)); draw(); };
  q('lz1').onchange=e=>{ O.tab=e.target.checked; draw(); }; q('lz3').onchange=e=>{ O.brk=e.target.checked?1:0; draw(); };
  q('lz2').onchange=async e=>{ O.rev=e.target.checked; try{ await need(); }catch(x){ O.rev=false; e.target.checked=false; perr(x); } draw(); };
  const close=()=>{ w.remove(); document.body.classList.remove('pvon'); document.title=old; window.removeEventListener('hashchange',close); }; q('pvx').onclick=close; window.addEventListener('hashchange',close);
  q('pvp').onclick=async()=>{ document.title=(S.tt(ks)+' শিখি - '+name).replace(/[\\/:*?"<>|]/g,' '); try{ await document.fonts.ready; }catch(e){} window.print(); };
  draw();
}
