/* Study Squad – group study page. Uses the same daily papers as Juni's app.
   Results go to Mum's Google Sheet (Apps Script); the board is read back from it. */
"use strict";
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const st={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const todayISO=()=>iso(new Date());
const addDays=(s,n)=>{const d=new Date(s+"T12:00:00");d.setDate(d.getDate()+n);return iso(d)};
const sundayOf=s=>{const d=new Date(s+"T12:00:00");return addDays(s,-d.getDay())};
const fmt=s=>new Date(s+"T12:00:00").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"});
const short=s=>String(s).replace(/\s*\d{4}$/,"");

let CFG={},PAPERS=[],ME=st.get("sq-me",null),TAB="today",Q=null,BOARD=null;

/* ---------- server ---------- */
function post(body){
  const out=st.get("sq-out",[]);out.push(body);st.set("sq-out",out);return flush();
}
async function flush(){
  if(!CFG.url||!navigator.onLine)return;
  const out=st.get("sq-out",[]);if(!out.length)return;
  const keep=[];
  for(const b of out){
    try{await fetch(CFG.url,{method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({group:true,nick:ME.nick,code:ME.code,...b})})}catch(e){keep.push(b)}
  }
  st.set("sq-out",keep);
}
async function getJSON(params){
  const u=CFG.url+"?"+new URLSearchParams(params);
  const r=await fetch(u,{cache:"no-store"});return r.json();
}
async function loadBoard(paper){
  try{BOARD=await getJSON({action:"board",week:sundayOf(todayISO()),...(paper?{paper}:{})});st.set("sq-board",BOARD)}catch(e){BOARD=st.get("sq-board",null)}
  return BOARD;
}

/* ---------- login ---------- */
function showLogin(){$("login").hidden=false;$("app").hidden=true;$("tabs").hidden=true;$("who").hidden=true}
$("l-go").onclick=async()=>{
  const nick=$("l-nick").value.trim(),code=$("l-code").value.trim();
  if(!nick||!code){$("l-msg").textContent="Type your nickname and code.";return}
  if(!CFG.url){$("l-msg").textContent="The squad is not set up yet. Ask your group leader.";return}
  $("l-msg").textContent="Checking…";
  try{const r=await getJSON({action:"login",nick,code});
    if(!r.ok){$("l-msg").textContent="That nickname and code don't match. Try again.";return}
    ME={nick:r.nick||nick,code};st.set("sq-me",ME);start();
  }catch(e){$("l-msg").textContent="Can't reach the squad right now. Check your internet."}
};
$("who").onclick=()=>{if(confirm("Sign out of Study Squad on this phone?")){localStorage.removeItem("sq-me");ME=null;showLogin()}};

/* ---------- tabs ---------- */
["today","fix","board"].forEach(t=>$("t-"+t).onclick=()=>showTab(t));
function showTab(t){TAB=t;["today","fix","board"].forEach(x=>{$("t-"+x).setAttribute("aria-selected",x===t);$("p-"+x).hidden=x!==t});
  if(t==="today")drawToday();if(t==="fix")drawFix();if(t==="board")drawBoard();window.scrollTo(0,0)}

/* ---------- papers ---------- */
const RES=()=>st.get("sq-res",{});
function paperRow(p){const r=RES()[p.pid];
  return`<div class="paper"><div><b>Paper ${p.k}</b> · ${esc(p.subjects.map(short).join(" + "))}<br><span class="muted">${p.qs.length} questions · ${esc(fmt(p.date))}</span></div>${r?`<button data-see="${p.pid}">✓ ${r.score}/${r.max}</button>`:`<button class="primary" data-go="${p.pid}">Start</button>`}</div>`}
function drawToday(){
  if(Q)return drawQuiz();
  const t=todayISO();const dates=[...new Set(PAPERS.map(p=>p.date))].sort().reverse();
  const latest=dates[0];const newest=PAPERS.filter(p=>p.date===latest),older=PAPERS.filter(p=>p.date!==latest);
  const R=RES();const doneToday=Object.values(R).some(r=>r.at===t);
  const b=BOARD||st.get("sq-board",null);const team=b&&b.team;
  $("p-today").innerHTML=`
  <p style="margin:4px 0 0">Hi <b>${esc(ME.nick)}</b>! ${doneToday?"You've studied today. Nice work 💪":"One paper today keeps your streak going 🔥"}</p>
  ${team?`<div class="card"><h2>🤝 Squad goal this week</h2><div class="bar"><i style="width:${Math.min(100,Math.round(team.papers/team.goal*100))}%"></i></div><p class="muted" style="margin:6px 0 0">${team.papers} of ${team.goal} papers done together. Every paper you finish counts for everyone.</p></div>`:""}
  <div class="card"><h2>📚 ${latest===t?"Today's papers":"Latest papers"}</h2><p class="muted" style="margin-top:0">Everyone in the squad does the same papers, so you can talk about them together.</p>${newest.map(paperRow).join("")||`<p class="muted">No papers yet.</p>`}</div>
  ${older.length?`<details class="card"><summary><b>Catch up on earlier days</b></summary>${older.map(paperRow).join("")}</details>`:""}`;
}
$("p-today").addEventListener("click",e=>{const g=e.target.closest("[data-go]"),s=e.target.closest("[data-see]");
  if(g){const p=PAPERS.find(x=>x.pid===g.dataset.go);Q={pid:p.pid,mode:"paper",items:p.qs.map((q,i)=>({q,i})),idx:0,ans:{},t0:Date.now()};st.set("sq-q",Q);drawQuiz()}
  if(s)showResult(s.dataset.see)});

/* ---------- quiz (papers and fixing) ---------- */
function host(){return Q.mode==="fix"?$("p-fix"):$("p-today")}
function drawQuiz(){
  const it=Q.items[Q.idx],q=it.q,n=Q.items.length,a=Q.ans[Q.idx];
  host().innerHTML=`<div class="card">
    <p class="muted" style="margin:0">${Q.mode==="fix"?"Fixing mistakes":"Paper"} · question ${Q.idx+1} of ${n} · ${esc(short(q.subject))} · ${esc(q.topic)}</p>
    <div class="dots">${Q.items.map((_,i)=>`<button data-dot="${i}" class="${Q.ans[i]!=null?"done":""} ${i===Q.idx?"cur":""}" aria-label="Question ${i+1}">${i+1}</button>`).join("")}</div>
    <p style="font-size:18px;font-weight:500">${esc(q.q)}</p>
    ${q.options.map((o,j)=>`<button class="opt" data-opt="${j}" aria-pressed="${a===j}">${"ABCD"[j]}. ${esc(o)}</button>`).join("")}
    <div class="navrow"><button data-nav="-1" ${Q.idx?"":"disabled"}>Back</button>${Q.idx<n-1?`<button class="primary" data-nav="1">Next</button>`:`<button class="primary" data-submit ${Object.keys(Q.ans).length<n?"disabled":""}>Submit</button>`}</div>
    ${Q.idx===n-1&&Object.keys(Q.ans).length<n?`<p class="muted">Answer every question to submit (${n-Object.keys(Q.ans).length} left).</p>`:""}
    <p style="margin:10px 0 0"><button class="muted" style="border:0;padding:0;min-height:0;background:none;text-decoration:underline" data-quit>Stop for now</button></p></div>`;
}
function quizClick(e){if(!Q)return;
  const o=e.target.closest("[data-opt]"),d=e.target.closest("[data-dot]"),nv=e.target.closest("[data-nav]");
  if(o){Q.ans[Q.idx]=+o.dataset.opt;st.set("sq-q",Q);drawQuiz()}
  else if(d){Q.idx=+d.dataset.dot;st.set("sq-q",Q);drawQuiz()}
  else if(nv){Q.idx+=+nv.dataset.nav;st.set("sq-q",Q);drawQuiz()}
  else if(e.target.closest("[data-submit]"))submit();
  else if(e.target.closest("[data-quit]")){const m=Q.mode;Q=null;localStorage.removeItem("sq-q");m==="fix"?drawFix():drawToday()}}
$("p-today").addEventListener("click",quizClick);$("p-fix").addEventListener("click",quizClick);

function submit(){
  const W=st.get("sq-wrong",{});
  if(Q.mode==="paper"){
    const p=PAPERS.find(x=>x.pid===Q.pid);let score=0;const wrong=[];
    Q.items.forEach((it,k)=>{if(Q.ans[k]===it.q.answer)score++;else{wrong.push(it.i);W[Q.pid+"-"+it.i]={pid:Q.pid,i:it.i}}});
    const R=RES();R[Q.pid]={score,max:Q.items.length,ans:Q.ans,wrong,at:todayISO()};st.set("sq-res",R);st.set("sq-wrong",W);
    post({kind:"paper",date:p.date,paper:Q.pid,score,max:Q.items.length,secs:Math.round((Date.now()-Q.t0)/1000),wrong});
    const pid=Q.pid;Q=null;localStorage.removeItem("sq-q");showResult(pid,true);
  }else{
    let fixed=0;const res=Q.items.map((it,k)=>{const ok=Q.ans[k]===it.q.answer;if(ok){fixed++;delete W[it.key]}return{...it,ok,a:Q.ans[k]}});
    st.set("sq-wrong",W);if(fixed)post({kind:"fix",date:todayISO(),fixed});
    Q=null;localStorage.removeItem("sq-q");
    $("p-fix").innerHTML=`<div class="card"><h2>${fixed?`🛠️ You fixed ${fixed} of ${res.length}!`:"Keep going, you'll get them"}</h2><p class="muted" style="margin-top:0">${fixed?`+${Math.min(20,fixed*2)} squad points. `:""}Questions you got right are gone from your list. Read the explanation for the rest.</p>
      ${res.filter(x=>!x.ok).map(x=>explainBlock(x.q,x.a)).join("")}<button class="primary" id="fx-back">Done</button></div>`;
    $("fx-back").onclick=drawFix;
  }
}
function explainBlock(q,a){return`<div class="exp"><p style="margin:0 0 4px"><b>${esc(q.q)}</b></p>
  ${a!=null&&a!==q.answer?`<p style="margin:0;color:var(--bad)">You chose: ${esc(q.options[a])}</p>`:""}<p style="margin:0;color:var(--good)">Answer: ${esc(q.options[q.answer])}</p>
  <p style="margin:6px 0 0">${esc(q.explain_en||q.scheme||"")}</p>${q.explain_vi?`<details><summary class="muted">Tiếng Việt</summary><p style="margin:4px 0 0">${esc(q.explain_vi)}</p></details>`:""}</div>`}

async function showResult(pid,fresh){
  const p=PAPERS.find(x=>x.pid===pid),r=RES()[pid];if(!p||!r)return drawToday();
  const pct=Math.round(r.score/r.max*100);
  const msg=pct===100?"Perfect paper! 🎯":pct>=80?"Great work!":pct>=50?"Good effort. Fix the rest and you'll own this topic.":"Tough one. Every mistake you fix makes you stronger.";
  const box=$("p-today");
  box.innerHTML=`<div class="card"><p class="muted" style="margin:0">Paper ${p.k} · ${esc(p.subjects.map(short).join(" + "))} · ${esc(fmt(p.date))}</p>
    <p class="big" style="margin:8px 0">${r.score}/${r.max}</p><p style="margin:0">${msg}${fresh?` You earned <b>${r.score+5}</b> squad points.`:""}</p></div>
    <div class="card" id="hard"><h2>🧠 Hardest for the squad</h2><p class="muted">Loading…</p></div>
    <div class="card"><h2>${r.wrong.length?`Your ${r.wrong.length} to learn from`:"All correct!"}</h2>${r.wrong.length?`<p class="muted" style="margin-top:0">These are saved in <b>Fix mistakes</b>. Get them right later for extra points.</p>`:""}
    ${r.wrong.map(i=>explainBlock(p.qs[i],r.ans[i])).join("")}<button class="primary" id="r-back">Back to papers</button></div>`;
  $("r-back").onclick=drawToday;
  if(fresh)await new Promise(ok=>setTimeout(ok,1500));
  const b=await loadBoard(pid);const h=$("hard");if(!h)return;
  const hd=b&&b.hard;
  h.innerHTML=`<h2>🧠 Hardest for the squad</h2>`+(!hd||!hd.n?`<p class="muted">No results yet. Check back when more friends have done this paper.</p>`:
    hd.q.length?`<p class="muted" style="margin-top:0">${hd.n} ${hd.n===1?"person has":"people have"} done this paper. Talk these through together:</p>`+hd.q.map(x=>{const q=p.qs[x.i];return q?`<details class="exp"><summary><b>Q${x.i+1}</b> · ${Math.round(x.wrong/hd.n*100)}% of the squad got it wrong</summary><p style="margin:4px 0">${esc(q.q)}</p><p style="margin:0;color:var(--good)">Answer: ${esc(q.options[q.answer])}</p><p style="margin:4px 0 0">${esc(q.explain_en||"")}</p></details>`:""}).join(""):`<p>Nobody got anything wrong. Amazing squad! 🎉</p>`);
}

/* ---------- fix mistakes ---------- */
function wrongList(){const W=st.get("sq-wrong",{});return Object.entries(W).map(([key,w])=>{const p=PAPERS.find(x=>x.pid===w.pid);return p&&p.qs[w.i]?{key,q:p.qs[w.i],i:w.i}:null}).filter(Boolean)}
function drawFix(){
  if(Q&&Q.mode==="fix")return drawQuiz();
  const L=wrongList();
  $("p-fix").innerHTML=`<div class="card"><h2>🛠️ Fix mistakes</h2>
    <p class="muted" style="margin-top:0">Questions you got wrong come back here. Each one you now get right is <b>+2 squad points</b> (up to 20 a day) and leaves your list.</p>
    <p class="big" style="margin:6px 0">${L.length}</p><p style="margin:0 0 12px">${L.length===1?"question":"questions"} to fix</p>
    ${L.length?`<button class="primary" id="fx-go">Fix ${Math.min(10,L.length)} now</button>`:`<p>Nothing to fix. 🎉 Do a paper on the Today tab.</p>`}</div>`;
  if(L.length)$("fx-go").onclick=()=>{const pick=L.sort(()=>Math.random()-.5).slice(0,10);Q={mode:"fix",items:pick,idx:0,ans:{},t0:Date.now()};st.set("sq-q",Q);drawQuiz()};
}

/* ---------- squad board ---------- */
function badges(m){const b=[];if(m.streak>=3)b.push(`🔥 ${m.streak}-day streak`);if(m.perfect)b.push(`🎯 ${m.perfect} perfect`);if(m.fixed>=10)b.push("🛠️ Fixer");if(m.days>=5)b.push("📅 5 days");if(m.papers>=10)b.push("📚 10 papers");return b}
async function drawBoard(){
  const box=$("p-board");
  const draw=b=>{if(!b||!b.members){box.innerHTML=`<div class="card"><h2>🏆 Squad</h2><p class="muted">Can't load the board right now. Check your internet.</p><button id="b-re">Try again</button></div>`;$("b-re").onclick=drawBoard;return}
    const me=b.members.find(m=>m.nick===ME.nick)||{pts:0,days:0,papers:0,fixed:0,streak:0,perfect:0};const rank=b.members.indexOf(me)+1;
    box.innerHTML=`
    <div class="card"><h2>🤝 Squad goal</h2><div class="bar"><i style="width:${Math.min(100,Math.round(b.team.papers/b.team.goal*100))}%"></i></div><p class="muted" style="margin:6px 0 0">${b.team.papers} of ${b.team.goal} papers this week${b.team.papers>=b.team.goal?" · Goal reached! 🎉":""}</p></div>
    <div class="card"><h2>🏆 This week's board</h2><p class="muted" style="margin-top:0">Week from ${esc(fmt(b.week))}. Points are for effort, not just high scores. A new week starts every Sunday.</p>
      <table><thead><tr><th>#</th><th>Nickname</th><th class="n">Days</th><th class="n">Points</th></tr></thead><tbody>
      ${b.members.map((m,i)=>`<tr class="${m.nick===ME.nick?"me":""}"><td>${i<3&&m.pts?["🥇","🥈","🥉"][i]:i+1}</td><td>${esc(m.nick)}${m.streak>=3?` <span title="streak">🔥${m.streak}</span>`:""}</td><td class="n">${m.days}</td><td class="n"><b>${m.pts}</b></td></tr>`).join("")}</tbody></table>
      <div class="row" style="margin-top:10px"><button id="b-re">Refresh</button></div></div>
    <div class="card"><h2>⭐ You${rank?` · #${rank}`:""}</h2><p style="margin:0">${me.pts} points · ${me.papers} papers · ${me.fixed} fixed · streak ${me.streak} 🔥</p>
      <div>${badges(me).map(x=>`<span class="badge">${x}</span>`).join("")||`<span class="muted">Badges appear as you study: 🔥 3-day streak, 🎯 perfect paper, 🛠️ 10 fixes, 📅 5 days, 📚 10 papers.</span>`}</div></div>
    <details class="card"><summary><b>How points work</b></summary><ul style="margin:8px 0 0;padding-left:20px">
      <li>Each paper: 1 point per correct answer + 5 for finishing it (first try only).</li><li>Each day you study: +10.</li><li>Each old mistake you fix: +2 (up to 20 a day).</li></ul>
      <p class="muted">So steady work every day beats one big day. Help each other and the whole squad wins the weekly goal.</p></details>`;
    $("b-re").onclick=drawBoard;};
  draw(BOARD||st.get("sq-board",null));
  draw(await loadBoard());
}

/* ---------- start ---------- */
async function start(){
  if(!ME)return showLogin();
  $("login").hidden=true;$("app").hidden=false;$("tabs").hidden=false;$("who").hidden=false;$("who").textContent="👤 "+ME.nick;
  Q=st.get("sq-q",null);
  showTab(Q?(Q.mode==="fix"?"fix":"today"):"today");
  flush();loadBoard().then(()=>{if(TAB==="today"&&!Q)drawToday()});
}
(async()=>{
  const [idx,cfg]=await Promise.all([fetch("../data/index.json",{cache:"no-store"}).then(r=>r.json()),fetch("../data/config.json",{cache:"no-store"}).then(r=>r.json()).catch(()=>({}))]);
  CFG=cfg||{};const t=todayISO();
  const dates=(idx.dates||[]).filter(d=>d<=t&&d>=addDays(t,-13)).sort().reverse();
  const sets=(await Promise.all(dates.map(d=>fetch(`../data/daily/${d}.json`).then(r=>r.ok?r.json():null).catch(()=>null)))).filter(Boolean);
  PAPERS=sets.flatMap(s=>(s.papers||[]).map((qs,k)=>({pid:s.date+"-p"+(k+1),k:k+1,date:s.date,subjects:s.subjects||[],qs:qs.filter(q=>q.options)}))).filter(p=>p.qs.length);
  start();
  addEventListener("online",flush);
})();
