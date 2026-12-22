/* বাংলা চর্চা — শিক্ষক প্যানেল · admin-fromfile.js
   নিজের ফাইল থেকে প্রশ্নপত্র: প্যানেল নির্দেশনা লিখে দেয় → Claude-এ ফাইলসহ দিন → উত্তর এখানে পেস্ট করুন
   (প্যানেলের ভেতরে কোনো AI নেই; কোনো চাবি বা খরচ লাগে না) */
'use strict';
function filePrompt(o){
  const want=[]; if(o.mcq) want.push(`- "mcq": ${o.mcq}টি বহুনির্বাচনি প্রশ্ন${o.multi?` (এর মধ্যে প্রায় ${o.multi}টি বহুপদী: i, ii, iii)`:''}। প্রতিটিতে ৪টি বিকল্প, একটিই নিশ্চিত সঠিক উত্তর।`); if(o.cq) want.push(`- "cq": ${o.cq}টি সৃজনশীল প্রশ্ন। প্রতিটিতে নতুন উদ্দীপক আর ৪টি প্রশ্ন: ক জ্ঞান (১), খ অনুধাবন (২), গ প্রয়োগ (৩), ঘ উচ্চতর দক্ষতা (৪)।`); if(o.wr) want.push(`- "wr": ${o.wr}টি লিখিত প্রশ্ন (ব্যাকরণ বা রচনামূলক), মানসহ।`);
  return `সঙ্গে দেওয়া ফাইলটি ভালো করে পড়ো। শুধু এই ফাইলের তথ্যের ভিত্তিতে উচ্চমাধ্যমিক শ্রেণির বাংলা পরীক্ষার প্রশ্ন বানাও।${o.note?'\nবিশেষ নির্দেশ: '+o.note:''}

যা চাই:
${want.join('\n')}

নিয়ম:
- ফাইলে নেই এমন তথ্য দেবে না। নিশ্চিত না হলে প্রশ্নটি বাদ দাও।
- ফাইলের বাক্য হুবহু না তুলে নিজের ভাষায় প্রশ্ন লেখো; পাঠের উদ্ধৃতি লাগলে ছোট রাখো।
- ভাষা প্রমিত বাংলা, শিক্ষার্থীকে “তুমি” সম্বোধন।
- "answer"-এ সঠিক বিকল্পটি হুবহু লিখবে (ক/খ/গ/ঘ নয়)।
- উত্তরে শুধু নিচের গঠনের একটি JSON দেবে, একটি কোড ব্লকে। আগে-পরে আর কিছু লিখবে না।
- লেখার ভেতরে সোজা ডবল কোটেশন (") ব্যবহার করবে না, ‘ ’ ব্যবহার করবে।

{
  "type": "paper",
  "title": "পরীক্ষার বিষয়",
  "mcq": [ {"stem": "", "text": "প্রশ্ন?", "options": ["…","…","…","…"], "answer": "…", "explain": "এক লাইনের কারণ"} ],
  "cq":  [ {"stem": "উদ্দীপক", "p": ["ক প্রশ্ন","খ প্রশ্ন","গ প্রশ্ন","ঘ প্রশ্ন"], "a": ["উত্তর","সংকেত","সংকেত","সংকেত"]} ],
  "wr":  [ {"text": "প্রশ্ন", "marks": 5, "list": [], "answers": [], "answer": "উত্তর বা সংকেত"} ]
}

উদ্দীপকভিত্তিক বহুনির্বাচনিতে একই উদ্দীপকের সব প্রশ্নে "stem" হুবহু একই থাকবে; অন্য প্রশ্নে "stem" ফাঁকা। "list"-এ শব্দ বা বাক্যের তালিকা (যেমন ৮টি শব্দ) আর "answers"-এ একই ক্রমে উত্তর দেবে; তালিকা না লাগলে দুটোই ফাঁকা।${['mcq','cq','wr'].filter(k=>!o[k]).map(k=>` "${k}" ফাঁকা তালিকা [] রাখবে।`).join('')}`;
}
function readPaperJson(txt){
  let s=String(txt||'').replace(/^\uFEFF/,''); const a=s.indexOf('{'), b=s.lastIndexOf('}'); if(a<0||b<a) throw new Error('লেখার মধ্যে { … } অংশটি পাওয়া যায়নি। Claude-এর পুরো উত্তরটি কপি করেছেন কি না দেখুন।');
  s=s.slice(a,b+1); let j; try{ j=JSON.parse(s); }catch(e){ try{ j=JSON.parse(s.replace(/,\s*([}\]])/g,'$1').replace(/[\u0000-\u001f]+/g,' ')); }catch(e2){ throw new Error('লেখাটি অসম্পূর্ণ বা ভাঙা। Claude-কে বলুন: “পুরো JSON আবার দাও”, তারপর সেটি পেস্ট করুন।'); } }
  const T=x=>String(x==null?'':x).trim(), bad=[]; const mcq=[],cq=[],wr=[];
  (Array.isArray(j.mcq)?j.mcq:[]).forEach((q,i)=>{ const o=(q.options||[]).map(T).filter(Boolean); let an=T(q.answer); if(!o.includes(an)){ const k=KKG.indexOf(an.replace(/[().।\s]/g,'')); if(k>=0&&o[k]) an=o[k]; } if(!T(q.text)||o.length<2||!o.includes(an)||new Set(o).size!==o.length) return bad.push('বহুনির্বাচনি '+toBn(i+1)+' (বিকল্প বা সঠিক উত্তর মেলেনি)'); mcq.push({stem:T(q.stem),text:T(q.text),options:o,answer:an,explain:T(q.explain)}); });
  (Array.isArray(j.cq)?j.cq:[]).forEach((q,i)=>{ const p=(q.p||[]).map(T); if(!T(q.stem)||p.filter(Boolean).length<4) return bad.push('সৃজনশীল '+toBn(i+1)+' (উদ্দীপক বা চারটি প্রশ্ন নেই)'); cq.push({stem:T(q.stem),p:p.slice(0,4),a:[0,1,2,3].map(k=>T((q.a||[])[k]))}); });
  (Array.isArray(j.wr)?j.wr:[]).forEach((q,i)=>{ if(!T(q.text)) return bad.push('লিখিত '+toBn(i+1)); wr.push({text:T(q.text),marks:+q.marks||5,list:(q.list||[]).map(T).filter(Boolean),answers:(q.answers||[]).map(T),answer:T(q.answer)}); });
  if(!mcq.length&&!cq.length&&!wr.length) throw new Error('কোনো ব্যবহারযোগ্য প্রশ্ন পাওয়া যায়নি।');
  return {title:T(j.title),mcq,cq,wr,bad};
}
async function viewFromFile(){
  loading(); try{ await chapters(); }catch(e){ return pfail(e); }
  const S=store.get('bc_ff',{mcq:20,multi:4,cq:2,wr:0,note:''}); let J=null;
  const n=(k,l)=>`<div><label class="f">${l}</label><input class="in" inputmode="numeric" data-n="${k}" value="${toBn(S[k])}"></div>`;
  $v.innerHTML=`<a href="#/papers">← প্রশ্নপত্র</a><h2 class="h2">ফাইল থেকে প্রশ্নপত্র</h2>
  <p class="small muted">আপনার নোট, বইয়ের পাতা বা পুরোনো প্রশ্নের ফাইল (PDF, ছবি, Word) থেকে Claude-এর সাহায্যে প্রশ্ন বানানোর পথ। ফ্রি প্ল্যানেও চলে।</p>
  <div class="card"><h3 style="margin-top:0">১. কী চান</h3><div class="grid4">${n('mcq','বহুনির্বাচনি')}${n('multi','এর মধ্যে বহুপদী')}${n('cq','সৃজনশীল')}${n('wr','লিখিত')}</div><label class="f">বিশেষ নির্দেশ (থাকলে)</label><input class="in" id="fnote" value="${esc(S.note)}" placeholder="যেমন: শুধু লেখক-পরিচিতি থেকে, একটু কঠিন"></div>
  <div class="card"><h3 style="margin-top:0">২. Claude-কে দিন</h3><p>নির্দেশনাটি কপি করুন। তারপর Claude-এর চ্যাটে আপনার ফাইল যুক্ত করে এই লেখা পেস্ট করে পাঠান।</p><div class="row"><button class="btn primary" id="fcp">📋 নির্দেশনা কপি করুন</button><a class="btn" href="https://claude.ai/new" target="_blank" rel="noopener">Claude খুলুন ↗</a></div><details style="margin-top:8px"><summary class="small">নির্দেশনাটি দেখুন</summary><div class="model" id="fpr" style="font-size:13px"></div></details></div>
  <div class="card"><h3 style="margin-top:0">৩. উত্তর এখানে পেস্ট করুন</h3><textarea class="in" id="ftx" style="min-height:140px;font-size:14px" placeholder="Claude-এর দেওয়া পুরো লেখাটি এখানে পেস্ট করুন"></textarea><label class="f">অথবা ফাইল দিন (.json / .txt)</label><input type="file" class="in" id="ffi" accept=".json,.txt,application/json,text/plain"><div id="fin" style="margin-top:8px"></div></div>
  <div class="card" id="fsv" hidden><label class="cbx"><input type="checkbox" id="fsb" checked>প্রশ্নগুলো ভান্ডারেও রাখুন (বহুনির্বাচনি খসড়া হিসেবে)</label><label class="f">কোন অধ্যায়ের</label><select class="in" id="fch"><option value="">— অধ্যায় ছাড়া (শুধু এই প্রশ্নপত্রে) —</option>${CH.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select><button class="btn primary" id="fgo" style="width:100%;margin-top:14px;min-height:50px">প্রশ্নপত্র তৈরি করুন</button></div>`;
  const pr=()=>{ store.set('bc_ff',S); $('fpr').textContent=filePrompt(S); }; pr();
  $v.onchange=null; $v.onclick=null; $v.querySelectorAll('[data-n]').forEach(i=>i.oninput=()=>{ S[i.dataset.n]=Math.min(60,num(i.value)); pr(); }); $('fnote').oninput=()=>{ S.note=$('fnote').value.trim(); pr(); };
  $('fcp').onclick=()=>{ if(!S.mcq&&!S.cq&&!S.wr) return toast('অন্তত এক ধরনের প্রশ্নের সংখ্যা দিন','err'); copy(filePrompt(S)); };
  const parse=()=>{ const t=$('ftx').value; J=null; $('fsv').hidden=true; if(!t.trim()){ $('fin').innerHTML=''; return; } try{ J=readPaperJson(t); $('fsv').hidden=false; $('fin').innerHTML=`<div class="info">পাওয়া গেছে: ${[J.mcq.length?'বহুনির্বাচনি '+toBn(J.mcq.length)+'টি':'',J.cq.length?'সৃজনশীল '+toBn(J.cq.length)+'টি':'',J.wr.length?'লিখিত '+toBn(J.wr.length)+'টি':''].filter(Boolean).join(', ')}</div>${J.bad.length?`<div class="note" style="margin-top:6px">বাদ গেছে: ${J.bad.map(esc).join('; ')}</div>`:''}`; }catch(e){ $('fin').innerHTML=`<div class="note">${esc(e.message)}</div>`; } };
  $('ftx').oninput=parse; $('ffi').onchange=e=>{ const f=e.target.files[0]; if(!f) return; const r=new FileReader(); r.onload=()=>{ $('ftx').value=r.result; parse(); }; r.readAsText(f,'utf-8'); };
  $('fgo').onclick=async()=>{ const b=$('fgo'); b.disabled=true; const ch=$('fch').value||null, last=store.get('bc_phead',{}); const parts=[]; let g=0; const gm={};
    if(J.cq.length) parts.push({k:'cq',title:'সৃজনশীল প্রশ্ন',time:bnMin(Math.ceil(J.cq.length*21/5)*5),marks:toBn(J.cq.length*10),note:cqNote(J.cq.length,J.cq.length,[]),secs:[{t:'',items:J.cq.map(q=>({k:'cq',ch,stem:q.stem,m:[1,2,3,4],p:q.p.map((t,i)=>({t,a:q.a[i]}))}))}]});
    if(J.wr.length) parts.push({k:'wr',title:'লিখিত প্রশ্ন',time:bnMin(Math.ceil(J.wr.reduce((a,q)=>a+q.marks,0)*1.8/5)*5),marks:toBn(J.wr.reduce((a,q)=>a+q.marks,0)),note:'ডান পাশের সংখ্যা প্রশ্নের পূর্ণমান জ্ঞাপক।',secs:[{t:'',items:J.wr.map(q=>({k:'wr',slot:'',m:q.marks,alts:[{t:q.text,a:q.answer,...(q.list.length?{list:q.list.map((x,i)=>({q:x,a:q.answers[i]||''}))}:{})}]}))}]});
    if(J.mcq.length) parts.push({k:'mcq',title:'বহুনির্বাচনি প্রশ্ন',time:bnMin(J.mcq.length),marks:toBn(J.mcq.length),note:'সঠিক উত্তরের বৃত্তটি কালো কালির বলপয়েন্ট কলম দিয়ে সম্পূর্ণ ভরাট করো। প্রতিটি প্রশ্নের মান ১।',secs:[{t:'',items:J.mcq.map(q=>{ const x=mkMcq({id:null,chapter_id:ch,style:/(^|\n)\s*i[.)]/.test(q.text)?'multi':'general',text:q.text,options:q.options,answer:q.answer,explain:q.explain}); delete x.qid; x.st=x.st==='multi'?'multi':'own'; if(q.stem){ x.stem=q.stem; x.grp=gm[q.stem]=gm[q.stem]||'f'+(++g); } return x; })}]});
    const tot=J.mcq.length+J.cq.length*10+J.wr.reduce((a,q)=>a+q.marks,0), min=J.mcq.length+Math.ceil(J.cq.length*21/5)*5+Math.ceil(J.wr.reduce((a,q)=>a+q.marks,0)*1.8/5)*5, exam='ক্লাস টেস্ট', subject=J.title||'বাংলা';
    const data={v:1,cfg:{chs:CH.map(c=>c.id)},head:{inst:last.inst||'কলারোয়া সরকারি কলেজ, কলারোয়া, সাতক্ষীরা',exam,cls:last.cls||'একাদশ শ্রেণি',subject,code:'',date:'',time:bnMin(min),marks:toBn(tot)},join:parts.length>1?1:0,parts,opt:{font:'serif',size:11,cols:1,mcols:2,tags:0,sets:1},omr:{digits:3,per:1}};
    try{ if(ch&&$('fsb').checked){ if(J.cq.length) await A('admin_wq_save',{p_rows:J.cq.map(q=>({kind:'cq',chapter_id:ch,body:{stem:q.stem,p:q.p,a:q.a}}))});
        if(J.mcq.length){ await A('admin_import',{p_status:'draft',p_rows:J.mcq.map(q=>({chapter_id:ch,kind:'mcq',style:q.stem?'stim':/(^|\n)\s*i[.)]/.test(q.text)?'multi':'general',text:q.text,options:q.options,answer:q.answer,explain:q.explain,board_tags:[],...(q.stem?{stem:q.stem,grp_key:'ff'+Date.now().toString(36)+gm[q.stem]}:{})}))}); CH=null; badges(); } }
      const r=await A('admin_paper_save',{p:{title:exam+' — '+subject,data}}); location.hash='#/paper/'+r.id; }catch(e){ b.disabled=false; perr(e); } };
}
