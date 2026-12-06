// Kelime Mirası – çevrimdışı önbellek (ağ öncelikli)
var SURUM = "km-202612062330";
var DOSYALAR = ["./", "index.html", "stil.css?v=202612062330", "uygulama.js?v=202612062330", "veri.js?v=202612062330", "ikon.svg", "ikon-192.png", "manifest.webmanifest", "fontlar/Amiri-Arapca.woff2", "fontlar/Amiri-Arapca-Kalin.woff2"];
self.addEventListener("install", function (e) { e.waitUntil(caches.open(SURUM).then(function (c) { return c.addAll(DOSYALAR.map(function (u) { return new Request(u, { cache: "reload" }); })); })); self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x.indexOf("km-") === 0 && x !== SURUM; }).map(function (x) { return caches.delete(x); })); })); self.clients.claim(); });
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  e.respondWith(fetch(e.request).then(function (r) { var k = r.clone(); caches.open(SURUM).then(function (c) { c.put(e.request, k); }); return r; }).catch(function () { return caches.match(e.request); }));
});
