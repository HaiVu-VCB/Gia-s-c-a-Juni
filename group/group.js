/* Study Squad – group study page. Uses the same daily papers as Juni's app.
   Results go to Mum's Google Sheet (Apps Script); boards and messages are read back from it.
   Phone notifications use Firebase Cloud Messaging when push-config.json is filled in. */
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
const vnd=n=>Math.round(n||0).toLocaleString("vi-VN")+" đ";
const POLL_MS=20000;

let CFG={},PUSH={},PAPERS=[],ME=st.get("sq-me",null),TAB="today",Q=null,BOARD=st.get("sq-board",null),BTAB=st.get("sq-btab","pts"),pollT=null;

/* ---------- server ---------- */
function post(body){const out=st.get("sq-out",[]);out.push(body);st.set("sq-out",out);return flush()}
async function flush(){
  if(!CFG.url||!navigator.onLine||!ME)return;
  const out=st.get("sq-out",[]);if(!out.length)return;st.set("sq-out",[]);const keep=[];
  for(const b of out){try{await fetch(CFG.url,{method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({group:true,nick:ME.nick,code:ME.code,...b})})}catch(e){keep.push(b)}}
  if(keep.length)st.set("sq-out",[...keep,...st.get("sq-out",[])]);
}
async function getJSON(params){const r=await fetch(CFG.url+"?"+new URLSearchParams(params),{cache:"no-store"});return r.json()}
async function loadBoard(paper){
  try{const b=await getJSON({action:"board",nick:ME.nick,code:ME.code,week:sundayOf(todayISO()),...(paper?{paper}:{})});
    if(b&&b.error==="login"){signOut();return null}
    if(b&&b.ok){noticeChanges(BOARD,b);BOARD=b;st.set("sq-board",b);const m=myRow(b);if(m&&m.avatar&&m.avatar!==ME.avatar){ME.avatar=m.avatar;st.set("sq-me",ME);$("who").textContent=ME.avatar+" "+ME.nick}}}catch(e){}
  return BOARD;
}

/* ---------- live updates: poll while the app is open ---------- */
function startPolling(){clearInterval(pollT);pollT=setInterval(async()=>{if(document.hidden||!ME||Q)return;await loadBoard();redraw()},POLL_MS)}
document.addEventListener("visibilitychange",async()=>{if(!document.hidden&&ME&&!Q){await loadBoard();redraw()}});
function redraw(){if(Q||!ME)return;if(TAB==="board")drawBoardFrom(BOARD);else if(TAB==="today"&&!$("hard"))drawToday()}
function myRow(b){return b&&b.members&&ME&&b.members.find(m=>m.nick===ME.nick)}
function noticeChanges(old,nw){
  const seen=st.get("sq-seen","");const top=nw.inbox&&nw.inbox[0];const key=top?top.time+top.body:"";
  const fresh=top&&seen&&seen!==key;
  if(fresh)toast(top.title,top.body);
  if(top)st.set("sq-seen",key);
  const a=myRow(old),b=myRow(nw);
  if(!fresh&&a&&b&&old.week===nw.week){if(b.rank<a.rank)toast("You moved up! 🎉",`You're now #${b.rank} on the squad board.`);else if(b.rank>a.rank)toast("Someone passed you 💛",`You're #${b.rank} now. One more paper can win it back!`)}
}
function toast(title,body){const t=$("toast");t.innerHTML=`<b>${esc(title)}</b><br>${esc(body)}`;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,8000)}
$("toast").onclick=()=>{$("toast").hidden=true};

/* ---------- sign in and self sign-up (needs the invite link) ---------- */
const urlInvite=new URLSearchParams(location.search).get("invite");
if(urlInvite)st.set("sq-invite",urlInvite.trim().toUpperCase());
const INVITE=st.get("sq-invite","");
let SU={avatar:null,likes:[],avatars:[],allLikes:[]};
function showLogin(mode){
  $("app").hidden=true;$("tabs").hidden=true;$("who").hidden=true;
  const su=INVITE&&mode!=="login";
  $("signup").hidden=!su;$("login").hidden=su;
  $("to-signup-wrap").hidden=!INVITE;$("no-invite").hidden=!!INVITE;
  if(su)prepSignup();
}
function signOut(){["sq-me","sq-board","sq-seen"].forEach(k=>localStorage.removeItem(k));ME=null;BOARD=null;clearInterval(pollT);showLogin("login")}
$("to-login").onclick=()=>showLogin("login");$("to-signup").onclick=()=>showLogin("signup");
async function prepSignup(){
  if(!CFG.url){$("s-msg").textContent="The squad is not set up yet.";return}
  if(!SU.avatars.length){
    try{const c=await getJSON({action:"check",invite:INVITE});
      if(!c.invite){$("signup").innerHTML=`<h2>This invite link isn't working</h2><p class="muted">Ask your group leader for a new invite link.</p><button class="linkbtn" id="to-login2">I already have a profile</button>`;$("to-login2").onclick=()=>showLogin("login");return}
      SU.avatars=c.avatars;SU.allLikes=c.likes;SU.group=c.group;
    }catch(e){$("s-msg").textContent="Can't reach the squad right now. Check your internet.";return}
  }
  $("s-av").className="pick av";
  $("s-av").innerHTML=SU.avatars.map(a=>`<button type="button" data-av="${a}" aria-pressed="${a===SU.avatar}" aria-label="avatar ${a}">${a}</button>`).join("");
  $("s-likes").innerHTML=SU.allLikes.map(l=>`<button type="button" data-like="${esc(l)}" aria-pressed="${SU.likes.includes(l)}">${esc(l)}</button>`).join("");
}
$("s-av").addEventListener("click",e=>{const b=e.target.closest("[data-av]");if(b){SU.avatar=b.dataset.av;prepSignup()}});
$("s-likes").addEventListener("click",e=>{const b=e.target.closest("[data-like]");if(!b)return;const l=b.dataset.like;
  if(SU.likes.includes(l))SU.likes=SU.likes.filter(x=>x!==l);else if(SU.likes.length<3)SU.likes.push(l);prepSignup()});
const NICK_RE=/^[\p{L}\p{N} _.-]{2,16}$/u;
let nickT=null;
$("s-nick").addEventListener("input",()=>{clearTimeout(nickT);const n=$("s-nick").value.replace(/\s+/g," ").trim();const m=$("s-nickmsg");
  if(!n){m.textContent="";return}
  if(!NICK_RE.test(n)){m.textContent="2 to 16 letters or numbers, please.";return}
  m.textContent="Checking…";nickT=setTimeout(async()=>{try{const c=await getJSON({action:"check",invite:INVITE,nick:n});m.textContent=c.taken?"😕 Someone already has that nickname. Try another.":"✅ That nickname is free!"}catch(e){m.textContent=""}},500)});
$("s-go").onclick=async()=>{
  const nick=$("s-nick").value.replace(/\s+/g," ").trim(),code=$("s-code").value.trim(),code2=$("s-code2").value.trim(),msg=$("s-msg");
  if(!NICK_RE.test(nick)){msg.textContent="Choose a nickname (2 to 16 letters or numbers).";return}
  if(!SU.avatar){msg.textContent="Pick an avatar.";return}
  if(!/^\d{4}$/.test(code)){msg.textContent="Your PIN must be 4 digits.";return}
  if(code!==code2){msg.textContent="The two PINs don't match.";return}
  msg.textContent="Creating your profile…";$("s-go").disabled=true;
  try{
    const c=await getJSON({action:"check",invite:INVITE,nick});
    if(c.taken){msg.textContent="Someone already has that nickname. Try another.";$("s-go").disabled=false;return}
    await fetch(CFG.url,{method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({group:true,kind:"signup",invite:INVITE,nick,code,avatar:SU.avatar,likes:SU.likes})});
    for(let i=0;i<4;i++){const r=await getJSON({action:"login",nick,code});if(r.ok){ME={nick:r.nick,code,group:r.group,avatar:r.avatar};st.set("sq-me",ME);start();return}await new Promise(ok=>setTimeout(ok,1500))}
    msg.textContent="Couldn't create your profile. Try again in a minute.";
  }catch(e){msg.textContent="Can't reach the squad right now. Check your internet."}
  $("s-go").disabled=false;
};
$("l-go").onclick=async()=>{
  const nick=$("l-nick").value.trim(),code=$("l-code").value.trim();
  if(!nick||!code){$("l-msg").textContent="Type your nickname and PIN.";return}
  if(!CFG.url){$("l-msg").textContent="The squad is not set up yet. Ask your group leader.";return}
  $("l-msg").textContent="Checking…";
  try{const r=await getJSON({action:"login",nick,code});
    if(!r.ok){$("l-msg").textContent="That nickname and PIN don't match. Try again.";return}
    ME={nick:r.nick||nick,code,group:r.group,avatar:r.avatar};st.set("sq-me",ME);start();
  }catch(e){$("l-msg").textContent="Can't reach the squad right now. Check your internet."}
};
$("who").onclick=()=>{if(confirm("Sign out of Study Squad on this phone?"))signOut()};

/* ---------- tabs ---------- */
["today","fix","board"].forEach(t=>$("t-"+t).onclick=()=>showTab(t));
function showTab(t){TAB=t;["today","fix","board"].forEach(x=>{$("t-"+x).setAttribute("aria-selected",x===t);$("p-"+x).hidden=x!==t});
  if(t==="today")drawToday();if(t==="fix")drawFix();if(t==="board")drawBoard();window.scrollTo(0,0)}

/* ---------- notifications ---------- */
const isIOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
const standalone=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
function pushState(){
  if(!PUSH.firebase||!PUSH.vapidKey)return"off";
  if(isIOS&&!standalone())return"ios-home";
  if(!("Notification" in window)||!("serviceWorker" in navigator))return"unsupported";
  if(Notification.permission==="granted"&&st.get("sq-push-ok",false))return"on";
  if(Notification.permission==="denied")return"denied";
  return"ask";
}
function pushCard(){const s=pushState();
  if(s==="off"||s==="on")return"";
  const txt={"ios-home":`To get messages from Cô Hài on your iPhone: in Safari tap <b>Share</b>, then <b>Add to Home Screen</b>, and open Study Squad from your home screen.`,
    unsupported:"This browser can't show notifications. Messages from Cô Hài still appear here in the app.",
    denied:"Notifications are blocked. Turn them on for this site in your phone settings to hear from Cô Hài.",
    ask:"Get a ping when you move up, when someone passes you, and the 8 pm squad summary."}[s];
  return`<div class="card"><h2>🔔 Notifications</h2><p class="muted" style="margin-top:0">${txt}</p>${s==="ask"?`<button class="primary" id="push-on">Turn on notifications</button> <span id="push-msg" class="muted"></span>`:""}</div>`}
function loadFirebase(){if(window.firebase&&firebase.messaging)return Promise.resolve();
  const v="10.12.2",add=s=>new Promise((ok,no)=>{const x=document.createElement("script");x.src=`https://www.gstatic.com/firebasejs/${v}/${s}`;x.onload=ok;x.onerror=no;document.head.appendChild(x)});
  return add("firebase-app-compat.js").then(()=>add("firebase-messaging-compat.js"))}
async function pushToken(){
  const reg=await navigator.serviceWorker.register("sw.js?cfg="+encodeURIComponent(JSON.stringify(PUSH.firebase)));
  await navigator.serviceWorker.ready;await loadFirebase();
  const app=firebase.apps.length?firebase.app():firebase.initializeApp(PUSH.firebase);const msg=firebase.messaging(app);
  const token=await msg.getToken({vapidKey:PUSH.vapidKey,serviceWorkerRegistration:reg});
  if(!pushToken.hooked){pushToken.hooked=1;msg.onMessage(p=>{const n=p.notification||{};toast(n.title||"Study Squad",n.body||"");loadBoard().then(redraw)})}
  if(token&&token!==st.get("sq-token","")){post({kind:"token",token});st.set("sq-token",token)}
  return token;
}
async function enablePush(){
  const m=$("push-msg");if(m)m.textContent="Setting up…";
  try{const perm=await Notification.requestPermission();if(perm!=="granted"){if(m)m.textContent="Not allowed.";return}
    if(!await pushToken())throw new Error("no token");
    st.set("sq-push-ok",true);toast("Notifications on 🔔","You'll hear from Cô Hài on this phone.");redraw();
  }catch(e){if(m)m.textContent="Couldn't turn on: "+(e.message||e)}
}
function resumePush(){if(pushState()==="on")pushToken().catch(()=>{})}
document.addEventListener("click",e=>{if(e.target.id==="push-on")enablePush()});

/* ---------- papers ---------- */
const RES=()=>st.get("sq-res",{});
function paperRow(p){const r=RES()[p.pid];
  return`<div class="paper"><div><b>Paper ${p.k}</b> · ${esc(p.subjects.map(short).join(" + "))}<br><span class="muted">${p.qs.length} questions · ${esc(fmt(p.date))}</span></div>${r?`<button data-see="${p.pid}">✓ ${r.score}/${r.max}</button>`:`<button class="primary" data-go="${p.pid}">Start</button>`}</div>`}
function inboxCard(){const xs=(BOARD&&BOARD.inbox||[]).slice(0,3);if(!xs.length)return"";
  return`<div class="card"><h2>💌 From Cô Hài</h2>${xs.map(m=>`<div class="exp"><p style="margin:0"><b>${esc(m.title)}</b> <span class="muted">· ${esc(m.time)}</span></p><p style="margin:2px 0 0">${esc(m.body)}</p></div>`).join("")}</div>`}
function drawToday(){
  if(Q)return drawQuiz();
  const t=todayISO();const dates=[...new Set(PAPERS.map(p=>p.date))].sort().reverse();
  const latest=dates[0];const newest=PAPERS.filter(p=>p.date===latest),older=PAPERS.filter(p=>p.date!==latest);
  const R=RES();const doneToday=Object.values(R).some(r=>r.at===t);
  const team=BOARD&&BOARD.team;const me=myRow(BOARD);
  $("p-today").innerHTML=`
  <p style="margin:4px 0 0">Hi <b>${esc(ME.nick)}</b>! ${doneToday?"You've studied today. Nice work 💪":"One paper today keeps your streak going 🔥"}${me?` You're <b>#${me.rank}</b> this week.`:""}</p>
  ${inboxCard()}
  ${team?`<div class="card"><h2>🤝 Squad goal this week</h2><div class="bar"><i style="width:${Math.min(100,Math.round(team.papers/team.goal*100))}%"></i></div><p class="muted" style="margin:6px 0 0">${team.papers} of ${team.goal} papers done together. Every paper you finish counts for everyone.</p></div>`:""}
  <div class="card"><h2>📚 ${latest===t?"Today's papers":"Latest papers"}</h2><p class="muted" style="margin-top:0">Everyone in the squad does the same papers, so you can talk about them together.</p>${newest.map(paperRow).join("")||`<p class="muted">No papers yet.</p>`}</div>
  ${older.length?`<details class="card"><summary><b>Catch up on earlier days</b></summary>${older.map(paperRow).join("")}</details>`:""}
  ${pushCard()}`;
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
    <p style="margin:10px 0 0"><button class="linkbtn" data-quit>Stop for now</button></p></div>`;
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
    const p=PAPERS.find(x=>x.pid===Q.pid);let score=0;const wrong=[],tp={};
    Q.items.forEach((it,k)=>{const ok=Q.ans[k]===it.q.answer;const key=it.q.subject+"|"+it.q.topic;
      tp[key]=tp[key]||{s:it.q.subject,t:it.q.topic,n:0,w:0};tp[key].n++;
      if(ok)score++;else{tp[key].w++;wrong.push(it.i);W[Q.pid+"-"+it.i]={pid:Q.pid,i:it.i}}});
    const R=RES();R[Q.pid]={score,max:Q.items.length,ans:Q.ans,wrong,at:todayISO()};st.set("sq-res",R);st.set("sq-wrong",W);
    post({kind:"paper",date:p.date,paper:Q.pid,score,max:Q.items.length,secs:Math.round((Date.now()-Q.t0)/1000),wrong,topics:Object.values(tp)});
    const pid=Q.pid;Q=null;localStorage.removeItem("sq-q");showResult(pid,true);
  }else{
    let fixed=0;const res=Q.items.map((it,k)=>{const ok=Q.ans[k]===it.q.answer;if(ok){fixed++;delete W[it.key]}return{...it,ok,a:Q.ans[k]}});
    st.set("sq-wrong",W);if(fixed)post({kind:"fix",fixed});
    Q=null;localStorage.removeItem("sq-q");
    $("p-fix").innerHTML=`<div class="card"><h2>${fixed?`🛠️ You fixed ${fixed} of ${res.length}!`:"Keep going, you'll get them"}</h2><p class="muted" style="margin-top:0">${fixed?`+${Math.min(20,fixed*2)} points and ${vnd(fixed*2000)}. `:""}Questions you got right are gone from your list. Read the explanation for the rest.</p>
      ${res.filter(x=>!x.ok).map(x=>explainBlock(x.q,x.a)).join("")}<button class="primary" id="fx-back">Done</button></div>`;
    $("fx-back").onclick=drawFix;setTimeout(()=>loadBoard(),1500);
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
  const hd=b&&b.hard&&b.hard.paper===pid?b.hard:null;
  h.innerHTML=`<h2>🧠 Hardest for the squad</h2>`+(!hd||!hd.n?`<p class="muted">No results yet. Check back when more friends have done this paper.</p>`:
    hd.q.length?`<p class="muted" style="margin-top:0">${hd.n} ${hd.n===1?"person has":"people have"} done this paper. Talk these through together:</p>`+hd.q.map(x=>{const q=p.qs[x.i];return q?`<details class="exp"><summary><b>Q${x.i+1}</b> · ${Math.round(x.wrong/hd.n*100)}% of the squad got it wrong</summary><p style="margin:4px 0">${esc(q.q)}</p><p style="margin:0;color:var(--good)">Answer: ${esc(q.options[q.answer])}</p><p style="margin:4px 0 0">${esc(q.explain_en||"")}</p></details>`:""}).join(""):`<p>Nobody got anything wrong. Amazing squad! 🎉</p>`);
}

/* ---------- fix mistakes ---------- */
function wrongList(){const W=st.get("sq-wrong",{});return Object.entries(W).map(([key,w])=>{const p=PAPERS.find(x=>x.pid===w.pid);return p&&p.qs[w.i]?{key,q:p.qs[w.i],i:w.i}:null}).filter(Boolean)}
function drawFix(){
  if(Q&&Q.mode==="fix")return drawQuiz();
  const L=wrongList();
  $("p-fix").innerHTML=`<div class="card"><h2>🛠️ Fix mistakes</h2>
    <p class="muted" style="margin-top:0">Questions you got wrong come back here. Each one you now get right is <b>+2 points</b> and <b>2.000 đ</b>, and leaves your list.</p>
    <p class="big" style="margin:6px 0">${L.length}</p><p style="margin:0 0 12px">${L.length===1?"question":"questions"} to fix</p>
    ${L.length?`<button class="primary" id="fx-go">Fix ${Math.min(10,L.length)} now</button>`:`<p>Nothing to fix. 🎉 Do a paper on the Today tab.</p>`}</div>`;
  if(L.length)$("fx-go").onclick=()=>{const pick=L.sort(()=>Math.random()-.5).slice(0,10);Q={mode:"fix",items:pick,idx:0,ans:{},t0:Date.now()};st.set("sq-q",Q);drawQuiz()};
}

/* ---------- squad boards: points and money ---------- */
function badges(m){const b=[];if(m.streak>=3)b.push(`🔥 ${m.streak}-day streak`);if(m.perfect)b.push(`🎯 ${m.perfect} perfect`);if(m.fixed>=10)b.push("🛠️ Fixer");if(m.days>=5)b.push("📅 5 days");if(m.papers>=10)b.push("📚 10 papers");if(m.money&&m.money.topics)b.push(`🏅 ${m.money.topics} topic${m.money.topics>1?"s":""} mastered`);return b}
const medal=(r,v)=>r<=3&&v?["🥇","🥈","🥉"][r-1]:r;
function drawBoardFrom(b){
  const box=$("p-board");
  if(!b||!b.members){box.innerHTML=`<div class="card"><h2>🏆 Squad</h2><p class="muted">Can't load the board right now. Check your internet.</p><button id="b-re">Try again</button></div>`;$("b-re").onclick=drawBoard;return}
  const me=myRow(b)||{pts:0,vnd:0,days:0,papers:0,fixed:0,streak:0,perfect:0,rank:"–",rankVnd:"–",money:{day:0,fix:0,master:0,weekend:0}};
  const money=BTAB==="vnd";const list=money?b.members.slice().sort((x,y)=>y.vnd-x.vnd||x.nick.localeCompare(y.nick)):b.members;
  box.innerHTML=`
  <div class="card"><h2>🤝 Squad goal</h2><div class="bar"><i style="width:${Math.min(100,Math.round(b.team.papers/b.team.goal*100))}%"></i></div><p class="muted" style="margin:6px 0 0">${b.team.papers} of ${b.team.goal} papers this week${b.team.papers>=b.team.goal?" · Goal reached! 🎉":""}</p></div>
  <div class="card"><div class="seg" role="tablist"><button role="tab" data-bt="pts" aria-selected="${!money}">🏆 Points</button><button role="tab" data-bt="vnd" aria-selected="${money}">💰 Money</button></div>
    <p class="muted" style="margin:8px 0 0">${esc(b.group||"")} · week from ${esc(fmt(b.week))} · updates live · new week every Sunday</p>
    <table><thead><tr><th>#</th><th>Nickname</th><th class="n">${money?"Topics":"Days"}</th><th class="n">${money?"Earned":"Points"}</th></tr></thead><tbody>
    ${list.map(m=>{const r=money?m.rankVnd:m.rank,v=money?m.vnd:m.pts;return`<tr class="${m.nick===ME.nick?"me":""}"><td>${medal(r,v)}</td><td>${esc(m.avatar||"")} ${esc(m.nick)}${m.streak>=3?` <span title="streak">🔥${m.streak}</span>`:""}${m.likes&&m.likes.length?`<br><span class="likes">${esc(m.likes.join(" · "))}</span>`:""}</td><td class="n">${money?(m.money?m.money.topics:0):m.days}</td><td class="n"><b>${money?vnd(v):v}</b></td></tr>`}).join("")}</tbody></table>
    ${money?"":`<p class="muted" style="margin:8px 0 0">Squad average: <b>${b.avg}</b> points</p>`}</div>
  <div class="card"><h2>${esc(me.avatar||"⭐")} You · #${me.rank} in points · #${me.rankVnd} in money</h2>
    <p style="margin:0">${me.pts} points · ${me.papers} papers · ${me.fixed} fixed · streak ${me.streak} 🔥</p>
    <p style="margin:4px 0 0">💰 <b>${vnd(me.vnd)}</b> this week <span class="muted">(study days ${vnd(me.money.day)} · fixes ${vnd(me.money.fix)} · topics ${vnd(me.money.master)} · weekend ${vnd(me.money.weekend)})</span></p>
    <div>${badges(me).map(x=>`<span class="badge">${x}</span>`).join("")||`<span class="muted">Badges appear as you study: 🔥 3-day streak, 🎯 perfect paper, 🛠️ 10 fixes, 📅 5 days, 📚 10 papers, 🏅 topic mastered.</span>`}</div></div>
  ${pushCard()}
  <details class="card"><summary><b>How points and money work</b></summary>
    <p style="margin:8px 0 0"><b>Points</b> (for the points board)</p><ul style="margin:0;padding-left:20px">
    <li>Each paper: 1 point per correct answer + 5 for finishing it (first try only).</li><li>Each day you study: +10.</li><li>Each old mistake you fix: +2 (up to 20 a day).</li></ul>
    <p style="margin:8px 0 0"><b>Money</b> (same rules as Juni, up to 250.000 đ a week)</p><ul style="margin:0;padding-left:20px">
    <li>Each day you do at least one paper: 10.000 đ.</li><li>Each old mistake you now get right: 2.000 đ (up to 40.000 đ a week).</li>
    <li>Master a topic (80% or more on 3 different days): 30.000 đ (up to 60.000 đ a week).</li><li>Saturday and Sunday: up to 25.000 đ each day, by your % correct.</li></ul>
    <p class="muted">Steady work every day beats one big day. Help each other and the whole squad wins the weekly goal.</p></details>`;
}
document.addEventListener("click",e=>{const t=e.target.closest("[data-bt]");if(t){BTAB=t.dataset.bt;st.set("sq-btab",BTAB);drawBoardFrom(BOARD)}});
async function drawBoard(){drawBoardFrom(BOARD);drawBoardFrom(await loadBoard()||BOARD)}

/* ---------- start ---------- */
async function start(){
  if(!ME)return showLogin();
  $("login").hidden=true;$("signup").hidden=true;$("app").hidden=false;$("tabs").hidden=false;$("who").hidden=false;
  if(location.search)history.replaceState(null,"",location.pathname);
  $("who").textContent=(ME.avatar||"👤")+" "+ME.nick;
  Q=st.get("sq-q",null);
  showTab(Q?(Q.mode==="fix"?"fix":"today"):"today");
  flush();await loadBoard();redraw();startPolling();resumePush();
}
(async()=>{
  const j=(u,d)=>fetch(u,{cache:"no-store"}).then(r=>r.ok?r.json():d).catch(()=>d);
  const [idx,cfg,push]=await Promise.all([j("../data/index.json",{dates:[]}),j("../data/config.json",{}),j("push-config.json",{})]);
  CFG=cfg||{};PUSH=push||{};const t=todayISO();
  const dates=(idx.dates||[]).filter(d=>d<=t&&d>=addDays(t,-13)).sort().reverse();
  const sets=(await Promise.all(dates.map(d=>j(`../data/daily/${d}.json`,null)))).filter(Boolean);
  PAPERS=sets.flatMap(s=>(s.papers||[]).map((qs,k)=>({pid:s.date+"-p"+(k+1),k:k+1,date:s.date,subjects:s.subjects||[],qs:qs.filter(q=>q.options)}))).filter(p=>p.qs.length);
  start();
  addEventListener("online",flush);
})();
