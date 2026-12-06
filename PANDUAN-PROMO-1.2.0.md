# poskopi.id 1.2.0 — Produk yang Bisa Diklaim Gratis

## Apa yang baru

Pemilik sekarang bisa menentukan **produk mana yang boleh diambil gratis**
saat pelanggan menukar voucher — semua produk, atau beberapa produk tertentu
saja.

Sebelumnya kasir bisa menggratiskan item apa pun di pesanan, termasuk
makanan yang marginnya tipis.

## ⚠️ Wajib: jalankan migrasi sekali

Rilis ini menambah satu kolom di tabel `PROMO`. Kolomnya ditambahkan di
**akhir** header, jadi data yang sudah ada tidak bergeser — tapi migrasinya
tetap harus dijalankan sekali agar kolom itu muncul di spreadsheet tiap kedai.

1. Salin ulang **keempat berkas `.gs`** ke editor Apps Script
2. Pilih fungsi **`migrasiSkema`** dari daftar fungsi
3. Klik **Run**
4. Tunggu sampai selesai, lalu **Deploy → Manage deployments → Edit → Deploy**

Kedai yang belum dimigrasi tetap berjalan normal: kolom yang kosong
diperlakukan sebagai **"semua produk bisa diklaim"**, persis seperti perilaku
sebelum rilis ini. Jadi tidak ada kedai yang rusak kalau migrasinya tertunda.

## Cara memakainya

Halaman **Promo** → bagian **"Produk yang Bisa Diklaim Gratis"**:

| Pilihan | Artinya |
|---|---|
| **Semua produk** | Pelanggan bebas memilih menu apa pun saat menukar voucher. Ini bawaannya. |
| **Produk tertentu saja** | Hanya menu yang dicentang yang bisa diambil gratis. |

Daftar centangnya punya tombol **Pilih semua** dan **Kosongkan**, serta
penghitung "x dari y produk dipilih".

Memilih **nol produk ditolak**: itu akan membuat semua voucher yang sudah
terbit tidak bisa dipakai sama sekali, sementara promonya tetap tampak aktif.

## Dua pengaturan yang berbeda, jangan tertukar

| Pengaturan | Menjawab | Diatur di mana |
|---|---|---|
| **Cakupan Menu** | Produk mana yang **menambah cup** | Sakelar "Ikut Promo" di tiap menu |
| **Produk yang Bisa Diklaim** | Produk mana yang boleh **diambil gratis** | Halaman Promo |

Keduanya berdiri sendiri. Membatasi produk klaim **tidak** menghentikan
pelanggan mengumpulkan cup dari produk lain — kedai bisa membiarkan semua
pembelian mengumpulkan cup, tapi hanya mengizinkan kopi tertentu diambil
gratis.

## Yang berubah di layar kasir

Saat kasir menekan **Gunakan** pada voucher:

- Item yang boleh digratiskan tampil seperti biasa dan bisa dipilih
- Item di luar daftar **tetap ditampilkan**, tapi redup dan tidak bisa
  dipilih, dengan keterangan "Tidak termasuk produk yang bisa diklaim"
- Kalau **tidak ada satu pun** item pesanan yang masuk daftar, muncul
  keterangan bahwa voucher pelanggan tetap tersimpan dan bisa dipakai di
  pembelian berikutnya

Item yang disembunyikan begitu saja akan membuat kasir mengira pesanannya
tidak lengkap, dan pelanggan tidak mendapat penjelasan — karena itu
ditampilkan, bukan dihilangkan.

Batasan ini **ditegakkan di server**, bukan hanya disembunyikan di layar:
permintaan yang dirakit sendiri untuk menggratiskan produk di luar daftar
tetap ditolak. Voucher pelanggan tidak ikut terpotong saat penolakan terjadi.

## Yang berubah di halaman pelanggan

Kartu promo pelanggan kini menampilkan daftar **"Bisa ditukar dengan:"** bila
kedai membatasi produk klaim. Pelanggan yang datang mengira bisa menukar apa
saja lalu ditolak di kasir adalah kekecewaan yang bisa dihindari dengan satu
baris.

## Berkas yang berubah

```
Apps Script (keempatnya):     Frontend:
  Kode.gs                       index.html tidak berubah
  Setup.gs       ← skema        css/style.css
  Aksi_Kedai.gs  ← penegakan    js/halaman-pemilik.js
  Aksi_Pemilik.gs ← pengaturan  js/halaman-kasir.js
                                js/halaman-pelanggan.js
                                sw.js
                                js/config.js ← satu baris, jangan ditimpa
```

Di `js/config.js` ubah satu baris saja:

```js
VERSI: '1.2.0',
```
