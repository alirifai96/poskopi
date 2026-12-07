# poskopi.id 1.3.2 — PDF Presisi di HP & Jaminan Data Klien

Frontend saja. **Apps Script tidak perlu disentuh**, tidak ada migrasi.

---

# Bagian 1 — Mengapa di HP ukurannya selalu A4

## Penyebabnya bukan CSS

Chrome di Android **mengabaikan `@page { size: ... }`**. Ukuran kertas
ditentukan oleh dialog cetak milik sistem Android, dan daftar pilihannya hanya
berisi A4, Letter, dan Legal — tidak ada 58 mm.

Ini perilaku platform, bukan kekeliruan di aplikasi. **Tidak ada CSS yang bisa
mengalahkannya.** Di komputer `@page` dipatuhi dengan baik, di HP tidak.

Jadi selama PDF dibuat lewat dialog cetak, di HP hasilnya akan selalu A4.

## Jalan keluarnya: PDF dibuat sendiri

Versi 1.3.2 menambah tombol **Simpan PDF** di samping tombol Cetak. Tombol ini
**tidak melewati dialog cetak sama sekali** — berkas PDF-nya disusun langsung
oleh aplikasi, lalu diunduh.

Karena ukurannya ditulis sendiri ke dalam berkas, hasilnya sama di Android,
iPhone, maupun komputer.

| | Tombol **Cetak** | Tombol **Simpan PDF** |
|---|---|---|
| Lewat dialog peramban | ya | tidak |
| Ukuran di komputer | tepat | tepat |
| Ukuran di HP Android | **dipaksa A4** | **tepat** |
| Untuk printer termal langsung | ya | — |
| Untuk diarsipkan / dikirim | — | ya |

Tombol Cetak tetap ada dan tetap berguna untuk printer yang sudah terpasang di
perangkat. Untuk menyimpan atau mengirim berkas, pakai Simpan PDF.

## Bagaimana ukurannya bisa tepat tanpa pustaka tambahan

Struk hanya berisi teks monospace satu warna, jadi cukup memakai **Courier** —
salah satu dari 14 font baku PDF yang tidak perlu disertakan ke dalam berkas.
Lebar majunya pasti 600/1000 em menurut spesifikasi PDF, sehingga ukuran
fontnya bisa **dihitung tepat**, tidak perlu diukur:

```
pitch       = lebar_cetak / jumlah_kolom   →  48 mm / 32 = 1,5 mm
ukuran font = pitch / 0,6                  →  2,5 mm = 7,0866 pt
```

1,5 mm itu kebetulan persis selebar sel karakter 12 titik pada 203 dpi — sama
dengan yang dicetak printer termalnya sendiri.

Tidak ada pustaka pihak ketiga, tidak ada CDN, tidak ada berkas tambahan yang
perlu ikut di-deploy.

## Hasil yang diukur

PDF dirasterkan pada 300 dpi, lalu letak tintanya diukur piksel per piksel:

| | 58 mm | 80 mm |
|---|---|---|
| Lebar halaman | **58,00 mm** | **80,00 mm** |
| Lebar tinta | 47,92 mm (batas 48) | 71,97 mm (batas 72) |
| Tepi kiri vs kanan | selisih < 1 mm | selisih < 1 mm |
| Jumlah halaman | 1 | 1 |

Jalankan ulang kapan saja:

```bash
node uji/cetak.js
```

---

# Bagian 2 — Jaminan data klien tidak rusak

Aplikasi sudah berjalan dan punya klien, jadi mulai sekarang aturan ini
ditegakkan **secara mekanis**, bukan diingat-ingat saja.

## Aturannya

Satu-satunya perubahan skema yang aman adalah **menambah kolom di akhir
header**. Menghapus kolom, mengganti namanya, atau menyisipkan kolom di tengah
akan menggeser seluruh nilai di kanannya saat `migrasiSkema()` menulis ulang
baris header — harga pindah ke kolom foto, dan seterusnya, tanpa pesan galat
apa pun.

## Cara penegakannya

Berkas baru `uji/skema-terkunci.json` memuat potret header yang **sudah
terpasang di kedai klien**. Uji otomatis membandingkan skema di `Setup.gs`
dengan potret itu pada setiap kali dijalankan:

- kolom lama hilang → **gagal**
- kolom lama diganti nama → **gagal**
- kolom baru disisipkan di tengah → **gagal**, dan tiap kolom yang tergeser
  disebutkan satu per satu
- kolom baru ditambahkan di akhir → lulus, dan dicatat agar ikut dikunci

Ditambah tiga uji lain: `migrasiSkema()` dijalankan **dua kali berturut-turut**
dan strukturnya harus sama persis, jumlah baris data tidak boleh berubah, dan
seluruh data harus masih terbaca sesudahnya.

Penjaga ini sudah dibuktikan menangkap: saya sisipkan kolom di tengah header
`MENU`, dan ujinya langsung menyebutkan keenam kolom yang tergeser.

## Setelah setiap rilis yang menambah kolom

Perbarui `uji/skema-terkunci.json` agar kolom baru ikut terkunci untuk rilis
berikutnya. Uji akan mengingatkan Anda dengan sendirinya.

---

## Berkas yang berubah

```
js/ui.js
js/halaman-kasir.js
sw.js
js/config.js  ← satu baris, jangan ditimpa

uji/skema-terkunci.json   (baru)
uji/cetak.js              (diperluas)
uji/simulator.js          (diperluas)
```

Di `js/config.js`:

```js
VERSI: '1.3.2',
```
