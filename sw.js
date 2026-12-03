/* Muévete — permite usar la app sin internet. Red primero, copia guardada si no hay conexión. */
var CACHE = "muevete-20261203";
var FILES = ["./", "index.html", "styles.css?v=20261203", "main.js?v=20261203", "lib/manifest.js?v=20261203",
  "manifest.webmanifest?v=20261203", "assets/icon.svg?v=20261203", "assets/icon-192.png?v=20261203", "assets/icon-512.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(function (r) {
    var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); return r;
  }).catch(function () {
    return caches.match(e.request, { ignoreSearch: false }).then(function (m) { return m || caches.match("index.html"); });
  }));
});
