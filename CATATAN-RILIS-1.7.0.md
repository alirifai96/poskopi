# ALORA 1.7.0 — Pembayaran Langsung & Unggah Bukti Bayar

Pelanggan bisa membayar lewat transfer atau QRIS langsung dari halaman
pemesanan, lalu mengunggah bukti transfernya. Kasir memeriksa bukti itu
sebelum pesanan diproses.

**Fiturnya mati secara bawaan** dan dinyalakan per kedai di Profil Kedai.
Kedai yang tidak menyalakannya bekerja persis seperti sebelumnya.

Backend yang berubah: **Kode.gs, Setup.gs, Aksi_Kedai.gs, Aksi_Pemilik.gs.**
`Auth.gs` dan `Aksi_Admin.gs` tidak disentuh.

## Alurnya

**Pemilik** menyalakan sakelar di Profil Kedai. Sakelarnya **menolak menyala**
tanpa nomor rekening atau kode QRIS — tanpa itu pelanggan sampai di layar
bayar yang tidak menyebutkan ke mana harus mengirim. Keduanya bisa diisi
sekaligus dalam satu langkah simpan.

**Pelanggan** memilih **Bayar di Kasir** atau **Bayar Sekarang** di keranjang.
Memilih bayar sekarang memunculkan, setelah pesanan terkirim: nominal yang
harus dikirim (dengan tombol salin), nomor rekening, kode QRIS, dan tempat
mengunggah bukti.

**Kasir** melihat baris *"Bukti bayar masuk"* di kartu antrean, membukanya,
lalu menyetujui atau menolak.

## Keputusan yang mungkin perlu Anda tinjau

**Unggah bukti dipisah dari pembuatan pesanan.** Pesanan dibuat dulu, bukti
menyusul lewat aksi tersendiri. Dua alasannya: pembuatan pesanan memegang
kunci tulis yang dipakai setiap pesanan masuk, dan menulis berkas ke Drive
di dalamnya membuat seluruh antrean kedai menunggu satu unggahan. Yang kedua
lebih penting bagi pelanggan — yang menutup aplikasi sebelum sempat transfer
**tidak kehilangan pesanannya**, dan bisa mengunggah buktinya belakangan
atau mengulang kalau salah kirim gambar.

**Menolak bukti tidak membatalkan pesanan.** Bukti yang salah paling sering
berarti pelanggan mengirim gambar keliru atau nominalnya kurang, bukan
berniat menipu. Pesanannya tetap di antrean, statusnya kembali ke belum
bayar, dan alasan penolakan masuk ke catatan pesanan supaya kasir tahu apa
yang sudah disampaikan.

**Pesanan yang buktinya sudah masuk tidak ikut kedaluwarsa otomatis.**
Sebelumnya pesanan yang menggantung lebih dari dua jam ditandai kedaluwarsa.
Kalau aturan itu dibiarkan apa adanya, pesanan yang uangnya sudah dikirim
pelanggan akan terhapus sendiri hanya karena kasir telat membuka aplikasi —
kedai menerima uang untuk pesanan yang sistemnya sendiri sudah membatalkan.
Pesanan berbukti sekarang menggantung sampai ada orang yang memutuskannya.

**Bukti bayar tidak bisa dibuka tanpa login.** Berbeda dari foto menu yang
memang publik, bukti transfer memuat nama dan nomor rekening pelanggan —
kadang saldonya ikut terfoto. Hanya kasir dan pemilik kedai itu yang bisa
membukanya.

## Keamanan jalur publik

Unggah bukti adalah aksi **publik yang menulis berkas ke Drive kedai**, jadi
dijaga berlapis:

- Wewenang diperiksa dari dua arah: id pesanan harus ada **dan** nomor HP-nya
  harus cocok dengan yang tercatat di pesanan itu. Id saja tidak cukup — id
  bocor lewat layar atau tautan yang dibagikan.
- Pesan galat saat nomor tidak cocok sengaja **sama persis** dengan pesan
  "pesanan tidak ditemukan". Menyebutkan bahwa pesanannya ada tapi nomornya
  salah akan memberi tahu penebak bahwa id-nya sudah benar.
- Pembatasan laju per nomor HP dan per kedai, seperti pembuatan pesanan.
- Ukuran dan jenis berkas divalidasi di server (JPG, PNG, WEBP, PDF; batasnya
  mengikuti pengaturan `maks_unggah_bukti_mb`). Gambar dari HP diperkecil
  dulu di peramban.
- Ditolak kalau kedai tidak menyalakan fiturnya, atau pesanannya sudah
  ditutup.

## Memasang

**Struktur database berubah: satu kolom baru.**

Kolom `bayar_online_aktif` ditambahkan di **ujung** header KEDAI, jadi
pemasangannya aman untuk data klien yang sudah berjalan — tidak ada kolom
lama yang bergeser. Kolom kosong berarti mati, yang perilakunya sama persis
seperti sebelum fitur ini ada.

1. Salin **Kode.gs, Setup.gs, Aksi_Kedai.gs, Aksi_Pemilik.gs**.
2. **Deploy → Kelola deployment → edit → Versi baru.**
3. Di editor Apps Script, pilih fungsi **`migrasiSkema`** lalu Run. Ia
   memasang kolom barunya tanpa menyentuh data yang sudah ada.
4. Unggah frontend dari ZIP, isi ulang `GAS_API_URL` di `js/config.js`.
5. Minta klien tekan **Ctrl+Shift+R** sekali.

> Cadangkan dulu: buka spreadsheet master → File → Buat salinan.

## Diuji

**509 pemeriksaan lulus**, termasuk 28 khusus fitur ini: sakelar menolak
menyala tanpa tujuan bayar, bukti ditolak saat nomor HP tidak cocok, pesan
galatnya tidak membocorkan bahwa id-nya benar, pesanan berbukti bertahan
dari pemicu kedaluwarsa, bukti tidak bisa dibuka tanpa login, penolakan
tidak membatalkan pesanan, dan unggah ditolak saat fitur dimatikan.

Tangkapan layar kasir di halaman promosi ikut diperbarui karena kartu
antreannya kini menampilkan status bayar yang sebenarnya.
