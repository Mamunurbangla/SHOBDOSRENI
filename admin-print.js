/* বাংলা চর্চা — শিক্ষক প্যানেল · admin-print.js
   প্রশ্নপত্র, উত্তরমালা, OMR শিট ও উত্তর-ছাঁচের A4 ছাপা (ব্রাউজারের Print → Save as PDF)
   আগে লোড হয়: admin-paper.js */
'use strict';
const PV={kind:'q',set:0};
// ইংরেজি প্রশ্নপত্র (D.lang==='en'): সংখ্যা, সেট ও বিকল্পের অক্ষর ইংরেজিতে
const EN=D=>(D||PP&&PP.data||{}).lang==='en', dg=(D,v)=>EN(D)?String(v):toBn(v), optL=(D,i)=>EN(D)?'abcdef'[i]:KKG[i];
const setN=(i,D)=>EN(D)?'ABCD'[i]:KKG[i];

// ── সেট: ০ নম্বর (ক) সেট মূল ক্রম, বাকিগুলো নির্দিষ্ট বীজ থেকে এলোমেলো — তাই প্রতিবার একই থাকে ──
function rngOf(str){ let h=1779033703^str.length; for(let i=0;i<str.length;i++){ h=Math.imul(h^str.charCodeAt(i),3432918353); h=h<<13|h>>>19; } return ()=>{ h|=0; h=h+0x6D2B79F5|0; let t=Math.imul(h^h>>>15,1|h); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
function setItems(items,set,seed){
  if(!set) return items; const r=rngOf(seed+'|'+set), sh=a=>{ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(r()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
  const bl=[]; items.forEach(it=>{ const l=bl[bl.length-1]; if(it.grp&&l&&l[0].grp===it.grp) l.push(it); else bl.push([it]); });
  return sh(bl).flat().map(it=>it.fx||it.st==='multi'||fixedOpts(it.o)?it:{...it,o:sh(it.o)});
}
const partItems=(D,p,set)=>p.k==='mcq'?p.secs.map(s=>({...s,items:setItems(s.items,set,String(PP&&PP.id||0))})):p.secs;

// ── ছাপার মাপজোখ: প্রতিটি প্রশ্নপত্রে D.opt-এ জমা থাকে ──
const PDEF={size:11,lh:1.44,ws:0,gap:.55,mg:12,cgap:8,paper:'A4',land:0,cols:2,mcols:2,mo:'auto',head:'full',keep:1,rule:1,pnum:1,font:'serif',tags:0,sets:1};
const PSIZE={A4:[210,297],Legal:[216,356],Letter:[216,279],A5:[148,210]};
const optOf=D=>({...PDEF,...D.opt});
const MM=96/25.4;

// ── প্রশ্নপত্রের টুকরো ──
const codeBox=c=>c?`<span class="cb">বিষয় কোড: ${[...toBn(c)].map(x=>`<i>${esc(x)}</i>`).join('')}</span>`:'';
const setBox=(D,p,set)=>p&&p.k==='mcq'&&optOf(D).sets>1?`<span class="cb">${EN(D)?'Set':'সেট'}: <i>${setN(set,D)}</i></span>`:'';
function headHTML(D,p,set,O){ const H=D.head, t=D.join?H.time:p.time, m=D.join?H.marks:p.marks, pt=!D.join&&p.title?p.title:'';
  const bar=`<div class="pm"><span>${t?(EN(D)?'Time: ':'সময়: ')+esc(t):''}</span><span class="mid">${codeBox(H.code)}${setBox(D,D.join?D.parts.find(x=>x.k==='mcq'):p,set)}</span><span>${m?(EN(D)?'Marks: ':'পূর্ণমান: ')+esc(m):''}</span></div>`;
  if(O.head==='mini') return `<div class="ph mini"><div class="p1">${esc(H.inst)}</div><div class="p2">${[H.exam,H.cls,H.date].filter(Boolean).map(esc).join(' · ')}</div><div class="p2 b">${[H.subject,pt].filter(Boolean).map(esc).join(' — ')}</div></div>${bar}`;
  return `<div class="ph"><div class="p1">${esc(H.inst)}</div><div class="p2">${esc(H.exam)}</div>${H.cls?`<div class="p3">${esc(H.cls)}</div>`:''}<div class="p2 b">${esc(H.subject)}</div>${pt?`<div class="p3 b">${esc(pt)}</div>`:''}</div>${bar}${H.date?`<div class="pdt">${EN(D)?'Date':'তারিখ'}: ${esc(H.date)}</div>`:''}`; }
const noteHTML=(n,D)=>n?`<div class="pn">${EN(D)?rich(n):`[দ্রষ্টব্য: ${rich(n)}]`}</div>`:'';
const visLen=s=>[...String(s)].filter(c=>!/[\u0981-\u0983\u09BC\u09BE-\u09CD\u09D7\u200c\u200d]/.test(c)).length;
const tagOf=(O,it)=>O.tags&&it.tags&&it.tags.length?` <span class="tg">[${esc(it.tags.slice(0,2).join('; '))}]</span>`:'';
// প্রতিটি “একক” (unit) এক কলামে অখণ্ড থাকে; fine থাকলে জায়গা কম পড়লে ছোট এককে ভাঙা যায়
function mcqUnits(O,items,colMM,n0,D){
  const out=[], per=colMM/(O.size*.3528*.62); let n=n0||1, i=0;
  const one=(x,k)=>{ const L=Math.max(...x.o.map(visLen)), L4=Math.max(...x.o.map(o=>visLen(o)+.5*(String(o).match(/[\u0983\u09BE\u09BF\u09C0\u09C7-\u09CC]/g)||[]).length)), c=O.mo!=='auto'?+O.mo:L4*4+18<=per?4:L*2+8<=per?2:1; return `<div class="mq"><span class="no">${dg(D,k)}.</span><div>${rich(x.text)}${tagOf(O,x)}<div class="mo c${c}">${x.o.map((o,j)=>`<span><em>(${optL(D,j)})</em> ${esc(o)}</span>`).join('')}</div></div></div>`; };
  while(i<items.length){ const it=items[i], g=[it]; if(it.grp) while(items[i+g.length]&&items[i+g.length].grp===it.grp) g.push(items[i+g.length]);
    let pre=''; if(it.stem){ const a=n,b=n+g.length-1; pre=EN(D)?`<div class="mst"><div class="msh">Read the passage and answer question${a===b?' '+a:`s ${a}–${b}`}:</div><div class="msb">${rich(it.stem)}</div></div>`:`<div class="mst"><div class="msh">নিচের উদ্দীপকটি পড়ো এবং ${a===b?toBn(a):b===a+1?toBn(a)+' ও '+toBn(b):toBn(a)+'–'+toBn(b)} নম্বর প্রশ্নের উত্তর দাও:</div><div class="msb">${rich(it.stem)}</div></div>`; }
    g.forEach((x,k)=>out.push({at:x._at,brk:x.brk,xg:x.xg,html:(k?'':pre)+one(x,n+k),last:1})); n+=g.length; i+=g.length; }
  return out; }
function cqUnits(O,it,n){ const st=`<div class="cs"><span class="no">${toBn(n)}.</span><div>${rich(it.stem)}${tagOf(O,it)}</div></div>`, L=it.p.map((p,i)=>`<div class="cl s"><span class="no">${KKG[i]}.</span><div>${rich(p.t)}</div><b>${toBn(it.m[i])}</b></div>`);
  const fine=[{html:st+L[0]},...L.slice(1).map(h=>({html:h}))]; return [{html:st+L.join(''),fine}]; }
function wrUnits(O,it,n){
  return it.alts.map((a,i)=>{ const L=a.list?Math.max(...a.list.map(x=>visLen(x.q))):0, ll=a.long||L>22;
    const hd=`${i?'<div class="or">অথবা,</div>':''}<div class="cl"><span class="no">${i?'':toBn(n)+'.'}</span><div>${it.alts.length>1?`(${KKG[i]}) `:''}${rich(a.t)}</div><b>${i?'':toBn(it.m)}</b></div>${a.para?`<div class="para">${rich(a.para)}</div>`:''}`;
    if(!a.list||!a.list.length) return {html:hd}; if(!ll) return {html:hd+`<div class="para lf">${a.list.map(x=>esc(x.q)).join(', ')}।</div>`};
    const rows=a.list.map((x,k)=>`<div class="ll"><span>${a.lab==='k'?KHA[k]+'.':ROM[k]+'.'}</span><div>${rich(x.q)}</div></div>`); return {html:hd+rows.join(''),fine:[{html:hd+rows[0]},...rows.slice(1).map(h=>({html:h}))]}; }); }
// একটি সেটের পুরো প্রশ্নপত্র → প্রবাহের তালিকা
function flowsOf(D,set,O){
  const W=(O.land?PSIZE[O.paper][1]:PSIZE[O.paper][0])-2*O.mg;
  return D.parts.map((p,pi)=>{ const k=Math.max(1,+(p.k==='mcq'?O.mcols:O.cols)||1), cw=(W-(k-1)*O.cgap)/k, first=!D.join||!pi; let U=[], n=1;
    const secs=p.secs.map((s,si)=>({...s,items:s.items.map((x,ii)=>({...x,_at:`${pi}:${si}:${ii}`}))}));
    (p.k==='mcq'?secs.map(s=>({...s,items:setItems(s.items,set,String(PP&&PP.id||0)).map(x=>set?{...x,brk:0,xg:0}:x)})):secs).forEach(s=>{ let v=[];
      if(p.k==='mcq'){ v=mcqUnits(O,s.items,cw,n,D); n+=s.items.length; } else s.items.forEach(it=>{ let u=p.k==='cq'?cqUnits(O,it,n):wrUnits(O,it,n); if(!O.keep) u=u.flatMap(x=>x.fine||[x]); u=u.map(x=>({...x,at:it._at})); u[0].brk=it.brk; u[u.length-1].last=1; u[u.length-1].xg=it.xg; v.push(...u); n++; });
      if(s.t&&v.length){ const h=`<div class="sh">${esc(s.t)}</div>${s.d?`<div class="sd">${esc(s.d)}</div>`:''}`; v[0]={...v[0],html:h+v[0].html,...(v[0].fine?{fine:v[0].fine.map((f,i)=>i?f:{html:h+f.html})}:{})}; } U.push(...v); });
    return {fresh:first,head:first?headHTML(D,p,set,O):'',mid:(D.join&&p.title?`<div class="pst">${esc(p.title)}</div>`:'')+noteHTML(p.note,D),cols:k,cw,units:U}; }).filter(f=>f.units.length||f.head); }

// ── পাতায় সাজানো: মেপে মেপে কলাম ভরা হয়, তাই প্রিভিউ আর ছাপা হুবহু এক ──
const cssv=O=>`--fs:${O.size}pt;--lh:${O.lh};--ws:${O.ws}em;--gap:${O.gap}em`;
function measurer(O){ const m=document.createElement('div'); m.className='sheet fs mz f-'+O.font; m.style.cssText=cssv(O); document.body.appendChild(m);
  return {h:(l,w)=>{ m.style.width=w*MM+'px'; m.innerHTML=l.map(x=>`<div class="u">${x}</div>`).join(''); return [...m.children].map(e=>e.getBoundingClientRect().height); },end:()=>m.remove()}; }
const uh=(u,O)=>u.html+(u.last?`<div class="ug" style="height:calc(var(--gap) + ${(+u.xg||0)}em)"></div>`:'');
function layout(D,set,O){
  const [pw,ph]=O.land?[PSIZE[O.paper][1],PSIZE[O.paper][0]]:PSIZE[O.paper], W=pw-2*O.mg, H=(ph-2*O.mg-.6)*MM, M=measurer(O), pages=[], gp=O.size*O.gap*96/72; let pg=null, used=0, grp=0;
  const np=()=>{ pg={parts:[],grp}; pages.push(pg); used=0; };
  const fillC=(U,i,h,k)=>{ const c=[]; let j=i; for(let q=0;q<k;q++){ let y=0; const l=[]; while(j<U.length){ const u=U[j]; if(u.brk&&j>i&&(l.length||u.brk==='page')) break; if(y+u.h-(u.last?gp:0)>h+.5) break; l.push(u); y+=u.h; j++; } c.push(l); if(U[j]&&U[j].brk==='page'&&j>i) break; } return {c,j}; };
  try{ flowsOf(D,set,O).forEach(f=>{
    if(f.fresh||!pg){ grp++; np(); }
    const put=h=>{ if(!h) return 0; const y=M.h([h],W)[0]; return y; };
    let U=f.units, hs=M.h(U.map(u=>uh(u,O)),f.cw); U=U.flatMap((u,i)=>{ if(u.fine&&hs[i]>H*.62){ const l=u.fine.map((x,j)=>({...x,at:u.at,...(j?{}:{brk:u.brk}),...(j===u.fine.length-1?{last:u.last,xg:u.xg}:{})})); const h2=M.h(l.map(x=>uh(x,O)),f.cw); return l.map((x,j)=>({...x,h:h2[j]})); } return [{...u,h:hs[i]}]; });
    const hh=put(f.head), mh=put(f.mid), need=hh+mh+Math.min(U.length?U[0].h:0,H*.5); if(used&&used+need>H) np();
    if(f.head){ pg.parts.push({w:f.head}); used+=hh; } if(f.mid){ pg.parts.push({w:f.mid}); used+=mh; }
    let i=0; while(i<U.length){ let av=H-used; let r=fillC(U,i,av,f.cols);
      if(r.j===i){ if(used>0&&(U[i].h<=H||used>H*.3)){ np(); continue; } r={c:[[U[i]]],j:i+1}; }   // এক কলামের চেয়েও বড় একক: একাই বসে
      if(r.j>=U.length&&f.cols>1&&!U.slice(i).some((u,x)=>x&&u.brk)){ let lo=0, hi=av; for(let t=0;t<14;t++){ const m=(lo+hi)/2; fillC(U,i,m,f.cols).j>=U.length?hi=m:lo=m; } r=fillC(U,i,hi,f.cols); }
      const hgt=Math.max(...r.c.map(l=>l.reduce((a,u)=>a+u.h,0))); while(r.c.length<f.cols) r.c.push([]);
      pg.parts.push({c:r.c,cw:f.cw,h:Math.min(hgt,av)}); used+=hgt; i=r.j; if(i<U.length) np(); } }); }finally{ M.end(); }
  return {pages,pw,ph}; }
function pagesHTML(L,O){ const cnt={}, tot={}; L.pages.forEach(p=>tot[p.grp]=(tot[p.grp]||0)+1);
  return L.pages.map(p=>{ cnt[p.grp]=(cnt[p.grp]||0)+1; return `<div class="pgx" style="width:${L.pw}mm;height:${L.ph-.5}mm;padding:${O.mg}mm">${p.parts.map(x=>x.w?`<div class="u">${x.w}</div>`:`<div class="cr ${O.rule&&x.c.filter(l=>l.length).length>1?'rl':''}" style="gap:${O.cgap}mm;--cg:${O.cgap}mm;min-height:${x.h.toFixed(1)}px">${x.c.map(l=>`<div class="cc" style="width:${x.cw}mm">${l.map(u=>`<div class="u" ${u.at?`data-at="${u.at}"`:''}>${uh(u,O)}</div>`).join('')}</div>`).join('')}</div>`).join('')}${O.pnum&&tot[p.grp]>1?`<div class="pno" style="bottom:${Math.max(2,O.mg/2-2)}mm">${dg(null,cnt[p.grp])}</div>`:''}</div>`; }).join(''); }
const setList=D=>Array.from({length:optOf(D).sets},(_,i)=>i);
const pageCount=(D,O)=>Math.max(...setList(D).map(s=>layout(D,s,O).pages.length));
// নির্দিষ্ট পৃষ্ঠায় আঁটানো: আগে ফাঁক, তারপর অক্ষর কমে; দরকারে শিরোনাম ছোট হয়, প্রশ্ন ভাঙতে দেওয়া হয়, শেষে কলাম বাড়ে
function fitPages(D,N){
  const O=optOf(D), base={...O,size:D.base||PDEF.size,lh:PDEF.lh,ws:0,gap:PDEF.gap,mg:PDEF.mg,cgap:PDEF.cgap}, mix=(a,b,t)=>a+(b-a)*t, r=(x,n)=>Math.round(x*n)/n;
  const at=(b,t)=>{ const a=Math.min(1,t*2), c=Math.max(0,t*2-1); return {...b,lh:r(mix(PDEF.lh,1.2,a),100),gap:r(mix(PDEF.gap,.15,a),100),mg:r(mix(PDEF.mg,7,a),2),cgap:r(mix(PDEF.cgap,5,a),2),ws:r(mix(0,-.04,a),100),size:r(mix(b.size,8,c),4)}; };
  for(const b of [base,{...base,head:'mini'},{...base,head:'mini',keep:0},{...base,head:'mini',keep:0,cols:Math.max(2,+O.cols),mcols:Math.max(3,+O.mcols)}]){ if(pageCount(D,at(b,1))>N) continue; let lo=0, hi=1; if(pageCount(D,at(b,0))<=N) hi=0; else for(let i=0;i<7;i++){ const m=(lo+hi)/2; pageCount(D,at(b,m))<=N?hi=m:lo=m; } return {ok:1,o:at(b,hi),mini:b.head!==O.head,split:b.keep!==O.keep}; }
  return {ok:0,min:pageCount(D,at({...base,head:'mini',keep:0,cols:Math.max(2,+O.cols),mcols:Math.max(3,+O.mcols)},1))}; }

// ── উত্তরমালা ──
const kex=x=>{ const p=CDS.parse(x); return p?`<span class="bn">${esc([p.m,p.b].filter(Boolean).join(' · '))}</span> <span class="en">${esc(p.e||'')}</span>`:rich(x); };
function keyHTML(D){
  const H=D.head; let out=`<section class="part np"><div class="ph"><div class="p2 b">${EN(D)?'Answer Key':'উত্তরমালা'} — ${esc(H.exam)}</div><div class="p3">${esc(H.subject)}${H.cls?' · '+esc(H.cls):''} · শুধু শিক্ষকের জন্য</div></div>`, n=1;
  D.parts.forEach(p=>{ n=1; if(p.title||D.parts.length>1) out+=`<div class="pst">${esc(p.title||'লিখিত')}</div>`;
    if(p.k==='mcq'){ const N=p.secs.reduce((a,s)=>a+s.items.length,0), S=Array.from({length:optOf(D).sets},(_,i)=>partItems(D,p,i).flatMap(s=>s.items)), per=15;
      for(let a=0;a<N;a+=per){ const ix=Array.from({length:Math.min(per,N-a)},(_,k)=>a+k), pad=t=>`<${t}></${t}>`.repeat(N>per?per-ix.length:0); out+=`<table class="kt"><tr><th>${EN(D)?'Q.':'প্রশ্ন'}</th>${ix.map(i=>`<th>${dg(D,n+i)}</th>`).join('')}${pad('th')}</tr>${S.map((l,s)=>`<tr><td>${S.length>1?(EN(D)?'Set ':'সেট ')+setN(s,D):EN(D)?'Ans.':'উত্তর'}</td>${ix.map(i=>`<td><b>${l[i].o.includes(l[i].a)?optL(D,l[i].o.indexOf(l[i].a)):'?'}</b></td>`).join('')}${pad('td')}</tr>`).join('')}</table>`; }
      const ex=D.opt.nox?'':S[0].map((x,i)=>x.ex?`<div class="ke"><b>${dg(D,n+i)}.</b> ${rich(x.a)} — ${kex(x.ex)}</div>`:'').join(''); if(ex) out+=`<div class="pst sm">ব্যাখ্যা${S.length>1?` (সেট ${setN(0,D)}-এর ক্রম)`:''}</div><div class="body k2 kx">${ex}</div>`; n+=N; }
    else p.secs.forEach(s=>{ if(s.t) out+=`<div class="sh">${esc(s.t)}</div>`; s.items.forEach(it=>{
      if(p.k==='cq') out+=`<div class="ka"><b>${toBn(n)}. ${it.ch?esc(nmOf(it.ch)):''}</b>${it.p.map((x,i)=>x.a?`<div>${KKG[i]}. ${rich(x.a)}</div>`:'').join('')}</div>`;
      else out+=`<div class="ka"><b>${toBn(n)}. ${esc((slotOf(it.slot)||{t:''}).t)}</b>${it.alts.map((a,i)=>`<div>${it.alts.length>1?`(${KKG[i]}) `:''}${a.list?a.list.map((x,k)=>x.a?`${a.lab==='k'?KHA[k]:ROM[k]}. ${plain(x.q)===x.q?esc(x.q):rich(x.q)} → <b>${esc(x.a)}</b>`:'').filter(Boolean).join('; '):a.a?rich(a.a):'<i>মুক্ত উত্তর</i>'}</div>`).join('')}</div>`;
      n++; }); }); });
  return out+'</section>'; }

// ── OMR শিট (১৪৮×২১০ মিমি মাপে আঁকা, A4-এ বড় হয়) ──
function omrSVG(o){ // o:{head,n,digits,set,sets,ans}
  const W=148,H=210,T=[],E=o.en,N_=v=>E?String(v):toBn(v),KK=E?'abcd':KKG, tx=(x,y,s,t,a,b)=>T.push(`<text x="${x}" y="${y}" font-size="${s}" text-anchor="${a||'start'}" ${b?'font-weight="700"':''}>${esc(t)}</text>`), bub=(x,y,r,l,f,fs)=>T.push(`<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r}" fill="${f?'#000':'#fff'}" stroke="#000" stroke-width=".28"/>${f?'':`<text x="${x.toFixed(2)}" y="${(y+(fs||r)*.36).toFixed(2)}" font-size="${(fs||r)*1.02}" text-anchor="middle" fill="#444">${l}</text>`}`), ln=(x1,y1,x2,y2,d)=>T.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#000" stroke-width=".25" ${d?`stroke-dasharray="${d}"`:''}/>`), rc=(x,y,w,h,f)=>T.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f||'none'}" stroke="#000" stroke-width="${f?0:.3}"/>`);
  [[6,6],[W-11,6],[6,H-11],[W-11,H-11]].forEach(([x,y])=>rc(x,y,5,5,'#000'));
  tx(W/2,11.5,4.6,o.head.inst||'','middle',1); tx(W/2,17,3.7,[o.head.exam,o.head.cls].filter(Boolean).join(' · '),'middle'); tx(W/2,22.3,3.7,[o.head.subject,o.key?(E?'Answer Template':'উত্তর-ছাঁচ'):E?'OMR Answer Sheet':'বহুনির্বাচনি উত্তরপত্র (OMR)'].filter(Boolean).join(' — '),'middle',1);
  const D=o.digits, pw=6.2, rx=W-12-D*pw, ry=27;
  tx(rx+D*pw/2,ry+2.6,3.4,E?'Roll No.':'রোল নম্বর','middle',1); for(let d=0;d<D;d++){ rc(rx+d*pw+.3,ry+4,pw-.6,6.4); for(let k=0;k<10;k++) bub(rx+d*pw+pw/2,ry+14.2+k*4.9,2.05,N_(k),false,2.3); }
  const lx=12, lw=rx-lx-7; let y=ry+4; (o.key?[]:E?['Name','Class','Group','Subject','Date']:['নাম','শ্রেণি','বিভাগ/শাখা','বিষয়','তারিখ']).forEach(l=>{ tx(lx,y,3.5,l+':'); ln(lx+(E?18:Math.max(11,visLen(l)*2.6+4)),y+.8,lx+lw,y+.8); y+=8; });
  if(o.sets>1||!o.key){ const sy=ry+44; tx(lx,sy+1.2,3.5,E?'Set:':'সেট:','start',1); for(let i=0;i<4;i++) bub(lx+14+i*8.4,sy,2.5,E?'ABCD'[i]:KKG[i],o.key&&o.set===i,2.7); }
  if(o.key){ tx(lx,ry+6,3.7,(o.sets>1?'সেট '+(E?'ABCD':KKG)[o.set]+' — ':'')+'সঠিক উত্তরের বৃত্ত কালো করা আছে।','start',1); ['কালো বৃত্তগুলো ফুটো করে শিক্ষার্থীর শিটের','ওপর চার কোণের কালো ঘর মিলিয়ে বসান।','যত ফুটোয় কালি দেখা যাবে, তত নম্বর।'].forEach((t,i)=>tx(lx,ry+13+i*5.6,3.3,t)); }
  else (E?['Fill the circle completely with a black ballpoint pen.','More than one filled circle for a question gets no marks.']:['কালো কালির বলপয়েন্ট দিয়ে বৃত্ত সম্পূর্ণ ভরাট করো।','একটি প্রশ্নে একাধিক বৃত্ত ভরাট করলে নম্বর নেই।']).forEach((t,i)=>tx(lx,ry+52+i*4.6,2.9,'• '+t));
  const N=o.n, y0=92, y1=189, mc=N<=20?2:N<=45?3:N<=60?4:5, rows=Math.ceil(N/mc), ph=Math.min(9.4,(y1-y0-3)/rows), cw=(W-24)/mc, st=Math.min(8,(cw-9)/4), r=Math.min(2.6,ph*.4,st*.42);
  rc(10,y0-3,W-20,rows*ph+4.5); for(let c=1;c<mc;c++) ln(12+c*cw-1,y0-3,12+c*cw-1,y0+rows*ph+1.5);
  for(let i=0;i<N;i++){ const c=Math.floor(i/rows), k=i%rows, x=12+c*cw, yy=y0+k*ph+ph/2-.6; if(k%5===4&&k<rows-1&&c===0) ln(10,yy+ph/2,W-10,yy+ph/2,'.6 1'); tx(x+5.6,yy+1.15,Math.min(3.6,ph*.6),N_(i+1),'end',1); for(let j=0;j<4;j++) bub(x+7+st/2+j*st,yy,r.toFixed(2),KK[j],o.ans&&o.ans[i]===j,r*1.08); }
  if(!o.key){ ln(14,H-13.5,54,H-13.5); tx(34,H-9.5,3,E?'Signature of Candidate':'পরীক্ষার্থীর স্বাক্ষর','middle'); ln(W-54,H-13.5,W-14,H-13.5); tx(W-34,H-9.5,3,E?'Signature of Invigilator':'কক্ষ পরিদর্শকের স্বাক্ষর','middle'); }
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${T.join('')}</svg>`; }
const mcqAll=(D,set)=>D.parts.filter(p=>p.k==='mcq').flatMap(p=>partItems(D,p,set).flatMap(s=>s.items));
function omrPages(D,key){ const n=PV.n||mcqAll(D,0).length, base={head:D.head,n,digits:D.omr.digits,sets:optOf(D).sets,en:EN(D)}, two=D.omr.per===2; let l;
  if(key) l=(PV.set==='all'?setList(D):[PV.set]).map(s=>omrSVG({...base,key:1,set:s,ans:mcqAll(D,s).map(q=>q.o.indexOf(q.a))}));
  else { const one=omrSVG(base); return `<div class="om ${two?'o2':''}">${one}${two?one:''}</div>`; }
  if(!two) return l.map(s=>`<div class="om">${s}</div>`).join(''); let h=''; for(let i=0;i<l.length;i+=2) h+=`<div class="om o2">${l[i]}${l[i+1]||''}</div>`; return h; }

// ── প্রিভিউ ও ছাপা ──
const FN={q:'প্রশ্নপত্র',key:'উত্তরমালা',omr:'OMR শিট',omrkey:'OMR উত্তর-ছাঁচ'};
const STEPS=[['size','অক্ষর',.5,6,20,v=>toBn(v)],['lh','লাইনের ফাঁক',.04,1,2.4,v=>toBn(v.toFixed(2))],['ws','শব্দের ফাঁক',.02,-.12,.6,v=>(v>0?'+':v<0?'−':'')+toBn(Math.abs(Math.round(v*100)))],['gap','প্রশ্নের ফাঁক',.1,0,4,v=>toBn(v.toFixed(1))],['mg','পাতার মার্জিন',1,5,30,v=>toBn(v)+' মিমি'],['cgap','কলামের ফাঁক',1,2,20,v=>toBn(v)+' মিমি']];
function openPrint(kind,D0){
  const D=D0||PP.data; PV.kind=kind; PV.set=0; if(!D0) PV.n=0; const isO=kind==='omr'||kind==='omrkey', isQ=kind==='q', save=()=>{ if(!D0) psave(1); };
  const hasM=D.parts.some(p=>p.k==='mcq'), hasW=D.parts.some(p=>p.k!=='mcq'); if(isO&&!PV.n&&!mcqAll(D,0).length) return toast('এই প্রশ্নপত্রে বহুনির্বাচনি প্রশ্ন নেই','err');
  if(!isQ&&kind!=='omr'&&hasM&&mcqAll(D,0).some(q=>q.o.indexOf(q.a)<0)) toast('কোনো একটি বহুনির্বাচনি প্রশ্নে সঠিক উত্তর ঠিক করা নেই','err');
  const w=document.createElement('div'); w.id='pv'; const grp=(id,l,v)=>`<div class="chips" id="${id}">${l.map(([a,b])=>`<button class="chip ${String(a)===String(v)?'on':''}" data-v="${a}">${b}</button>`).join('')}</div>`;
  const nset=optOf(D).sets, sets=nset>1&&hasM&&(isQ||kind==='omrkey');
  w.innerHTML=`<div class="pvb"><div class="row" style="flex-wrap:nowrap"><button class="btn sm" id="pvx">← ফিরুন</button><b style="flex:1;text-align:center">${FN[kind]} <span class="small muted" id="pvn"></span></b><button class="btn sm primary" id="pvp">⬇ PDF / প্রিন্ট</button></div>
   <div class="row pvo">${isQ?`<span class="small">পৃষ্ঠায় আঁটান:</span><div class="chips" id="pvf">${[1,2,3,4].map(n=>`<button class="chip" data-v="${n}">${toBn(n)}</button>`).join('')}</div><button class="btn sm" id="pvl">⚙ সাজানো</button>`:''}${sets?grp('pvs',[...setList(D).map(i=>[i,'সেট '+setN(i,D)]),['all','সব সেট']],0):''}${kind==='key'&&hasM?`<label class="cbx small"><input type="checkbox" id="pvx2" ${D.opt.nox?'':'checked'}>ব্যাখ্যা থাকবে</label>${EN(D)?CDS.langHTML():''}`:''}${isO?grp('pvd',[[1,'পাতায় ১টি'],[2,'পাতায় ২টি']],D.omr.per)+(kind==='omr'?`<label class="small">রোল <select id="pvr" class="in" style="width:auto;display:inline-block;padding:4px">${[2,3,4,5,6,7,8].map(x=>`<option value="${x}" ${x===D.omr.digits?'selected':''}>${toBn(x)} অঙ্ক</option>`).join('')}</select></label>`:''):''}</div>
   <div id="pvc" class="pvc" hidden></div></div><div class="pvw"><div id="pvd0"></div><p class="pvh">${isQ?'কোনো প্রশ্নে চাপ দিলে সেটি এখানেই সম্পাদনা, সরানো বা নতুন পাতায় নেওয়া যাবে।<br>':''}PDF পেতে “PDF / প্রিন্ট” চেপে প্রিন্টার হিসেবে <b>Save as PDF</b> বাছুন।</p></div><div class="pvi" id="pvi" hidden></div><style id="pvst"></style>`;
  document.body.appendChild(w); document.body.classList.add('pvon'); const q=id=>w.querySelector('#'+id), old=document.title; let sel=null;
  function draw(){ const O=optOf(D), land=isO&&D.omr.per===2, [a,b]=PSIZE[O.paper], pw=isQ?(O.land?b:a):land?297:210, ph=isQ?(O.land?a:b):land?210:297;
    q('pvst').textContent=kind==='key'?'@page{size:A4;margin:12mm}':`@page{size:${pw}mm ${ph}mm;margin:0}`;
    const el=q('pvd0'); el.className='sheet '+(isO?'os '+(land?'land':''):isQ?'fs pgs f-'+O.font:'fs ks f-'+O.font); el.style.cssText=isO?'':isQ?cssv(O)+`;width:${pw}mm`:`--fs:${Math.min(11,O.size)}pt;--lh:1.44;--ws:0em;--gap:.5em`;
    if(isQ){ const Ls=(PV.set==='all'?setList(D):[PV.set]).map(s=>layout(D,s,O)); el.innerHTML=Ls.map(L=>pagesHTML(L,O)).join(''); const n=Ls[0].pages.length; q('pvn').textContent='· '+toBn(n)+' পৃষ্ঠা'+(Ls.length>1?' × '+toBn(Ls.length)+' সেট':''); w.querySelectorAll('#pvf .chip').forEach(c=>c.classList.toggle('on',+c.dataset.v===n)); if(sel) mark(); }
    else el.innerHTML=isO?omrPages(D,kind==='omrkey'):keyHTML(D);
    el.style.zoom=Math.min(1,Math.min(window.innerWidth-16,900)/(pw*MM)); if(!q('pvc').hidden) ctl(); }
  function ctl(){ const O=optOf(D), sg=(k,l,opts)=>`<div class="pcr"><span>${l}</span><div class="chips">${opts.map(([v,t])=>`<button class="chip" data-o="${k}" data-v="${v}">${t}</button>`).join('')}</div></div>`.replace(/<button class="chip" data-o="(\w+)" data-v="([^"]*)"/g,(m,a,b)=>String(O[a])===b?m.replace('class="chip"','class="chip on"'):m);
    const y=q('pvc').scrollTop; q('pvc').innerHTML=`<div class="pst2">${STEPS.map(([k,l,,,,f])=>`<div class="stp"><span>${l}</span><button class="btn sm" data-s="${k}:-1" aria-label="${l} কমান">−</button><b>${f(+O[k])}</b><button class="btn sm" data-s="${k}:1" aria-label="${l} বাড়ান">+</button></div>`).join('')}</div>
      ${hasW?sg('cols','সৃজনশীল/লিখিত',[[1,'১ কলাম'],[2,'২ কলাম'],[3,'৩ কলাম']]):''}${hasM?sg('mcols','বহুনির্বাচনি',[[1,'১ কলাম'],[2,'২ কলাম'],[3,'৩ কলাম'],[4,'৪ কলাম']])+sg('mo','বিকল্পের সাজ',[['auto','নিজে থেকে'],[4,'এক লাইনে ৪টি'],[2,'দুটি করে'],[1,'নিচে নিচে']]):''}
      ${sg('keep','প্রশ্ন ভাঙা',[[1,'পুরো প্রশ্ন একসঙ্গে'],[0,'ভাঙতে দিন (জায়গা বাঁচে)']])}${sg('head','শিরোনাম',[['full','পূর্ণ'],['mini','সংক্ষিপ্ত']])}${D.parts.length>1?`<div class="pcr"><span>অংশগুলো</span><div class="chips"><button class="chip ${D.join?'':'on'}" data-jn="0">আলাদা কাগজে</button><button class="chip ${D.join?'on':''}" data-jn="1">একই কাগজে</button></div></div>`:''}
      ${sg('paper','কাগজ',[['A4','A4'],['Legal','Legal'],['Letter','Letter'],['A5','A5']])}${sg('land','দিক',[[0,'লম্বালম্বি'],[1,'আড়াআড়ি']])}${sg('font','হরফ',[['serif','বইয়ের মতো'],['sans','সাধারণ']])}${sg('rule','কলামের মাঝে দাগ',[[1,'থাকবে'],[0,'থাকবে না']])}${sg('pnum','পৃষ্ঠা নম্বর',[[1,'থাকবে'],[0,'থাকবে না']])}
      <button class="btn sm" data-reset>↺ সব মাপ আগের মতো করুন</button>`; q('pvc').scrollTop=y; }
  const setO=(k,v)=>{ D.opt[k]=v; if(k==='size') D.base=v; save(); draw(); };
  if(isQ){ q('pvl').onclick=()=>{ q('pvc').hidden=!q('pvc').hidden; q('pvl').classList.toggle('primary',!q('pvc').hidden); if(!q('pvc').hidden) ctl(); };
    q('pvc').onclick=e=>{ const s=e.target.closest('[data-s]'), o=e.target.closest('[data-o]'), j=e.target.closest('[data-jn]'), O=optOf(D);
      if(s){ const [k,d]=s.dataset.s.split(':'), [, ,st,mn,mx]=STEPS.find(x=>x[0]===k); setO(k,Math.round(Math.min(mx,Math.max(mn,+O[k]+st*d))*100)/100); } else if(o){ const v=o.dataset.v; setO(o.dataset.o,/^\d+$/.test(v)?+v:v); } else if(j){ D.join=+j.dataset.jn; save(); draw(); }
      else if(e.target.closest('[data-reset]')){ ['size','lh','ws','gap','mg','cgap','head','keep','mo','paper','land'].forEach(k=>D.opt[k]=PDEF[k]); D.base=PDEF.size; save(); draw(); } };
    q('pvf').onclick=e=>{ const b=e.target.closest('.chip'); if(!b) return; const N=+b.dataset.v, F=fitPages(D,N), sep=D.join?1:D.parts.length;
      if(!F.ok) return toast(N<sep?`অংশগুলো আলাদা কাগজে আছে, তাই অন্তত ${toBn(sep)} পৃষ্ঠা লাগবে। “⚙ সাজানো” থেকে “একই কাগজে” বাছলে কমানো যাবে।`:`এত প্রশ্ন ${toBn(N)} পৃষ্ঠায় পড়ার মতো মাপে ধরবে না; সবচেয়ে কমে ${toBn(F.min)} পৃষ্ঠা। কয়েকটি প্রশ্ন কমান বা কলাম বাড়িয়ে দেখুন।`,'err');
      Object.assign(D.opt,F.o); save(); draw(); toast(`${toBn(pageCount(D,optOf(D)))} পৃষ্ঠায় সাজানো হয়েছে। অক্ষরের মাপ ${toBn(F.o.size)}${F.o.size<9?' — একটু ছোট, ছাপার আগে দেখে নিন':''}`,F.o.size<9?'':'ok'); };
    if(!D0) q('pvd0').onclick=e=>{ const u=e.target.closest('[data-at]'); if(!u) return; sel=sel===u.dataset.at?null:u.dataset.at; mark(); }; }
  function mark(){ w.querySelectorAll('.u.sel').forEach(x=>x.classList.remove('sel')); const b=q('pvi'); if(!sel){ b.hidden=true; return; } w.querySelectorAll(`[data-at="${sel}"]`).forEach(x=>x.classList.add('sel')); const it=itemAt(sel); if(!it){ sel=null; b.hidden=true; return; }
    b.hidden=false; b.innerHTML=`<button class="btn sm" data-i="ed">✏️ সম্পাদনা</button><button class="btn sm" data-i="re">🔄 বদলান</button><button class="btn sm" data-i="up">↑</button><button class="btn sm" data-i="dn">↓</button><button class="btn sm ${it.brk==='page'?'primary':''}" data-i="page">নতুন পাতা থেকে</button><button class="btn sm ${it.brk==='col'?'primary':''}" data-i="col">নতুন কলাম থেকে</button><button class="btn sm" data-i="x-">ফাঁক −</button><button class="btn sm" data-i="x+">নিচে ফাঁক +</button><button class="btn sm" data-i="rm">🗑 বাদ</button><button class="btn sm" data-i="no">✕</button>`; }
  q('pvi').onclick=async e=>{ const b=e.target.closest('[data-i]'); if(!b) return; const op=b.dataset.i, it=itemAt(sel), done=at=>{ if(at!==undefined) sel=at; save(); drawItems(); draw(); mark(); };
    if(op==='no'){ sel=null; return mark(); } if(op==='page'||op==='col'){ if(it.brk===op) delete it.brk; else it.brk=op; return done(); }
    if(op==='x+'||op==='x-'){ it.xg=Math.min(30,Math.max(0,(+it.xg||0)+(op==='x+'?1:-1))); return done(); } b.disabled=true; await itemOp(op,sel,done); b.disabled=false; };
  const pick=(id,cb)=>{ const c=q(id); if(c) c.onclick=e=>{ const b=e.target.closest('.chip'); if(!b) return; c.querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x===b)); cb(b.dataset.v); draw(); }; };
  pick('pvs',v=>{ PV.set=v==='all'?'all':+v; }); pick('pvd',v=>{ D.omr.per=+v; save(); });
  if(q('pvx2')) q('pvx2').onchange=e=>{ D.opt.nox=e.target.checked?0:1; save(); draw(); };
  if(q('pvr')) q('pvr').onchange=()=>{ D.omr.digits=+q('pvr').value; save(); draw(); };
  const close=()=>{ w.remove(); document.body.classList.remove('pvon'); document.title=old; window.removeEventListener('hashchange',close); }; q('pvx').onclick=close; window.addEventListener('hashchange',close);
  q('pvp').onclick=async()=>{ sel=null; mark(); document.title=[D.head.exam,D.head.subject,FN[kind]+(sets&&PV.set!=='all'?' সেট '+setN(PV.set):'')].filter(Boolean).join(' - ').replace(/[\\/:*?"<>|]/g,' '); try{ await document.fonts.ready; }catch(e){} window.print(); };
  draw(); if(document.fonts&&document.fonts.ready) document.fonts.ready.then(()=>{ if(w.isConnected) draw(); });
}
function blankOmr(){
  const h=store.get('bc_phead',{}), w=sheet('ফাঁকা OMR শিট',`<label class="f">প্রতিষ্ঠানের নাম</label><input class="in" data-f="inst" value="${esc(h.inst||'কলারোয়া সরকারি কলেজ, কলারোয়া, সাতক্ষীরা')}"><label class="f">পরীক্ষার নাম</label><input class="in" data-f="exam" placeholder="ফাঁকা রাখা যায়"><label class="f">বিষয়</label><input class="in" data-f="subject" value="বাংলা"><label class="f">প্রশ্নসংখ্যা</label><input class="in num" data-f="n" inputmode="numeric" value="৩০"><button class="btn primary" data-ok style="width:100%;margin-top:14px">OMR দেখুন</button>`);
  const g=k=>w.querySelector(`[data-f="${k}"]`).value.trim();
  w.querySelector('[data-ok]').onclick=()=>{ const n=num(g('n')); if(n<5||n>100) return toast('প্রশ্নসংখ্যা ৫ থেকে ১০০ দিন','err'); const D={head:{inst:g('inst'),exam:g('exam'),cls:'',subject:g('subject')},parts:[],opt:{sets:1,font:'sans'},omr:{digits:3,per:1}}; w.remove(); PV.n=n; openPrint('omr',D); };
}
