# poskopi.id 1.3.0 — Manajemen Stok

Fitur ini **mati secara bawaan**. Kedai yang tidak menyalakannya berjalan
persis seperti sebelumnya.

## ⚠️ Wajib: jalankan migrasi sekali

Rilis ini menambah empat kolom: `stok_aktif` di tabel `KEDAI`, serta
`lacak_stok`, `stok`, dan `stok_minimum` di tabel `MENU`. Semuanya ditambahkan
di **akhir** header, jadi data yang ada tidak bergeser.

1. Salin ulang **keempat berkas `.gs`**
2. Pilih fungsi **`migrasiSkema`** → **Run**
3. **Deploy → Manage deployments → Edit → Deploy**

Kedai yang belum dimigrasi tetap berjalan normal: kolom kosong berarti
"tidak dilacak".

## Dua lapis sakelar

| Lapis | Di mana | Artinya |
|---|---|---|
| **Kedai** | Profil Kedai → Manajemen Stok | Mati = seluruh fitur tidak ada |
| **Per menu** | Form menu → Lacak stok | Menu mana yang dihitung |

Lapis kedua ada karena kopi dan kue berbeda sifatnya. Americano diracik dari
biji dan susu curah — menghitungnya per gelas tidak masuk akal. Croissant yang
dipanggang 12 buah pagi ini justru persis itu yang perlu dihitung. Jadi
pelacakan dipilih per produk, bukan dipaksakan ke semua menu.

Menu tanpa pelacakan tampil `—` di kolom Stok dan tetap tak terbatas.

## Kapan stok berkurang

**Saat pesanan masuk antrean**, bukan saat pesanan selesai.

Ini keputusan yang menentukan. Kalau stok baru dipotong saat transaksi
selesai, dua puluh orang bisa memesan croissant terakhir selagi antreannya
menunggu — dan angka stoknya tidak berarti apa-apa.

Konsekuensinya: **setiap jalan keluar dari antrean mengembalikan stok.**

| Kejadian | Stok |
|---|---|
| Pesanan dibuat | berkurang |
| Pesanan selesai dibayar | tetap (sudah berkurang tadi) |
| Pesanan dibatalkan kasir | kembali |
| Pesanan kedaluwarsa otomatis | kembali |

Jalur kedaluwarsa adalah yang paling mudah terlupakan karena tidak ada orang
yang menekan tombolnya — pesanan iseng yang dibiarkan akan menyandera stok
selamanya kalau tidak dikembalikan.

## Habis otomatis

Menu yang stoknya mencapai nol **otomatis ditandai habis**: hilang dari
tombol pesan di halaman pelanggan, dan ditolak bila tetap dicoba. Begitu
stoknya diisi lagi, menu kembali tersedia dengan sendirinya.

Untuk menu terlacak, status "habis" **diturunkan dari angka stok**, bukan
disetel terpisah. Dua sumber kebenaran untuk pertanyaan yang sama ("masih ada
atau tidak") pasti akan berselisih — stok 3 tapi bertanda habis, tanpa cara
menentukan mana yang benar.

Karena itu, saat kasir menandai menu terlacak sebagai habis, **stoknya
dinolkan** (gelasnya tumpah, kuenya jatuh) dan tercatat di log audit. Untuk
mengembalikannya, isi stoknya — bukan ubah statusnya.

## Mengisi ulang stok

Tombol 📦 di daftar menu. Dua mode, sengaja dipisah:

| Mode | Untuk |
|---|---|
| **Tambah stok** | Barang baru datang. Dijumlahkan ke sisa. |
| **Setel jadi** | Hasil hitung fisik. Angka sisa diganti. |

Menggabungkan keduanya jadi satu kotak isian memaksa pemilik berhitung
sendiri, dan di situlah salah angka terjadi. Hasilnya ditampilkan sebelum
disimpan: *"Sisa stok menjadi 8."*

Setiap perubahan tercatat di **log audit** lengkap dengan angka sebelum dan
sesudah. Tanpa itu, pemilik yang melihat stok meleset tidak punya cara
menelusuri siapa mengubah apa.

Hanya **pemilik** yang bisa mengubah angka stok.

## Peringatan stok menipis

Isi **"Peringatan bila tinggal"** di form menu. Angka stok di daftar berubah
kuning saat menyentuh batas itu, dan merah saat nol. Isi 0 untuk mematikan
peringatannya.

## Apa yang dilihat siapa

| | Melihat |
|---|---|
| **Pemilik** | Angka sebenarnya, di kolom Stok |
| **Kasir** | Angka sebenarnya, di petak Kasir Cepat (*"sisa 4"*), ikut dikurangi isi keranjang |
| **Pelanggan** | Hanya **"Tersisa N"** saat tinggal 5 atau kurang |

Pelanggan sengaja tidak diberi angka penuh. *"Tersisa 2"* berguna dan
mendorong orang memesan; menyiarkan bahwa ada 240 gelas di belakang adalah
data usaha.

## Batas di layar kasir

Kasir Cepat menolak menambah melebihi sisa stok, dengan pesan langsung di
layar. Ini hanya untuk kenyamanan — **server tetap yang menegakkan batasnya**,
jadi permintaan yang dirakit sendiri tetap ditolak.

Satu pesanan yang memuat menu sama dua baris dijumlahkan dulu sebelum
diperiksa: 4 + 4 dengan sisa 6 ditolak, bukan diloloskan karena masing-masing
baris terlihat muat.

Bila satu item dalam pesanan gagal, **seluruh pesanan batal** dan tidak ada
stok yang terpotong separuh jalan.

## Mematikan kembali

Mematikan sakelar kedai **tidak menghapus angka stok** yang sudah diisi.
Pemilik yang mencoba lalu berubah pikiran tidak kehilangan hitungannya.

## Berkas yang berubah

```
Apps Script (keempatnya):     Frontend:
  Kode.gs                       css/style.css
  Setup.gs       ← skema        js/halaman-pemilik.js
  Aksi_Kedai.gs  ← penegakan    js/halaman-kasir.js
  Aksi_Pemilik.gs ← pengaturan  js/halaman-pelanggan.js
                                sw.js
                                js/config.js ← satu baris, jangan ditimpa
```

Di `js/config.js`:

```js
VERSI: '1.3.0',
```
