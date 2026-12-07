# poskopi.id 1.3.1 — Presisi Cetak Struk

Hanya frontend yang berubah. **Apps Script tidak perlu disentuh**, dan tidak
ada migrasi.

---

## Dua kesalahan yang membuat hasilnya meleset

### 1. Ukuran font ditebak, bukan dihitung

Versi sebelumnya memakai `Courier New` ukuran `11px`. Hitungannya:

```
32 karakter × 0,6 em × 11 px = 211 px = 55,9 mm
ditambah padding kiri-kanan 6 mm → 61,9 mm
```

Pada kertas 58 mm, itu **meluber 3,9 mm** — kolom paling kanan terpotong, atau
driver printer mengecilkan seluruh struk supaya muat.

Sekarang ukuran fontnya **dihitung dari lebar kertas**, bukan sebaliknya. Dan
dihitung dengan cara **diukur pada elemen yang benar-benar dirender**, bukan
dari rasio font yang diasumsikan: kalau `Courier New` tidak terpasang,
peramban mengganti dengan monospace lain yang rasionya berbeda, dan seluruh
perhitungan meleset diam-diam.

### 2. `@page { size: 58mm auto }` bukan CSS yang sah

Terlihat masuk akal — lebar tetap, tinggi mengikuti isi. Tetapi CSS **tidak
mengizinkan panjang dicampur dengan `auto`**. Seluruh deklarasinya dibuang
tanpa pesan apa pun, dan peramban kembali ke ukuran bawaannya.

Hasilnya: PDF berukuran **215,9 × 279,4 mm** (Letter), dengan struk kecil di
pojok kiri atas.

Sekarang tinggi halaman **diukur dari isi struk** lalu ditulis sebagai angka:
`@page { size: 58mm 131mm; margin: 0 }`.

---

## Lebar kertas ≠ lebar cetak

Ini sumber kekeliruan yang paling sering. Kepala cetak printer termal hanya
menjangkau sebagian lebar gulungan:

| Kertas | Titik @203 dpi | Lebar tercetak | Kolom |
|---|---|---|---|
| 58 mm | 384 | **48,0 mm** | 32 |
| 80 mm | 576 | **72,1 mm** | 48 |

Angka **48 dan 72** itulah yang dipakai menghitung font — bukan 58 dan 80.
Sisanya (5 mm dan 4 mm di tiap sisi) menjadi margin.

Hasil sampingan yang menenangkan: kedua profil menghasilkan ukuran font yang
**sama persis**, karena 48÷32 dan 72÷48 sama-sama 1,5 mm per karakter — dan
1,5 mm memang tepat selebar sel karakter 12 titik pada 203 dpi.

---

## Hasil yang diukur

PDF dicetak sungguhan lewat Chromium, lalu letak tintanya diukur pada 300 dpi:

| | 58 mm | 80 mm |
|---|---|---|
| Halaman PDF | 57,83 × 130,89 mm | 80,09 × 120,99 mm |
| Jumlah halaman | 1 | 1 |
| Lebar tinta | 47,84 mm | 71,71 mm |
| Muat di lebar cetak | ✓ | ✓ |
| Tepi kiri / kanan | 5,00 / 5,00 mm | 3,98 / 4,40 mm |

Uji ini bisa dijalankan ulang kapan saja:

```bash
node uji/cetak.js
```

---

## Memilih ukuran kertas

Pilihan **Ukuran kertas** ada di dalam modal Struk, bukan di pengaturan kedai.
Alasannya: printer menempel pada perangkat kasir, dan satu kedai bisa punya
dua mesin dengan kertas berbeda. Pilihannya tersimpan **per perangkat**.

Mengubahnya langsung mengubah pratinjau, jalur cetak peramban, dan jalur
Bluetooth sekaligus — ketiganya memakai sumber yang sama, jadi hasilnya tidak
bisa berbeda.

---

## Tidak lagi memakai jendela popup

Sebelumnya tombol Cetak membuka jendela baru. Jendela itu **diblokir** oleh
peramban HP dan oleh Safari iOS, dan di situlah tombol cetak paling sering
gagal.

Sekarang struk dicetak **di tempat**: isi aplikasi disembunyikan lewat
`@media print`, hanya struk yang tersisa. Tidak ada yang bisa diblokir, dan
"Simpan sebagai PDF" bekerja lewat jalur yang sama.

---

## Yang juga ikut dirapikan

- **Ruang bawah 6 mm** sebelum pemotong kertas bekerja. Tanpa itu baris
  terakhir terpotong separuh pada printer yang punya pemotong otomatis.
- **Teks WhatsApp tetap 32 kolom** berapa pun kertas printernya — teks itu
  dibaca di layar HP, dan blok 48 kolom akan dibungkus ulang oleh WhatsApp
  dan justru berantakan.
- **Pratinjau di modal** menyesuaikan diri: 48 kolom memakai font lebih kecil
  supaya tidak meluber dari modal di layar HP.
- **Nama menu sangat panjang** dipotong tepat di batas kolom, tidak meluber.

---

## Berkas yang berubah

```
css/style.css
js/ui.js
js/halaman-kasir.js
sw.js
js/config.js  ← satu baris, jangan ditimpa
```

Di `js/config.js`:

```js
VERSI: '1.3.1',
```
