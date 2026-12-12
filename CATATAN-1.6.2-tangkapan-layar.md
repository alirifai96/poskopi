# ALORA 1.6.2 — Tangkapan Layar di Kartu Halaman Promosi

**Frontend saja.** Berkas `.gs` tidak berubah; tidak perlu deploy ulang
Apps Script.

## Yang berubah

Enam kartu di bagian "Yang Anda dapat" sekarang memuat gambar layar
aplikasi, satu per fitur:

| Kartu | Layar yang dipotret |
|---|---|
| Pesanan online | Daftar menu pelanggan, dua kolom, di layar HP |
| Kasir digital | Antrean kasir dengan empat pesanan menunggu |
| Kartu promo | Kartu pelanggan, 7 dari 10 cup terkumpul |
| Stok | Daftar menu pemilik dengan kolom stok dan ketersediaan |
| Laporan | Total omzet, jumlah transaksi, rata-rata per transaksi |
| Pengantaran | Pilihan diantar, alamat pengiriman, dan catatan |

## Gambarnya render aplikasi sungguhan, bukan mockup

Keenamnya dihasilkan dengan menjalankan **berkas frontend yang sama persis
dengan yang dipakai klien** di dalam Chromium, lalu memotretnya. Tidak ada
satu piksel pun yang digambar tangan. Kalau nanti tampilan aplikasi berubah,
gambar ini bisa dibuat ulang dengan empat perintah — perkakasnya ikut
disimpan di `uji/tangkapan/` lengkap dengan catatannya.

Bentuk data API-nya pun direkam dari backend sungguhan, bukan dikarang, jadi
layar yang dipotret adalah layar yang benar-benar muncul kalau datanya
seperti itu.

## Isi datanya data demo, dan itu disengaja

Nama kedai "Warung Senja", menunya nasi goreng sampai es teh, pelanggannya
"Dewi" — semuanya karangan.

Data sungguhan dari rangkaian uji tidak dipakai karena isinya memang sisa
pengujian: kategori bernama "Pasca Migrasi", menu bernama "Uji Tulis", 89
pesanan menumpuk, 64 di antaranya kedaluwarsa. Sah sebagai data uji, tapi
tidak mewakili pemakaian sehari-hari.

Menu demonya sengaja campur makanan dan minuman, bukan kopi saja, supaya
sejalan dengan posisi ALORA yang bukan khusus kedai kopi.

## Beratnya

Enam gambar **89 KB total** — WebP mutu 80, sekitar delapan kali lebih
ringan daripada PNG tanpa beda yang terlihat pada ukuran tampil. Seluruh
halaman promosi kini sekitar **101 KB**. Gambar dimuat `lazy` dan ukurannya
dicantumkan di HTML, jadi kartu tidak melompat saat gambar selesai dimuat.

Halaman ini sering dibuka dari tautan WhatsApp di jaringan seluler, jadi
beratnya memang dijaga.

## Satu hal yang terlihat di gambar

Kartu "Pesanan online" menampilkan kotak abu-abu sebagai tempat foto menu,
karena data demo tidak punya foto. Di kedai sungguhan yang sudah mengunggah
foto, kotak itu terisi. Kalau Anda ingin gambarnya lebih menggoda, kirimkan
beberapa foto menu — saya pasang ke data demo lalu buat ulang tangkapannya.

## Memasang

Unggah seluruh isi ZIP. Berkas baru: `layar-pesan.webp`, `layar-antrean.webp`,
`layar-promo.webp`, `layar-stok.webp`, `layar-laporan.webp`,
`layar-antar.webp`.

Isi ulang `GAS_API_URL` di `js/config.js` seperti biasa sebelum push, lalu
minta klien tekan **Ctrl+Shift+R** sekali.

**478 pemeriksaan lulus.**
