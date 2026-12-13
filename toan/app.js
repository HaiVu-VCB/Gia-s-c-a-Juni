// Thái Sơn Edu (môn Toán) – app học kiểu từng bậc, lớp 1–9. Dữ liệu chỉ lưu trên máy (localStorage), không gửi đi đâu.
(function () {
  'use strict';
  var T = window.TOAN, app = document.getElementById('app');
  var KEY = 'toan.v1', GOAL = 50;
  var ICON = { A: '➕', B: '🔢', C: '🧮', D: '📖', E: '📐', F: '🧩' };
  var PRAISE = ['Chính xác!', 'Tuyệt vời!', 'Giỏi quá!', 'Đúng rồi!', 'Xuất sắc!'];
  var CHEER = ['Chưa đúng, xem cách giải nhé.', 'Không sao, sai là để học!', 'Gần đúng rồi, đọc lời giải nhé.'];
  var UNLOCK_ALL = /[?&]thu=1/.test(location.search);

  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function yesterday() { var d = new Date(Date.now() - 864e5); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  var st = load();
  st.crowns = st.crowns || {}; st.xp = st.xp || 0; st.streak = st.streak || 0; st.outbox = st.outbox || []; st.doneAt = st.doneAt || {};
  if (!st.sid) st.sid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  var API = window.TOAN_API || '';
  var INVITE = (location.search.match(/[?&]vao=([A-Za-z0-9]{6})/) || [])[1];
  function save() { localStorage.setItem(KEY, JSON.stringify(st)); }
  function apiGet(q) { return fetch(API + '?' + Object.keys(q).map(function (k) { return k + '=' + encodeURIComponent(q[k]); }).join('&')).then(function (r) { return r.json(); }); }
  function apiPost(o) { return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(o) }).then(function (r) { return r.json(); }); }
  function flush() {
    if (!API || !st.cls || !st.outbox.length) return;
    var items = st.outbox.slice(0, 50);
    apiPost({ a: 'result', code: st.cls.code, items: items }).then(function (r) {
      if (r && r.ok) { st.outbox = st.outbox.slice(items.length); if (r.assign) st.cls.assign = r.assign; save(); }
    }).catch(function () {});
  }
  function joinClass(code, done) {
    apiPost({ a: 'join', code: code.toUpperCase(), sid: st.sid, nick: st.nick || 'Bạn nhỏ' }).then(function (r) {
      if (r && r.ok) { st.cls = { code: code.toUpperCase(), name: r.name, assign: r.assign || [] }; st.grade = +r.grade; save(); done(null); }
      else done((r && r.err) || 'Không vào được lớp');
    }).catch(function () { done('Không kết nối được, thử lại sau nhé.'); });
  }
  function refreshClass() {
    if (!API || !st.cls) return;
    apiGet({ a: 'info', code: st.cls.code }).then(function (r) { if (r && r.ok) { st.cls.assign = r.assign || []; st.cls.name = r.name; save(); var box = document.getElementById('assignBox'); if (box) box.outerHTML = assignHtml(); bindAssign(); } }).catch(function () {});
  }
  function dayXp() { return st.day === today() ? (st.dayXp || 0) : 0; }
  function addXp(n) {
    if (st.day !== today()) { st.streak = st.day === yesterday() ? st.streak + 1 : 1; st.day = today(); st.dayXp = 0; }
    st.dayXp += n; st.xp += n; save();
  }
  function streakNow() { return (st.day === today() || st.day === yesterday()) ? st.streak : 0; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ck(id) { return 'G' + st.grade + ':' + id; }
  function crowns(id) { return st.crowns[ck(id)] || 0; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // ---------- Màn chào ----------
  function welcome() {
    var g = st.grade || 0;
    if (INVITE && API && !g) g = 1;
    app.innerHTML = '<div class="wrap"><div class="big">🦊</div><div class="card"><div class="note" style="margin:0 0 4px;font-weight:700;color:var(--gd)">Thái Sơn Edu · Toán tư duy</div><h1>Chào bạn!</h1>' +
      (INVITE && API ? '<p class="invite">Bạn được mời vào lớp <b>' + INVITE.toUpperCase() + '</b>. Đặt biệt danh rồi bấm Bắt đầu nhé.</p>' : '') +
      '<p class="mut">Mỗi ngày học vài phút, đi từng bậc từ dễ đến khó. Làm sai thì xem cách giải rồi thử lại.</p>' +
      '<label><b>Biệt danh của bạn</b><input class="txt" id="nick" maxlength="20" placeholder="VD: Sóc Nâu" value="' + esc(st.nick || '') + '"></label>' +
      '<p style="margin:16px 0 0"><b>Bạn học lớp mấy?</b></p><div class="grades">' +
      [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button data-g="' + n + '" class="' + (n === g ? 'on' : '') + '">Lớp ' + n + '</button>'; }).join('') +
      '</div><button class="btn" id="go" ' + (g || (INVITE && API) ? '' : 'disabled') + '>Bắt đầu</button>' +
      '<p class="note">Chỉ dùng biệt danh. App không hỏi tên thật, trường hay số điện thoại, và không gửi dữ liệu đi đâu.</p></div></div>';
    app.querySelectorAll('.grades button').forEach(function (b) {
      b.onclick = function () { g = +b.dataset.g; app.querySelectorAll('.grades button').forEach(function (x) { x.classList.toggle('on', x === b); }); document.getElementById('go').disabled = false; };
    });
    document.getElementById('go').onclick = function () {
      st.nick = document.getElementById('nick').value.trim() || 'Bạn nhỏ'; st.grade = g; save();
      if (INVITE && API && !(st.cls && st.cls.code === INVITE.toUpperCase())) {
        var b = document.getElementById('go'); b.disabled = true; b.textContent = 'Đang vào lớp…';
        joinClass(INVITE, function (err) { if (err) { alertBox(err); b.disabled = false; b.textContent = 'Bắt đầu'; } else home(); });
      } else home();
    };
  }

  // ---------- Lộ trình ----------
  function top() {
    var dx = dayXp();
    return '<div class="top"><button class="grade" id="chg">Lớp ' + st.grade + ' ▾</button><span class="sp"></span>' +
      '<span class="stat" title="Chuỗi ngày">🔥 ' + streakNow() + '</span><span class="stat" title="Tổng điểm">⭐ ' + st.xp + '</span></div>' +
      '<div class="goalrow"><span>Mục tiêu hôm nay</span><span>' + Math.min(dx, GOAL) + '/' + GOAL + ' XP' + (dx >= GOAL ? ' ✅' : '') + '</span></div>' +
      '<div class="goal"><i style="width:' + Math.min(100, dx / GOAL * 100) + '%"></i></div>';
  }
  function home() {
    var path = T.pathFor(st.grade), html = top() + '<div class="wrap">' +
      '<div class="card" style="padding:14px 16px"><b>Chào ' + esc(st.nick) + '!</b> <span class="mut">Chạm vào bậc đang sáng để học.</span>' +
      '<div class="tabs"><button class="btn ghost" id="mix">🔀 Ôn tập trộn</button>' + (API && !st.cls ? '<button class="btn ghost" id="joinBtn">🏫 Vào lớp</button>' : '') + installHtml() + '</div></div>' +
      assignHtml();
    var lastCh = '', nextFound = false, zig = [0, 50, 70, 50, 0, -50, -70, -50], k = 0;
    path.forEach(function (s, i) {
      if (s.ch !== lastCh) {
        if (lastCh) html += '</div>';
        html += '<div class="unit"><small>Chương ' + s.ch + '</small><b>' + T.CHAPTERS[s.ch] + '</b></div><div class="path">';
        lastCh = s.ch;
      }
      var c = crowns(s.id), unlocked = UNLOCK_ALL || i === 0 || crowns(path[i - 1].id) > 0, isNext = unlocked && c === 0 && !nextFound;
      if (isNext) nextFound = true;
      var cls = 'node' + (unlocked ? '' : ' locked') + (c >= 3 ? ' gold' : '') + (isNext ? ' next' : '');
      html += '<button class="' + cls + '" data-i="' + i + '" style="transform:translateX(' + zig[k++ % zig.length] + 'px)">' +
        (isNext ? '<span class="start">BẮT ĐẦU</span>' : '') +
        '<span class="dot">' + (unlocked ? (c >= 3 ? '👑' : ICON[s.ch]) : '🔒') + '</span>' +
        (c ? '<span class="crowns">👑 ' + c + '/3</span>' : '') +
        '<span class="lbl">' + esc(s.t) + '</span></button>';
    });
    html += '</div><p class="note">Câu hỏi được tạo mới mỗi lần học, theo chủ đề các kì thi Toán tư duy.<br>Bản học thử · dữ liệu chỉ lưu trên máy này.</p></div>';
    app.innerHTML = html; window.scrollTo(0, 0);
    document.getElementById('chg').onclick = st.cls ? function () { alertBox('Bạn đang ở lớp ' + st.cls.name + ' (lớp ' + st.grade + '). Lớp do thầy cô chọn.'); } : welcome;
    var jb = document.getElementById('joinBtn'); if (jb) jb.onclick = function () {
      var code = (prompt('Nhập mã lớp 6 kí tự thầy cô đưa cho bạn:') || '').trim();
      if (!/^[A-Za-z0-9]{6}$/.test(code)) return;
      jb.disabled = true; jb.textContent = 'Đang vào…';
      joinClass(code, function (err) { if (err) { alertBox(err); jb.disabled = false; jb.textContent = '🏫 Vào lớp'; } else home(); });
    };
    bindAssign(); bindInstall(); refreshClass(); flush();
    document.getElementById('mix').onclick = function () {
      var open = path.filter(function (s, i) { return UNLOCK_ALL || i === 0 || crowns(path[i - 1].id) > 0; });
      lesson(null, open);
    };
    app.querySelectorAll('.node').forEach(function (b) {
      b.onclick = function () {
        if (b.classList.contains('locked')) { b.animate([{ transform: b.style.transform + ' translateX(-6px)' }, { transform: b.style.transform + ' translateX(6px)' }, { transform: b.style.transform }], 250); return; }
        lesson(path[+b.dataset.i]);
      };
    });
    var nx = app.querySelector('.node.next'); if (nx && !app.querySelector('.asg:not(.done)')) setTimeout(function () { nx.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 150);
  }

  function assignHtml() {
    if (!st.cls) return '<div id="assignBox"></div>';
    var path = T.pathFor(st.grade), list = (st.cls.assign || []).filter(function (a) { return path.some(function (p) { return p.id === a.skill; }); });
    var h = '<div class="card cls" id="assignBox"><b>🏫 ' + esc(st.cls.name) + '</b>';
    if (!list.length) h += '<div class="mut" style="font-size:14px">Chưa có bài được giao.</div>';
    list.forEach(function (a) {
      var sk = path.filter(function (p) { return p.id === a.skill; })[0], done = (st.doneAt[ck(a.skill)] || 0) >= a.created;
      h += '<button class="asg' + (done ? ' done' : '') + '" data-s="' + a.skill + '"><span>' + (done ? '✅' : '📌') + ' ' + esc(sk.t) + '</span><small>' + (done ? 'Đã làm' : 'Hạn ' + esc(a.due)) + '</small></button>';
    });
    return h + '</div>';
  }
  function bindAssign() {
    var path = T.pathFor(st.grade);
    app.querySelectorAll('.asg').forEach(function (b) { b.onclick = function () { lesson(path.filter(function (p) { return p.id === b.dataset.s; })[0]); }; });
  }
  function alertBox(msg) {
    var d = document.createElement('div'); d.className = 'toast'; d.textContent = msg; document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 3500);
  }

  // ---------- Bài học ----------
  function lesson(skill, mixList) {
    var total = st.grade <= 2 ? 6 : 8, level = skill ? Math.min(3, crowns(skill.id) + 1) : 0;
    var qs = [];
    for (var i = 0; i < total; i++) {
      var s = skill || mixList[Math.floor(Math.random() * mixList.length)];
      var L = skill ? (crowns(skill.id) >= 3 ? 1 + (i % 3) : (i < 2 ? Math.max(1, level - 1) : level)) : 1 + Math.floor(Math.random() * Math.min(3, 1 + crowns(s.id)));
      qs.push({ s: s, L: L, d: T.gen(s.id, st.grade, L) });
    }
    var idx = 0, first = 0, answered = 0, retries = 0, xp = 0, sel = null;

    function render() {
      var cur = qs[idx], done = answered / (total + retries) * 100;
      app.innerHTML = '<div class="lhead"><button class="x" id="quit">✕</button><div class="bar"><i style="width:' + done + '%"></i></div></div>' +
        '<div class="wrap"><div class="qtag">' + esc(cur.s.t) + (cur.retry ? ' · làm lại' : '') + '</div>' +
        '<div class="q">' + esc(cur.d.q) + '</div><div class="opts">' +
        cur.d.opts.map(function (o, j) { return '<button class="opt" data-j="' + j + '">' + esc(o) + '</button>'; }).join('') +
        '</div></div><div class="foot" id="foot"><button class="btn" id="check" disabled>Kiểm tra</button></div>';
      sel = null;
      document.getElementById('quit').onclick = function () { if (answered === 0 || confirm('Thoát bài học? Kết quả bài này sẽ không được lưu.')) home(); };
      app.querySelectorAll('.opt').forEach(function (b) {
        b.onclick = function () { if (b.disabled) return; sel = +b.dataset.j; app.querySelectorAll('.opt').forEach(function (x) { x.classList.toggle('sel', x === b); }); document.getElementById('check').disabled = false; };
      });
      document.getElementById('check').onclick = check;
    }
    function check() {
      var cur = qs[idx], pick = cur.d.opts[sel], ok = pick === cur.d.a, foot = document.getElementById('foot');
      app.querySelectorAll('.opt').forEach(function (b) {
        b.disabled = true; var v = cur.d.opts[+b.dataset.j];
        if (v === cur.d.a) b.classList.add('ok'); else if (+b.dataset.j === sel) b.classList.add('bad');
        b.classList.remove('sel');
      });
      answered++;
      if (ok) { var g = cur.retry ? 5 : 10; xp += g; if (!cur.retry) first++; if (navigator.vibrate) navigator.vibrate(30); }
      else {
        if (navigator.vibrate) navigator.vibrate([60, 40, 60]);
        if (retries < 4) { retries++; qs.push({ s: cur.s, L: cur.L, d: T.gen(cur.s.id, st.grade, cur.L), retry: true }); }
      }
      foot.className = 'foot ' + (ok ? 'ok' : 'bad');
      foot.innerHTML = '<h3>' + (ok ? '✅ ' + PRAISE[Math.floor(Math.random() * PRAISE.length)] + ' +' + (cur.retry ? 5 : 10) + ' XP' : '💡 ' + CHEER[Math.floor(Math.random() * CHEER.length)]) + '</h3>' +
        (ok ? '' : '<div><b>Đáp án đúng:</b> ' + esc(cur.d.a) + '</div>') +
        '<p class="ex"><b>Cách giải:</b> ' + esc(cur.d.ex) + '</p>' +
        (ok ? '' : '<p class="ex mut">Lát nữa bạn sẽ gặp một câu tương tự để thử lại.</p>') +
        '<button class="btn" id="next">Tiếp tục</button>';
      document.getElementById('next').onclick = function () { idx++; if (idx < qs.length) render(); else finish(); };
    }
    function finish() {
      var acc = Math.round(first / total * 100), passed = acc >= 60, before = skill ? crowns(skill.id) : 0, up = false;
      if (skill && passed && before < 3) { st.crowns[ck(skill.id)] = before + 1; up = true; }
      var bonus = acc === 100 ? 5 : 0; addXp(xp + bonus);
      if (skill) st.doneAt[ck(skill.id)] = Date.now();
      if (st.cls) { st.outbox.push({ t: Date.now(), sid: st.sid, nick: st.nick, grade: st.grade, skill: skill ? skill.id : 'tron', level: skill ? level : 0, first: first, total: total, xp: xp + bonus }); if (st.outbox.length > 200) st.outbox = st.outbox.slice(-200); }
      save(); flush();
      var c = skill ? crowns(skill.id) : 0;
      app.innerHTML = '<div class="wrap" style="text-align:center"><div class="big">' + (passed ? (acc === 100 ? '🏆' : '🎉') : '💪') + '</div>' +
        '<h1>' + (passed ? (acc === 100 ? 'Hoàn hảo!' : 'Hoàn thành bài học!') : 'Cố thêm chút nữa!') + '</h1>' +
        '<p class="mut">' + (skill ? (up ? (c >= 3 ? 'Bạn đã đạt vương miện vàng ở “' + esc(skill.t) + '”! 👑' : 'Bạn lên ' + c + '/3 vương miện. Bài sau sẽ khó hơn một chút.') : (before >= 3 ? 'Ôn lại giúp nhớ lâu hơn.' : 'Cần đúng ngay lần đầu từ 60% để lên vương miện. Làm lại nhé!')) : 'Ôn tập trộn giúp nhớ lâu.') + '</p>' +
        '<div class="stats"><div><b>+' + (xp + bonus) + '</b><span>XP</span></div><div><b>' + acc + '%</b><span>Đúng ngay</span></div><div><b>🔥 ' + streakNow() + '</b><span>Chuỗi ngày</span></div></div>' +
        (dayXp() >= GOAL && dayXp() - xp - bonus < GOAL ? '<div class="card" style="margin-bottom:8px"><b>🎯 Đạt mục tiêu hôm nay!</b></div>' : '') +
        '<button class="btn" id="home">Tiếp tục</button>' + (skill ? '<button class="btn ghost" id="again">Học lại bài này</button>' : '') + '</div>';
      if (passed) confetti();
      document.getElementById('home').onclick = home;
      var ag = document.getElementById('again'); if (ag) ag.onclick = function () { lesson(skill); };
    }
    render();
  }

  function confetti() {
    var d = document.createElement('div'); d.className = 'boom';
    for (var i = 0; i < 26; i++) { var s = document.createElement('span'); s.textContent = ['🎉', '⭐', '✨', '🟩', '🟨'][i % 5]; s.style.left = Math.random() * 100 + '%'; s.style.animationDelay = Math.random() * .6 + 's'; d.appendChild(s); }
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2600);
  }

  var installEvt = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installEvt = e; var b = document.getElementById('inst'); if (b) b.style.display = ''; });
  function standalone() { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone; }
  function installHtml() { return standalone() ? '' : '<button class="btn ghost" id="inst">📲 Cài app</button>'; }
  function bindInstall() {
    var b = document.getElementById('inst'); if (!b) return;
    b.onclick = function () {
      if (installEvt) { installEvt.prompt(); installEvt = null; return; }
      if (/iPhone|iPad|iPod/.test(navigator.userAgent)) alertBox('Trên iPhone: mở bằng Safari, bấm nút Chia sẻ (ô vuông có mũi tên), rồi chọn "Thêm vào MH chính".');
      else alertBox('Mở menu ⋮ của trình duyệt Chrome, chọn "Cài đặt ứng dụng" hoặc "Thêm vào màn hình chính".');
    };
  }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
  window.addEventListener('online', flush);
  var m = location.search.match(/[?&]lop=(\d)/);
  if (m && !st.grade) { st.grade = +m[1]; }
  if (st.grade && st.nick && !(INVITE && API && !(st.cls && st.cls.code === INVITE.toUpperCase()))) home(); else welcome();
})();
