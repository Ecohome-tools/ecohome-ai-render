/* Ecohome AI Render - service worker: cho phep cai app, mo nhanh; luon uu tien ban moi tren mang */
var CACHE = 'ear-web-3.0.0';
var SHELL = ['./', 'index.html', 'style.css?v=3.0.0', 'js/presets.js?v=3.0.0', 'js/core.js?v=3.0.0', 'js/prompts.js?v=3.0.0', 'js/prompts2.js?v=3.0.0', 'js/ui.js?v=3.0.0', 'js/studio.js?v=3.0.0', 'js/site.js?v=3.0.0', 'js/tabs.js?v=3.0.0', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // khong dung vao cau noi
  e.respondWith(fetch(e.request).then(function (r) {
    var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, cp); }); return r;
  }).catch(function () { return caches.match(e.request).then(function (m) { return m || caches.match('index.html'); }); }));
});
