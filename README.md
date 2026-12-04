# POSKOPI SaaS — Frontend

Frontend statis (HTML/CSS/JS vanilla) untuk aplikasi POSKOPI SaaS.
Backend berjalan terpisah sebagai Google Apps Script Web App.

## Struktur

```
index.html          ← titik masuk, HARUS berada di root repository
sw.js               ← service worker: aset disimpan agar buka ulang instan
css/
  style.css         ← sistem desain Warm Operational Hospitality
js/
  config.js         ← ⚠️ ISI GAS_API_URL DI SINI SEBELUM PUSH
  ui.js             ← format, ikon, toast, modal, grafik SVG
  api.js            ← klien API + lapisan data SWR + batch + prefetch
  router.js         ← SPA router satu titik masuk
  halaman-pelanggan.js   ← selalu dimuat
  halaman-kasir.js       ┐
  halaman-pemilik.js     ├ dimuat sesuai peran setelah masuk
  halaman-admin.js       ┘
  app.js            ← kerangka, halaman masuk, pemuat modul, boot
```

Pelanggan hanya mengunduh inti + halaman pelanggan (±36 KB gzip). Kode panel
baru diambil ketika seseorang benar-benar masuk sebagai kasir, pemilik, atau
super admin.

Setiap rilis: naikkan `VERSI` di `js/config.js` **dan** di `sw.js`, supaya
peramban tidak menyajikan berkas lama.

## Sebelum push

Buka `js/config.js`, ganti baris `GAS_API_URL` dengan URL `/exec` hasil deploy
Apps Script Anda. Tanpa ini aplikasi hanya menampilkan pesan "Alamat API belum diisi".

## Deploy

Folder **ini** adalah root repository GitHub. Jalankan `git init` di folder ini,
bukan di folder induknya. Lihat `PANDUAN-INSTALASI.md` untuk langkah lengkapnya.

## Cara mengakses

| Siapa | Alamat |
|---|---|
| Pelanggan | `https://<user>.github.io/<repo>/?kedai=<slug-kedai>` |
| Kasir | alamat yang sama → menu "Masuk sebagai kasir" |
| Pemilik / Super Admin | `https://<user>.github.io/<repo>/` → halaman masuk |

Tidak ada berkas backend (`.gs`) di folder ini — itu disalin ke editor Apps Script,
bukan diunggah ke GitHub.
