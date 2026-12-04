/* ==========================================================================
   KOPI POS SaaS — router.js
   SPA satu titik masuk. Tidak ada pemuatan ulang halaman, tidak ada iframe.
   --------------------------------------------------------------------------
   Kontrak yang wajib dipenuhi tiap halaman:
     muat(q)  → daftar [aksi, payload] yang dibutuhkan, kunci SAMA dengan render
     render(ctx) → menggambar ke ctx.el, memeriksa ctx.basi() setelah tiap await
   ========================================================================== */

var Halaman = {};     // id → { judul, peran, muat, render, penuh }
var HST = {};         // state per halaman (filter, tab) — bertahan saat kembali

var Router = {
  seq: 0,
  kini: '',
  q: {},
  _wadah: null,

  daftar: function (id, def) { Halaman[id] = def; },

  /** Baca hash: #/id?a=1&b=2 */
  parse: function () {
    var h = (location.hash || '').replace(/^#\/?/, ''),
        bagian = h.split('?'),
        id = bagian[0] || '',
        q = {};
    if (bagian[1]) {
      bagian[1].split('&').forEach(function (p) {
        var kv = p.split('=');
        if (kv[0]) q[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || '');
      });
    }
    return { id: id, q: q };
  },

  pergi: function (id, q) {
    var s = '#/' + id;
    if (q && Object.keys(q).length) {
      s += '?' + Object.keys(q).map(function (k) {
        return encodeURIComponent(k) + '=' + encodeURIComponent(q[k]);
      }).join('&');
    }
    if (location.hash === s) this.tampilkan();
    else location.hash = s;
  },

  ganti: function (id, q) {
    var s = '#/' + id;
    if (q && Object.keys(q).length) {
      s += '?' + Object.keys(q).map(function (k) {
        return encodeURIComponent(k) + '=' + encodeURIComponent(q[k]);
      }).join('&');
    }
    history.replaceState(null, '', s);
    this.tampilkan();
  },

  /** Gambar ulang halaman saat ini tanpa mengosongkan layar. */
  muatUlang: function () {
    var el = this._wadah && this._wadah.querySelector('.isi-hal');
    if (el) el.style.opacity = '.5';
    this.tampilkan(true);
  },

  /** Dipanggil lapisan data bila revalidasi latar menghasilkan data berbeda. */
  segarkanDiam: debounce(function () {
    Router.tampilkan(true, true);
  }, 140),

  tampilkan: function (tanpaScroll, diam) {
    var r = this.parse(),
        id = r.id || Shell.halamanAwal();

    if (!Halaman[id]) id = Shell.halamanAwal();
    var def = Halaman[id];
    if (!def) return;

    // Penjaga peran: jangan tampilkan halaman yang bukan haknya
    if (def.peran && (!Sesi.me || def.peran.indexOf(Sesi.me.peran) === -1)) {
      return Router.ganti(Shell.halamanAwal());
    }

    var seq = ++this.seq,
        gantiHalaman = this.kini !== id;
    this.kini = id;
    this.q = r.q;

    Shell.gambar(id, def);            // kerangka (sidebar/topbar) digambar dari boot

    var wadah = document.getElementById('isi-utama');
    this._wadah = wadah;
    if (!wadah) return;

    var lama = wadah.querySelector('.isi-hal'),
        baru = document.createElement('div');
    baru.className = 'isi-hal';

    // Skeleton hanya bila render > 90 ms — data dari cache tampil tanpa kedip
    var timerSkel = null;
    if (!diam && (gantiHalaman || !lama)) {
      timerSkel = setTimeout(function () {
        if (Router.seq !== seq) return;
        if (!wadah.querySelector('.isi-hal.siap')) {
          wadah.innerHTML = '';
          var s = document.createElement('div');
          s.className = 'isi-hal';
          s.innerHTML = def.kerangka || skeleton(3, 100);
          wadah.appendChild(s);
        }
      }, 90);
    }

    var ctx = {
      el: baru,
      q: r.q,
      id: id,
      st: (HST[id] = HST[id] || {}),
      basi: function () { return Router.seq !== seq; },
      nanti: function (fn) { setTimeout(function () { if (Router.seq === seq) fn(); }, 0); },
      on: function (sel, ev, fn) {
        baru.addEventListener(ev, function (e) {
          var t = e.target.closest(sel);
          if (t && baru.contains(t)) fn(e, t);
        });
      },
      aksi: function (peta) {
        baru.addEventListener('click', function (e) {
          var t = e.target.closest('[data-aksi]');
          if (!t || !baru.contains(t)) return;
          var f = peta[t.getAttribute('data-aksi')];
          if (f) { e.preventDefault(); f(t, e); }
        });
      },
      pasang: function () {
        if (Router.seq !== seq) return false;
        clearTimeout(timerSkel);
        var posisi = diam ? window.scrollY : 0;
        wadah.innerHTML = '';
        baru.classList.add('siap');
        wadah.appendChild(baru);
        if (diam) window.scrollTo(0, posisi);
        else if (!tanpaScroll) window.scrollTo(0, 0);
        return true;
      }
    };

    var hasil;
    try { hasil = def.render(ctx); }
    catch (e) {
      clearTimeout(timerSkel);
      console.error(e);
      wadah.innerHTML = '<div class="isi-hal">' + galatKotak(e) + '</div>';
      return;
    }

    if (hasil && hasil.catch) {
      hasil.catch(function (e) {
        clearTimeout(timerSkel);
        if (Router.seq !== seq) return;
        console.error(e);
        if (e && e.code === 'AUTH_REQUIRED') return;
        baru.innerHTML = galatKotak(e);
        ctx.pasang();
      });
    }
  }
};

function galatKotak(e) {
  var pesan = (e && e.message) || 'Terjadi kesalahan tak terduga.',
      kode = (e && e.code) || '';
  var saran = '';
  if (kode === 'JARINGAN') saran = 'Periksa koneksi internet, lalu coba muat ulang.';
  if (kode === 'KEDAI_SUSPENDED') saran = 'Hubungi pemilik kedai untuk menyelesaikan pembayaran langganan.';
  if (kode === 'FORBIDDEN') saran = 'Akun Anda tidak memiliki hak untuk halaman ini.';

  return '<div class="spanduk spanduk-bad">' + ikon('alert', 20) +
    '<div class="spanduk-isi"><b>' + esc(pesan) + '</b>' +
    (saran ? '<div class="kecil mt8">' + esc(saran) + '</div>' : '') + '</div>' +
    '<button class="btn btn-kecil btn-kedua" onclick="Router.muatUlang()">Coba Lagi</button></div>';
}

/* ---------- Prefetch berdasarkan niat: kursor / jari / fokus keyboard ---------- */
var _niatTerakhir = {};
['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
  document.addEventListener(ev, function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#/"], [data-pra]');
    if (!a) return;
    var id = a.getAttribute('data-pra') ||
             (a.getAttribute('href') || '').replace(/^#\//, '').split(/[?\/]/)[0];
    var d = Halaman[id];
    if (!d || !d.muat) return;
    if (Date.now() - (_niatTerakhir[id] || 0) < 30000) return;
    _niatTerakhir[id] = Date.now();
    Data.prefetch(d.muat({}), true);     // selisih 100–300 ms sebelum klik
  }, { passive: true });
});

window.addEventListener('hashchange', function () { Router.tampilkan(); });
