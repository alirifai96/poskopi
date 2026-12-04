/* ==========================================================================
   POSKOPI SaaS — sw.js (Service Worker)
   --------------------------------------------------------------------------
   Aset statis disimpan di peramban supaya kunjungan berikutnya terbuka
   seketika, bahkan di koneksi lambat.

   ATURAN KERAS: permintaan ke Apps Script TIDAK PERNAH di-cache.
   Data kasir dan pesanan harus selalu datang dari server — cache di sini
   hanya untuk berkas tampilan (HTML, CSS, JS, font).
   ========================================================================== */

var VERSI = 'poskopi-1.0.2';   // naikkan setiap rilis agar cache lama dibuang

var ASET = [
  './',
  './index.html',
  './css/style.css',
  './js/config.js',
  './js/ui.js',
  './js/api.js',
  './js/router.js',
  './js/halaman-pelanggan.js',
  './js/app.js'
  // Modul panel (kasir / pemilik / admin) sengaja tidak diprecache:
  // dimuat sesuai peran saat dibutuhkan, lalu ikut tersimpan lewat fetch di bawah.
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(VERSI)
      .then(function (c) { return c.addAll(ASET); })
      .then(function () { return self.skipWaiting(); })
      .catch(function () { /* satu berkas gagal pun, aplikasi tetap jalan tanpa cache */ })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (nama) {
      return Promise.all(nama.map(function (n) {
        if (n !== VERSI) return caches.delete(n);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;

  var url;
  try { url = new URL(req.url); } catch (x) { return; }

  // 1. API Apps Script: selalu langsung ke jaringan, tidak pernah disimpan
  if (url.hostname.indexOf('script.google.com') >= 0 ||
      url.hostname.indexOf('googleusercontent.com') >= 0) {
    return;
  }

  // 2. Navigasi halaman: jaringan dulu, cache sebagai cadangan saat offline
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).catch(function () {
        return caches.match('./index.html').then(function (r) {
          return r || new Response('Offline', { status: 503 });
        });
      })
    );
    return;
  }

  // 3. Aset satu asal: cache dulu, lalu segarkan diam-diam di latar
  if (url.origin === self.location.origin) {
    e.respondWith(
      caches.match(req).then(function (cached) {
        var jaringan = fetch(req).then(function (res) {
          if (res && res.status === 200) {
            var salin = res.clone();
            caches.open(VERSI).then(function (c) { c.put(req, salin); });
          }
          return res;
        }).catch(function () { return cached; });
        return cached || jaringan;
      })
    );
    return;
  }

  // 4. Font Google: cache dulu agar tidak menahan render pada kunjungan ulang
  if (url.hostname.indexOf('fonts.g') >= 0) {
    e.respondWith(
      caches.match(req).then(function (cached) {
        return cached || fetch(req).then(function (res) {
          if (res && (res.status === 200 || res.type === 'opaque')) {
            var salin = res.clone();
            caches.open(VERSI).then(function (c) { c.put(req, salin); });
          }
          return res;
        }).catch(function () { return cached; });
      })
    );
  }
});
