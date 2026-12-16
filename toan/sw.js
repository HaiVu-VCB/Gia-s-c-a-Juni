// Lưu sẵn app để học được cả khi mất mạng. Đổi VERSION mỗi lần cập nhật app.
var VERSION = 'toan-v4';
var FILES = ['./', 'index.html', 'style.css', 'gen.js', 'app.js', 'config.js', 'manifest.json', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', function (e) { self.skipWaiting(); e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // máy chủ lớp học luôn gọi mạng
  // Mạng trước (để luôn có bản mới), mất mạng thì dùng bản đã lưu.
  e.respondWith(fetch(e.request).then(function (r) { var cp = r.clone(); caches.open(VERSION).then(function (c) { c.put(e.request, cp); }); return r; })
    .catch(function () { return caches.match(e.request, { ignoreSearch: true }); }));
});
