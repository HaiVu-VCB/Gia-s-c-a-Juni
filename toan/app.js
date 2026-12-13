// Toán Tư Duy – app học kiểu từng bậc, lớp 1–9. Dữ liệu chỉ lưu trên máy (localStorage), không gửi đi đâu.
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
  st.crowns = st.crowns || {}; st.xp = st.xp || 0; st.streak = st.streak || 0;
  function save() { localStorage.setItem(KEY, JSON.stringify(st)); }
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
    app.innerHTML = '<div class="wrap"><div class="big">🦊</div><div class="card"><h1>Chào bạn!</h1>' +
      '<p class="mut">Mỗi ngày học vài phút, đi từng bậc từ dễ đến khó. Làm sai thì xem cách giải rồi thử lại.</p>' +
      '<label><b>Biệt danh của bạn</b><input class="txt" id="nick" maxlength="20" placeholder="VD: Sóc Nâu" value="' + esc(st.nick || '') + '"></label>' +
      '<p style="margin:16px 0 0"><b>Bạn học lớp mấy?</b></p><div class="grades">' +
      [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button data-g="' + n + '" class="' + (n === g ? 'on' : '') + '">Lớp ' + n + '</button>'; }).join('') +
      '</div><button class="btn" id="go" ' + (g ? '' : 'disabled') + '>Bắt đầu</button>' +
      '<p class="note">Chỉ dùng biệt danh. App không hỏi tên thật, trường hay số điện thoại, và không gửi dữ liệu đi đâu.</p></div></div>';
    app.querySelectorAll('.grades button').forEach(function (b) {
      b.onclick = function () { g = +b.dataset.g; app.querySelectorAll('.grades button').forEach(function (x) { x.classList.toggle('on', x === b); }); document.getElementById('go').disabled = false; };
    });
    document.getElementById('go').onclick = function () {
      st.nick = document.getElementById('nick').value.trim() || 'Bạn nhỏ'; st.grade = g; save(); home();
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
      '<div class="tabs"><button class="btn ghost" id="mix">🔀 Ôn tập trộn</button></div></div>';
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
    document.getElementById('chg').onclick = welcome;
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
    var nx = app.querySelector('.node.next'); if (nx) setTimeout(function () { nx.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 150);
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

  var m = location.search.match(/[?&]lop=(\d)/);
  if (m && !st.grade) { st.grade = +m[1]; }
  if (st.grade && st.nick) home(); else welcome();
})();
