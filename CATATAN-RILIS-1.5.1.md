# ALORA 1.5.1 — Menu Dua Kolom & Posisi Lebih Luas

**Rilis frontend saja. Berkas `.gs` tidak berubah sedikit pun** — kalau
backend 1.5.0 sudah dipasang, tidak ada yang perlu disalin ulang dan tidak
perlu deploy versi baru di Apps Script. Cukup unggah ulang frontend.

Kalau 1.5.0 belum sempat dipasang: pakai keenam berkas `.gs` dari paket
1.5.0, lalu frontend dari paket ini.

## Halaman pemesanan jadi dua kolom

Kartu menu berubah dari mendatar (foto kecil di samping teks) menjadi
menumpuk: foto melebar penuh di atas, lalu nama, keterangan, harga, dan
tombol. Susunan lama tidak bisa sekadar dibagi dua — pada setengah lebar
layar HP hanya tersisa sekitar 150 piksel untuk nama, harga, dan tombol
sekaligus.

Beberapa keputusan di dalamnya:

- **Foto 4:3, bukan persegi.** Dengan foto persegi, satu kartu jadi terlalu
  jangkung dan daftar enam menu butuh gulir panjang. Versi 4:3 memangkas
  tinggi halaman sekitar 10 persen tanpa mengecilkan fotonya secara berarti.
- **Tombol selebar kartu, di bawah harga.** Harga dan tombol berdampingan
  tidak muat di kartu selebar ~150 piksel, jadi tombolnya turun sendiri
  dengan lebar seadanya — sasaran sentuh yang terlalu kecil untuk jempol.
  Sekarang keduanya sengaja ditumpuk.
- **Harga dan tombol menempel ke dasar kartu**, sehingga barisnya tetap
  sejajar antar-kartu walau nama menunya beda panjang.

Kartu menu ternyata dipakai juga di luar daftar pemesanan — pratinjau
unggahan foto dan kartu contoh di pengaturan kedai. Keduanya diberi varian
sendiri supaya tetap mendatar dan tidak ikut berubah.

## ALORA tidak lagi diposisikan khusus kedai kopi

Yang berubah: judul halaman promosi dan judul utamanya, keterangan aplikasi,
nama dan deskripsi PWA, judul halaman pemesanan pelanggan, serta contoh
dalam formulir.

Ikon cangkir kopi yang dipakai sebagai penanda umum "produk" dan keadaan
kosong diganti ikon netral, jadi aplikasi tidak lagi terlihat khusus kedai
kopi di layar mana pun.

Istilah **"kedai"** di dalam aplikasi sengaja dibiarkan. Dalam bahasa
Indonesia kata itu sudah umum untuk segala jenis usaha kecil, dan mengganti
istilahnya berarti mengubah nama kolom dan kunci data di seluruh sistem yang
sudah berjalan — risiko besar untuk keuntungan kata yang kecil. Begitu juga
"menu", yang tetap pas untuk daftar apa pun yang dijual.

## Satu perbaikan di rangkaian uji

Saat mengerjakan ini, satu uji gagal padahal tidak ada kaitannya dengan yang
saya ubah. Ternyata jam simulator bertumpu pada jam dinding sungguhan: uji
memajukan jam beberapa kali, dan kalau dijalankan malam hari akumulasinya
melewati tengah malam — pesanan yang dibuat "kemarin" hilang dari antrean
hari ini. Uji yang sama lulus pagi dan gagal malam.

Jamnya sekarang dipaku ke pukul 09:00 hari berjalan. Sudah diperiksa di lima
zona waktu, dari jam lokal 03:11 sampai 20:11 — hasilnya sama. Tiga uji baru
ditambahkan supaya kerapuhan ini tidak kembali tanpa ketahuan.

**436 pemeriksaan lulus.**

## Memasang

Unggah seluruh isi ZIP. Isi ulang `GAS_API_URL` di `js/config.js` seperti
biasa sebelum push.

Minta klien menekan **Ctrl+Shift+R** sekali, atau tutup-buka aplikasinya,
supaya tampilan baru menggantikan yang tersimpan di cache.
