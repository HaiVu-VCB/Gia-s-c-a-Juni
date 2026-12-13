// Trang thầy cô: tạo lớp, xem bảng điểm cả lớp, giao bài, tải bảng điểm.
(function () {
  'use strict';
  var T = window.TOAN, API = window.TOAN_API || '', app = document.getElementById('app');
  var KEY = 'toan.gv.v1', st = {};
  try { st = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  st.classes = st.classes || [];
  function save() { localStorage.setItem(KEY, JSON.stringify(st)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function get(q) { return fetch(API + '?' + Object.keys(q).map(function (k) { return k + '=' + encodeURIComponent(q[k]); }).join('&')).then(function (r) { return r.json(); }); }
  function post(o) { return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(o) }).then(function (r) { return r.json(); }); }
  function base() { return location.href.replace(/giao-vien\.html.*$/, ''); }
  function skillName(id) { return T.S[id] ? T.S[id].t : (id === 'tron' ? 'Ôn tập trộn' : id); }
  function ago(t) { if (!t) return '—'; var d = Math.floor((Date.now() - t) / 864e5); return d <= 0 ? 'Hôm nay' : d === 1 ? 'Hôm qua' : d + ' ngày trước'; }
  function head(title) { return '<div class="top"><b style="color:var(--gd)">Thái Sơn Edu · Thầy cô</b><span class="sp"></span>' + (title ? '<button class="grade" id="back">‹ Các lớp</button>' : '') + '</div>'; }
  function toast(m) { var d = document.createElement('div'); d.className = 'toast'; d.textContent = m; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3500); }

  function list() {
    if (!API) { app.innerHTML = head() + '<div class="wrap"><div class="card"><h2>Chưa bật máy chủ lớp học</h2><p class="mut">Cần dán địa chỉ web app Apps Script vào config.js.</p></div></div>'; return; }
    var h = head() + '<div class="wrap"><h1>Lớp của tôi</h1>';
    if (!st.classes.length) h += '<p class="mut">Thầy cô chưa có lớp nào trên máy này. Tạo lớp mới hoặc mở lớp đã có bằng mã lớp và PIN.</p>';
    st.classes.forEach(function (c, i) { h += '<button class="asg" data-i="' + i + '"><span>🏫 ' + esc(c.name) + ' · lớp ' + c.grade + '</span><small style="color:var(--mut)">' + c.code + '</small></button>'; });
    h += '<div class="card" style="margin-top:18px"><h2>Tạo lớp mới</h2>' +
      '<label>Tên lớp<input class="txt" id="cn" maxlength="40" placeholder="VD: Toán tư duy 5A – thứ Bảy"></label>' +
      '<label>Tên thầy cô (học sinh sẽ thấy)<input class="txt" id="ct" maxlength="40" placeholder="VD: Cô Hài"></label>' +
      '<label>Học sinh lớp mấy<select class="txt" id="cg">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (g) { return '<option value="' + g + '">Lớp ' + g + '</option>'; }).join('') + '</select></label>' +
      '<label>Đặt PIN 4–6 chữ số (để mở bảng điểm, đừng cho học sinh biết)<input class="txt" id="cp" inputmode="numeric" maxlength="6"></label>' +
      '<button class="btn" id="create">Tạo lớp</button></div>' +
      '<div class="card" style="margin-top:14px"><h2>Mở lớp đã có</h2><div class="grid2"><input class="txt" id="oc" maxlength="6" placeholder="Mã lớp"><input class="txt" id="op" inputmode="numeric" maxlength="6" placeholder="PIN"></div><button class="btn ghost" id="open">Mở lớp</button></div>' +
      '<p class="note">Học sinh chỉ dùng biệt danh. Máy chủ không lưu tên thật, email hay số điện thoại của học sinh.</p></div>';
    app.innerHTML = h;
    app.querySelectorAll('.asg').forEach(function (b) { b.onclick = function () { dash(st.classes[+b.dataset.i]); }; });
    document.getElementById('create').onclick = function () {
      var name = document.getElementById('cn').value.trim(), pin = document.getElementById('cp').value.trim();
      if (!name) return toast('Nhập tên lớp nhé.');
      if (!/^\d{4,6}$/.test(pin)) return toast('PIN phải gồm 4–6 chữ số.');
      var b = this; b.disabled = true; b.textContent = 'Đang tạo…';
      post({ a: 'create', name: name, teacher: document.getElementById('ct').value.trim(), grade: document.getElementById('cg').value, pin: pin }).then(function (r) {
        if (!r.ok) { toast(r.err); b.disabled = false; b.textContent = 'Tạo lớp'; return; }
        var c = { code: r.code, pin: pin, name: name, grade: r.grade }; st.classes.unshift(c); save(); dash(c, true);
      }).catch(function () { toast('Không kết nối được máy chủ.'); b.disabled = false; b.textContent = 'Tạo lớp'; });
    };
    document.getElementById('open').onclick = function () {
      var code = document.getElementById('oc').value.trim().toUpperCase(), pin = document.getElementById('op').value.trim();
      get({ a: 'board', code: code, pin: pin }).then(function (r) {
        if (!r.ok) return toast(r.err);
        var c = { code: code, pin: pin, name: r.name, grade: r.grade };
        st.classes = st.classes.filter(function (x) { return x.code !== code; }); st.classes.unshift(c); save(); render(c, r, 'hs');
      }).catch(function () { toast('Không kết nối được máy chủ.'); });
    };
  }

  function dash(c, isNew) {
    app.innerHTML = head(1) + '<div class="wrap"><h1>' + esc(c.name) + '</h1><p class="mut">Đang tải bảng điểm…</p></div>';
    document.getElementById('back').onclick = list;
    get({ a: 'board', code: c.code, pin: c.pin }).then(function (r) {
      if (!r.ok) { toast(r.err); return list(); }
      render(c, r, isNew ? 'moi' : 'hs');
    }).catch(function () { toast('Không kết nối được máy chủ.'); });
  }

  function render(c, r, tab) {
    var link = base() + '?vao=' + c.code, path = T.pathFor(+r.grade);
    var studs = r.students.slice().sort(function (a, b) { return b.xp7 - a.xp7; });
    var h = head(1) + '<div class="wrap"><h1>' + esc(r.name) + '</h1><div class="mut">Lớp ' + r.grade + ' · mã lớp <b>' + c.code + '</b> · ' + studs.length + ' học sinh</div>' +
      '<div class="tabs2">' + [['hs', 'Bảng điểm'], ['kn', 'Kỹ năng cả lớp'], ['giao', 'Giao bài'], ['moi', 'Mời học sinh']].map(function (t) { return '<button data-t="' + t[0] + '" class="' + (t[0] === tab ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
    if (tab === 'moi') {
      h += '<div class="card"><h2>Mời học sinh vào lớp</h2><p>Gửi link này cho học sinh hoặc phụ huynh. Mở link, đặt biệt danh là vào lớp.</p><div class="copy" id="lnk">' + esc(link) + '</div>' +
        '<button class="btn" id="cpy">Sao chép link</button><p class="mut" style="margin-top:14px">Hoặc học sinh mở app, bấm "Vào lớp" và nhập mã <b>' + c.code + '</b>.</p>' +
        '<p class="mut">PIN của thầy cô chỉ lưu trên máy này. Hãy ghi lại mã lớp và PIN để mở lớp trên máy khác.</p></div>';
    } else if (tab === 'hs') {
      if (!studs.length) h += '<div class="card">Chưa có học sinh nào. Vào tab "Mời học sinh" để lấy link.</div>';
      else {
        h += '<div class="scroll"><table class="tbl"><tr><th>Biệt danh</th><th>XP 7 ngày</th><th>Ngày học / 7</th><th>Số bài</th><th>Đúng ngay</th><th>Lần cuối</th>' + r.assign.map(function (a) { return '<th>' + esc(skillName(a.skill)) + '</th>'; }).join('') + '</tr>';
        studs.forEach(function (s) {
          var acc = s.total ? Math.round(s.first / s.total * 100) : null, idle = Date.now() - s.last > 3 * 864e5;
          h += '<tr><td><b>' + esc(s.nick) + '</b></td><td class="n">' + s.xp7 + '</td><td class="n">' + s.days7 + '</td><td class="n">' + s.lessons + '</td><td class="n">' + (acc == null ? '—' : acc + '%') + '</td><td class="' + (idle ? 'warn' : '') + '">' + ago(s.last) + '</td>' +
            r.assign.map(function (a) { return '<td>' + ((s.skillAt[a.skill] || 0) >= a.created ? '✅' : '—') + '</td>'; }).join('') + '</tr>';
        });
        h += '</table></div><p class="mut" style="font-size:13px">Chữ đỏ ở cột "Lần cuối": học sinh đã hơn 3 ngày không học. "Đúng ngay": tỉ lệ câu làm đúng ở lần đầu.</p><button class="btn ghost" id="csv">⬇️ Tải bảng điểm (Excel)</button>';
      }
    } else if (tab === 'kn') {
      var sk = r.skills.filter(function (k) { return k.total; }).map(function (k) { k.acc = Math.round(k.first / k.total * 100); return k; }).sort(function (a, b) { return a.acc - b.acc; });
      h += '<div class="card"><h2>Kỹ năng cả lớp làm đúng ngay</h2><p class="mut">Thấp nhất ở trên: nên giảng lại hoặc giao thêm bài.</p>';
      if (!sk.length) h += '<p>Chưa có kết quả.</p>';
      sk.forEach(function (k) { var col = k.acc < 50 ? 'var(--r)' : k.acc < 75 ? 'var(--y)' : 'var(--g)'; h += '<div class="skbar"><span>' + esc(skillName(k.skill)) + ' <small class="mut">(' + k.lessons + ' bài)</small></span><span class="b"><i style="width:' + k.acc + '%;background:' + col + '"></i></span><b>' + k.acc + '%</b></div>'; });
      h += '</div>';
    } else if (tab === 'giao') {
      h += '<div class="card"><h2>Giao bài</h2><label>Kỹ năng<select class="txt" id="gs">' + path.map(function (p) { return '<option value="' + p.id + '">' + esc(T.CHAPTERS[p.ch]) + ' · ' + esc(p.t) + '</option>'; }).join('') + '</select></label>' +
        '<label>Hạn làm<input class="txt" type="date" id="gd"></label><button class="btn" id="give">Giao bài</button></div><h3>Bài đang giao</h3>';
      if (!r.assign.length) h += '<p class="mut">Chưa có.</p>';
      r.assign.forEach(function (a) {
        var done = studs.filter(function (s) { return (s.skillAt[a.skill] || 0) >= a.created; }).length;
        h += '<div class="asg"><span>📌 ' + esc(skillName(a.skill)) + ' · hạn ' + esc(a.due) + ' · ' + done + '/' + studs.length + ' đã làm</span><button class="x" data-del="' + a.skill + '" title="Bỏ giao">✕</button></div>';
      });
    }
    h += '</div>';
    app.innerHTML = h;
    document.getElementById('back').onclick = list;
    app.querySelectorAll('.tabs2 button').forEach(function (b) { b.onclick = function () { render(c, r, b.dataset.t); }; });
    var cp = document.getElementById('cpy'); if (cp) cp.onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () { toast('Đã sao chép link.'); }, function () { toast('Hãy giữ ngón tay trên link để sao chép.'); }); };
    var cv = document.getElementById('csv'); if (cv) cv.onclick = function () {
      var rowsOut = [['Biệt danh', 'XP 7 ngày', 'Ngày học trong 7 ngày', 'Tổng XP', 'Số bài', 'Đúng ngay (%)', 'Lần cuối']].concat(studs.map(function (s) { return [s.nick, s.xp7, s.days7, s.xp, s.lessons, s.total ? Math.round(s.first / s.total * 100) : '', new Date(s.last).toLocaleDateString('vi-VN')]; }));
      var csv = '﻿' + rowsOut.map(function (row) { return row.map(function (v) { v = String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'bang-diem-' + c.code + '.csv'; a.click();
    };
    var gv = document.getElementById('give'); if (gv) {
      var d = new Date(Date.now() + 7 * 864e5); document.getElementById('gd').value = d.toISOString().slice(0, 10);
      gv.onclick = function () {
        gv.disabled = true;
        post({ a: 'assign', code: c.code, pin: c.pin, skill: document.getElementById('gs').value, due: document.getElementById('gd').value }).then(function (x) {
          if (!x.ok) { toast(x.err); gv.disabled = false; return; } r.assign = x.assign; toast('Đã giao bài.'); render(c, r, 'giao');
        }).catch(function () { toast('Không kết nối được máy chủ.'); gv.disabled = false; });
      };
    }
    app.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () {
      post({ a: 'unassign', code: c.code, pin: c.pin, skill: b.dataset.del }).then(function (x) { if (x.ok) { r.assign = x.assign; render(c, r, 'giao'); } else toast(x.err); });
    }; });
  }

  list();
})();
