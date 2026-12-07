# poskopi.id 1.3.3 — Sesi Bertahan Setelah Tab Ditutup

Frontend saja. **Apps Script tidak perlu disentuh**, tidak ada migrasi.

---

## Yang menyebabkan kasir keluar sendiri

Token sesi disimpan di `sessionStorage`. Peramban **menghapus isinya begitu
tab ditutup** — itu memang gunanya. Jadi setiap kali aplikasi ditutup, HP
merestart perambannya, atau kasir tidak sengaja menutup tab, sesinya hilang
dan harus masuk lagi.

Masa berlaku dari sisi server sebenarnya sudah panjang: **12 jam**, dan
diperpanjang sendiri setiap kali dipakai. Yang membuang sesi bukan server,
melainkan tempat penyimpanannya di peramban.

Sekarang token disimpan di `localStorage`, yang bertahan sampai dihapus.

## Bertahan, bukan selamanya

Masa berlaku tetap ditentukan server lewat `sesi_jam` (bawaannya 12 jam) dan
diperpanjang otomatis selama aplikasi dipakai. Jadi:

| Keadaan | Hasil |
|---|---|
| Tab ditutup lalu dibuka lagi | **tetap masuk** |
| Aplikasi ditutup, HP direstart | **tetap masuk** |
| Dipakai sepanjang hari | token diperpanjang sendiri, tidak pernah putus |
| Kedai tutup semalaman (>12 jam) | diminta masuk lagi esok pagi |
| Tombol **Keluar** ditekan | keluar, dan di semua tab sekaligus |

Kalau 12 jam terasa kurang, angkanya ada di `sesi_jam` pada konfigurasi
backend dan bisa dinaikkan.

## Superadmin sengaja dikecualikan

Akun **SUPERADMIN** tetap memakai `sessionStorage` — tetap keluar saat tab
ditutup.

Alasannya: akun itu menjangkau **semua kedai**, bukan satu konter, dan tidak
dipakai berjam-jam di satu perangkat. Risiko sesi yang tertinggal terbuka
jauh lebih besar daripada kerepotan masuk ulang. Kasir dan pemilik tidak
terpengaruh.

Kalau Anda ingin superadmin ikut bertahan juga, itu satu baris — bilang saja.

## Tiga hal yang ikut dibereskan

**Keluar di satu tab = keluar di semua tab.** `localStorage` dipakai bersama
semua tab. Tanpa penyelarasan, tab lain yang masih terbuka tetap memegang
token di memori dan masih bisa bertransaksi setelah kasir mengira sudah
keluar. Sekarang tab lain ikut keluar seketika.

**Token kedaluwarsa tidak lagi dipulihkan.** Isi token ditandatangani, bukan
disandikan, jadi masa berlakunya bisa dibaca di peramban. Tanpa pemeriksaan
ini, aplikasi tergambar penuh lebih dulu lalu terlempar ke halaman masuk —
terlihat seperti kerusakan. Sekarang langsung ke halaman masuk, dan token
matinya dibersihkan agar tidak menumpuk.

**Ganti akun tidak menyisakan token lama.** Berpindah dari superadmin
(`sessionStorage`) ke kasir (`localStorage`) di perangkat yang sama dulu bisa
meninggalkan token di gudang yang salah, dan itulah yang terbaca saat
pemulihan berikutnya. Sekarang kedua gudang dibersihkan sebelum menyimpan
yang baru.

## Catatan keamanan

Sesi yang bertahan berarti **perangkat yang terbuka = akun yang terbuka**.
Untuk perangkat kasir di konter itu memang yang diinginkan. Untuk perangkat
yang dipakai bergantian atau dibawa pulang, biasakan menekan **Keluar**.

Fitur ini tidak menambah hak akses apa pun: token yang sama, masa berlaku yang
sama, pemeriksaan server yang sama. Yang berubah hanya tempat penyimpanannya
di peramban.

## Pengujian

```bash
node uji/sesi.js
```

Berkas baru ini membuka tab sungguhan di Chromium, menutupnya, lalu membukanya
kembali dalam konteks peramban yang sama — sehingga `localStorage` bertahan
dan `sessionStorage` hilang, persis seperti di perangkat. Sepuluh perilaku
diuji, termasuk keluar antartab dan penolakan token kedaluwarsa.

Lima pemeriksaan statis juga ditambahkan ke simulator utama, agar penyimpanan
sesi tidak diam-diam dikembalikan ke cara lama.

## Berkas yang berubah

```
js/api.js
js/app.js
sw.js
js/config.js  ← satu baris, jangan ditimpa

uji/sesi.js       (baru)
uji/simulator.js  (diperluas)
```

Di `js/config.js`:

```js
VERSI: '1.3.3',
```
