/**
 * Toán Tư Duy – máy chủ lớp học (Google Apps Script gắn với một Google Sheet).
 * Triển khai: Deploy > New deployment > Web app, Execute as: Me, Who has access: Anyone.
 * Dán URL web app vào toan/config.js (API).
 *
 * Tabs (tự tạo khi chạy setup()):
 *   Classes : Code | Name | Teacher | KeyHash | Grade | Created
 *   Students: Class | StudentId | Nick | Joined | LastSeen
 *   Results : Time | Class | StudentId | Nick | Grade | Skill | Level | First | Total | XP
 *   Assign  : Class | Skill | Due | Created
 * Chỉ lưu biệt danh do học sinh tự đặt. Không lưu tên thật, email hay số điện thoại của học sinh.
 */
var TABS = {
  Classes: ['Code', 'Name', 'Teacher', 'KeyHash', 'Grade', 'Created'],
  Students: ['Class', 'StudentId', 'Nick', 'Joined', 'LastSeen'],
  Results: ['Time', 'Class', 'StudentId', 'Nick', 'Grade', 'Skill', 'Level', 'First', 'Total', 'XP'],
  Assign: ['Class', 'Skill', 'Due', 'Created']
};

function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(TABS).forEach(function (n) {
    var sh = ss.getSheetByName(n) || ss.insertSheet(n);
    if (sh.getLastRow() === 0) { sh.appendRow(TABS[n]); sh.setFrozenRows(1); }
  });
  return 'OK';
}

function out(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
function sheet(n) { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(n); }
function rows(n) { var v = sheet(n).getDataRange().getValues(); v.shift(); return v; }
function clean(s, max) { return String(s == null ? '' : s).replace(/[<>=+@\t\r\n]/g, ' ').trim().slice(0, max || 40); }
function hash(code, pin) {
  var d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'toan:' + code + ':' + pin);
  return d.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
function findClass(code) {
  code = String(code || '').toUpperCase();
  var r = rows('Classes');
  for (var i = 0; i < r.length; i++) if (r[i][0] === code) return { code: code, name: r[i][1], teacher: r[i][2], key: r[i][3], grade: r[i][4] };
  return null;
}
function assignments(code) {
  return rows('Assign').filter(function (r) { return r[0] === code; })
    .map(function (r) { return { skill: r[1], due: r[2] instanceof Date ? Utilities.formatDate(r[2], 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd') : String(r[2]), created: +new Date(r[3]) }; });
}

function doGet(e) {
  var p = e.parameter || {};
  try {
    if (p.a === 'info') {
      var c = findClass(p.code); if (!c) return out({ ok: false, err: 'Không tìm thấy lớp' });
      return out({ ok: true, name: c.name, teacher: c.teacher, grade: c.grade, assign: assignments(c.code) });
    }
    if (p.a === 'board') return out(board(p.code, p.pin));
    return out({ ok: true, app: 'toan' });
  } catch (err) { return out({ ok: false, err: String(err) }); }
}

function doPost(e) {
  var p = {};
  try { p = JSON.parse(e.postData.contents); } catch (x) { return out({ ok: false, err: 'bad json' }); }
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    if (p.a === 'create') {
      var pin = String(p.pin || ''); if (!/^\d{4,6}$/.test(pin)) return out({ ok: false, err: 'PIN phải gồm 4–6 chữ số' });
      var chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', code;
      do { code = ''; for (var i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)]; } while (findClass(code));
      var g = Math.max(1, Math.min(9, +p.grade || 1));
      sheet('Classes').appendRow([code, clean(p.name), clean(p.teacher), hash(code, pin), g, new Date()]);
      return out({ ok: true, code: code, grade: g });
    }
    var c = findClass(p.code); if (!c) return out({ ok: false, err: 'Không tìm thấy lớp' });
    if (p.a === 'join') {
      var sid = clean(p.sid, 24), nick = clean(p.nick, 20) || 'Bạn nhỏ', sh = sheet('Students'), r = rows('Students');
      for (var k = 0; k < r.length; k++) if (r[k][0] === c.code && r[k][1] === sid) { sh.getRange(k + 2, 3).setValue(nick); sh.getRange(k + 2, 5).setValue(new Date()); return out({ ok: true, name: c.name, grade: c.grade, assign: assignments(c.code) }); }
      sh.appendRow([c.code, sid, nick, new Date(), new Date()]);
      return out({ ok: true, name: c.name, grade: c.grade, assign: assignments(c.code) });
    }
    if (p.a === 'result') {
      var list = p.items || [p];
      list.slice(0, 50).forEach(function (it) {
        sheet('Results').appendRow([new Date(it.t || Date.now()), c.code, clean(it.sid, 24), clean(it.nick, 20), +it.grade || '', clean(it.skill, 20), +it.level || '', +it.first || 0, +it.total || 0, +it.xp || 0]);
      });
      return out({ ok: true, assign: assignments(c.code) });
    }
    if (p.a === 'assign' || p.a === 'unassign') {
      if (hash(c.code, String(p.pin)) !== c.key) return out({ ok: false, err: 'Sai PIN' });
      var sk = clean(p.skill, 20), as = sheet('Assign'), ar = rows('Assign');
      for (var j = ar.length - 1; j >= 0; j--) if (ar[j][0] === c.code && ar[j][1] === sk) as.deleteRow(j + 2);
      if (p.a === 'assign') as.appendRow([c.code, sk, clean(p.due, 10), new Date()]);
      return out({ ok: true, assign: assignments(c.code) });
    }
    return out({ ok: false, err: 'unknown action' });
  } catch (err) { return out({ ok: false, err: String(err) }); }
  finally { lock.releaseLock(); }
}

function board(code, pin) {
  var c = findClass(code); if (!c) return { ok: false, err: 'Không tìm thấy lớp' };
  if (hash(c.code, String(pin)) !== c.key) return { ok: false, err: 'Sai PIN' };
  var now = Date.now(), week = now - 7 * 864e5, studs = {};
  rows('Students').forEach(function (r) { if (r[0] === c.code) studs[r[1]] = { sid: r[1], nick: r[2], joined: +new Date(r[3]), last: +new Date(r[4]), xp7: 0, xp: 0, lessons: 0, first: 0, total: 0, days: {}, skills: {}, skillAt: {} }; });
  var skills = {};
  rows('Results').forEach(function (r) {
    if (r[1] !== c.code) return;
    var t = +new Date(r[0]), s = studs[r[2]];
    if (!s) s = studs[r[2]] = { sid: r[2], nick: r[3], joined: t, last: t, xp7: 0, xp: 0, lessons: 0, first: 0, total: 0, days: {}, skills: {}, skillAt: {} };
    s.xp += +r[9]; s.lessons++; s.first += +r[7]; s.total += +r[8]; if (t > s.last) s.last = t;
    if (t >= week) { s.xp7 += +r[9]; s.days[Utilities.formatDate(new Date(t), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd')] = 1; }
    s.skills[r[5]] = Math.max(s.skills[r[5]] || 0, +r[6]); s.skillAt[r[5]] = Math.max(s.skillAt[r[5]] || 0, t);
    var k = skills[r[5]] || (skills[r[5]] = { skill: r[5], first: 0, total: 0, lessons: 0 });
    k.first += +r[7]; k.total += +r[8]; k.lessons++;
  });
  var students = Object.keys(studs).map(function (id) { var s = studs[id]; s.days7 = Object.keys(s.days).length; delete s.days; return s; });
  return { ok: true, name: c.name, teacher: c.teacher, grade: c.grade, assign: assignments(c.code), students: students, skills: Object.keys(skills).map(function (k) { return skills[k]; }) };
}
