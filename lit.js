/* বাংলা চর্চা — English Literature বিভাগের সাধারণ অংশ (lit.js)
   শিক্ষার্থীর অ্যাপ ও শিক্ষক প্যানেল দুই জায়গাতেই cds.js-এর ঠিক পরে লোড হয়।
   অধ্যায়ের নাম, টপিক বাছাইয়ের তালিকা, আর পর্দা ও ছাপা দুই জায়গার পাঠের ছাঁচ এখানে।
   পাঠের লেখা (lit-lessons.js) বড় ফাইল, তাই দরকার হলে তবেই আনা হয়। */
'use strict';
const LIT=(()=>{
  const {esc,toBn}=SS;
  // id: [English নাম, বাংলা পরিচয়]
  const T={
    l_age:['Literary Periods & Movements','যুগবিভাগ, সাল ও আন্দোলন'], l_old:['Old & Middle English','৪৫০–১৫০০ · Beowulf, Chaucer'],
    l_eliz:['Elizabethan Age','১৫৫৮–১৬০৩ · Marlowe, Spenser, Sidney'], l_shak:['William Shakespeare','নাটক, সনেট, কাহিনি'],
    l_jac:['Jacobean to Commonwealth','১৬০৩–১৬৬০ · Jonson, Bacon, Donne'], l_res:['Milton & Restoration','১৬৬০–১৭০০ · Milton, Dryden, Congreve'],
    l_aug:['Augustan Age & Age of Sensibility','১৭০০–১৭৮৫ · Pope, Swift, Johnson, Gray'], l_rom:['Romantic Period','১৭৯৮–১৮৩২ · Wordsworth থেকে Jane Austen'],
    l_vic:['Victorian Period','১৮৩২–১৯০১ · Tennyson, Dickens, Hardy'], l_mod:['Modern Period','১৯০১–১৯৩৯ · Yeats, Eliot, Shaw, Joyce'],
    l_post:['Postmodern Period','১৯৩৯ থেকে · Orwell, Beckett, Heaney'], l_ame:['American Literature','Twain, Frost, Hemingway, Miller'],
    l_wor:['World Literature','গ্রিক, রুশ, ফরাসি, ভারতীয়, আফ্রিকান'], l_nob:['Prizes & Honours','নোবেল, বুকার, Poet Laureate'],
    l_quo:['Famous Quotations','কোন উক্তি কার, কোন লেখার'], l_cha:['Famous Characters','কোন চরিত্র কোন লেখার'],
    l_ter:['Literary Terms','কবিতা, নাটক ও উপন্যাসের পরিভাষা'], l_fig:['Figures of Speech','simile, metaphor ও অন্য অলংকার'],
    l_tit:['Titles, Pen Names & Epithets','ছদ্মনাম, উপাধি, একই রকম নাম'] };
  const G=[{t:'যুগ ধরে ইংরেজি সাহিত্য',i:'🕰️',ch:['l_age','l_old','l_eliz','l_shak','l_jac','l_res','l_aug','l_rom','l_vic','l_mod','l_post']},
    {t:'বিশ্বসাহিত্য ও পুরস্কার',i:'🌍',ch:['l_ame','l_wor','l_nob']},
    {t:'উক্তি, চরিত্র, পরিভাষা ও নাম',i:'💬',ch:['l_quo','l_cha','l_ter','l_fig','l_tit']}];
  const ALL=G.flatMap(g=>g.ch), is=id=>/^l_/.test(id||''), name=id=>T[id]?T[id][0]:id;
  const key=(ch,cat)=>ch+'|'+cat, un=k=>{ const i=k.indexOf('|'); return [k.slice(0,i),k.slice(i+1)]; };
  // ── পাঠ আনা ──
  let P=null; const list=()=>typeof LIT_LESSONS==='undefined'?[]:LIT_LESSONS;
  const load=()=>list().length?Promise.resolve(list()):P||(P=new Promise((ok,no)=>{ const me=document.querySelector('script[src*="lit.js"]'), s=document.createElement('script'); s.src=me?me.getAttribute('src').replace('lit.js','lit-lessons.js'):'lit-lessons.js'; s.onload=()=>ok(list()); s.onerror=()=>{ P=null; s.remove(); no({code:'network'}); }; document.head.appendChild(s); }));
  const les=k=>{ const [c,t]=un(k); return list().find(l=>l.c===c&&l.t===t); };
  // টপিকের ক্রম পাঠের ক্রম; পাঠ না থাকা টপিক শেষে
  const cats=c=>{ const o=list().filter(l=>l.c===c.id).map(l=>l.t), at=x=>o.indexOf(x)<0?999:o.indexOf(x); return Object.entries(c.cats||{}).sort((a,b)=>at(a[0])-at(b[0])||(a[0]<b[0]?-1:1)); };
  // ── একটি প্রশ্ন থেকে মনে রাখার এক লাইন ──
  const GEN=/^(Which of the following was written by|Which of these is a work of|Which title belongs to|Find the work of)|is the author of —$/;
  const covered=(l,q)=>{ if(!l) return false; const s=q.text+' '+q.answer, m=/‘([^‘]+)’/.exec(q.text);
    if(l.w){ const has=t=>l.w.some(x=>x[1].some(r=>r[0]===t)); if(m&&has(m[1])||GEN.test(q.text)&&has(q.answer)) return true; }
    return !!(l.h&&l.h.some(h=>s.includes(h[0]))); };
  const fact=q=>{ const a=`<b>${esc(q.answer)}</b>`, x=CDS.parse(q.explain)||{}, t=String(q.text).trim(), qu=/^(‘.+’) — (In which play|Who wrote or said|This line)/.exec(t);
    let h=qu?`${esc(qu[1])} → ${a}`:t.includes('——')?esc(t).replace('——',a):/—$/.test(t)?esc(t.replace(/\s*—$/,''))+' '+a:`${esc(t)} → ${a}`;
    if(t.includes('____')) h=esc(t).replace(/_{3,}/,a);
    return `<div class="lz-f">${h}${x.b?` <span>(${esc(x.b.replace(/।$/,''))})</span>`:''}</div>`; };
  // o: {tab: তালিকা দেখাবে, qs: ঝালাইয়ের প্রশ্ন}
  const html=(l,o)=>{ const n=y=>y?toBn(y):''; let h='';
    if(l.p.length) h+=`<ul class="lz-p">${l.p.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;
    if(l.x) h+=`<div class="lz-x">${l.x.map(x=>`<div>${esc(x)}</div>`).join('')}</div>`;
    if(o.tab&&l.w) h+=`<div class="lz-h">রচনার তালিকা</div>`+l.w.map(([a,r])=>`${l.w.length>1?`<div class="lz-a">${esc(a)}</div>`:''}${r.map(x=>`<div class="lz-r"><b>${esc(x[0])}</b> <span>${esc([x[1],n(x[2])].filter(Boolean).join(', '))}${x[3]?' · '+esc(x[3]):''}</span></div>`).join('')}`).join('');
    if(o.tab&&l.h) h+=`<div class="lz-h">চরিত্রের তালিকা</div>`+l.h.map(x=>`<div class="lz-r"><b>${esc(x[0])}</b> <span>${esc(x[1])} (${esc(x[2])})${x[3]?' · '+esc(x[3]):''}</span></div>`).join('');
    const f=(o.qs||[]).filter(q=>!(o.tab&&covered(l,q))); if(f.length) h+=`<div class="lz-h">দ্রুত ঝালাই</div>`+f.map(fact).join('');
    return h; };
  // ── টপিক বাছাই: el-এ অধ্যায় ধরে টপিকের চিপ; sel হলো {key:1} ──
  const picker=(el,chs,sel,cb)=>{ let q='', open={};
    const count=()=>chs.reduce((a,c)=>a+Object.entries(c.cats).reduce((s,[t,n])=>s+(sel[key(c.id,t)]?n:0),0),0);
    const body=()=>G.map(g=>{ const l=g.ch.map(id=>chs.find(c=>c.id===id)).filter(Boolean).map(c=>{ let ts=cats(c); if(q) ts=ts.filter(([t])=>{ const L=les(key(c.id,t)); return (t+' '+(L?L.b:'')+' '+name(c.id)).toLowerCase().includes(q); }); if(!ts.length) return '';
        const on=ts.filter(([t])=>sel[key(c.id,t)]).length;
        return `<details class="lpk" data-ch="${c.id}" ${q||open[c.id]?'open':''}><summary><span>${esc(name(c.id))}<small>${esc(T[c.id][1])}</small></span><em>${on?toBn(on)+'/'+toBn(ts.length):toBn(ts.length)+'টি টপিক'}</em></summary><button type="button" class="btn sm" data-all="${c.id}">${on===ts.length?'সব বাদ':'সব বাছো'.replace('বাছো',document.getElementById('tabs')?'বাছুন':'বাছো')}</button><div class="chips">${ts.map(([t,n])=>`<button type="button" class="chip ${sel[key(c.id,t)]?'on':''}" aria-pressed="${!!sel[key(c.id,t)]}" data-k="${esc(key(c.id,t))}">${esc(t)} <small>${toBn(n)}</small></button>`).join('')}</div></details>`; }).join(''); return l?`<div class="lpg">${g.i} ${esc(g.t)}</div>${l}`:''; }).join('')||'<p class="muted small">এই নামে কোনো টপিক নেই।</p>';
    el.innerHTML='<input class="in" type="search" placeholder="টপিক খুঁজুন: Keats, Hamlet, elegy…" aria-label="টপিক খুঁজুন"><div class="lpb"></div>'; const b=el.querySelector('.lpb'), draw=()=>{ b.innerHTML=body(); };
    el.querySelector('input').oninput=e=>{ q=e.target.value.trim().toLowerCase(); draw(); };
    b.addEventListener('toggle',e=>{ if(!q&&e.target.dataset.ch) open[e.target.dataset.ch]=e.target.open; },true);
    b.onclick=e=>{ const c=e.target.closest('[data-k]'), a=e.target.closest('[data-all]'); if(!c&&!a) return;
      if(c){ if(sel[c.dataset.k]) delete sel[c.dataset.k]; else sel[c.dataset.k]=1; } else { const ks=[...a.closest('details').querySelectorAll('[data-k]')].map(x=>x.dataset.k), all=ks.every(k=>sel[k]); ks.forEach(k=>{ if(all) delete sel[k]; else sel[k]=1; }); open[a.dataset.all]=1; }
      draw(); cb(); };
    draw(); return {draw,count,clear(){ Object.keys(sel).forEach(k=>delete sel[k]); draw(); cb(); }}; };
  // বাছাইয়ের নাম: এক টপিক হলে টপিক, এক অধ্যায়ের সব হলে অধ্যায়
  const title=(ks,chs)=>{ if(ks.length===1) return un(ks[0])[1]; const c=[...new Set(ks.map(k=>un(k)[0]))]; if(c.length===1){ const x=(chs||[]).find(y=>y.id===c[0]); return x&&Object.keys(x.cats).length===ks.length?name(c[0]):ks.length<=3?ks.map(k=>un(k)[1]).join(', '):name(c[0]); } return ks.length<=3?ks.map(k=>un(k)[1]).join(', '):''; };
  const tagNo=t=>+SS.toEn((/^[০-৯]+/.exec(t)||['0'])[0]);
  return {T,G,ALL,is,name,key,un,load,les,cats,html,fact,picker,title,tagNo};
})();
// বাংলার বাইরের যেকোনো বিভাগের নাম (CDS English বা English Literature)
const xName=id=>LIT.is(id)?LIT.name(id):CDS.name(id);
