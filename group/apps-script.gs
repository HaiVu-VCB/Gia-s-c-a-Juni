// Gia sư của Juni – nhận kết quả từ trang của Juni VÀ trang Nhóm học, ghi vào Google Sheet này.
// Dán toàn bộ mã này thay cho mã cũ, rồi Deploy > Manage deployments > Edit > New version.
const KEY = "315a6c6c5b271b79";

function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  if (d.group) return out(groupPost(d));
  if (d.key !== KEY) return out({ ok: false });
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const days = ss.getSheetByName("Days"), qs = ss.getSheetByName("Questions");
  const row = [new Date(), d.date, d.subjects, d.score, d.max, d.pts, d.secs, d.n, d.wrong, d.reviewed ? "Yes" : "No"];
  const dates = days.getRange(1, 2, days.getLastRow(), 1).getDisplayValues().map(r => r[0]);
  const at = dates.indexOf(d.date);
  if (at > 0) days.getRange(at + 1, 1, 1, row.length).setValues([row]); else days.appendRow(row);
  const qd = qs.getLastRow() > 1 ? qs.getRange(2, 1, qs.getLastRow() - 1, 1).getDisplayValues().map(r => r[0]) : [];
  if (qd.indexOf(d.date) < 0 && d.items && d.items.length) {
    const rows = d.items.map((x, i) => [d.date, i + 1, x.id, x.subject, x.topic, x.type, x.m, x.g, x.g >= x.m ? "Yes" : "No", Math.round(x.ms / 1000), x.rev ? "Yes" : "", x.hard ? "Yes" : "", String(x.a == null ? "" : x.a).slice(0, 500)]);
    qs.getRange(qs.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
  }
  return out({ ok: true });
}

/* ======================= NHÓM HỌC (Study Squad) =======================
   Tab "Members"     : A Nick (biệt danh) | B Code (mã 4 số) | C Active (Yes/No) | D Group (tên nhóm cùng lớp/trình độ, ví dụ Y10A)
   Tab "GroupConfig" : B1 mục tiêu số đề/tuần của mỗi nhóm (mặc định 50) | B2 link app (để bấm thông báo mở app)
   Các tab Group, Topics, Push, Messages tự tạo.
   Thông báo điện thoại: Project Settings > Script properties, thêm FCM_PROJECT_ID, FCM_CLIENT_EMAIL, FCM_PRIVATE_KEY
   (lấy từ Firebase > Project settings > Service accounts > Generate new private key). Rồi chạy hàm setup() một lần. */
const MH = ["Nick", "Code", "Active", "Group", "Avatar", "Likes", "Joined"];
const AVATARS = ["🦊","🐼","🐯","🐨","🦁","🐸","🐵","🦄","🐙","🦉","🐬","🐝","🌟","🚀","⚡","🌈"];
const LIKES = ["⚽ Sports","🎨 Art","🎵 Music","🎮 Games","📚 Reading","🧪 Science","💃 Dance","🍳 Cooking","🐶 Animals","✈️ Travel","🎬 Movies","💻 Coding"];
const GH = ["Time", "Nick", "Date", "Paper", "Score", "Max", "Secs", "Wrong", "Fixed", "Topics"];
const TZ = "Asia/Ho_Chi_Minh";
// Tiền thưởng: cùng quy tắc với Juni (data/rewards.json). Teach Mum và mục tiêu tuần cần PIN bố mẹ nên chưa có ở bản nhóm.
const REW = { day: 10000, fix: 2000, fixMax: 40000, master: 30000, masterMax: 60000, weekend: 25000, cap: 250000 };

const MSG = {
  up: [
    "🎉 Giỏi quá {nick} ơi! Con vừa vượt lên hạng {rank} rồi đó. Cô tự hào về con lắm!",
    "🚀 {nick} thăng hạng {rank}! Sự chăm chỉ của con đang được đền đáp. Giữ vững phong độ nhé!",
    "🌟 Chúc mừng {nick} lên hạng {rank}! Mỗi đề con làm là một bước tiến. Cô thương con!"
  ],
  down: [
    "💛 {nick} ơi, con đang ở hạng {rank}, chỉ cần {gap} điểm nữa là lấy lại vị trí. Một đề nhỏ thôi là được. Cô tin con!",
    "🤗 Hạng {rank} chỉ là tạm thời thôi {nick} à. Thêm {gap} điểm là con vượt lên lại rồi. Cô luôn ở bên con!",
    "🌱 Các bạn đang tăng tốc đó {nick}. Nghỉ ngơi xong con làm thêm một đề nhé, chỉ cần {gap} điểm thôi. Cô chờ tin vui của con!"
  ],
  night: "📊 Tổng kết 20h: hôm nay {n}/{m} bạn đã học. Điểm trung bình tuần của nhóm: {avg}. {extra}",
  nudge: [
    "💪 {nick} ơi, tuần này con có {pts} điểm, trung bình nhóm là {avg}. Thêm một đề trước khi ngủ là con chạm trung bình rồi. Cố lên bé yêu!",
    "🌸 Cô nhắc nhẹ {nick} nè: con chỉ còn cách điểm trung bình {gap} điểm thôi. 10 phút làm bài là đủ. Cố lên bé yêu!"
  ],
  nudgeIdle: "🌙 {nick} ơi, hôm nay cô chưa thấy con làm đề nào. Chỉ 10 phút thôi là giữ được chuỗi ngày học. Cố lên bé yêu, cô chờ con!"
};
const SIGN = " – Cô Hài";
function fill_(t, o) { return t.replace(/\{(\w+)\}/g, (_, k) => o[k] == null ? "" : o[k]); }
function pick_(a) { return a[Math.floor(Math.random() * a.length)]; }

function sheet_(name, head) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); if (head) sh.appendRow(head); }
  return sh;
}
function rows_(sh) { const n = sh.getLastRow(); return n > 1 ? sh.getRange(2, 1, n - 1, sh.getLastColumn()).getDisplayValues() : []; }
function members_() {
  return rows_(sheet_("Members", MH))
    .filter(r => r[0] && String(r[2] || "Yes").toLowerCase() !== "no")
    .map(r => ({ nick: String(r[0]).trim(), code: String(r[1]).trim(), group: String(r[3] || "").trim() || "Squad", avatar: r[4] || "", likes: String(r[5] || "").split("|").filter(String) }));
}
function auth_(nick, code) {
  nick = String(nick || "").trim().toLowerCase(); code = String(code || "").trim();
  return members_().find(x => x.nick.toLowerCase() === nick && x.code === code) || null;
}
function groupOf_(nick) { const m = members_().find(x => x.nick === nick); return m ? m.group : null; }
function vnToday_() { return Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd"); }
function addDays_(iso, n) { const t = new Date(iso + "T00:00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
function sundayOf_(iso) { return addDays_(iso, -new Date(iso + "T00:00:00Z").getUTCDay()); }
function cfg_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("GroupConfig");
  const g = sh ? parseInt(sh.getRange("B1").getDisplayValue(), 10) : 0;
  return { goal: g > 0 ? g : 50, link: sh ? sh.getRange("B2").getDisplayValue() : "" };
}

/* ---------- tự đăng ký bằng mã mời ----------
   Tab "Invites": A Invite (mã mời) | B Group | C Active (Yes/No). Link mời = link app + "?invite=MÃ". */
function invite_(code) {
  code = String(code || "").trim().toUpperCase(); if (!code) return null;
  const r = rows_(sheet_("Invites", ["Invite", "Group", "Active"])).find(x => String(x[0]).trim().toUpperCase() === code && String(x[2] || "Yes").toLowerCase() !== "no");
  return r ? String(r[1] || "Squad").trim() : null;
}
function cleanNick_(n) { return String(n || "").replace(/\s+/g, " ").trim(); }
function nickOk_(n) { return /^[\p{L}\p{N} _.-]{2,16}$/u.test(n); }
function nickTaken_(n) { n = n.toLowerCase(); return rows_(sheet_("Members", MH)).some(r => String(r[0]).trim().toLowerCase() === n); }
function check_(p) {
  const group = invite_(p.invite), nick = cleanNick_(p.nick);
  return { ok: true, invite: !!group, group: group, nickOk: nickOk_(nick), taken: nick ? nickTaken_(nick) : false, avatars: AVATARS, likes: LIKES };
}
function signup_(d) {
  const group = invite_(d.invite), nick = cleanNick_(d.nick), code = String(d.code || "").trim();
  if (!group) return { ok: false, error: "invite" };
  if (!nickOk_(nick)) return { ok: false, error: "nick" };
  if (!/^\d{4}$/.test(code)) return { ok: false, error: "code" };
  const avatar = AVATARS.indexOf(d.avatar) >= 0 ? d.avatar : AVATARS[0];
  const likes = (d.likes || []).filter(x => LIKES.indexOf(x) >= 0).slice(0, 3).join("|");
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    if (nickTaken_(nick)) return { ok: false, error: "taken" };
    sheet_("Members", MH).appendRow(["'" + nick, "'" + code, "Yes", group, avatar, likes, new Date()]);
  } finally { lock.releaseLock(); }
  try { send_(nick, "Chào mừng con! 👋", "Chào " + nick + ", cô Hài rất vui khi con vào nhóm " + group + ". Mỗi ngày một đề nhỏ thôi, cả nhóm cùng tiến bộ nhé!"); } catch (e) { }
  return { ok: true, nick: nick, group: group };
}
function profile_(me, d) {
  const sh = sheet_("Members", MH), rs = rows_(sh);
  const i = rs.findIndex(r => String(r[0]).trim() === me.nick); if (i < 0) return { ok: false };
  const avatar = AVATARS.indexOf(d.avatar) >= 0 ? d.avatar : rs[i][4];
  const likes = (d.likes || []).filter(x => LIKES.indexOf(x) >= 0).slice(0, 3).join("|");
  sh.getRange(i + 2, 5, 1, 2).setValues([[avatar, likes]]);
  return { ok: true };
}

function groupPost(d) {
  if (d.kind === "signup") return signup_(d);
  const me = auth_(d.nick, d.code);
  if (!me) return { ok: false, error: "login" };
  if (d.kind === "token") { saveToken_(me.nick, String(d.token || "")); return { ok: true }; }
  if (d.kind === "profile") return profile_(me, d);
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  let before, after;
  try {
    const sh = sheet_("Group", GH);
    const date = vnToday_();   // tính vào ngày nộp bài (làm bù đề cũ vẫn tính hôm nay)
    before = board_(me.group);
    if (d.kind === "fix") {
      const n = Math.max(0, Math.min(15, parseInt(d.fixed, 10) || 0));
      if (!n) return { ok: true };
      sh.appendRow([new Date(), me.nick, "'" + date, "fix", "", "", "", "", n, ""]);
    } else {
      const paper = String(d.paper || "").slice(0, 40);
      if (rows_(sh).some(r => r[1] === me.nick && r[3] === paper)) return { ok: true, dup: true };   // chỉ tính lần đầu
      const max = Math.max(1, Math.min(40, parseInt(d.max, 10) || 1));
      const score = Math.max(0, Math.min(max, parseInt(d.score, 10) || 0));
      const wrong = (d.wrong || []).map(Number).filter(x => x >= 0 && x < 40).join(",");
      const topics = (d.topics || []).slice(0, 40).map(t => ({ s: String(t.s).slice(0, 40), t: String(t.t).slice(0, 120), n: +t.n || 0, w: +t.w || 0 }));
      sh.appendRow([new Date(), me.nick, "'" + date, "'" + paper, score, max, Math.round(+d.secs || 0), "'" + wrong, "", JSON.stringify(topics)]);
    }
    after = board_(me.group);
  } finally { lock.releaseLock(); }
  try { if (d.kind !== "fix") topicsTab_(); } catch (e) { }
  try { rankNotify_(me.nick, before, after); } catch (e) { }
  return { ok: true };
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action === "check") return out(check_(p));
  if (p.action === "login") { const m = auth_(p.nick, p.code); return out({ ok: !!m, nick: m && m.nick, group: m && m.group, avatar: m && m.avatar, likes: m && m.likes, avatars: AVATARS, allLikes: LIKES }); }
  if (p.action === "board") {
    const m = auth_(p.nick, p.code);
    if (!m) return out({ ok: false, error: "login" });
    const b = board_(m.group, p.week);
    if (p.paper) b.hard = hard_(p.paper, m.group);
    b.inbox = inbox_(m.nick, m.group);
    return out(b);
  }
  return out({ ok: true });
}

/* ---------- bảng xếp hạng: điểm + tiền ---------- */
// Điểm nỗ lực: mỗi đề = số câu đúng + 5; mỗi ngày có học +10; mỗi câu sửa đúng +2 (tối đa 20/ngày).
function board_(group, week) {
  const conf = cfg_(), today = vnToday_();
  const start = /^\d{4}-\d{2}-\d{2}$/.test(week || "") ? week : sundayOf_(today), end = addDays_(start, 6);
  const mem = members_().filter(m => m.group === group), nicks = mem.map(m => m.nick);
  const st = {};
  mem.forEach(m => st[m.nick] = { avatar: m.avatar, likes: m.likes });
  nicks.forEach(n => st[n] = { nick: n, avatar: st[n].avatar, likes: st[n].likes, pts: 0, vnd: 0, papers: 0, days: 0, fixed: 0, perfect: 0, today: 0, _d: {}, _f: {}, _all: {}, _ev: [] });
  const rs = rows_(sheet_("Group", GH)).sort((a, b) => a[2].localeCompare(b[2]));
  let teamPapers = 0;
  const topicDays = {};   // nick -> topic -> số ngày ≥80%
  rs.forEach(r => {
    const s = st[r[1]]; if (!s) return;
    const date = r[2], inWeek = date >= start && date <= end;
    s._all[date] = 1;
    if (r[3] === "fix") { if (inWeek) { s._f[date] = (s._f[date] || 0) + (+r[8] || 0); s._d[date] = s._d[date] || { g: 0, m: 0, tp: {} }; } return; }
    const sc = +r[4] || 0, mx = +r[5] || 0;
    s._d2 = s._d2 || {}; const day = (s._d2[date] = s._d2[date] || { tp: {} });
    let tps = []; try { tps = JSON.parse(r[9] || "[]"); } catch (e) { }
    tps.forEach(t => { const k = t.s + "|" + t.t; day.tp[k] = day.tp[k] || { n: 0, c: 0 }; day.tp[k].n += t.n; day.tp[k].c += t.n - t.w; });
    if (!inWeek) return;
    const dd = (s._d[date] = s._d[date] || { g: 0, m: 0 }); dd.g += sc; dd.m += mx;
    s.papers++; s.pts += sc + 5; teamPapers++;
    if (date === today) s.today += sc + 5;
    if (mx && sc === mx) s.perfect++;
  });
  const list = Object.values(st).map(s => {
    const days = Object.keys(s._d).filter(d => s._d[d].m > 0);
    s.days = days.length; s.pts += 10 * s.days;
    if (s._d[today] && s._d[today].m > 0) s.today += 10;
    let fixPts = 0, fixN = 0;
    Object.keys(s._f).forEach(d => { fixN += s._f[d]; const p = Math.min(20, 2 * s._f[d]); fixPts += p; if (d === today) s.today += p; });
    s.fixed = fixN; s.pts += fixPts;
    // tiền theo quy tắc của Juni
    const vDay = REW.day * s.days, vFix = Math.min(REW.fixMax, REW.fix * fixN);
    let nMaster = 0; const cnt = {};
    Object.keys(s._d2 || {}).sort().forEach(d => {
      Object.keys(s._d2[d].tp).forEach(k => { const v = s._d2[d].tp[k]; if (v.n >= 3 && v.c / v.n >= 0.8) { cnt[k] = (cnt[k] || 0) + 1; if (cnt[k] === 3 && d >= start && d <= end) nMaster++; } });
    });
    const vMaster = Math.min(REW.masterMax, REW.master * nMaster);
    let vWeekend = 0;
    days.forEach(d => { const wd = new Date(d + "T00:00:00Z").getUTCDay(); if (wd === 0 || wd === 6) vWeekend += Math.round(REW.weekend * s._d[d].g / s._d[d].m / 500) * 500; });
    s.money = { day: vDay, fix: vFix, master: vMaster, weekend: vWeekend, topics: nMaster };
    s.vnd = Math.min(REW.cap, vDay + vFix + vMaster + vWeekend);
    let d = s._all[today] ? today : addDays_(today, -1), k = 0; while (s._all[d]) { k++; d = addDays_(d, -1); }
    s.streak = k; delete s._d; delete s._d2; delete s._f; delete s._all; delete s._ev; return s;
  });
  const byPts = list.slice().sort((a, b) => b.pts - a.pts || b.days - a.days || a.nick.localeCompare(b.nick));
  byPts.forEach(s => s.rank = 1 + list.filter(x => x.pts > s.pts).length);
  list.forEach(s => s.rankVnd = 1 + list.filter(x => x.vnd > s.vnd).length);
  const avg = list.length ? Math.round(list.reduce((a, s) => a + s.pts, 0) / list.length) : 0;
  return { ok: true, group: group, week: start, today: today, members: byPts, avg: avg, team: { papers: teamPapers, goal: conf.goal } };
}

function hard_(paper, group) {
  const nicks = new Set(members_().filter(m => m.group === group).map(m => m.nick));
  const xs = rows_(sheet_("Group", GH)).filter(r => r[3] === String(paper) && nicks.has(r[1]));
  const cnt = {};
  xs.forEach(r => String(r[7] || "").split(",").filter(String).forEach(i => cnt[i] = (cnt[i] || 0) + 1));
  return { paper: paper, n: xs.length, q: Object.keys(cnt).map(i => ({ i: +i, wrong: cnt[i] })).sort((a, b) => b.wrong - a.wrong).slice(0, 3) };
}

/* ---------- chủ đề sai nhiều (14 ngày gần nhất) → tab Topics ---------- */
function topicsTab_() {
  const from = addDays_(vnToday_(), -13), agg = {};
  rows_(sheet_("Group", GH)).forEach(r => {
    if (r[3] === "fix" || r[2] < from) return;
    let tps = []; try { tps = JSON.parse(r[9] || "[]"); } catch (e) { }
    tps.forEach(t => {
      const k = t.s + "|" + t.t, a = (agg[k] = agg[k] || { s: t.s, t: t.t, n: 0, w: 0, who: {}, all: {} });
      a.n += t.n; a.w += t.w; a.all[r[1]] = 1; if (t.w) a.who[r[1]] = 1;
    });
  });
  const out = Object.values(agg).map(a => [a.s, a.t, Object.keys(a.who).length, Object.keys(a.all).length, a.w, a.n, a.n ? Math.round(a.w / a.n * 100) : 0])
    .sort((x, y) => y[2] - x[2] || y[6] - x[6]);
  const sh = sheet_("Topics", null); sh.clear();
  const head = [["Subject", "Topic", "Students wrong", "Students tried", "Wrong answers", "Answers", "% wrong"]];
  sh.getRange(1, 1, 1, 7).setValues(head);
  if (out.length) sh.getRange(2, 1, out.length, 7).setValues(out);
  sh.getRange(1, 9).setValue("14 ngày gần nhất · cập nhật " + Utilities.formatDate(new Date(), TZ, "dd/MM HH:mm"));
}

/* ---------- thăng hạng / tụt hạng ---------- */
function rankNotify_(nick, before, after) {
  const B = {}, A = {};
  before.members.forEach(m => B[m.nick] = m); after.members.forEach(m => A[m.nick] = m);
  const me = A[nick], meB = B[nick]; if (!me || !meB) return;
  const passed = after.members.filter(o => o.nick !== nick && B[o.nick] && B[o.nick].pts >= meB.pts && o.pts < me.pts);
  if (!passed.length) return;
  const cache = CacheService.getScriptCache();
  if (!cache.get("up:" + nick)) { send_(nick, "Thăng hạng! 🎉", fill_(pick_(MSG.up), { nick: nick, rank: me.rank })); cache.put("up:" + nick, "1", 600); }
  passed.forEach(o => {
    if (o.pts <= 0 || cache.get("down:" + o.nick)) return;
    send_(o.nick, "Cô Hài nhắn con 💛", fill_(pick_(MSG.down), { nick: o.nick, rank: o.rank, gap: me.pts - o.pts + 1 }));
    cache.put("down:" + o.nick, "1", 7200);   // tối đa 1 tin tụt hạng / 2 giờ
  });
}

/* ---------- 20h mỗi tối (hàm chạy theo lịch) ---------- */
function nightly() {
  const groups = {}; members_().forEach(m => groups[m.group] = 1);
  Object.keys(groups).forEach(g => {
    const b = board_(g), ms = b.members; if (!ms.length) return;
    const studied = ms.filter(m => m.today > 0);
    const best = studied.slice().sort((x, y) => y.today - x.today)[0];
    const extra = best ? "Chăm nhất hôm nay: " + best.nick + " (+" + best.today + " điểm) 👏" : "Ngày mai cả nhóm cùng cố gắng nhé!";
    send_("group:" + g, "Tổng kết tối nay 📊", fill_(MSG.night, { n: studied.length, m: ms.length, avg: b.avg, extra: extra }));
    ms.filter(m => m.pts < b.avg).forEach(m => {
      const t = m.today > 0 ? pick_(MSG.nudge) : MSG.nudgeIdle;
      send_(m.nick, "Cô Hài nhắc nhẹ 🌸", fill_(t, { nick: m.nick, pts: m.pts, avg: b.avg, gap: b.avg - m.pts }));
    });
  });
}
// Chạy hàm này MỘT LẦN (Run > setup) để bật lịch 20h tối.
function setup() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === "nightly").forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger("nightly").timeBased().everyDays(1).atHour(20).nearMinute(0).inTimezone(TZ).create();
  sheet_("Members", MH).getRange(1, 1, 1, MH.length).setValues([MH]); sheet_("Group", GH);
  const inv = sheet_("Invites", ["Invite", "Group", "Active"]);
  if (inv.getLastRow() < 2) inv.appendRow(["Y10-" + Math.random().toString(36).slice(2, 6).toUpperCase(), "Y10", "Yes"]); sheet_("Push", ["Nick", "Token", "Updated"]); sheet_("Messages", ["Time", "To", "Title", "Body"]);
}

/* ---------- hộp thư + thông báo điện thoại (Firebase Cloud Messaging) ---------- */
function inbox_(nick, group) {
  return rows_(sheet_("Messages", ["Time", "To", "Title", "Body"])).filter(r => r[1] === nick || r[1] === "group:" + group)
    .slice(-15).reverse().map(r => ({ time: r[0], title: r[2], body: r[3] }));
}
function saveToken_(nick, token) {
  if (!token || token.length > 400) return;
  const sh = sheet_("Push", ["Nick", "Token", "Updated"]), rs = rows_(sh);
  const at = rs.findIndex(r => r[1] === token);
  if (at >= 0) sh.getRange(at + 2, 1, 1, 3).setValues([[nick, token, new Date()]]); else sh.appendRow([nick, token, new Date()]);
}
function send_(to, title, body) {
  body = body + SIGN;
  sheet_("Messages", ["Time", "To", "Title", "Body"]).appendRow(["'" + Utilities.formatDate(new Date(), TZ, "dd/MM HH:mm"), to, title, body]);
  const nicks = to.indexOf("group:") === 0 ? members_().filter(m => "group:" + m.group === to).map(m => m.nick) : [to];
  const toks = rows_(sheet_("Push", ["Nick", "Token", "Updated"])).filter(r => nicks.indexOf(r[0]) >= 0).map(r => r[1]);
  if (toks.length) fcm_(toks, title, body);
}
function fcm_(tokens, title, body) {
  const P = PropertiesService.getScriptProperties(), pid = P.getProperty("FCM_PROJECT_ID");
  const access = fcmToken_(); if (!pid || !access) return;
  const link = cfg_().link;
  const reqs = tokens.map(t => ({
    url: "https://fcm.googleapis.com/v1/projects/" + pid + "/messages:send", method: "post", contentType: "application/json",
    headers: { Authorization: "Bearer " + access }, muteHttpExceptions: true,
    payload: JSON.stringify({ message: { token: t, notification: { title: title, body: body }, webpush: link ? { fcm_options: { link: link } } : {} } })
  }));
  const res = UrlFetchApp.fetchAll(reqs);
  const dead = tokens.filter((t, i) => res[i].getResponseCode() === 404 || /UNREGISTERED|INVALID_ARGUMENT/.test(res[i].getContentText()));
  if (dead.length) { const sh = sheet_("Push"), rs = rows_(sh); for (let i = rs.length - 1; i >= 0; i--) if (dead.indexOf(rs[i][1]) >= 0) sh.deleteRow(i + 2); }
}
// Sửa các lỗi dán khóa thường gặp: dán cả file JSON, thừa dấu ngoặc kép, "\n" dạng chữ, mất xuống dòng.
function pem_(raw) {
  if (!raw) return null;
  let k = String(raw).trim();
  if (k.charAt(0) === "{") { try { k = JSON.parse(k).private_key || ""; } catch (e) { } }
  k = k.replace(/^["']+|["',]+$/g, "").replace(/\\n/g, "\n");
  const body = k.replace(/-----(BEGIN|END) PRIVATE KEY-----/g, "").replace(/[^A-Za-z0-9+/=]/g, "");
  if (!body) return null;
  return "-----BEGIN PRIVATE KEY-----\n" + body.match(/.{1,64}/g).join("\n") + "\n-----END PRIVATE KEY-----\n";
}
function fcmToken_() {
  const c = CacheService.getScriptCache(), hit = c.get("fcm_access"); if (hit) return hit;
  const P = PropertiesService.getScriptProperties(), email = P.getProperty("FCM_CLIENT_EMAIL");
  let key = pem_(P.getProperty("FCM_PRIVATE_KEY")); if (!email || !key) return null;
  const now = Math.floor(Date.now() / 1000), b64 = s => Utilities.base64EncodeWebSafe(s).replace(/=+$/, "");
  const head = b64(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64(JSON.stringify({ iss: email, scope: "https://www.googleapis.com/auth/firebase.messaging", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }));
  const sig = Utilities.base64EncodeWebSafe(Utilities.computeRsaSha256Signature(head + "." + claim, key)).replace(/=+$/, "");
  const r = UrlFetchApp.fetch("https://oauth2.googleapis.com/token", { method: "post", muteHttpExceptions: true, payload: { grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: head + "." + claim + "." + sig } });
  const tok = JSON.parse(r.getContentText()).access_token; if (tok) c.put("fcm_access", tok, 3000);
  return tok || null;
}
// Bấm Run > checkPush để kiểm tra khóa Firebase (xem Nhật ký thực thi: OK hoặc FAIL).
function checkPush() { CacheService.getScriptCache().remove("fcm_access"); Logger.log(fcmToken_() ? "OK – khóa Firebase dùng được" : "FAIL – kiểm tra lại 3 thuộc tính FCM_"); }
// Bấm Run > testPush để thử gửi 1 thông báo tới một bạn (đổi biệt danh bên dưới).
function testPush() { send_("Juni", "Thử thông báo 🔔", "Nếu con thấy tin này là thông báo đã chạy rồi!"); }

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
