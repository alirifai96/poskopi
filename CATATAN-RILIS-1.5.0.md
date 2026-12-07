# ALORA 1.5.0 — Ganti Nama & Pendaftaran Mandiri

Rilis ini menggabungkan dua hal: pergantian nama **poskopi.id → ALORA**
berikut logo barunya, dan seluruh fitur pendaftaran mandiri + langganan.

> **Kalau 1.4.0 belum sempat dipasang, lewati saja — paket ini sudah
> memuat semuanya.** Cukup satu kali pasang, bukan dua.

## Logo

Logo barunya **ditelusuri ulang menjadi vektor**, tidak diperbesar dari
gambar. Berkas contoh yang Anda kirim hanya berukuran sekitar 300 piksel —
cukup untuk dilihat di layar, tapi tepinya akan kabur begitu dipakai sebagai
ikon aplikasi 512 piksel. Semua ikon sekarang dirender dari satu berkas
vektor `logo-alora.svg`, sehingga sama tajamnya dari favicon 32 piksel
sampai ikon peluncur 512 piksel. Kalau nanti butuh ukuran lain, berkas itu
sumbernya.

Warna diambil langsung dari logo Anda: coklat `#582403`, oranye `#F68B1C`.

## Yang ikut berganti

Nama aplikasi, judul tab, nama di bilah sisi, halaman masuk, layar pembuka,
halaman promosi, nama PWA, dan seluruh ikon.

## Dua hal yang SENGAJA tidak diganti

**1. Identitas PWA di `manifest.webmanifest` tetap `"id": "/poskopi/"`.**

Nilai ini tidak pernah terlihat pengguna, tapi browser memakainya untuk
mengenali "aplikasi yang mana". Kalau diganti, PWA dan APK yang sudah
terpasang di HP klien dianggap aplikasi lain: pembaruan berhenti mengalir
dan pemasangan baru muncul sebagai entri kedua di layar beranda mereka.
Jadi nama yang tampil sudah ALORA sepenuhnya, sementara identitas teknisnya
dibiarkan apa adanya.

**2. Akun super admin Anda tetap `admin@poskopi.id`.**

Nilai `ADMIN_EMAIL` di `Setup.gs` hanya dipakai saat pemasangan pertama
untuk membuat akun itu — ia tidak dibaca lagi saat login. Mengubahnya di
kode **tidak** mengubah akun yang sudah ada di sheet, dan kalau sampai
dipakai sebagai patokan login, Anda justru terkunci di luar. Login Anda
sekarang tidak berubah sama sekali.

Kalau ingin pindah ke `admin@alora.id`, ubah lewat aplikasi: masuk sebagai
super admin, lalu ganti email di profil. Jangan diedit di sheet.

## Nama folder Drive

Folder dan spreadsheet yang sudah ada tetap bernama "POSKOPI SaaS",
"DB_MASTER — POSKOPI", dan seterusnya. Namanya hanya label; yang dipakai
sistem adalah ID-nya. Boleh Anda ganti sendiri lewat Drive kapan saja —
tidak akan merusak apa pun. Pemasangan baru akan memakai nama ALORA.

## Kalau Anda membangun ulang APK

Pertahankan **package name** yang lama (`com.…` yang sudah dipakai
sekarang). Mengubahnya membuat Play Store dan HP klien menganggapnya
aplikasi berbeda, sehingga klien harus memasang ulang dari nol, bukan
memperbarui.

---

# Fitur: Pendaftaran Mandiri & Langganan

Kedai bisa mendaftar sendiri dari halaman promosi, mendapat masa coba
30 hari, lalu membayar kalau ingin lanjut.

**Pendaftaran mandiri.** `landing.html` berisi penjelasan dan harga dengan
tombol menuju formulir di dalam aplikasi. Pendaftar mengisi nama kedai,
nama pemilik, nomor HP atau email, dan kata sandi — tanpa OTP. Kedai
langsung jadi dan pendaftar langsung masuk tanpa login ulang.

**Nomor HP sebagai identitas masuk.** `0812…`, `+62812…`, dan `62812…`
dianggap satu akun, jadi pemilik tidak terkunci di luar hanya karena
mengetik nomornya dengan format berbeda dari saat mendaftar.

**Status langganan** dihitung dari tanggal jatuh tempo **setiap kali ada
permintaan**, bukan disimpan di sheet — jadi tidak ada pemicu terjadwal
yang bisa terlewat lalu membiarkan kedai kedaluwarsa tetap bertransaksi.

**Mode baca-saja.** Setelah masa aktif habis, aplikasi tetap bisa dibuka
dan seluruh data lama tetap terlihat; hanya penyimpanan data baru yang
berhenti. Penjaganya **menolak secara bawaan**: setiap aksi tulis diblokir
kecuali yang sengaja ditandai boleh — bayar langganan, pilih paket, dan
ganti sandi sendiri. Fitur tulis yang ditambahkan nanti otomatis ikut
terlindungi.

**Spanduk status** di atas halaman: sisa hari masa coba, peringatan
menjelang jatuh tempo, dan pemberitahuan saat terkunci, dengan tombol
menuju halaman langganan.

**Paket.** Bulanan Rp 45.000, Tahunan Rp 360.000 (dari Rp 540.000).
Maksimal 2 akun kasir per kedai.

---

# Cara memasang

Backend yang berubah: **keenam berkas** — Kode.gs, Setup.gs, Auth.gs,
Aksi_Kedai.gs, Aksi_Pemilik.gs, Aksi_Admin.gs. Salin semuanya, lalu
**Deploy → Kelola deployment → edit → Versi baru**.

## Struktur database tidak berubah

Tidak ada satu kolom pun yang ditambah. `migrasiSkema()` **tidak perlu
dijalankan**.

## Satu langkah wajib: memberi tenggat ke kedai lama

Tanpa ini, sebagian kedai yang sudah berjalan bisa langsung terkunci.

**Uji coba dulu** — di editor Apps Script, pilih fungsi `migrasiLangganan`
lalu Run. Tanpa argumen ia **hanya melapor, tidak menulis apa pun**. Baca
Log: ia menyebut tiap kedai dan apa yang akan terjadi.

**Setelah lapornya benar**, jalankan:

```
migrasiLangganan('TULIS')
```

Kata `TULIS` harus persis itu. Nilai lain ditolak — termasuk `true` —
supaya tidak ada penulisan massal karena salah ketik.

Yang dilakukan:

- Tiap kedai aktif diberi tenggat **30 hari sejak hari migrasi dijalankan**.
- Kedai yang jatuh temponya sudah **lebih jauh** dibiarkan — tanggal tidak
  pernah dimundurkan.
- Kedai yang pernah membayar tetap AKTIF, tidak diturunkan jadi masa coba.
- Kedai yang ditangguhkan atau nonaktif dilewati.
- Dijalankan dua kali tidak mengubah apa-apa lagi.

> Cadangkan dulu: buka spreadsheet master → File → Buat salinan.

## Frontend

Unggah seluruh isi ZIP. Isi ulang `GAS_API_URL` di `js/config.js` seperti
biasa sebelum push.

Berkas baru: `landing.html`, `logo-alora.png`, `logo-alora.svg`,
`ikon-180.png`. Berkas lama `logo-poskopi.png` dan `ikon-p-180.png` sudah
tidak dipakai — boleh dihapus dari repo.

Minta klien menekan **Ctrl+Shift+R** sekali, atau tutup-buka aplikasinya,
supaya ikon dan nama baru menggantikan yang tersimpan di cache.

## Diuji

433 pemeriksaan otomatis lulus, termasuk alur penuh daftar → masa coba →
habis → terkunci → pilih paket → bayar → admin konfirmasi → aktif lagi,
dan migrasi terhadap kedai lewat tempo, bertenggat jauh, pernah bayar,
serta ditangguhkan.
