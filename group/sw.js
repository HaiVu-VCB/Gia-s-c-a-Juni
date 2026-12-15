/* Study Squad service worker: shows Cô Hài's messages when the app is closed. */
const cfg = JSON.parse(new URL(location).searchParams.get("cfg") || "null");
if (cfg) {
  importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js", "https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");
  firebase.initializeApp(cfg);
  firebase.messaging();   // notification messages are shown automatically
}
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => {
    const w = ws.find(x => x.url.includes("/group/")); return w ? w.focus() : clients.openWindow("./");
  }));
});
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(clients.claim()));
