# poskopi.id — Notifikasi di Aplikasi APK

Versi aplikasi: **1.1.6** (frontend) · **1.1.5** (Apps Script, tidak berubah)

---

## ⚠️ Sebelum menyalin berkas: jangan timpa `js/config.js`

Berkas `js/config.js` di dalam paket ini masih kosong — berisi contoh, bukan
pengaturan Anda. Di dalamnya ada **alamat Apps Script** dan **kunci Firebase**
milik Anda. Kalau ditimpa, aplikasi berhenti bekerja.

Yang benar: **biarkan `js/config.js` Anda apa adanya**, lalu ubah satu baris
saja di dalamnya:

```js
VERSI: '1.1.6',     // sebelumnya '1.1.2'
```

Berkas lain boleh ditimpa semua.

### Berkas yang berubah di 1.1.6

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

Di sisi Apps Script, **`Kode.gs` dan `Aksi_Kedai.gs` perlu disalin ulang**
bila Anda belum memasang 1.1.5 — keduanya berubah di rilis itu untuk
melaporkan penolakan FCM apa adanya. Kalau 1.1.5 sudah terpasang, tidak ada
yang perlu diubah di Apps Script untuk 1.1.6.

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

> Versi 1.1.5 sudah memperbaiki pesannya. Sekarang poskopi.id mengatakan apa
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

poskopi.id 1.1.6 sudah siap untuk ini: manifest, ikon PNG, dan service worker
sudah lengkap.

### Langkah

1. **Deploy dulu versi 1.1.6** ke GitHub Pages seperti biasa
   (`git add .` → `git commit -m "v1.1.6"` → `git push`).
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

---

# Error 400 INVALID_ARGUMENT saat menyalakan notifikasi

Galat ini datang dari server Google, dan artinya selalu sama: **ada yang tidak
cocok di konfigurasi Firebase.** Bukan izin, bukan perangkat, bukan jaringan.

Versi 1.1.5 memeriksa sendiri bentuk tiap kolom sebelum apa pun dikirim, jadi
sebagian besar penyebabnya kini disebutkan langsung di layar: buka ikon
lonceng, dan kolom yang salah tertulis di spanduk merah beserta alasannya.

## Dari mana tiap kolom diambil

Buka **Firebase Console → ⚙️ Project settings**.

| Kolom di `js/config.js` | Letaknya | Bentuk yang benar |
|---|---|---|
| `apiKey` | General → Your apps → SDK setup | diawali `AIza`, 39 karakter |
| `authDomain` | sama | `<projectId>.firebaseapp.com` |
| `projectId` | General → Project ID | huruf kecil, angka, tanda hubung |
| `messagingSenderId` | Cloud Messaging → Sender ID | angka saja, 12 digit |
| `appId` | General → Your apps → App ID | `1:<senderId>:web:<kode>` |
| `vapidKey` | **Cloud Messaging → Web Push certificates** | diawali `B`, **tepat 87 karakter** |

## Tiga penyebab, dari yang paling sering

### 1. `vapidKey` bukan kunci yang benar

Penyebab nomor satu. Kolom itu harus diisi **Key pair** dari bagian *Web Push
certificates* — bukan Server key, bukan Web API key, bukan kunci privatnya.

Ciri kunci yang benar: diawali huruf `B` dan panjangnya **tepat 87 karakter**.
Hitung saja. Kalau bukan 87, itu kunci yang salah — dan 1.1.5 akan memberi
tahu berapa panjangnya sekarang.

Kalau di *Web Push certificates* belum ada kunci sama sekali, klik **Generate
key pair** dulu.

### 2. Kolomnya berasal dari dua proyek Firebase yang berbeda

Ini tidak kelihatan dengan mata, karena tiap kolom tampak wajar sendiri-
sendiri. Tapi `appId` memuat ulang `messagingSenderId` di tengahnya:

```
appId:             1:123456789012:web:abc123
                     └────┬─────┘
messagingSenderId:   123456789012     ← harus sama persis
```

Kalau berbeda, berarti kolomnya disalin dari dua aplikasi yang berlainan.
Versi 1.1.5 mencocokkan keduanya dan menyebutkan kedua angkanya bila beda.

### 3. `projectId` tidak sama dengan `ID_FIREBASE_PROJECT`

Perangkat mendaftar ke proyek yang tertulis di `js/config.js`, sedangkan
server mengirim ke proyek yang tertulis di Script Properties. Kalau keduanya
berbeda, pendaftarannya bisa berhasil tapi pesannya tidak akan pernah sampai —
atau ditolak dengan 400.

Panel **Rincian teknis perangkat ini** kini menampilkan keduanya berdampingan
dan menandainya merah bila berbeda:

```
Proyek Firebase (aplikasi)    poskopi-demo
Proyek Firebase (server)      proyek-lain ≠ aplikasi     ← merah
```

Perbaiki yang salah di **Apps Script → Project Settings → Script Properties →
`ID_FIREBASE_PROJECT`**, isi dengan Project ID yang sama persis.

## Setelah memperbaiki konfigurasi

Token lama terlanjur dibuat dengan kunci yang salah, jadi menyimpan perubahan
saja tidak cukup:

1. Muat ulang halaman dengan **Ctrl+Shift+R**
2. Ikon lonceng → **Matikan** (kalau tombolnya ada)
3. **Nyalakan** lagi → token baru dibuat
4. **Kirim Uji**

## Tombol "Kirim Uji" sekarang jujur

Sebelumnya tombol itu selalu berkata "terkirim". Pengiriman notifikasi memang
sengaja dibuat tidak boleh menggagalkan apa pun — galatnya ditelan. Untuk
transaksi itu benar, tapi untuk tombol diagnosa justru menyembunyikan
jawabannya.

Mulai 1.1.5, **Kirim Uji** mengirim langsung dan melaporkan apa adanya:

| Yang dibalas Google | Yang ditampilkan |
|---|---|
| 400 INVALID_ARGUMENT | proyek dan kunci VAPID yang perlu dicocokkan |
| 404 UNREGISTERED | token kedaluwarsa — matikan lalu nyalakan ulang |
| 403 PERMISSION_DENIED | Cloud Messaging API belum aktif di proyek itu |
| 401 UNAUTHENTICATED | otorisasi Apps Script perlu dijalankan ulang |

Kode aslinya tetap disertakan di akhir pesan dalam kurung siku, supaya bisa
dicocokkan dengan dokumentasi Google bila perlu.

## Kalau yang muncul 401 atau 403, bukan 400

Itu soal izin, bukan konfigurasi:

- **Cloud Messaging API belum aktif.** Firebase Console → Project settings →
  Cloud Messaging. Kalau *Firebase Cloud Messaging API (V1)* berstatus
  *Disabled*, aktifkan.
- **Otorisasi Apps Script belum mencakup `firebase.messaging`.** Cakupan itu
  ada di `appsscript.json`. Kalau berkas itu ditambahkan **setelah** skrip
  pertama kali diotorisasi, izinnya belum ikut disetujui. Jalankan satu fungsi
  apa pun dari editor Apps Script secara manual, lalu setujui ulang permintaan
  izin yang muncul.

---

## Ikon dan logo

Seluruh ikon dibuat dari **logo resmi poskopi.id**.

| Berkas | Dipakai untuk |
|---|---|
| `ikon-512.png`, `ikon-192.png` | ikon aplikasi / layar utama |
| `ikon-maskable-512.png` | Android, yang memotong ikon jadi bulat atau membulat |
| `ikon-p-180.png` | ikon layar utama iPhone/iPad |
| `favicon.png` | ikon tab peramban |
| `logo-poskopi.png` | layar pembuka dan halaman masuk |
| `logo-tanda.png` | tanda P putih di bilah sisi |

Ikon aplikasi memakai **tanda P saja**, tanpa tulisan: pada 48 piksel, tulisan
`poskopi.id` menyusut jadi noda. Logo utuh tetap dipakai di layar pembuka dan
halaman masuk.

Warna diambil langsung dari berkas logo: coklat ubin `#5B2308`, oranye aksen
`#EA9030`. Keduanya tercatat di `style.css` sebagai `--logo-coklat` dan
`--logo-oranye`.

---

## Petak menu Kasir Cepat di HP

Petak menu kini **selalu dua kolom** di layar HP. Sebelumnya lebarnya
menyesuaikan sendiri dengan batas minimum 165 piksel, sehingga HP selebar
360 piksel — ukuran yang sangat umum — hanya memuat satu kolom, dan kasir
harus menggulir dua kali lebih panjang untuk menu yang sama.

Pada HP di bawah 380 piksel, jarak dan padding petak dirapatkan agar dua
kolom tetap lapang. Diukur pada 320, 360, 390, 412, 430, 540, dan 768 piksel:
dua kolom di semua lebar HP, empat kolom di tablet, dan tidak ada yang meluar
ke samping di mana pun.
