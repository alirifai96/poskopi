/* ==========================================================================
   POSKOPI SaaS — api.js
   Klien API + lapisan data SWR + penggabung batch + prefetch
   --------------------------------------------------------------------------
   Aturan yang membuat aplikasi terasa instan:
     · Satu klik ≤ 1 perjalanan jaringan; kembali ke menu = 0
     · Baca pada tik yang sama digabung jadi satu permintaan 'batch'
     · Tampilkan dari cache dulu, segarkan di latar (kecuali setelah menulis)
     · Tulis + baca berikutnya dikirim sebagai satu panggilan lewat _sesudah
   ========================================================================== */

var CFG = window.CONFIG || {};

/* Daftar aksi BACA: boleh diulang otomatis dan boleh digabung dalam batch. */
var BACA = {};
'kedai.info menu.publik menu.foto promo.kartu auth.boot file.lihat \
kasir.antrean kasir.menu kasir.cekPelanggan \
pemilik.dasbor menu.list promo.ambil kasir.akun.list pelanggan.list \
pelanggan.detail laporan.data langganan.saya kedai.profil \
admin.dasbor admin.kedai.list admin.kedai.detail admin.kedai.riwayat \
admin.paket.list admin.verifikasi.antrean admin.audit'
  .split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; });

function ApiError(code, message, fields) {
  this.name = 'ApiError';
  this.code = code || 'SERVER';
  this.message = message || 'Terjadi kesalahan.';
  this.fields = fields || null;
}
ApiError.prototype = Object.create(Error.prototype);

function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }

/* ==========================================================================
   KLIEN API
   ========================================================================== */
var API = {
  token: '',
  putus: false,
  lastMs: 0,
  versiServer: '',

  panggil: function (action, payload, o) {
    o = o || {};
    var self = this,
        req = { action: action, token: this.token, payload: payload || {} };
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();

    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
      if (res.ms != null) self.lastMs = res.ms;
      if (res.v) self.versiServer = res.v;

      if (!res.ok) {
        var er = res.error || {};
        if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir(er.message);
        throw new ApiError(er.code, er.message, er.fields);
      }
      // Setelah aksi TULIS: seluruh cache ditandai basi, hasil _sesudah mengisi cache
      if (!BACA[action] && action !== 'batch') Data.setelahTulis(o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    }, function (err) {
      if (!o.diam) Muat.selesai();
      throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
    });
  },

  _kirim: function (req, o, coba) {
    var self = this,
        ctrl = window.AbortController ? new AbortController() : null,
        batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000),
        bolehUlang = BACA[req.action] || req.action === 'batch';

    return fetch(CFG.GAS_API_URL, {
      method: 'POST',
      // WAJIB text/plain: application/json memicu preflight CORS yang diblokir GAS
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(req),
      redirect: 'follow',
      signal: ctrl ? ctrl.signal : undefined
    })
      .then(function (r) {
        clearTimeout(batas);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text();
      })
      .then(function (t) {
        try { return JSON.parse(t); }
        catch (e) {
          throw new Error('Respons bukan JSON. Periksa URL /exec di js/config.js dan pastikan akses "Anyone".');
        }
      })
      .then(function (res) {
        self.putus = false;
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) {
          return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        }
        return res;
      }, function (err) {
        clearTimeout(batas);
        if (bolehUlang && coba < 2) {
          return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        }
        // Aksi TULIS tidak pernah diulang saat jaringan putus — bisa jadi sudah tersimpan.
        self.putus = true;
        throw new ApiError('JARINGAN',
          err && err.name === 'AbortError'
            ? 'Server tidak merespons (batas waktu 45 detik). Coba lagi.'
            : 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
      });
  },

  /** Ping ringan agar mesin GAS bangun selagi pengguna mengetik. */
  hangatkan: function (lingkup) {
    try {
      var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0;
      if (Date.now() - t < 240000) return;
      sessionStorage.setItem(k, Date.now());
      fetch(CFG.GAS_API_URL + '?w=' + encodeURIComponent(lingkup), { mode: 'no-cors' }).catch(function () {});
    } catch (e) {}
  }
};

/* ==========================================================================
   LAPISAN DATA — SWR + dedupe + epoch + batcher + prefetch
   ========================================================================== */
function hashData(d) {
  var s = JSON.stringify(d), h = 5381;
  for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return h;
}

var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null,
  SEGAR: CFG.SEGAR_MS || 30000,

  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },

  ambil: function (a, p, o) {
    o = o || {};
    var k = this.kunci(a, p),
        e = this.c[k],
        segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;

    if (e && !o.paksa && !e.tulis) {
      if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
      return Promise.resolve(e.d);                    // 0 panggilan menunggu
    }
    return this._jaringan(a, p, k, false);
  },

  _jaringan: function (a, p, k, latar) {
    var self = this, ep = this.epoch;
    if (this.inflight[k]) return this.inflight[k];    // dedupe permintaan identik

    var pr = this._antre(a, p, latar).then(function (d) {
      delete self.inflight[k];
      if (ep !== self.epoch && latar) return d;       // hasil latar dari sebelum TULIS: buang
      var lama = self.c[k], h = hashData(d);
      self.c[k] = { d: d, t: Date.now(), h: h };
      self.simpanSesi();
      if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
      return d;
    }, function (er) {
      delete self.inflight[k];
      if (latar) return null;                         // kegagalan di latar tidak mengganggu layar
      throw er;
    });

    this.inflight[k] = pr;
    return pr;
  },

  /* Semua baca pada tik yang sama → satu permintaan 'batch' */
  _antre: function (a, p, diam) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) {
        self.antre = [];
        setTimeout(function () { self._kirimAntre(); }, 0);
      }
      self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
    });
  },

  _kirimAntre: function () {
    var q = this.antre;
    this.antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10);
      if (paket.length === 1) {
        var j = paket[0];
        API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal);
        continue;
      }
      (function (paket) {
        API.panggil('batch', {
          calls: paket.map(function (j) { return { action: j.a, payload: j.p }; })
        }, { diam: paket.every(function (j) { return j.diam; }) })
          .then(function (hasil) {
            paket.forEach(function (j, i) {
              var r = hasil[i] || {};
              if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
              if (r.ok) j.ok(r.data);
              else {
                var er = r.error || {};
                if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message);
                j.gagal(new ApiError(er.code, er.message, er.fields));
              }
            });
          }, function (er) {
            paket.forEach(function (j) { j.gagal(er); });
          });
      })(paket);
    }
  },

  /** Setelah TULIS: data tidak boleh terlihat basi. */
  setelahTulis: function (minta, hasil) {
    this.epoch++;
    var c = this.c, self = this;
    Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
    (hasil || []).forEach(function (r, i) {
      var q = minta && minta[i];
      if (r && r.ok && q) {
        self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) };
      }
    });
  },

  hapusSemua: function () {
    this.c = {}; this.inflight = {}; this.dipakai = {}; this.epoch++;
    try { sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) {}
  },

  /** Ambil lebih dulu: saat idle (per peran) atau segera (saat kursor mendekat). */
  prefetch: function (daftar, segera) {
    var self = this,
        f = function () {
          (daftar || []).forEach(function (x) {
            var k = self.kunci(x[0], x[1]);
            if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true);
          });
        };
    if (segera) f();
    else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 });
    else setTimeout(f, 900);
  },

  /* F5 tidak memulai dari nol: 30 entri terbaru disimpan per pengguna (per tab) */
  simpanSesi: debounce(function () {
    try {
      var o = {};
      Object.keys(Data.c)
        .sort(function (a, b) { return Data.c[b].t - Data.c[a].t; })
        .slice(0, 30)
        .forEach(function (k) { o[k] = Data.c[k]; });
      sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o));
    } catch (e) {}
  }, 1200),

  pulihkanSesi: function () {
    try {
      var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}');
      Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; });
    } catch (e) {}
  }
};

/* Pintasan: Q = baca (lewat cache & batch), T = tulis (langsung) */
function Q(a, p, o) { return Data.ambil(a, p, o); }
function T(a, p, o) { return API.panggil(a, p, o); }

/* ==========================================================================
   SESI
   ========================================================================== */
/* --------------------------------------------------------------------------
   Penyimpanan sesi
   --------------------------------------------------------------------------
   Sebelumnya token disimpan di sessionStorage, yang DIHAPUS peramban begitu
   tab ditutup — kasir harus masuk lagi setiap kali aplikasi ditutup atau HP
   merestart perambannya di tengah jam sibuk. Sekarang token disimpan di
   localStorage supaya bertahan.

   SUPERADMIN dikecualikan dan tetap di sessionStorage. Akun itu menjangkau
   SEMUA kedai, bukan satu konter, dan tidak dipakai berjam-jam di satu
   perangkat; risiko sesi yang tertinggal terbuka jauh lebih besar daripada
   kerepotan masuk ulang.

   Masa berlaku tetap ditentukan server (sesi_jam, bawaannya 12 jam) dan
   diperpanjang sendiri selama dipakai. Jadi bertahan bukan berarti selamanya:
   kedai yang tutup semalaman tetap akan diminta masuk lagi esok paginya.
   -------------------------------------------------------------------------- */

/** Peran yang sesinya TIDAK ikut disimpan permanen. */
var PERAN_TAK_PERSISTEN = { SUPERADMIN: 1 };

function gudangSesi_(peran) {
  try {
    return PERAN_TAK_PERSISTEN[peran] ? sessionStorage : localStorage;
  } catch (e) { return null; }
}

/** Ambil satu kunci dari kedua gudang; yang permanen diutamakan. */
function bacaSesi_(kunci) {
  try {
    var v = localStorage.getItem(kunci);
    if (v !== null && v !== undefined) return v;
  } catch (e) {}
  try { return sessionStorage.getItem(kunci); } catch (e) { return null; }
}

function hapusSesi_(kunci) {
  try { localStorage.removeItem(kunci); } catch (e) {}
  try { sessionStorage.removeItem(kunci); } catch (e) {}
}

/**
 * Waktu kedaluwarsa token (ms epoch), 0 bila tidak terbaca.
 *
 * Isi token ditandatangani, bukan disandikan, jadi klien boleh membacanya.
 * Dipakai hanya untuk MENOLAK memulihkan sesi yang jelas sudah mati — tanpa
 * ini, aplikasi tergambar penuh lebih dulu lalu terlempar ke halaman masuk,
 * yang terlihat seperti kerusakan. Keabsahannya tetap diputuskan server.
 */
function kedaluwarsaToken_(t) {
  try {
    var b = String(t).split('.')[0].replace(/-/g, '+').replace(/_/g, '/');
    while (b.length % 4) b += '=';
    var p = JSON.parse(atob(b));
    return +p.e || 0;
  } catch (e) { return 0; }
}

var Sesi = {
  uid: 'anon',
  me: null,
  boot: null,

  _gudang: function () {
    return gudangSesi_(this.me && this.me.peran);
  },

  simpanToken: function (t) {
    API.token = t;
    var g = this._gudang();
    try { if (g) g.setItem('tok', t); } catch (e) {}
  },

  simpan: function (token, me) {
    /* Gudang lama dibersihkan dulu: pengguna bisa saja berganti dari akun
       superadmin (sessionStorage) ke kasir (localStorage) di perangkat yang
       sama, dan sisa kunci di gudang yang salah akan terbaca lebih dulu saat
       pemulihan berikutnya. */
    hapusSesi_('tok');
    hapusSesi_('me');
    this.me = me;
    this.uid = me.id;
    API.token = token;
    var g = this._gudang();
    try {
      if (g) {
        g.setItem('tok', token);
        g.setItem('me', JSON.stringify(me));
      }
    } catch (e) {}
  },

  pulihkan: function () {
    try {
      var t = bacaSesi_('tok'),
          m = bacaSesi_('me');
      if (!t || !m) return false;

      var exp = kedaluwarsaToken_(t);
      if (exp && Date.now() >= exp) { this.hapus(); return false; }

      API.token = t;
      this.me = JSON.parse(m);
      this.uid = this.me.id;
      return true;
    } catch (e) { return false; }
  },

  terapkanBoot: function (b) {
    this.boot = b;
    if (b && b.me) { this.me = b.me; this.uid = b.me.id; }
    var g = this._gudang();
    try { if (g) g.setItem('boot_' + this.uid, JSON.stringify(b)); } catch (e) {}
  },

  bootTersimpan: function () {
    try { return JSON.parse(bacaSesi_('boot_' + this.uid) || 'null'); }
    catch (e) { return null; }
  },

  hapus: function () {
    Data.hapusSemua();
    hapusSesi_('tok');
    hapusSesi_('me');
    hapusSesi_('boot_' + this.uid);
    API.token = ''; this.me = null; this.boot = null; this.uid = 'anon';
  },

  /**
   * Samakan keadaan antartab.
   *
   * localStorage dipakai bersama semua tab, jadi keluar di satu tab harus
   * mengeluarkan tab lain juga — kalau tidak, tab yang masih terbuka tetap
   * memegang token di memori dan terus bisa bertransaksi setelah kasir
   * mengira sudah keluar.
   */
  pantauTabLain: function () {
    var self = this;
    window.addEventListener('storage', function (e) {
      if (e.key !== 'tok' || e.storageArea !== localStorage) return;
      if (!e.newValue && self.me) {
        self.hapus();
        location.hash = '#/masuk';
        location.reload();
      } else if (e.newValue && self.me && e.newValue !== API.token) {
        location.reload();          // tab lain masuk sebagai pengguna berbeda
      }
    });
  },

  berakhir: function (pesan) {
    if (this._sedangBerakhir) return;
    // Pengunjung halaman pelanggan memang tidak punya sesi. Kalau sebuah aksi
    // publik menolak karena alasan apa pun, mereka TIDAK boleh dilempar ke
    // halaman masuk — di situ tidak ada yang bisa mereka lakukan.
    if (!API.token && !this.me) return;
    this._sedangBerakhir = true;
    this.hapus();
    toast(pesan || 'Sesi berakhir. Silakan masuk kembali.', 'wait');
    setTimeout(function () {
      Sesi._sedangBerakhir = false;
      // Kalau alamatnya membawa slug kedai, kembalikan ke menu pelanggan —
      // bukan halaman masuk yang tidak ada gunanya bagi pembeli.
      location.hash = (typeof SLUG !== 'undefined' && SLUG) ? '#/menu' : '#/masuk';
      location.reload();
    }, 900);
  }
};
