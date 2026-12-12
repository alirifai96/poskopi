/* ==========================================================================
   POSKOPI SaaS — Konfigurasi frontend
   --------------------------------------------------------------------------
   ISI SATU BARIS DI BAWAH INI sebelum push ke GitHub Pages.
   Salin URL yang berakhiran /exec dari Apps Script:
   Deploy → New deployment → Web app → Execute as: Me · Who has access: Anyone
   ========================================================================== */

window.CONFIG = {

  // ⬇️ WAJIB DIISI — tanpa ini aplikasi tidak bisa memuat data apa pun
  GAS_API_URL: 'https://script.google.com/macros/s/AKfycbwkTlY01TEW5mnqW5cwSbyfHiVViIlvxo2pp8OVmJZKhob4UUu-MyI7nDWg-XxNaV4g9Q/exec',

  // Versi aset, naikkan setiap rilis agar cache peramban diperbarui
  VERSI: '1.7.3',

  // Nama yang tampil di judul tab dan layar masuk
  NAMA_APP: 'POSKOPI',

  // Berapa lama data dianggap masih segar sebelum disegarkan di latar (ms)
  SEGAR_MS: 30000,

  // Penyegaran otomatis antrean kasir (ms). 0 = matikan.
  REFRESH_KASIR_MS: 20000,

  // Tempo penyegaran saat tab kasir tidak sedang dilihat. Tetap berjalan
  // supaya notifikasi pesanan baru tetap sampai, hanya lebih jarang.
  REFRESH_KASIR_SEMBUNYI_MS: 45000,

  /* ------------------------------------------------------------------
     NOTIFIKASI DORONG (opsional)
     ------------------------------------------------------------------
     Biarkan kosong dan fitur ini mati sepenuhnya; aplikasi tetap jalan
     dengan bunyi dan judul tab berkedip seperti biasa.

     Isi dari Firebase Console (SATU proyek untuk semua kedai):
       Project settings -> General -> Your apps -> Web app  -> apiKey dst
       Project settings -> Cloud Messaging -> Web Push certificates -> vapidKey
     Lalu di Apps Script, Project Settings -> Script Properties, tambahkan
       ID_FIREBASE_PROJECT = <projectId yang sama>
     ------------------------------------------------------------------ */
  FIREBASE: {
    apiKey: 'AIzaSyArUFynVkmNgN7LaiJgmaKfogXKXVssL1I',
    authDomain: 'poskopi-id.firebaseapp.com',
    projectId: 'poskopi-id',
    storageBucket: "poskopi-id.firebasestorage.app",
    messagingSenderId: '593113777617',
    appId: '1:593113777617:web:11913bc34c0595f09d4cf0',
    vapidKey: 'BIZ_EKzM6XQHV0GJmwS-WGFuvJmmukUOeX2yc-2fKPNHG-GSg8986ajLJlFlvqwFqDQyNQCOoKgM177AjfVHHYE'
  }
};
