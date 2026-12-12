/* ==========================================================================
   ALORA SaaS — ui.js
   Format, ikon, toast, modal, skeleton, unggah berkas
   Vanilla JS murni. Tidak ada framework, tidak ada CDN selain font.
   ========================================================================== */

/* ---------- Escape: semua teks dari server dirender lewat ini ---------- */
function esc(s) {
  return String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/* ---------- Format ---------- */
function rp(n) {
  var v = Math.round(Number(n) || 0);
  return 'Rp ' + v.toLocaleString('id-ID');
}
function rpSingkat(n) {
  var v = Math.round(Number(n) || 0);
  if (v >= 1000000) return 'Rp ' + (v / 1000000).toFixed(v % 1000000 === 0 ? 0 : 1) + 'jt';
  if (v >= 1000) return 'Rp ' + Math.round(v / 1000) + 'rb';
  return 'Rp ' + v;
}
function tgl(s) {
  if (!s) return '-';
  var t = String(s).slice(0, 10).split('-');
  return t.length === 3 ? t[2] + '/' + t[1] + '/' + t[0] : String(s);
}
function tglJam(s) {
  if (!s) return '-';
  var p = String(s).split(' ');
  return tgl(p[0]) + (p[1] ? ' ' + p[1].slice(0, 5) : '');
}
function jam(s) {
  var p = String(s || '').split(' ');
  return p[1] ? p[1].slice(0, 5) : '-';
}
function hpTampil(hp) {
  var s = String(hp || '');
  if (s.indexOf('62') === 0) s = '0' + s.slice(2);
  return s.replace(/(\d{4})(\d{4})(\d+)/, '$1-$2-$3');
}
function namaBulan(b) {
  var n = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var p = String(b).split('-');
  return p[1] ? n[parseInt(p[1], 10) - 1] + ' ' + String(p[0]).slice(2) : b;
}
function hariIniStr() {
  var d = new Date();
  return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
}
function tambahHari(s, n) {
  var d = new Date(String(s) + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
}

/* ---------- Lencana status ---------- */
var KELAS_STATUS = {
  AKTIF: 'l-ok', TERSEDIA: 'l-ok', LUNAS: 'l-ok', SELESAI: 'l-ok',
  TERVERIFIKASI: 'l-ok', DISETUJUI: 'l-ok',
  BARU: 'l-wait', MENUNGGU: 'l-wait', MENUNGGU_VERIFIKASI: 'l-wait',
  BELUM_BAYAR: 'l-wait', TENGGANG: 'l-wait',
  DIPROSES: 'l-go',
  HABIS: 'l-bad', DIBATALKAN: 'l-bad', DITOLAK: 'l-bad', DITANGGUHKAN: 'l-bad',
  /* READONLY tidak pernah tersimpan di sheet — ia dihitung dari tanggal
     jatuh tempo. Warnanya disamakan dengan DITANGGUHKAN karena akibatnya
     bagi kedai sama: transaksi baru berhenti. Labelnya yang membedakan. */
  READONLY: 'l-bad',
  TRIAL: 'l-go',
  KEDALUWARSA: 'l-netral',
  NONAKTIF: ''
};
var TEKS_STATUS = {
  MENUNGGU_VERIFIKASI: 'Menunggu Verifikasi', BELUM_BAYAR: 'Belum Bayar',
  TERVERIFIKASI: 'Terverifikasi', DITANGGUHKAN: 'Ditangguhkan',
  DIBATALKAN: 'Dibatalkan', KEDALUWARSA: 'Kedaluwarsa', DIPROSES: 'Diproses', SELESAI: 'Selesai',
  BARU: 'Baru', AKTIF: 'Aktif', NONAKTIF: 'Nonaktif', TENGGANG: 'Masa Tenggang',
  TRIAL: 'Masa Coba', READONLY: 'Terkunci',
  TERSEDIA: 'Tersedia', HABIS: 'Habis', LUNAS: 'Lunas', DITOLAK: 'Ditolak',
  MENUNGGU: 'Menunggu', DISETUJUI: 'Disetujui', TUNAI: 'Tunai',
  TRANSFER: 'Transfer', QRIS: 'QRIS', ONLINE: 'Online', KONTER: 'Konter',
  DINE_IN: 'Makan di Tempat', TAKE_AWAY: 'Bawa Pulang', AMBIL_SENDIRI: 'Ambil Sendiri',
  TAMBAH_CUP: 'Tambah Cup', TERBIT_VOUCHER: 'Voucher Terbit',
  TUKAR_VOUCHER: 'Tukar Voucher', PENYESUAIAN: 'Penyesuaian'
};
function labelStatus(s) { return TEKS_STATUS[s] || s || '-'; }
function lencana(s, teksKustom) {
  return '<span class="lencana ' + (KELAS_STATUS[s] || '') + '">' + esc(teksKustom || labelStatus(s)) + '</span>';
}

/* ---------- Ikon: sprite SVG inline, bukan pustaka ikon ---------- */
var IKON = {
  grid:    '<path d="M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z"/>',
  coffee:  '<path d="M17 8h1a4 4 0 110 8h-1M3 8h14v9a4 4 0 01-4 4H7a4 4 0 01-4-4zM6 1v3M10 1v3M14 1v3"/>',
  gift:    '<path d="M20 12v10H4V12M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 010-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 000-5C13 2 12 7 12 7z"/>',
  users:   '<path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>',
  heart:   '<path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 00-7.8 7.8l8.8 8.8 8.8-8.8a5.5 5.5 0 000-7.8z"/>',
  chart:   '<path d="M18 20V10M12 20V4M6 20v-6"/>',
  card:    '<path d="M1 4h22v16H1zM1 10h22"/>',
  store:   '<path d="M3 9l1.5-6h15L21 9M3 9v11h18V9M3 9h18M9 20v-7h6v7"/>',
  inbox:   '<path d="M22 12h-6l-2 3h-4l-2-3H2M5.5 5h13l3.5 7v7a2 2 0 01-2 2H4a2 2 0 01-2-2v-7z"/>',
  cash:    '<path d="M1 5h22v14H1zM12 15a3 3 0 100-6 3 3 0 000 6zM5 9v6M19 9v6"/>',
  list:    '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  package: '<path d="M21 16V8l-9-5-9 5v8l9 5 9-5zM3.3 7L12 12l8.7-5M12 22V12"/>',
  check:   '<path d="M20 6L9 17l-5-5"/>',
  checkC:  '<path d="M22 11.1V12a10 10 0 11-5.9-9.1M22 4L12 14l-3-3"/>',
  x:       '<path d="M18 6L6 18M6 6l12 12"/>',
  file:    '<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6M16 13H8M16 17H8"/>',
  search:  '<path d="M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3"/>',
  plus:    '<path d="M12 5v14M5 12h14"/>',
  minus:   '<path d="M5 12h14"/>',
  edit:    '<path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7M18.5 2.5a2.1 2.1 0 013 3L12 15l-4 1 1-4z"/>',
  trash:   '<path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>',
  back:    '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  logout:  '<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>',
  truck:   '<path d="M1 3h15v13H1zM16 8h4l3 3v5h-7V8Z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
  shop:    '<path d="M3 9l1.5-6h15L21 9M3 9h18M3 9v11h18V9M9 20v-6h6v6"/>',
  printer: '<path d="M6 9V2h12v7M6 18H4a2 2 0 01-2-2V11a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2M6 14h12v8H6z"/>',
  bluetooth: '<path d="m7 7 10 10-5 5V2l5 5L7 17"/>',
  send:    '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z"/>',
  bell:    '<path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0"/>',
  'bell-off': '<path d="M13.7 21a2 2 0 01-3.4 0M18.6 13A17 17 0 0018 8a6 6 0 00-9.3-5M6.3 6.3A6 6 0 006 8c0 7-3 9-3 9h14M1 1l22 22"/>',
  clock:   '<path d="M12 22a10 10 0 100-20 10 10 0 000 20zM12 6v6l4 2"/>',
  pin:     '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 1118 0zM12 13a3 3 0 100-6 3 3 0 000 6z"/>',
  phone:   '<path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3 19.5 19.5 0 01-6-6A19.8 19.8 0 012 4.2 2 2 0 014 2h3a2 2 0 012 1.7c.1 1 .4 1.9.7 2.8a2 2 0 01-.5 2.1L8.1 9.9a16 16 0 006 6l1.3-1.1a2 2 0 012.1-.5c.9.3 1.8.6 2.8.7A2 2 0 0122 17z"/>',
  copy:    '<path d="M20 9h-9a2 2 0 00-2 2v9a2 2 0 002 2h9a2 2 0 002-2v-9a2 2 0 00-2-2zM5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>',
  upload:  '<path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  download:'<path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  image:   '<path d="M3 3h18v18H3zM8.5 10a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM21 15l-5-5L5 21"/>',
  refresh: '<path d="M23 4v6h-6M1 20v-6h6M3.5 9a9 9 0 0114.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0020.5 15"/>',
  alert:   '<path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L14.7 3.9a2 2 0 00-3.4 0zM12 9v4M12 17h.01"/>',
  info:    '<path d="M12 22a10 10 0 100-20 10 10 0 000 20zM12 16v-4M12 8h.01"/>',
  pause:   '<path d="M12 22a10 10 0 100-20 10 10 0 000 20zM10 15V9M14 15V9"/>',
  eye:     '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 15a3 3 0 100-6 3 3 0 000 6z"/>',
  'eye-off': '<path d="M17.9 17.9A10.4 10.4 0 0112 20C5 20 1 12 1 12a19 19 0 015.1-5.9m3.8-1.8A10.4 10.4 0 0112 4c7 0 11 8 11 8a19 19 0 01-2.2 3.2m-6.7-1.1a3 3 0 11-4.2-4.2M1 1l22 22"/>',
  key:     '<path d="M21 2l-2 2m-7.6 7.6a5 5 0 11-7 7 5 5 0 017-7zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3"/>',
  ban:     '<path d="M12 22a10 10 0 100-20 10 10 0 000 20zM4.9 4.9l14.2 14.2"/>',
  play:    '<path d="M12 22a10 10 0 100-20 10 10 0 000 20zM10 8l6 4-6 4V8z"/>',
  menu:    '<path d="M3 12h18M3 6h18M3 18h18"/>',
  user:    '<path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z"/>',
  qr:      '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM18 18h3v3h-3z"/>',
  cup:     '<path d="M17 8h1a4 4 0 110 8h-1M3 8h14v9a4 4 0 01-4 4H7a4 4 0 01-4-4z"/>',
  calendar:'<path d="M3 4h18v18H3zM16 2v4M8 2v4M3 10h18"/>'
};

function ikon(nama, ukuran, kelas) {
  var d = IKON[nama] || IKON.info, u = ukuran || 20;
  return '<svg class="' + (kelas || '') + '" width="' + u + '" height="' + u + '" viewBox="0 0 24 24" ' +
    'fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" ' +
    'aria-hidden="true">' + d + '</svg>';
}

/* ---------- Bilah progres ---------- */
var Muat = {
  n: 0,
  mulai: function () {
    this.n++;
    var b = document.getElementById('bar-muat');
    if (!b) return;
    b.classList.add('aktif');
    b.style.width = '55%';
  },
  selesai: function () {
    this.n = Math.max(0, this.n - 1);
    if (this.n > 0) return;
    var b = document.getElementById('bar-muat');
    if (!b) return;
    b.style.width = '100%';
    setTimeout(function () {
      b.classList.remove('aktif');
      setTimeout(function () { b.style.width = '0'; }, 220);
    }, 120);
  }
};

/* ---------- Toast ---------- */
function toast(pesan, jenis, aksi) {
  var w = document.getElementById('toast-wadah');
  if (!w) return;
  var ik = { ok: 'checkC', bad: 'alert', wait: 'info', info: 'info' }[jenis || 'ok'];
  var el = document.createElement('div');
  el.className = 'toast ' + (jenis || 'ok');
  el.innerHTML = ikon(ik, 18) + '<div style="flex:1">' + esc(pesan) +
    (aksi ? '<div class="mt8"><a href="#" data-aksi-toast="1">' + esc(aksi.label) + '</a></div>' : '') + '</div>';
  if (aksi) {
    el.querySelector('[data-aksi-toast]').addEventListener('click', function (e) {
      e.preventDefault(); aksi.fn(); el.remove();
    });
  }
  w.appendChild(el);
  setTimeout(function () { el.remove(); }, aksi ? 9000 : 4200);
}

/* ---------- Modal & laci ---------- */
var Modal = {
  buka: function (opsi) {
    var lap = document.getElementById('lapisan');
    lap.className = 'lapisan' + (opsi.laci ? ' laci-lapisan' : '');
    lap.innerHTML =
      '<div class="' + (opsi.laci ? 'laci' : 'modal' + (opsi.lebar ? ' modal-lebar' : '')) + '" role="dialog" aria-modal="true">' +
        '<div class="modal-kepala"><h3>' + esc(opsi.judul) + '</h3>' +
          '<button class="tutup-btn" data-tutup aria-label="Tutup">&times;</button></div>' +
        '<div class="modal-isi">' + opsi.isi + '</div>' +
        (opsi.kaki ? '<div class="modal-kaki">' + opsi.kaki + '</div>' : '') +
      '</div>';
    lap.hidden = false;
    document.body.style.overflow = 'hidden';

    lap.onclick = function (e) {
      if (e.target === lap || e.target.closest('[data-tutup]')) Modal.tutup();
    };
    document.addEventListener('keydown', Modal._esc);
    if (opsi.setelah) opsi.setelah(lap);
    var f = lap.querySelector('input, textarea, select');
    if (f && !opsi.jangan_fokus) setTimeout(function () { f.focus(); }, 60);
    return lap;
  },
  _esc: function (e) { if (e.key === 'Escape') Modal.tutup(); },
  tutup: function () {
    var lap = document.getElementById('lapisan');
    if (!lap) return;
    lap.hidden = true; lap.innerHTML = '';
    document.body.style.overflow = '';
    document.removeEventListener('keydown', Modal._esc);
  }
};

/* ---------- Konfirmasi ---------- */
function konfirmasi(opsi) {
  return new Promise(function (ok) {
    Modal.buka({
      judul: opsi.judul,
      isi: (opsi.peringatan ? '<div class="spanduk spanduk-bad mb16">' + ikon('alert', 18) +
             '<div class="spanduk-isi">' + opsi.peringatan + '</div></div>' : '') +
           (opsi.isi || '') +
           (opsi.alasan ? '<div class="grup"><label class="label">' + esc(opsi.alasan) +
             ' <span class="wajib">*</span></label><textarea class="area" id="k-alasan" placeholder="' +
             esc(opsi.alasanPh || '') + '"></textarea>' +
             '<div class="bantuan">Minimal 5 karakter.</div></div>' : ''),
      kaki: '<button class="btn btn-kedua" data-tutup>Batal</button>' +
            '<button class="btn ' + (opsi.bahaya ? 'btn-bahaya-isi' : 'btn-utama') + '" id="k-ya">' +
            esc(opsi.ya || 'Lanjutkan') + '</button>',
      setelah: function (lap) {
        lap.querySelector('#k-ya').addEventListener('click', function () {
          var al = lap.querySelector('#k-alasan');
          if (opsi.alasan) {
            if (!al.value.trim() || al.value.trim().length < 5) {
              al.classList.add('salah'); al.focus();
              return;
            }
          }
          Modal.tutup();
          ok(opsi.alasan ? al.value.trim() : true);
        });
        lap.addEventListener('click', function (e) {
          if (e.target === lap || e.target.closest('[data-tutup]')) ok(false);
        });
      }
    });
  });
}

/* ---------- Kartu & baris statistik (dipakai semua panel) ---------- */
function kartuStat(label, nilai, delta, arah) {
  return '<div class="stat"><div class="stat-label">' + esc(label) + '</div>' +
    '<div class="stat-nilai num">' + esc(nilai) + '</div>' +
    (delta ? '<div class="stat-delta ' + (arah > 0 ? 'naik' : (arah < 0 ? 'turun' : '')) + '">' +
      esc(delta) + '</div>' : '') + '</div>';
}

function barisStat(label, nilai) {
  return '<div class="antara" style="padding:10px 0;border-bottom:1px solid var(--oat)">' +
    '<span class="redup-tx">' + esc(label) + '</span><b class="num">' + esc(nilai) + '</b></div>';
}

/* ---------- Skeleton & keadaan kosong ---------- */
function skeleton(n, tinggi) {
  var s = '';
  for (var i = 0; i < (n || 3); i++) {
    s += '<div class="skel" style="height:' + (tinggi || 86) + 'px;margin-bottom:12px"></div>';
  }
  return s;
}
function kosong(ikonNama, judul, pesan, tombol) {
  return '<div class="kosong">' +
    '<div class="kosong-ikon">' + ikon(ikonNama || 'search', 48) + '</div>' +
    '<div class="kosong-judul">' + esc(judul) + '</div>' +
    (pesan ? '<div class="kecil">' + esc(pesan) + '</div>' : '') +
    (tombol ? '<div class="mt16">' + tombol + '</div>' : '') + '</div>';
}

/* ---------- Unggah berkas: diperkecil di peramban sebelum dikirim ---------- */
function bacaBerkas(file, maksMb, maksPx) {
  return new Promise(function (ok, gagal) {
    if (!file) return gagal(new Error('Tidak ada berkas.'));
    if (file.size > maksMb * 1024 * 1024 && file.type !== 'application/pdf') {
      // Gambar besar tetap diterima — akan diperkecil di bawah
    } else if (file.type === 'application/pdf' && file.size > maksMb * 1024 * 1024) {
      return gagal(new Error('Ukuran PDF melebihi ' + maksMb + ' MB.'));
    }
    if (['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].indexOf(file.type) === -1) {
      return gagal(new Error('Hanya JPG, PNG, atau PDF yang diterima.'));
    }

    var fr = new FileReader();
    fr.onerror = function () { gagal(new Error('Gagal membaca berkas.')); };
    fr.onload = function () {
      if (file.type === 'application/pdf') return ok(fr.result);

      var img = new Image();
      img.onload = function () {
        var maks = maksPx || 1400,
            w = img.width, h = img.height;
        if (w > maks || h > maks) {
          if (w > h) { h = Math.round(h * maks / w); w = maks; }
          else { w = Math.round(w * maks / h); h = maks; }
        }
        var c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        var out = c.toDataURL('image/jpeg', 0.82);
        if (out.length * 0.75 > maksMb * 1024 * 1024) {
          out = c.toDataURL('image/jpeg', 0.6);
        }
        ok(out);
      };
      img.onerror = function () { gagal(new Error('Berkas gambar tidak terbaca.')); };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

/** Pasang dropzone pada sebuah wadah. onPilih(dataUrl, namaBerkas). */
function pasangDropzone(wadah, opsi) {
  var inp = wadah.querySelector('input[type=file]'),
      pratinjau = wadah.querySelector('[data-pratinjau]');
  if (!inp) return;

  function proses(file) {
    bacaBerkas(file, opsi.maksMb || 5, opsi.maksPx).then(function (data) {
      if (pratinjau) {
        pratinjau.hidden = false;
        pratinjau.innerHTML = '<div class="berkas-terpilih">' +
          (data.indexOf('data:image') === 0
            ? '<img src="' + data + '" alt="">'
            : '<div class="menu-foto kecil">' + ikon('file', 20) + '</div>') +
          '<div style="flex:1"><div class="kecil tebal">' + esc(file.name) + '</div>' +
          '<div class="kecil redup-tx">Siap dikirim</div></div>' +
          '<button type="button" class="ikon-btn" data-hapus-berkas>' + ikon('trash', 18) + '</button></div>';
        pratinjau.querySelector('[data-hapus-berkas]').addEventListener('click', function () {
          pratinjau.hidden = true; pratinjau.innerHTML = '';
          inp.value = ''; opsi.onPilih(null, null);
        });
      }
      opsi.onPilih(data, file.name);
    }).catch(function (e) { toast(e.message, 'bad'); });
  }

  inp.addEventListener('change', function () { if (inp.files[0]) proses(inp.files[0]); });
  var zona = wadah.querySelector('.dropzone');
  if (zona) {
    zona.addEventListener('click', function () { inp.click(); });
    zona.addEventListener('dragover', function (e) { e.preventDefault(); zona.style.borderColor = 'var(--terracotta)'; });
    zona.addEventListener('dragleave', function () { zona.style.borderColor = ''; });
    zona.addEventListener('drop', function (e) {
      e.preventDefault(); zona.style.borderColor = '';
      if (e.dataTransfer.files[0]) proses(e.dataTransfer.files[0]);
    });
  }
}

/* ---------- Grafik SVG sederhana ---------- */
function grafikBatang(data, opsi) {
  opsi = opsi || {};
  if (!data || !data.length) return kosong('chart', 'Belum ada data pada periode ini');
  var W = 800, H = opsi.tinggi || 240, pad = { l: 56, r: 12, t: 12, b: 28 },
      maks = Math.max.apply(null, data.map(function (d) { return d.nilai; })) || 1,
      lebar = (W - pad.l - pad.r) / data.length,
      bw = Math.max(4, Math.min(44, lebar * 0.6));

  var s = '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img">';
  for (var g = 0; g <= 4; g++) {
    var y = pad.t + (H - pad.t - pad.b) * g / 4;
    s += '<line class="sumbu" x1="' + pad.l + '" y1="' + y + '" x2="' + (W - pad.r) + '" y2="' + y + '"/>';
    s += '<text class="label" x="' + (pad.l - 8) + '" y="' + (y + 4) + '" text-anchor="end">' +
      esc(rpSingkat(maks * (4 - g) / 4)) + '</text>';
  }
  data.forEach(function (d, i) {
    var h = Math.max(1, (H - pad.t - pad.b) * (d.nilai / maks)),
        x = pad.l + lebar * i + (lebar - bw) / 2,
        y = H - pad.b - h;
    s += '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + h + '" rx="3" fill="#4A3228">' +
      '<title>' + esc(d.label || d.tgl || d.bulan) + ': ' + esc(rp(d.nilai)) + '</title></rect>';
    if (data.length <= 32) {
      s += '<text class="label" x="' + (x + bw / 2) + '" y="' + (H - 9) + '" text-anchor="middle">' +
        esc(d.ringkas || String(d.label || d.tgl || d.bulan).slice(-2)) + '</text>';
    }
  });
  return s + '</svg>';
}

function grafikGaris(data, opsi) {
  opsi = opsi || {};
  if (!data || data.length < 2) return kosong('chart', 'Data belum cukup untuk grafik garis');
  var W = 800, H = opsi.tinggi || 220, pad = { l: 56, r: 12, t: 12, b: 28 },
      maks = Math.max.apply(null, data.map(function (d) { return d.nilai; })) || 1,
      step = (W - pad.l - pad.r) / (data.length - 1);

  var titik = data.map(function (d, i) {
    return [pad.l + step * i, H - pad.b - (H - pad.t - pad.b) * (d.nilai / maks)];
  });

  var s = '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img">';
  for (var g = 0; g <= 4; g++) {
    var y = pad.t + (H - pad.t - pad.b) * g / 4;
    s += '<line class="sumbu" x1="' + pad.l + '" y1="' + y + '" x2="' + (W - pad.r) + '" y2="' + y + '"/>' +
      '<text class="label" x="' + (pad.l - 8) + '" y="' + (y + 4) + '" text-anchor="end">' +
      esc(rpSingkat(maks * (4 - g) / 4)) + '</text>';
  }
  s += '<polyline fill="none" stroke="#4A3228" stroke-width="2.5" stroke-linejoin="round" points="' +
    titik.map(function (t) { return t[0] + ',' + t[1]; }).join(' ') + '"/>';
  titik.forEach(function (t, i) {
    s += '<circle cx="' + t[0] + '" cy="' + t[1] + '" r="3.5" fill="#C2663C"><title>' +
      esc(namaBulan(data[i].bulan) + ': ' + rp(data[i].nilai)) + '</title></circle>';
    s += '<text class="label" x="' + t[0] + '" y="' + (H - 9) + '" text-anchor="middle">' +
      esc(namaBulan(data[i].bulan).split(' ')[0]) + '</text>';
  });
  return s + '</svg>';
}

function grafikDonat(peta, opsi) {
  opsi = opsi || {};
  var kunci = Object.keys(peta).filter(function (k) { return peta[k] > 0; });
  if (!kunci.length) return kosong('chart', 'Belum ada data');
  var total = kunci.reduce(function (s, k) { return s + peta[k]; }, 0),
      warna = ['#4A3228', '#C2663C', '#5F7355', '#C99A4E', '#7A6A5D'],
      R = 70, r = 42, cx = 90, cy = 90, mulai = -Math.PI / 2;

  var s = '<svg class="grafik" viewBox="0 0 180 180" style="max-width:200px;margin:0 auto" role="img">';
  kunci.forEach(function (k, i) {
    var frac = peta[k] / total, akhir = mulai + frac * Math.PI * 2, besar = frac > 0.5 ? 1 : 0;
    if (frac >= 0.9999) {
      s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + ((R + r) / 2) + '" fill="none" stroke="' +
        warna[i % warna.length] + '" stroke-width="' + (R - r) + '"/>';
    } else {
      var x1 = cx + R * Math.cos(mulai), y1 = cy + R * Math.sin(mulai),
          x2 = cx + R * Math.cos(akhir), y2 = cy + R * Math.sin(akhir),
          x3 = cx + r * Math.cos(akhir), y3 = cy + r * Math.sin(akhir),
          x4 = cx + r * Math.cos(mulai), y4 = cy + r * Math.sin(mulai);
      s += '<path d="M' + x1 + ' ' + y1 + ' A' + R + ' ' + R + ' 0 ' + besar + ' 1 ' + x2 + ' ' + y2 +
        ' L' + x3 + ' ' + y3 + ' A' + r + ' ' + r + ' 0 ' + besar + ' 0 ' + x4 + ' ' + y4 + ' Z" fill="' +
        warna[i % warna.length] + '"><title>' + esc(labelStatus(k) + ': ' + Math.round(frac * 100) + '%') +
        '</title></path>';
    }
    mulai = akhir;
  });
  s += '</svg><div class="legenda">';
  kunci.forEach(function (k, i) {
    s += '<span><i style="background:' + warna[i % warna.length] + '"></i>' +
      esc(labelStatus(k)) + ' · ' + Math.round(peta[k] / total * 100) + '%</span>';
  });
  return s + '</div>';
}

/* ---------- Pembantu lain ---------- */
function salin(teks) {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(teks).then(function () { toast('Disalin ke papan klip.'); },
      function () { toast('Tidak bisa menyalin otomatis.', 'wait'); });
  } else {
    var t = document.createElement('textarea');
    t.value = teks; document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); toast('Disalin ke papan klip.'); } catch (e) { toast('Tidak bisa menyalin.', 'wait'); }
    t.remove();
  }
}

function debounce(fn, ms) {
  var t;
  return function () {
    var a = arguments, s = this;
    clearTimeout(t);
    t = setTimeout(function () { fn.apply(s, a); }, ms);
  };
}

function unduhCsv(namaBerkas, kolom, baris) {
  var bom = '﻿',
      esc2 = function (v) { return '"' + String(v === null || v === undefined ? '' : v).replace(/"/g, '""') + '"'; },
      isi = bom + kolom.map(esc2).join(';') + '\n' +
        baris.map(function (r) { return r.map(esc2).join(';'); }).join('\n');

  var blob = new Blob([isi], { type: 'text/csv;charset=utf-8;' }),
      url = URL.createObjectURL(blob),
      a = document.createElement('a');
  a.href = url; a.download = namaBerkas;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
}

/** Buka berkas Drive lewat server (hak akses diperiksa di backend). */
function lihatBerkas(fileId, judul) {
  if (!fileId) return toast('Tidak ada berkas terlampir.', 'wait');
  Modal.buka({
    judul: judul || 'Bukti Bayar',
    lebar: true,
    isi: '<div class="tengah" style="padding:40px"><div class="putar"></div>' +
         '<div class="kecil redup-tx mt16">Memuat berkas…</div></div>'
  });
  T('file.lihat', { file_id: fileId }).then(function (f) {
    var lap = document.getElementById('lapisan');
    if (lap.hidden) return;
    var isi = lap.querySelector('.modal-isi');
    isi.innerHTML = f.mime === 'application/pdf'
      ? '<embed src="' + f.dataUrl + '" type="application/pdf" style="width:100%;height:70vh;border-radius:8px">'
      : '<img src="' + f.dataUrl + '" alt="Bukti" style="width:100%;border-radius:10px;background:var(--oat)">';
  }).catch(function (e) {
    var lap = document.getElementById('lapisan');
    if (!lap.hidden) lap.querySelector('.modal-isi').innerHTML =
      '<div class="spanduk spanduk-bad">' + ikon('alert', 18) +
      '<div class="spanduk-isi">' + esc(e.message) + '</div></div>';
  });
}

/* Deretan ikon cangkir kartu promo. Dipakai halaman pelanggan, kasir, dan
   pemilik, jadi letaknya di inti — bukan di salah satu modul peran. */
function barisCup(terisi, syarat) {
  var s = '', n = Math.max(syarat || 10, 1);
  for (var i = 0; i < n; i++) {
    s += '<div class="cup' + (i < terisi ? ' cup-isi' : '') + '">' + ikon('cup', 18) + '</div>';
  }
  return s;
}

/* ---------- Kolom sandi dengan tombol lihat ----------
   Dipakai di mana pun ada kolom tersembunyi (sandi, PIN). Saklarnya dipasang
   sekali lewat delegasi di document, jadi tetap berfungsi untuk kolom yang
   dibuat belakangan — termasuk di dalam modal. */
function kolomSandi(id, atribut) {
  return '<div class="sandi-bungkus">' +
    '<input id="' + id + '" type="password" ' + (atribut || '') + '>' +
    '<button type="button" class="sandi-mata" data-sandi="' + id + '" ' +
      'aria-label="Tampilkan sandi" aria-pressed="false" tabindex="-1">' +
      ikon('eye', 18) + '</button>' +
  '</div>';
}

document.addEventListener('click', function (e) {
  var btn = e.target.closest && e.target.closest('[data-sandi]');
  if (!btn) return;
  var inp = document.getElementById(btn.getAttribute('data-sandi'));
  if (!inp) return;
  var tampil = inp.type === 'password';
  inp.type = tampil ? 'text' : 'password';
  btn.innerHTML = ikon(tampil ? 'eye-off' : 'eye', 18);
  btn.setAttribute('aria-pressed', tampil ? 'true' : 'false');
  btn.setAttribute('aria-label', tampil ? 'Sembunyikan sandi' : 'Tampilkan sandi');
  // Kursor dikembalikan ke akhir teks supaya tidak melompat ke depan.
  try { var n = inp.value.length; inp.focus(); inp.setSelectionRange(n, n); } catch (x) {}
});

/* ---------- Pemuat foto dengan cache ----------
   Dipakai halaman pelanggan DAN kasir cepat. Cache-nya wajib: petak menu
   kasir digambar ulang setiap ketikan pencarian dan setiap item ditambah,
   jadi tanpa cache setiap ketikan akan menarik ulang seluruh foto dari
   server. _FOTO menyimpan hasilnya, _FOTO_JALAN mencegah satu berkas
   diminta dua kali saat permintaannya masih berjalan. */
var _FOTO = {}, _FOTO_JALAN = {};

/**
 * @param el     elemen induk yang memuat <img data-foto="FILE_ID">
 * @param ambil  fungsi(fileId) -> Promise{ dataUrl }
 */
function muatFotoDalam(el, ambil) {
  var daftar = el.querySelectorAll('img[data-foto]');
  Array.prototype.forEach.call(daftar, function (img) {
    var id = img.getAttribute('data-foto');
    // Pakai atribut src, BUKAN properti img.src: untuk <img src=""> properti
    // itu berisi URL dokumen (bukan string kosong), sehingga gambar terlewat.
    if (!id || img.getAttribute('src')) return;
    img.removeAttribute('data-foto');

    if (_FOTO[id]) { img.src = _FOTO[id]; return; }      // sudah ada: 0 panggilan

    if (!_FOTO_JALAN[id]) {
      _FOTO_JALAN[id] = ambil(id).then(function (f) {
        _FOTO[id] = f.dataUrl;
        delete _FOTO_JALAN[id];
        return f.dataUrl;
      }, function (e) {
        delete _FOTO_JALAN[id];
        throw e;
      });
    }
    _FOTO_JALAN[id]
      .then(function (url) { img.src = url; })
      .catch(function () { img.style.display = 'none'; });  // gagal foto tidak merusak halaman
  });
}

/** Tautan wa.me dengan pesan yang sudah terisi. Nomor disimpan dalam format
    62… sehingga langsung cocok. Dipakai modul pelanggan, kasir, dan pemilik,
    jadi letaknya di inti. */
function tautanWa(noHp, pesan) {
  return 'https://wa.me/' + String(noHp).replace(/\D/g, '') +
         '?text=' + encodeURIComponent(pesan);
}

/* ==========================================================================
   STRUK — cetak Bluetooth, dialog cetak, dan kirim WhatsApp
   --------------------------------------------------------------------------
   Tiga jalur keluar dari SATU sumber data (aksi kasir.struk), supaya isinya
   tidak pernah berbeda:
     1. Bluetooth langsung  — printer termal ESC/POS lewat Web Bluetooth
     2. Dialog cetak        — bekerja dengan printer apa pun yang punya driver
     3. WhatsApp            — struk sebagai teks ke nomor pelanggan

   Catatan penting soal Bluetooth: Web Bluetooth hanya bisa menjangkau
   printer BLE (GATT), BUKAN printer Bluetooth klasik (SPP) yang masih banyak
   dipakai. Tersedia di Chrome/Edge Android dan desktop, TIDAK di Safari/iOS.
   Karena itu dialog cetak selalu disediakan sebagai jalur yang pasti jalan.
   ========================================================================== */

/* --------------------------------------------------------------------------
   Profil kertas
   --------------------------------------------------------------------------
   Lebar KERTAS tidak sama dengan lebar CETAK. Kepala cetak printer termal
   hanya menjangkau sebagian lebar gulungan:

     kertas 58 mm -> 384 titik @203dpi = 48,0 mm tercetak = 32 karakter
     kertas 80 mm -> 576 titik @203dpi = 72,1 mm tercetak = 48 karakter

   Angka 48/72 inilah yang dipakai menghitung ukuran font, bukan 58/80.
   Memakai lebar kertas akan membuat baris meluber dan terpotong di tepi.

   Profilnya disimpan per PERANGKAT, bukan per kedai: printer menempel pada
   perangkat kasir, dan satu kedai bisa punya dua mesin dengan kertas berbeda.
   -------------------------------------------------------------------------- */
var PROFIL_KERTAS = {
  '58': { kertas: 58, cetak: 48, kolom: 32, label: '58 mm (kecil)' },
  '80': { kertas: 80, cetak: 72, kolom: 48, label: '80 mm (lebar)' }
};
var KUNCI_KERTAS = 'alora_kertas';

function kertasStruk() {
  var v;
  try { v = localStorage.getItem(KUNCI_KERTAS); } catch (e) {}
  return PROFIL_KERTAS[v] || PROFIL_KERTAS['58'];
}

function setKertasStruk(mm) {
  try { localStorage.setItem(KUNCI_KERTAS, String(mm)); } catch (e) {}
}

/* Nota otomatis setelah transaksi: disimpan per PERANGKAT, bukan per kedai.
   Satu kedai bisa punya tablet kasir yang tersambung printer dan HP pemilik
   yang tidak — pengaturan di server akan memaksa keduanya sama. Bawaannya
   menyala, karena itu perilaku yang sudah berjalan untuk pembayaran tunai. */
var KUNCI_NOTA_OTOMATIS = 'nota_otomatis';

function notaOtomatis() {
  try { return localStorage.getItem(KUNCI_NOTA_OTOMATIS) !== '0'; }
  catch (e) { return true; }
}

function setNotaOtomatis(nyala) {
  try { localStorage.setItem(KUNCI_NOTA_OTOMATIS, nyala ? '1' : '0'); } catch (e) {}
}

/** Jumlah karakter per baris untuk kertas yang sedang dipilih. */
function lebarStruk() { return kertasStruk().kolom; }


/** Dukungan Web Bluetooth ada di peramban ini? */
function adaBluetooth() {
  return typeof navigator !== 'undefined' && !!navigator.bluetooth;
}

/** Potong/ratakan teks ke lebar kolom tetap. */
function potong_(t, n) {
  t = String(t === null || t === undefined ? '' : t);
  return t.length > n ? t.slice(0, n) : t;
}

/** Satu baris: label di kiri, nilai rata kanan. */
function barisStruk(kiri, kanan, lebar) {
  lebar = lebar || lebarStruk();
  kiri = String(kiri); kanan = String(kanan);
  var ruang = lebar - kiri.length - kanan.length;
  if (ruang < 1) {
    kiri = potong_(kiri, Math.max(1, lebar - kanan.length - 1));
    ruang = Math.max(1, lebar - kiri.length - kanan.length);
  }
  return kiri + Array(ruang + 1).join(' ') + kanan;
}

function tengahStruk(t, lebar) {
  lebar = lebar || lebarStruk();
  t = potong_(t, lebar);
  var kiri = Math.max(0, Math.floor((lebar - t.length) / 2));
  return Array(kiri + 1).join(' ') + t;
}

function garisStruk(ch, lebar) {
  return Array((lebar || lebarStruk()) + 1).join(ch || '-');
}

var NAMA_METODE = { TUNAI: 'Tunai', TRANSFER: 'Transfer', QRIS: 'QRIS' };

/**
 * Susun struk menjadi baris-baris teks polos.
 * Dipakai ketiga jalur keluar, jadi isinya dijamin identik.
 */
function barisStrukLengkap(d, lebar) {
  /* Dibaca sekali lalu diteruskan: memanggil lebarStruk() di belasan tempat
     membuka peluang satu di antaranya terlewat saat profil kertas berubah,
     dan hasilnya struk dengan garis 32 karakter tapi kolom harga 48. */
  var L = lebar || lebarStruk(),
      k = d.kedai, o = d.pesanan, b = [];

  b.push(tengahStruk(k.nama.toUpperCase(), L));
  // Alamat dipecah per kata, bukan dipotong di tengah kata.
  if (k.alamat) pecahBaris_(k.alamat, L).forEach(function (x) { b.push(tengahStruk(x, L)); });
  if (k.kota) b.push(tengahStruk(k.kota, L));
  if (k.no_hp) b.push(tengahStruk(k.no_hp, L));
  b.push(garisStruk('=', L));

  b.push(barisStruk('No', o.no_pesanan, L));
  b.push(barisStruk('Tanggal', String(o.tgl).slice(0, 16), L));
  b.push(barisStruk('Kasir', potong_(o.kasir, L - 8), L));
  if (o.pelanggan) b.push(barisStruk('Pelanggan', potong_(o.pelanggan, L - 12), L));
  b.push(garisStruk('-', L));

  d.items.forEach(function (i) {
    b.push(potong_(i.nama, L));
    b.push(barisStruk('  ' + i.jumlah + ' x ' + rp(i.harga),
                      i.gratis ? 'GRATIS' : rp(i.subtotal), L));
  });

  b.push(garisStruk('-', L));
  b.push(barisStruk('Subtotal', rp(o.subtotal), L));
  if (o.nilai_promo > 0) b.push(barisStruk('Promo', '-' + rp(o.nilai_promo), L));
  if (o.diskon > 0) b.push(barisStruk('Diskon', '-' + rp(o.diskon), L));
  b.push(barisStruk('TOTAL', rp(o.total), L));

  if (o.metode) {
    b.push(garisStruk('-', L));
    b.push(barisStruk('Bayar', NAMA_METODE[o.metode] || o.metode, L));
    if (o.metode === 'TUNAI' && o.uang > 0) {
      b.push(barisStruk('Tunai', rp(o.uang), L));
      b.push(barisStruk('Kembali', rp(o.kembalian), L));
    }
  }

  if (o.antar && o.alamat_antar) {
    b.push(garisStruk('-', L));
    b.push('ANTAR KE:');
    pecahBaris_(o.alamat_antar, L).forEach(function (x) { b.push(x); });
  }
  if (o.catatan) {
    b.push(garisStruk('-', L));
    b.push('Catatan:');
    pecahBaris_(o.catatan, L).forEach(function (x) { b.push(x); });
  }

  b.push(garisStruk('=', L));
  pecahBaris_(k.catatan, L).forEach(function (x) { b.push(tengahStruk(x, L)); });

  return b;
}

/** Pecah teks panjang menjadi beberapa baris tanpa memotong kata. */
function pecahBaris_(teks, lebar) {
  var kata = String(teks || '').split(/\s+/).filter(Boolean), baris = [], kini = '';
  kata.forEach(function (w) {
    if (!kini) { kini = potong_(w, lebar); return; }
    if ((kini + ' ' + w).length <= lebar) kini += ' ' + w;
    else { baris.push(kini); kini = potong_(w, lebar); }
  });
  if (kini) baris.push(kini);
  return baris;
}

/** Struk sebagai satu blok teks, untuk WhatsApp dan salin. */
function strukTeks(d) {
  /* Sengaja dipatok 32 kolom, bukan mengikuti profil kertas: teks ini
     dibaca di WhatsApp pada layar HP, bukan dicetak. Blok 48 kolom akan
     dibungkus ulang oleh WhatsApp dan justru berantakan. */
  return '```\n' + barisStrukLengkap(d, 32).join('\n') + '\n```';
}

/* ---------- Jalur 1: printer termal Bluetooth (ESC/POS) ---------- */

// Layanan GATT yang umum dipakai printer termal murah. Daftar ini perlu
// disebutkan di optionalServices, kalau tidak layanannya tidak bisa dibaca
// meski perangkatnya sudah tersambung.
var LAYANAN_PRINTER = [
  0x18f0, 0xff00, 0xffe0, 0xff80, 0xfee7,
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  '0000ff00-0000-1000-8000-00805f9b34fb',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2'
];

var _printer = { perangkat: null, tulis: null };

/** Byte ESC/POS dari baris-baris struk. */
function bytesEscPos(baris) {
  var teks = baris.join('\n') + '\n\n\n\n';
  // Printer termal murah umumnya hanya mengenal ASCII/CP437. Huruf beraksen
  // diubah agar tidak tercetak sebagai karakter sampah.
  teks = teks.replace(/[^\x00-\x7F]/g, '?');

  var kepala = [0x1b, 0x40],                 // ESC @  : kembalikan ke awal
      potongKertas = [0x1d, 0x56, 0x42, 0x00]; // GS V B : potong (diabaikan bila tak ada pemotong)

  var isi = [];
  for (var i = 0; i < teks.length; i++) isi.push(teks.charCodeAt(i) & 0xff);
  return new Uint8Array(kepala.concat(isi, potongKertas));
}

function jeda_(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }

/** Cari karakteristik yang bisa ditulis pada perangkat yang dipilih. */
function cariKarakteristik_(server) {
  return server.getPrimaryServices().then(function (layanan) {
    var urut = Promise.resolve(null);
    layanan.forEach(function (sv) {
      urut = urut.then(function (ket) {
        if (ket) return ket;
        return sv.getCharacteristics().then(function (daftar) {
          for (var i = 0; i < daftar.length; i++) {
            var c = daftar[i];
            if (c.properties.write || c.properties.writeWithoutResponse) return c;
          }
          return null;
        }).catch(function () { return null; });
      });
    });
    return urut;
  });
}

/** Pilih printer. Memunculkan dialog perangkat milik peramban. */
function pilihPrinter() {
  if (!adaBluetooth()) {
    return Promise.reject(new Error(
      'Peramban ini tidak mendukung Bluetooth langsung. Pakai tombol Cetak biasa.'));
  }
  return navigator.bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: LAYANAN_PRINTER
  }).then(function (dev) {
    _printer.perangkat = dev;
    dev.addEventListener('gattserverdisconnected', function () { _printer.tulis = null; });
    return dev.gatt.connect();
  }).then(cariKarakteristik_).then(function (ket) {
    if (!ket) throw new Error('Printer tersambung tetapi jalur tulisnya tidak ditemukan.');
    _printer.tulis = ket;
    return ket;
  });
}

/** Pastikan tersambung; menyambung ulang bila koneksi terputus. */
function siapkanPrinter() {
  if (_printer.tulis && _printer.perangkat && _printer.perangkat.gatt.connected) {
    return Promise.resolve(_printer.tulis);
  }
  if (_printer.perangkat) {
    return _printer.perangkat.gatt.connect().then(cariKarakteristik_).then(function (ket) {
      if (!ket) throw new Error('Jalur tulis printer tidak ditemukan.');
      _printer.tulis = ket;
      return ket;
    }).catch(pilihPrinter);
  }
  return pilihPrinter();
}

/**
 * Kirim byte ke printer sepotong demi sepotong.
 * BLE membatasi besar satu paket (umumnya 20-180 byte), jadi data WAJIB
 * dipecah. Tanpa jeda antar potongan, printer murah kerap kehilangan data
 * dan hasilnya tercetak terpotong.
 */
function cetakBluetooth(d) {
  // Kolom mengikuti profil kertas yang sama dengan jalur cetak peramban,
  // supaya hasil kedua jalur identik.
  var data = bytesEscPos(barisStrukLengkap(d, kertasStruk().kolom));
  return siapkanPrinter().then(function (ket) {
    var ukuran = 180,
        tulis = ket.properties.writeWithoutResponse
          ? ket.writeValueWithoutResponse.bind(ket)
          : ket.writeValue.bind(ket),
        urut = Promise.resolve();

    for (var i = 0; i < data.length; i += ukuran) {
      (function (potongan) {
        urut = urut.then(function () { return tulis(potongan); }).then(function () { return jeda_(25); });
      })(data.slice(i, i + ukuran));
    }
    return urut;
  });
}

/* ---------- Jalur 1b: RawBT (printer Bluetooth klasik di Android) ----------

   Web Bluetooth hanya menjangkau printer BLE/GATT. Printer termal murah yang
   paling banyak dipakai di warung justru Bluetooth KLASIK (SPP), yang tidak
   bisa disentuh peramban sama sekali — di perangkat begitu, tombol Cetak
   Bluetooth tidak akan pernah menemukan printernya.

   RawBT adalah aplikasi Android yang sudah terhubung ke printer itu lewat
   Bluetooth sistem. Halaman web mengirim byte ESC/POS kepadanya lewat intent,
   dan RawBT yang meneruskannya ke printer. Byte-nya dari penyusun yang sama
   dengan jalur Bluetooth langsung, jadi hasil cetaknya identik.
   -------------------------------------------------------------------------- */

/** Perangkat Android? RawBT hanya ada di sana. */
function adaRawBt() {
  return /android/i.test(navigator.userAgent || '');
}

/** Base64 dari byte mentah, tanpa melewati konversi teks yang merusak byte. */
function base64Bytes_(bytes) {
  var biner = '';
  for (var i = 0; i < bytes.length; i++) biner += String.fromCharCode(bytes[i]);
  return btoa(biner);
}

/**
 * Kirim struk ke aplikasi RawBT.
 *
 * Tidak ada cara memastikan RawBT terpasang: peramban tidak mengizinkan
 * halaman menanyakan aplikasi apa yang ada di perangkat. Jadi hasilnya tidak
 * ditunggu — pemanggil memberi tahu apa yang harus dilakukan kalau tidak
 * ada yang terjadi, alih-alih berpura-pura tahu.
 */
function cetakRawBt(d) {
  var bytes = bytesEscPos(barisStrukLengkap(d, lebarStruk())),
      muatan = base64Bytes_(bytes);

  // Bentuk intent: RawBT mendaftarkan dirinya pada skema ini. package=
  // disertakan supaya Android membuka RawBT langsung, bukan menampilkan
  // daftar pilihan aplikasi.
  var intent = 'intent:base64,' + muatan +
    '#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;';

  window.location.href = intent;
}

/* ---------- Jalur 2: dialog cetak peramban ---------- */

/**
 * Cetak lewat dialog peramban. Jalur yang pasti ada di semua perangkat,
 * termasuk iPhone, dan bekerja dengan printer Bluetooth yang sudah terpasang
 * sebagai printer sistem.
 */
/* ---------- Jalur 2: dialog cetak peramban (dan Simpan sebagai PDF) ----------

   Dua hal yang menentukan apakah hasilnya pas dengan kertas:

   1. @page size HARUS sebesar kertas, dengan margin 0. Tanpa itu peramban
      memakai A4 dan struk tercetak kecil di pojok dengan margin raksasa.
   2. Ukuran font HARUS dihitung dari lebar CETAK, bukan ditebak. Versi
      sebelumnya memakai Courier New 11px: 32 karakter x 0,6em x 11px = 211px
      = 55,9 mm, ditambah padding 6 mm menjadi 61,9 mm pada kertas 58 mm.
      Barisnya meluber dan terpotong di tepi kanan.

   Ukurannya diukur, bukan dihitung dari rasio font yang diasumsikan: kalau
   font yang diminta tidak terpasang, peramban mengganti dengan monospace lain
   yang rasio lebarnya berbeda, dan seluruh perhitungan meleset diam-diam.
   -------------------------------------------------------------------------- */

var ID_WADAH_CETAK = 'cetak-wadah';
var MM_KE_PX = 96 / 25.4;              // 1mm dalam piksel CSS

/** Elemen penampung struk, dibuat sekali lalu dipakai ulang. */
function wadahCetak_() {
  var el = document.getElementById(ID_WADAH_CETAK);
  if (!el) {
    el = document.createElement('div');
    el.id = ID_WADAH_CETAK;
    el.innerHTML = '<pre></pre>';
    document.body.appendChild(el);
  }
  return el;
}

/**
 * Ukuran font agar tepat `kolom` karakter memenuhi `lebarMm`.
 *
 * Diukur pada elemen yang benar-benar dirender dengan tumpukan font yang sama,
 * sehingga penggantian font oleh peramban ikut terhitung.
 */
function ukuranFontStruk_(pre, kolom, lebarMm) {
  var contoh = document.createElement('span');
  contoh.textContent = Array(kolom + 1).join('M');
  contoh.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font-size:100px';
  pre.appendChild(contoh);
  var lebar100 = contoh.getBoundingClientRect().width;
  pre.removeChild(contoh);
  if (!lebar100) return 9;                       // pengukuran gagal: nilai aman
  /* Dibulatkan ke bawah 2 desimal. Membulatkan ke atas berisiko melebihi
     lebar cetak sepersekian milimeter, dan kolom terakhir terpotong. */
  return Math.floor((100 * lebarMm * MM_KE_PX / lebar100) * 100) / 100;
}

/* Ruang di atas dan di bawah isi struk. Yang bawah lebih lega karena printer
   termal perlu memajukan kertas beberapa milimeter sebelum pemotong bekerja —
   tanpa itu baris terakhir terpotong separuh. */
var ATAS_STRUK_MM = 3, BAWAH_STRUK_MM = 6;

/**
 * Aturan cetak untuk profil kertas yang sedang dipilih.
 *
 * tinggiMm WAJIB berupa angka. "size: 58mm auto" tampak masuk akal tetapi
 * BUKAN CSS yang sah — panjang tidak boleh dicampur dengan auto — sehingga
 * seluruh deklarasi dibuang tanpa pesan apa pun dan peramban kembali ke
 * ukuran bawaannya (Letter/A4). Struk lalu tercetak kecil di pojok kertas
 * besar. Karena itu tingginya diukur dari isinya dan ditulis apa adanya.
 */
function gayaCetak_(kertas, fontPx, tinggiMm) {
  var tepi = (kertas.kertas - kertas.cetak) / 2;
  return '@media print {' +
    '@page { size: ' + kertas.kertas + 'mm ' + tinggiMm + 'mm; margin: 0; }' +
    'html, body { margin:0 !important; padding:0 !important; background:#fff !important; }' +
    /* Seluruh aplikasi disembunyikan, hanya wadah struk yang tersisa. Lebih
       andal daripada jendela popup: tidak bisa diblokir, dan berjalan di
       Safari iOS tempat popup cetak sering gagal. */
    'body > * { display: none !important; }' +
    '#' + ID_WADAH_CETAK + ' {' +
      'display:block !important; position:static !important;' +
      'left:auto !important; top:auto !important;' +
      'width:' + kertas.kertas + 'mm; box-sizing:border-box;' +
      'padding:' + ATAS_STRUK_MM + 'mm ' + tepi + 'mm ' + BAWAH_STRUK_MM + 'mm; margin:0;' +
    '}' +
    '#' + ID_WADAH_CETAK + ' pre {' +
      'margin:0; white-space:pre; color:#000; width:' + kertas.cetak + 'mm;' +
      'font-family:"Courier New",Courier,"DejaVu Sans Mono",monospace;' +
      'font-size:' + fontPx + 'px; line-height:' + JARAK_BARIS + '; letter-spacing:0;' +
      'font-variant-ligatures:none; -webkit-font-smoothing:none;' +
    '}' +
  '}';
}

/**
 * Cetak struk lewat dialog peramban. Jalur yang sama dipakai untuk
 * "Simpan sebagai PDF" — tinggi halaman auto membuat strukk menjadi satu
 * halaman panjang tanpa potongan di tengah.
 */
function cetakStruk(d) {
  var kertas = kertasStruk(),
      el = wadahCetak_(),
      pre = el.querySelector('pre');

  pre.textContent = barisStrukLengkap(d, kertas.kolom).join('\n');
  /* Ditempatkan di luar layar, BUKAN display:none: elemen tersembunyi tidak
     punya ukuran, sehingga tidak bisa diukur. */
  el.style.cssText = 'position:fixed;left:-10000px;top:0;';
  pre.style.cssText = 'margin:0;white-space:pre;' +
    'font-family:"Courier New",Courier,"DejaVu Sans Mono",monospace;';

  function jalankan() {
    var fs = ukuranFontStruk_(pre, kertas.kolom, kertas.cetak);

    /* Gaya finalnya dipasang dulu pada elemen yang sedang dirender, supaya
       tinggi yang diukur adalah tinggi yang nanti benar-benar tercetak. */
    pre.style.width = kertas.cetak + 'mm';
    pre.style.fontSize = fs + 'px';
    pre.style.lineHeight = String(JARAK_BARIS);
    var tinggiIsiMm = pre.getBoundingClientRect().height / MM_KE_PX,
        tinggiMm = Math.ceil(tinggiIsiMm + ATAS_STRUK_MM + BAWAH_STRUK_MM);
    if (!(tinggiMm > 0) || !isFinite(tinggiMm)) tinggiMm = 297;   // pengukuran gagal

    var gaya = document.getElementById('gaya-cetak');
    if (!gaya) {
      gaya = document.createElement('style');
      gaya.id = 'gaya-cetak';
      document.head.appendChild(gaya);
    }
    gaya.textContent = gayaCetak_(kertas, fs, tinggiMm);
    try { window.print(); } catch (e) { toast('Dialog cetak tidak bisa dibuka.', 'bad'); }
  }

  /* Pengukuran sebelum font siap akan memakai font pengganti sementara dan
     menghasilkan ukuran yang salah. */
  if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
    document.fonts.ready.then(jalankan, jalankan);
  } else {
    setTimeout(jalankan, 50);
  }
}

/* ---------- Jalur 3: berkas PDF berukuran tepat, dibuat sendiri ------------

   Chrome di Android MENGABAIKAN @page size. Ukuran kertas ditentukan oleh
   dialog cetak Android, dan daftarnya hanya berisi A4, Letter, dan Legal —
   tidak ada 58mm. Akibatnya "Simpan sebagai PDF" di HP selalu menghasilkan
   A4 dengan struk kecil di pojok, berapa pun yang ditulis di CSS. Tidak ada
   CSS yang bisa mengalahkan itu.

   Jadi untuk HP, PDF-nya dibuat sendiri. Struk hanya berisi teks monospace
   satu warna, sehingga cukup dengan Courier — salah satu dari 14 font baku
   PDF yang tidak perlu disertakan dalam berkas. Lebar majunya pasti 600/1000
   em menurut spesifikasi PDF, jadi ukuran fontnya bisa dihitung tepat tanpa
   perlu diukur:

       pitch = lebar_cetak / jumlah_kolom      (58mm -> 48/32 = 1,5 mm)
       ukuran font = pitch / 0,6

   1,5 mm kebetulan persis selebar sel karakter 12 titik pada 203 dpi — sama
   dengan yang dicetak printer termalnya sendiri.
   -------------------------------------------------------------------------- */

var MM_KE_PT = 72 / 25.4;
var JARAK_BARIS = 1.28;          // dipakai jalur cetak maupun PDF

/** Teks aman untuk string PDF: hanya Latin-1, tanda kurung diloloskan. */
function teksPdf_(t) {
  return String(t)
    .replace(/[^\x20-\xFF]/g, '?')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

/**
 * Bangun PDF satu halaman berisi struk, berukuran tepat sesuai profil kertas.
 *
 * Seluruh isinya Latin-1, jadi panjang string sama dengan jumlah bita — itu
 * yang membuat tabel xref bisa dihitung langsung dari posisi karakter.
 */
function pdfStruk(d, kertas) {
  kertas = kertas || kertasStruk();
  var baris = barisStrukLengkap(d, kertas.kolom),
      pitchMm = kertas.cetak / kertas.kolom,
      sizePt = (pitchMm / 0.6) * MM_KE_PT,
      leadingPt = sizePt * JARAK_BARIS,
      tepiMm = (kertas.kertas - kertas.cetak) / 2,
      lebarPt = kertas.kertas * MM_KE_PT,
      tinggiPt = (ATAS_STRUK_MM + BAWAH_STRUK_MM) * MM_KE_PT + baris.length * leadingPt;

  var isi = ['BT', '/F1 ' + sizePt.toFixed(4) + ' Tf', leadingPt.toFixed(4) + ' TL',
             (tepiMm * MM_KE_PT).toFixed(2) + ' ' +
             (tinggiPt - ATAS_STRUK_MM * MM_KE_PT - sizePt).toFixed(2) + ' Td'];
  baris.forEach(function (b, i) {
    if (i) isi.push('T*');
    isi.push('(' + teksPdf_(b) + ') Tj');
  });
  isi.push('ET');
  var aliran = isi.join('\n');

  var obj = [
    '<</Type/Catalog/Pages 2 0 R>>',
    '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    '<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + lebarPt.toFixed(2) + ' ' +
      tinggiPt.toFixed(2) + ']/Resources<</Font<</F1 5 0 R>>>>/Contents 4 0 R>>',
    '<</Length ' + aliran.length + '>>\nstream\n' + aliran + '\nendstream',
    '<</Type/Font/Subtype/Type1/BaseFont/Courier/Encoding/WinAnsiEncoding>>'
  ];

  var keluar = '%PDF-1.4\n', posisi = [];
  obj.forEach(function (o, i) {
    posisi.push(keluar.length);
    keluar += (i + 1) + ' 0 obj\n' + o + '\nendobj\n';
  });
  var awalXref = keluar.length;
  keluar += 'xref\n0 ' + (obj.length + 1) + '\n0000000000 65535 f \n';
  posisi.forEach(function (x) {
    keluar += ('0000000000' + x).slice(-10) + ' 00000 n \n';
  });
  keluar += 'trailer\n<</Size ' + (obj.length + 1) + '/Root 1 0 R>>\n' +
            'startxref\n' + awalXref + '\n%%EOF\n';

  var bita = new Uint8Array(keluar.length);
  for (var i = 0; i < keluar.length; i++) bita[i] = keluar.charCodeAt(i) & 0xff;
  return bita;
}

/** Unduh struk sebagai PDF berukuran tepat. */
function simpanPdfStruk(d) {
  try {
    var kertas = kertasStruk(),
        blob = new Blob([pdfStruk(d, kertas)], { type: 'application/pdf' }),
        url = URL.createObjectURL(blob),
        a = document.createElement('a');
    a.href = url;
    a.download = 'Struk-' + String(d.pesanan.no_pesanan).replace(/[^\w-]/g, '') + '.pdf';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    toast('PDF ' + kertas.kertas + ' mm tersimpan.', 'ok');
  } catch (e) {
    toast('Gagal membuat PDF: ' + (e && e.message), 'bad');
  }
}

/* ==========================================================================
   NOTIFIKASI PESANAN BARU
   --------------------------------------------------------------------------
   Tiga lapis, karena kasir belum tentu sedang menatap layar:
     1. Bunyi     — paling penting; terdengar walau kasir menghadap mesin kopi
     2. Judul tab — berkedip saat tab ALORA tidak sedang dibuka
     3. Notifikasi sistem — muncul di luar peramban, perlu izin sekali

   Bunyinya dibangkitkan Web Audio, bukan berkas audio. Alasannya: tidak ada
   berkas tambahan yang harus ikut di-deploy, tetap berbunyi walau koneksi
   putus, dan ukurannya nol.
   ========================================================================== */
var Lonceng = {
  _ctx: null,
  _siap: false,

  /** Peramban memblokir audio sebelum ada interaksi pengguna, jadi konteksnya
      dibangunkan pada sentuhan pertama apa pun. */
  siapkan: function () {
    if (this._siap) return;
    this._siap = true;
    var self = this;
    var bangun = function () {
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!self._ctx) self._ctx = new AC();
        if (self._ctx.state === 'suspended') self._ctx.resume();
      } catch (e) {}
    };
    ['click', 'keydown', 'touchstart'].forEach(function (ev) {
      document.addEventListener(ev, bangun, { once: false, passive: true });
    });
  },

  nyala: function () {
    try { return localStorage.getItem('bunyi') !== 'off'; } catch (e) { return true; }
  },
  setNyala: function (on) {
    try { localStorage.setItem('bunyi', on ? 'on' : 'off'); } catch (e) {}
  },

  /** Dua nada naik — terdengar seperti bel kedai, bukan alarm. */
  bunyi: function (paksa) {
    if (!paksa && !this.nyala()) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!this._ctx) this._ctx = new AC();
      var ctx = this._ctx;
      if (ctx.state === 'suspended') ctx.resume();

      [[880, 0], [1174.7, 0.14]].forEach(function (n) {
        var osc = ctx.createOscillator(), gain = ctx.createGain(),
            t = ctx.currentTime + n[1];
        osc.type = 'sine';
        osc.frequency.setValueAtTime(n[0], t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.22, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(t); osc.stop(t + 0.4);
      });
    } catch (e) { /* audio gagal tidak boleh menghentikan apa pun */ }
  }
};

var Notifikasi = {
  /* WebView Android (pembungkus APK) TIDAK menyediakan Notification sama sekali:
     window.Notification undefined, bukan permission 'denied'. Dua keadaan itu
     harus dibedakan, kalau tidak pengguna APK dapat pesan "izin tidak diberikan"
     padahal izin Android-nya sudah diberikan dan yang hilang adalah API-nya. */
  didukung: function () {
    return typeof Notification !== 'undefined' &&
           typeof Notification.requestPermission === 'function';
  },
  izin: function () { return this.didukung() ? Notification.permission : 'unsupported'; },

  /** Harus dipanggil dari dalam penangan klik — peramban menolak permintaan
      izin yang tidak berasal dari tindakan pengguna.
      Hasil: 'granted' | 'denied' | 'default' (dialog tidak muncul) | 'unsupported'. */
  minta: function () {
    if (!this.didukung()) return Promise.resolve('unsupported');
    try {
      var r = Notification.requestPermission(function () {});
      return (r && r.then) ? r : Promise.resolve(Notification.permission);
    } catch (e) { return Promise.resolve(Notification.permission); }
  },

  tampilkan: function (judul, isi, tag) {
    if (this.izin() !== 'granted') return;
    try {
      var n = new Notification(judul, {
        body: isi, tag: tag || 'alora', renotify: true, badge: undefined
      });
      n.onclick = function () { try { window.focus(); n.close(); } catch (e) {} };
      setTimeout(function () { try { n.close(); } catch (e) {} }, 12000);
    } catch (e) {}
  }
};

/** Judul tab berkedip selama ada pesanan yang belum dilihat. */
var JudulKedip = {
  _asli: null, _timer: null,

  mulai: function (jumlah) {
    var self = this;
    if (this._asli === null) this._asli = document.title;
    this.berhenti(true);
    var tampil = true;
    this._timer = setInterval(function () {
      document.title = tampil ? '(' + jumlah + ') PESANAN BARU' : self._asli;
      tampil = !tampil;
    }, 1200);
    document.title = '(' + jumlah + ') PESANAN BARU';
  },

  berhenti: function (diam) {
    if (this._timer) { clearInterval(this._timer); this._timer = null; }
    if (!diam && this._asli !== null) document.title = this._asli;
  }
};

/* ==========================================================================
   NOTIFIKASI DORONG — sisi peramban
   --------------------------------------------------------------------------
   SDK Firebase dimuat MALAS: hanya saat kasir benar-benar menyalakan
   notifikasi. Halaman pelanggan dan panel lain tidak ikut menanggung
   berkasnya.

   Service worker ALORA yang sudah ada dipakai ulang (diserahkan lewat
   serviceWorkerRegistration), bukan firebase-messaging-sw.js terpisah —
   dua service worker tidak bisa menguasai cakupan yang sama.
   ========================================================================== */
/* Satu tempat untuk semua pesan kendala notifikasi, supaya modal dan
   Dorong.nyalakan() tidak pernah bercerita hal yang berbeda. */
var PESAN_DORONG = {
  'belum-disiapkan':
    'Notifikasi luar aplikasi belum disiapkan oleh pengelola ALORA. ' +
    'Bunyi bel dan judul berkedip tetap berfungsi selama ALORA terbuka.',
  'apk-webview':
    'Aplikasi APK ini dibungkus WebView, yang tidak menyediakan notifikasi web — ' +
    'jadi ini bukan soal izin. Izin notifikasi Android yang sudah Anda berikan ' +
    'tidak bisa dipakai dari dalam WebView. Nyalakan dari Chrome, atau pakai APK ' +
    'berbasis Chrome (TWA).',
  'tak-didukung':
    'Peramban di perangkat ini tidak mendukung notifikasi web. Coba Chrome versi terbaru.',
  'ios-layar-utama':
    'Di iPhone/iPad, buka menu Bagikan lalu "Tambahkan ke Layar Utama". ' +
    'Jalankan ALORA dari ikon itu, baru notifikasi bisa dinyalakan.',
  'diblokir':
    'Notifikasi diblokir untuk situs ini. Buka pengaturan situs di peramban, ' +
    'izinkan Notifikasi untuk ALORA, lalu muat ulang halaman.',
  'tak-muncul':
    'Permintaan izin tidak muncul di perangkat ini, jadi notifikasi belum bisa ' +
    'dinyalakan. Biasanya karena aplikasi dibuka dari pembungkus APK, bukan dari ' +
    'Chrome. Coba buka ALORA di Chrome.',
  'ditolak':
    'Izin notifikasi ditolak. Buka pengaturan situs di peramban, izinkan ' +
    'Notifikasi untuk ALORA, lalu coba lagi.',
  'konfig-salah':
    'Server Google menolak pendaftarannya karena kolom berikut di js/config.js —'
};

/* Galat dari SDK Firebase datang sebagai kode pendek berbahasa Inggris, atau
   sebagai "400 INVALID_ARGUMENT" mentah dari servernya. Keduanya benar tapi
   tidak memberi tahu apa yang harus diperbaiki. Dipetakan di sini. */
var PESAN_FCM = {
  'messaging/token-subscribe-failed':
    'Google menolak pendaftaran perangkat ini. Hampir selalu karena kunci ' +
    'VAPID salah, atau kolom konfigurasi Firebase berasal dari dua proyek ' +
    'yang berbeda. Periksa vapidKey, appId, dan messagingSenderId di ' +
    'js/config.js.',
  'messaging/invalid-vapid-key':
    'Kunci VAPID tidak sah. Salin ulang kunci publik dari Firebase Console → ' +
    'Project settings → Cloud Messaging → Web Push certificates.',
  'messaging/failed-service-worker-registration':
    'Service worker gagal dimuat. Pastikan sw.js ada di akar situs dan ' +
    'situsnya diakses lewat HTTPS.',
  'messaging/unsupported-browser':
    'Peramban ini tidak mendukung notifikasi web.',
  'messaging/permission-blocked':
    'Notifikasi diblokir untuk situs ini di pengaturan peramban.'
};

/** Galat apa pun dari proses pendaftaran, diterjemahkan seadanya mungkin. */
function pesanGalatFcm_(e) {
  var kode = (e && e.code) || '', teks = String((e && e.message) || e || '');
  if (PESAN_FCM[kode]) return PESAN_FCM[kode];
  if (/INVALID_ARGUMENT|\b400\b/.test(teks)) return PESAN_FCM['messaging/token-subscribe-failed'];
  if (/401|403|PERMISSION_DENIED|UNAUTHENTICATED/.test(teks)) {
    return 'Google menolak permintaan ini (izin). Pastikan Cloud Messaging API ' +
           'sudah aktif di proyek Firebase, lalu coba lagi.';
  }
  return teks || 'Pendaftaran notifikasi gagal tanpa keterangan.';
}

var Dorong = {
  _sdk: null,
  _token: null,

  /** Konfigurasi Firebase sudah diisi? */
  siap: function () {
    var f = (typeof CFG !== 'undefined' && CFG.FIREBASE) || {};
    return !!(f.apiKey && f.projectId && f.messagingSenderId && f.appId && f.vapidKey);
  },

  didukung: function () {
    return 'serviceWorker' in navigator && 'PushManager' in window &&
           Notifikasi.didukung();
  },

  /**
   * Memeriksa BENTUK tiap kolom konfigurasi Firebase sebelum apa pun dikirim.
   *
   * Tanpa ini, satu kolom yang salah tempel hanya muncul sebagai
   * "400 INVALID_ARGUMENT" dari server Google — galat yang benar, tapi tidak
   * memberi tahu kolom mana yang salah. Keempat bentuk di bawah punya pola
   * tetap, jadi sebagian besar salah tempel bisa ditangkap di sini, sebelum
   * jaringan tersentuh.
   *
   * Mengembalikan daftar { kolom, masalah }; kosong berarti bentuknya wajar.
   */
  periksaKonfig: function () {
    var f = (typeof CFG !== 'undefined' && CFG.FIREBASE) || {}, m = [];
    function ada(k) { return String(f[k] || '').trim(); }

    var apiKey = ada('apiKey');
    if (!apiKey) m.push({ kolom: 'apiKey', masalah: 'masih kosong' });
    else if (apiKey.indexOf('AIza') !== 0)
      m.push({ kolom: 'apiKey', masalah: 'seharusnya diawali "AIza"' });

    var proyek = ada('projectId');
    if (!proyek) m.push({ kolom: 'projectId', masalah: 'masih kosong' });
    else if (!/^[a-z][a-z0-9-]{4,29}$/.test(proyek))
      m.push({ kolom: 'projectId', masalah: 'hanya huruf kecil, angka, dan tanda hubung' });

    var pengirim = ada('messagingSenderId');
    if (!pengirim) m.push({ kolom: 'messagingSenderId', masalah: 'masih kosong' });
    else if (!/^[0-9]{8,16}$/.test(pengirim))
      m.push({ kolom: 'messagingSenderId', masalah: 'seharusnya angka saja' });

    /* appId memuat ulang messagingSenderId di tengahnya. Kalau keduanya
       berbeda, berarti kolomnya disalin dari dua aplikasi Firebase yang
       berlainan — penyebab 400 yang paling sulit dilihat dengan mata. */
    var appId = ada('appId');
    if (!appId) m.push({ kolom: 'appId', masalah: 'masih kosong' });
    else if (!/^1:[0-9]+:web:[0-9a-zA-Z]+$/.test(appId))
      m.push({ kolom: 'appId', masalah: 'bentuknya harus 1:<angka>:web:<kode>' });
    else if (pengirim && appId.split(':')[1] !== pengirim)
      m.push({ kolom: 'appId', masalah: 'angka di dalamnya (' + appId.split(':')[1] +
        ') tidak sama dengan messagingSenderId (' + pengirim + ') — dua proyek berbeda' });

    /* Kunci VAPID adalah kunci publik P-256 65 bita dalam base64 URL-safe:
       selalu 87 karakter dan diawali huruf B. Kolom inilah yang paling sering
       terisi nilai lain (Server key, Web API key, atau kunci privatnya). */
    var vapid = ada('vapidKey');
    if (!vapid) m.push({ kolom: 'vapidKey', masalah: 'masih kosong' });
    else if (!/^[A-Za-z0-9_-]+$/.test(vapid))
      m.push({ kolom: 'vapidKey', masalah: 'ada spasi atau karakter yang tidak sah' });
    else if (vapid.charAt(0) !== 'B' || vapid.length !== 87)
      m.push({ kolom: 'vapidKey', masalah: 'panjangnya ' + vapid.length +
        ' karakter, seharusnya 87 dan diawali huruf B — pastikan ini kunci ' +
        'publik "Web Push certificates", bukan Server key atau Web API key' });

    var domain = ada('authDomain');
    if (domain && proyek && domain.indexOf(proyek) !== 0)
      m.push({ kolom: 'authDomain', masalah: 'seharusnya ' + proyek + '.firebaseapp.com' });

    return m;
  },

  /**
   * Di aplikasi hasil pembungkus (APK WebView), Push API dan Notification API
   * tidak ada sama sekali — bukan "izin ditolak". Dibedakan agar pesannya benar.
   * 'apk-webview' : dibungkus WebView, notifikasi luar aplikasi tidak mungkin
   * 'apk-chrome'  : APK berbasis Chrome (TWA) — notifikasi bekerja
   * 'peramban'    : dibuka langsung di peramban
   */
  lingkungan: function () {
    var ua = navigator.userAgent || '', ref = '';
    try { ref = document.referrer || ''; } catch (e) {}
    var androidApp = ref.indexOf('android-app://') === 0;
    var wv = /;\s*wv\)/.test(ua) || /\bwv\b/.test(ua);
    var iosBungkus = /iPhone|iPad|iPod/.test(ua) &&
      !/Safari\//.test(ua) && !/CriOS|FxiOS/.test(ua);
    if (wv || iosBungkus) return 'apk-webview';
    if (androidApp) return 'apk-chrome';
    /* API-nya hilang padahal UA tampak normal: pembungkus yang menyamarkan UA. */
    if (/Android/i.test(ua) && !Notifikasi.didukung() && !('PushManager' in window)) {
      return 'apk-webview';
    }
    return 'peramban';
  },

  /**
   * Satu-satunya sumber kebenaran soal "kenapa belum bisa". Dipakai modal untuk
   * memilih pesan, dan oleh nyalakan() untuk menolak sebelum minta izin.
   * Mengembalikan '' bila tidak ada kendala.
   */
  kendala: function () {
    if (!this.siap()) return 'belum-disiapkan';
    if (!Notifikasi.didukung() || !('PushManager' in window)) {
      return this.lingkungan() === 'apk-webview' ? 'apk-webview' : 'tak-didukung';
    }
    if (!('serviceWorker' in navigator)) return 'tak-didukung';
    if (this.perluHomeScreen()) return 'ios-layar-utama';
    if (Notifikasi.izin() === 'denied') return 'diblokir';
    /* Diperiksa paling akhir: selama lingkungannya sendiri belum bisa, kolom
       konfigurasi yang salah belum jadi hambatan yang perlu dilaporkan. */
    if (this.periksaKonfig().length) return 'konfig-salah';
    return '';
  },

  /** Keterangan teknis apa adanya — untuk panel diagnosa di modal. */
  diagnosa: function () {
    return {
      lingkungan: this.lingkungan(),
      notification: typeof Notification !== 'undefined',
      push: 'PushManager' in window,
      serviceWorker: 'serviceWorker' in navigator,
      izin: Notifikasi.didukung() ? Notification.permission : 'tidak ada API',
      firebase: this.siap(),
      aman: (typeof isSecureContext === 'undefined') ? null : !!isSecureContext
    };
  },

  /**
   * iOS hanya mengizinkan notifikasi untuk situs yang sudah ditambahkan ke
   * Home Screen dan dibuka dari sana. Perlu dibedakan agar pesan bantuannya
   * tepat, bukan sekadar "tidak didukung".
   */
  perluHomeScreen: function () {
    var ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (!ios) return false;
    var mandiri = window.navigator.standalone === true ||
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
    return !mandiri;
  },

  _muatSdk: function () {
    if (this._sdk) return this._sdk;
    var V = 'https://www.gstatic.com/firebasejs/10.12.2/';
    this._sdk = muatSkrip(V + 'firebase-app-compat.js')
      .then(function () { return muatSkrip(V + 'firebase-messaging-compat.js'); })
      .then(function () {
        if (!firebase.apps.length) firebase.initializeApp(CFG.FIREBASE);
        return firebase.messaging();
      });
    return this._sdk;
  },

  /** Nama perangkat yang bisa dikenali pemilik di daftar, seadanya. */
  namaPerangkat: function () {
    var u = navigator.userAgent, p = 'Peramban';
    if (/Android/i.test(u)) p = 'Android';
    else if (/iPhone|iPad|iPod/i.test(u)) p = 'iPhone/iPad';
    else if (/Windows/i.test(u)) p = 'Windows';
    else if (/Mac/i.test(u)) p = 'Mac';
    /* Di WebView, UA tetap menyebut Chrome padahal bukan Chrome. Menulis
       "Chrome" di daftar perangkat pemilik akan menyesatkan saat menelusuri
       kenapa satu perangkat tidak pernah menerima notifikasi. */
    var b = this.lingkungan() === 'apk-webview' ? 'Aplikasi APK'
          : /Edg\//.test(u) ? 'Edge' : /Chrome\//.test(u) ? 'Chrome'
          : /Firefox\//.test(u) ? 'Firefox' : /Safari\//.test(u) ? 'Safari' : '';
    return (p + (b ? ' · ' + b : '')).slice(0, 80);
  },

  /**
   * Nyalakan di perangkat ini. HARUS dipanggil dari penangan klik:
   * permintaan izin yang tidak berasal dari tindakan pengguna ditolak.
   */
  /** Pesan lengkap untuk satu kode kendala, termasuk rinciannya bila ada. */
  pesan: function (kode) {
    var dasar = PESAN_DORONG[kode] || PESAN_DORONG['tak-didukung'];
    if (kode !== 'konfig-salah') return dasar;
    return dasar + ' ' + this.periksaKonfig().map(function (x) {
      return x.kolom + ': ' + x.masalah;
    }).join('; ') + '.';
  },

  nyalakan: function () {
    var self = this, k = this.kendala();
    if (k) return Promise.reject(new Error(this.pesan(k)));

    return Notifikasi.minta().then(function (izin) {
      if (izin === 'granted') return navigator.serviceWorker.ready;
      /* 'default' = dialog izin tidak pernah muncul. Itu bukan penolakan
         pengguna, dan pesan "izin tidak diberikan" menyesatkan — terutama di
         APK, yang izin notifikasi Android-nya sudah diberikan. */
      if (izin === 'unsupported') throw new Error(PESAN_DORONG[self.lingkungan() === 'apk-webview' ? 'apk-webview' : 'tak-didukung']);
      if (izin === 'default') throw new Error(PESAN_DORONG['tak-muncul']);
      throw new Error(PESAN_DORONG['ditolak']);
    }).then(function (reg) {
      return self._muatSdk().then(function (messaging) {
        return messaging.getToken({
          vapidKey: CFG.FIREBASE.vapidKey,
          serviceWorkerRegistration: reg
        });
      /* Di sinilah 400 INVALID_ARGUMENT muncul. Diterjemahkan ke penyebabnya,
         dan galat aslinya tetap dicatat ke konsol untuk ditelusuri. */
      }).catch(function (e) {
        console.warn('getToken gagal:', e && (e.code || ''), e && e.message);
        var baru = new Error(pesanGalatFcm_(e));
        baru.asli = e;
        throw baru;
      });
    }).then(function (token) {
      if (!token) throw new Error('Perangkat ini tidak mengembalikan token notifikasi.');
      self._token = token;
      try { localStorage.setItem('fcm_token', token); } catch (e) {}
      return T('kasir.perangkat.daftar', {
        token: token, perangkat: self.namaPerangkat()
      }, { diam: true }).then(function () { return token; });
    });
  },

  token: function () {
    if (this._token) return this._token;
    try { return localStorage.getItem('fcm_token') || ''; } catch (e) { return ''; }
  },

  aktif: function () {
    return !!this.token() && Notifikasi.izin() === 'granted';
  },

  matikan: function () {
    var tok = this.token();
    this._token = null;
    try { localStorage.removeItem('fcm_token'); } catch (e) {}
    if (!tok) return Promise.resolve();
    return T('kasir.perangkat.hapus', { token: tok }, { diam: true }).catch(function () {});
  },

  uji: function () {
    var tok = this.token();
    if (!tok) return Promise.reject(new Error('Perangkat ini belum terdaftar.'));
    return T('kasir.perangkat.uji', { token: tok }, { diam: true });
  }
};

/** Muat satu berkas skrip luar sekali saja. */
var _SKRIP = {};
function muatSkrip(url) {
  if (_SKRIP[url]) return _SKRIP[url];
  _SKRIP[url] = new Promise(function (ok, gagal) {
    var s = document.createElement('script');
    s.src = url;
    s.async = true;
    s.onload = function () { ok(); };
    s.onerror = function () {
      delete _SKRIP[url];
      gagal(new Error('Gagal memuat ' + url + '. Periksa koneksi internet.'));
    };
    document.head.appendChild(s);
  });
  return _SKRIP[url];
}
