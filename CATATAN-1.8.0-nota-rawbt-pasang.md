# ALORA 1.8.0 — Nota Otomatis, RawBT, dan Tombol Pasang Aplikasi

**Frontend saja.** Tidak ada berkas `.gs` yang berubah — backend tetap 1.7.3
dan tidak perlu deploy ulang Apps Script.

---

## 1. Pop up nota setelah pesanan daring selesai

Laporan Anda benar, dan penyebabnya lebih luas dari dugaan awal: ternyata
**ada tiga jalur** yang menyelesaikan pesanan — pembayaran tunai di konter,
tombol Selesaikan pada pesanan yang sudah lunas, dan Setujui & Selesaikan di
dalam bukti bayar. Hanya jalur tunai yang menawarkan notanya; dua jalur
pembayaran daring tidak.

Ketiganya sekarang lewat **satu fungsi yang sama**, jadi tidak mungkin lagi
ada jalur yang terlewat. Rangkaian uji ikut menjaganya: kalau nanti ada jalur
baru yang tidak memakai fungsi itu, ujinya gagal sebelum sampai ke Anda.

**Bisa dimatikan per perangkat.** Di dalam jendela nota ada sakelar *"Buka
nota otomatis setiap transaksi selesai"*. Pengaturannya disimpan di perangkat
itu sendiri, bukan di server — satu kedai bisa punya tablet kasir yang
tersambung printer dan HP pemilik yang tidak, dan pengaturan di server akan
memaksa keduanya sama.

Satu perilaku lama tetap: kalau transaksi itu membuat pelanggan dapat voucher
baru, jendela voucher yang muncul lebih dulu. Itu kabar yang harus
disampaikan ke pelanggan yang masih berdiri di depan kasir, dan notanya tetap
bisa dibuka dari kartu pesanan.

## 2. Cetak via RawBT (dari skill /gas-struk-resi-printer)

Web Bluetooth hanya menjangkau printer **BLE/GATT**. Printer termal murah
yang paling banyak dipakai di warung justru Bluetooth **klasik (SPP)**, yang
tidak bisa disentuh peramban sama sekali. Di perangkat seperti itu, tombol
Cetak Bluetooth tidak akan pernah menemukan printernya — dan sebelum ini
kasir buntu.

RawBT adalah aplikasi Android yang sudah terhubung ke printer itu lewat
Bluetooth sistem. ALORA mengirim byte ESC/POS kepadanya lewat intent Android,
dan RawBT meneruskannya ke printer.

- Tombolnya **hanya muncul di Android**, tempat RawBT ada.
- Byte-nya dari **penyusun yang sama** dengan jalur Bluetooth langsung, jadi
  hasil cetaknya identik — bukan mesin cetak kedua yang bisa menyimpang.
- Peramban tidak diizinkan menanyakan aplikasi apa yang terpasang, jadi
  hasilnya tidak bisa ditunggu. Kasir diberi tahu: *"Kalau tidak terjadi
  apa-apa, aplikasi RawBT belum terpasang"* — bukan dibiarkan menebak.

> RawBT dipasang dari Play Store (gratis), lalu printer dipasangkan di
> pengaturan Bluetooth Android seperti biasa.

## 3. Tombol Pasang Aplikasi (dari skill /gas-pwa-github)

Manifest, service worker, dan ikon sudah lengkap sejak lama — yang kurang
hanya **tawaran pemasangannya**. Peramban menyembunyikan menu "Tambahkan ke
layar utama" cukup dalam, dan hampir tidak ada yang menemukannya sendiri.

Sekarang muncul bar kecil di bawah layar: *"Pasang ALORA — buka dari layar
beranda, tanpa peramban"*.

Bar itu **tidak pernah dibuat tanpa peramban menawarkannya lebih dulu**. Di
Safari/iOS yang tidak mendukung pemasangan, dan di aplikasi yang sudah
terpasang, ia tidak akan pernah muncul — jadi tidak ada tombol yang
menjanjikan sesuatu lalu diam saat ditekan. Ditutup sekali, tidak ditawarkan
lagi.

Berguna untuk **dua pihak**: kasir memasang panel kasirnya, dan pelanggan
memasang halaman pemesanan kedai ke layar beranda mereka.

---

## Yang tidak dikerjakan

Dari skill nota, tiga hal lain sengaja dilewati sesuai pilihan Anda: editor
template nota untuk pemilik, QR verifikasi keaslian ber-HMAC, serta rangkap
dan potong otomatis. Semuanya masih bisa ditambahkan kapan saja.

## Memasang

Unggah seluruh isi ZIP, isi ulang `GAS_API_URL` di `js/config.js`, lalu minta
klien tekan **Ctrl+Shift+R** sekali.

**521 pemeriksaan lulus**, enam di antaranya baru: penyelesaian pesanan
dipusatkan di satu fungsi, tidak ada jalur yang membuka nota sendiri, nota
otomatis bisa dimatikan, RawBT tidak ikut mati bersama pemeriksaan Bluetooth,
RawBT memakai ulang penyusun ESC/POS yang sama, dan tombol pasang hanya
dibuat setelah peramban menawarkannya.
