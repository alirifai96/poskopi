# PANDUAN INSTALASI — POSKOPI SaaS

Aplikasi ini punya dua bagian yang dipasang terpisah:

| Bagian | Isi | Dipasang di |
|---|---|---|
| **Backend** | 6 berkas `.gs` | Google Apps Script |
| **Frontend** | `index.html`, `css/`, `js/` | GitHub Pages |

Kerjakan **Bagian A dulu sampai selesai**, baru Bagian B. Bagian B butuh satu URL
yang baru muncul di akhir Bagian A.

---

## BAGIAN A — BACKEND (Google Apps Script)

### A1. Buat proyek Apps Script

1. Buka <https://script.google.com> dengan akun Google yang akan menjadi **pemilik sistem**.
   Sebaiknya pakai akun khusus, bukan akun pribadi — seluruh spreadsheet dan folder
   akan tersimpan di Drive akun ini.
2. Klik **New project**.
3. Beri nama proyek: **POSKOPI SaaS**.

### A2. Salin keenam berkas backend

Di panel kiri editor Apps Script ada daftar berkas. Berkas bawaan bernama `Code.gs`.

1. Klik `Code.gs`, hapus seluruh isinya, lalu tempel isi **Kode.gs**.
   Ganti namanya menjadi `Kode` (klik ⋮ di sebelah nama berkas → Rename).
2. Tambahkan lima berkas lain dengan tombol **+** → **Script**, satu per satu:

   | Nama berkas yang dibuat | Isi yang ditempel |
   |---|---|
   | `Auth` | Auth.gs |
   | `Aksi_Kedai` | Aksi_Kedai.gs |
   | `Aksi_Pemilik` | Aksi_Pemilik.gs |
   | `Aksi_Admin` | Aksi_Admin.gs |
   | `Setup` | Setup.gs |

   > Apps Script menambahkan akhiran `.gs` sendiri — cukup ketik namanya saja.

3. Klik ikon **Save** (💾).

### A3. Ganti email dan kata sandi admin

Buka berkas **Setup**, cari dua baris di bagian paling atas:

```javascript
var ADMIN_EMAIL = 'admin@poskopi.id';
var ADMIN_SANDI = 'GantiSandiIni2026!';
```

Ganti dengan email dan kata sandi Anda sendiri. Ini akan menjadi akun **Super Admin**
pertama. Simpan.

### A4. Jalankan setup — HANYA SEKALI

1. Di bagian atas editor ada dropdown nama fungsi. Pilih **`setupAwal`**.
2. Klik **▶ Run**.
3. Google akan meminta izin:
   - Klik **Review permissions** → pilih akun Anda
   - Muncul peringatan "Google hasn't verified this app" → klik **Advanced** →
     **Go to POSKOPI SaaS (unsafe)**. Ini normal untuk skrip buatan sendiri.
   - Klik **Allow**.
4. Tunggu sampai selesai (sekitar 15–30 detik), lalu buka **Execution log** di bawah.

Anda akan melihat:

```
✅ SETUP SELESAI
   Spreadsheet master : https://docs.google.com/...
   Folder Drive       : https://drive.google.com/...
   Akun Super Admin   : email-anda@...
```

> ⚠️ **Jangan jalankan `setupAwal` lebih dari sekali.** Menjalankannya dua kali membuat
> folder dan spreadsheet kembar. Kalau terlanjur, hapus manual folder "POSKOPI SaaS"
> di Drive dan hapus semua isi Script Properties, baru ulangi.

### A5. Isi rekening sistem

1. Klik ikon ⚙️ **Project Settings** di panel kiri.
2. Scroll ke **Script Properties** → **Edit script properties**.
3. Cari baris `REKENING_SISTEM`, ganti nilainya dengan rekening tujuan pembayaran
   langganan Anda, contoh: `BCA · 1234567890 · a.n. Nama Anda`.
4. **Save script properties**.

### A6. (Opsional) Buat kedai contoh

Kalau ingin langsung mencoba tanpa mengisi data manual:

1. Pilih fungsi **`buatKedaiContoh`** → **▶ Run**.
2. Cek Execution log — muncul kode kedai, tautan pesanan, dan login pemiliknya.

Kedai contoh ini aman dihapus belakangan.

### A7. Deploy sebagai Web App

1. Klik **Deploy** (kanan atas) → **New deployment**.
2. Klik ikon ⚙️ di sebelah "Select type" → pilih **Web app**.
3. Isi:

   | Kolom | Nilai |
   |---|---|
   | Description | `v1` |
   | Execute as | **Me** |
   | Who has access | **Anyone** |

4. Klik **Deploy** → **Authorize access** bila diminta.
5. **SALIN URL yang muncul.** Bentuknya:
   `https://script.google.com/macros/s/AKfycb..../exec`

   Simpan dulu di Notepad. URL ini dipakai di Bagian B.

> **Kenapa "Anyone"?** Pelanggan memesan tanpa akun Google. Seluruh pengamanan ada di
> dalam kode — setiap fungsi server memeriksa sesi, peran, dan keterkaitan kedai
> sebagai baris pertamanya.

### A8. (Disarankan) Nyalakan penghangat cache

Ini membuat halaman menu pelanggan terbuka lebih cepat, karena data sudah
disiapkan sebelum ada yang membukanya.

1. Pilih fungsi **`pasangPemicuHangat`** → **▶ Run**.
2. Cek Execution log — muncul konfirmasi pemicu terpasang setiap 5 menit.

> **Kuota:** akun Google gratis dibatasi sekitar 90 menit waktu pemicu per hari.
> Setiap 5 menit berarti 288 kali jalan sehari — untuk 5 kedai masih jauh di bawah
> batas. Kalau jumlah kedai bertambah banyak dan kuota mulai penuh, matikan dengan
> menjalankan **`hapusPemicuHangat`**.

### A8b. Kedaluwarsa pesanan (sudah aktif otomatis)

Halaman pesanan pelanggan terbuka untuk siapa saja tanpa akun. Supaya antrean
kasir tidak bisa dipadati pesanan iseng, pesanan yang tidak pernah diproses
akan gugur sendiri — ini **sudah berjalan** lewat pemicu dari langkah A8 dan
pemicu harian, tanpa pengaturan tambahan.

Pesanan yang gugur **tidak dihapus**. Statusnya berubah jadi `KEDALUWARSA`,
jadi tetap bisa ditelusuri di laporan, dan tidak lagi dihitung sebagai omzet.

Tiga angka di bawah ini bisa diubah lewat tab **KONFIG** di spreadsheet master
(isi kolom `kunci` dan `nilai`). Kalau barisnya tidak ada, nilai bawaan dipakai.

| kunci | bawaan | arti |
|---|---|---|
| `pesanan_kedaluwarsa_menit` | `120` | umur pesanan yang belum diproses. Isi `0` untuk mematikan fitur ini |
| `pesanan_tertunda_maks` | `5` | berapa pesanan menggantung yang boleh dimiliki satu nomor HP |
| `pesanan_per_kedai_maks` | `60` | pesanan baru per kedai per 10 menit, berapa pun nomor HP yang dipakai |

> **Menyetel `pesanan_kedaluwarsa_menit`:** isi lebih lama dari jeda terburuk
> antara pelanggan memesan dan kasir menekan terima. Kalau diisi terlalu pendek,
> pesanan pembeli sungguhan ikut gugur saat kedai sedang ramai.

> **Kalau kedai sangat ramai** dan pembeli sungguhan mulai ditolak dengan pesan
> "terlalu banyak percobaan", naikkan `pesanan_per_kedai_maks`. Angka 60 per 10
> menit itu jauh di atas lalu lintas normal (sekitar 100 transaksi sehari).

### A8c. Pengingat promo via WhatsApp

Pemilik bisa mengirim pengingat ke pelanggan yang kartu promonya sudah penuh
atau hampir penuh, lewat menu **Pengingat Promo** di panel pemilik.

**Pesan tidak dikirim oleh server.** Aplikasi menyiapkan daftar pelanggan
beserta teks pesannya; pemilik meninjau, boleh menyunting, lalu menekan
**Buka WhatsApp** — WhatsApp miliknya terbuka dengan pesan sudah terisi, dan
pemilik sendiri yang menekan kirim. Jadi tidak perlu WhatsApp Business API,
tidak ada biaya per pesan, dan nomor pelanggan tidak pernah dikirim ke pihak
ketiga mana pun.

Pelanggan dikelompokkan jadi tiga:

| Keadaan | Siapa yang masuk |
|---|---|
| Gratis siap ditukar | punya voucher yang masih berlaku |
| Hampir dapat gratis | kurang sedikit lagi dari syarat promo |
| Lama tidak datang | punya cup terkumpul tapi sudah lama tidak membeli |

Pelanggan yang baru saja diingatkan otomatis disembunyikan supaya tidak
berubah jadi gangguan. Semuanya bisa disetel lewat tab **KONFIG**:

| kunci | bawaan | arti |
|---|---|---|
| `pengingat_jeda_hari` | `7` | jeda minimum sebelum pelanggan yang sama muncul lagi |
| `pengingat_dekat_sisa` | `3` | dianggap "hampir dapat gratis" bila kurang segini cup |
| `pengingat_diam_hari` | `14` | dianggap "lama tidak datang" setelah sekian hari |
| `pesan_pengingat_siap` | (lihat di bawah) | templat pesan untuk voucher siap ditukar |
| `pesan_pengingat_dekat` | (lihat di bawah) | templat pesan untuk yang hampir dapat gratis |
| `pesan_pengingat_diam` | (lihat di bawah) | templat pesan untuk yang lama tidak datang |

Templat boleh diganti sesuai gaya bahasa kedai. Kata dalam kurung kurawal
diganti otomatis:

`{nama}` nama depan pelanggan · `{kedai}` nama kedai · `{cup}` cup terkumpul ·
`{syarat}` syarat promo · `{sisa}` kurang berapa cup · `{jumlah}` banyaknya
gelas gratis · `{tgl_berlaku}` batas berlaku voucher · `{hari}` sudah berapa
hari tidak datang.

> Tanda bintang di sekeliling kata membuatnya **tebal** di WhatsApp.

> Pengingat hanya muncul kalau ada promo berstatus AKTIF. Kalau promonya
> dinonaktifkan, daftarnya kosong dengan sendirinya.

### A8c-2. Notifikasi pesanan baru

Kasir diberi tahu setiap kali ada pesanan baru, **di halaman mana pun** dalam
panel kasir — termasuk saat sedang mencatat di Kasir Cepat atau mengatur
ketersediaan menu. Pemberitahuannya tiga lapis:

1. **Bunyi bel** — dua nada pendek. Ini yang paling penting, karena kasir
   sering sedang menghadap mesin kopi, bukan layar. Bisa dimatikan lewat ikon
   lonceng di kanan atas halaman; setelannya tersimpan per perangkat.
2. **Judul tab berkedip** — menampilkan `(2) PESANAN BARU` saat tab POSKOPI
   tidak sedang dibuka, dan berhenti sendiri begitu kasir kembali melihatnya.
3. **Notifikasi sistem** — muncul di luar peramban. Perlu izin sekali: tekan
   tombol **Nyalakan Notifikasi** di halaman Pesanan Masuk. Kalau izinnya
   ditolak, dua lapis lainnya tetap berfungsi.

Saat kasir sedang berada di luar halaman Pesanan Masuk, toast-nya dilengkapi
tombol **Lihat** yang langsung membuka antreannya.

> **Hanya untuk akun kasir.** Pemilik tetap bisa membuka panel kasir, tetapi
> tidak dibunyikan dan tidak menerima notifikasi — pemilik yang sedang
> mengerjakan laporan tidak perlu diganggu tiap ada pesanan masuk. Kontrol
> notifikasinya pun tidak ditampilkan untuk akun pemilik.

> Pesanan yang sudah ada **sebelum** halaman dibuka tidak dibunyikan, dan
> memuat ulang halaman tidak membunyikan ulang pesanan yang sama.

> **Supaya notifikasi tetap sampai**, antrean terus disegarkan walau tab
> tersembunyi — hanya temponya dilambatkan dari 20 detik menjadi 45 detik agar
> hemat kuota. Keduanya bisa diubah di `js/config.js`
> (`REFRESH_KASIR_MS` dan `REFRESH_KASIR_SEMBUNYI_MS`).

> Tab POSKOPI harus tetap **terbuka** di perangkat kasir. Notifikasi ini
> berjalan di dalam peramban, jadi kalau tabnya ditutup sama sekali, tidak ada
> yang memberi tahu.

### A8c-3. Notifikasi walau aplikasi ditutup (opsional)

Bunyi bel dan judul tab di bagian sebelumnya hanya bekerja selama tab POSKOPI
terbuka. Supaya kasir tetap diberi tahu **walau tabnya sudah ditutup**,
siapkan notifikasi dorong lewat Firebase Cloud Messaging.

Ini **dipasang sekali oleh pengelola POSKOPI** — satu proyek Firebase melayani
semua kedai. Pemilik kedai dan kasir tidak perlu membuat apa pun. Gratis:
tidak perlu mengaktifkan Billing dan tidak perlu berkas kunci service account.

**Langkah 1 — Buat proyek Firebase**

1. Buka `https://console.firebase.google.com` dengan **akun Google yang sama**
   dengan pemilik Apps Script, lalu **Add project**. Google Analytics boleh dilewati.
2. Di halaman proyek, klik ikon **Web** (`</>`) untuk menambahkan aplikasi web.
   Beri nama bebas, misalnya "POSKOPI Web". **Hosting tidak perlu dicentang.**
3. Salin nilai `apiKey`, `authDomain`, `projectId`, `messagingSenderId`, dan
   `appId` yang muncul. Bisa dilihat lagi kapan saja di
   **Project settings → General → Your apps**.
4. Buka **Project settings → Cloud Messaging**. Di bagian **Web Push
   certificates**, klik **Generate key pair**, lalu salin kuncinya
   (ini yang disebut `vapidKey`).

**Langkah 2 — Isi di frontend**

Buka `js/config.js`, isi bagian `FIREBASE` dengan keenam nilai tadi. Kalau
dibiarkan kosong, fitur ini mati dan aplikasi tetap berjalan normal.

**Langkah 3 — Isi di Apps Script**

1. Apps Script → ikon gerigi **Project Settings** → **Script Properties** →
   tambahkan `ID_FIREBASE_PROJECT` berisi **projectId** yang sama.
2. Di **Project Settings**, centang **"Show appsscript.json manifest file"**.
3. Buka berkas `appsscript.json` yang muncul, ganti isinya dengan berkas
   `appsscript.json` yang disertakan. Berkas ini menambahkan izin
   `firebase.messaging` dan `script.external_request`.
4. **Jalankan `migrasiSkema`** (ada tabel baru `PERANGKAT`).
5. Jalankan fungsi apa pun sekali lalu **setujui izin baru** saat diminta.
   Tanpa persetujuan ini, pengiriman notifikasi akan diam-diam gagal.
6. Deploy ulang: **Deploy → Kelola deployment → edit → New version**.

**Langkah 4 — Nyalakan di perangkat kasir**

Di halaman **Pesanan Masuk**, tekan tombol **Nyalakan Notifikasi**, lalu
**Izinkan**. Perlu dilakukan sekali di tiap perangkat. Tombol **Kirim Uji**
memastikan jalurnya benar-benar sampai.

> **iPhone dan iPad perlu satu langkah tambahan.** Apple hanya mengizinkan
> notifikasi untuk situs yang sudah ditambahkan ke Layar Utama: buka menu
> **Bagikan** → **Tambahkan ke Layar Utama**, lalu jalankan POSKOPI dari ikon
> itu. Perlu iOS 16.4 atau lebih baru. Di Android dan komputer, langkah ini
> tidak diperlukan — cukup tekan Izinkan.

> Token perangkat yang sudah tidak berlaku (kasir ganti HP, peramban
> dibersihkan) dibuang sendiri oleh sistem saat FCM menolaknya, jadi daftarnya
> tidak menumpuk.

> Kalau Firebase bermasalah atau belum disetel, pesanan pelanggan **tetap
> tersimpan normal** — notifikasinya saja yang tidak terkirim.

### A8d. Layanan antar (opsional, bawaannya mati)

Fitur ini **mati secara bawaan**. Selama mati, halaman pelanggan sama sekali
tidak menampilkan pilihan antar maupun form alamat.

Menyalakannya: panel pemilik → **Profil Kedai** → bagian **Layanan Antar**.

1. Isi **Nomor WhatsApp Usaha** lebih dulu. Ke nomor inilah pesanan antar
   dikirim. Tanpa nomor ini sakelarnya ditolak — pesanan antar tidak akan
   sampai ke siapa pun.
2. Isi **Keterangan untuk Pelanggan** bila perlu, misalnya
   `Ongkir Rp 5.000, area Antapani saja`. Teks ini tampil tepat di atas
   pilihan Ambil Sendiri / Diantar.
3. Nyalakan sakelar **Aktifkan**, lalu **Simpan Perubahan**.

Setelah aktif, pelanggan melihat dua pilihan di keranjang. Bila memilih
**Diantar**, muncul kolom **Alamat Pengiriman** (wajib) dan **Catatan**
(opsional). Saat menekan **Kirim Pesanan**, dua hal terjadi sekaligus:
pesanan tercatat di antrean kasir, **dan** WhatsApp pelanggan terbuka dengan
detail pesanan sudah terisi, tinggal menekan kirim ke nomor usaha Anda.

Di panel kasir, pesanan antar diberi tanda **DIANTAR** beserta alamatnya,
dan alamat itu ikut tercetak di struk untuk pengantar.

> **Kalau WhatsApp tidak terbuka otomatis:** sebagian peramban memblokir
> jendela baru. Halaman konfirmasi menyediakan tombol **Kirim Detail ke
> WhatsApp** sebagai cadangan, dan pesanannya tetap sudah masuk antrean.

**Alamat diingat otomatis.** Setelah pelanggan sekali memesan antar, alamatnya
tersimpan di perangkatnya sendiri dan terisi otomatis pada pesanan berikutnya.
Alamat itu **tidak disimpan di server** dan tidak pernah bisa dilihat lewat
pencarian kartu promo — kalau disimpan di sana, nomor HP seseorang akan
menjadi cara mengetahui alamat rumahnya. Alamat juga baru terisi bila nomor HP
yang diketik sama dengan nomor yang tersimpan, sehingga pada perangkat yang
dipakai bergantian tidak ada alamat orang lain yang bocor. Pelanggan bisa
menghapusnya lewat tombol **Hapus** di sebelah keterangan alamat.

> **Ongkos kirim belum dihitung otomatis.** Totalnya hanya harga menu.
> Sepakati ongkirnya lewat WhatsApp, atau tulis di kolom keterangan.

### A8e. Cetak struk

Struk tersedia dua jalan masuk: otomatis ditawarkan setelah kasir menerima
pembayaran, dan lewat tombol **Struk** pada pesanan yang sudah selesai di
halaman Pesanan Masuk.

Ada empat tombol, semuanya dari isi struk yang sama persis:

| Tombol | Keterangan |
|---|---|
| **Cetak Bluetooth** | langsung ke printer termal, tanpa aplikasi tambahan |
| **Cetak** | membuka dialog cetak peramban, ukuran kertas 58mm |
| **Kirim WhatsApp** | struk sebagai teks ke nomor HP pelanggan |
| **Salin** | menyalin teks struk |

**Soal printer Bluetooth — baca ini sebelum membeli printer.** Tombol *Cetak
Bluetooth* memakai Web Bluetooth, yang hanya bisa menjangkau printer
**Bluetooth LE (BLE)**. Printer termal murah banyak yang masih memakai
**Bluetooth klasik (SPP)**, dan jenis itu **tidak bisa** dijangkau langsung
dari peramban mana pun — ini batasan peramban, bukan aplikasi ini.

| Perangkat kasir | Cetak Bluetooth | Cetak (dialog) |
|---|---|---|
| Android + Chrome | ✅ bila printernya BLE | ✅ |
| Windows/Mac + Chrome/Edge | ✅ bila printernya BLE | ✅ |
| iPhone/iPad (Safari) | ❌ tidak didukung | ✅ |

Kalau printer Anda tidak terdeteksi, pakai tombol **Cetak**. Jalur itu bekerja
dengan printer apa pun yang sudah terpasang di perangkat — termasuk printer
Bluetooth klasik yang dipasangkan lewat pengaturan Bluetooth sistem atau
aplikasi pencetak seperti RawBT.

Teks kaki struk bisa diubah di **Profil Kedai → Struk**. Nama, alamat, dan
nomor HP kedai di kepala struk diambil dari **Identitas Kedai**.

### A9. Periksa hasilnya

Pilih fungsi **`periksaLingkungan`** → **▶ Run** → buka Execution log.
Harus muncul `✅ Spreadsheet master OK` beserta daftar tab dan jumlah pemicu.

---

## MEMPERBARUI KE VERSI BARU

Kalau POSKOPI sudah berjalan dan Anda menerima berkas versi baru:

1. **Backend** — buka editor Apps Script, tempel isi setiap berkas `.gs` yang
   dikirim menimpa isi berkas lama dengan nama yang sama, lalu **Simpan**.
2. **Jalankan `migrasiSkema`** — pilih fungsi **`migrasiSkema`** → **▶ Run** →
   buka Execution log. Fungsi ini menambahkan kolom baru ke spreadsheet master
   dan ke setiap spreadsheet kedai, lalu membersihkan cache.
3. **Deploy ulang** — **Deploy** → **Kelola deployment** → ikon pensil →
   **Versi: New version** → **Deploy**. Tanpa langkah ini, pengguna masih
   memakai kode yang lama.
4. **Frontend** — ganti isi folder kerja dengan isi ZIP yang baru (jangan lupa
   isi ulang `js/config.js`), lalu `git add . && git commit -m "versi baru" &&
   git push`.

> **Kenapa `migrasiSkema` perlu dijalankan:** versi baru kadang menambah kolom
> di tabel. Kalau kolomnya belum ada, aplikasi tetap jalan tetapi data baru
> tersebut tidak tersimpan — tanpa pesan galat apa pun. Fungsi ini hanya
> menulis ulang baris header dan membuat tab yang belum ada; isi barisnya
> tidak disentuh, jadi aman dijalankan berulang kali.

---

## BAGIAN B — FRONTEND (GitHub Pages)

### B1. Ekstrak dan isi konfigurasi

1. Unduh `poskopi-frontend.zip`, lalu **ekstrak** ke folder yang mudah ditemukan,
   misalnya `Documents\poskopi`.
2. Folder hasil ekstraksi itulah **folder kerja Anda**. Isinya harus langsung terlihat:

   ```
   index.html      ← harus ada di sini, bukan di dalam subfolder
   sw.js
   README.md
   PANDUAN-INSTALASI.md
   css/
   js/
   ```

3. Buka `js/config.js` dengan Notepad atau editor teks apa pun.
4. Ganti baris ini:

   ```javascript
   GAS_API_URL: 'https://script.google.com/macros/s/GANTI_DENGAN_ID_DEPLOY_ANDA/exec',
   ```

   dengan URL `/exec` yang Anda salin di langkah A7. Simpan.

> Kalau langkah ini dilewati, situs akan tampil tapi menampilkan pesan
> "Alamat API belum diisi".

### B2. Pasang Git

**Windows:** unduh dari <https://git-scm.com/download/win>, install dengan pengaturan
bawaan. Setelah itu buka **PowerShell** dari Start Menu.

**Mac:** buka Terminal, ketik `git --version`. Kalau belum ada, macOS menawarkan
instalasi otomatis.

Verifikasi:

```bash
git --version
```

### B3. Setel identitas Git (sekali seumur hidup komputer)

```bash
git config --global user.name "Nama Anda"
git config --global user.email "email@akun-github-anda.com"
```

`user.name` bebas — hanya label di riwayat. `user.email` sebaiknya sama dengan email
akun GitHub agar riwayat terhubung ke profil Anda.

### B4. Buat repository di GitHub

1. Daftar/masuk di <https://github.com>.
2. Klik **+** (kanan atas) → **New repository**.
3. Isi nama, misalnya `poskopi`.
4. Pilih **Public** — GitHub Pages gratis hanya untuk repository publik. Ini aman,
   karena berkas frontend tidak memuat kata sandi apa pun, hanya alamat API yang
   memang bersifat publik.
5. **JANGAN** centang "Add a README file", `.gitignore`, atau license.
6. Klik **Create repository**. Biarkan halaman instruksi yang muncul tetap terbuka.

### B5. Masuk ke folder kerja dan periksa isinya

Buka folder hasil ekstraksi di File Explorer, klik address bar, ketik `powershell`,
lalu Enter — PowerShell langsung terbuka di folder itu.

Periksa isinya:

```powershell
dir
```

**Yang wajib terlihat:** `index.html`, folder `css`, folder `js`.

> ⚠️ Kalau yang muncul justru folder `frontend` atau `backend`, Anda berada satu level
> terlalu tinggi. Ketik `cd frontend` dulu. **Jangan lanjut sebelum `index.html`
> terlihat** — Git akan menerima folder yang salah tanpa protes sedikit pun, dan
> hasilnya situs 404 meski semua perintah sukses.

### B6. Unggah pertama kali

Jalankan satu per satu:

```bash
git init
```
```bash
git add .
```
> Ada **titik** di akhir — artinya "semua berkas di folder ini". Tanpa titik, tidak ada
> yang ditambahkan.

```bash
git commit -m "Upload pertama"
```
```bash
git branch -M main
```
```bash
git remote add origin https://github.com/USERNAME/NAMA-REPO.git
```
> Ganti `USERNAME` dan `NAMA-REPO` dengan milik Anda.

```bash
git push -u origin main
```

Saat diminta:
- **Username:** username GitHub Anda
- **Password:** **Personal Access Token**, bukan kata sandi akun

> 💡 Saat mengetik atau menempel token, **layar tidak menampilkan apa pun** — tidak ada
> bintang, tidak ada karakter. Ini normal. Tempel lalu tekan Enter.

Tanda berhasil: muncul `Writing objects: 100%` dan `* [new branch] main -> main`.

### B7. Kalau muncul "Password authentication is not supported"

GitHub tidak lagi menerima kata sandi akun untuk `git push`. Buat token:

1. Buka <https://github.com/settings/tokens>
2. **Generate new token** → **Generate new token (classic)**
3. Isi:
   - **Note:** `git-push-token`
   - **Expiration:** 90 days (atau No expiration)
   - **Centang scope:** ✅ **repo**
4. **Generate token** → **salin token** (`ghp_…`). Token hanya tampil sekali — simpan
   dulu di Notepad.
5. Ulangi `git push -u origin main`, tempel token sebagai password.

Kalau terlalu rumit, alternatifnya **GitHub Desktop** (<https://desktop.github.com>):
login lewat browser → **Add Local Repository** → pilih folder → **Publish repository**.

### B8. Aktifkan GitHub Pages

1. Buka repo Anda di github.com. Pastikan **`index.html` terlihat di root**, dan ada
   folder `css/` serta `js/` (bukan berkas CSS/JS berserakan di root).
2. **Settings** (tab paling kanan) → **Pages** (sidebar kiri).
3. Isi:

   | Kolom | Nilai |
   |---|---|
   | Source | **Deploy from a branch** |
   | Branch | **main** · **/ (root)** |
   | Enforce HTTPS | ✅ wajib dicentang |

4. **Save**. Tunggu 1–2 menit, refresh halaman. Muncul:
   *"Your site is live at https://USERNAME.github.io/NAMA-REPO/"*

### B9. Uji

1. Buka URL tersebut → muncul halaman **Masuk**.
2. Masuk dengan email dan kata sandi Super Admin (yang Anda isi di langkah A3).
3. Buka **Kelola Kedai** → **Daftarkan Kedai Baru**. Catat kredensial pemilik yang
   ditampilkan di akhir — sistem tidak mengirim email.
4. Keluar, lalu masuk sebagai pemilik kedai. Isi menu di **Menu & Kategori**.
5. Buat akun kasir di **Akun Kasir**.
6. Buka tautan pelanggan: `https://USERNAME.github.io/NAMA-REPO/?kedai=<slug>`

### B10. Alur pemakaian sehari-hari

```
PELANGGAN                     KASIR
pilih menu
masukkan nomor HP
kirim pesanan        ──────▶  pesanan muncul di "Pesanan Masuk"
dapat nomor pesanan           klik "Terima & Bayar"
                              pilih cara bayar (Tunai / Transfer / QRIS)
tunjukkan nomor      ──────▶  ketik uang diterima → kembalian dihitung otomatis
                              klik "Terima & Selesaikan"
                              ↓
                              pesanan SELESAI · cup promo bertambah
```

Pelanggan tidak mengetik nama, tidak menulis catatan, dan tidak memilih cara bayar.
Satu-satunya yang mereka isi adalah **nomor HP**, yang dipakai untuk kartu promo.
Kasir menyelesaikan transaksi dalam **satu klik** — tidak ada langkah "Proses" lalu
"Selesai" yang terpisah.

---

## Cara memperbarui nanti

### Mengubah frontend

Setelah mengubah berkas apa pun di folder kerja:

```bash
git add .
git commit -m "Deskripsi singkat perubahan"
git push
```

GitHub Pages membangun ulang dalam 1–2 menit. Kalau halaman masih versi lama, itu
cache peramban — tekan **Ctrl+Shift+R**, atau buka di jendela Incognito.

### Mengubah backend

Setelah mengedit berkas `.gs` di Apps Script:

1. **Deploy** → **Manage deployments**
2. Klik ✏️ (edit) pada deployment yang ada
3. **Version** → **New version** → **Deploy**

> ⚠️ Kalau Anda membuat *New deployment* alih-alih versi baru, URL `/exec` akan berubah
> dan frontend perlu diperbarui juga. Lebih aman selalu pakai **New version**.

---

## Troubleshooting

| Yang terlihat | Penyebab | Solusi |
|---|---|---|
| Halaman 404 di GitHub Pages | `index.html` tidak di root repo | Buka repo di browser. Kalau yang terlihat folder `frontend/`, lihat **Perbaikan: salah folder** di bawah |
| Halaman tampil tanpa warna/layout | Folder `css/` dan `js/` tidak terbawa | Pastikan struktur folder utuh, lalu push ulang |
| "Alamat API belum diisi" | `js/config.js` belum diedit | Isi `GAS_API_URL`, lalu `git add . && git commit -m "fix config" && git push` |
| "Respons bukan JSON" | Deployment bukan Web App, atau akses bukan "Anyone" | Ulangi langkah A7 dengan pengaturan yang benar |
| "Tidak dapat terhubung ke server" | URL `/exec` salah, atau tidak ada internet | Periksa URL di `js/config.js`, bandingkan dengan Apps Script |
| Login gagal terus padahal sandi benar | `setupAwal` dijalankan dua kali → SALT berubah | Jalankan `periksaLingkungan`. Bila perlu, reset dan ulangi setup dari nol |
| `fatal: not a git repository` | Belum `git init`, atau salah folder | `dir` dulu, pastikan `index.html` terlihat |
| `remote origin already exists` | `git remote add` sudah pernah jalan | Lewati. Kalau URL salah: `git remote set-url origin <url>` |
| `src refspec main does not match any` | Belum ada commit | `git add .` lalu `git commit -m "Upload pertama"` |
| `LF will be replaced by CRLF` | Perbedaan format baris Windows/Linux | Abaikan — ini peringatan, bukan error |
| Data di aplikasi tidak berubah padahal Sheets sudah diedit manual | Cache server | Jalankan fungsi `bersihkanCache` di Apps Script, atau tunggu maksimal 1 jam |
| Setelah update, peramban masih memakai versi lama | Service worker menyimpan aset lama | Naikkan `VERSI` di `sw.js` dan `VERSI` di `js/config.js` sebelum push, lalu Ctrl+Shift+R |
| "Gagal memuat modul" saat masuk | Koneksi terputus saat mengambil berkas panel | Klik Muat Ulang. Berkas panel diunduh terpisah sesuai peran |

### Perbaikan: salah folder yang di-push

Gejalanya: situs 404, semua perintah git sukses tanpa error, dan di halaman repo
GitHub yang terlihat di root adalah **folder** (`frontend/`, `backend/`), bukan
`index.html`.

Tidak perlu menghapus repository. Push ulang dari folder yang benar:

```powershell
cd "C:\path\ke\folder\frontend"
```
```powershell
dir
```
> Wajib terlihat `index.html`, `css`, `js`. Jangan lanjut sebelum itu.

```bash
git init
git add .
git commit -m "Fix: push dari folder frontend"
git branch -M main
git remote add origin https://github.com/USERNAME/NAMA-REPO.git
git push -u origin main --force
```

`--force` menimpa isi repository dengan versi lokal. Aman di sini karena isi lama
memang struktur yang salah.

---

## Istilah

- **Repository (repo)** — folder proyek di GitHub, seperti Google Drive-nya programmer
- **Commit** — menyimpan perubahan dengan catatan singkat; riwayatnya tercatat
- **Push** — mengirim commit dari komputer ke GitHub
- **Branch** — cabang proyek; yang dipakai di sini `main`
- **Personal Access Token** — "kata sandi khusus" GitHub untuk operasi Git lewat terminal
- **Deployment** — versi Apps Script yang bisa diakses lewat URL
- **Slug** — pengenal kedai di URL, misalnya `kopi-senja`

---

## Pemeliharaan rutin

| Kapan | Apa |
|---|---|
| Setiap hari, otomatis | Pemicu `pemicuHarian` menerbitkan tagihan dan memindahkan status kedai |
| Setelah mengedit Sheets langsung | Jalankan `bersihkanCache` agar perubahan langsung terbaca |
| Berkala (opsional) | Jalankan `cadanganHarian` untuk menyalin semua spreadsheet ke folder cadangan |
| Setiap 5 menit, otomatis | Pemicu `pemicuHangat` mengisi cache agar halaman menu terbuka cepat |
| Setiap kali mengubah frontend | Naikkan `VERSI` di `js/config.js` **dan** di `sw.js` agar peramban mengambil versi baru |
| Sebelum menambah kedai ke-6 dan seterusnya | Perhatikan kuota Apps Script akun Anda (eksekusi harian, waktu pemicu) |

Akun Google gratis punya kuota pemicu sekitar 90 menit per hari. Untuk 5 kedai,
pemakaian normal jauh di bawah itu.
