// Service Worker: uygulamayı çevrimdışı çalıştırır.
// ÖNEMLİ: Dosyaları her güncellediğinizde SURUM değerini artırın (kan-v2, kan-v3 ...),
// yoksa telefonlar eski önbelleği göstermeye devam eder.
const SURUM = "kan-v11";
const DOSYALAR = [
  "./",
  "index.html",
  "css/stil.css",
  "js/besinler.js",
  "js/kitap.js",
  "js/dadamo.js",
  "js/app.js",
  "manifest.webmanifest",
  "ikonlar/ikon-180.png",
  "ikonlar/ikon-192.png",
  "ikonlar/ikon-512.png",
];

// Kurulum: tüm dosyaları önbelleğe al.
// cache: "reload" -> tarayıcının HTTP önbelleğini ATLA, dosyayı sunucudan taze al.
// (Aksi halde yeni sürüm kurulurken HTTP önbelleğindeki ESKİ dosyalar kaydedilebilir;
//  GitHub Pages dosyaları ~10 dk önbellekte tutar.)
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(SURUM)
      .then((c) => c.addAll(DOSYALAR.map((u) => new Request(u, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

// Etkinleşme: eski sürüm önbelleklerini sil
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((adlar) => Promise.all(adlar.filter((a) => a !== SURUM).map((a) => caches.delete(a))))
      .then(() => self.clients.claim())
  );
});

// İstekler: önce önbellek, yoksa ağ (ve gelen yanıtı önbelleğe ekle)
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((kayit) =>
      kayit ||
      fetch(e.request).then((yanit) => {
        if (yanit.ok && new URL(e.request.url).origin === location.origin) {
          const kopya = yanit.clone();
          caches.open(SURUM).then((c) => c.put(e.request, kopya));
        }
        return yanit;
      })
    )
  );
});
