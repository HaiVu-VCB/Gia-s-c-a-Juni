/* Gia sư của Juni – static app. All results are kept on this device (localStorage). */
{
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const st={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}try{window.JUNI_CLOUD&&window.JUNI_CLOUD.touch(k)}catch(e){}}};
const {SUBJ,ORDER,byCode}=window.JUNI;

/* ---------- dates (Vietnam time) ---------- */
/* special review set mode: ?set=NAME loads data/sets/NAME.json as practice (no money), stored separately */
const SETNAME=(new URLSearchParams(location.search).get("set")||"").toLowerCase().replace(/[^a-z0-9-]/g,"");
if(SETNAME){const g0=st.get,s0=st.set,ns=k=>/^juni-(lang|subj|tab)$/.test(k)||!k.startsWith("juni-")?k:"juni-set-"+SETNAME+":"+k;st.get=(k,d)=>g0(ns(k),d);st.set=(k,v)=>s0(ns(k),v)}
const todayISO=()=>new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Ho_Chi_Minh",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
const toUTC=iso=>{const[y,m,d]=iso.split("-").map(Number);return Date.UTC(y,m-1,d)};
const addDays=(iso,n)=>new Date(toUTC(iso)+n*864e5).toISOString().slice(0,10);
const diffDays=(a,b)=>Math.round((toUTC(b)-toUTC(a))/864e5);
const fmtDate=(iso,o={weekday:"long",day:"numeric",month:"long"})=>new Date(toUTC(iso)).toLocaleDateString("en-GB",{...o,timeZone:"UTC"});
/* reward week = Sunday..Saturday (Mum pays on Sunday morning) */
const mondayOf=iso=>{const wd=new Date(toUTC(iso)).getUTCDay();return addDays(iso,-wd)};
const fmtMs=ms=>{const s=Math.round(ms/1000);return s<60?s+" s":Math.floor(s/60)+" min "+(s%60)+" s"};

/* ---------- state ---------- */
let subj=st.get("juni-subj","cs");if(!SUBJ[subj])subj="cs";
let tab=st.get("juni-tab","today");
let lang=st.get("juni-lang","English");
let SETS=[],POOL={},TODAY=null,REWARDS={vnd_per_point:100,examples:[2100,1800,1500,1200,900,600,300,0]};
// internal "points": 1 point = 100 đ. Level 1 = 500 đ, level 2 = 1.000 đ, level 3 = 2.000 đ; repeated questions earn half.
// v3 (chị, 11/12 tối): 1 main paper + up to 4 review papers a day; rewards for understanding, not quantity.
const MAXP=5,PAPER_N=15,WK_N=20,PRAC_MAX=0,PRAC_N=10,WKP=9;
let REW={day:10000,fix:2000,fixMax:40000,master:30000,masterMax:60000,weekly:25000,teach:15000,goal:15000,cap:250000},MUMPIN="";
async function mumOK(pin){if(!MUMPIN)return false;const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("juni-mum:"+String(pin).trim()));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")===MUMPIN}
function askMum(msg,cb){const pin=prompt(msg+"\n\nMum: enter your PIN");if(pin==null)return;mumOK(pin).then(ok=>ok?cb():alert("That PIN is not right."))}
const VND=n=>Math.round(n).toLocaleString("vi-VN")+" đ";
const isWeekend=d=>{const w=new Date(toUTC(d)).getUTCDay();return w===0||w===6};
const lvOf=(q,id)=>q.level||(id&&id.includes("-h")?3:q.options?1:2);
const allItems=r=>r?[...(r.items||[]),...((r.bonus||[]).filter(Boolean).flatMap(b=>b.items)),...(r.wk?r.wk.items:[])]:[];
const nPapers=()=>Math.min(MAXP,1+(TODAY.bonus||[]).length+(Object.keys(POOL).length>=PAPER_N?MAXP:0));
let P=0; // 0 = main paper, 1 = Bonus 1, 2 = Bonus 2
const PKEY=()=>"juni-paper-"+TODAY.date;
function CUR(){if(!P)return TODAY;if(P===WKP)return{date:TODAY.date,subjects:["This week's topics"],bank:true,weekly:true,pfx:"-wk"};const nb=(TODAY.bonus||[]).length;if(P<=nb)return{date:TODAY.date,subjects:TODAY.subjects,questions:TODAY.bonus[P-1]||[],hard:[],pfx:"-b"+P};return{date:TODAY.date,subjects:["Mixed revision"],bank:true,pfx:"-b"+P}}
/* papers after the new ones: mixed from questions Juni has already seen (mistakes first), 5 per level, answers shuffled, half money */
function bankIds(){const R=RES();const seen=new Set(Object.values(R).flatMap(allItems).map(x=>x.id));return Object.keys(POOL).filter(id=>seen.has(id))}
function weeklyPaper(){
  const R=RES(),mon=addDays(TODAY.date,-6),W=WRONG();
  const ids=[...new Set(Object.keys(R).filter(d=>d>=mon&&d<=TODAY.date).flatMap(d=>allItems(R[d])).map(x=>x.id))].filter(id=>POOL[id]);
  const wrong=new Set([...Object.keys(W),...Object.keys(R).filter(d=>d>=mon).flatMap(d=>allItems(R[d])).filter(x=>x.g<x.m).map(x=>x.id)]);
  const seed="wk"+TODAY.date;const prevWk=new Set(Object.keys(R).filter(d=>d>=mon&&d<TODAY.date&&R[d].wk).flatMap(d=>R[d].wk.items.map(x=>x.id)));const rnd=a=>a.map(id=>[hash(id+seed),id]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
  const fresh=a=>[...a.filter(id=>!prevWk.has(id)),...a.filter(id=>prevWk.has(id))];
  let pickIds=[...fresh(rnd(ids.filter(id=>wrong.has(id)))).slice(0,10),...fresh(rnd(ids.filter(id=>!wrong.has(id))))].slice(0,WK_N);
  if(pickIds.length<WK_N)pickIds=pickIds.concat(rnd(bankIds().filter(id=>!pickIds.includes(id))).slice(0,WK_N-pickIds.length));
  pickIds.sort((a,b)=>lvOf(POOL[a],a)-lvOf(POOL[b],b));
  return pickIds.map(id=>({id,rep:true,perm:POOL[id].options?shuffle(POOL[id].options.length,hash(id+seed)):null}));
}
function weeklyDone(d){const r=RES()[d];return!!(r&&r.wk)}
function weekTests(mon){const R=RES();return Object.keys(R).filter(d=>d>=mon&&d<=addDays(mon,6)&&R[d].wk).sort().map(d=>({d,w:R[d].wk}))}
function bankCount(){const n=bankIds().length;return n>=PAPER_N?MAXP:0}
function bankPaper(seed){
  const R=RES(),W=WRONG();const wrong=new Set([...Object.keys(W),...Object.values(R).flatMap(allItems).filter(x=>x.g<x.m).map(x=>x.id)]);
  const r0=R[TODAY.date];const used=new Set((r0?(r0.bonus||[]).filter(Boolean).flatMap(r=>r.items).filter(x=>x.rep):[]).map(x=>x.id));
  const ids=bankIds().filter(id=>!used.has(id));
  const rnd=a=>a.map(id=>[(id.slice(0,10)<TODAY.date?0:1e10)+hash(id+seed),id]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]); // older questions first
  const out=[];[1,2,3].forEach(lv=>{const c=ids.filter(id=>lvOf(POOL[id],id)===lv);const w=rnd(c.filter(id=>wrong.has(id))),o=rnd(c.filter(id=>!wrong.has(id)));out.push(...[...w,...o].slice(0,5))});
  if(out.length<PAPER_N){const rest=rnd(ids.filter(id=>!out.includes(id)));out.push(...rest.slice(0,PAPER_N-out.length))}
  out.sort((a,b)=>lvOf(POOL[a],a)-lvOf(POOL[b],b));
  return out.map(id=>({id,rep:true,perm:POOL[id].options?shuffle(POOL[id].options.length,hash(id+seed)):null}));
}
function curRes(R){R=R||RES();const r=R[TODAY.date];if(!P)return r;if(P===WKP)return r?r.wk:null;return r&&r.bonus?r.bonus[P-1]:null}
function setRes(R,obj){if(P===WKP){R[TODAY.date]=R[TODAY.date]||{items:[],score:0,max:0,reviewed:false,bonus:[]};R[TODAY.date].wk=obj;return}if(!P){const old=R[TODAY.date];if(old){["bonus","wk","practice"].forEach(k=>{if(old[k])obj[k]=old[k]})}R[TODAY.date]=obj}else{const r=R[TODAY.date];r.bonus=r.bonus||[];r.bonus[P-1]=obj}}
const RES=()=>st.get("juni-results",{});           // date -> {items:[{id,s,t,m,g,ms,rev}],score,max,pts,reviewed}
const WRONG=()=>st.get("juni-wrong",{});           // id -> {due,tries,from}
const exp=q=>lang==="English"?(q.explain_en||""):(q.explain_vi||q.explain_en||"");
const hash=s=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))|0;return Math.abs(h)};

/* ---------- navigation ---------- */
const TABS=["today","week","review","syllabus"];
function showTab(n){if(!TABS.includes(n))n="today";tab=n;st.set("juni-tab",n);TABS.forEach(t=>{$("t-"+t).setAttribute("aria-selected",t===n);$("p-"+t).hidden=t!==n});
  $("subjs").hidden=!(n==="review"||n==="syllabus");
  if(n==="week")drawWeek();if(n==="review")drawReview();if(n==="syllabus")drawSyl();if(n==="today")drawToday();window.scrollTo(0,0)}
TABS.forEach(t=>$("t-"+t).onclick=()=>showTab(t));
function drawSubjs(){$("subjs").innerHTML=ORDER.map(k=>`<button data-k="${k}" aria-pressed="${k===subj}">${esc(SUBJ[k].short)}</button>`).join("")}
$("subjs").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;subj=b.dataset.k;st.set("juni-subj",subj);drawSubjs();rTopic="";if(tab==="review")drawReview();if(tab==="syllabus")drawSyl()});

/* ---------- mastery: harder questions for strong topics ---------- */
function topicSessions(s,t){const R=RES();return Object.keys(R).sort().map(d=>{const xs=allItems(R[d]).filter(x=>x.s===s&&x.t===t&&!x.rev&&x.g!=null);if(!xs.length)return null;const g=xs.reduce((a,x)=>a+x.g,0),m=xs.reduce((a,x)=>a+x.m,0);return{d,p:g/m,g,m}}).filter(Boolean)}
function mastered(s,t,onDate){
  const ss=topicSessions(s,t).filter(x=>x.d<onDate);
  const last3=ss.slice(-3);
  if(last3.length===3&&last3.every(x=>x.p>0.9))return true;
  const mon=mondayOf(onDate);const wk=ss.filter(x=>x.d>=mon);const g=wk.reduce((a,x)=>a+x.g,0),m=wk.reduce((a,x)=>a+x.m,0);
  return m>=5&&g/m>0.8;
}

/* ---------- build today's paper ---------- */
function shuffle(n,seed){const a=[...Array(n).keys()];let h=seed||1;for(let i=n-1;i>0;i--){h=(h*1103515245+12345)&0x7fffffff;const j=h%(i+1);[a[i],a[j]]=[a[j],a[i]]}if(a.every((v,i)=>v===i)&&n>1)a.push(a.shift());return a}
function buildPaper(set){
  if(set.weekly)return weeklyPaper();
  if(set.bank)return bankPaper(TODAY.date+set.pfx);
  const used=new Set();const items=[];
  set.questions.forEach((q,i)=>{
    let id=set.date+(set.pfx||"")+"-q"+(i+1),hard=false;
    const k=byCode(q.subject);
    if(!set.pfx&&q.options&&mastered(k,q.topic,set.date)){
      const h=(set.hard||[]).map((x,j)=>({x,id:set.date+"-h"+(j+1)})).find(o=>!used.has(o.id)&&byCode(o.x.subject)===k&&o.x.topic===q.topic);
      if(h){used.add(h.id);id=h.id;hard=true}
    }
    items.push({id,hard});
  });
  if(set.pfx)return items;
  const W=WRONG();const today=set.date;
  const due=Object.entries(W).filter(([id,w])=>w.due<=today&&POOL[id]).sort((a,b)=>a[1].due.localeCompare(b[1].due)).slice(0,5);
  for(const [id] of due){const q=POOL[id];items.push({id,rev:true,rep:true,perm:q.options?shuffle(q.options.length,hash(id+today)):null})}
  return items;
}
function qOf(it){const q=POOL[it.id];if(!q||!it.perm)return q;return{...q,options:it.perm.map(j=>q.options[j]),answer:it.perm.indexOf(q.answer)}}

/* ---------- session ---------- */
const SKEY=()=>"juni-session-"+TODAY.date+(P===WKP?"-wk":P?"-b"+P:"");
let S=null;
function loadSession(){S=st.get(SKEY(),null);if(!S){S={phase:"ready",items:buildPaper(CUR()),idx:0,ans:{},ms:{},self:{},rv:0,why:{}};saveS()}if(!S.why)S.why={}}
function saveS(){st.set(SKEY(),S)}
let shownAt=0;

function drawToday(){
  const box=$("today");
  if(!TODAY){box.innerHTML=`<div class="card muted">Loading today's questions…</div>`;return}
  if(!S)loadSession();
  const N=S.items.length,mc=S.items.filter(it=>qOf(it).options).length,revN=S.items.filter(it=>it.rev).length,hardN=S.items.filter(it=>it.hard).length;
  const head=`<div class="card" style="margin-top:6px"><div class="qh"><div><p class="muted" style="margin:0">${esc(fmtDate(TODAY.date))}</p><h2 style="margin:0">${P===WKP?"📝 Weekly review test":P?`📚 Review paper ${P} of ${MAXP-1}`:(SETNAME?"❤️ Review paper 1":"⭐ Today's main paper")}</h2></div><label class="muted">Explain in <select id="lang"><option>English</option><option>Tiếng Việt</option></select></label></div><p class="muted" style="margin:6px 0 0">${P===WKP?`Questions from this week · up to ${VND(REW.weekly)} reward`:P?"Practice to understand – no money":esc(TODAY.subjects.join(" · "))}${P&&P!==WKP?"":""} · ${N} questions (${mc} multiple choice + ${N-mc} written)${revN?` · ${revN} mistake${revN>1?"s":""} coming back`:""}${hardN?` · ${hardN} harder question${hardN>1?"s":""} for topics you're good at`:""}</p></div>`;
  let body="";
  if(PR){box.innerHTML=practiceView();return}
  if(S.phase==="ready"){
    body=`<div class="card ready"><p class="cheer">${esc(P===WKP?"📝 Time to show what you learnt this week! Take your time.":P?pick(["📚 Review time – read each question slowly and think.","📚 Practising what you know makes it stick! 🧠","📚 Slow and careful beats fast – you've got this!"],"bh"+P):pick(CHEER.hello,"h"))}${streak()>=2?` <br>🔥 ${streak()}-day streak – keep it alive!`:""}</p><p style="margin-top:0">No time limit. The time you spend on each question is recorded. One question at a time. You can go back to check, then press Submit at the end.</p><button class="primary big-btn" id="go">I'm ready – Sẵn sàng nhé!</button></div>`+(P===0?curiousCard(0):"")+(P===0?goalMini():"");
  }else if(S.phase==="test"&&S.idx>=N){
    const un=S.items.map((it,i)=>i).filter(i=>!answered(i));
    body=`<div class="card"><h2 style="margin-top:0">Check your answers</h2><p class="muted" style="margin-top:0">Tap a question to look again or change your answer. When you're happy, press Submit.</p>
      <div class="chk">${S.items.map((it,i)=>{const q=qOf(it);const a=S.ans[i];const txt=!answered(i)?"Not answered":q.options?`${"ABCD"[a]} – ${q.options[a]}`:String(a).slice(0,60);return `<button class="chkrow ${answered(i)?"":"todo"}" data-go="${i}"><b>${i+1}</b><span>${esc(q.q.slice(0,70))}${q.q.length>70?"…":""}<br><span class="muted">${esc(txt)}</span></span></button>`}).join("")}</div>
      ${un.length?`<p class="bad">⚠ ${un.length} question${un.length>1?"s":""} not answered yet.</p>`:`<p class="cheer small">All answered – great! 🎉</p>`}
      <div class="row navrow"><button id="qback">← Back</button><button class="primary" id="submit">Submit ✔</button></div></div>`;
  }else if(S.phase==="test"){
    const it=S.items[S.idx],q=qOf(it),a=S.ans[S.idx];
    body=`<div class="card"><div class="qh"><span><b>Question ${S.idx+1} of ${N}</b> <span class="muted">· ${esc(q.subject)} · ${esc(q.topic)}</span></span><span class="mk">[${q.marks}]</span></div>
      <p class="lvl lv${lvOf(POOL[it.id],it.id)}">${["","Level 1 · warm-up","Level 2 · harder","Level 3 · think hard"][lvOf(POOL[it.id],it.id)]}${it.rep&&!it.rev?" · seen before":""}</p>
      ${it.rev?`<p class="tag">Mistake from ${esc(it.id.slice(0,10))} – try again</p>`:""}${it.hard?`<p class="tag">Harder question</p>`:""}
      <div class="qtext">${esc(q.q)}</div>
      ${q.options?`<div class="opts" id="opts">${q.options.map((o,j)=>`<label><input type="radio" name="cur" value="${j}" ${a===j?"checked":""}><span><b>${"ABCD"[j]}</b> ${esc(o)}</span></label>`).join("")}</div>`
        :`<textarea id="wans" placeholder="Write your answer…" aria-label="Your answer">${esc(a||"")}</textarea>`}
      <div class="row navrow"><button id="qback" ${S.idx===0?"disabled":""}>← Back</button><button class="primary" id="qnext">${S.idx+1<N?"Next →":"Check answers"}</button></div>
      <div class="dots">${S.items.map((x,i)=>`<button data-go="${i}" class="${i===S.idx?"cur":answered(i)?"done":""}" aria-label="Question ${i+1}">${i+1}</button>`).join("")}</div>
      ${S.idx>0&&S.idx%3===0?`<p class="cheer small">${esc(pick(CHEER.during,"d"+S.idx))}</p>`:""}<div class="bar" style="margin-top:14px;height:6px"><i style="width:${Math.round(S.items.filter((x,i)=>answered(i)).length/N*100)}%"></i></div></div>`;
  }else if(S.phase==="self"){
    const ws=S.items.map((it,i)=>({it,i,q:qOf(it)})).filter(x=>!x.q.options);
    body=`<div class="card"><h2>Mark your written answers</h2><p class="muted" style="margin-top:0">Multiple choice is already marked. Compare your answer with the mark scheme and tap the marks you really earned.</p></div>`+
      ws.map(({it,i,q})=>`<div class="card"><div class="qh"><span><b>${i+1}.</b> <span class="muted">${esc(q.topic)}</span></span><span class="mk">[${q.marks}]</span></div><div class="qtext">${esc(q.q)}</div><div class="ctx"><b>Your answer</b>\n${esc(S.ans[i]||"(no answer)")}</div><div class="ans">${esc(q.scheme)}</div><div class="selfmark" role="group" aria-label="Your mark">${Array.from({length:q.marks+1},(_,m)=>`<button data-sm="${i}" data-m="${m}" aria-pressed="${S.self[i]===m}">${m}</button>`).join("")}<span class="muted">/ ${q.marks}</span></div></div>`).join("")+
      `<div class="sticky"><button class="primary" id="selfdone" ${ws.every(x=>S.self[x.i]!=null)?"":"disabled"}>See my score</button></div>`;
  }else{ // result
    const r=curRes();const wrong=S.items.map((it,i)=>({it,i,q:qOf(it)})).filter(x=>r.items[x.i].g<x.q.marks);
    const left=wrong.length-S.rv;
    const pc=r.score/r.max*100,cm=pc>=90?CHEER.top:pc>=70?CHEER.good:pc>=40?CHEER.ok:CHEER.low,nb=nPapers()-1,wr=weekRewards(mondayOf(TODAY.date));
    body=`<div class="card"><p class="cheer">${esc(pick(cm,"r"))}</p><p class="muted" style="margin:0">${P===WKP?"Weekly test":P?`Review paper ${P}`:"Main paper"} score</p><p class="big" style="margin:0">${r.score} / ${r.max}</p><p style="margin:4px 0 0">${Math.round(pc)}% correct${streak()>=2?` · 🔥 ${streak()}-day streak`:""}</p><p style="margin:4px 0 0">🏅 Rewards this week: <mark>${VND(wr.total)}</mark> <span class="muted">/ ${VND(REW.cap)}</span></p><p class="muted">Total time ${fmtMs(r.items.reduce((a,x)=>a+x.ms,0))}</p>
      ${left>0?`<button class="primary big-btn" id="startrev">Watch the explanations (${left} left)</button><p class="muted">Watch each explanation, then write in your own words why you got it wrong.</p>`:`<p class="cheer">✅ ${esc(pick(CHEER.done,"x"))}</p>${P!==WKP&&P<nb&&(P<(TODAY.bonus||[]).length||bankIds().length>=PAPER_N)?`<button class="primary big-btn" id="nextbonus">📚 Review paper ${P+1} of ${MAXP-1}</button><p class="muted">Optional practice to understand better (no money).</p>`:P&&P!==WKP?`<p class="cheer small">🏆 You finished every review paper today – amazing!</p>`:""}${weeklyBtn()}${P?`<button id="tomain">Back to the main paper</button> `:""}<button id="d-copy">Copy my score for Mum</button> <span id="d-copied" class="muted" aria-live="polite"></span>`}</div>
      <div class="card"><h3>Question by question</h3><table><thead><tr><th>#</th><th>Topic</th><th class="n">Level</th><th class="n">Mark</th><th class="n">Time</th></tr></thead><tbody>${S.items.map((it,i)=>{const q=qOf(it),x=r.items[i];return `<tr><td>${i+1}${it.rev?" ↺":""}</td><td>${esc(q.topic)}<br><span class="muted">${esc(q.subject)}</span></td><td class="n">${x.lv||lvOf(POOL[it.id],it.id)}</td><td class="n ${x.g<q.marks?"bad":"good"}">${x.g}/${q.marks}</td><td class="n">${fmtMs(x.ms)}</td></tr>`}).join("")}</tbody></table></div>`;
  }
  if(S.phase==="result"){const r0=RES()[TODAY.date],cr=curRes();if(P===0)body+=curiousCard(1);if(r0&&r0.reviewed&&cr&&cr.reviewed)body+=practiceCard()}
  box.innerHTML=head+body;
  $("lang").value=lang;
  if(S.phase==="test")shownAt=performance.now();
  const wa=$("wans");if(wa)wa.addEventListener("input",()=>{S.ans[S.idx]=wa.value;saveS()});
}
$("today").addEventListener("change",e=>{
  if(e.target.id==="lang"){lang=e.target.value;st.set("juni-lang",lang);return}
  const r=e.target.closest("#opts input");if(!r||S.phase!=="test")return;
  const first=!answered(S.idx);S.ans[S.idx]=+r.value;saveS();
  if(first){const at=S.idx;setTimeout(()=>{if(S.idx===at&&S.phase==="test")goQ(S.idx+1)},350)}
});
$("today").addEventListener("click",e=>{
  const t=e.target;
  if(t.id==="go"){S.phase="test";S.idx=0;saveS();drawToday();window.scrollTo(0,0);return}
  if(t.id==="qnext"){goQ(S.idx+1);return}
  if(t.id==="qback"){goQ(S.idx-1);return}
  const gq=t.closest("[data-go]");if(gq&&S.phase==="test"){goQ(+gq.dataset.go);return}
  if(t.id==="submit"){leaveQ();S.phase=S.items.some(it=>!qOf(it).options)?"self":"result";saveS();if(S.phase==="result")grade();else drawToday();window.scrollTo(0,0);return}
  const sm=t.closest("[data-sm]");if(sm){S.self[+sm.dataset.sm]=+sm.dataset.m;saveS();drawToday();return}
  if(t.id==="selfdone"){grade();return}
  if(t.id==="startrev"){startReview();return}
  if(t.id==="d-copy"){copy(dayReport(),"d-copied")}
  if(t.id==="nextbonus"){P=P+1;st.set(PKEY(),P);S=null;drawToday();window.scrollTo(0,0)}
  if(t.id==="tomain"){P=0;S=null;drawToday();window.scrollTo(0,0)}
  if(t.id==="wkstart"){startWeekly();return}
  if(t.id==="pstart"){startPractice();return}
  if(t.id==="pnext"){PR.i++;PR.chosen=null;if(PR.i>=PR.items.length)PR.done=true;drawToday();window.scrollTo(0,0);return}
  if(t.id==="pend"){PR=null;drawToday();window.scrollTo(0,0);syncAll();return}
  const po=t.closest("[data-po]");if(po&&PR&&PR.chosen==null){practiceAnswer(+po.dataset.po);return}
});
function answered(i){const v=S.ans[i];return v!=null&&v!==""}
function leaveQ(){
  if(S.phase!=="test"||S.idx>=S.items.length)return;
  const ms=Math.max(0,Math.round(performance.now()-shownAt));S.ms[S.idx]=(S.ms[S.idx]||0)+ms;
  const w=$("wans");if(w)S.ans[S.idx]=w.value;
}
function goQ(i){
  leaveQ();S.idx=Math.max(0,Math.min(S.items.length,i));saveS();drawToday();window.scrollTo(0,0);
}
function grade(){
  const items=S.items.map((it,i)=>{const q=qOf(it);const g=q.options?(S.ans[i]===q.answer?q.marks:0):(S.self[i]??0);const lv=lvOf(POOL[it.id],it.id);return{id:it.id,s:byCode(q.subject),t:q.topic,m:q.marks,g,ms:S.ms[i]||0,rev:!!it.rev,hard:!!it.hard,lv,rep:!!it.rep}});
  const score=items.reduce((a,x)=>a+x.g,0),max=items.reduce((a,x)=>a+x.m,0);
  const R=RES();setRes(R,{items,score,max,pts:Math.round(score/max*100),reviewed:items.every(x=>x.g>=x.m),at:Date.now()});st.set("juni-results",R);
  const W=WRONG();
  items.forEach(x=>{if(x.g<x.m){const w=W[x.id]||{tries:0,from:TODAY.date};w.tries++;w.due=addDays(TODAY.date,x.rev?3:3+hash(x.id)%3);W[x.id]=w}else if(x.rev)delete W[x.id]});
  st.set("juni-wrong",W);
  S.phase="result";S.rv=0;saveS();drawToday();window.scrollTo(0,0);syncAll();
}



/* ---------- curiosity corner ---------- */
let CURIOUS=[];
function curiousCard(k){const xs=CURIOUS.filter(c=>c.date===TODAY.date);const c=xs[k%Math.max(1,xs.length)];if(!c)return"";
  return`<div class="card curious"><p class="muted" style="margin:0">🤔 Did you know? · ${esc(c.subject||"")}</p><h3 style="margin:4px 0">${esc(c.title)}</h3><p style="margin:0">${esc(c.text)}</p>${c.think?`<p style="margin:8px 0 0"><b>Think about it:</b> ${esc(c.think)}</p><p class="muted" style="margin:4px 0 0">Talk about it with Mum at dinner!</p>`:""}</div>`}
$("today").addEventListener("click",e=>{if(e.target.id==="gogoal")showTab("week")});

/* ---------- encouragement ---------- */
const CHEER={
  hello:["Hi Juni! 🌟 Your brain is ready to grow today.","Good to see you, Juni! 💪 Let's understand something new.","Juni time! ☀️ Small steps every day make big results.","Welcome back, superstar! 🚀 Today's questions are waiting.","Chào Juni! 🌈 Cùng chinh phục bài hôm nay nhé!","You've got this, Juni! 🎯 One question at a time."],
  during:["Nice focus! Keep going 👍","You're doing great! 💫","Steady and smart – keep it up! 🧠","Cố lên Juni! 💪","Halfway hero! 🦸‍♀️","Every question makes you stronger 🌱","Take a breath, you're on a roll 🌊","Almost there – finish strong! 🏁"],
  top:["WOW! 🏆 Brilliant work, Juni – you're on fire!","Outstanding! 🌟 Mum is going to be so proud.","Superstar score! 🎉 Giỏi quá Juni ơi!"],
  good:["Great job, Juni! 🎉 Solid work today.","Really good! 💪 A few fixes and you'll be at the top.","Well done! 🌟 Your hard work is paying off."],
  ok:["Good effort, Juni! 👏 Watch the explanations – tomorrow will be even better.","Nice try! 🌱 Every mistake is a lesson your brain keeps.","Keep going! 💪 You're learning more than you think."],
  low:["Tough one today – and that's OK! 🤗 Mistakes are how brains grow.","Don't worry, Juni! 🌈 The explanations will make it click.","Hard topics take time. 💪 You showed up, and that counts!"],
  done:["All explanations watched! 🧠✨ Your brain just got stronger.","Done for today! 🎉 Your notes on mistakes make you smarter.","Brilliant – you finished everything! 🌟 Have a great rest of the day."]
};
const pick=(arr,salt)=>arr[Math.abs(hash((TODAY?TODAY.date:"")+(salt||"")))%arr.length];
function streak(){const R=RES();let d=todayISO(),n=0;if(!R[d])d=addDays(d,-1);while(R[d]){n++;d=addDays(d,-1)}return n}
function vndOf(p){return Math.round(p*(REWARDS.vnd_per_point||100)).toLocaleString("vi-VN")+" đ"}


/* ---------- practice more (Duolingo style) ---------- */
let PR=null;
function pracState(){const r=RES()[TODAY.date];return (r&&r.practice)||{pts:0,n:0,correct:0,rounds:0}}
function practiceCard(){
  const ps=pracState(),left=PRAC_MAX-ps.pts;
  return `<div class="card prac"><h2 style="margin-top:0">🎯 Practice more</h2><p style="margin-top:0">Up to ${PRAC_N} quick questions from what you've learnt – mostly ones you found tricky. <b>No money</b> – just for fun and to get better at your weak spots.</p>
    <p class="muted">Today: ${ps.correct} right answers · ${ps.rounds} round${ps.rounds===1?"":"s"} done</p>
    <button class="primary big-btn" id="pstart">Start a round 🚀</button></div>`;
}
function startPractice(){
  const today=TODAY.date,W=WRONG(),R=RES();
  const seen=new Set(Object.values(R).flatMap(allItems).map(x=>x.id));
  const wrongIds=new Set([...Object.keys(W),...Object.values(R).flatMap(allItems).filter(x=>x.g<x.m).map(x=>x.id)]);
  const pool=Object.entries(POOL).filter(([id,q])=>q.options&&id.slice(0,10)<=today&&seen.has(id));
  const seed=Date.now();
  const rnd=a=>a.map(x=>[hash(x[0]+seed),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
  const weak=rnd(pool.filter(([id])=>wrongIds.has(id))),rest=rnd(pool.filter(([id])=>!wrongIds.has(id)));
  const pickN=[...weak.slice(0,6),...rest].slice(0,PRAC_N);
  if(pickN.length<PRAC_N)pickN.push(...weak.slice(6,6+PRAC_N-pickN.length));
  if(!pickN.length)return;
  PR={items:rnd(pickN).map(([id,q])=>({id,perm:shuffle(q.options.length,hash(id+seed))})),i:0,chosen:null,correct:0,earned:0,done:false};
  const R2=RES();const r=R2[today];r.practice=pracState();r.practice.rounds++;st.set("juni-results",R2);
  drawToday();window.scrollTo(0,0);
}
function practiceAnswer(j){
  const it=PR.items[PR.i],q=qOf(it);PR.chosen=j;const ok=j===q.answer;
  const R=RES(),r=R[TODAY.date];r.practice=r.practice||{pts:0,n:0,correct:0,rounds:1};r.practice.n++;
  if(ok){PR.correct++;r.practice.correct++;if(r.practice.pts<PRAC_MAX){r.practice.pts++;PR.earned++}}
  else{const W=WRONG();if(!W[it.id]){W[it.id]={tries:1,from:TODAY.date,due:addDays(TODAY.date,3)};st.set("juni-wrong",W)}}
  r.practice.sent=null;st.set("juni-results",R);drawToday();
}
function practiceView(){
  const ps=pracState();
  if(PR.done){const N=PR.items.length;const pc=PR.correct/N;
    return `<div class="card prac"><p class="cheer">${pc>=0.9?"🏆 Perfect practice!":pc>=0.7?"🎉 Great round, Juni!":pc>=0.4?"👏 Nice effort!":"🌱 Good try – practice makes progress!"}</p>
      <p class="big" style="margin:0">${PR.correct} / ${N}</p><p>⭐ ${ps.correct} right answers in practice today · 🏅 rewards this week ${VND(weekRewards(mondayOf(TODAY.date)).total)}</p>
      <div class="row navrow"><button class="primary" id="pstart">Another round 🚀</button><button id="pend">Finish</button></div></div>`}
  const it=PR.items[PR.i],q=qOf(it),ch=PR.chosen;
  const fb=ch==null?"":ch===q.answer?`<div class="fb ok">✅ ${esc(pick(["Correct!","Nailed it!","Yes!","Brilliant!","Chính xác!"],it.id))}</div>`:`<div class="fb no">❌ Not quite. The answer is <strong>${"ABCD"[q.answer]}</strong>.<div style="margin-top:6px">${esc(exp(q)||q.scheme)}</div></div>`;
  return `<div class="card prac"><div class="qh"><span><b>🎯 Practice ${PR.i+1} of ${PR.items.length}</b> <span class="muted">· ${esc(q.subject)} · ${esc(q.topic)}</span></span><span class="mk">+1</span></div>
    <div class="bar" style="margin:8px 0;height:8px"><i style="width:${Math.round(PR.i/PR.items.length*100)}%;background:var(--good)"></i></div>
    <div class="qtext">${esc(q.q)}</div>
    <div class="opts">${q.options.map((o,j)=>`<label class="${ch==null?"":j===q.answer?"ok":j===ch?"no":""}" data-po="${j}"><input type="radio" name="pq" ${ch===j?"checked":""} ${ch!=null?"disabled":""}><span><b>${"ABCD"[j]}</b> ${esc(o)}</span></label>`).join("")}</div>
    ${fb}${ch!=null?`<div class="row navrow"><button class="primary" id="pnext">${PR.i+1<PR.items.length?"Continue →":"See my result"}</button></div>`:""}
    <p class="muted" style="margin-bottom:0">Practice today: ${ps.correct} right · <button class="linkbtn" id="pend">stop</button></p></div>`;
}

/* ---------- send results to Mum's Google Sheet ---------- */
let CFG={};
function payload(date,r,sfx){
  sfx=sfx||"";const S2=st.get("juni-session-"+date+sfx,null)||{items:[],ans:{}};
  const items=r.items.map((x,i)=>{const it=S2.items[i];const q=POOL[x.id]||{};const a=S2.ans?S2.ans[i]:null;
    let ans=a;if(q.options&&a!=null&&a!==""){const qq=it?qOf(it):q;ans=(qq&&qq.options?qq.options[a]:a)}
    return{id:x.id,subject:q.subject||x.s,topic:x.t,type:(q.options?"MCQ":"Written")+" L"+(x.lv||lvOf(q,x.id))+(x.rep?" repeat":""),m:x.m,g:x.g,ms:x.ms,rev:x.rev,hard:x.hard,a:(ans==null?"":ans)+(x.why?" || WHY: "+x.why:"")}});
  const set=SETS.find(z=>z.date===date);
  return{key:CFG.key,date:(SETNAME?SETNAME+"-":"")+date+sfx,subjects:(SETNAME?"Special review "+(set&&set.title?set.title:SETNAME)+" (no money) – ":"")+(sfx==="-wk"?"Weekly test: ":sfx?"Review "+sfx.slice(2)+": ":"Main: ")+(set?set.subjects.join(" + "):""),score:r.score,max:r.max,pts:Math.round(r.score/r.max*100),secs:Math.round(r.items.reduce((a,x)=>a+x.ms,0)/1000),n:r.items.length,wrong:r.items.filter(x=>x.g<x.m).length,reviewed:!!r.reviewed,items};
}
function syncAll(){
  if(!CFG.url||!navigator.onLine)return;
  const R=RES();
  Object.entries(R).forEach(([date,r0])=>{
    const pr=r0.practice;if(pr&&pr.n&&pr.sent!==pr.n){fetch(CFG.url,{method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({key:CFG.key,date:(SETNAME?SETNAME+"-":"")+date+"-practice",subjects:"Practice, no money ("+pr.rounds+" rounds)",score:pr.correct,max:pr.n,pts:pr.pts,secs:0,n:pr.n,wrong:pr.n-pr.correct,reviewed:true,items:[]})}).then(()=>{const R2=RES();if(R2[date]&&R2[date].practice){R2[date].practice.sent=pr.n;st.set("juni-results",R2)}}).catch(()=>{})}
    [[r0,""],...(r0.bonus||[]).map((b,i)=>[b,"-b"+(i+1)]),[r0.wk,"-wk"]].forEach(([r,sfx],k)=>{
      if(!r||!r.items||!r.items.length)return;
      if(!r)return;const tag=r.reviewed?"r":"g";if(r.sent===tag)return;
      fetch(CFG.url,{method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(payload(date,r,sfx))})
        .then(()=>{const R2=RES();const t=R2[date]&&(sfx==="-wk"?R2[date].wk:k?(R2[date].bonus||[])[k-1]:R2[date]);if(t){t.sent=tag;st.set("juni-results",R2)}}).catch(()=>{});
    });
  });
}
window.addEventListener("online",()=>syncAll());

/* ---------- explanation player (no skipping) ---------- */
let PL=null;
function stepsOf(q,chosen){
  const txt=exp(q)||q.scheme;
  const parts=txt.split(/\n+|(?<=[.!?])\s+(?=[A-ZĐÂĂÊÔƠƯÁÀẢÃẠ(0-9])/).map(s=>s.trim()).filter(Boolean);
  const first=lang==="English"?`You answered: ${chosen}. Let's see why the right answer is what it is.`:`Con đã trả lời: ${chosen}. Cùng xem vì sao đáp án đúng là như vậy nhé.`;
  const last=q.options?(lang==="English"?`So the correct answer is ${"ABCD"[q.answer]}: ${q.options[q.answer]}.`:`Vậy đáp án đúng là ${"ABCD"[q.answer]}: ${q.options[q.answer]}.`):(lang==="English"?"Check the mark scheme: every point in it is one mark.":"Xem lại barem: mỗi ý trong barem là một điểm.");
  return [first,...parts,last];
}
function startReview(){
  const r=curRes();
  const list=S.items.map((it,i)=>({it,i,q:qOf(it)})).filter(x=>r.items[x.i].g<x.q.marks);
  PL={list,k:S.rv,step:0,steps:[]};openItem();$("player").hidden=false;document.body.style.overflow="hidden";
}
function openItem(){
  const {list,k}=PL;const {i,q}=list[k];
  const chosen=q.options?(S.ans[i]!=null&&S.ans[i]!==""?"ABCD"[S.ans[i]]+" – "+q.options[S.ans[i]]:"no answer"):(String(S.ans[i]||"").slice(0,120)||"no answer");
  PL.steps=stepsOf(q,chosen);PL.step=0;$("pl-why").value=S.why[i]||"";
  $("pl-count").textContent=`Explanation ${k+1} of ${list.length}`;
  $("pl-title").textContent=`${q.subject} · ${q.topic}`;
  $("pl-q").textContent=q.q+(q.options?"\n"+q.options.map((o,j)=>`${"ABCD"[j]}  ${o}`).join("\n"):"");
  playStep();
}
let tmr=null,spoken=false,minDone=false;
function playStep(){
  const t=PL.steps[PL.step];
  $("pl-step").textContent=t;$("pl-dots").textContent=`Step ${PL.step+1} / ${PL.steps.length}`;
  $("pl-next").disabled=true;spoken=false;minDone=false;
  const last=PL.step===PL.steps.length-1;$("pl-whybox").hidden=!last;if(last)setTimeout(()=>{try{$("pl-why").focus({preventScroll:true})}catch(e){}},50);
  const minMs=Math.max(4000,t.length*(lang==="English"?55:70));
  const bar=$("pl-bar");bar.style.transition="none";bar.style.width="0";requestAnimationFrame(()=>{bar.style.transition=`width ${minMs}ms linear`;bar.style.width="100%"});
  clearTimeout(tmr);tmr=setTimeout(()=>{minDone=true;unlock()},minMs);
  speak(t);
}
function speak(t){
  try{
    const ss=window.speechSynthesis;if(!ss){spoken=true;return}
    ss.cancel();const u=new SpeechSynthesisUtterance(t);u.lang=lang==="English"?"en-GB":"vi-VN";u.rate=0.95;
    const vs=ss.getVoices();const v=vs.find(v=>v.lang&&v.lang.toLowerCase().startsWith(u.lang.slice(0,2)));if(v)u.voice=v;else if(lang!=="English"){spoken=true;return}
    u.onend=()=>{spoken=true;unlock()};u.onerror=()=>{spoken=true;unlock()};ss.speak(u);
    setTimeout(()=>{if(!ss.speaking&&!ss.pending){spoken=true;unlock()}},1500);
  }catch(e){spoken=true}
}
function whyOk(){return PL.step<PL.steps.length-1||$("pl-why").value.trim().length>=10}
function unlock(){$("pl-next").disabled=!(spoken&&minDone&&whyOk());$("pl-whyhint").hidden=whyOk()}
$("pl-why").addEventListener("input",()=>{if(PL){S.why[PL.list[PL.k].i]=$("pl-why").value;saveS()}unlock()});
$("pl-replay").onclick=()=>playStep();
$("pl-next").onclick=()=>{
  if($("pl-next").disabled||!whyOk())return;
  if(PL.step===PL.steps.length-1){S.why[PL.list[PL.k].i]=$("pl-why").value.trim();saveS()}
  if(PL.step<PL.steps.length-1){PL.step++;playStep();return}
  PL.k++;S.rv=PL.k;saveS();
  if(PL.k<PL.list.length){openItem();return}
  try{speechSynthesis.cancel()}catch(e){}
  const R=RES();const cr=curRes(R);if(cr){cr.reviewed=true;cr.items.forEach((x,i)=>{if(S.why[i])x.why=S.why[i]});st.set("juni-results",R)}$("pl-whybox").hidden=true;
  $("player").hidden=true;document.body.style.overflow="";drawToday();syncAll();
};
document.addEventListener("visibilitychange",()=>{if(document.hidden&&!$("player").hidden){try{speechSynthesis.cancel()}catch(e){}}else if(!document.hidden&&!$("player").hidden)playStep()});

/* ---------- week ---------- */
function weekData(mon){const R=RES();const today=todayISO();return Array.from({length:7},(_,i)=>{const d=addDays(mon,i);const r=R[d];const ok=r&&r.items&&r.items.length;return{d,future:d>today||d<"2026-12-11",r:ok?r:null,pct:ok?Math.round(r.score/r.max*100):0}})}
const vnd=n=>VND(n*100);
/* rewards: day studied, mistake fixed, topic conquered (>=80% three times), weekly test; capped each week */
function rewardEvents(){
  const R=RES();const ev=[];const wrongSet=new Set();const cnt={};
  Object.keys(R).sort().forEach(d=>{const r=R[d];if(d<"2026-12-11")return;
    const papers=[r,...(r.bonus||[]),r.wk].filter(p=>p&&p.items&&p.items.length);
    if(r.items&&r.items.length&&r.reviewed)ev.push({d,k:"day",v:REW.day});
    papers.forEach(p=>p.items.forEach(x=>{if(x.g>=x.m){if(wrongSet.has(x.id)){wrongSet.delete(x.id);ev.push({d,k:"fix",v:REW.fix})}}else wrongSet.add(x.id)}));
    const by={};papers.forEach(p=>p.items.forEach(x=>{const key=x.s+"|"+x.t;by[key]=by[key]||{g:0,m:0};by[key].g+=x.g;by[key].m+=x.m}));
    Object.entries(by).forEach(([key,v])=>{if(v.m>=3&&v.g/v.m>=0.8){cnt[key]=(cnt[key]||0)+1;if(cnt[key]===3)ev.push({d,k:"master",v:REW.master,topic:key})}});
    if(r.wk&&r.wk.max)ev.push({d,k:"weekly",v:Math.round(REW.weekly*r.wk.score/r.wk.max/500)*500,pct:Math.round(r.wk.score/r.wk.max*100)});
  });return ev}
function weekRewards(mon){
  const end=addDays(mon,6);const ev=rewardEvents().filter(e=>e.d>=mon&&e.d<=end);
  const t=st.get(TKEY(mon),null);if(t&&t.mum)ev.push({d:t.date||mon,k:"teach",v:REW.teach});
  const gp=goalProgress(mon,true);if(gp&&gp.g.mum&&gp.pct>=100)ev.push({d:mon,k:"goal",v:REW.goal});
  const MAX={fix:REW.fixMax,master:REW.masterMax};
  const sum=k=>Math.min(MAX[k]||Infinity,ev.filter(e=>e.k===k).reduce((a,e)=>a+e.v,0)),n=k=>ev.filter(e=>e.k===k).length;
  const raw=["day","fix","master","weekly","teach","goal"].reduce((a,k)=>a+sum(k),0);
  return{ev,raw,total:Math.min(REW.cap,raw),day:[n("day"),sum("day")],fix:[n("fix"),sum("fix")],master:[n("master"),sum("master")],weekly:[n("weekly"),sum("weekly")],teach:[n("teach"),sum("teach")],goal:[n("goal"),sum("goal")],topics:ev.filter(e=>e.k==="master").map(e=>e.topic)}}
const topicName=key=>{const [s,t]=key.split("|");return (SUBJ[s]?SUBJ[s].short+": ":"")+t};
function weeklyBtn(){
  if(!TODAY||P===WKP)return"";const mon=mondayOf(TODAY.date);
  if(weeklyDone(TODAY.date))return"";
  if(!isWeekend(TODAY.date))return`<p class="muted">📝 The weekly review test opens on Saturday and Sunday.</p>`;
  return`<button class="primary big-btn" id="wkstart">📝 Weekly review test (up to ${VND(REW.weekly)})</button>`;
}
function startWeekly(){P=WKP;st.set(PKEY(),P);S=null;PR=null;showTab("today")}
/* weekly goal */
const GKEY=mon=>"juni-goal-"+mon;
function goalProgress(mon,noRw){
  const g=st.get(GKEY(mon),null);if(!g)return null;const days=weekData(mon);const wr=noRw?{master:[rewardEvents().filter(e=>e.k==="master"&&e.d>=mon&&e.d<=addDays(mon,6)).length]}:weekRewards(mon);
  const items=days.filter(x=>x.r).flatMap(x=>allItems(x.r));const acc=items.length?Math.round(items.reduce((a,x)=>a+x.g,0)/items.reduce((a,x)=>a+x.m,0)*100):0;
  const R=RES();const reviews=Object.keys(R).filter(d=>d>=mon&&d<=addDays(mon,6)).reduce((a,d)=>a+(R[d].bonus||[]).filter(b=>b&&b.items&&b.items.length).length,0);
  const parts=[["Days studied",days.filter(x=>x.r&&x.r.reviewed).length,g.days],["Topics conquered",wr.master[0],g.master],["Accuracy %",acc,g.acc],["Review papers",reviews,g.review]].filter(p=>p[2]>0);
  const pct=parts.length?Math.round(parts.reduce((a,p)=>a+Math.min(1,p[1]/p[2]),0)/parts.length*100):0;
  return{g,parts,pct}}
function goalMini(){if(!TODAY)return"";const gp=goalProgress(mondayOf(TODAY.date));return`<div class="card"><p style="margin:0">🎯 ${gp?`This week's goal: <b>${gp.pct}%</b> reached`:"You haven't set a goal for this week yet."} <button class="linkbtn" id="gogoal">${gp?"see goal":"set my goal"}</button></p></div>`}
function drawGoal(mon){
  const gp=goalProgress(mon),edit=!gp||drawGoal.edit;
  if(edit){const g=(gp&&gp.g)||{days:5,master:1,acc:70,review:3};const sel=(id,arr,v)=>`<select id="${id}">${arr.map(x=>`<option ${x==v?"selected":""}>${x}</option>`).join("")}</select>`;
    $("w-goal").innerHTML=`<h2 style="margin-top:0">🎯 My goal this week</h2><p class="muted" style="margin-top:0">You choose! Set a goal you can really reach.</p>
      <div class="goalf"><label>Days I will study ${sel("g-days",[1,2,3,4,5,6,7],g.days)}</label><label>Topics I will conquer ${sel("g-master",[0,1,2,3,4],g.master)}</label><label>Accuracy I aim for (%) ${sel("g-acc",[50,60,70,80,90],g.acc)}</label><label>Review papers I will do ${sel("g-review",[0,1,2,3,5,8,10,15,20],g.review)}</label></div>
      <button class="primary" id="g-save">Save my goal</button>`;return}
  $("w-goal").innerHTML=`<h2 style="margin-top:0">🎯 My goal this week</h2><p style="margin-top:0">${gp.parts.map(p=>`${esc(p[0])}: ${p[2]}`).join(" · ")}</p>
    ${gp.g.mum?`<p class="muted" style="margin-top:0">✅ Mum approved this goal · reach 100% to earn ${VND(REW.goal)}</p>`:`<p class="muted" style="margin-top:0">Ask Mum to approve your goal – then reaching 100% earns ${VND(REW.goal)}. <button class="linkbtn" id="g-mum">Mum approves</button></p>`}<button class="primary" id="g-show">📈 How much of my goal have I reached?</button> <button class="linkbtn" id="g-edit">change goal</button>${gp.g.mum?`<br><span class="muted small">Changing the goal needs Mum to approve it again.</span>`:""}
    <div id="g-res" ${drawGoal.show?"":"hidden"}><p class="big" style="margin:10px 0 4px">${gp.pct}%</p><div class="bar" style="height:10px"><i style="width:${gp.pct}%;background:var(--good)"></i></div>
    <table style="margin-top:8px"><tbody>${gp.parts.map(p=>`<tr><td>${esc(p[0])}</td><td class="n">${p[1]} / ${p[2]}</td><td class="n">${Math.min(100,Math.round(p[1]/p[2]*100))}%</td></tr>`).join("")}</tbody></table>
    <p class="cheer small">${gp.pct>=100?"🏆 Goal reached – you did it, Juni!":gp.pct>=60?"💪 More than halfway – keep going!":"🌱 Every day counts – you can do it!"}</p></div>`;
}
$("w-goal").addEventListener("click",e=>{const t=e.target,mon=mondayOf(todayISO());
  if(t.id==="g-mum"){askMum("Approve Juni's goal for this week?",()=>{const g=st.get(GKEY(mon),null);if(g){g.mum=true;st.set(GKEY(mon),g);drawWeek()}});return}
  if(t.id==="g-save"){st.set(GKEY(mon),{days:+$("g-days").value,master:+$("g-master").value,acc:+$("g-acc").value,review:+$("g-review").value,at:Date.now()});drawGoal.edit=false;drawWeek()}
  if(t.id==="g-edit"){drawGoal.edit=true;drawGoal(mon)}
  if(t.id==="g-show"){drawGoal.show=!drawGoal.show;drawGoal(mon)}});
/* teach Mum */
const TKEY=mon=>"juni-teach-"+mon;
function drawTeach(mon){const t=st.get(TKEY(mon),null);
  $("w-teach").innerHTML=`<h2 style="margin-top:0">👩‍🏫 Teach Mum</h2><p style="margin-top:0">At the weekend, teach Mum one topic for 10 minutes – no notes! If you can explain it, you really understand it.</p>`+
    (t?`<p>✅ You taught Mum: <b>${esc(t.topic)}</b> (${esc(fmtDate(t.date,{weekday:"short",day:"numeric",month:"short"}))}). Great teaching!</p>${t.mum?`<p class="cheer small">👩 Mum confirmed – ${VND(REW.teach)} earned!</p>`:`<p class="muted">Mum confirms to give ${VND(REW.teach)}. <button class="linkbtn" id="t-mum">Mum confirms</button></p><button class="linkbtn" id="t-undo">change</button>`}`:
    `<label class="muted">Topic I taught<input id="t-topic" type="text" placeholder="e.g. Density" style="width:100%;margin-top:4px"></label><button class="primary" id="t-save" style="margin-top:8px">I taught Mum ✔</button>`)}
$("w-teach").addEventListener("click",e=>{const mon=mondayOf(todayISO());
  if(e.target.id==="t-save"){const v=$("t-topic").value.trim();if(v.length<3)return;st.set(TKEY(mon),{topic:v,date:todayISO()});drawWeek()}
  if(e.target.id==="t-mum"){askMum("Did Juni teach you this topic well, for about 10 minutes?",()=>{const t=st.get(TKEY(mon),null);if(t){t.mum=true;st.set(TKEY(mon),t);drawWeek()}});return}
  if(e.target.id==="t-undo"){localStorage.removeItem(TKEY(mon));drawWeek()}});
function drawWeek(){
  const today=todayISO(),mon=mondayOf(today),days=weekData(mon);
  const done=days.filter(x=>x.r).length,elapsed=days.filter(x=>!x.future).length,wr=weekRewards(mon);
  $("w-range").textContent=`${fmtDate(mon,{day:"numeric",month:"short"})} – ${fmtDate(addDays(mon,6),{day:"numeric",month:"short"})}`;
  $("w-days").innerHTML=days.map(x=>`<div class="prow" style="grid-template-columns:5.5em minmax(0,1fr) 4.2em"><span>${esc(fmtDate(x.d,{weekday:"short",day:"numeric"}))}</span><div class="bar"><i style="width:${x.pct}%;background:${x.pct>=80?"var(--good)":x.pct>=50?"var(--acc)":"var(--bad)"}"></i></div><span class="num">${x.future?"–":x.r?x.pct+"%":"0"}${x.r&&!x.r.reviewed?" ⚠":""}</span></div>`).join("");
  $("w-total").textContent=VND(wr.total);$("w-avg").textContent=`${days.filter(x=>x.r&&x.r.reviewed).length} / 7`;
  $("w-tier").innerHTML=`<p class="muted" style="margin:0">Weekly limit ${VND(REW.cap)}${wr.raw>REW.cap?" – you reached the top! 🏆":""}${streak()>=2?` · 🔥 ${streak()}-day streak`:""}</p>`+weeklyBtnWeek(mon);
  $("w-rewards").innerHTML=[["📅 Day studied (main paper + explanations + why I was wrong)",wr.day,REW.day],["🔧 Old mistake now right",wr.fix,REW.fix],["🏆 Topic conquered (80%+ three times)",wr.master,REW.master],["📝 Weekend review tests – Sat and Sun (by % correct)",wr.weekly,REW.weekly],["👩‍🏫 Taught Mum (Mum confirms)",wr.teach,REW.teach],["🎯 Reached my goal (Mum approved it)",wr.goal,REW.goal]].map(([t,[n,v],each])=>`<tr><td>${t}<br><span class="muted">${t.startsWith("📝")?"up to ":""}${VND(each)}${t.startsWith("📝")?" each test":t.startsWith("👩")||t.startsWith("🎯")?" once a week":" each"}${t.startsWith("🔧")?` · max ${VND(REW.fixMax)} a week`:t.startsWith("🏆")?` · max ${VND(REW.masterMax)} a week`:""}</span></td><td class="n">${n}×</td><td class="n">${VND(v)}</td></tr>`).join("")+`<tr class="now"><td><b>This week</b>${wr.raw>REW.cap?` <span class="muted">(capped)</span>`:""}</td><td></td><td class="n"><b>${VND(wr.total)}</b></td></tr>`+(wr.topics.length?`<tr><td colspan="3" class="muted">Conquered: ${wr.topics.map(k=>esc(topicName(k))).join(", ")}</td></tr>`:"");
  $("w-eval").innerHTML=evaluate(days,elapsed,done);
  drawGoal(mon);drawTeach(mon);
  const R=RES();const weeks=[...new Set(Object.keys(R).map(mondayOf))].filter(m=>m!==mon&&m>="2026-12-06").sort().reverse();
  $("w-hist").innerHTML=weeks.map(m=>`<div><b>${VND(weekRewards(m).total)}</b> · week of ${esc(fmtDate(m,{day:"numeric",month:"short"}))}</div>`).join("")||`<div class="muted">No earlier weeks yet.</div>`;
}
function weeklyBtnWeek(mon){const done=weekTests(mon).map(({d,w})=>`<p>📝 ${esc(fmtDate(d,{weekday:"long"}))} test: <b>${w.score}/${w.max}</b> (${Math.round(w.score/w.max*100)}%)</p>`).join("");const today=todayISO();
  if(!isWeekend(today))return done+`<p class="muted">📝 Weekend review tests open on Saturday and Sunday (one each day).</p>`;
  if(weeklyDone(today))return done;
  return done+`<button class="primary big-btn" id="wkstart2">📝 Start today's weekend review test (up to ${VND(REW.weekly)})</button>`}
$("w-tier").addEventListener("click",e=>{if(e.target.id==="wkstart2")startWeekly()});
function evaluate(days,elapsed,done){
  const items=days.filter(x=>x.r).flatMap(x=>allItems(x.r));
  if(!items.length)return `<p class="muted">No questions done this week yet.</p>`;
  const by=k=>{const m=new Map();items.forEach(x=>{const key=k(x);const v=m.get(key)||{g:0,m:0,n:0,ms:0};v.g+=x.g;v.m+=x.m;v.n++;v.ms+=x.ms;m.set(key,v)});return [...m.entries()].map(([key,v])=>({key,...v,p:Math.round(v.g/v.m*100)}))};
  const subs=by(x=>x.s).sort((a,b)=>b.p-a.p),tops=by(x=>SUBJ[x.s].short+": "+x.t).filter(x=>x.m>=3).sort((a,b)=>a.p-b.p);
  const lv=by(x=>x.lv||1).sort((a,b)=>a.key-b.key);
  const missed=elapsed-done,acc=Math.round(items.reduce((a,x)=>a+x.g,0)/items.reduce((a,x)=>a+x.m,0)*100);
  const mcqT=items.filter(x=>x.m===1);const avgT=mcqT.length?mcqT.reduce((a,x)=>a+x.ms,0)/mcqT.length:0;
  const whys=items.filter(x=>x.why).length;
  const L=[];
  L.push(`<li>Studied <b>${done}</b> of ${elapsed} day${elapsed>1?"s":""} so far${missed>0?` – <span class="bad">${missed} missed</span>`:""}.</li>`);
  L.push(`<li>Accuracy <b>${acc}%</b> on ${items.length} questions.</li>`);
  L.push(`<li>By level: ${lv.map(x=>`L${x.key} ${x.p}%`).join(", ")}.</li>`);
  L.push(`<li>By subject: ${subs.map(x=>`${esc(SUBJ[x.key].short)} ${x.p}%`).join(", ")}.</li>`);
  if(tops.length)L.push(`<li>Needs work: ${tops.slice(0,3).map(x=>`${esc(x.key)} (${x.p}%)`).join(", ")}.</li>`);
  const strong=tops.filter(x=>x.p>=80).slice(-2);if(strong.length)L.push(`<li>Strong: ${strong.map(x=>`${esc(x.key)} (${x.p}%)`).join(", ")}.</li>`);
  if(avgT)L.push(`<li>Average time per multiple-choice question: <b>${fmtMs(avgT)}</b>.</li>`);
  if(whys)L.push(`<li>Mistakes explained in your own words: <b>${whys}</b>.</li>`);
  const msg=acc>=80?"Excellent understanding – try to conquer a new topic!":acc>=60?"Good work. Re-read your 'why I was wrong' notes before the weekly test.":"Slow down and read each question twice. Your notes on mistakes are your best teacher.";
  return `<ul>${L.join("")}</ul><p><mark>Coach</mark> ${msg}</p>`;
}
function weekReport(){const today=todayISO(),mon=mondayOf(today),days=weekData(mon),wr=weekRewards(mon),gp=goalProgress(mon),t=st.get(TKEY(mon),null);
  return `Juni – week of ${mon}: reward ${VND(wr.total)} (days ${wr.day[0]}, mistakes fixed ${wr.fix[0]}, topics conquered ${wr.master[0]}${wr.weekly[0]?", weekly test "+VND(wr.weekly[1]):""})
`+(gp?`Goal reached: ${gp.pct}%
`:"")+(t?`Taught Mum: ${t.topic}
`:"")+days.filter(x=>!x.future).map(x=>`${x.d}: ${x.r?x.pct+"% main ("+x.r.score+"/"+x.r.max+")"+((x.r.bonus||[]).filter(b=>b&&b.items&&b.items.length).length?", review papers "+(x.r.bonus||[]).filter(b=>b&&b.items&&b.items.length).length:""):"not done"}`).join("\n")}
function dayReport(){const r=RES()[TODAY.date];const per={};allItems(r).forEach(x=>{const k=SUBJ[x.s].short;per[k]=per[k]||[0,0];per[k][0]+=x.g;per[k][1]+=x.m});const wr=weekRewards(mondayOf(TODAY.date));
  return `Juni – ${TODAY.date}: main ${r.score}/${r.max}${(r.bonus||[]).filter(b=>b&&b.items&&b.items.length).map((b,i)=>`, review ${i+1}: ${b.score}/${b.max}`).join("")}${r.wk?`, weekly test ${r.wk.score}/${r.wk.max}`:""}, time ${fmtMs(allItems(r).reduce((a,x)=>a+x.ms,0))}. Rewards this week: ${VND(wr.total)}\n`+Object.entries(per).map(([k,v])=>`${k}: ${v[0]}/${v[1]}`).join("\n")}
async function copy(txt,where){try{await navigator.clipboard.writeText(txt);$(where).textContent="Copied – paste it to Mum."}catch(e){$(where).textContent=txt}}
$("w-copy").onclick=()=>copy(weekReport(),"w-copied");
if($("signout"))$("signout").onclick=()=>{if(window.JUNI_CLOUD&&window.JUNI_CLOUD.enabled)window.JUNI_CLOUD.signOut()};

/* ---------- review tab ---------- */
let rTopic="";
function drawReview(){
  drawCurious();
  const S0=SUBJ[subj];const R=RES();const W=WRONG();
  const all=Object.values(R).flatMap(allItems).filter(x=>x.s===subj);
  const m=new Map();all.forEach(x=>{const v=m.get(x.t)||{n:0,w:0};v.n++;if(x.g<x.m)v.w++;m.set(x.t,v)});
  const pend=Object.entries(W).filter(([id])=>POOL[id]&&byCode(POOL[id].subject)===subj);
  $("m-stats").innerHTML=m.size?`<table><thead><tr><th>Topic</th><th class="n">Wrong</th><th class="n">Done</th><th class="n">Coming back</th></tr></thead><tbody>${[...m.entries()].sort((a,b)=>b[1].w-a[1].w).map(([t,v])=>`<tr><td>${esc(t)}${mastered(subj,t,addDays(todayISO(),1))?' <span class="tag">harder now</span>':""}</td><td class="n ${v.w?"bad":""}">${v.w}</td><td class="n">${v.n}</td><td class="n">${pend.filter(([id])=>POOL[id].topic===t).length}</td></tr>`).join("")}</tbody></table>`:`<p class="muted">No ${esc(S0.short)} questions done yet.</p>`;
  const qs=Object.entries(POOL).filter(([id,q])=>byCode(q.subject)===subj&&!id.includes("-h")&&id.slice(0,10)<=todayISO()&&id.slice(0,10)<(TODAY?TODAY.date:"")).map(([id,q])=>({id,...q})).reverse();
  const topics=[...new Set(qs.map(q=>q.topic))];
  $("r-topic").innerHTML=`<option value="">All topics (${qs.length})</option>`+topics.map(t=>`<option ${t===rTopic?"selected":""}>${esc(t)}</option>`).join("");
  const xs=qs.filter(q=>!rTopic||q.topic===rTopic);
  $("r-list").innerHTML=xs.length?xs.map((q,n)=>`<div class="card"><div class="qh"><span class="muted">${esc(q.topic)} · ${esc(q.id.slice(0,10))}</span><span class="mk">[${q.marks}]</span></div><div class="qtext">${esc(q.q)}</div>${q.options?`<div class="opts" data-ans="${q.answer}">${q.options.map((o,j)=>`<label><input type="radio" name="rv${n}" value="${j}"><span><b>${"ABCD"[j]}</b> ${esc(o)}</span></label>`).join("")}</div>`:""}<details class="exp"><summary><b style="display:inline">Show answer</b></summary><div class="ans">${q.options?"Answer: "+"ABCD"[q.answer]+". ":""}${esc(q.scheme)}</div>${exp(q)?`<div style="margin-top:8px">${esc(exp(q))}</div>`:""}</details></div>`).join("")
    :`<div class="card muted">Questions from earlier days appear here.</div>`;
}
function drawCurious(){const xs=CURIOUS.filter(c=>c.date<=todayISO()).slice().reverse();$("r-cur").innerHTML=xs.length?xs.map(c=>`<details class="exp"><summary><b style="display:inline">${esc(c.title)}</b> <span class="muted">· ${esc(c.subject||"")} · ${esc(c.date)}</span></summary><p>${esc(c.text)}</p>${c.think?`<p><b>Think about it:</b> ${esc(c.think)}</p>`:""}</details>`).join(""):`<p class="muted">Fun facts from your lessons will collect here.</p>`}
$("r-topic").onchange=()=>{rTopic=$("r-topic").value;drawReview()};
$("r-list").addEventListener("change",e=>{const r=e.target.closest("input[type=radio]");if(!r)return;const box=r.closest(".opts");const ans=+box.dataset.ans;box.querySelectorAll("label").forEach((l,j)=>{l.classList.toggle("ok",j===ans);l.classList.toggle("no",j===+r.value&&j!==ans)})});

/* ---------- syllabus ---------- */
function drawSyl(){const S0=SUBJ[subj];
  $("syl").innerHTML=`<h2>${esc(S0.board)}</h2><p class="muted" style="margin-top:0">${esc(S0.note)}</p><h3>Exams</h3><table><thead><tr><th>Paper</th><th>Time</th><th class="n">Marks</th><th class="n">Weight</th></tr></thead><tbody>${S0.papers.map(p=>`<tr><td>${esc(p[0])}</td><td style="white-space:nowrap">${esc(p[1])}</td><td class="n">${esc(p[2])}</td><td class="n">${esc(p[3])}</td></tr>`).join("")}</tbody></table><h3 style="margin-top:16px">Topics</h3><ol class="tp">${S0.topics.map(t=>`<li>${esc(t)}</li>`).join("")}</ol>`}

/* ---------- special review sets ---------- */
function setBanner(sp){const el=$("today");if(!el)return;el.insertAdjacentHTML("beforebegin",`<div class="card" style="border:2px solid #e66;background:#fff5f5"><b>❤️ Special review: ${esc(sp.title||SETNAME)}</b><br><span class="muted">Practice from Mum – no money, but it helps you understand. Your results go to Mum.</span><br><a href="./">← Back to today's paper</a></div>`)}
function setLinks(list){const el=$("today");if(!el)return;el.insertAdjacentHTML("beforebegin",list.map(x=>`<div class="card" style="border:2px solid #e66;background:#fff5f5"><a href="?set=${encodeURIComponent(x.id)}" style="font-weight:bold">❤️ Special review: ${esc(x.title)}</a><br><span class="muted">${esc(x.note||"Extra practice from Mum (no money).")}</span></div>`).join(""))}
/* ---------- start ---------- */
drawSubjs();showTab(tab);
try{speechSynthesis.getVoices()}catch(e){}
(window.JUNI_CLOUD?window.JUNI_CLOUD.ready:Promise.resolve()).then(()=>Promise.all([
  fetch("data/index.json",{cache:"no-store"}).then(r=>r.json()),
  fetch("data/rewards.json",{cache:"no-store"}).then(r=>r.json()).catch(()=>({tiers:[]})),
  fetch("data/config.json",{cache:"no-store"}).then(r=>r.json()).catch(()=>({})),
])).then(async([ix,rw,cf])=>{
  subj=st.get("juni-subj",subj);lang=st.get("juni-lang",lang);
  CFG=cf||{};
  REWARDS=rw;
  const today=todayISO();
  const dates=(ix.dates||[]).filter(d=>d<=today).sort();
  if(SETNAME){const sp=await fetch(`data/sets/${SETNAME}.json`,{cache:"no-store"}).then(r=>r.ok?r.json():null).catch(()=>null);
    if(!sp)throw new Error("set");SETS=[{...sp,date:today}];setBanner(sp)}
  else{SETS=(await Promise.all(dates.map(d=>fetch(`data/daily/${d}.json`).then(r=>r.ok?r.json():null).catch(()=>null)))).filter(Boolean);
    (ix.sets||[]).length&&setLinks(ix.sets)}
  SETS.forEach(s=>{if(s.papers){s.questions=s.papers[0];s.bonus=s.papers.slice(1)}s.questions.forEach((q,i)=>POOL[s.date+"-q"+(i+1)]=q);(s.hard||[]).forEach((q,i)=>POOL[s.date+"-h"+(i+1)]=q);(s.bonus||[]).forEach((b,k)=>b.forEach((q,i)=>POOL[s.date+"-b"+(k+1)+"-q"+(i+1)]=q))});
  TODAY=SETS[SETS.length-1]||null;
  CURIOUS=SETS.flatMap(z=>(z.curious||[]).map(c=>({...c,date:z.date})));if(rw&&rw.rewards)REW={...REW,...rw.rewards};if(SETNAME)Object.keys(REW).forEach(k=>{if(k!=="cap")REW[k]=0});if(rw&&rw.mum_pin_sha256)MUMPIN=rw.mum_pin_sha256;
  if(TODAY){P=+st.get(PKEY(),0)||0;const r0=RES()[TODAY.date];if(P&&P!==WKP&&!(r0&&r0.reviewed))P=0;if(P===WKP&&!(r0&&r0.wk)&&!st.get("juni-session-"+TODAY.date+"-wk",null))P=0}
  if(tab==="today")drawToday();else showTab(tab);
  syncAll();
}).catch(()=>{$("today").innerHTML=`<div class="card">Could not load the questions. Check the internet and refresh.</div>`});
}
