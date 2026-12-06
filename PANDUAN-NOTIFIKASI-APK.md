# poskopi.id — Notifikasi di Aplikasi APK

Versi aplikasi: **1.1.4**

---

## ⚠️ Sebelum menyalin berkas: jangan timpa `js/config.js`

Berkas `js/config.js` di dalam paket ini masih kosong — berisi contoh, bukan
pengaturan Anda. Di dalamnya ada **alamat Apps Script** dan **kunci Firebase**
milik Anda. Kalau ditimpa, aplikasi berhenti bekerja.

Yang benar: **biarkan `js/config.js` Anda apa adanya**, lalu ubah satu baris
saja di dalamnya:

```js
VERSI: '1.1.4',     // sebelumnya '1.1.2'
```

Berkas lain boleh ditimpa semua.

### Berkas yang berubah di 1.1.4

```
index.html              js/app.js               manifest.webmanifest
sw.js                   js/ui.js                favicon.png          (baru)
css/style.css           js/halaman-kasir.js     ikon-192.png         (baru)
                        js/config.js ← satu     ikon-512.png         (baru)
                          baris, jangan ditimpa ikon-maskable-512.png (baru)
                                                ikon-p-180.png       (baru)
                                                logo-poskopi.png     (baru)
                                                logo-tanda.png       (baru)
```

Satu berkas **dihapus**: `ikon.svg`. Kalau masih ada di repository Anda,
buang saja — sudah tidak dirujuk lagi:

```bash
git rm ikon.svg
```

Di sisi Apps Script tidak ada yang perlu diubah.

---

## Apa yang sebenarnya terjadi

Anda sudah memberi izin notifikasi di Android, tetapi poskopi.id tetap berkata
izinnya tidak diberikan. Keduanya benar — hanya saja keduanya berbicara
tentang **dua izin yang berbeda**.

| | Izin notifikasi Android | Izin notifikasi web |
|---|---|---|
| Diberikan kepada | aplikasi APK | halaman poskopi.id di dalamnya |
| Anda beri lewat | pengaturan Android | dialog di dalam halaman |
| Yang dipakai poskopi.id | ❌ bukan ini | ✅ ini |

Izin Android hanya membuka pintu agar aplikasi **boleh** menampilkan
notifikasi. Yang mengirim notifikasi poskopi.id adalah halaman web di dalamnya,
dan halaman itu memerlukan izinnya sendiri.

Masalahnya: **APK yang dibungkus WebView tidak punya izin web itu sama sekali.**
WebView memang tidak menyediakan notifikasi web — bukan menolaknya, melainkan
tidak memilikinya. Jadi dialog izin tidak pernah muncul, dan tidak ada cara
menyalakannya dari dalam APK tersebut.

> Versi 1.1.4 sudah memperbaiki pesannya. Sekarang poskopi.id mengatakan apa
> adanya, dan menyediakan panel **Rincian teknis perangkat ini** di modal
> Notifikasi yang menunjukkan persis apa yang ada dan apa yang tidak.

---

## Yang tetap bekerja di APK sekarang

Selama poskopi.id **terbuka** di layar kasir, semuanya tetap berjalan:

- **Bunyi bel** saat pesanan baru masuk
- **Toast** di semua halaman kasir, bukan hanya halaman pesanan
- **Judul berkedip**
- Antrean menyegarkan diri sendiri tiap 20 detik

Yang hilang hanya satu: notifikasi saat aplikasi **ditutup** atau di latar
belakang.

Untuk kasir yang memang menunggui layar sepanjang jam buka, ini sudah cukup.
Notifikasi luar aplikasi baru penting kalau HP kasir dipakai untuk hal lain
sambil menunggu pesanan.

---

## Cara memperbaiki: APK berbasis Chrome (TWA)

TWA (*Trusted Web Activity*) adalah APK yang di dalamnya memakai **mesin
Chrome**, bukan WebView. Tampilannya tetap aplikasi penuh tanpa alamat
peramban, tetapi semua kemampuan Chrome tersedia — termasuk notifikasi.

poskopi.id 1.1.4 sudah siap untuk ini: manifest, ikon PNG, dan service worker
sudah lengkap.

### Langkah

1. **Deploy dulu versi 1.1.4** ke GitHub Pages seperti biasa
   (`git add .` → `git commit -m "v1.1.4"` → `git push`).
   Tunggu 1–2 menit, lalu buka situsnya dan tekan **Ctrl+Shift+R**.

2. Buka **https://www.pwabuilder.com**

3. Tempel alamat poskopi.id Anda, misalnya
   `https://namaanda.github.io/poskopi/`, lalu klik **Start**.

4. PWABuilder akan memeriksa dan memberi skor. Yang wajib hijau:
   manifest, service worker, dan HTTPS. Ketiganya sudah disiapkan.

5. Klik **Package For Stores** → **Android** → **Generate Package**.

6. Pada pilihan paket, pastikan:

   | Pilihan | Isi |
   |---|---|
   | Package ID | `com.namaanda.poskopi` (bebas, tapi jangan diubah lagi nanti) |
   | Signing key | **Create new** — simpan berkas `.keystore` dan sandinya baik-baik |
   | Display mode | **Standalone** |

   > **Simpan keystore itu.** Tanpa berkas dan sandinya, Anda tidak bisa
   > merilis pembaruan APK yang sama — harus mulai dari package ID baru dan
   > pengguna harus memasang ulang dari nol.

7. Unduh hasilnya. Di dalamnya ada `app-release-signed.apk` — itu yang
   dipasang di HP kasir.

8. Buka poskopi.id dari ikon APK → masuk sebagai kasir → ikon lonceng →
   **Nyalakan**. Dialog izin akan muncul, dan setelah diizinkan, status
   berubah menjadi **Aktif di perangkat ini**. Tekan **Kirim Uji** untuk
   memastikan.

### Memeriksa apakah sudah benar

Buka modal notifikasi → **Rincian teknis perangkat ini**. Yang harus terlihat:

| Baris | Nilai yang benar |
|---|---|
| Dijalankan dari | Aplikasi APK (Chrome) |
| API Notification | Ada |
| API Push | Ada |
| Service worker | Ada |
| Kunci Firebase | Ada |

Kalau **Dijalankan dari** masih berbunyi *Aplikasi APK (WebView)*, APK-nya
belum TWA — ulangi dari langkah 2.

---

## Kalau tidak ingin membuat APK baru

Dua jalan lain, keduanya tanpa membuat APK:

**1. Pasang langsung dari Chrome.** Buka poskopi.id di Chrome HP kasir → menu
titik tiga → **Tambahkan ke Layar Utama**. Hasilnya ikon di layar utama yang
membuka poskopi.id tanpa alamat peramban — mirip APK, dan notifikasinya bekerja
penuh. Ini cara tercepat, tidak perlu PWABuilder sama sekali.

**2. Biarkan APK yang sekarang** dan andalkan bunyi bel selama aplikasi
terbuka. Sah saja kalau HP kasir memang hanya dipakai untuk poskopi.id.

---

## Catatan tentang iPhone/iPad

Notifikasi web di iOS hanya bekerja bila poskopi.id ditambahkan ke Layar Utama
lewat menu **Bagikan**, lalu dijalankan dari ikon itu — minimal iOS 16.4.
Aplikasi sudah mendeteksi ini dan menampilkan petunjuknya sendiri.
