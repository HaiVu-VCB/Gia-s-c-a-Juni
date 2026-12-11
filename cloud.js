/* Gia sư của Juni – sign-in and cloud save (Firebase, free Spark plan).
   Juni's scores, rewards, goals and mistakes are kept in Firestore under users/{uid}, readable only by her account. */
window.JUNI_FIREBASE = window.JUNI_FIREBASE || null; // set in firebase-config.js
window.JUNI_CLOUD = (function () {
  const CFG = window.JUNI_FIREBASE;
  const off = { enabled: false, ready: Promise.resolve(null), touch() {}, signOut() {} };
  if (!CFG || !window.firebase) return off;
  let auth, db;
  try { firebase.initializeApp(CFG); auth = firebase.auth(); db = firebase.firestore(); } catch (e) { return off; }
  const $ = id => document.getElementById(id);
  const SYNC = k => k === "juni-results" || k === "juni-wrong" || k === "juni-lang" || /^juni-(goal|teach|paper|session)-/.test(k);
  const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  let uid = null, timer = null, dirty = new Set();

  function showLogin(msg) {
    const L = $("login"); if (!L) return;
    L.hidden = false; document.body.style.overflow = "hidden";
    $("li-msg").textContent = msg || "";
  }
  function hideLogin() { const L = $("login"); if (L) L.hidden = true; document.body.style.overflow = ""; }

  /* merge two copies of one day's results: keep the more complete version of each paper */
  const size = p => (p && p.items ? p.items.length : 0) * 2 + (p && p.reviewed ? 1 : 0);
  const better = (a, b) => (size(b) > size(a) ? b : a) || a || b;
  function mergeDay(a, b) {
    if (!a) return b; if (!b) return a;
    const main = better(a, b);
    const out = Object.assign({}, main);
    const n = Math.max((a.bonus || []).length, (b.bonus || []).length);
    if (n) out.bonus = Array.from({ length: n }, (_, i) => better((a.bonus || [])[i], (b.bonus || [])[i]) || null);
    if (a.wk || b.wk) out.wk = better(a.wk, b.wk);
    if (a.practice || b.practice) out.practice = ((a.practice && a.practice.n) || 0) >= ((b.practice && b.practice.n) || 0) ? a.practice : b.practice;
    return out;
  }

  async function pull() {
    const base = db.collection("users").doc(uid);
    const [stateDoc, resSnap] = await Promise.all([base.collection("state").doc("main").get(), base.collection("results").get()]);
    // results by date
    const local = get("juni-results") || {};
    resSnap.forEach(d => { local[d.id] = mergeDay(local[d.id], d.data().r); });
    localStorage.setItem("juni-results", JSON.stringify(local));
    // other keys
    const kv = (stateDoc.exists && stateDoc.data().kv) || {};
    Object.entries(kv).forEach(([k, v]) => {
      if (k === "juni-wrong") { const W = Object.assign({}, JSON.parse(v), get("juni-wrong") || {}); localStorage.setItem(k, JSON.stringify(W)); }
      else if (localStorage.getItem(k) == null) localStorage.setItem(k, v);
    });
    // send anything that only existed on this phone
    Object.keys(local).forEach(d => dirty.add("r:" + d));
    dirty.add("state"); await push();
  }

  async function push() {
    if (!uid || !dirty.size) return;
    const todo = [...dirty]; dirty.clear();
    const base = db.collection("users").doc(uid);
    const batch = db.batch(); const R = get("juni-results") || {};
    todo.filter(x => x.startsWith("r:")).forEach(x => { const d = x.slice(2); if (R[d]) batch.set(base.collection("results").doc(d), { r: R[d], at: Date.now() }); });
    if (todo.includes("state")) {
      const kv = {}; const cut = new Date(Date.now() - 4 * 864e5).toISOString().slice(0, 10);
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!SYNC(k) || k === "juni-results") continue;
        if (/^juni-(session|paper)-/.test(k) && k.slice(-10) < cut && !/\d{4}-\d{2}-\d{2}-/.test(k.slice(-14))) continue;
        kv[k] = localStorage.getItem(k);
      }
      batch.set(base.collection("state").doc("main"), { kv, at: Date.now() });
    }
    try { await batch.commit(); setStatus("saved"); } catch (e) { todo.forEach(x => dirty.add(x)); setStatus("offline"); }
  }
  function setStatus(s) { const el = $("cloud-status"); if (el) el.textContent = s === "saved" ? "☁️ Saved to your account" : "☁️ Will save when online"; }

  function touch(k) {
    if (!uid || !SYNC(k)) return;
    if (k === "juni-results") { const R = get("juni-results") || {}; const t = new Date().toISOString().slice(0, 10); Object.keys(R).filter(d => d >= addDaysISO(t, -2)).forEach(d => dirty.add("r:" + d)); }
    else dirty.add("state");
    clearTimeout(timer); timer = setTimeout(push, 1500);
  }
  const addDaysISO = (iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);
  window.addEventListener("online", () => { dirty.add("state"); push(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) push(); });

  const ready = new Promise(resolve => {
    auth.onAuthStateChanged(async u => {
      if (!u) { uid = null; showLogin(); return; }
      uid = u.uid; hideLogin();
      const who = $("cloud-who"); if (who) who.textContent = u.email || "";
      try { await pull(); } catch (e) { setStatus("offline"); }
      resolve(u);
    });
  });

  document.addEventListener("submit", async e => {
    if (e.target.id !== "li-form") return; e.preventDefault();
    const em = $("li-email").value.trim(), pw = $("li-pass").value;
    $("li-go").disabled = true; $("li-msg").textContent = "Signing in…";
    try { await auth.signInWithEmailAndPassword(em, pw); }
    catch (err) { $("li-msg").textContent = /network/i.test(err.code || "") ? "No internet – try again." : "Email or password is not right. Ask Mum if you forgot."; }
    $("li-go").disabled = false;
  });

  async function signOut() {
    await push();
    for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k && k.startsWith("juni-")) localStorage.removeItem(k); }
    await auth.signOut(); location.reload();
  }
  return { enabled: true, ready, touch, signOut };
})();
