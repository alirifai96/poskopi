# poskopi.id 1.2.1 — Menghapus Menu & Kategori

## Mengapa dulu terasa "tidak bisa dihapus"

Tombol tong sampah di daftar menu sebenarnya **tidak pernah menghapus** — ia
menandai menu sebagai Nonaktif. Itu disengaja, tapi dua hal membuatnya terbaca
seperti kegagalan:

1. **Ikonnya tong sampah**, yang di mana pun berarti "hapus permanen"
2. **Barisnya tetap tampil** di daftar pemilik setelah ditekan, karena filter
   bawaannya "Semua Status"

Jadi dari layar pemilik: ditekan hapus, barisnya masih ada. Wajar kalau
disimpulkan fiturnya rusak.

Sebenarnya menu itu **sudah hilang** dari halaman pelanggan dan dari menu
kasir sejak detik itu juga. Yang tidak hilang hanya tampilan di halaman
pemilik.

## Mengapa tidak dihapus sungguhan sejak awal

Nama dan harga menu **sudah disalin** ke setiap baris transaksi, jadi laporan
lama tidak akan kosong meski menunya hilang. Tapi ada satu hal yang **tidak**
ikut tersalin: `menu_id`.

Perhitungan cup promo dan pemeriksaan produk klaim membaca menu aslinya lewat
id itu. Untuk pesanan yang **masih di antrean**, menu yang lenyap membuat
cup-nya diam-diam tidak terhitung saat pesanan diselesaikan — tanpa pesan
galat, tanpa jejak. Pelanggan kehilangan cup dan tidak ada yang tahu kenapa.

Karena itu aturannya sekarang tegas: **hapus permanen hanya untuk menu yang
belum pernah menyentuh satu transaksi pun.**

## Yang berubah di 1.2.1

### Daftar menu kini hanya menampilkan menu aktif

Filter status bawaannya **"Menu Aktif"**. Menu yang diarsipkan langsung hilang
dari daftar — sesuai yang Anda harapkan saat menekan hapus.

Untuk melihatnya lagi, pilih **"Arsip"** di filter status. Jumlahnya ikut
tertulis di situ, misalnya `Arsip (3)`, jadi Anda tahu ada isinya tanpa perlu
membuka.

### Dua tombol yang berbeda, bukan satu yang membingungkan

| Tombol | Ikon | Akibat |
|---|---|---|
| **Arsipkan** | kotak masuk | Hilang dari pelanggan & kasir. Laporan utuh. Bisa diaktifkan lagi. |
| **Hapus permanen** | tong sampah merah | Baris hilang dari spreadsheet. **Tidak bisa dikembalikan.** |

Tong sampah hanya aktif untuk menu yang belum pernah dipakai. Untuk menu yang
sudah dipakai, ikonnya redup dan saat disentuh menjelaskan alasannya:
*"Sudah dipakai di 42 transaksi — hanya bisa diarsipkan"*.

Ditampilkan redup, bukan disembunyikan: tombol yang hilang membuat orang
mencari-cari, tombol yang redup dengan alasan langsung menjawab.

### Kategori

Aturan yang sama, dengan satu perbedaan penting:

| Tindakan | Syarat |
|---|---|
| Arsipkan | Tidak ada menu **aktif** di dalamnya |
| Hapus permanen | Tidak ada menu **sama sekali**, termasuk yang diarsipkan |

Menu yang diarsipkan tetap menyimpan `kategori_id`-nya, dan laporan lama
menampilkan nama kategorinya. Kategori yang lenyap akan membuat menu arsip itu
menggantung tanpa nama.

Jumlah menu kini ditulis apa adanya: *"3 menu (2 aktif, 1 arsip)"*. Sebelumnya
angka yang tampil menghitung semua menu, sementara syarat pengarsipan hanya
melihat yang aktif — dua angka yang berbeda untuk hal yang tampak sama.

Kategori arsip juga kini bisa **diaktifkan lagi**; sebelumnya tidak ada
tombolnya sama sekali.

### Yang ikut dibereskan saat menghapus permanen

- **Daftar cakupan promo** — id menu yang dihapus ikut dilepas dari daftar
  "produk yang bisa diklaim" dan dari cakupan pengumpulan cup. Kalau daftar
  itu jadi kosong, ia kembali ke "semua produk", bukan tersimpan kosong —
  daftar kosong akan membuat seluruh voucher yang sudah terbit tak bisa
  dipakai sementara promonya tetap tampak aktif.
- **Foto menu di Drive** — ikut dibuang ke sampah. Tanpa ini foto menu yang
  dihapus menumpuk di Drive selamanya.

## Langkah amannya

1. **Salah ketik, menu baru dibuat, belum ada yang pesan** → Hapus permanen.
   Bersih, tidak menyisakan apa pun.
2. **Menu musiman yang akan dipakai lagi** → Arsipkan. Aktifkan kembali saat
   musimnya tiba.
3. **Menu yang sudah tidak dijual tapi pernah laku** → Arsipkan. Ini
   satu-satunya pilihan, dan memang yang benar: laporan bulan lalu masih
   memerlukannya.
4. **Kategori yang mau dibubarkan** → pindahkan dulu menunya ke kategori lain
   lewat tombol Ubah di tiap menu, baru kategorinya bisa dihapus permanen.

## Berkas yang berubah

```
Apps Script:              Frontend:
  Kode.gs        ← mesin    css/style.css
  Aksi_Pemilik.gs ← aturan  js/halaman-pemilik.js
                            sw.js
                            js/config.js ← satu baris, jangan ditimpa
```

Tidak ada perubahan skema di rilis ini — **`migrasiSkema()` tidak perlu
dijalankan**. Di `js/config.js` cukup ubah:

```js
VERSI: '1.2.1',
```
