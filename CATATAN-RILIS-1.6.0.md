# ALORA 1.6.0 — Halaman Super Admin Selaras dengan Ketentuan Berlaku

Backend yang berubah hanya **tiga berkas**: `Kode.gs`, `Setup.gs`, dan
`Aksi_Admin.gs`. Tiga lainnya (`Auth.gs`, `Aksi_Kedai.gs`, `Aksi_Pemilik.gs`)
tidak disentuh — tidak perlu disalin ulang.

**Struktur database tidak berubah.** Tidak ada kolom yang ditambah, dihapus,
diganti nama, atau digeser. `migrasiSkema()` tidak perlu dijalankan.

---

## Temuan utama: super admin melihat status yang salah

`Aksi_Admin.gs` membaca kolom `status_kedai` apa adanya. Padahal status
terkunci (READONLY) **tidak pernah tersimpan di sheet** — ia disimpulkan dari
tanggal jatuh tempo setiap kali ada permintaan, supaya tidak ada pemicu
terjadwal yang bisa terlewat.

Akibatnya kedai yang sudah lewat tempo tetap tampil **"Aktif"** di layar super
admin, padahal di sisi pemilik kedai itu sudah terkunci dan tidak bisa
bertransaksi. Satu-satunya layar yang dipakai memantau justru menyembunyikan
kedai yang paling perlu dihubungi.

Sekarang dasbor, daftar kedai, dan daftar jatuh tempo semuanya memakai status
efektif. Daftar kedai juga menampilkan status tersimpan di bawah lencananya
bila keduanya berbeda, supaya terlihat bahwa yang mengunci adalah tanggal,
bukan tindakan admin.

## Temuan kedua: proyeksi pendapatan dua belas kali lipat

Kolom `harga_bulanan` ternyata menyimpan harga **satu periode**, bukan harga
per bulan: paket Tahunan berisi 360.000 dengan durasi 12. Proyeksi pendapatan
menjumlahkan kolom itu apa adanya, jadi satu kedai berlangganan tahunan
terhitung Rp 360.000 per bulan — dua belas kali lipat dari yang sebenarnya
masuk.

Perhitungannya sekarang memakai setara-bulanan (harga ÷ durasi), dan kedai
masa coba serta yang sudah terkunci dikeluarkan dari proyeksi karena keduanya
memang tidak membayar apa pun bulan ini.

Nama kolomnya sengaja tidak diubah — kolom hanya boleh ditambah di ujung pada
basis data yang sudah berjalan. Pembaginya dipusatkan di satu fungsi supaya
tidak ada pemanggil baru yang lupa.

## Yang terlihat sekarang di layar super admin

Dasbor bertambah dua ubin: **Masa Coba** dan **Terkunci**. Saringan daftar
kedai bertambah dua pilihan yang sama. Daftar kedai menampilkan sisa hari
("sisa 18 hari" / "lewat 9 hari") dan, untuk paket berdurasi lebih dari
sebulan, harga setara bulanannya.

Halaman Paket Langganan menampilkan **Ketentuan yang berlaku** — lama masa
coba, masa tenggang, apa yang terjadi setelah masa aktif habis, dan bagaimana
kedai terbuka kembali. Ketentuan ini tidak tersimpan sebagai paket, jadi
sebelumnya tidak ada tempat untuk melihatnya selain membuka kode.

Paket Tahunan kini juga menampilkan "setara Rp 30.000/bulan". Tanpa itu,
Rp 360.000 berdiri di samping Rp 45.000 dan terbaca delapan kali lebih mahal,
padahal justru lebih murah per bulannya.

---

## Satu langkah opsional: menyamakan harga paket di database

**Jalankan ini kalau harga di halaman Paket Langganan masih yang lama.**

`PAKET_BAKU` hanya ditulis sekali, saat pemasangan pertama. Pemasangan yang
dilakukan sebelum ketentuan langganan diperbarui masih menyimpan harga dan
batas kasir lama — dan halaman super admin membaca sheet, bukan kode.

**Uji coba dulu** — di editor Apps Script, pilih fungsi `sinkronPaket` lalu
Run. Tanpa argumen ia **hanya melapor, tidak menulis apa pun**. Baca Log: ia
menyebut tiap paket dan apa yang akan berubah, lengkap dengan nilai lama →
nilai baru.

**Setelah lapornya benar**, jalankan:

```
sinkronPaket('TULIS')
```

Kata `TULIS` harus persis itu; nilai lain ditolak, termasuk `true`.

Yang dilakukan:

- Paket baku (Masa Coba, Bulanan, Tahunan) disamakan dengan ketentuan
  berlaku: harga, durasi, batas kasir, dan keterangannya.
- Paket baku yang hilang ditambahkan kembali.
- **Paket racikan Anda sendiri tidak disentuh**, hanya dilaporkan.
- **Paket yang Anda nonaktifkan tetap nonaktif** — itu keputusan yang
  disengaja, bukan penyimpangan yang perlu dikembalikan.
- Tidak ada yang dihapus.
- Dijalankan dua kali tidak mengubah apa-apa lagi.

Kalau ada kedai yang menunjuk paket yang sudah tidak ada, ia dilaporkan di
Log tapi tidak diperbaiki otomatis — hanya Anda yang tahu paket penggantinya.
Perbaiki lewat halaman super admin → Kedai.

**Tagihan yang sudah terbit tidak ikut berubah.** Harga menempel pada tagihan
saat diterbitkan, jadi kedai yang sudah menerima tagihan tetap membayar angka
yang mereka lihat; harga baru berlaku pada tagihan berikutnya.

> Cadangkan dulu: buka spreadsheet master → File → Buat salinan.

---

## Dua perbaikan kecil yang ikut ketemu

**Panel ketentuan kehilangan padding** karena memakai kelas `.panel-pad` yang
tidak pernah ada di CSS — isinya menempel ke tepi tanpa galat apa pun.
Ditambahkan penjaga baru di rangkaian uji: setiap kelas yang ditulis di markup
harus punya definisi CSS atau dipakai sebagai selektor JS. Penjaganya
memeriksa keduanya, bukan memakai daftar pengecualian yang bisa basi diam-diam.

**Peta warna status punya kunci `KEDALUWARSA` ganda** — yang kedua menimpa
yang pertama, jadi lencana "Kedaluwarsa" kehilangan warna netralnya.

## Memasang

1. Salin **Kode.gs, Setup.gs, Aksi_Admin.gs** ke editor Apps Script.
2. **Deploy → Kelola deployment → edit → Versi baru.**
3. Unggah frontend dari ZIP, isi ulang `GAS_API_URL` di `js/config.js`.
4. Jalankan `sinkronPaket()` untuk melihat laporannya, lalu
   `sinkronPaket('TULIS')` bila perlu.

**459 pemeriksaan lulus.**
