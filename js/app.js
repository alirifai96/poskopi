/* ==========================================================================
   ALORA SaaS — app.js
   Kerangka aplikasi, halaman masuk, dan proses boot.
   --------------------------------------------------------------------------
   Dua wajah dalam satu aplikasi:
     · Mode publik  — ?kedai=<slug> di URL, tanpa akun
     · Mode panel   — kasir, pemilik, super admin (sidebar + topbar)
   ========================================================================== */

/* ==========================================================================
   KERANGKA
   ========================================================================== */
function keluarAplikasi() {
  konfirmasi({ judul: 'Keluar dari aplikasi?', ya: 'Keluar' }).then(function (ok) {
    if (!ok) return;
    Sesi.hapus();
    location.hash = '#/masuk';
    location.reload();
  });
}

var Shell = {
  modeKini: '',

  halamanAwal: function () {
    if (Sesi.me) {
      if (Sesi.me.peran === 'KASIR') return 'antrean';
      if (Sesi.me.peran === 'OWNER') return 'dasbor';
      if (Sesi.me.peran === 'SUPERADMIN') return 'sysdasbor';
    }
    return SLUG ? 'menu' : 'masuk';
  },

  gambar: function (id, def) {
    var akar = document.getElementById('akar'),
        mode = (def && def.publik) || !Sesi.me ? 'publik' : 'panel';

    if (this.modeKini === mode && document.getElementById('isi-utama')) {
      if (mode === 'panel') this.tandaiAktif(id);
      return;
    }
    this.modeKini = mode;

    if (mode === 'publik') {
      akar.className = 'akar';
      akar.innerHTML = '<div id="isi-utama"></div>';
      return;
    }
    this.gambarPanel(id);
  },

  gambarPanel: function (id) {
    var akar = document.getElementById('akar'),
        b = Sesi.boot || { menu: [], badge: {}, me: Sesi.me || {} },
        me = b.me || Sesi.me,
        judulPeran = { KASIR: 'Panel Kasir', OWNER: 'Panel Pemilik', SUPERADMIN: 'Super Admin' }[me.peran] || '',
        namaKedai = b.kedai ? b.kedai.nama : judulPeran;

    // Warna aksen milik kedai hanya berlaku di halaman pelanggan
    document.documentElement.style.setProperty('--aksen', '#C2663C');

    akar.className = 'akar kerangka';
    akar.innerHTML =
      '<aside class="sisi">' +
        '<div class="sisi-logo"><div class="nm">' +
          '<img class="sisi-tanda" src="logo-tanda.png" width="26" height="26" alt="">' +
          '<span>ALORA</span></div>' +
          '<div class="sub">' + esc(namaKedai) + '</div></div>' +
        '<nav class="sisi-nav" id="nav-sisi">' + this.itemNav(b) + '</nav>' +
        '<div class="sisi-kaki">' +
          '<div class="sisi-user"><div class="avatar">' + esc(String(me.nama || '?').charAt(0).toUpperCase()) + '</div>' +
            '<div style="flex:1;min-width:0"><div class="nm">' + esc(me.nama) + '</div>' +
            '<div class="rl">' + esc(judulPeran) + '</div></div></div>' +
          '<button class="keluar-btn" id="btn-keluar">' + ikon('logout', 18) + ' Keluar</button>' +
        '</div>' +
      '</aside>' +
      '<div class="utama">' +
        '<header class="atas">' +
          '<h2 id="judul-hal">' + esc((Halaman[id] && Halaman[id].judul) || '') + '</h2>' +
          '<div class="atas-kanan">' +
            '<span class="pil pil-tgl">' + ikon('calendar', 14) + tgl(hariIniStr()) + '</span>' +
            // Hanya tampil di HP: sidebar (berisi tombol Keluar dan menu
            // selengkapnya) disembunyikan di layar kecil.
            '<button class="btn-akun" id="btn-akun" aria-label="Akun dan menu lainnya">' +
              esc(String(me.nama || '?').charAt(0).toUpperCase()) + '</button>' +
          '</div>' +
        '</header>' +
        spandukStatusAtas(b) +
        '<main class="isi" id="isi-utama"></main>' +
      '</div>' +
      '<nav class="tab-bawah" id="tab-bawah">' + this.itemTab(b) + '</nav>';

    akar.querySelector('#btn-keluar').addEventListener('click', keluarAplikasi);
    akar.querySelector('#btn-akun').addEventListener('click', function () {
      Shell.menuAkun(Sesi.boot || b, me, judulPeran);
    });

    this.tandaiAktif(id);
  },

  /** Menu akun untuk layar HP: seluruh menu peran + tombol Keluar.
      Tab bawah hanya memuat 5 menu pertama, jadi tanpa ini menu selebihnya
      dan tombol Keluar tidak bisa dijangkau sama sekali dari HP. */
  menuAkun: function (b, me, judulPeran) {
    var daftar = (b.menu || []).map(function (m) {
      var n = b.badge && b.badge[m.id];
      return '<a class="akun-item" href="#/' + esc(m.id) + '" data-tutup>' +
        ikon(m.ikon, 20) + '<span class="teks">' + esc(m.label) + '</span>' +
        (n ? '<span class="nav-lencana">' + n + '</span>' : '') + '</a>';
    }).join('');

    Modal.buka({
      judul: 'Akun & Menu',
      isi: '<div class="akun-kepala">' +
          '<div class="avatar">' + esc(String(me.nama || '?').charAt(0).toUpperCase()) + '</div>' +
          '<div style="flex:1;min-width:0"><div class="nm">' + esc(me.nama) + '</div>' +
          '<div class="rl">' + esc(judulPeran) +
            (b.kedai ? ' · ' + esc(b.kedai.nama) : '') + '</div></div></div>' +
        '<div class="akun-daftar">' + daftar + '</div>',
      kaki: '<button class="btn btn-kedua" data-tutup>Tutup</button>' +
            '<button class="btn btn-bahaya" id="akun-keluar">' + ikon('logout', 16) + ' Keluar</button>',
      setelah: function (lap) {
        lap.querySelector('#akun-keluar').addEventListener('click', function () {
          Modal.tutup();
          keluarAplikasi();
        });
      }
    });
  },

  itemNav: function (b) {
    return (b.menu || []).map(function (m) {
      var n = b.badge && b.badge[m.id];
      return '<a class="nav-item" href="#/' + esc(m.id) + '" data-nav="' + esc(m.id) + '">' +
        ikon(m.ikon, 20) + '<span class="teks">' + esc(m.label) + '</span>' +
        (n ? '<span class="nav-lencana">' + n + '</span>' : '') + '</a>';
    }).join('');
  },

  itemTab: function (b) {
    return (b.menu || []).slice(0, 5).map(function (m) {
      return '<a class="tb" href="#/' + esc(m.id) + '" data-tab="' + esc(m.id) + '">' +
        ikon(m.ikon, 20) + '<span>' + esc(m.label.split(' ')[0]) + '</span></a>';
    }).join('');
  },

  tandaiAktif: function (id) {
    var judul = document.getElementById('judul-hal');
    if (judul && Halaman[id]) judul.textContent = Halaman[id].judul || '';
    Array.prototype.forEach.call(document.querySelectorAll('[data-nav]'), function (a) {
      a.classList.toggle('aktif', a.getAttribute('data-nav') === id);
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-tab]'), function (a) {
      a.classList.toggle('aktif', a.getAttribute('data-tab') === id);
    });
    document.title = ((Halaman[id] && Halaman[id].judul) || 'ALORA') + ' — ALORA';
  },

  /** Gambar ulang menu setelah boot berubah (badge/langganan). */
  perbaruiMenu: function () {
    var b = Sesi.boot;
    if (!b) return;
    var nav = document.getElementById('nav-sisi'),
        tab = document.getElementById('tab-bawah');
    if (nav) nav.innerHTML = this.itemNav(b);
    if (tab) tab.innerHTML = this.itemTab(b);
    this.tandaiAktif(Router.kini);
  }
};

/* ==========================================================================
   HALAMAN MASUK
   ========================================================================== */
Router.daftar('masuk', {
  judul: 'Masuk',
  publik: true,

  render: function (ctx) {
    var mode = ctx.st.mode || (SLUG ? 'kasir' : 'email');

    ctx.el.className = 'isi-hal masuk-layar';
    ctx.el.innerHTML = '<div class="masuk-kartu">' +
      '<img class="masuk-logo" src="logo-alora.png" width="96" height="96" alt="ALORA" decoding="async">' +
      '<div class="masuk-sub">' + (mode === 'kasir' ? 'Panel Kasir' : 'Panel Pengelola') + '</div>' +
      '<div id="galat-masuk"></div>' +

      (mode === 'kasir'
        ? '<div class="grup"><label class="label" for="l-kode">Kode Kedai</label>' +
            '<input class="input mono" id="l-kode" placeholder="KD-001" autocapitalize="characters"></div>' +
          '<div class="grup"><label class="label" for="l-user">Nama Pengguna</label>' +
            '<input class="input mono" id="l-user" autocapitalize="none" autocomplete="username"></div>' +
          '<div class="grup"><label class="label" for="l-pin">PIN</label>' +
            kolomSandi('l-pin', 'class="input mono" inputmode="numeric" autocomplete="current-password"') + '</div>'
        : '<div class="grup"><label class="label" for="l-email">Email</label>' +
            '<input class="input" id="l-email" type="email" autocomplete="username" placeholder="nama@kedai.com"></div>' +
          '<div class="grup"><label class="label" for="l-sandi">Kata Sandi</label>' +
            kolomSandi('l-sandi', 'class="input" autocomplete="current-password"') + '</div>') +

      '<button class="btn btn-utama btn-penuh btn-besar" id="l-masuk">Masuk</button>' +

      (SLUG ? '' : '<div class="tengah mt16 kecil">Belum punya kedai? ' +
        '<a href="#/daftar" class="tautan tebal">Coba gratis 30 hari</a></div>') +

      '<div class="tengah mt24 kecil redup-tx">' +
        (mode === 'kasir'
          ? 'Lupa PIN? Hubungi pemilik kedai.<br><a href="#" data-mode="email">Masuk sebagai pemilik / admin</a>'
          : 'Kasir masuk dengan kode kedai dan PIN.<br><a href="#" data-mode="kasir">Masuk sebagai kasir</a>') +
      '</div>' +

      (SLUG ? '<div class="tengah mt16"><a class="kecil" href="#/menu">← Kembali ke halaman pesanan</a></div>' : '') +
      '</div>';

    ctx.on('[data-mode]', 'click', function (e, t) {
      e.preventDefault();
      ctx.st.mode = t.getAttribute('data-mode');
      Router.tampilkan(true, true);
    });

    function masuk() {
      var btn = ctx.el.querySelector('#l-masuk'),
          galat = ctx.el.querySelector('#galat-masuk'),
          data;

      if (mode === 'kasir') {
        data = {
          mode: 'kasir',
          kode_kedai: ctx.el.querySelector('#l-kode').value.trim(),
          username: ctx.el.querySelector('#l-user').value.trim(),
          pin: ctx.el.querySelector('#l-pin').value
        };
        if (!data.kode_kedai || !data.username || !data.pin) {
          galat.innerHTML = kotakGalatMasuk('Lengkapi semua kolom.');
          return;
        }
      } else {
        data = {
          mode: 'email',
          email: ctx.el.querySelector('#l-email').value.trim(),
          sandi: ctx.el.querySelector('#l-sandi').value
        };
        if (!data.email || !data.sandi) {
          galat.innerHTML = kotakGalatMasuk('Email dan kata sandi wajib diisi.');
          return;
        }
      }

      btn.disabled = true;
      btn.innerHTML = '<span class="putar" style="width:18px;height:18px;border-width:2px"></span> Memeriksa…';
      galat.innerHTML = '';

      // Satu panggilan untuk login + boot + data halaman pertama
      Data.hapusSemua();
      T('auth.login', data, { lengkap: true, sesudah: [['auth.boot', {}]] })
        .then(function (res) {
          Sesi.simpan(res.data.token, res.data.me);
          var boot = res.sesudah && res.sesudah[0];

          // Modul panel diunduh berbarengan dengan proses masuk, bukan sesudahnya
          var modul = Modul.siapkan(res.data.me.peran);

          if (boot && boot.ok) {
            return modul.then(function () {
              Sesi.terapkanBoot(boot.data);
              Shell.modeKini = '';
              Router.pergi(Shell.halamanAwal());
              prefetchPeran();
            });
          }
          return Promise.all([T('auth.boot', {}), modul]).then(function (h) {
            Sesi.terapkanBoot(h[0]);
            Shell.modeKini = '';
            Router.pergi(Shell.halamanAwal());
            prefetchPeran();
          });
        })
        .catch(function (er) {
          btn.disabled = false;
          btn.textContent = 'Masuk';
          galat.innerHTML = kotakGalatMasuk(er.message);
          var f = ctx.el.querySelector(mode === 'kasir' ? '#l-pin' : '#l-sandi');
          if (f) { f.value = ''; f.focus(); }
        });
    }

    ctx.on('#l-masuk', 'click', masuk);
    ctx.on('.input', 'keydown', function (e) { if (e.key === 'Enter') masuk(); });

    ctx.pasang();
    API.hangatkan('masuk');          // bangunkan mesin GAS selagi pengguna mengetik
  }
});

Router.daftar('daftar', {
  judul: 'Coba Gratis',
  publik: true,

  render: function (ctx) {
    ctx.el.className = 'isi-hal masuk-layar';
    ctx.el.innerHTML = '<div class="masuk-kartu">' +
      '<img class="masuk-logo" src="logo-alora.png" width="96" height="96" alt="ALORA" decoding="async">' +
      '<div class="masuk-sub">Coba Gratis 30 Hari</div>' +
      '<div id="galat-daftar"></div>' +

      '<div class="grup"><label class="label" for="d-kedai">Nama Kedai</label>' +
        '<input class="input" id="d-kedai" maxlength="60" placeholder="Kopi Senja" autocomplete="organization"></div>' +
      '<div class="grup"><label class="label" for="d-nama">Nama Anda</label>' +
        '<input class="input" id="d-nama" maxlength="60" placeholder="Nama pemilik" autocomplete="name"></div>' +
      '<div class="grup"><label class="label" for="d-kontak">Nomor HP atau Email</label>' +
        '<input class="input" id="d-kontak" placeholder="0812xxxxxxx" autocomplete="username">' +
        '<div class="bantuan">Dipakai untuk masuk. Tidak ada kode OTP.</div></div>' +
      '<div class="grup"><label class="label" for="d-sandi">Kata Sandi</label>' +
        kolomSandi('d-sandi', 'class="input" autocomplete="new-password"') +
        '<div class="bantuan">Minimal 8 karakter.</div></div>' +

      '<button class="btn btn-utama btn-penuh btn-besar" id="d-kirim">Mulai Coba Gratis</button>' +
      '<div class="bantuan mt16">Tanpa kartu kredit. Setelah 30 hari, data tetap bisa dilihat ' +
      'dan transaksi dibuka lagi begitu pembayaran dikonfirmasi.</div>' +
      '<div class="tengah mt24 kecil redup-tx">Sudah punya kedai? ' +
        '<a href="#/masuk" class="tautan">Masuk di sini</a></div>' +
      '</div>';

    function kirim() {
      var btn = ctx.el.querySelector('#d-kirim'),
          galat = ctx.el.querySelector('#galat-daftar');
      galat.innerHTML = '';
      btn.disabled = true;
      btn.textContent = 'Menyiapkan kedai\u2026';

      T('daftar.kedai', {
        nama_kedai: ctx.el.querySelector('#d-kedai').value.trim(),
        nama_pemilik: ctx.el.querySelector('#d-nama').value.trim(),
        kontak: ctx.el.querySelector('#d-kontak').value.trim(),
        sandi: ctx.el.querySelector('#d-sandi').value
      }).then(function (res) {
        /* Pendaftaran langsung mengembalikan token, jadi tidak perlu masuk
           ulang — satu langkah lagi adalah satu langkah lagi yang bisa gagal
           tepat setelah orang menyerahkan datanya. */
        Sesi.simpan(res.token, res.me);
        return Modul.siapkan(res.me.peran).then(function () {
          return T('auth.boot', {});
        }).then(function (boot) {
          Sesi.terapkanBoot(boot);
          Shell.modeKini = '';
          Router.pergi(Shell.halamanAwal());
          toast('Selamat datang! Masa coba sampai ' + res.trial_sampai + '.', 'ok');
        });
      }).catch(function (er) {
        btn.disabled = false;
        btn.textContent = 'Mulai Coba Gratis';
        galat.innerHTML = kotakGalatMasuk(er.message);
      });
    }

    ctx.on('#d-kirim', 'click', kirim);
    ctx.on('.input', 'keydown', function (e) { if (e.key === 'Enter') kirim(); });
    ctx.pasang();
    API.hangatkan('masuk');
  }
});

/**
 * Spanduk status langganan di atas isi halaman.
 *
 * Ditampilkan hanya saat ada yang perlu diketahui: masa coba berjalan, jatuh
 * tempo sudah dekat, atau kedai sudah terkunci. Spanduk permanen yang selalu
 * ada akan berhenti dibaca orang justru sebelum hari ia penting.
 */
function spandukStatusAtas(b) {
  var lg = b && b.langganan;
  if (!lg || !b.me || b.me.peran === 'SUPERADMIN') return '';

  var pemilik = b.me.peran === 'OWNER',
      ajakan = pemilik
        ? '<a class="btn btn-utama btn-kecil" href="#/langganan">Berlangganan</a>'
        : '';

  if (lg.terkunci) {
    return '<div class="lg-spanduk lg-terkunci">' + ikon('alert', 18) +
      '<span class="isi-tx"><b>Masa aktif berakhir' +
      (lg.jatuh_tempo ? ' ' + tgl(lg.jatuh_tempo) : '') + '.</b> ' +
      'Data lama tetap bisa dilihat, transaksi baru dibuka lagi setelah pembayaran dikonfirmasi.' +
      (pemilik ? '' : ' Hubungi pemilik kedai.') + '</span>' + ajakan + '</div>';
  }

  if (lg.trial) {
    var sisa = lg.sisa_hari;
    return '<div class="lg-spanduk ' + (sisa <= 7 ? 'lg-dekat' : 'lg-trial') + '">' +
      ikon('info', 18) + '<span class="isi-tx">' +
      (sisa <= 0 ? '<b>Masa coba berakhir hari ini.</b>'
                 : 'Masa coba gratis — <b>sisa ' + sisa + ' hari</b>, sampai ' + tgl(lg.jatuh_tempo) + '.') +
      '</span>' + ajakan + '</div>';
  }

  if (lg.peringatan && lg.sisa_hari <= 7) {
    return '<div class="lg-spanduk lg-dekat">' + ikon('info', 18) +
      '<span class="isi-tx">Langganan berakhir ' + tgl(lg.jatuh_tempo) +
      ' — <b>sisa ' + lg.sisa_hari + ' hari</b>.</span>' + ajakan + '</div>';
  }
  return '';
}

function kotakGalatMasuk(pesan) {
  return '<div class="spanduk spanduk-bad" style="margin-bottom:16px">' + ikon('alert', 18) +
    '<div class="spanduk-isi">' + esc(pesan) + '</div></div>';
}

/* ==========================================================================
   MODUL HALAMAN — dimuat sesuai peran, bukan sekaligus di awal
   --------------------------------------------------------------------------
   Pelanggan di ponsel hanya mengunduh inti + halaman pelanggan. Kode panel
   kasir, pemilik, dan super admin baru diambil setelah seseorang masuk.
   ========================================================================== */
var Modul = {
  janji: {},

  muat: function (nama) {
    if (this.janji[nama]) return this.janji[nama];
    this.janji[nama] = new Promise(function (ok, gagal) {
      var s = document.createElement('script');
      s.src = 'js/halaman-' + nama + '.js?v=' + (CFG.VERSI || '1');
      s.defer = true;
      s.onload = function () { ok(); };
      s.onerror = function () {
        delete Modul.janji[nama];
        gagal(new ApiError('JARINGAN', 'Gagal memuat modul "' + nama + '". Periksa koneksi, lalu muat ulang halaman.'));
      };
      document.head.appendChild(s);
    });
    return this.janji[nama];
  },

  /** Modul yang dibutuhkan tiap peran. */
  untukPeran: function (peran) {
    if (peran === 'KASIR') return ['kasir'];
    if (peran === 'OWNER') return ['pemilik', 'kasir'];   // pemilik boleh membuka panel kasir
    if (peran === 'SUPERADMIN') return ['admin'];
    return [];
  },

  siapkan: function (peran) {
    return Promise.all(this.untukPeran(peran).map(function (n) { return Modul.muat(n); }));
  },

  /** Ambil lebih dulu saat idle, supaya perpindahan peran terasa instan. */
  prefetch: function (peran) {
    var daftar = this.untukPeran(peran);
    var f = function () { daftar.forEach(function (n) { Modul.muat(n).catch(function () {}); }); };
    if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 3000 });
    else setTimeout(f, 1200);
  }
};

function gagalModul(er) {
  var s = document.getElementById('splash');
  if (s) s.remove();
  document.getElementById('akar').innerHTML =
    '<div class="masuk-layar"><div class="masuk-kartu">' +
      '<img class="masuk-logo" src="logo-alora.png" width="96" height="96" alt="ALORA" decoding="async">' +
      '<div class="spanduk spanduk-bad mt16">' + ikon('alert', 20) +
        '<div class="spanduk-isi">' + esc((er && er.message) || 'Gagal memuat aplikasi.') + '</div></div>' +
      '<button class="btn btn-utama btn-penuh mt16" onclick="location.reload()">Muat Ulang</button>' +
    '</div></div>';
}

/* ==========================================================================
   PREFETCH PER PERAN — saat idle, setelah kerangka terpasang
   ========================================================================== */
function prefetchPeran() {
  var b = Sesi.boot;
  if (!b || !b.menu) return;
  var daftar = b.menu.slice(0, 4).reduce(function (a, m) {
    var d = Halaman[m.id];
    return d && d.muat ? a.concat(d.muat({})) : a;
  }, []);
  Data.prefetch(daftar);
}

/* ==========================================================================
   BOOT
   ========================================================================== */
(function mulai() {

  // 1. Baca slug kedai dari URL (satu-satunya parameter yang dibaca)
  var sp = new URLSearchParams(location.search);
  SLUG = (sp.get('kedai') || '').toLowerCase().replace(/[^a-z0-9-]/g, '');

  // 2. Periksa konfigurasi
  if (!CFG.GAS_API_URL || CFG.GAS_API_URL.indexOf('GANTI_DENGAN') >= 0) {
    document.getElementById('splash').classList.add('pergi');
    document.getElementById('akar').innerHTML =
      '<div class="masuk-layar"><div class="masuk-kartu">' +
        '<img class="masuk-logo" src="logo-alora.png" width="96" height="96" alt="ALORA" decoding="async">' +
        '<div class="spanduk spanduk-bad mt16">' + ikon('alert', 20) +
          '<div class="spanduk-isi"><b>Alamat API belum diisi.</b><br>' +
          'Buka berkas <code>js/config.js</code>, isi <code>GAS_API_URL</code> dengan URL ' +
          '<code>/exec</code> dari Apps Script, lalu unggah ulang.</div></div>' +
      '</div></div>';
    return;
  }

  function selesaiSplash() {
    var s = document.getElementById('splash');
    if (s) { s.classList.add('pergi'); setTimeout(function () { s.remove(); }, 300); }
  }

  // Peramban mengunci audio sampai ada interaksi; konteksnya dibuka di
  // sentuhan pertama agar lonceng pesanan baru siap saat dibutuhkan.
  Lonceng.siapkan();

  var adaSesi = Sesi.pulihkan();
  Sesi.pantauTabLain();        // keluar di satu tab = keluar di semua tab

  // 3a. Ada sesi: gambar dari boot tersimpan — 0 panggilan menunggu
  if (adaSesi) {
    var bootLama = Sesi.bootTersimpan();
    if (bootLama) {
      Sesi.terapkanBoot(bootLama);
      Data.pulihkanSesi();

      // Modul panel biasanya sudah ada di cache peramban, jadi ini nyaris seketika.
      Modul.siapkan(Sesi.me.peran).then(function () {
        Router.tampilkan();          // digambar dari boot tersimpan: 0 panggilan menunggu
        selesaiSplash();

        API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
          if (hashData(b) !== hashData(bootLama)) {
            Sesi.terapkanBoot(b);
            Shell.perbaruiMenu();
            Router.segarkanDiam();
          }
          prefetchPeran();
        }).catch(function (er) {
          if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message);
        });
      }).catch(gagalModul);
      return;
    }

    // Sesi ada tapi boot belum tersimpan: ambil boot dan modul berbarengan
    Promise.all([T('auth.boot', {}), Modul.siapkan(Sesi.me.peran)]).then(function (h) {
      Sesi.terapkanBoot(h[0]);
      Shell.modeKini = '';
      Router.tampilkan();
      selesaiSplash();
      prefetchPeran();
    }).catch(function (er) {
      Sesi.hapus();
      selesaiSplash();
      location.hash = SLUG ? '#/menu' : '#/masuk';
      Router.tampilkan();
      if (er.code !== 'AUTH_REQUIRED') toast(er.message, 'bad');
    });
    return;
  }

  // 3b. Tanpa sesi: mode publik bila ada slug, selain itu halaman masuk
  if (!location.hash) location.hash = SLUG ? '#/menu' : '#/masuk';
  Router.tampilkan();
  selesaiSplash();
  if (SLUG) API.hangatkan('publik');

  // Halaman masuk tanpa slug hampir selalu dipakai pemilik/admin —
  // ambil modulnya saat idle supaya setelah login tidak ada jeda sama sekali.
  if (!SLUG) Modul.prefetch('OWNER');
})();

/* ==========================================================================
   PASANG APLIKASI (Add to Home Screen)
   --------------------------------------------------------------------------
   Peramban hanya menawarkan pemasangan lewat menu yang terkubur, dan hampir
   tidak ada yang menemukannya sendiri. beforeinstallprompt memberi halaman
   kesempatan menawarkannya di tempat yang terlihat.

   Tombolnya TIDAK pernah dibuat sendiri tanpa peristiwa itu: peramban yang
   tidak mendukungnya (Safari/iOS) atau aplikasi yang sudah terpasang tidak
   akan pernah memunculkannya, jadi tidak ada tombol yang menjanjikan sesuatu
   lalu diam saat ditekan.
   ========================================================================== */
(function () {
  var KUNCI_TOLAK = 'pasang_ditutup';
  var tawaran = null;

  function sudahTerpasang() {
    try {
      return window.matchMedia('(display-mode: standalone)').matches ||
             window.navigator.standalone === true;
    } catch (e) { return false; }
  }

  function pernahDitutup() {
    try { return localStorage.getItem(KUNCI_TOLAK) === '1'; } catch (e) { return false; }
  }

  function buang() {
    var el = document.getElementById('bar-pasang');
    if (el) el.remove();
  }

  function tampilkan() {
    if (!tawaran || sudahTerpasang() || pernahDitutup() || document.getElementById('bar-pasang')) return;

    var bar = document.createElement('div');
    bar.id = 'bar-pasang';
    bar.className = 'bar-pasang';
    bar.innerHTML =
      // Versi bertile, bukan logo-tanda.png: mark putihnya tidak terlihat
      // sama sekali di atas bar berlatar putih.
      '<img src="favicon.png" width="30" height="30" alt="">' +
      '<div class="bar-pasang-teks">' +
        '<div class="tebal kecil">Pasang ALORA</div>' +
        '<div class="kecil redup-tx">Buka dari layar beranda, tanpa peramban.</div>' +
      '</div>' +
      '<button class="btn btn-utama btn-kecil" data-pasang>Pasang</button>' +
      '<button class="tutup-btn" data-tolak aria-label="Nanti saja">&times;</button>';
    document.body.appendChild(bar);

    bar.addEventListener('click', function (e) {
      if (e.target.closest('[data-tolak]')) {
        // Diingat supaya tidak ditawarkan lagi tiap kali aplikasi dibuka.
        try { localStorage.setItem(KUNCI_TOLAK, '1'); } catch (x) {}
        buang();
        return;
      }
      if (!e.target.closest('[data-pasang]') || !tawaran) return;

      buang();
      tawaran.prompt();
      tawaran.userChoice.then(function () { tawaran = null; });
    });
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    // Dicegah supaya peramban tidak memunculkan tawarannya sendiri di tempat
    // yang tidak bisa diatur; tawarannya disimpan untuk dipakai tombol ini.
    e.preventDefault();
    tawaran = e;
    tampilkan();
  });

  window.addEventListener('appinstalled', function () {
    tawaran = null;
    buang();
  });
})();

/* ==========================================================================
   SERVICE WORKER — aset statis disimpan agar kunjungan ulang terbuka seketika
   API Apps Script tidak pernah ikut di-cache (lihat sw.js).
   ========================================================================== */
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').catch(function () {
      // Tanpa service worker aplikasi tetap berjalan normal, hanya tidak secepat itu.
    });
  });
}

/* ---------- Jaga koneksi: beri tahu saat jaringan kembali ---------- */
window.addEventListener('online', function () {
  if (API.putus) {
    API.putus = false;
    toast('Koneksi kembali tersambung.', 'ok', { label: 'Muat ulang', fn: function () { Router.muatUlang(); } });
  }
});
window.addEventListener('offline', function () {
  toast('Koneksi terputus. Perubahan tidak dapat disimpan sampai tersambung lagi.', 'wait');
});
