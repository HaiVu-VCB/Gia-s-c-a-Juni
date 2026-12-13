// Toán tư duy – bộ sinh câu hỏi tự soạn (không chép đề thi).
// Mỗi kỹ năng: gen(G, L) với G = lớp 1–9, L = mức 1–3.
// Trả về {q, a, opts, ex}: câu hỏi, đáp án đúng (chuỗi), 4 lựa chọn, lời giải.
(function (root) {
  'use strict';
  var ri = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };
  var pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  function lcm(a, b) { return a / gcd(a, b) * b; }
  function fr(n, d) { var g = gcd(n, d); n /= g; d /= g; return d === 1 ? String(n) : n + '/' + d; }
  function dec(x) { var s = (Math.round(x * 100) / 100).toString(); return s.replace('.', ','); }
  function fact(n) { var r = 1; for (var i = 2; i <= n; i++) r *= i; return r; }
  function C2(n) { return n * (n - 1) / 2; }
  var N = function (x) { return String(x).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };

  // 4 lựa chọn số: đáp án + nhiễu hợp lý (lỗi hay gặp), bù bằng đáp án ± k.
  function numOpts(ans, wrong) {
    var set = [ans], seen = {}; seen[ans] = 1;
    (wrong || []).forEach(function (w) { if (set.length < 4 && isFinite(w) && w >= 0 && (!Number.isInteger(ans) || Number.isInteger(w)) && !seen[w] && w !== ans) { seen[w] = 1; set.push(w); } });
    var step = Math.max(1, Math.round(Math.abs(ans) / 10)), k = 1;
    while (set.length < 4) { var c = ans + (k % 2 ? 1 : -1) * step * Math.ceil(k / 2); k++; if (c >= 0 && !seen[c]) { seen[c] = 1; set.push(c); } if (k > 40) break; }
    return shuffle(set.map(N));
  }
  function strOpts(ans, wrong) {
    var set = [ans];
    wrong.forEach(function (w) { if (set.length < 4 && w != null && set.indexOf(w) < 0) set.push(w); });
    return shuffle(set);
  }
  function R(q, ans, wrong, ex) { return { q: q, a: N(ans), opts: numOpts(ans, wrong), ex: ex }; }
  function RS(q, ans, wrong, ex) { return { q: q, a: ans, opts: strOpts(ans, wrong), ex: ex }; }

  var DAYS = ['Chủ nhật', 'thứ Hai', 'thứ Ba', 'thứ Tư', 'thứ Năm', 'thứ Sáu', 'thứ Bảy'];
  var NAMES = ['An', 'Bình', 'Chi', 'Dũng', 'Hà', 'Khoa', 'Lan', 'Minh', 'Nam', 'Phúc', 'Quân', 'Sơn', 'Trang', 'Vy'];
  var THINGS = ['quả táo', 'cái kẹo', 'viên bi', 'quyển vở', 'bông hoa', 'chiếc bút'];

  var S = {};

  // ---------- A. SỐ VÀ PHÉP TÍNH ----------
  S.congtru = { t: 'Cộng trừ nhẩm', ch: 'A', g: [1, 2], gen: function (G, L) {
    var max = G === 1 ? [10, 20, 20][L - 1] : [50, 100, 100][L - 1];
    var a = ri(1, max - 1), b = ri(1, max - a), s = a + b, n = pick(NAMES), th = pick(THINGS);
    if (L === 1) return R(a + ' + ' + b + ' = ?', s, [s + 1, s - 1, Math.abs(a - b)], 'Đếm thêm ' + b + ' từ ' + a + ': ' + a + ' + ' + b + ' = ' + s + '.');
    if (L === 2) return R(s + ' − ' + b + ' = ?', a, [a + 1, a - 1, s + b], 'Phép trừ là ngược của phép cộng: ' + a + ' + ' + b + ' = ' + s + ', nên ' + s + ' − ' + b + ' = ' + a + '.');
    return R(n + ' có ' + a + ' ' + th + ', được cho thêm một số ' + th + ' thì có tất cả ' + s + '. ' + n + ' được cho thêm mấy ' + th + '?', b, [s, a + s, b + 1],
      'Số được cho thêm = tổng − số lúc đầu = ' + s + ' − ' + a + ' = ' + b + '.');
  } };

  S.sosanh = { t: 'So sánh, sắp xếp số', ch: 'A', g: [1, 2], gen: function (G, L) {
    var max = G === 1 ? 20 : 100, arr = [];
    while (arr.length < 4) { var v = ri(1, max); if (arr.indexOf(v) < 0) arr.push(v); }
    var sorted = arr.slice().sort(function (x, y) { return x - y; });
    if (L === 1) return { q: 'Số nào lớn nhất?', a: String(sorted[3]), opts: arr.map(String), ex: 'So sánh hàng chục trước, rồi đến hàng đơn vị. Số lớn nhất là ' + sorted[3] + '.' };
    if (L === 2) return { q: 'Số nào bé nhất?', a: String(sorted[0]), opts: arr.map(String), ex: 'So sánh hàng chục trước, rồi đến hàng đơn vị. Số bé nhất là ' + sorted[0] + '.' };
    var a = ri(2, max - 10), b = ri(1, 9), c = ri(1, 9);
    var left = a + b, right = a + c, sign = left > right ? '>' : left < right ? '<' : '=';
    return { q: 'Điền dấu: ' + a + ' + ' + b + ' … ' + a + ' + ' + c, a: sign, opts: ['>', '<', '='], ex: 'Hai bên cùng có ' + a + ', chỉ cần so sánh ' + b + ' và ' + c + '. Vậy ' + left + ' ' + sign + ' ' + right + '.' };
  } };

  S.bangnhan = { t: 'Bảng nhân, bảng chia', ch: 'A', g: [2, 4], gen: function (G, L) {
    var a = ri(2, G === 2 ? 5 : 9), b = ri(2, 10), p = a * b, n = pick(NAMES), th = pick(THINGS);
    if (L === 1) return R(a + ' × ' + b + ' = ?', p, [p + a, p - a, a + b], a + ' × ' + b + ' nghĩa là ' + b + ' lần số ' + a + ' cộng lại (hoặc ngược lại): ' + p + '.');
    if (L === 2) return R(p + ' : ' + a + ' = ?', b, [b + 1, b - 1, p - a], 'Phép chia ngược với phép nhân: ' + a + ' × ' + b + ' = ' + p + ', nên ' + p + ' : ' + a + ' = ' + b + '.');
    return R('Có ' + p + ' ' + th + ' chia đều cho ' + a + ' bạn. Mỗi bạn được mấy ' + th + '?', b, [p - a, a, b + 1], 'Chia đều nghĩa là làm phép chia: ' + p + ' : ' + a + ' = ' + b + '.');
  } };

  S.tinhnhanh = { t: 'Tính nhanh, tổng dãy số', ch: 'A', g: [2, 9], code: 'A1', gen: function (G, L) {
    if (G <= 3 || L === 1) {
      var x = ri(11, 49), y = ri(11, 49);
      var a = x, b = 100 - x, c = y, d = 100 - y;
      var arr = shuffle([a, b, c, d]);
      return R(arr.join(' + ') + ' = ?', 200, [190, 210, 180],
        'Ghép các cặp tròn trăm: ' + a + ' + ' + b + ' = 100 và ' + c + ' + ' + d + ' = 100. Tổng là 200.');
    }
    if (L === 2) {
      var s0 = ri(1, 9), dd = ri(2, 5), n = ri(10, G >= 6 ? 50 : 25), last = s0 + (n - 1) * dd, sum = (s0 + last) * n / 2;
      return R('Tính tổng: ' + s0 + ' + ' + (s0 + dd) + ' + ' + (s0 + 2 * dd) + ' + … + ' + last, sum, [(s0 + last) * (n - 1) / 2, (s0 + last) * (n + 1) / 2, sum + last],
        'Số số hạng = (' + last + ' − ' + s0 + ') : ' + dd + ' + 1 = ' + n + '. Tổng = (số đầu + số cuối) × số số hạng : 2 = (' + s0 + ' + ' + last + ') × ' + n + ' : 2 = ' + sum + '.');
    }
    var m = 2 * ri(10, 60); // m − (m−2) + (m−4) − … − 2  (số hạng chẵn từ m xuống 2)
    var cnt = m / 2, ans = cnt % 2 === 0 ? cnt : m - (cnt - 1);
    // ghép cặp: (m − (m−2)) + ((m−4) − (m−6)) + ... mỗi cặp = 2
    var pairs = Math.floor(cnt / 2), val = cnt % 2 === 0 ? pairs * 2 : pairs * 2 + 2;
    return R('Tính: ' + m + ' − ' + (m - 2) + ' + ' + (m - 4) + ' − ' + (m - 6) + ' + … ' + (cnt % 2 === 0 ? '− 2' : '+ 2'), val, [val + 2, cnt, m],
      'Có ' + cnt + ' số chẵn từ ' + m + ' xuống 2. Ghép từng cặp (' + m + ' − ' + (m - 2) + ') = 2' + (cnt % 2 === 0 ? ', được ' + pairs + ' cặp: tổng = ' + pairs + ' × 2 = ' + val + '.' : ', được ' + pairs + ' cặp và còn số 2 ở cuối: tổng = ' + pairs + ' × 2 + 2 = ' + val + '.'));
  } };

  S.thutu = { t: 'Thứ tự phép tính, lũy thừa', ch: 'A', g: [2, 9], code: 'A4', gen: function (G, L) {
    if (G <= 5 || L === 1) {
      var a = ri(2, 20), b = ri(2, 9), c = ri(2, 9), r = a + b * c;
      if (L >= 2 && G >= 3) { var d = ri(2, 9); r = (a + b) * c - d; return R('(' + a + ' + ' + b + ') × ' + c + ' − ' + d + ' = ?', r, [a + b * c - d, (a + b) * (c - d), r + c], 'Trong ngoặc trước: ' + a + ' + ' + b + ' = ' + (a + b) + '. Rồi nhân: ' + (a + b) + ' × ' + c + ' = ' + ((a + b) * c) + '. Cuối cùng trừ ' + d + ': ' + r + '.'); }
      return R(a + ' + ' + b + ' × ' + c + ' = ?', r, [(a + b) * c, r + 1, a * b + c], 'Nhân chia trước, cộng trừ sau: ' + b + ' × ' + c + ' = ' + (b * c) + ', rồi ' + a + ' + ' + (b * c) + ' = ' + r + '.');
    }
    if (L === 2) {
      var base = pick([2, 3, 5]), m = ri(2, 4), n = ri(2, 4), k = m + n;
      return R(base + '^' + m + ' × ' + base + '^' + n + ' = ' + base + '^? (điền số mũ)', k, [m * n, k + 1, Math.abs(m - n)], 'Nhân hai lũy thừa cùng cơ số thì cộng số mũ: ' + m + ' + ' + n + ' = ' + k + '.');
    }
    var b2 = pick([2, 3]), e = ri(3, 6), v = Math.pow(b2, e) - Math.pow(b2, e - 1);
    return R(b2 + '^' + e + ' − ' + b2 + '^' + (e - 1) + ' = ?', v, [b2, Math.pow(b2, e - 1) * 2, v + b2], b2 + '^' + e + ' = ' + Math.pow(b2, e) + ', ' + b2 + '^' + (e - 1) + ' = ' + Math.pow(b2, e - 1) + '. Hiệu = ' + v + ' (= ' + b2 + '^' + (e - 1) + ' × (' + b2 + ' − 1)).');
  } };

  S.phepmoi = { t: 'Phép toán mới', ch: 'A', g: [3, 9], code: 'A3', gen: function (G, L) {
    var p = ri(1, 4), a = ri(2, 6), b = ri(1, 5), c = ri(1, 4);
    var f = function (x, y) { return x * y + x - y + p; };
    // đảm bảo không âm
    if (L <= 2) {
      var r = f(a, b);
      return R('Quy ước: x ⊛ y = x × y + x − y + ' + p + '. Tính ' + a + ' ⊛ ' + b + '.', r, [a * b, r - p, f(b, a)], 'Thay x = ' + a + ', y = ' + b + ': ' + a + ' × ' + b + ' + ' + a + ' − ' + b + ' + ' + p + ' = ' + r + '.');
    }
    var r1 = f(a, b), r2 = f(r1, c);
    return R('Quy ước: x ⊛ y = x × y + x − y + ' + p + '. Tính (' + a + ' ⊛ ' + b + ') ⊛ ' + c + '.', r2, [f(a, f(b, c)), r1, r2 + c], 'Trong ngoặc trước: ' + a + ' ⊛ ' + b + ' = ' + r1 + '. Rồi ' + r1 + ' ⊛ ' + c + ' = ' + r1 + ' × ' + c + ' + ' + r1 + ' − ' + c + ' + ' + p + ' = ' + r2 + '.');
  } };

  S.phanso = { t: 'Phân số', ch: 'A', g: [3, 9], code: 'A2', gen: function (G, L) {
    if (G <= 4 || L === 1) {
      var d = ri(2, 9), k = ri(2, 12), tot = d * k, n = ri(1, d - 1);
      return R(n + '/' + d + ' của ' + tot + ' là bao nhiêu?', n * k, [k, tot - n * k, n * d], 'Chia ' + tot + ' thành ' + d + ' phần bằng nhau, mỗi phần ' + k + '. Lấy ' + n + ' phần: ' + n + ' × ' + k + ' = ' + (n * k) + '.');
    }
    if (L === 2) {
      var b = ri(2, 8), d2 = ri(2, 8); while (d2 === b) d2 = ri(2, 8);
      var a = ri(1, b - 1), c = ri(1, d2 - 1); while (gcd(a, b) > 1) a = ri(1, b - 1); while (gcd(c, d2) > 1) c = ri(1, d2 - 1);
      var num = a * d2 + c * b, den = b * d2, ans = fr(num, den);
      return RS(a + '/' + b + ' + ' + c + '/' + d2 + ' = ? (rút gọn)', ans, [fr(a + c, b + d2), fr(a * c, den), fr(num + 1, den), fr(num, den + 1)],
        'Quy đồng mẫu ' + den + ': ' + a + '/' + b + ' = ' + (a * d2) + '/' + den + ', ' + c + '/' + d2 + ' = ' + (c * b) + '/' + den + '. Cộng tử: ' + num + '/' + den + ' = ' + ans + '.');
    }
    var n2 = ri(4, G >= 6 ? 30 : 9);
    return RS('Tính: 1/(1×2) + 1/(2×3) + 1/(3×4) + … + 1/(' + n2 + '×' + (n2 + 1) + ')', fr(n2, n2 + 1), [fr(1, n2 + 1), fr(n2 - 1, n2), fr(n2 + 1, n2 + 2)],
      'Mỗi số hạng tách được: 1/(k×(k+1)) = 1/k − 1/(k+1). Cộng lại, các số giữa triệt tiêu, còn 1 − 1/' + (n2 + 1) + ' = ' + fr(n2, n2 + 1) + '.');
  } };

  // ---------- B. DÃY SỐ ----------
  S.dayso = { t: 'Dãy số và quy luật', ch: 'B', g: [1, 9], code: 'B1', gen: function (G, L) {
    if (G <= 2 || L === 1) {
      var s = ri(1, G <= 1 ? 5 : 20), d = ri(1, G <= 1 ? 3 : 9), arr = [0, 1, 2, 3].map(function (i) { return s + i * d; });
      return R('Số tiếp theo của dãy: ' + arr.join(', ') + ', … ?', s + 4 * d, [s + 4 * d + 1, s + 3 * d + 1, s + 5 * d], 'Mỗi số hơn số trước ' + d + ' đơn vị. Số tiếp theo: ' + arr[3] + ' + ' + d + ' = ' + (s + 4 * d) + '.');
    }
    if (L === 2) {
      var s2 = ri(2, 15), d2 = ri(3, 9), n = ri(20, 100), v = s2 + (n - 1) * d2;
      return R('Dãy ' + s2 + ', ' + (s2 + d2) + ', ' + (s2 + 2 * d2) + ', … Số hạng thứ ' + n + ' là bao nhiêu?', v, [s2 + n * d2, n * d2, v - 1], 'Từ số thứ 1 đến số thứ ' + n + ' có ' + (n - 1) + ' khoảng, mỗi khoảng ' + d2 + '. Số thứ ' + n + ' = ' + s2 + ' + ' + (n - 1) + ' × ' + d2 + ' = ' + v + '.');
    }
    if (G >= 7 && Math.random() < 0.5) {
      var q = pick([2, 3]), a0 = ri(1, 5), g = [0, 1, 2, 3].map(function (i) { return a0 * Math.pow(q, i); });
      return R('Số tiếp theo: ' + g.join(', ') + ', … ?', a0 * Math.pow(q, 4), [g[3] + (g[3] - g[2]), g[3] * q + 1, g[3] * 2], 'Mỗi số gấp ' + q + ' lần số trước: ' + g[3] + ' × ' + q + ' = ' + (a0 * Math.pow(q, 4)) + '.');
    }
    var a = ri(1, 10), dd = ri(1, 4), x = [a], diff = dd;
    for (var i = 0; i < 4; i++) { x.push(x[i] + diff); diff += dd; }
    var nxt = x[4] + diff;
    return R('Số tiếp theo: ' + x.join(', ') + ', … ?', nxt, [x[4] + diff - dd, nxt + dd, nxt + 1], 'Khoảng cách giữa các số tăng dần: ' + dd + ', ' + (2 * dd) + ', ' + (3 * dd) + ', ' + (4 * dd) + ', nên khoảng tiếp theo là ' + diff + '. Số tiếp theo: ' + x[4] + ' + ' + diff + ' = ' + nxt + '.');
  } };

  // ---------- C. SỐ HỌC ----------
  S.cautao = { t: 'Cấu tạo số, chữ số', ch: 'C', g: [1, 9], code: 'C5', gen: function (G, L) {
    if (G <= 2 || L === 1) {
      var c = ri(1, 9), u = ri(0, 9);
      if (G >= 3) { var t = ri(1, 9); return R('Số gồm ' + t + ' trăm, ' + c + ' chục và ' + u + ' đơn vị là số nào?', t * 100 + c * 10 + u, [t * 100 + u * 10 + c, t + c + u, c * 100 + t * 10 + u], t + ' trăm = ' + (t * 100) + ', ' + c + ' chục = ' + (c * 10) + '. Cộng lại: ' + (t * 100 + c * 10 + u) + '.'); }
      return R('Số gồm ' + c + ' chục và ' + u + ' đơn vị là số nào?', c * 10 + u, [u * 10 + c, c + u, c * 10 + u + 10], c + ' chục = ' + (c * 10) + '. Thêm ' + u + ' đơn vị: ' + (c * 10 + u) + '.');
    }
    if (L === 2) {
      var sDig = ri(5, 25), best = 0;
      for (var n = 999; n >= 100; n--) { if (String(n).split('').reduce(function (p, q) { return p + +q; }, 0) === sDig) { best = n; break; } }
      var smallest = 0; for (var m = 100; m <= 999; m++) { if (String(m).split('').reduce(function (p, q) { return p + +q; }, 0) === sDig) { smallest = m; break; } }
      return R('Số lớn nhất có 3 chữ số mà tổng các chữ số bằng ' + sDig + ' là số nào?', best, [smallest, best - 9, +String(best).split('').reverse().join('')], 'Muốn số lớn nhất, chữ số hàng trăm phải lớn nhất có thể, rồi đến hàng chục. Phân phối ' + sDig + ' từ trái sang: ' + best + '.');
    }
    var P = ri(G >= 6 ? 120 : 60, G >= 6 ? 400 : 150), digits = 0;
    for (var p = 1; p <= P; p++) digits += String(p).length;
    var ex = 'Trang 1–9: 9 chữ số. ' + (P < 100 ? 'Trang 10–' + P + ': ' + (P - 9) + ' × 2 = ' + ((P - 9) * 2) + ' chữ số.' : 'Trang 10–99: 90 × 2 = 180 chữ số. Trang 100–' + P + ': ' + (P - 99) + ' × 3 = ' + ((P - 99) * 3) + ' chữ số.') + ' Tổng: ' + digits + '.';
    return R('Đánh số trang một quyển sách từ 1 đến ' + P + ' thì cần dùng tất cả bao nhiêu chữ số?', digits, [P * 3, digits - 9, digits + 9], ex);
  } };

  S.chiahet = { t: 'Dấu hiệu chia hết', ch: 'C', g: [3, 9], code: 'C1', gen: function (G, L) {
    if (L === 1) {
      var dv = pick([3, 9]), a = ri(1, 9), b = ri(0, 9), x;
      for (x = 0; x <= 9; x++) if ((a + x + b) % dv === 0) break;
      return R('Tìm chữ số nhỏ nhất điền vào * để số ' + a + '*' + b + ' chia hết cho ' + dv + '.', x, [(x + 1) % 10, (x + 3) % 10, 9 - x], 'Một số chia hết cho ' + dv + ' khi tổng các chữ số chia hết cho ' + dv + '. ' + a + ' + * + ' + b + ' phải chia hết cho ' + dv + ', chữ số nhỏ nhất là ' + x + ' (tổng = ' + (a + x + b) + ').');
    }
    var M = ri(50, G >= 6 ? 500 : 200), k = pick([3, 4, 6, 7]);
    if (L === 2 || G < 6) return R('Từ 1 đến ' + M + ' có bao nhiêu số chia hết cho ' + k + '?', Math.floor(M / k), [Math.ceil(M / k) + 1, Math.floor(M / k) - 1, Math.floor(M / k) + 1], 'Các số đó là ' + k + ', ' + (2 * k) + ', …, ' + (Math.floor(M / k) * k) + ', tức là ' + k + ' × 1 đến ' + k + ' × ' + Math.floor(M / k) + '. Có ' + Math.floor(M / k) + ' số.');
    var p = 2, q = pick([3, 5]), both = Math.floor(M / (p * q)), r = Math.floor(M / p) + Math.floor(M / q) - both;
    return R('Từ 1 đến ' + M + ' có bao nhiêu số chia hết cho ' + p + ' hoặc cho ' + q + '?', r, [Math.floor(M / p) + Math.floor(M / q), r - both, M - r], 'Chia hết cho ' + p + ': ' + Math.floor(M / p) + ' số. Cho ' + q + ': ' + Math.floor(M / q) + ' số. Cho cả hai (cho ' + (p * q) + '): ' + both + ' số, bị đếm 2 lần. Kết quả: ' + Math.floor(M / p) + ' + ' + Math.floor(M / q) + ' − ' + both + ' = ' + r + '.');
  } };

  S.ucbc = { t: 'Ước, bội, ƯCLN, BCNN', ch: 'C', g: [5, 9], code: 'C2', gen: function (G, L) {
    if (L === 1) {
      var g = ri(2, 12), a = g * ri(2, 6), b = g * ri(2, 6); while (gcd(a, b) !== g || a === b) { a = g * ri(2, 7); b = g * ri(2, 7); }
      return R('Có ' + a + ' cái kẹo và ' + b + ' cái bánh, chia đều vào các túi sao cho túi nào cũng giống nhau. Nhiều nhất được bao nhiêu túi?', g, [lcm(a, b), g * 2, Math.min(a, b)], 'Số túi phải là ước chung của ' + a + ' và ' + b + '. Nhiều nhất là ƯCLN(' + a + ', ' + b + ') = ' + g + '.');
    }
    if (L === 2) {
      var x = pick([6, 8, 9, 10, 12, 15]), y = pick([4, 6, 8, 10, 14, 18, 20]); while (x === y) y = pick([4, 6, 8, 10, 14, 18, 20]);
      var l = lcm(x, y);
      return R('Xe buýt A cứ ' + x + ' phút có một chuyến, xe B cứ ' + y + ' phút có một chuyến. Lúc 7 giờ cả hai cùng xuất phát. Sau ít nhất bao nhiêu phút hai xe lại cùng xuất phát?', l, [x * y, x + y, gcd(x, y)], 'Thời gian phải là bội chung của ' + x + ' và ' + y + '. Nhỏ nhất là BCNN(' + x + ', ' + y + ') = ' + l + ' phút.');
    }
    var n = pick([12, 18, 20, 24, 28, 30, 36, 40, 45, 48, 60, 72, 84, 90, 96, 100]), cnt = 0, list = [];
    for (var i = 1; i <= n; i++) if (n % i === 0) { cnt++; list.push(i); }
    return R('Số ' + n + ' có bao nhiêu ước số?', cnt, [cnt - 1, cnt + 2, cnt - 2], 'Các ước của ' + n + ': ' + list.join(', ') + '. Có ' + cnt + ' ước.');
  } };

  S.nguyento = { t: 'Số nguyên tố, chữ số 0 tận cùng', ch: 'C', g: [6, 9], code: 'C3', gen: function (G, L) {
    if (L === 1) {
      var lo = ri(1, 6) * 10, list = []; for (var n = lo; n <= lo + 20; n++) { var pr = n > 1; for (var d = 2; d * d <= n; d++) if (n % d === 0) pr = false; if (pr) list.push(n); }
      return R('Từ ' + lo + ' đến ' + (lo + 20) + ' có bao nhiêu số nguyên tố?', list.length, [list.length + 1, list.length - 1, list.length + 2], 'Số nguyên tố chỉ chia hết cho 1 và chính nó. Trong khoảng này có: ' + list.join(', ') + '.');
    }
    var M = L === 2 ? ri(10, 30) : ri(40, 130), z = 0;
    for (var p = 5; p <= M; p *= 5) z += Math.floor(M / p);
    return R('Tích 1 × 2 × 3 × … × ' + M + ' tận cùng bằng bao nhiêu chữ số 0?', z, [Math.floor(M / 10), Math.floor(M / 5), z + 1], 'Mỗi chữ số 0 cần một cặp 2 × 5; thừa số 2 luôn nhiều hơn, nên đếm thừa số 5: ' + Math.floor(M / 5) + ' số chia hết cho 5' + (M >= 25 ? ', cộng thêm ' + Math.floor(M / 25) + ' số chia hết cho 25' : '') + (M >= 125 ? ', thêm ' + Math.floor(M / 125) + ' số chia hết cho 125' : '') + '. Tổng: ' + z + '.');
  } };

  S.chuki = { t: 'Chu kì, số dư, chữ số tận cùng', ch: 'C', g: [4, 9], code: 'C4', gen: function (G, L) {
    if (L === 1 || G <= 5) {
      var word = pick(['TOAN', 'HOCTOT', 'SEAMO', 'ABC', 'VUIHOC']), n = ri(30, 2026), r = n % word.length, ch = word[(r + word.length - 1) % word.length];
      var others = word.split('').filter(function (c) { return c !== ch; });
      return RS('Viết lặp lại: ' + word + word + word + '… Chữ cái thứ ' + n + ' là chữ gì?', ch, others.concat(['X', 'Y']),
        'Nhóm "' + word + '" có ' + word.length + ' chữ. ' + n + ' : ' + word.length + ' = ' + Math.floor(n / word.length) + ' dư ' + r + '. ' + (r === 0 ? 'Dư 0 nên là chữ cuối của nhóm' : 'Dư ' + r + ' nên là chữ thứ ' + r + ' của nhóm') + ': ' + ch + '.');
    }
    var a = pick([2, 3, 7, 8, 13, 17]), e = ri(20, 2026), cyc = [], v = a % 10;
    do { cyc.push(v); v = (v * a) % 10; } while (v !== cyc[0]);
    var ld = cyc[(e - 1) % cyc.length];
    return R('Chữ số tận cùng của ' + a + '^' + e + ' là bao nhiêu?', ld, cyc.filter(function (x) { return x !== ld; }).concat([a % 10, 1]), 'Chữ số tận cùng của các lũy thừa ' + a + '^1, ' + a + '^2, … lặp lại theo chu kì ' + cyc.length + ': ' + cyc.join(', ') + '. ' + e + ' chia ' + cyc.length + ' dư ' + (e % cyc.length) + ' nên chữ số tận cùng là ' + ld + '.');
  } };

  // ---------- D. TOÁN CÓ LỜI VĂN ----------
  S.tonghieu = { t: 'Tổng – hiệu, giả thiết tạm', ch: 'D', g: [3, 9], code: 'D7', gen: function (G, L) {
    if (L <= 2) {
      var big = ri(20, 200), small = ri(5, big - 1), s = big + small, h = big - small; if ((s + h) % 2) { big++; s++; h++; }
      var n1 = pick(NAMES), n2 = pick(NAMES.filter(function (x) { return x !== n1; }));
      return R(n1 + ' và ' + n2 + ' có tất cả ' + s + ' viên bi. ' + n1 + ' nhiều hơn ' + n2 + ' ' + h + ' viên. ' + n1 + ' có bao nhiêu viên bi?', (s + h) / 2, [(s - h) / 2, s - h, s / 2], 'Số lớn = (tổng + hiệu) : 2 = (' + s + ' + ' + h + ') : 2 = ' + ((s + h) / 2) + '.');
    }
    var heads = ri(10, 40), dogs = ri(1, heads - 1), legs = 2 * heads + 2 * dogs;
    return R('Vừa gà vừa chó có ' + heads + ' con và ' + legs + ' chân. Có bao nhiêu con chó?', dogs, [heads - dogs, legs / 4, dogs + 2], 'Giả sử cả ' + heads + ' con đều là gà: có ' + (2 * heads) + ' chân, thiếu ' + (legs - 2 * heads) + ' chân. Mỗi con chó hơn gà 2 chân, nên số chó = ' + (legs - 2 * heads) + ' : 2 = ' + dogs + '.');
  } };

  S.tuoi = { t: 'Bài toán tuổi', ch: 'D', g: [3, 9], code: 'D3', gen: function (G, L) {
    if (L === 1) {
      var c = ri(5, 12), m = c + ri(22, 32), y = ri(2, 10);
      return R('Năm nay con ' + c + ' tuổi, mẹ ' + m + ' tuổi. Sau ' + y + ' năm nữa mẹ hơn con bao nhiêu tuổi?', m - c, [m - c + y, m - c - y, m + y - c + y], 'Hiệu số tuổi không bao giờ thay đổi: ' + m + ' − ' + c + ' = ' + (m - c) + ' tuổi.');
    }
    var k, diff, cf;
    do { k = pick([2, 3, 4]); cf = ri(6, 40); diff = cf * (k - 1); } while (diff < 20 || diff > 40 || cf > 30);
    var y2 = ri(1, Math.max(1, cf - 3)), cn = cf - y2;
    return R('Mẹ hơn con ' + diff + ' tuổi. Sau ' + y2 + ' năm nữa tuổi mẹ gấp ' + k + ' lần tuổi con. Năm nay con bao nhiêu tuổi?', cn, [cf, diff / k, cn + 1], 'Hiệu không đổi. Lúc đó mẹ gấp ' + k + ' lần con nên hiệu = ' + (k - 1) + ' lần tuổi con lúc đó. Tuổi con lúc đó = ' + diff + ' : ' + (k - 1) + ' = ' + cf + '. Năm nay con ' + cf + ' − ' + y2 + ' = ' + cn + ' tuổi.');
  } };

  S.tbc = { t: 'Trung bình cộng', ch: 'D', g: [3, 9], code: 'D5', gen: function (G, L) {
    var n = ri(3, 5), avg = ri(5, 40), arr = [], s = 0;
    for (var i = 0; i < n - 1; i++) { var v = avg + ri(-4, 4); arr.push(v); s += v; }
    var last = avg * n - s; arr.push(last);
    if (last <= 0) return S.tbc.gen(G, L);
    if (L <= 2) return R('Trung bình cộng của ' + arr.join(', ') + ' là bao nhiêu?', avg, [avg + 1, avg * n, avg - 1], 'Tổng = ' + (avg * n) + ', có ' + n + ' số. Trung bình = ' + (avg * n) + ' : ' + n + ' = ' + avg + '.');
    var shown = arr.slice(0, n - 1);
    return R('Điểm ' + (n - 1) + ' bài kiểm tra của bạn là ' + shown.join(', ') + '. Bài tiếp theo phải bao nhiêu điểm để trung bình ' + n + ' bài là ' + avg + '?', last, [avg, last + n, Math.round(s / (n - 1))], 'Tổng ' + n + ' bài phải là ' + avg + ' × ' + n + ' = ' + (avg * n) + '. Đã có ' + s + '. Bài tiếp theo: ' + (avg * n) + ' − ' + s + ' = ' + last + '.');
  } };

  S.tinhnguoc = { t: 'Tính ngược, tìm ẩn', ch: 'D', g: [2, 9], code: 'D8', gen: function (G, L) {
    if (G >= 7 && L === 3) {
      var x = ri(-5, 12), a = ri(3, 9), c = ri(1, a - 1), b = ri(-10, 20), d = (a - c) * x + b;
      var side = function (k, v) { return (k === 1 ? '' : k) + 'x' + (v === 0 ? '' : v < 0 ? ' − ' + (-v) : ' + ' + v); };
      var wr = [x + 1, x - 2, x === 0 ? 3 : -x, x + 3].map(function (v) { return 'x = ' + v; });
      return { q: 'Giải phương trình: ' + side(a, b) + ' = ' + side(c, d), a: 'x = ' + x, opts: strOpts('x = ' + x, wr), ex: 'Chuyển các số có x sang trái, số còn lại sang phải: ' + a + 'x − ' + c + 'x = ' + d + (b < 0 ? ' + ' + (-b) : ' − ' + b) + ', tức ' + (a - c) + 'x = ' + (d - b) + '. Vậy x = ' + (d - b) + ' : ' + (a - c) + ' = ' + x + '.' };
    }
    var n0 = ri(2, G <= 3 ? 15 : 40), m = ri(2, 5), p = ri(1, 20), r = n0 * m + p;
    if (L === 1) return R('Tìm số ở ô trống: □ × ' + m + ' = ' + (n0 * m), n0, [n0 * m - m, n0 + 1, m], 'Số chưa biết = ' + (n0 * m) + ' : ' + m + ' = ' + n0 + '.');
    return R('Nghĩ một số, nhân với ' + m + ' rồi cộng ' + p + ' thì được ' + r + '. Số đã nghĩ là bao nhiêu?', n0, [(r + p) / m | 0, r / m | 0, n0 + 1], 'Làm ngược lại: ' + r + ' − ' + p + ' = ' + (r - p) + ', rồi ' + (r - p) + ' : ' + m + ' = ' + n0 + '.');
  } };

  S.thoigian = { t: 'Thời gian, lịch, đồng hồ', ch: 'D', g: [1, 6], code: 'D9', gen: function (G, L) {
    if (G === 1 || L === 1) {
      var h = ri(1, 12), half = G >= 2 && Math.random() < .5;
      var ans = half ? h + ' giờ rưỡi' : h + ' giờ';
      return RS('Kim ngắn chỉ ' + (half ? 'giữa số ' + h + ' và ' + (h % 12 + 1) : 'đúng số ' + h) + ', kim dài chỉ số ' + (half ? 6 : 12) + '. Đồng hồ chỉ mấy giờ?', ans,
        [half ? h + ' giờ' : h + ' giờ rưỡi', (h % 12 + 1) + ' giờ', (h % 12 + 1) + ' giờ rưỡi', '12 giờ ' + h + ' phút'], 'Kim ngắn chỉ giờ, kim dài chỉ phút. Kim dài ở số ' + (half ? '6 là 30 phút (rưỡi)' : '12 là đúng giờ') + '. Đồng hồ chỉ ' + ans + '.');
    }
    if (L === 2) {
      var sh = ri(6, 15), sm = pick([0, 15, 20, 30, 40, 45]), dur = pick([25, 35, 45, 50, 55, 70, 85, 95]), t = sh * 60 + sm + dur;
      var f = function (m) { return Math.floor(m / 60) + ' giờ ' + (m % 60 < 10 ? '0' : '') + (m % 60); };
      return RS('Bắt đầu học lúc ' + f(sh * 60 + sm) + ', học trong ' + dur + ' phút. Học xong lúc mấy giờ?', f(t), [f(t + 10), f(t - 10), f(sh * 60 + sm + dur % 60 + (dur >= 60 ? 100 : 0))].concat([f(t + 60)]), f(sh * 60 + sm) + ' thêm ' + dur + ' phút. ' + (60 - sm) + ' phút đầu đến ' + (sh + 1) + ' giờ' + (dur > 60 - sm ? ', còn ' + (dur - (60 - sm)) + ' phút' : '') + '. Kết quả: ' + f(t) + '.');
    }
    var d0 = ri(0, 6), k = ri(10, 200), d1 = (d0 + k) % 7;
    return RS('Hôm nay là ' + DAYS[d0] + '. ' + k + ' ngày nữa là thứ mấy?', DAYS[d1], [DAYS[(d1 + 1) % 7], DAYS[(d1 + 6) % 7], DAYS[(d0 + k + 3) % 7]], 'Mỗi 7 ngày lại về thứ cũ. ' + k + ' : 7 = ' + Math.floor(k / 7) + ' dư ' + (k % 7) + '. Đếm thêm ' + (k % 7) + ' ngày từ ' + DAYS[d0] + ': ' + DAYS[d1] + '.');
  } };

  S.phantram = { t: 'Tỉ số, phần trăm', ch: 'D', g: [5, 9], code: 'D1', gen: function (G, L) {
    if (L === 1) {
      var p = pick([10, 20, 25, 30, 40, 75]), n = pick([40, 60, 80, 120, 200, 240, 360, 400]);
      return R(p + '% của ' + n + ' là bao nhiêu?', p * n / 100, [n / p | 0, p * n / 10, n - p * n / 100], p + '% của ' + n + ' = ' + n + ' × ' + p + ' : 100 = ' + (p * n / 100) + '.');
    }
    if (L === 2) {
      var price = ri(2, 20) * 10000, dp = pick([10, 20, 25, 30, 40]);
      return R('Một quyển sách giá ' + N(price) + ' đồng, được giảm ' + dp + '%. Giá sau khi giảm là bao nhiêu đồng?', price * (100 - dp) / 100, [price * dp / 100, price - dp * 1000, price * (100 + dp) / 100], 'Số tiền giảm = ' + N(price) + ' × ' + dp + '% = ' + N(price * dp / 100) + '. Giá mới = ' + N(price * (100 - dp) / 100) + ' đồng.');
    }
    var pr = pick([[20, 25], [50, 100], [25, 33.33], [10, 11.11], [40, 66.67]]);
    var ans = Math.round(pr[1]);
    return { q: 'Đi cùng quãng đường, vận tốc giảm ' + pr[0] + '% thì thời gian tăng bao nhiêu phần trăm? (làm tròn)', a: ans + '%', opts: strOpts(ans + '%', [pr[0] + '%', (pr[0] * 2) + '%', (100 - pr[0]) + '%', (ans + 5) + '%', (ans + 10) + '%']), ex: 'Vận tốc còn ' + (100 - pr[0]) + '% = ' + fr(100 - pr[0], 100) + ' lúc đầu. Quãng đường không đổi nên thời gian gấp ' + fr(100, 100 - pr[0]) + ' lần, tức tăng khoảng ' + ans + '%.' };
  } };

  S.laiLo = { t: 'Mua bán, lãi lỗ', ch: 'D', g: [6, 9], code: 'D6', gen: function (G, L) {
    var cost = ri(2, 30) * 10000, p = pick([10, 20, 25, 30, 50]);
    if (L <= 2) return R('Mua một món hàng giá ' + N(cost) + ' đồng, muốn lãi ' + p + '% thì phải bán giá bao nhiêu đồng?', cost * (100 + p) / 100, [cost * p / 100, cost * (100 - p) / 100, cost + p * 1000], 'Tiền lãi = ' + N(cost) + ' × ' + p + '% = ' + N(cost * p / 100) + '. Giá bán = ' + N(cost * (100 + p) / 100) + ' đồng.');
    var sell = cost * (100 + p) / 100;
    return R('Bán một món hàng được ' + N(sell) + ' đồng, lãi ' + p + '% so với giá mua. Giá mua là bao nhiêu đồng?', cost, [sell * (100 - p) / 100, sell - p * 1000, cost + 10000], 'Giá bán = ' + (100 + p) + '% giá mua. Giá mua = ' + N(sell) + ' : ' + (100 + p) + ' × 100 = ' + N(cost) + ' đồng.');
  } };

  S.chuyendong = { t: 'Chuyển động', ch: 'D', g: [4, 9], code: 'D2', gen: function (G, L) {
    if (L === 1) {
      var v = ri(3, 12) * 5, t = ri(2, 5);
      return R('Một xe đi với vận tốc ' + v + ' km/giờ trong ' + t + ' giờ. Xe đi được bao nhiêu km?', v * t, [v + t, v * (t + 1), v * t / 2], 'Quãng đường = vận tốc × thời gian = ' + v + ' × ' + t + ' = ' + (v * t) + ' km.');
    }
    var v1 = ri(6, 12) * 5, v2 = ri(4, 10) * 5, tt = ri(2, 4);
    if (L === 2) {
      var d = (v1 + v2) * tt;
      return R('Hai xe đi ngược chiều nhau từ hai đầu quãng đường dài ' + d + ' km, vận tốc ' + v1 + ' km/giờ và ' + v2 + ' km/giờ, xuất phát cùng lúc. Sau mấy giờ hai xe gặp nhau?', tt, [Math.round(d / v1), tt + 1, Math.round(d / Math.abs(v1 - v2 || 1))], 'Mỗi giờ hai xe lại gần nhau ' + v1 + ' + ' + v2 + ' = ' + (v1 + v2) + ' km. Thời gian gặp = ' + d + ' : ' + (v1 + v2) + ' = ' + tt + ' giờ.');
    }
    if (v1 <= v2) { var tmp = v1; v1 = v2 + 10; v2 = tmp; }
    var gap = (v1 - v2) * tt;
    return R('Xe máy ở cách ô tô ' + gap + ' km về phía trước, cả hai đi cùng chiều. Xe máy đi ' + v2 + ' km/giờ, ô tô đi ' + v1 + ' km/giờ. Sau mấy giờ ô tô đuổi kịp?', tt, [Math.round(gap / v1) || 1, tt + 1, tt * 2], 'Mỗi giờ ô tô gần thêm ' + v1 + ' − ' + v2 + ' = ' + (v1 - v2) + ' km. Thời gian = ' + gap + ' : ' + (v1 - v2) + ' = ' + tt + ' giờ.');
  } };

  S.congviec = { t: 'Bài toán công việc', ch: 'D', g: [6, 9], code: 'D4', gen: function (G, L) {
    var pairs = [[3, 6, 2], [4, 12, 3], [6, 12, 4], [10, 15, 6], [12, 24, 8], [6, 3, 2], [20, 30, 12], [12, 4, 3], [10, 40, 8], [6, 30, 5]];
    var p = pick(pairs);
    if (L <= 2) return R('Vòi A chảy đầy bể trong ' + p[0] + ' giờ, vòi B trong ' + p[1] + ' giờ. Mở cả hai vòi cùng lúc thì sau mấy giờ bể đầy?', p[2], [(p[0] + p[1]) / 2, p[0] + p[1], Math.min(p[0], p[1])], 'Mỗi giờ A chảy 1/' + p[0] + ' bể, B chảy 1/' + p[1] + ' bể. Cùng chảy: 1/' + p[0] + ' + 1/' + p[1] + ' = 1/' + p[2] + ' bể mỗi giờ. Vậy cần ' + p[2] + ' giờ.');
    return R('Hai người cùng làm xong một việc trong ' + p[2] + ' ngày. Riêng người thứ nhất làm một mình mất ' + p[0] + ' ngày. Người thứ hai làm một mình mất mấy ngày?', p[1], [p[0] - p[2], p[0] + p[2], p[2] * 2], 'Mỗi ngày cả hai làm 1/' + p[2] + ' việc, người thứ nhất làm 1/' + p[0] + '. Người thứ hai làm 1/' + p[2] + ' − 1/' + p[0] + ' = 1/' + p[1] + ' việc mỗi ngày, tức ' + p[1] + ' ngày.');
  } };

  // ---------- E. HÌNH HỌC ----------
  S.chuvi = { t: 'Chu vi, độ dài', ch: 'E', g: [2, 9], code: 'E1', gen: function (G, L) {
    var a = ri(3, 20), b = ri(2, a);
    if (L === 1) return R('Hình chữ nhật dài ' + a + ' cm, rộng ' + b + ' cm. Chu vi là bao nhiêu cm?', 2 * (a + b), [a * b, a + b, 2 * a + b], 'Chu vi = (dài + rộng) × 2 = (' + a + ' + ' + b + ') × 2 = ' + (2 * (a + b)) + ' cm.');
    if (L === 2) { var s = ri(3, 25); return R('Hình vuông có chu vi ' + (4 * s) + ' cm. Cạnh hình vuông dài bao nhiêu cm?', s, [s * 2, 4 * s / 2, s + 4], 'Cạnh = chu vi : 4 = ' + (4 * s) + ' : 4 = ' + s + ' cm.'); }
    var w = ri(2, 15), d = ri(1, 10), l = w + d, P = 2 * (l + w);
    return R('Hình chữ nhật có chu vi ' + P + ' cm, chiều dài hơn chiều rộng ' + d + ' cm. Diện tích là bao nhiêu cm²?', l * w, [P, (l + 1) * w, l * l], 'Nửa chu vi = ' + (P / 2) + ' = dài + rộng. Rộng = (' + (P / 2) + ' − ' + d + ') : 2 = ' + w + ', dài = ' + l + '. Diện tích = ' + l + ' × ' + w + ' = ' + (l * w) + ' cm².');
  } };

  S.dientich = { t: 'Diện tích', ch: 'E', g: [3, 9], code: 'E2', gen: function (G, L) {
    if (L === 1 || G === 3) {
      var a = ri(3, 20), b = ri(2, 15);
      return R('Hình chữ nhật dài ' + a + ' cm, rộng ' + b + ' cm. Diện tích là bao nhiêu cm²?', a * b, [2 * (a + b), a + b, a * b + a], 'Diện tích = dài × rộng = ' + a + ' × ' + b + ' = ' + (a * b) + ' cm².');
    }
    if (L === 2) {
      if (G >= 5 && Math.random() < .5) { var t1 = ri(3, 15), t2 = t1 + ri(2, 10), h = 2 * ri(2, 8); return R('Hình thang có hai đáy ' + t1 + ' cm và ' + t2 + ' cm, chiều cao ' + h + ' cm. Diện tích là bao nhiêu cm²?', (t1 + t2) * h / 2, [(t1 + t2) * h, t1 * t2, (t1 + t2) / 2 + h], 'Diện tích hình thang = (đáy lớn + đáy bé) × cao : 2 = (' + t1 + ' + ' + t2 + ') × ' + h + ' : 2 = ' + ((t1 + t2) * h / 2) + ' cm².'); }
      var bb = 2 * ri(2, 12), hh = ri(3, 15);
      return R('Tam giác có đáy ' + bb + ' cm, chiều cao ' + hh + ' cm. Diện tích là bao nhiêu cm²?', bb * hh / 2, [bb * hh, bb + hh, bb * hh / 4], 'Diện tích tam giác = đáy × cao : 2 = ' + bb + ' × ' + hh + ' : 2 = ' + (bb * hh / 2) + ' cm².');
    }
    var k = pick([2, 3, 4]), A0 = ri(2, 12) * 5;
    if (Math.random() < .5) return R('Một hình vuông có diện tích ' + A0 + ' cm². Nếu tăng cạnh lên gấp ' + k + ' lần thì diện tích mới là bao nhiêu cm²?', A0 * k * k, [A0 * k, A0 * 2 * k, A0 + k * k], 'Cạnh gấp ' + k + ' lần thì diện tích gấp ' + k + ' × ' + k + ' = ' + (k * k) + ' lần: ' + A0 + ' × ' + (k * k) + ' = ' + (A0 * k * k) + ' cm².');
    var S0 = 4 * ri(3, 30);
    return R('Tam giác ABC có diện tích ' + S0 + ' cm². M là trung điểm BC, N là trung điểm AM. Diện tích tam giác NBM là bao nhiêu cm²?', S0 / 4, [S0 / 2, S0 / 3, S0 / 8], 'AM chia tam giác thành hai phần bằng nhau (chung đường cao, đáy bằng nhau): ABM = ' + (S0 / 2) + '. N là trung điểm AM nên NBM = một nửa ABM = ' + (S0 / 4) + ' cm².');
  } };

  S.hinhtron = { t: 'Hình tròn', ch: 'E', g: [5, 9], code: 'E3', gen: function (G, L) {
    var r = ri(2, 12);
    if (L === 1) return { q: 'Hình tròn bán kính ' + r + ' cm. Chu vi là bao nhiêu cm? (π = 3,14)', a: dec(2 * r * 3.14), opts: strOpts(dec(2 * r * 3.14), [dec(r * 3.14), dec(r * r * 3.14), dec(4 * r * 3.14), dec(3 * r * 3.14), dec(2 * r * 3)]), ex: 'Chu vi = 2 × r × 3,14 = 2 × ' + r + ' × 3,14 = ' + dec(2 * r * 3.14) + ' cm.' };
    if (L === 2) return { q: 'Hình tròn bán kính ' + r + ' cm. Diện tích là bao nhiêu cm²? (π = 3,14)', a: dec(r * r * 3.14), opts: strOpts(dec(r * r * 3.14), [dec(2 * r * 3.14), dec(4 * r * r * 3.14), dec(r * r * 3.14 / 2), dec(r * r * 3)]), ex: 'Diện tích = r × r × 3,14 = ' + r + ' × ' + r + ' × 3,14 = ' + dec(r * r * 3.14) + ' cm².' };
    var a = 2 * r;
    return { q: 'Một hình vuông cạnh ' + a + ' cm, bên trong vẽ hình tròn lớn nhất. Phần hình vuông nằm ngoài hình tròn có diện tích bao nhiêu cm²? (π = 3,14)', a: dec(a * a - r * r * 3.14), opts: strOpts(dec(a * a - r * r * 3.14), [dec(r * r * 3.14), dec(a * a - r * 3.14), dec(a * a / 4), dec(a * a - r * r * 3)]), ex: 'Hình tròn có bán kính bằng nửa cạnh = ' + r + ' cm, diện tích ' + dec(r * r * 3.14) + '. Phần ngoài = ' + (a * a) + ' − ' + dec(r * r * 3.14) + ' = ' + dec(a * a - r * r * 3.14) + ' cm².' };
  } };

  S.goc = { t: 'Góc', ch: 'E', g: [4, 9], code: 'E4', gen: function (G, L) {
    if (L === 1) { var x = ri(20, 100), y = ri(20, 160 - x); return R('Tam giác có hai góc ' + x + '° và ' + y + '°. Góc còn lại bao nhiêu độ?', 180 - x - y, [360 - x - y, 90 - (x + y) / 2 | 0, 180 - x], 'Tổng ba góc của tam giác là 180°. Góc còn lại = 180 − ' + x + ' − ' + y + ' = ' + (180 - x - y) + '°.'); }
    if (L === 2 || G < 6) {
      var h = ri(1, 11), m = pick([0, 10, 20, 30, 40, 50]), ang = Math.abs(30 * h - 5.5 * m); if (ang > 180) ang = 360 - ang;
      if (ang % 1) { m = 0; ang = Math.min(30 * h, 360 - 30 * h); }
      return R('Lúc ' + h + ' giờ ' + (m < 10 ? '0' : '') + m + ' phút, góc nhỏ giữa kim giờ và kim phút là bao nhiêu độ?', ang, [Math.abs(30 * h - 6 * m) > 180 ? 360 - Math.abs(30 * h - 6 * m) : Math.abs(30 * h - 6 * m), ang + 15, 360 - ang], 'Kim phút quay 6° mỗi phút: ' + (6 * m) + '°. Kim giờ quay 30° mỗi giờ và 0,5° mỗi phút: ' + dec(30 * h + 0.5 * m) + '°. Hiệu (lấy góc nhỏ): ' + ang + '°.');
    }
    var n = pick([5, 6, 8, 9, 10, 12]);
    return R('Mỗi góc trong của một đa giác đều ' + n + ' cạnh bằng bao nhiêu độ?', (n - 2) * 180 / n, [360 / n, n * 180 / n, (n - 2) * 180], 'Tổng các góc trong = (' + n + ' − 2) × 180 = ' + ((n - 2) * 180) + '°. Chia đều cho ' + n + ' góc: ' + ((n - 2) * 180 / n) + '°.');
  } };

  S.demhinh = { t: 'Đếm hình', ch: 'E', g: [1, 9], code: 'E6', gen: function (G, L) {
    if (G <= 2 || L === 1) {
      var n = G === 1 ? ri(3, 4) : ri(3, 7);
      return R('Trên một đường thẳng có ' + n + ' điểm. Có bao nhiêu đoạn thẳng nối hai trong các điểm đó?', C2(n), [n - 1, n, n * (n - 1)], 'Mỗi điểm nối với ' + (n - 1) + ' điểm còn lại, nhưng mỗi đoạn được đếm 2 lần: ' + n + ' × ' + (n - 1) + ' : 2 = ' + C2(n) + '.');
    }
    if (L === 2) {
      var k = ri(3, 8);
      return R('Từ đỉnh A của một tam giác kẻ thêm ' + (k - 2) + ' đoạn xuống cạnh đáy (tổng cộng ' + k + ' đoạn đi từ A xuống đáy). Có tất cả bao nhiêu tam giác?', C2(k), [k, k - 1, C2(k) + k], 'Mỗi tam giác ứng với cách chọn 2 trong ' + k + ' đoạn đi từ A: ' + k + ' × ' + (k - 1) + ' : 2 = ' + C2(k) + '.');
    }
    var a = ri(2, 4), b = ri(2, 5), r = C2(a + 1) * C2(b + 1);
    return R('Một bảng ô vuông có ' + a + ' hàng và ' + b + ' cột. Có tất cả bao nhiêu hình chữ nhật (kể cả hình vuông)?', r, [a * b, r - a * b, (a + 1) * (b + 1)], 'Chọn 2 trong ' + (a + 1) + ' đường ngang: ' + C2(a + 1) + ' cách; 2 trong ' + (b + 1) + ' đường dọc: ' + C2(b + 1) + ' cách. Số hình chữ nhật = ' + C2(a + 1) + ' × ' + C2(b + 1) + ' = ' + r + '.');
  } };

  S.pytago = { t: 'Định lí Py-ta-go', ch: 'E', g: [8, 9], gen: function (G, L) {
    var t = pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10], [9, 12, 15], [20, 21, 29]]), k = L === 3 ? ri(2, 3) : 1;
    var a = t[0] * k, b = t[1] * k, c = t[2] * k;
    if (L === 1) return R('Tam giác vuông có hai cạnh góc vuông ' + a + ' và ' + b + '. Cạnh huyền dài bao nhiêu?', c, [a + b, c + 1, b + 1], 'Cạnh huyền² = ' + a + '² + ' + b + '² = ' + (a * a) + ' + ' + (b * b) + ' = ' + (c * c) + '. Cạnh huyền = ' + c + '.');
    return R('Tam giác vuông có cạnh huyền ' + c + ', một cạnh góc vuông ' + a + '. Cạnh góc vuông còn lại dài bao nhiêu?', b, [c - a, b + 1, c + a], 'Cạnh còn lại² = ' + c + '² − ' + a + '² = ' + (c * c) + ' − ' + (a * a) + ' = ' + (b * b) + '. Cạnh còn lại = ' + b + '.');
  } };

  // ---------- F. TỔ HỢP – LOGIC ----------
  S.tohop = { t: 'Đếm, hoán vị, tổ hợp', ch: 'F', g: [3, 9], code: 'F1', gen: function (G, L) {
    if (L === 1) { var a = ri(2, 5), b = ri(2, 5), c = ri(2, 4); return R('Có ' + a + ' áo, ' + b + ' quần và ' + c + ' đôi giày. Có bao nhiêu cách chọn một bộ gồm 1 áo, 1 quần, 1 đôi giày?', a * b * c, [a + b + c, a * b + c, a * b], 'Mỗi lựa chọn nhân với nhau: ' + a + ' × ' + b + ' × ' + c + ' = ' + (a * b * c) + ' cách.'); }
    if (L === 2) { var n = ri(4, 12); return R(n + ' bạn gặp nhau, mỗi hai bạn bắt tay nhau một lần. Có tất cả bao nhiêu cái bắt tay?', C2(n), [n * (n - 1), n * 2, C2(n) + n], 'Mỗi bạn bắt tay ' + (n - 1) + ' bạn, mỗi cái bắt tay được đếm 2 lần: ' + n + ' × ' + (n - 1) + ' : 2 = ' + C2(n) + '.'); }
    var k = ri(3, 5);
    if (G >= 6 && Math.random() < .5) { var dg = [1, 2, 3, 4, 5].slice(0, k), z = Math.random() < .5; if (z) { dg[0] = 0; var r0 = (k - 1) * fact(k - 1); return R('Từ các chữ số ' + dg.join(', ') + ' lập được bao nhiêu số có ' + k + ' chữ số khác nhau?', r0, [fact(k), r0 + fact(k - 1), fact(k - 1)], 'Chữ số đầu không được là 0: có ' + (k - 1) + ' cách. Các chữ số còn lại xếp tùy ý: ' + (k - 1) + '! = ' + fact(k - 1) + '. Tổng ' + (k - 1) + ' × ' + fact(k - 1) + ' = ' + r0 + '.'); } }
    return R('Có bao nhiêu cách xếp ' + k + ' bạn ngồi thành một hàng ngang?', fact(k), [k * k, fact(k) / 2, k * (k - 1)], 'Chỗ 1 có ' + k + ' cách chọn, chỗ 2 có ' + (k - 1) + ', … Tổng: ' + Array.from({ length: k }, function (_, i) { return k - i; }).join(' × ') + ' = ' + fact(k) + ' cách.');
  } };

  S.dirichlet = { t: 'Dirichlet, trường hợp xấu nhất', ch: 'F', g: [4, 9], code: 'F4', gen: function (G, L) {
    var k = ri(2, 5), m = L === 1 ? 2 : ri(3, 6), cols = ['đỏ', 'xanh', 'vàng', 'trắng', 'đen'].slice(0, k);
    return R('Trong hộp có rất nhiều tất màu ' + cols.join(', ') + '. Bịt mắt, phải lấy ít nhất bao nhiêu chiếc để chắc chắn có ' + m + ' chiếc cùng màu?', k * (m - 1) + 1, [k * m, k * (m - 1), m + k], 'Trường hợp xấu nhất: mỗi màu lấy được ' + (m - 1) + ' chiếc, tổng ' + (k * (m - 1)) + ' chiếc mà chưa có ' + m + ' chiếc cùng màu. Lấy thêm 1 chiếc nữa là chắc chắn: ' + (k * (m - 1) + 1) + '.');
  } };

  S.xacsuat = { t: 'Xác suất', ch: 'F', g: [6, 9], code: 'F3', gen: function (G, L) {
    if (L === 1) { var r = ri(1, 6), b = ri(1, 6), y = ri(1, 6), t = r + b + y; return RS('Túi có ' + r + ' bi đỏ, ' + b + ' bi xanh, ' + y + ' bi vàng. Lấy ngẫu nhiên 1 viên. Xác suất lấy được bi đỏ là?', fr(r, t), [fr(r, b + y), fr(b, t), fr(r + 1, t), fr(1, 3), fr(t - r, t), fr(r, t + 1)], 'Có ' + t + ' viên, trong đó ' + r + ' viên đỏ. Xác suất = ' + r + '/' + t + ' = ' + fr(r, t) + '.'); }
    var s = ri(2, 12), c = 0, list = [];
    for (var i = 1; i <= 6; i++) for (var j = 1; j <= 6; j++) if (i + j === s) { c++; list.push('(' + i + ',' + j + ')'); }
    return RS('Gieo hai con xúc xắc. Xác suất tổng số chấm bằng ' + s + ' là?', fr(c, 36), [fr(1, 11), fr(c + 1, 36), fr(c, 18), fr(1, 6) === fr(c, 36) ? fr(1, 12) : fr(1, 6)], 'Có 6 × 6 = 36 kết quả. Tổng bằng ' + s + ': ' + list.join(' ') + ', có ' + c + ' cách. Xác suất = ' + c + '/36 = ' + fr(c, 36) + '.');
  } };

  S.logic = { t: 'Logic, ma phương', ch: 'F', g: [3, 9], code: 'F5', gen: function (G, L) {
    if (L <= 2) {
      var a = ri(1, 20), sum = 3 * (a + 4);
      if (L === 1) return R('Điền các số từ ' + a + ' đến ' + (a + 8) + ' vào bảng 3 × 3, mỗi số một ô, sao cho tổng mỗi hàng, mỗi cột, mỗi đường chéo đều bằng nhau. Tổng đó bằng bao nhiêu?', sum, [9 * (a + 4), a + 4, sum + 3], 'Tổng 9 số = 9 × ' + (a + 4) + ' = ' + (9 * (a + 4)) + ', chia đều cho 3 hàng: ' + sum + '.');
      return R('Cũng bảng 3 × 3 với các số từ ' + a + ' đến ' + (a + 8) + ' như vậy. Số ở ô chính giữa phải là bao nhiêu?', a + 4, [a, a + 8, sum], 'Ô giữa thuộc 4 đường (hàng giữa, cột giữa, 2 đường chéo). Cộng 4 đường được 4 × ' + sum + ' = tổng 9 số + 3 lần ô giữa, nên ô giữa = (4 × ' + sum + ' − ' + (9 * (a + 4)) + ') : 3 = ' + (a + 4) + '.');
    }
    var x = ri(2, 9), y = ri(2, 9), k = ri(2, 6);
    return R('Một quả dưa nặng bằng ' + x + ' quả cam. Một quả cam nặng bằng ' + y + ' quả mận. ' + k + ' quả dưa nặng bằng bao nhiêu quả mận?', k * x * y, [k * (x + y), x * y, k * x + y], '1 dưa = ' + x + ' cam = ' + x + ' × ' + y + ' = ' + (x * y) + ' mận. ' + k + ' dưa = ' + k + ' × ' + (x * y) + ' = ' + (k * x * y) + ' mận.');
  } };

  var CHAPTERS = { A: 'Số và phép tính', B: 'Dãy số và quy luật', C: 'Số học', D: 'Toán có lời văn', E: 'Hình học', F: 'Tổ hợp và logic' };
  var ORDER = ['congtru', 'sosanh', 'bangnhan', 'tinhnhanh', 'thutu', 'phepmoi', 'phanso', 'dayso', 'cautao', 'chiahet', 'ucbc', 'nguyento', 'chuki', 'tinhnguoc', 'thoigian', 'tonghieu', 'tuoi', 'tbc', 'phantram', 'laiLo', 'chuyendong', 'congviec', 'chuvi', 'dientich', 'hinhtron', 'goc', 'demhinh', 'pytago', 'tohop', 'dirichlet', 'xacsuat', 'logic'];

  function pathFor(G) {
    return ORDER.filter(function (id) { var s = S[id]; return G >= s.g[0] && G <= s.g[1]; })
      .map(function (id) { return { id: id, t: S[id].t, ch: S[id].ch }; });
  }

  root.TOAN = { S: S, CHAPTERS: CHAPTERS, ORDER: ORDER, pathFor: pathFor, gen: function (id, G, L) { return S[id].gen(G, L); } };
})(typeof window !== 'undefined' ? window : globalThis);
