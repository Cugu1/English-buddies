// English Buddies – çevrimdışı çalışma (service worker)
// Sayfa ve dosyalar telefonda saklanır: internet yokken oyunlar, tekrar ve 3D karakterler açılır.
// Yapay zeka (sohbet, günlük ders) için internet gerekir.
const CACHE = "eb-v1"; // dosyalar değişince numarayı artır
const CORE = ["./", "index.html", "manifest.webmanifest", "simgeler/icon-192.png", "simgeler/icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  // yapay zeka sunucusu ve Wikipedia her zaman internetten
  if (/workers\.dev|wikipedia\.org|googleapis\.com/.test(url.hostname)) return;

  // sayfanın kendisi: önce internet (yeni sürüm gelsin), yoksa kayıtlı kopya
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put("index.html", c)); return r; })
      .catch(() => caches.match("index.html")));
    return;
  }
  // diğer dosyalar (js, 3D modeller, kütüphaneler): önce kayıtlı kopya, yoksa internetten alıp sakla
  if (url.origin === location.origin || url.hostname === "cdn.jsdelivr.net") {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); }
      return r;
    })));
  }
});
