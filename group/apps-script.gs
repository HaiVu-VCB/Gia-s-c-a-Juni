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

/* ---------------- Nhóm học ----------------
   Tab "Members": cột A Nick (biệt danh), B Code (mã 4 số), C Active (Yes/No). Chị tự điền.
   Tab "Group":   tự tạo. Mỗi dòng = 1 đề hoặc 1 lần sửa câu sai của 1 bạn.          */
const GH = ["Time", "Nick", "Date", "Paper", "Score", "Max", "Secs", "Wrong", "Fixed"];

function sheet_(name, head) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); if (head) sh.appendRow(head); }
  return sh;
}
function rows_(sh) { const n = sh.getLastRow(); return n > 1 ? sh.getRange(2, 1, n - 1, sh.getLastColumn()).getDisplayValues() : []; }
function members_() {
  return rows_(sheet_("Members", ["Nick", "Code", "Active"]))
    .filter(r => r[0] && String(r[2] || "Yes").toLowerCase() !== "no")
    .map(r => ({ nick: String(r[0]).trim(), code: String(r[1]).trim() }));
}
function auth_(nick, code) {
  nick = String(nick || "").trim().toLowerCase(); code = String(code || "").trim();
  const m = members_().find(x => x.nick.toLowerCase() === nick && x.code === code);
  return m ? m.nick : null;
}

function groupPost(d) {
  const nick = auth_(d.nick, d.code);
  if (!nick) return { ok: false, error: "login" };
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = sheet_("Group", GH);
    const date = vnToday_();   // điểm tính vào ngày làm bài (làm bù đề cũ vẫn tính cho hôm nay)
    if (d.kind === "fix") {
      const n = Math.max(0, Math.min(15, parseInt(d.fixed, 10) || 0));
      if (n) sh.appendRow([new Date(), nick, "'" + date, "fix", "", "", "", "", n]);
      return { ok: true };
    }
    const paper = String(d.paper || "").slice(0, 40);
    const dup = rows_(sh).some(r => r[1] === nick && r[3] === paper);
    if (dup) return { ok: true, dup: true };   // chỉ tính lần làm đầu tiên
    const max = Math.max(1, Math.min(40, parseInt(d.max, 10) || 1));
    const score = Math.max(0, Math.min(max, parseInt(d.score, 10) || 0));
    const wrong = (d.wrong || []).map(Number).filter(x => x >= 0 && x < 40).join(",");
    sh.appendRow([new Date(), nick, "'" + date, "'" + paper, score, max, Math.round(+d.secs || 0), "'" + wrong, ""]);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action === "login") return out({ ok: !!auth_(p.nick, p.code), nick: auth_(p.nick, p.code) });
  if (p.action === "board") return out(board_(p.week, p.paper));
  return out({ ok: true });
}

function vnToday_() { return Utilities.formatDate(new Date(), "Asia/Ho_Chi_Minh", "yyyy-MM-dd"); }
function addDays_(iso, n) { const t = new Date(iso + "T00:00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }

// Điểm nỗ lực: mỗi đề = số câu đúng + 5; mỗi ngày có học = +10; mỗi câu sửa đúng = +2 (tối đa 20 điểm/ngày).
function board_(week, paper) {
  const conf = cfg_();
  const start = /^\d{4}-\d{2}-\d{2}$/.test(week || "") ? week : vnToday_();
  const end = addDays_(start, 6);
  const rs = rows_(sheet_("Group", GH));
  const ms = members_().map(m => m.nick);
  const st = {};
  ms.forEach(n => st[n] = { nick: n, pts: 0, papers: 0, days: 0, fixed: 0, perfect: 0, correct: 0, _d: {}, _f: {}, _all: {} });
  let teamPapers = 0;
  rs.forEach(r => {
    const s = st[r[1]]; if (!s) return;
    const date = r[2]; s._all[date] = 1;
    if (date < start || date > end) return;
    if (r[3] === "fix") { s._f[date] = (s._f[date] || 0) + (+r[8] || 0); s._d[date] = 1; return; }
    const sc = +r[4] || 0, mx = +r[5] || 0;
    s.papers++; s.correct += sc; s.pts += sc + 5; s._d[date] = 1; teamPapers++;
    if (mx && sc === mx) s.perfect++;
  });
  const today = vnToday_();
  const list = Object.values(st).map(s => {
    s.days = Object.keys(s._d).length; s.pts += 10 * s.days;
    Object.values(s._f).forEach(f => { s.fixed += f; s.pts += Math.min(20, 2 * f); });
    let d = s._all[today] ? today : addDays_(today, -1), k = 0; while (s._all[d]) { k++; d = addDays_(d, -1); }
    s.streak = k; delete s._d; delete s._f; delete s._all; return s;
  }).sort((a, b) => b.pts - a.pts || b.days - a.days || a.nick.localeCompare(b.nick));
  const res = { ok: true, week: start, members: list, team: { papers: teamPapers, goal: conf.goal } };
  if (paper) {
    const xs = rs.filter(r => r[3] === String(paper));
    const cnt = {};
    xs.forEach(r => String(r[7] || "").split(",").filter(String).forEach(i => cnt[i] = (cnt[i] || 0) + 1));
    res.hard = { paper: paper, n: xs.length, q: Object.keys(cnt).map(i => ({ i: +i, wrong: cnt[i] })).sort((a, b) => b.wrong - a.wrong).slice(0, 3) };
  }
  return res;
}
// Tab "GroupConfig" (không bắt buộc): ô B1 = mục tiêu số đề của cả nhóm mỗi tuần.
function cfg_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("GroupConfig");
  const g = sh ? parseInt(sh.getRange("B1").getDisplayValue(), 10) : 0;
  return { goal: g > 0 ? g : 50 };
}

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
