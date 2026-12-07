// Kelime Mirası – çevrimdışı önbellek (ağ öncelikli)
var SURUM = "km-202612071034";
var DOSYALAR = ["./", "index.html", "stil.css?v=202612071034", "uygulama.js?v=202612071034", "veri.js?v=202612071034", "ikon.svg", "ikon-192.png", "manifest.webmanifest", "fontlar/Amiri-Arapca.woff2", "fontlar/Amiri-Arapca-Kalin.woff2"];
self.addEventListener("install", function (e) { e.waitUntil(caches.open(SURUM).then(function (c) { return c.addAll(DOSYALAR.map(function (u) { return new Request(u, { cache: "reload" }); })); })); self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x.indexOf("km-") === 0 && x !== SURUM && x !== "km-ses"; }).map(function (x) { return caches.delete(x); })); })); self.clients.claim(); });
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  if (e.request.url.indexOf("/ses/") > 0) {   // sesler ayrı önbellekte: program güncellenince silinmez
    e.respondWith(fetch(e.request).then(function (r) { if (r.ok) { var k = r.clone(); caches.open("km-ses").then(function (c) { c.put(e.request, k); }); } return r; })
      .catch(function () { return caches.open("km-ses").then(function (c) { return c.match(e.request); }); }));
    return;
  }
  e.respondWith(fetch(e.request).then(function (r) { var k = r.clone(); caches.open(SURUM).then(function (c) { c.put(e.request, k); }); return r; }).catch(function () { return caches.match(e.request); }));
});
