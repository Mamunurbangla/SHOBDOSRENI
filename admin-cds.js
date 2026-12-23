/* বাংলা চর্চা — শিক্ষক প্যানেল · admin-cds.js
   CDS English: চালু/বন্ধ, নাম-রোল ধরে অনুমতি, নিজের চর্চা, ধরন বা টপিক ধরে প্রশ্নপত্র
   সার্ভারের ফাংশন: admin_cds {p:{on|student,allow|approve}} → {on,total,drafts,students:[{id,name,roll,class,grp,cds}]}
   ক্রম: … admin-fromfile → admin-cds → admin-settings */
'use strict';
// চার বিভাগের (CDS English, বিসিএস বাংলা, English Literature ও Grammar & Vocabulary) চালু/বন্ধ ও অনুমতির পাতা একই ছাঁচে
const SECX={
  bng:{fn:'admin_bng',t:'বিসিএস বাংলা',s:'বিসিএস বাংলার',sql:'update13.sql',is:id=>BNG.is(id),ids:()=>BNG.ALL,sub:id=>BNG.T[id][1],paper:'📖 শিখি PDF ও প্রশ্নপত্র',file:'বিসিএস বাংলা প্রশ্ন'},
  cds:{fn:'admin_cds',t:'CDS English',s:'CDS',sql:'update9.sql',is:id=>CDS.is(id),ids:()=>CDS.G.flatMap(g=>g.ch),sub:id=>CDS.T[id][1],paper:'📄 CDS প্রশ্নপত্র তৈরি',file:'CDS প্রশ্ন'},
  lit:{fn:'admin_lit',t:'English Literature',s:'সাহিত্যের',sql:'update10.sql',is:id=>LIT.is(id),ids:()=>LIT.ALL,sub:id=>LIT.T[id][1],paper:'📖 শিখি PDF ও প্রশ্নপত্র',file:'English Literature প্রশ্ন'},
  gram:{fn:'admin_gram',t:'Grammar & Vocabulary',s:'গ্রামার ও শব্দের',sql:'update11.sql',is:id=>GRM.is(id),ids:()=>GRM.ALL,sub:id=>GRM.T[id][1],paper:'📖 শিখি PDF ও প্রশ্নপত্র',file:'English Grammar প্রশ্ন ও English Vocabulary প্রশ্ন'}};
const secErr=(e,k)=>new RegExp(SECX[k].fn+'|schema cache|Could not find','i').test(String(e&&e.message||''))?`${SECX[k].t} বিভাগটি সার্ভারে চালু হয়নি। আগে Supabase-এ ${SECX[k].sql} চালান।`:errMsg(e);
const viewCdsAdmin=()=>viewSecAdmin('cds');

async function viewSecAdmin(k){
  const X=SECX[k];
  loading(); let r; try{ [r]=await Promise.all([A(X.fn,{p:{}}),chapters(true)]); }
  catch(e){ if(e&&e.code==='signed_out') return viewLogin(); $v.innerHTML=`<div class="card"><p>${esc(secErr(e,k))}</p></div>`; return; }
  const F={q:'',c:'',g:''}, chs=CH.filter(c=>X.is(c.id));
  const who=s=>`<b>${esc(s.name)}</b> <span class="small muted">রোল ${toBn(s.roll)} · ${esc([s.class||'পুরোনো ব্যাচ',s.grp].filter(Boolean).join(' · '))}</span>`;
  const save=async(p,msg)=>{ try{ r=await A(X.fn,{p}); toast(msg,'ok'); return true; }catch(e){ toast(secErr(e,k),'err'); return false; } };
  $v.innerHTML=`<h2 class="h2">${X.t}</h2>
  <div class="card"><b>আমার চর্চা</b><p class="small muted">আপনি সব সময় সবটাই করতে পারবেন। আপনার হিসাব ক্লাসের হিসাবে আসবে না।</p><div class="row"><button class="btn primary" id="cgo">▶ ${X.t} চর্চা শুরু করুন</button><a class="btn" href="#/paper/new/${k}">${X.paper}</a></div></div>
  <div class="card" id="csw"></div>
  <div class="card"><b>কারা চর্চা করতে পারবে</b><p class="small muted">শুধু এখানে অনুমতি দেওয়া শিক্ষার্থীরাই ${X.t} দেখবে। বাকিরা শুধু ক্লাসের বাংলা দেখবে।</p><div id="cal"></div>
    <label class="f">শিক্ষার্থী খুঁজে অনুমতি দিন</label><input class="in" id="cq" placeholder="নাম বা রোল লিখুন"><div class="row" style="margin-top:8px">${chipsHTML('cc',[['','সব শ্রেণি'],...LEVELS.map(x=>[x,x])],'')}</div><div class="row" style="margin-top:8px">${chipsHTML('cgx',[['','সব বিভাগ'],...GROUPS.map(x=>[x,x])],'')}</div><div id="csl" style="margin-top:8px"></div></div>
  <div class="card" id="cqs"></div>`;
  const draw=()=>{
    $('csw').innerHTML=`<label class="cbx" style="align-items:flex-start"><input type="checkbox" id="con" ${r.on?'checked':''} style="margin-top:4px"><span><b>শিক্ষার্থীদের অ্যাপে ${X.t} দেখাও</b><br><span class="small muted">${r.on?'চালু আছে: অনুমতি পাওয়া শিক্ষার্থীরা দেখছে।':'বন্ধ আছে: এখন আপনি ছাড়া কেউ দেখছে না। নিচের অনুমতির তালিকা থেকে যাবে।'}</span></span></label>`;
    $('con').onchange=async e=>{ if(!await save({on:e.target.checked},e.target.checked?'চালু হয়েছে':'বন্ধ হয়েছে')) e.target.checked=!e.target.checked; draw(); };
    const al=r.students.filter(s=>s[k]); $('cal').innerHTML=al.length?`<p class="small"><b>${toBn(al.length)} জনের</b> অনুমতি আছে</p>${al.map(s=>`<div class="acr"><span>${who(s)}</span><button class="btn sm" data-off="${s.id}">অনুমতি তুলে নিন</button></div>`).join('')}`:'<p class="info">এখনো কাউকে অনুমতি দেওয়া হয়নি।</p>';
    list();
    const n=chs.reduce((a,c)=>a+c.approved,0), d=chs.reduce((a,c)=>a+(c.draft||0),0);
    $('cqs').innerHTML=`<b>প্রশ্ন</b><p class="small">অনুমোদিত ${toBn(n)}টি${d?` · খসড়া ${toBn(d)}টি`:''}</p>${d?`<button class="btn primary" id="cap">সব খসড়া ${X.s} প্রশ্ন একসঙ্গে অনুমোদন দিন</button>`:''}${n||d?'':`<p class="note">প্রশ্ন এখনো আমদানি হয়নি। <a href="#/import">আমদানি</a> থেকে “${X.file}” ফাইলগুলো দিন।</p>`}
      <details><summary>ধরন অনুযায়ী সংখ্যা</summary><table class="tb"><tr><th>ধরন</th><th>প্রশ্ন</th></tr>${X.ids().map(id=>{ const c=chs.find(x=>x.id===id); return c?`<tr><td>${esc(xName(id))} <span class="small muted">${esc(X.sub(id))}</span></td><td><a href="#/bank" data-b="${id}">${toBn(c.approved)}</a></td></tr>`:''; }).join('')}</table></details>`;
    $('cqs').querySelectorAll('[data-b]').forEach(a=>a.onclick=()=>store.set('bc_bankf',{chapter:a.dataset.b}));
    if($('cap')) $('cap').onclick=async e=>{ e.target.disabled=true; if(await save({approve:true},'অনুমোদন দেওয়া হয়েছে')){ badges(); viewSecAdmin(k); } else e.target.disabled=false; };
  };
  const list=()=>{ const q=toEn(F.q.trim()).toLowerCase(), l=r.students.filter(s=>!s[k]&&(!F.c||s.class===F.c)&&(!F.g||s.grp===F.g)&&(!q||s.name.toLowerCase().includes(q)||toEn(s.roll)===q||q.length>2&&toEn(s.roll).startsWith(q)));
    $('csl').innerHTML=l.slice(0,30).map(s=>`<div class="acr"><span>${who(s)}</span><button class="btn sm primary" data-on="${s.id}">অনুমতি দিন</button></div>`).join('')+(l.length>30?`<p class="small muted">আরও ${toBn(l.length-30)} জন আছে। নাম বা রোল লিখে খুঁজুন।</p>`:l.length?'':'<p class="small muted">এই খোঁজে কেউ নেই। শিক্ষার্থীর আগে নিজের অ্যাকাউন্ট খুলতে হবে।</p>'); };
  draw();
  $('cq').oninput=e=>{ F.q=e.target.value; list(); }; chipBind('cc',v=>{ F.c=v; list(); }); chipBind('cgx',v=>{ F.g=v; list(); });
  $v.onclick=async e=>{ const a=e.target.closest('[data-on]'), b=e.target.closest('[data-off]'); if(!a&&!b) return; const id=+(a||b).dataset[a?'on':'off'], s=r.students.find(x=>x.id===id); (a||b).disabled=true;
    if(await save({student:id,allow:!!a},s.name+(a?': অনুমতি দেওয়া হলো':': অনুমতি তুলে নেওয়া হলো'))){ if(a&&!r.on) toast('মনে রাখুন: ওপরের “দেখাও” এখনো বন্ধ আছে।'); } draw(); };
  $('cgo').onclick=async()=>{ const w=window.open('about:blank','_blank'); try{ const s=await A('admin_teacher_session'), url=studentUrl()+'#/teacher/'+s.token+'/'+k; if(w) w.location.href=url; else location.href=url; }catch(e){ if(w) w.close(); toast(errMsg(e),'err'); } };
}
// একজন শিক্ষার্থীর পাতায় অনুমতির বোতাম
async function secStudentCard(k,id,el){ const X=SECX[k];
  let r; try{ r=await A(X.fn,{p:{}}); }catch(e){ return; } const s=r.students.find(x=>x.id===id); if(!s||!el.isConnected) return;
  const draw=()=>{ el.innerHTML=`<div class="card"><b>${X.t}</b><p class="small muted">${s[k]?'এই শিক্ষার্থীর অনুমতি আছে।'+(r.on?'':' তবে পুরো বিভাগটি এখন বন্ধ।'):`এই শিক্ষার্থী ${X.t} দেখতে পায় না।`}</p><button class="btn ${s[k]?'':'primary'}">${s[k]?'অনুমতি তুলে নিন':X.t+'-এর অনুমতি দিন'}</button></div>`;
    el.querySelector('button').onclick=async e=>{ e.target.disabled=true; try{ await A(X.fn,{p:{student:id,allow:!s[k]}}); s[k]=!s[k]; toast('সংরক্ষিত','ok'); }catch(x){ toast(secErr(x,k),'err'); } draw(); }; };
  draw();
}

// ───────── CDS প্রশ্নপত্র ─────────
const CPS=[['শুধু Vocabulary',{g:'voc',n:50}],['শুধু Grammar',{g:'gram',n:50}],['শুধু Preposition',{top:'Preposition',n:30}],['শুধু Fill in the Blanks',{ch:['c_fb'],n:30}],['শুধু Synonyms ও Antonyms',{ch:['c_syn','c_ant'],n:40}],['শুধু Idioms',{ch:['c_id'],n:30}],['শুধু Spotting Errors',{ch:['c_se'],n:30}],['বাক্য সাজানো',{g:'ord',n:30}],['Passage ও Cloze',{ch:['c_rc','c_cl'],n:30}],['পুরো CDS মডেল',{mix:120,n:120}]];
const cdsSplit=(ids,n)=>Object.fromEntries(ids.map((x,i)=>[x,Math.floor(n/ids.length)+(i<n%ids.length?1:0)]));
const enTime=m=>{ const h=Math.floor(m/60), r=m%60; return [h?h+(h>1?' hours':' hour'):'',r?r+' minutes':''].filter(Boolean).join(' ')||''; };
const r2=x=>String(Math.round(x*100)/100);
async function viewCdsPaperNew(){
  loading(); try{ await chapters(true); }catch(e){ return pfail(e); }
  const av=id=>(CH.find(c=>c.id===id)||{approved:0}).approved, ids=CDS.G.flatMap(g=>g.ch).filter(av);
  if(!ids.length){ $v.innerHTML='<a href="#/papers">← প্রশ্নপত্র</a><div class="card">CDS প্রশ্ন এখনো প্রশ্নব্যাংকে নেই।</div>'; return; }
  const C=Object.assign({mode:'type',per:{},top:{},tag:'',mk:1,min:30,neg:1},store.get('bc_cdspc',{}));
  const tot=()=>C.mode==='old'?(C.tag.startsWith('NDA')?150:C.tag?120:0):[...Object.values(C.per),...Object.values(C.top)].reduce((a,x)=>a+x,0);
  const stp=(k,id,l,sub,n)=>`<div class="stq"><span>${esc(l)} <span class="small muted">${esc(sub)}</span></span><button type="button" data-st="${k}:-5" data-x="${esc(id)}" aria-label="${esc(l)} কমান">−</button><input class="in num" inputmode="numeric" data-in="${k}" data-x="${esc(id)}" value="${toBn(n||0)}" aria-label="${esc(l)} কয়টি"><button type="button" data-st="${k}:5" data-x="${esc(id)}" aria-label="${esc(l)} বাড়ান">+</button></div>`;
  function draw(){ const y=scrollY, n=tot(); store.set('bc_cdspc',C);
    $v.innerHTML=`<a href="#/papers">← প্রশ্নপত্র</a><h2 class="h2">🎖️ CDS English প্রশ্নপত্র</h2>
    <div class="card">${chipsHTML('cpm',[['type','ধরন বা টপিক বেছে নতুন প্রশ্নপত্র'],['old','আগের বছরের প্রশ্নপত্র হুবহু']],C.mode)}</div>
    ${C.mode==='old'?`<div class="card"><b>কোন পরীক্ষার</b><div style="margin-top:8px">${chipsHTML('cpt',CDS.PAPERS.map(t=>[t,t]),C.tag)}</div></div>`:`
    <div class="card"><b>এক চাপে তৈরি ছক</b><p class="small muted" style="margin:2px 0 8px">চাপ দিলে সংখ্যা নিজে বসে যাবে; পরে বদলানো যাবে।</p><div class="chips" id="cps">${CPS.map((p,i)=>`<button class="chip" data-i="${i}">${esc(p[0])}</button>`).join('')}</div></div>
    <div class="card"><div class="row" style="justify-content:space-between"><b>প্রশ্নের ধরন ধরে</b><button class="btn sm" data-zero>সব শূন্য</button></div>${CDS.G.map(g=>{ const l=g.ch.filter(x=>ids.includes(x)); return l.length?`<div class="pgr">${g.i} ${esc(g.t)}</div>${l.map(x=>stp('per',x,CDS.name(x),toBn(av(x))+'টি আছে',C.per[x])).join('')}`:''; }).join('')}</div>
    <details class="card" ${Object.values(C.top).some(Boolean)?'open':''}><summary><b>গ্রামার টপিক ধরে</b> <span class="small muted">সব ধরনের প্রশ্ন থেকে শুধু ওই টপিকের</span></summary>${CDS.CAT.map(([c,b])=>stp('top',c,c,b,C.top[c])).join('')}</details>`}
    <div class="card"><div class="pg2"><div><label class="f">প্রতি প্রশ্নের মান</label><input class="in" id="cmk" inputmode="decimal" value="${toBn(C.mk)}"></div><div><label class="f">সময় (মিনিট)</label><input class="in" id="cmn" inputmode="numeric" value="${toBn(C.min)}"></div></div><label class="cbx" style="margin-top:10px"><input type="checkbox" id="cng" ${C.neg?'checked':''}>নির্দেশনায় লেখা থাকবে: ভুলে ১/৩ নম্বর কাটা যাবে</label></div>
    <div class="info"><b>মোট ${toBn(n)}টি প্রশ্ন · ${toBn(r2(n*C.mk))} নম্বর</b></div><button class="btn primary" id="cpg" style="width:100%;margin-top:12px;min-height:50px" ${n?'':'disabled'}>প্রশ্নপত্র তৈরি করুন</button>
    <p class="small muted">তৈরির পর প্রতিটি প্রশ্ন বদলানো, বাদ দেওয়া বা যোগ করা যাবে; সেট, উত্তরমালা ও OMR শিটও পাবেন।</p>`;
    window.scrollTo(0,y);
    chipBind('cpm',v=>{ C.mode=v; if(v==='old'&&C.tag) std(C.tag); draw(); }); if($('cpt')) chipBind('cpt',v=>{ C.tag=v; std(v); draw(); });
    $('cmk').onchange=e=>{ C.mk=Math.min(20,parseFloat(toEn(e.target.value))||1); draw(); }; $('cmn').onchange=e=>{ C.min=Math.min(300,num(e.target.value)); draw(); }; $('cng').onchange=e=>{ C.neg=e.target.checked?1:0; draw(); }; $('cpg').onclick=go; }
  const std=t=>{ C.min=t.startsWith('NDA')?150:120; C.mk=t.startsWith('NDA')?4:Math.round(1000/12)/100; C.neg=1; };
  const set=(k,x,n)=>{ C[k][x]=Math.max(0,Math.min(n,k==='per'?av(x):60)); if(!C[k][x]) delete C[k][x]; draw(); };
  $v.onclick=e=>{ const s=e.target.closest('[data-st]'), p=e.target.closest('#cps [data-i]'); if(s){ const [k,d]=s.dataset.st.split(':'); set(k,s.dataset.x,(C[k][s.dataset.x]||0)+(+d)); }
    else if(e.target.closest('[data-zero]')){ C.per={}; C.top={}; draw(); }
    else if(p){ const x=CPS[+p.dataset.i][1]; C.per={}; C.top={}; if(x.top) C.top[x.top]=x.n; else if(x.mix){ const m=Object.entries(CDS.MIX).filter(([k])=>ids.includes(k)); let left=x.mix; const t=m.reduce((a,v)=>a+v[1],0); m.forEach(([k,v])=>{ C.per[k]=Math.floor(x.mix*v/t); left-=C.per[k]; }); m.forEach(([k])=>{ if(left>0){ C.per[k]++; left--; } }); std('CDS'); } else C.per=cdsSplit((x.g?CDS.G.find(g=>g.id===x.g).ch:x.ch).filter(i=>ids.includes(i)),x.n);
      if(!x.mix){ C.mk=1; C.min=Math.round(x.n/5)*5||10; } draw(); toast('ছক বসানো হয়েছে। নিচে সংখ্যা দেখে নিন।','ok'); } };
  $v.onchange=e=>{ const d=e.target.dataset; if(d.in) set(d.in,d.x,num(e.target.value)); };
  async function go(){ const b=$('cpg'); b.disabled=true; b.innerHTML='<span class="spin"></span> প্রশ্ন বাছাই হচ্ছে…';
    try{ const {data,miss}=await buildCds(C); if(!data.parts[0].secs.length){ b.disabled=false; b.textContent='প্রশ্নপত্র তৈরি করুন'; return toast('কোনো প্রশ্ন পাওয়া যায়নি','err'); }
      const r=await A('admin_paper_save',{p:{title:data.head.exam+' — '+data.head.subject,data}}); if(miss.length) store.set('bc_pmiss',{id:r.id,miss}); location.hash='#/paper/'+r.id; }
    catch(e){ b.disabled=false; b.textContent='প্রশ্নপত্র তৈরি করুন'; perr(e); } }
  draw();
}
const cdsSec=ch=>({t:CDS.T[ch]?CDS.name(ch):'',d:CDS.T[ch]?CDS.T[ch][3]:'',ch,items:[]});
async function buildCds(C){
  const miss=[], secs=[]; let name='';
  if(C.mode==='old'){ // আগের পুরো প্রশ্নপত্র: আসল ক্রমে
    const all=[], ids=CDS.G.flatMap(g=>g.ch).filter(id=>CH.some(c=>c.id===id&&c.approved)); for(let i=0;i<ids.length;i+=6) (await Promise.all(ids.slice(i,i+6).map(ch=>A('admin_qlist',{p:{chapter:ch,status:'approved',limit:1000}})))).forEach(r=>all.push(...r.items.filter(q=>q.active!==false&&(q.board_tags||[]).includes(C.tag))));
    all.sort((a,b)=>CDS.num(a.explain)-CDS.num(b.explain)).forEach(q=>{ let s=secs[secs.length-1]; if(!s||s.ch!==q.chapter_id) secs.push(s=cdsSec(q.chapter_id)); s.items.push(mkMcq(q)); }); name=C.tag; const want=C.tag.startsWith('NDA')?150:120; if(all.length<want) miss.push(`${want-all.length} টি প্রশ্ন ব্যাংকে পাওয়া যায়নি`);
  } else {
    const per=Object.entries(C.per).filter(x=>x[1]), top=Object.entries(C.top).filter(x=>x[1]), stim=ch=>ch==='c_rc'||ch==='c_cl', used=new Set(), by={};
    const reqs=[...per.map(([ch,n])=>({id:'p_'+ch,src:'q',kinds:['mcq'],styles:[stim(ch)?'stim':'general'],chapters:[ch],n:stim(ch)?200:n,board:''})),...top.map(([c,n],i)=>({id:'t_'+i,src:'q',kinds:['mcq'],styles:['general'],chapters:CDS.G.flatMap(g=>g.id==='gk'?[]:g.ch).filter(x=>!stim(x)&&CH.some(c=>c.id===x)),cats:[c],n:Math.min(200,n*2),board:''}))];
    const R=await A('admin_paper_pick',{p:{reqs}}), put=(q)=>{ if(used.has(q.id)) return false; used.add(q.id); (by[q.chapter_id]=by[q.chapter_id]||[]).push(q); return true; };
    per.forEach(([ch,n])=>{ let l=R['p_'+ch]||[]; if(stim(ch)){ const g={}; l.forEach(q=>(g[q.grp_key||q.stem]=g[q.grp_key||q.stem]||[]).push(q)); l=shuf(Object.values(g)).flatMap(x=>x.sort((a,b)=>CDS.num(a.explain)-CDS.num(b.explain))); } let k=0; for(const q of l){ if(k>=n) break; if(put(q)) k++; } if(k<n) miss.push(`${CDS.name(ch)}: ${toBn(n)}টির জায়গায় ${toBn(k)}টি`); });
    top.forEach(([c,n],i)=>{ let k=0; for(const q of R['t_'+i]||[]){ if(k>=n) break; if(put(q)) k++; } if(k<n) miss.push(`${c}: ${toBn(n)}টির জায়গায় ${toBn(k)}টি`); });
    CDS.G.flatMap(g=>g.ch).forEach(ch=>{ if(by[ch]){ const s=cdsSec(ch); s.items=by[ch].map(q=>mkMcq(q)); secs.push(s); } });
    const g=!top.length&&CDS.G.find(g=>g.id!=='gk'&&per.every(x=>g.ch.includes(x[0]))); name=per.length+top.length===1?(per.length?CDS.name(per[0][0]):top[0][0]):g?g.t:'';
  }
  const n=secs.reduce((a,s)=>a+s.items.length,0), last=store.get('bc_phead_en',{}), marks=C.mode==='old'?(C.tag.startsWith('NDA')?600:100):n*C.mk;
  const note=`There are ${n} questions. Each question has only one correct answer. ${C.mk===1?'Each question carries 1 mark.':'All questions carry equal marks.'}${C.neg?' One-third of the marks for a question will be deducted for each wrong answer.':''}`;
  return {data:{v:1,lang:'en',mk:C.mk,cfg:{mode:'cds',pick:[]},head:{inst:last.inst||'Kalaroa Government College, Kalaroa, Satkhira',exam:C.mode==='old'?name:'CDS English Practice Test',year:'',cls:last.cls||'',subject:'English'+(C.mode!=='old'&&name?': '+name:''),code:'',date:'',time:enTime(C.min),marks:r2(marks)},join:0,parts:[{k:'mcq',title:'',time:enTime(C.min),marks:r2(marks),note,secs}],opt:{font:'serif',size:10.5,cols:1,mcols:2,tags:0,sets:1},omr:{digits:3,per:1}},miss};
}
