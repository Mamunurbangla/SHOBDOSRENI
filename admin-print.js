/* বাংলা চর্চা — শিক্ষক প্যানেল · admin-print.js
   প্রশ্নপত্র, উত্তরমালা, OMR শিট ও উত্তর-ছাঁচের A4 ছাপা (ব্রাউজারের Print → Save as PDF)
   আগে লোড হয়: admin-paper.js */
'use strict';
const PV={kind:'q',set:0};
const setN=i=>KKG[i];

// ── সেট: ০ নম্বর (ক) সেট মূল ক্রম, বাকিগুলো নির্দিষ্ট বীজ থেকে এলোমেলো — তাই প্রতিবার একই থাকে ──
function rngOf(str){ let h=1779033703^str.length; for(let i=0;i<str.length;i++){ h=Math.imul(h^str.charCodeAt(i),3432918353); h=h<<13|h>>>19; } return ()=>{ h|=0; h=h+0x6D2B79F5|0; let t=Math.imul(h^h>>>15,1|h); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
function setItems(items,set,seed){
  if(!set) return items; const r=rngOf(seed+'|'+set), sh=a=>{ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(r()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
  const bl=[]; items.forEach(it=>{ const l=bl[bl.length-1]; if(it.grp&&l&&l[0].grp===it.grp) l.push(it); else bl.push([it]); });
  return sh(bl).flat().map(it=>it.st==='multi'||fixedOpts(it.o)?it:{...it,o:sh(it.o)});
}
const partItems=(D,p,set)=>p.k==='mcq'?p.secs.map(s=>({...s,items:setItems(s.items,set,String(PP&&PP.id||0))})):p.secs;

// ── প্রশ্নপত্র ──
const codeBox=c=>c?`<span class="cb">বিষয় কোড: ${[...toBn(c)].map(x=>`<i>${esc(x)}</i>`).join('')}</span>`:'';
const setBox=(D,p,set)=>p&&p.k==='mcq'&&D.opt.sets>1?`<span class="cb">সেট: <i>${setN(set)}</i></span>`:'';
function headHTML(D,p,set){ const H=D.head, t=D.join?H.time:p.time, m=D.join?H.marks:p.marks;
  return `<div class="ph"><div class="p1">${esc(H.inst)}</div><div class="p2">${esc(H.exam)}</div>${H.cls?`<div class="p3">${esc(H.cls)}</div>`:''}<div class="p2 b">${esc(H.subject)}</div>${!D.join&&p.title?`<div class="p3 b">${esc(p.title)}</div>`:''}</div>
  <div class="pm"><span>সময়: ${esc(t)}</span><span class="mid">${codeBox(H.code)}${setBox(D,D.join?D.parts.find(x=>x.k==='mcq'):p,set)}</span><span>পূর্ণমান: ${esc(m)}</span></div>${H.date?`<div class="pdt">তারিখ: ${esc(H.date)}</div>`:''}`; }
const noteHTML=n=>n?`<div class="pn">[দ্রষ্টব্য: ${rich(n)}]</div>`:'';
const visLen=s=>[...String(s)].filter(c=>!/[\u0981-\u0983\u09BC\u09BE-\u09CD\u09D7\u200c\u200d]/.test(c)).length;
const tagOf=(D,it)=>D.opt.tags&&it.tags&&it.tags.length?` <span class="tg">[${esc(it.tags.slice(0,2).join('; '))}]</span>`:'';
function mcqHTML(D,items,n0){
  let n=n0, h='', i=0; while(i<items.length){ const it=items[i]; let g=[it]; if(it.grp){ while(items[i+g.length]&&items[i+g.length].grp===it.grp) g.push(items[i+g.length]); }
    const q=g.map((x,k)=>{ const L=Math.max(...x.o.map(visLen)), lim=D.opt.mcols>1?[5,13]:[13,30]; return `<div class="mq"><span class="no">${toBn(n+k)}.</span><div>${rich(x.text)}${tagOf(D,x)}<div class="mo c${L<=lim[0]?4:L<=lim[1]?2:1}">${x.o.map((o,j)=>`<span><em>(${KKG[j]})</em> ${esc(o)}</span>`).join('')}</div></div></div>`; });
    if(it.stem){ const a=n,b=n+g.length-1; h+=`<div class="mst"><div class="msh">নিচের উদ্দীপকটি পড়ো এবং ${a===b?toBn(a):b===a+1?toBn(a)+' ও '+toBn(b):toBn(a)+'–'+toBn(b)} নম্বর প্রশ্নের উত্তর দাও:</div><div class="msb">${rich(it.stem)}</div></div>`; }
    h+=q.join(''); n+=g.length; i+=g.length; } return {h,n}; }
const cqHTML=(it,n)=>`<div class="cq"><div class="cs"><span class="no">${toBn(n)}.</span><div>${rich(it.stem)}</div></div>${it.p.map((p,i)=>`<div class="cl"><span class="no">${KKG[i]}.</span><div>${rich(p.t)}</div><b>${toBn(it.m[i])}</b></div>`).join('')}</div>`;
function wrHTML(it,n){ return `<div class="wr">${it.alts.map((a,i)=>{ const L=a.list?Math.max(...a.list.map(x=>visLen(x.q))):0, ll=a.long||L>22;
  return `<div class="wa">${i?'<div class="or">অথবা,</div>':''}<div class="cl"><span class="no">${i?'':toBn(n)+'.'}</span><div>${it.alts.length>1?`(${KKG[i]}) `:''}${rich(a.t)}</div><b>${i?'':toBn(it.m)}</b></div>${a.para?`<div class="para">${rich(a.para)}</div>`:''}${a.list?(ll?`<div class="ll">${a.list.map((x,k)=>`<div><span>${a.lab==='k'?KHA[k]+'.':ROM[k]+'.'}</span><div>${rich(x.q)}</div></div>`).join('')}</div>`:`<div class="para lf">${a.list.map(x=>esc(x.q)).join(', ')}।</div>`):''}</div>`; }).join('')}</div>`; }
function paperHTML(D,set){
  let out='', n=1;
  D.parts.forEach((p,pi)=>{ const first=!D.join||!pi; n=1; const col=p.k==='mcq'?D.opt.mcols:D.opt.cols;
    out+=`<section class="part ${first?'np':''}">${first?headHTML(D,p,set):''}${D.join&&p.title?`<div class="pst">${esc(p.title)}</div>`:''}${noteHTML(p.note)}<div class="body k${col}">`;
    partItems(D,p,set).forEach(s=>{ if(s.t) out+=`<div class="sh">${esc(s.t)}</div>`; if(p.k==='mcq'){ const r=mcqHTML(D,s.items,n); out+=r.h; n=r.n; } else s.items.forEach(it=>{ out+=p.k==='cq'?cqHTML(it,n):wrHTML(it,n); n++; }); });
    out+='</div></section>'; });
  return out; }

// ── উত্তরমালা ──
function keyHTML(D){
  const H=D.head; let out=`<section class="part np"><div class="ph"><div class="p2 b">উত্তরমালা — ${esc(H.exam)}</div><div class="p3">${esc(H.subject)}${H.cls?' · '+esc(H.cls):''} · শুধু শিক্ষকের জন্য</div></div>`, n=1;
  D.parts.forEach(p=>{ n=1; if(p.title||D.parts.length>1) out+=`<div class="pst">${esc(p.title||'লিখিত')}</div>`;
    if(p.k==='mcq'){ const N=p.secs.reduce((a,s)=>a+s.items.length,0), S=Array.from({length:D.opt.sets},(_,i)=>partItems(D,p,i).flatMap(s=>s.items)), per=15;
      for(let a=0;a<N;a+=per){ const ix=Array.from({length:Math.min(per,N-a)},(_,k)=>a+k), pad=t=>`<${t}></${t}>`.repeat(N>per?per-ix.length:0); out+=`<table class="kt"><tr><th>প্রশ্ন</th>${ix.map(i=>`<th>${toBn(n+i)}</th>`).join('')}${pad('th')}</tr>${S.map((l,s)=>`<tr><td>${S.length>1?'সেট '+setN(s):'উত্তর'}</td>${ix.map(i=>`<td><b>${KKG[l[i].o.indexOf(l[i].a)]||'?'}</b></td>`).join('')}${pad('td')}</tr>`).join('')}</table>`; }
      const ex=S[0].map((x,i)=>x.ex?`<div class="ke"><b>${toBn(n+i)}.</b> ${esc(x.a)} — ${rich(x.ex)}</div>`:'').join(''); if(ex) out+=`<div class="pst sm">ব্যাখ্যা${S.length>1?' (সেট ক-এর ক্রম)':''}</div><div class="body k2 kx">${ex}</div>`; n+=N; }
    else p.secs.forEach(s=>{ if(s.t) out+=`<div class="sh">${esc(s.t)}</div>`; s.items.forEach(it=>{
      if(p.k==='cq') out+=`<div class="ka"><b>${toBn(n)}. ${it.ch?esc(chName(it.ch)):''}</b>${it.p.map((x,i)=>x.a?`<div>${KKG[i]}. ${rich(x.a)}</div>`:'').join('')}</div>`;
      else out+=`<div class="ka"><b>${toBn(n)}. ${esc((slotOf(it.slot)||{t:''}).t)}</b>${it.alts.map((a,i)=>`<div>${it.alts.length>1?`(${KKG[i]}) `:''}${a.list?a.list.map((x,k)=>x.a?`${a.lab==='k'?KHA[k]:ROM[k]}. ${plain(x.q)===x.q?esc(x.q):rich(x.q)} → <b>${esc(x.a)}</b>`:'').filter(Boolean).join('; '):a.a?rich(a.a):'<i>মুক্ত উত্তর</i>'}</div>`).join('')}</div>`;
      n++; }); }); });
  return out+'</section>'; }

// ── OMR শিট (১৪৮×২১০ মিমি মাপে আঁকা, A4-এ বড় হয়) ──
function omrSVG(o){ // o:{head,n,digits,set,sets,ans}
  const W=148,H=210,T=[], tx=(x,y,s,t,a,b)=>T.push(`<text x="${x}" y="${y}" font-size="${s}" text-anchor="${a||'start'}" ${b?'font-weight="700"':''}>${esc(t)}</text>`), bub=(x,y,r,l,f,fs)=>T.push(`<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r}" fill="${f?'#000':'#fff'}" stroke="#000" stroke-width=".28"/>${f?'':`<text x="${x.toFixed(2)}" y="${(y+(fs||r)*.36).toFixed(2)}" font-size="${(fs||r)*1.02}" text-anchor="middle" fill="#444">${l}</text>`}`), ln=(x1,y1,x2,y2,d)=>T.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#000" stroke-width=".25" ${d?`stroke-dasharray="${d}"`:''}/>`), rc=(x,y,w,h,f)=>T.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f||'none'}" stroke="#000" stroke-width="${f?0:.3}"/>`);
  [[6,6],[W-11,6],[6,H-11],[W-11,H-11]].forEach(([x,y])=>rc(x,y,5,5,'#000'));
  tx(W/2,11.5,4.6,o.head.inst||'','middle',1); tx(W/2,17,3.7,[o.head.exam,o.head.cls].filter(Boolean).join(' · '),'middle'); tx(W/2,22.3,3.7,[o.head.subject,o.key?'উত্তর-ছাঁচ':'বহুনির্বাচনি উত্তরপত্র (OMR)'].filter(Boolean).join(' — '),'middle',1);
  const D=o.digits, pw=6.2, rx=W-12-D*pw, ry=27;
  tx(rx+D*pw/2,ry+2.6,3.4,'রোল নম্বর','middle',1); for(let d=0;d<D;d++){ rc(rx+d*pw+.3,ry+4,pw-.6,6.4); for(let k=0;k<10;k++) bub(rx+d*pw+pw/2,ry+14.2+k*4.9,2.05,toBn(k),false,2.3); }
  const lx=12, lw=rx-lx-7; let y=ry+4; (o.key?[]:['নাম','শ্রেণি','বিভাগ/শাখা','বিষয়','তারিখ']).forEach(l=>{ tx(lx,y,3.5,l+':'); ln(lx+Math.max(11,visLen(l)*2.6+4),y+.8,lx+lw,y+.8); y+=8; });
  if(o.sets>1||!o.key){ const sy=ry+44; tx(lx,sy+1.2,3.5,'সেট:','start',1); for(let i=0;i<4;i++) bub(lx+14+i*8.4,sy,2.5,KKG[i],o.key&&o.set===i,2.7); }
  if(o.key){ tx(lx,ry+6,3.7,(o.sets>1?'সেট '+setN(o.set)+' — ':'')+'সঠিক উত্তরের বৃত্ত কালো করা আছে।','start',1); ['কালো বৃত্তগুলো ফুটো করে শিক্ষার্থীর শিটের','ওপর চার কোণের কালো ঘর মিলিয়ে বসান।','যত ফুটোয় কালি দেখা যাবে, তত নম্বর।'].forEach((t,i)=>tx(lx,ry+13+i*5.6,3.3,t)); }
  else ['কালো কালির বলপয়েন্ট দিয়ে বৃত্ত সম্পূর্ণ ভরাট করো।','একটি প্রশ্নে একাধিক বৃত্ত ভরাট করলে নম্বর নেই।'].forEach((t,i)=>tx(lx,ry+52+i*4.6,2.9,'• '+t));
  const N=o.n, y0=92, y1=189, mc=N<=20?2:N<=45?3:N<=60?4:5, rows=Math.ceil(N/mc), ph=Math.min(9.4,(y1-y0-3)/rows), cw=(W-24)/mc, st=Math.min(8,(cw-9)/4), r=Math.min(2.6,ph*.4,st*.42);
  rc(10,y0-3,W-20,rows*ph+4.5); for(let c=1;c<mc;c++) ln(12+c*cw-1,y0-3,12+c*cw-1,y0+rows*ph+1.5);
  for(let i=0;i<N;i++){ const c=Math.floor(i/rows), k=i%rows, x=12+c*cw, yy=y0+k*ph+ph/2-.6; if(k%5===4&&k<rows-1&&c===0) ln(10,yy+ph/2,W-10,yy+ph/2,'.6 1'); tx(x+5.6,yy+1.15,Math.min(3.6,ph*.6),toBn(i+1),'end',1); for(let j=0;j<4;j++) bub(x+7+st/2+j*st,yy,r.toFixed(2),KKG[j],o.ans&&o.ans[i]===j,r*1.08); }
  if(!o.key){ ln(14,H-13.5,54,H-13.5); tx(34,H-9.5,3,'পরীক্ষার্থীর স্বাক্ষর','middle'); ln(W-54,H-13.5,W-14,H-13.5); tx(W-34,H-9.5,3,'কক্ষ পরিদর্শকের স্বাক্ষর','middle'); }
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${T.join('')}</svg>`; }
const mcqAll=(D,set)=>D.parts.filter(p=>p.k==='mcq').flatMap(p=>partItems(D,p,set).flatMap(s=>s.items));
function omrPages(D,key){ const n=PV.n||mcqAll(D,0).length, base={head:D.head,n,digits:D.omr.digits,sets:D.opt.sets}, two=D.omr.per===2; let l;
  if(key) l=(PV.set==='all'?Array.from({length:D.opt.sets},(_,i)=>i):[PV.set]).map(s=>omrSVG({...base,key:1,set:s,ans:mcqAll(D,s).map(q=>q.o.indexOf(q.a))}));
  else { const one=omrSVG(base); return `<div class="om ${two?'o2':''}">${one}${two?one:''}</div>`; }
  if(!two) return l.map(s=>`<div class="om">${s}</div>`).join(''); let h=''; for(let i=0;i<l.length;i+=2) h+=`<div class="om o2">${l[i]}${l[i+1]||''}</div>`; return h; }

// ── প্রিভিউ ও ছাপা ──
const FN={q:'প্রশ্নপত্র',key:'উত্তরমালা',omr:'OMR শিট',omrkey:'OMR উত্তর-ছাঁচ'};
function openPrint(kind,D0){
  const D=D0||PP.data; PV.kind=kind; PV.set=0; if(!D0) PV.n=0; const isO=kind==='omr'||kind==='omrkey', save=()=>{ if(!D0) psave(1); };
  const hasM=D.parts.some(p=>p.k==='mcq'); if(isO&&!PV.n&&!mcqAll(D,0).length) return toast('এই প্রশ্নপত্রে বহুনির্বাচনি প্রশ্ন নেই','err');
  if(kind!=='q'&&kind!=='omr'&&hasM&&mcqAll(D,0).some(q=>q.o.indexOf(q.a)<0)) toast('কোনো একটি বহুনির্বাচনি প্রশ্নে সঠিক উত্তর ঠিক করা নেই','err');
  const w=document.createElement('div'); w.id='pv'; const grp=(id,l,v)=>`<div class="chips" id="${id}">${l.map(([a,b])=>`<button class="chip ${String(a)===String(v)?'on':''}" data-v="${a}">${b}</button>`).join('')}</div>`;
  const sets=D.opt.sets>1&&hasM&&(kind==='q'||kind==='omrkey');
  w.innerHTML=`<div class="pvb"><div class="row" style="flex-wrap:nowrap"><button class="btn sm" id="pvx">← ফিরুন</button><b style="flex:1;text-align:center">${FN[kind]}</b><button class="btn sm primary" id="pvp">⬇ PDF / প্রিন্ট</button></div>
   <div class="row pvo">${sets?grp('pvs',[...Array.from({length:D.opt.sets},(_,i)=>[i,'সেট '+setN(i)]),['all','সব সেট']],0):''}${kind==='q'?`<button class="btn sm" id="pvm">অ−</button><button class="btn sm" id="pvq">অ+</button>`:''}${kind==='q'&&D.parts.some(p=>p.k!=='mcq')?grp('pvc',[[1,'১ কলাম'],[2,'২ কলাম']],D.opt.cols):''}${isO?grp('pvd',[[1,'পাতায় ১টি'],[2,'পাতায় ২টি']],D.omr.per)+(kind==='omr'?`<label class="small">রোল <select id="pvr" class="in" style="width:auto;display:inline-block;padding:4px">${[2,3,4,5,6,7,8].map(x=>`<option value="${x}" ${x===D.omr.digits?'selected':''}>${toBn(x)} অঙ্ক</option>`).join('')}</select></label>`:''):''}<span class="small muted" id="pvn"></span></div>
   <div class="small muted">পরের পর্দায় প্রিন্টার হিসেবে <b>Save as PDF</b> বাছলে PDF নামবে।</div></div><div class="pvw"><div id="pvd0"></div></div><style id="pvst"></style>`;
  document.body.appendChild(w); document.body.classList.add('pvon'); const q=id=>w.querySelector('#'+id), old=document.title;
  function draw(){ const land=isO&&D.omr.per===2; q('pvst').textContent=isO?`@page{size:A4 ${land?'landscape':'portrait'};margin:0}`:`@page{size:A4;margin:12mm 12mm 14mm;@bottom-center{content:counter(page,bengali);font-size:9pt}}`;
    const el=q('pvd0'); el.className='sheet '+(isO?'os '+(land?'land':''):'fs f-'+D.opt.font); el.style.setProperty('--fs',D.opt.size+'pt');
    el.innerHTML=isO?omrPages(D,kind==='omrkey'):kind==='key'?keyHTML(D):PV.set==='all'?Array.from({length:D.opt.sets},(_,i)=>paperHTML(D,i)).join(''):paperHTML(D,PV.set);
    const vw=Math.min(window.innerWidth-16,900), pw=(land?297:210)*96/25.4; el.style.zoom=Math.min(1,vw/pw);
    if(!isO){ let mm=0; el.querySelectorAll('.part.np').forEach(s=>{ let h=0, x=s; do{ h+=x.offsetHeight; x=x.nextElementSibling; }while(x&&!x.classList.contains('np')); mm+=Math.max(1,Math.ceil(h/((297-26)*96/25.4)-.04)); }); q('pvn').textContent='প্রায় '+toBn(mm)+' পৃষ্ঠা'; } }
  const pick=(id,cb)=>{ const c=q(id); if(c) c.onclick=e=>{ const b=e.target.closest('.chip'); if(!b) return; c.querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x===b)); cb(b.dataset.v); draw(); }; };
  pick('pvs',v=>{ PV.set=v==='all'?'all':+v; }); pick('pvc',v=>{ D.opt.cols=+v; save(); }); pick('pvd',v=>{ D.omr.per=+v; save(); });
  if(q('pvm')) q('pvm').onclick=()=>{ D.opt.size=Math.max(8,+D.opt.size-.5); save(); draw(); }; if(q('pvq')) q('pvq').onclick=()=>{ D.opt.size=Math.min(16,+D.opt.size+.5); save(); draw(); };
  if(q('pvr')) q('pvr').onchange=()=>{ D.omr.digits=+q('pvr').value; save(); draw(); };
  const close=()=>{ w.remove(); document.body.classList.remove('pvon'); document.title=old; window.removeEventListener('hashchange',close); }; q('pvx').onclick=close; window.addEventListener('hashchange',close);
  q('pvp').onclick=async()=>{ document.title=[D.head.exam,D.head.subject,FN[kind]+(sets&&PV.set!=='all'?' সেট '+setN(PV.set):'')].filter(Boolean).join(' - ').replace(/[\\/:*?"<>|]/g,' '); try{ await document.fonts.ready; }catch(e){} window.print(); };
  draw(); if(document.fonts&&document.fonts.ready) document.fonts.ready.then(()=>{ if(w.isConnected) draw(); });
}
function blankOmr(){
  const h=store.get('bc_phead',{}), w=sheet('ফাঁকা OMR শিট',`<label class="f">প্রতিষ্ঠানের নাম</label><input class="in" data-f="inst" value="${esc(h.inst||'কলারোয়া সরকারি কলেজ, কলারোয়া, সাতক্ষীরা')}"><label class="f">পরীক্ষার নাম</label><input class="in" data-f="exam" placeholder="ফাঁকা রাখা যায়"><label class="f">বিষয়</label><input class="in" data-f="subject" value="বাংলা"><label class="f">প্রশ্নসংখ্যা</label><input class="in num" data-f="n" inputmode="numeric" value="৩০"><button class="btn primary" data-ok style="width:100%;margin-top:14px">OMR দেখুন</button>`);
  const g=k=>w.querySelector(`[data-f="${k}"]`).value.trim();
  w.querySelector('[data-ok]').onclick=()=>{ const n=num(g('n')); if(n<5||n>100) return toast('প্রশ্নসংখ্যা ৫ থেকে ১০০ দিন','err'); const D={head:{inst:g('inst'),exam:g('exam'),cls:'',subject:g('subject')},parts:[],opt:{sets:1,font:'sans',size:11},omr:{digits:3,per:1}}; w.remove(); PV.n=n; openPrint('omr',D); };
}
