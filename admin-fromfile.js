/* বাংলা চর্চা — শিক্ষক প্যানেল · admin-fromfile.js
   নিজের নির্দেশে প্রশ্ন বানানো ও বিগত সালের প্রশ্ন ভান্ডারে তোলা
   প্যানেল নির্দেশনা লিখে দেয় (অধ্যায়ের তথ্য ও নমুনা প্রশ্নসহ) → Claude-এ পেস্ট করুন → উত্তর এখানে পেস্ট করুন
   (প্যানেলের ভেতরে কোনো AI নেই; কোনো চাবি বা খরচ লাগে না) */
'use strict';
const FJSON=(k,src)=>`{
  "type": "paper",
  "title": "পরীক্ষার বিষয়",
  "mcq": [${k.mcq?` {"ch": "অধ্যায়ের আইডি", "stem": "", "text": "প্রশ্ন?", "options": ["…","…","…","…"], "answer": "সঠিক বিকল্পটি হুবহু", "explain": "এক লাইনের কারণ"${src?', "src": "যশোর বোর্ড ২০২৪"':''}} `:''}],
  "cq":  [${k.cq?` {"ch": "অধ্যায়ের আইডি", "stem": "উদ্দীপক", "p": ["ক প্রশ্ন","খ প্রশ্ন","গ প্রশ্ন","ঘ প্রশ্ন"], "a": ["ক-এর উত্তর","খ-এর সংকেত","গ-এর সংকেত","ঘ-এর সংকেত"]${src?', "src": "যশোর বোর্ড ২০২৪"':''}} `:''}],
  "wr":  [${k.wr?` {"text": "প্রশ্ন", "marks": 5, "list": [], "answers": [], "answer": "উত্তর বা সংকেত"} `:''}]
}`;
const FRULE=`- "answer"-এ সঠিক বিকল্পটি হুবহু লিখবে (ক/খ/গ/ঘ নয়)।
- একই উদ্দীপকের সব বহুনির্বাচনিতে "stem" হুবহু একই থাকবে; অন্য প্রশ্নে "stem" ফাঁকা। বহুপদী প্রশ্নে i, ii, iii আলাদা লাইনে (\\n দিয়ে) লিখবে।
- "list"-এ শব্দ বা বাক্যের তালিকা, "answers"-এ একই ক্রমে উত্তর; তালিকা না লাগলে দুটোই ফাঁকা।
- লেখার ভেতরে সোজা ডবল কোটেশন (") ব্যবহার করবে না, ‘ ’ ব্যবহার করবে।
- উত্তরে শুধু নিচের গঠনের JSON দেবে, একটি কোড ব্লকে। আগে-পরে আর কিছু লিখবে না।`;
function filePrompt(o,ref){
  const want=[]; if(o.mcq) want.push(`- "mcq": ${toBn(o.mcq)}টি বহুনির্বাচনি প্রশ্ন${o.multi?` (এর মধ্যে প্রায় ${toBn(o.multi)}টি বহুপদী: i, ii, iii)`:''}। ৪টি বিকল্প, একটিই নিশ্চিত সঠিক উত্তর।${o.qm?' ধরন: '+o.qm:''}`);
  if(o.cq) want.push(`- "cq": ${toBn(o.cq)}টি সৃজনশীল প্রশ্ন। প্রতিটিতে একটি নতুন, মৌলিক উদ্দীপক আর চারটি প্রশ্ন:\n${[['ক (জ্ঞান, ১ নম্বর)',o.k0],['খ (অনুধাবন, ২ নম্বর)',o.k1],['গ (প্রয়োগ, ৩ নম্বর)',o.k2],['ঘ (উচ্চতর দক্ষতা, ৪ নম্বর)',o.k3]].map(([l,t])=>`   ${l}${t?': '+t:''}`).join('\n')}`);
  if(o.wr) want.push(`- "wr": ${toBn(o.wr)}টি লিখিত প্রশ্ন (ব্যাকরণ বা রচনামূলক), মানসহ।`);
  const ids=o.chs.map(id=>`${id} = ${nmOf(id)}`);
  return `তুমি উচ্চমাধ্যমিক বাংলার একজন অভিজ্ঞ প্রশ্নকর্তা। নিচের নির্দেশ মেনে প্রশ্ন বানাও।
${ids.length?`\nঅধ্যায় (আইডি = নাম):\n${ids.join('\n')}\n`:''}${o.note?`\nশিক্ষকের নির্দেশ (এটিই সবচেয়ে গুরুত্বপূর্ণ):\n${o.note}\n`:''}
যা চাই:
${want.join('\n')}

নিয়ম:
- ${o.file?'সঙ্গে দেওয়া ফাইলটি আগে ভালো করে পড়ো এবং সেটির ভিত্তিতে প্রশ্ন বানাও।':'মূল পাঠ (NCTB সাহিত্যপাঠ/সহপাঠ) ও নিচের তথ্যের ভিত্তিতে প্রশ্ন বানাও।'} নিশ্চিত নও এমন সাল, নাম বা তথ্য দেবে না; সন্দেহ হলে প্রশ্নটি বাদ দাও।
- নমুনা প্রশ্ন থাকলে তার ধরন ও মান অনুসরণ করো, কিন্তু উদ্দীপক বা প্রশ্ন নকল করবে না।
- ভাষা প্রমিত বাংলা, শিক্ষার্থীকে “তুমি” সম্বোধন।
${FRULE}
${ids.length?'- "ch"-এ ওপরের তালিকার আইডি বসাবে।':'- "ch" ফাঁকা রাখবে।'}

${FJSON(o)}
${ref?`\n───── তথ্য ও নমুনা ─────\n${ref}`:''}`;
}
function pastPrompt(o){
  return `সঙ্গে দেওয়া ফাইলে বিগত সালের বাংলা প্রশ্নপত্র আছে (একটি বা কয়েকটি)। প্রশ্নগুলো হুবহু তুলে নিচের JSON গঠনে সাজিয়ে দাও। নিজে নতুন প্রশ্ন বানাবে না, ভাষা বদলাবে না; শুধু স্পষ্ট ছাপার ভুল ঠিক করবে।
${o.src?`\nপরীক্ষার নাম ও সাল (ফাইলে আলাদা কিছু লেখা না থাকলে "src"-এ এটি বসবে): ${o.src}\n`:''}
কী তুলবে: ${[o.pcq?'সৃজনশীল প্রশ্ন ("cq")':'',o.pmcq?'বহুনির্বাচনি প্রশ্ন ("mcq")':''].filter(Boolean).join(' ও ')}।

নিয়ম:
- পাতা দুই কলামের হলে আগে বাঁ কলাম, পরে ডান কলাম পড়ো। পড়া যায় না এমন প্রশ্ন বাদ দাও, আন্দাজে লিখবে না।
- "src"-এ বোর্ড/কলেজের নাম ও সাল লেখো, যেমন: যশোর বোর্ড ২০২৪।
- "ch"-এ প্রশ্নটি যে রচনার, তার আইডি নিচের তালিকা থেকে বসাও। তালিকায় না থাকলে "t:রচনার নাম" লেখো, যেমন "t:হৈমন্তী"।
- বহুনির্বাচনির উত্তর ফাইলে থাকলে সেটি দাও; না থাকলে নিজে সমাধান করো। উত্তর নিয়ে নিশ্চিত না হলে প্রশ্নটি বাদ দাও।
- সৃজনশীলের "a"-তে প্রতিটির ছোট উত্তর-সংকেত লেখো (ফাইলে না থাকলে নিজে)।
- প্রশ্ন বেশি হলে একবারে সর্বোচ্চ ১১টি সৃজনশীল বা ৩০টি বহুনির্বাচনি দাও। আমি “পরের ভাগ” লিখলে একই গঠনে বাকিগুলো দেবে।
${FRULE}

${FJSON({cq:o.pcq,mcq:o.pmcq},1)}

অধ্যায়ের তালিকা (আইডি = নাম):
${CH.filter(c=>c.paper===1).map(c=>`${c.id} = ${c.name}`).join('\n')}`;
}
// অধ্যায়ের তথ্য ও নমুনা প্রশ্ন (নির্দেশনার শেষে যায়)
async function refText(o){
  const strip=t=>String(t||'').replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim(), out=[], app=o.chs.filter(id=>!id.startsWith(TPX)).slice(0,6);
  for(const id of o.chs.slice(0,6)){ const L=[]; const own=id.startsWith(TPX);
    if(o.fact&&!own){ try{ const r=await A('lessons_get',{p_chapter:id}), l=Array.isArray(r)?r:(r&&r.lessons)||[]; const t=l.map(x=>{ const d=x.data||x; return [d.title,strip(d.def),(d.points||[]).map(strip).join('; '),(d.groups||[]).flatMap(g=>(g.items||[]).map(i=>strip(i.name)+': '+strip(i.def))).join('; ')].filter(Boolean).join(' — '); }).join('\n').slice(0,3200); if(t) L.push('সারকথা:\n'+t); }catch(e){}
      try{ const R=await A('admin_paper_pick',{p:{reqs:[{id:'a',src:'q',kinds:['mcq'],styles:['gyan'],chapters:[id],n:14},{id:'b',src:'q',kinds:['mcq'],styles:['onudhabon'],chapters:[id],n:8}]}}); const f=l=>l.map(r=>`• ${plain(r.text)} → ${r.answer}`).join('\n'); if(R.a.length) L.push('যাচাই করা তথ্য:\n'+f(R.a)); if(R.b.length) L.push('অনুধাবন:\n'+f(R.b)); }catch(e){} }
    if(o.samp){ let S=[]; try{ S=shuf(await A('admin_wq_list',{p:{kind:'cq',...wqAt(id),past:'1'}})).slice(0,app.length>2?2:4); if(!S.length) S=shuf(await A('admin_wq_list',{p:{kind:'cq',...wqAt(id)}})).slice(0,1); }catch(e){} if(S.length&&o.cq) L.push('নমুনা সৃজনশীল:\n'+S.map(q=>`[${q.body.src||'নমুনা'}] ${strip(q.body.stem)}\n${q.body.p.map((p,i)=>p?KKG[i]+'. '+strip(p):'').filter(Boolean).join('\n')}`).join('\n\n')); }
    if(L.length) out.push(`【${nmOf(id)}】\n`+L.join('\n')); }
  return out.join('\n\n');
}
function jsonBlocks(s){ const out=[]; let i=0; while((i=s.indexOf('{',i))>=0){ let d=0,q=false,j=i; for(;j<s.length;j++){ const c=s[j]; if(q){ if(c==='\\') j++; else if(c==='"') q=false; } else if(c==='"') q=true; else if(c==='{') d++; else if(c==='}'&&!--d) break; } if(j>=s.length) { out.push(s.slice(i)); break; } out.push(s.slice(i,j+1)); i=j+1; } return out; }
function readPaperJson(txt){
  const B=jsonBlocks(String(txt||'').replace(/^\uFEFF/,'')); if(!B.length) throw new Error('লেখার মধ্যে { … } অংশটি পাওয়া যায়নি। Claude-এর পুরো উত্তরটি কপি করেছেন কি না দেখুন।');
  const js=[]; let broken=0; B.forEach(s=>{ try{ js.push(JSON.parse(s)); }catch(e){ try{ js.push(JSON.parse(s.replace(/,\s*([}\]])/g,'$1').replace(/[\u0000-\u001f]+/g,' '))); }catch(e2){ broken++; } } });
  if(!js.length) throw new Error('লেখাটি অসম্পূর্ণ বা ভাঙা। Claude-কে বলুন: “পুরো JSON আবার দাও”, তারপর সেটি পেস্ট করুন।');
  const T=x=>String(x==null?'':x).trim(), bad=[], mcq=[],cq=[],wr=[]; let title=''; if(broken) bad.push(toBn(broken)+'টি ভাঙা অংশ');
  const chOf=x=>{ const v=T(x); if(!v) return null; if(v.startsWith(TPX)) return v.length>2&&v.length<42?v:null; const c=CH.find(c=>c.id===v||c.name===v); return c?c.id:null; };
  js.forEach(j=>{ title=title||T(j.title);
    (Array.isArray(j.mcq)?j.mcq:[]).forEach((q,i)=>{ const o=(q.options||[]).map(T).filter(Boolean); let an=T(q.answer); if(!o.includes(an)){ const k=KKG.indexOf(an.replace(/[().।\s]/g,'')); if(k>=0&&o[k]) an=o[k]; } if(!T(q.text)||o.length<2||!o.includes(an)||new Set(o).size!==o.length) return bad.push('বহুনির্বাচনি '+toBn(i+1)+' (বিকল্প বা সঠিক উত্তর মেলেনি)'); mcq.push({ch:chOf(q.ch),src:T(q.src),stem:T(q.stem),text:T(q.text),options:o,answer:an,explain:T(q.explain)}); });
    (Array.isArray(j.cq)?j.cq:[]).forEach((q,i)=>{ const p=(q.p||[]).map(T); if(!T(q.stem)||p.filter(Boolean).length<3) return bad.push('সৃজনশীল '+toBn(i+1)+' (উদ্দীপক বা প্রশ্ন নেই)'); cq.push({ch:chOf(q.ch),src:T(q.src),stem:T(q.stem),p:[0,1,2,3].map(k=>p[k]||''),a:[0,1,2,3].map(k=>T((q.a||[])[k]))}); });
    (Array.isArray(j.wr)?j.wr:[]).forEach((q,i)=>{ if(!T(q.text)) return bad.push('লিখিত '+toBn(i+1)); wr.push({text:T(q.text),marks:+q.marks||5,list:(q.list||[]).map(T).filter(Boolean),answers:(q.answers||[]).map(T),answer:T(q.answer)}); }); });
  if(!mcq.length&&!cq.length&&!wr.length) throw new Error('কোনো ব্যবহারযোগ্য প্রশ্ন পাওয়া যায়নি।'+(bad.length?' বাদ গেছে: '+bad.slice(0,4).join('; '):''));
  return {title,mcq,cq,wr,bad};
}
const isMulti=t=>/(^|\n)\s*i[.)]/.test(t);
// ভান্ডারে রাখা: সৃজনশীল → written_q; অ্যাপের অধ্যায়ের বহুনির্বাচনি → প্রশ্নব্যাংকে খসড়া; নিজের বিষয়ের বহুনির্বাচনি → written_q
async function keepAll(J,def){
  const R={cq:0,mcq:0,own:0,dup:0,no:0}, W=[], Q=[], gk={}, tag=Date.now().toString(36); let g=0;
  J.cq.forEach(q=>{ const ch=q.ch||def; if(!ch){ R.no++; return; } W.push(wqRow('cq',ch,{stem:q.stem,p:q.p,a:q.a,...(q.src?{src:q.src}:{})})); });
  J.mcq.forEach(q=>{ const ch=q.ch||def; if(!ch){ R.no++; return; } const style=q.stem?'stim':isMulti(q.text)?'multi':'general';
    if(ch.startsWith(TPX)) W.push(wqRow('mcq',ch,{text:q.text,options:q.options,answer:q.answer,explain:q.explain,style,...(q.stem?{stem:q.stem}:{}),...(q.src?{src:q.src}:{})}));
    else Q.push({chapter_id:ch,kind:'mcq',style,text:q.text,options:q.options,answer:q.answer,explain:q.explain,board_tags:q.src?[q.src]:[],...(q.stem?{stem:q.stem,grp_key:'ff'+tag+(gk[ch+q.stem]=gk[ch+q.stem]||++g)}:{})}); });
  for(let i=0;i<W.length;i+=100){ const r=await A('admin_wq_save',{p_rows:W.slice(i,i+100)}); R.dup+=r.dup; R.own+=r.added; }
  for(let i=0;i<Q.length;i+=200){ const r=await A('admin_import',{p_status:'draft',p_rows:Q.slice(i,i+200)}); R.mcq+=r.added; }
  if(Q.length){ CH=null; await chapters(); badges(); } setWR(await A('admin_paper_list')); return R; }
const keepMsg=R=>[R.own?toBn(R.own)+'টি প্রশ্ন ভান্ডারে রাখা হয়েছে':'',R.mcq?toBn(R.mcq)+'টি বহুনির্বাচনি প্রশ্নব্যাংকে খসড়া হিসেবে গেছে (অনুমোদন দিলে কাজে লাগবে)':'',R.dup?toBn(R.dup)+'টি আগে থেকেই ছিল':'',R.no?toBn(R.no)+'টির অধ্যায় চেনা যায়নি, তাই রাখা হয়নি':''].filter(Boolean).join('; ')+'।';
async function paperFrom(J,def){
  const last=store.get('bc_phead',{}), parts=[], gm={}; let g=0; const wm=J.wr.reduce((a,q)=>a+q.marks,0), many=new Set(J.mcq.map(q=>q.ch||def)).size>1;
  if(J.cq.length) parts.push({k:'cq',title:'সৃজনশীল প্রশ্ন',time:bnMin(Math.ceil(J.cq.length*21/5)*5),marks:toBn(J.cq.length*10),note:cqNote(J.cq.length,J.cq.length,[]),secs:[{t:'',items:J.cq.map(q=>({k:'cq',ch:q.ch||def,tags:q.src?[q.src]:[],stem:q.stem,m:[1,2,3,4],p:q.p.map((t,i)=>({t,a:q.a[i]}))}))}]});
  if(J.wr.length) parts.push({k:'wr',title:'লিখিত প্রশ্ন',time:bnMin(Math.ceil(wm*1.8/5)*5),marks:toBn(wm),note:'ডান পাশের সংখ্যা প্রশ্নের পূর্ণমান জ্ঞাপক।',secs:[{t:'',items:J.wr.map(q=>({k:'wr',slot:'',m:q.marks,alts:[{t:q.text,a:q.answer,...(q.list.length?{list:q.list.map((x,i)=>({q:x,a:q.answers[i]||''}))}:{})}]}))}]});
  if(J.mcq.length) parts.push({k:'mcq',title:'বহুনির্বাচনি প্রশ্ন',time:bnMin(J.mcq.length),marks:toBn(J.mcq.length),note:'সঠিক উত্তরের বৃত্তটি কালো কালির বলপয়েন্ট কলম দিয়ে সম্পূর্ণ ভরাট করো। প্রতিটি প্রশ্নের মান ১।',secs:[{t:'',items:J.mcq.map(q=>{ const x=mkMcq({id:null,chapter_id:q.ch||def,style:isMulti(q.text)?'multi':'general',text:q.text,options:q.options,answer:q.answer,explain:q.explain,board_tags:q.src?[q.src]:[]},null,many); delete x.qid; if(x.st!=='multi') x.st='own'; if(q.stem){ x.stem=q.stem; x.grp=gm[q.stem]=gm[q.stem]||'f'+(++g); } return x; })}]});
  const min=J.mcq.length+Math.ceil(J.cq.length*21/5)*5+Math.ceil(wm*1.8/5)*5, exam='ক্লাস টেস্ট', chs=[...new Set([...J.cq,...J.mcq].map(q=>q.ch||def).filter(Boolean))], subject=J.title||(chs.length&&chs.length<3?'বাংলা: '+chs.map(nmOf).join(' ও '):'বাংলা');
  const data={v:1,cfg:{mode:'pick',pick:chs,chs:chs.filter(c=>!c.startsWith(TPX))},head:{inst:last.inst||'কলারোয়া সরকারি কলেজ, কলারোয়া, সাতক্ষীরা',exam,cls:last.cls||'একাদশ শ্রেণি',subject,code:'',date:'',time:bnMin(min),marks:toBn(J.mcq.length+J.cq.length*10+wm)},join:parts.length>1?1:0,parts,opt:{font:'serif',size:11,cols:J.cq.length>2?2:1,mcols:2,tags:0,sets:1},omr:{digits:3,per:1}};
  return (await A('admin_paper_save',{p:{title:exam+' — '+subject,data}})).id; }

async function viewFromFile(){
  loading(); let PR=[]; try{ const [,r,p]=await Promise.all([chapters(),A('admin_paper_list'),A('admin_prompts',{})]); setWR(r); PR=p||[]; }catch(e){ return pfail(e); }
  const S={mode:'new',mcq:0,multi:0,cq:2,wr:0,note:'',k0:'',k1:'',k2:'',k3:'',qm:'',chs:[],fact:1,samp:1,file:0,src:'',pcq:1,pmcq:0,...store.get('bc_ff2',{})}; S.chs=S.chs.filter(id=>id.startsWith(TPX)||CH.some(c=>c.id===id)); let J=null, ref='', busy=0;
  const keepS=()=>store.set('bc_ff2',S);
  function draw(){
    const N=S.mode==='new', n=(k,l)=>`<div><label class="f">${l}</label><input class="in" inputmode="numeric" data-n="${k}" value="${toBn(S[k])}"></div>`, tx=(k,l,ph)=>`<label class="f">${l}</label><input class="in" data-t="${k}" value="${esc(S[k])}" placeholder="${esc(ph)}">`, cb=(k,l)=>`<label class="cbx"><input type="checkbox" data-c="${k}" ${S[k]?'checked':''}><span>${l}</span></label>`;
    const lit=CH.filter(c=>c.paper===1), gr=CH.filter(c=>c.paper===2), chip=l=>l.map(([id,t])=>`<button class="chip ${S.chs.includes(id)?'on':''}" data-ch="${esc(id)}">${esc(t)}</button>`).join('');
    const own=[...new Set([...topics(),...S.chs.filter(x=>x.startsWith(TPX))])], pastN=S.chs.reduce((a,id)=>a+cqP(id),0);
    $v.innerHTML=`<a href="#/papers">← প্রশ্নপত্র</a><h2 class="h2">নিজের নির্দেশে প্রশ্ন</h2>${chipsHTML('fm',[['new','🪄 নতুন প্রশ্ন বানান'],['past','📥 বিগত সালের প্রশ্ন তুলুন']],S.mode)}
    <p class="small muted">${N?'যেভাবে পড়িয়েছেন, সেভাবে প্রশ্ন চাইলে এখানে লিখুন। প্যানেল আপনার কথার সঙ্গে অধ্যায়ের তথ্য ও বিগত প্রশ্নের নমুনা জুড়ে Claude-এর জন্য পুরো নির্দেশনা বানিয়ে দেবে।':'বোর্ড বা কলেজের পুরোনো প্রশ্নপত্রের ছবি বা PDF থেকে প্রশ্ন তুলে ভান্ডারে রাখুন। পরে সেগুলো দিয়ে প্রশ্নপত্র বানানো যাবে, আর নতুন প্রশ্ন বানানোর নমুনা হিসেবেও কাজে লাগবে।'}</p>
    ${N?`<div class="card"><h3 style="margin-top:0">১. কোন অধ্যায় বা বিষয়</h3><div class="chips">${chip(lit.map(c=>[c.id,c.name]))}</div><details ${gr.some(c=>S.chs.includes(c.id))?'open':''}><summary>ব্যাকরণ</summary><div class="chips">${chip(gr.map(c=>[c.id,c.name]))}</div></details><div class="pgr">নিজের বিষয়</div><div class="chips">${chip(own.map(t=>[t,t.slice(2)]))}</div><div class="row" style="flex-wrap:nowrap;margin-top:6px"><input class="in" id="fnt" maxlength="38" placeholder="যেমন: হৈমন্তী"><button class="btn" id="fna" style="flex:none">+ যোগ</button></div></div>
    <div class="card"><h3 style="margin-top:0">২. কয়টি</h3><div class="grid4">${n('cq','সৃজনশীল')}${n('mcq','বহুনির্বাচনি')}${n('multi','এর মধ্যে বহুপদী')}${n('wr','লিখিত')}</div></div>
    <div class="card"><h3 style="margin-top:0">৩. কেমন প্রশ্ন চান</h3><textarea class="in" data-t="note" style="min-height:120px" placeholder="যেমন: ‘বিলাসী’ পড়াতে গিয়ে জাতপাত আর মৃত্যুঞ্জয়ের ভালোবাসার ওপর জোর দিয়েছি। উদ্দীপক হবে আজকের গ্রামের ঘটনা, ছোট, ৫–৬ বাক্যের।">${esc(S.note)}</textarea>
      <details ${S.k0||S.k1||S.k2||S.k3||S.qm?'open':''}><summary>ক, খ, গ, ঘ আলাদা করে বলতে চাইলে</summary>${tx('k0','ক প্রশ্ন','যেমন: লেখক-পরিচিতি বা শব্দার্থ থেকে')}${tx('k1','খ প্রশ্ন','যেমন: একটি উদ্ধৃতির ব্যাখ্যা')}${tx('k2','গ প্রশ্ন','যেমন: উদ্দীপকের চরিত্রের সঙ্গে সাদৃশ্য')}${tx('k3','ঘ প্রশ্ন','যেমন: একটি মন্তব্য দিয়ে যথার্থতা বিচার')}${tx('qm','বহুনির্বাচনি','যেমন: মূলভাব ও চরিত্র থেকে, সরাসরি তথ্য কম')}</details>
      <div class="row" style="margin-top:12px">${PR.length?`<select class="in" id="fps" style="flex:1;min-width:150px"><option value="">জমা রাখা নির্দেশ…</option>${PR.map((p,i)=>`<option value="${i}">${esc(p.name)}</option>`).join('')}</select>`:''}<button class="btn sm" id="fpk">💾 এই নির্দেশ জমা রাখুন</button>${PR.length?'<button class="btn sm" id="fpd">🗑</button>':''}</div></div>
    <div class="card"><h3 style="margin-top:0">৪. কীসের ভিত্তিতে</h3>${cb('fact','অ্যাপে থাকা অধ্যায়ের তথ্য (শিখি ও প্রশ্নব্যাংক) জুড়ে দাও')}${cb('samp',`ভান্ডারের বিগত প্রশ্নের নমুনা জুড়ে দাও <span class="small muted">(বাছা অধ্যায়ে আছে ${toBn(pastN)}টি)</span>`)}${cb('file','আমি সঙ্গে নিজের ফাইল (নোট, PDF, ছবি) দেব')}</div>`
    :`<div class="card"><h3 style="margin-top:0">১. কী তুলবেন</h3>${tx('src','কোন পরীক্ষার প্রশ্ন','যেমন: যশোর বোর্ড ২০২৪ (ফাইলে লেখা থাকলে ফাঁকা রাখুন)')}<div style="height:8px"></div>${cb('pcq','সৃজনশীল প্রশ্ন')}${cb('pmcq','বহুনির্বাচনি প্রশ্ন')}</div>`}
    <div class="card"><h3 style="margin-top:0">${N?'৫':'২'}. Claude-কে দিন</h3><p style="margin-top:0">${N?`নির্দেশনা কপি করে Claude-এর চ্যাটে পেস্ট করুন।${S.file?' সঙ্গে আপনার ফাইলটি যুক্ত করবেন।':''}`:'Claude-এর চ্যাটে প্রশ্নপত্রের ছবি বা PDF যুক্ত করুন, তারপর এই নির্দেশনা পেস্ট করে পাঠান।'} এই প্রজেক্টের চ্যাটেও দিতে পারেন, ফ্রি প্ল্যানেও চলে।</p><div class="row"><button class="btn primary" id="fcp">📋 নির্দেশনা কপি করুন</button><a class="btn" href="https://claude.ai/new" target="_blank" rel="noopener">Claude খুলুন ↗</a></div><details style="margin-top:8px" id="fpd2"><summary class="small">নির্দেশনাটি দেখুন</summary><div class="model" id="fpr" style="font-size:13px"></div></details></div>
    <div class="card"><h3 style="margin-top:0">${N?'৬':'৩'}. উত্তর এখানে পেস্ট করুন</h3><textarea class="in" id="ftx" style="min-height:140px;font-size:14px" placeholder="Claude-এর দেওয়া পুরো লেখাটি এখানে পেস্ট করুন। কয়েক ভাগে দিলে একটির পর একটি পেস্ট করা যায়।"></textarea><label class="f">অথবা ফাইল দিন (.json / .txt)</label><input type="file" class="in" id="ffi" accept=".json,.txt,application/json,text/plain"><div id="fin" style="margin-top:8px"></div></div>
    <div class="card" id="fsv" hidden><div id="fdc"></div>${N?`<label class="cbx"><input type="checkbox" id="fsb" checked>প্রশ্নগুলো ভান্ডারেও রাখুন</label><button class="btn primary" id="fgo" style="width:100%;margin-top:10px;min-height:50px">প্রশ্নপত্র তৈরি করুন</button>`:`<button class="btn primary" id="fkp" style="width:100%;min-height:50px">ভান্ডারে রাখুন</button><button class="btn" id="fgo" style="width:100%;margin-top:8px">ভান্ডারে রেখে এগুলো দিয়ে প্রশ্নপত্রও বানান</button>`}<div id="frs" style="margin-top:10px"></div></div>`;
    bind(); pr(); }
  const text=()=>S.mode==='new'?filePrompt(S,ref):pastPrompt(S); const pr=()=>{ keepS(); if($('fpr')) $('fpr').textContent=text(); };
  async function mkRef(){ if(S.mode!=='new'||!(S.fact||S.samp)||!S.chs.length){ ref=''; return; } const my=++busy; const r=await refText(S); if(my===busy){ ref=r; pr(); } }
  const redraw=()=>{ const y=window.scrollY, t=$('ftx')?$('ftx').value:''; draw(); if(t){ $('ftx').value=t; parse(); } window.scrollTo(0,y); };
  const parse=()=>{ const t=$('ftx').value; J=null; $('fsv').hidden=true; if(!t.trim()){ $('fin').innerHTML=''; return; } try{ J=readPaperJson(t); $('fsv').hidden=false; const by={}; let no=0; [...J.cq,...J.mcq].forEach(q=>{ if(q.ch) by[q.ch]=(by[q.ch]||0)+1; else no++; });
      $('fin').innerHTML=`<div class="info">পাওয়া গেছে: ${[J.mcq.length?'বহুনির্বাচনি '+toBn(J.mcq.length)+'টি':'',J.cq.length?'সৃজনশীল '+toBn(J.cq.length)+'টি':'',J.wr.length?'লিখিত '+toBn(J.wr.length)+'টি':''].filter(Boolean).join(', ')}${Object.keys(by).length?'<br><span class="small">'+Object.entries(by).map(([k,v])=>esc(nmOf(k))+' '+toBn(v)).join(', ')+'</span>':''}</div>${J.bad.length?`<div class="note" style="margin-top:6px">বাদ গেছে: ${J.bad.map(esc).join('; ')}</div>`:''}`;
      const d=S.mode==='new'&&S.chs.length===1?S.chs[0]:''; $('fdc').innerHTML=no?`<label class="f" style="margin-top:0">${toBn(no)}টি প্রশ্নে অধ্যায় লেখা নেই — কোন অধ্যায়ের?</label>${chSel(d).replace('data-f="ch"','id="fch"')}`:''; }catch(e){ $('fin').innerHTML=`<div class="note">${esc(e.message)}</div>`; } };
  function bind(){
    $v.onchange=null; $v.onclick=e=>{ const c=e.target.closest('[data-ch]'); if(!c||!$('ftx')) return; const id=c.dataset.ch; S.chs=S.chs.includes(id)?S.chs.filter(x=>x!==id):[...S.chs,id]; ref=''; redraw(); mkRef(); };
    chipBind('fm',v=>{ S.mode=v; draw(); mkRef(); });
    $v.querySelectorAll('[data-n]').forEach(i=>i.oninput=()=>{ S[i.dataset.n]=Math.min(60,num(i.value)); pr(); }); $v.querySelectorAll('[data-t]').forEach(i=>i.oninput=()=>{ S[i.dataset.t]=i.value.trim(); pr(); });
    $v.querySelectorAll('[data-c]').forEach(i=>i.onchange=()=>{ S[i.dataset.c]=i.checked?1:0; keepS(); redraw(); mkRef(); });
    if($('fna')) $('fna').onclick=()=>{ const t=$('fnt').value.trim(); if(!t) return; const c=CH.find(x=>x.name===t), id=c?c.id:TPX+t; if(!S.chs.includes(id)) S.chs.push(id); redraw(); mkRef(); };
    if($('fps')) $('fps').onchange=()=>{ const p=PR[+$('fps').value]; if(!p) return; ['note','k0','k1','k2','k3','qm'].forEach(k=>S[k]=p[k]||''); redraw(); toast('নির্দেশ বসানো হয়েছে','ok'); };
    if($('fpk')) $('fpk').onclick=()=>{ if(!(S.note||S.k0||S.k1||S.k2||S.k3||S.qm)) return toast('আগে নির্দেশ লিখুন','err'); const w=sheet('নির্দেশ জমা রাখুন',`<label class="f">একটি নাম দিন</label><input class="in" data-f="nm" maxlength="60" placeholder="যেমন: চরিত্রভিত্তিক সৃজনশীল"><button class="btn primary" data-ok style="width:100%;margin-top:12px">রাখুন</button>`); w.querySelector('[data-ok]').onclick=async()=>{ const nm=w.querySelector('[data-f]').value.trim(); if(!nm) return toast('নাম দিন','err'); PR=[...PR.filter(p=>p.name!==nm),{name:nm,note:S.note,k0:S.k0,k1:S.k1,k2:S.k2,k3:S.k3,qm:S.qm}]; try{ await A('admin_prompts',{p:PR}); w.remove(); toast('জমা রাখা হয়েছে','ok'); redraw(); }catch(e){ perr(e); } }; };
    if($('fpd')) $('fpd').onclick=async()=>{ const i=$('fps').value; const sel=i!==''?PR[+i]:PR.find(p=>p.note===S.note&&p.k2===S.k2); if(!sel) return toast('আগে তালিকা থেকে একটি বাছুন','err'); if(!await confirmBox('নির্দেশটি মুছবেন?',sel.name,'মুছুন','না',true)) return; PR=PR.filter(p=>p!==sel); try{ await A('admin_prompts',{p:PR}); redraw(); }catch(e){ perr(e); } };
    $('fcp').onclick=async()=>{ if(S.mode==='new'){ if(!S.mcq&&!S.cq&&!S.wr) return toast('অন্তত এক ধরনের প্রশ্নের সংখ্যা দিন','err'); if(!S.chs.length&&!S.note&&!S.file) return toast('অধ্যায় বাছুন অথবা নির্দেশ লিখুন','err'); if(!ref&&S.chs.length&&(S.fact||S.samp)){ const b=$('fcp'), o=b.innerHTML; b.innerHTML='<span class="spin"></span> তথ্য জোড়া হচ্ছে…'; try{ ref=await refText(S); }catch(e){} b.innerHTML=o; pr(); } } else if(!S.pcq&&!S.pmcq) return toast('কী তুলবেন, বাছুন','err'); copy(text()); };
    $('ftx').oninput=parse; $('ffi').onchange=e=>{ const f=e.target.files[0]; if(!f) return; const r=new FileReader(); r.onload=()=>{ $('ftx').value=r.result; parse(); }; r.readAsText(f,'utf-8'); };
    const def=()=>$('fch')&&$('fch').value||null;
    if($('fkp')) $('fkp').onclick=async()=>{ const b=$('fkp'); b.disabled=true; try{ const R=await keepAll(J,def()); $('frs').innerHTML=`<div class="info">✅ ${keepMsg(R)}</div>`; }catch(e){ perr(e); } b.disabled=false; };
    $('fgo').onclick=async()=>{ const b=$('fgo'); b.disabled=true; try{ if(S.mode==='past'||$('fsb').checked){ const R=await keepAll(J,def()); if(R.own||R.mcq) toast(keepMsg(R),'ok'); } location.hash='#/paper/'+await paperFrom(J,def()); }catch(e){ b.disabled=false; perr(e); } };
  }
  draw(); mkRef();
}
