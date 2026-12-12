# ALORA 1.7.3 — Kasir Tidak Lagi Mengerjakan Satu Pembayaran Dua Kali

Perbaikan dari laporan pemakaian: setelah menyetujui bukti bayar, kasir
masih ditanyai cara bayar dan uang diterima sebelum pesanan bisa ditutup.
Padahal uangnya sudah terbukti masuk — pertanyaan itu pekerjaan kedua untuk
pembayaran yang sama.

Backend yang berubah: **Kode.gs** (hanya nomor versi) dan **Aksi_Kedai.gs**.
Empat berkas `.gs` lainnya tidak disentuh. **Struktur database tidak
berubah**, `migrasiSkema()` tidak perlu dijalankan lagi.

## Yang berubah

**Satu tombol di kartu antrean.** Pesanan yang pembayarannya sudah
terverifikasi kini menampilkan **Selesaikan**, bukan **Terima & Bayar**.
Sekali tekan, transaksinya tertutup — tanpa modal pembayaran.

**Satu tombol lagi di dalam bukti bayar.** Tombolnya sekarang tiga:

| Tombol | Kapan dipakai |
|---|---|
| Tolak | Nominal tidak cocok, gambar keliru |
| Setujui saja | Uangnya benar, tapi pesanannya belum siap diserahkan |
| **Setujui & Selesaikan** | Uangnya benar dan pesanan siap diserahkan |

Dengan tombol ketiga, pembayaran daring selesai **sekali tekan** dari saat
kasir membuka buktinya.

Keduanya dipisah dengan sengaja: menyetujui bukti berarti *uangnya sudah
masuk*, menyelesaikan pesanan berarti *barangnya sudah diserahkan*. Di kedai
yang pesanannya perlu waktu dimasak, dua hal itu tidak terjadi bersamaan.

## Satu hal yang nyaris lolos

Di sisi server, `kasir.terima` memakai **TUNAI** sebagai nilai bawaan kalau
kasir tidak menyebutkan cara bayar. Kalau tombol baru ini dibiarkan memanggil
aksi itu apa adanya, pesanan yang jelas-jelas dibayar transfer akan tercatat
sebagai tunai — dan laporan metode pembayaran jadi salah tanpa ada yang
menyadarinya, karena di layar semuanya tampak beres.

Sekarang pesanan yang sudah lunas memakai metode yang **tercatat di pesanan
itu sendiri**, bukan nilai bawaan. Pemeriksaan "uang diterima kurang dari
total" juga dilewati untuk pesanan semacam ini — uangnya memang tidak datang
dalam bentuk tunai di konter.

Pesanan tunai biasa **tidak berubah sama sekali**: tetap menanyakan cara
bayar dan tetap menolak diselesaikan sebelum uangnya cukup.

## Satu teks yang ikut diperbaiki

Kotak bukti bayar di kartu antrean tadinya tetap berbunyi *"Periksa dulu
sebelum pesanan diselesaikan"* walau buktinya sudah disetujui. Sekarang
berubah jadi *"Bukti bayar disetujui — pembayaran sudah tercatat lunas"*
dengan warna hijau. Kalimat yang tidak ikut berubah membuat kasir mengira
masih ada yang harus dikerjakan.

## Memasang

1. Salin **Kode.gs** dan **Aksi_Kedai.gs**.
2. **Deploy → Kelola deployment → edit → Versi baru.**
3. Unggah frontend dari ZIP, isi ulang `GAS_API_URL` di `js/config.js`.
4. Minta klien tekan **Ctrl+Shift+R** sekali.

## Diuji

**515 pemeriksaan lulus**, enam di antaranya baru untuk perbaikan ini:
pesanan lunas bisa diselesaikan tanpa mengisi cara bayar, metode TRANSFER
tidak tertimpa jadi TUNAI, uang diterima tetap nol, dan pesanan tunai biasa
tetap menuntut uang diterima seperti sebelumnya.
