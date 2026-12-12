# ALORA 1.7.2 — Tiga Kolom di Layar Lebar, Dua Kolom di HP

**Frontend saja.** Berkas `.gs` tidak berubah dari 1.7.0.

| Lebar layar | Kolom | Lebar kartu |
|---|---|---|
| PC (1280px) | 3 | 321px |
| Tablet (768–1024px) | 3 | 231–270px |
| HP (di bawah 768px) | 2 | ~169px |

Jumlah kolomnya **tetap, bukan `auto-fit`**. Dengan auto-fit jumlah kolom
berubah sendiri mengikuti lebar jendela, sehingga ukuran gambar yang perlu
disiapkan tidak bisa dipastikan — dan gambar yang meleset ukurannya akan
buram atau membebani halaman tanpa guna.

## Penyesuaian di layar HP

Pada dua kolom, kartu menyempit ke sekitar 169px dan teksnya hanya kebagian
sekitar 145px. Dibiarkan memakai ukuran huruf layar lebar, satu paragraf
pendek pecah jadi belasan baris dan kartunya jadi sangat jangkung.

Jadi di bawah 768px: jarak antar-kartu dan bantalan dalamnya dikecilkan,
judul turun ke 14px, dan jarak antarbaris paragraf dirapatkan. Tinggi kartu
turun dari 432px ke 407px.

Ukuran huruf paragraf **tidak** diturunkan di bawah 13px. Ini teks yang
memang dibaca orang, bukan keterangan kecil, dan di bawah 13px mulai berat
dibaca di HP. Yang dirapatkan jaraknya, bukan hurufnya.

## Berat halaman kembali turun

Di 1.7.1 gambarnya dibuat 984px untuk kartu dua kolom selebar 491px. Dengan
tiga kolom kartunya 321px, jadi **660px sudah tepat** dua kali ukuran tampil
— 984px hanya menambah berat tanpa terlihat bedanya.

Gambar kartu kembali ke **89 KB** (dari 147 KB), seluruh halaman promosi
sekitar **103 KB**.

## Memasang

Unggah seluruh isi ZIP, isi ulang `GAS_API_URL` di `js/config.js`, lalu
minta klien tekan **Ctrl+Shift+R** sekali.

Sudah diperiksa pada 1280px, 820px, 768px, 390px, dan 340px: jumlah kolomnya
sesuai, keenam gambar termuat, dan tidak ada yang meluber ke samping di
lebar mana pun.

**509 pemeriksaan lulus.**
