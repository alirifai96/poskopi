/* ==========================================================================
   POSKOPI SaaS — halaman-pelanggan.js
   Portal pelanggan: tanpa akun, mobile-first, dikenali lewat nomor HP.
   ========================================================================== */

var SLUG = '';   // diisi app.js dari ?kedai=...

/* ---------- Keranjang (disimpan per kedai, bertahan bila tab tertutup) ---------- */
var Keranjang = {
  d: { items: [], no_hp: '' },

  muat: function () {
    try {
      var s = sessionStorage.getItem('krj_' + SLUG);
      if (s) this.d = JSON.parse(s);
    } catch (e) {}
    if (!this.d.items) this.d.items = [];
    return this.d;
  },
  simpan: function () {
    try { sessionStorage.setItem('krj_' + SLUG, JSON.stringify(this.d)); } catch (e) {}
  },
  kosongkan: function () {
    this.d = { items: [], no_hp: this.d.no_hp };
    this.simpan();
  },
  tambah: function (m) {
    var ada = this.d.items.filter(function (i) { return i.menu_id === m.id; })[0];
    if (ada) ada.jumlah++;
    else this.d.items.push({ menu_id: m.id, nama: m.nama, harga: m.harga, jumlah: 1, catatan: '' });
    this.simpan();
  },
  ubah: function (menuId, delta) {
    var i = this.d.items.filter(function (x) { return x.menu_id === menuId; })[0];
    if (!i) return;
    i.jumlah += delta;
    if (i.jumlah <= 0) {
      this.d.items = this.d.items.filter(function (x) { return x.menu_id !== menuId; });
    }
    this.simpan();
  },
  buang: function (menuId) {
    this.d.items = this.d.items.filter(function (x) { return x.menu_id !== menuId; });
    this.simpan();
  },
  jumlah: function () {
    return this.d.items.reduce(function (s, i) { return s + i.jumlah; }, 0);
  },
  subtotal: function () {
    return this.d.items.reduce(function (s, i) { return s + i.harga * i.jumlah; }, 0);
  }
};

/* ---------- Kerangka halaman pelanggan ---------- */
function kepalaKedai(info) {
  return '<div class="plg-kepala">' +
      '<div class="plg-logo">' + (info.logo
        ? '<img src="" data-foto="' + esc(info.logo) + '" alt="" style="width:46px;height:46px;border-radius:50%;object-fit:cover">'
        : ikon('coffee', 22)) + '</div>' +
      '<div style="flex:1;min-width:0">' +
        '<div class="plg-nama">' + esc(info.nama) + '</div>' +
      '</div>' +
      lencana(info.menerima_pesanan ? 'AKTIF' : 'DITANGGUHKAN', info.menerima_pesanan ? 'Buka' : 'Tutup') +
    '</div>' +
    '<div class="plg-strip">' +
      (info.alamat ? '<span>' + ikon('pin', 14) + esc(info.alamat) + '</span>' : '') +
      (info.jam_buka ? '<span>' + ikon('clock', 14) + 'Buka ' + esc(info.jam_buka) + '</span>' : '') +
    '</div>';
}

function barKeranjang() {
  var n = Keranjang.jumlah();
  if (!n) return '';
  return '<div class="bar-keranjang">' +
      '<div class="ki"><div class="jml">' + n + ' item</div>' +
      '<div class="tot">' + rp(Keranjang.subtotal()) + '</div></div>' +
      '<a class="btn btn-utama" href="#/keranjang">Lihat Keranjang</a>' +
    '</div>';
}

/** Muat foto Drive (lewat server, aman) ke elemen <img data-foto>. */
function muatFoto(el) {
  var daftar = el.querySelectorAll('img[data-foto]');
  Array.prototype.forEach.call(daftar, function (img) {
    var id = img.getAttribute('data-foto');
    if (!id || img.src) return;
    img.removeAttribute('data-foto');
    T('file.lihat', { file_id: id }, { diam: true })
      .then(function (f) { img.src = f.dataUrl; })
      .catch(function () { img.style.display = 'none'; });
  });
}

/* ==========================================================================
   MENU KEDAI — layar paling penting di seluruh produk
   ========================================================================== */
Router.daftar('menu', {
  judul: 'Menu',
  publik: true,
  kerangka: '<div style="padding:16px">' + skeleton(4, 110) + '</div>',
  muat: function () { return [['kedai.info', { slug: SLUG }], ['menu.publik', { slug: SLUG }]]; },

  render: function (ctx) {
    return Promise.all(this.muat().map(function (x) { return Q(x[0], x[1]); }))
      .then(function (h) {
        if (ctx.basi()) return;
        var info = h[0], data = h[1];

        if (!info.menerima_pesanan || !data.menerima_pesanan) {
          return Router.ganti('tutup');
        }

        // Warna aksen milik kedai ini — hanya di halaman pelanggan
        document.documentElement.style.setProperty('--aksen', info.warna || '#C2663C');
        document.title = info.nama + ' — Pesan Kopi';

        var katAktif = ctx.st.kat || 'semua',
            daftarMenu = data.menu.filter(function (m) {
              return katAktif === 'semua' || m.kategori_id === katAktif;
            });

        var html = kepalaKedai(info) +
          '<div class="tab-kategori">' +
            '<button class="tab-kat' + (katAktif === 'semua' ? ' aktif' : '') + '" data-kat="semua">Semua</button>' +
            data.kategori.map(function (c) {
              return '<button class="tab-kat' + (katAktif === c.id ? ' aktif' : '') +
                '" data-kat="' + esc(c.id) + '">' + esc(c.nama) + '</button>';
            }).join('') +
          '</div>';

        if (!daftarMenu.length) {
          html += kosong('coffee', 'Belum ada menu di kategori ini',
            'Coba pilih kategori lain.');
        } else {
          html += '<div class="menu-daftar">' + daftarMenu.map(function (m) {
            return '<div class="menu-kartu' + (m.habis ? ' habis' : '') + '">' +
                '<div class="menu-foto">' + (m.foto
                  ? '<img data-foto="' + esc(m.foto) + '" alt="" style="width:86px;height:86px;border-radius:10px;object-fit:cover">'
                  : ikon('coffee', 22)) + '</div>' +
                '<div class="menu-tubuh">' +
                  '<div class="menu-nama">' + esc(m.nama) + '</div>' +
                  (m.deskripsi ? '<div class="menu-desk">' + esc(m.deskripsi) + '</div>' : '<div class="menu-desk"></div>') +
                  '<div class="menu-kaki">' +
                    '<span class="menu-harga">' + rp(m.harga) + '</span>' +
                    (m.habis
                      ? '<span class="lencana l-bad">Habis</span>'
                      : '<button class="btn btn-utama btn-kecil" data-tambah="' + esc(m.id) + '">+ Tambah</button>') +
                  '</div>' +
                '</div>' +
              '</div>';
          }).join('') + '</div>';
        }

        html += '<div id="bar-krj">' + barKeranjang() + '</div>';
        ctx.el.className = 'isi-hal plg';
        ctx.el.innerHTML = html;

        ctx.on('[data-kat]', 'click', function (e, t) {
          ctx.st.kat = t.getAttribute('data-kat');
          Router.tampilkan(true, true);
        });

        ctx.on('[data-tambah]', 'click', function (e, t) {
          var id = t.getAttribute('data-tambah'),
              m = data.menu.filter(function (x) { return x.id === id; })[0];
          if (!m) return;
          Keranjang.tambah(m);                                   // pembaruan optimistis
          document.getElementById('bar-krj').innerHTML = barKeranjang();
          t.textContent = '✓ Ditambah';
          setTimeout(function () { t.textContent = '+ Tambah'; }, 900);
        });

        if (!ctx.pasang()) return;
        ctx.nanti(function () {
          muatFoto(ctx.el);
          sapaPromo(data.promo, info.nama);
        });
      });
  }
});

/**
 * Sapaan promo saat pelanggan pertama kali membuka menu.
 * Ditampilkan sekali per sesi peramban agar tidak mengganggu pelanggan
 * yang bolak-balik antara menu dan keranjang.
 */
function sapaPromo(promo, namaKedai) {
  if (!promo) return;
  var kunci = 'promo_sapa_' + SLUG;
  try {
    if (sessionStorage.getItem(kunci)) return;
    sessionStorage.setItem(kunci, '1');
  } catch (e) { return; }

  var syarat = promo.syarat || 10;

  Modal.buka({
    judul: 'Promo ' + (namaKedai || 'Kedai Ini'),
    jangan_fokus: true,
    isi: '<div class="kartu-promo">' +
        '<div class="rata gap8" style="color:var(--wait-tx)">' + ikon('gift', 20) +
          '<span class="tebal">Program Pelanggan Setia</span></div>' +
        '<div class="kp-judul">' + esc(promo.nama || ('Beli ' + syarat + ' Gratis 1')) + '</div>' +
        '<div class="cup-grid mt16">' + barisCup(0, syarat) + '</div>' +
      '</div>' +
      '<div class="mt16">' +
        '<p>Setiap gelas yang Anda beli menambah <b>1 cup</b> di kartu promo. ' +
        'Setelah <b>' + syarat + ' cup</b>, Anda dapat <b>1 gelas gratis</b>.</p>' +
        '<p class="kecil redup-tx mb0">Cukup masukkan nomor HP saat memesan — kartu dibuat otomatis, ' +
        'tidak perlu daftar atau bawa kartu fisik.</p>' +
      '</div>',
    kaki: '<button class="btn btn-kedua" id="sp-kartu">Cek Kartu Saya</button>' +
          '<button class="btn btn-utama" data-tutup>Mulai Pesan</button>',
    setelah: function (lap) {
      lap.querySelector('#sp-kartu').addEventListener('click', function () {
        Modal.tutup();
        Router.pergi('promo');
      });
    }
  });
}

/* ==========================================================================
   KERANJANG & DATA PELANGGAN
   ========================================================================== */
Router.daftar('keranjang', {
  judul: 'Keranjang',
  publik: true,

  render: function (ctx) {
    Keranjang.muat();
    if (!Keranjang.d.items.length) {
      ctx.el.className = 'isi-hal plg';
      ctx.el.innerHTML = bilahAtasPlg('Keranjang') +
        kosong('coffee', 'Keranjang masih kosong', 'Pilih menu favorit Anda dulu.',
          '<a class="btn btn-utama" href="#/menu">Lihat Menu</a>');
      ctx.pasang();
      return;
    }

    var k = Keranjang.d;
    var html = bilahAtasPlg('Keranjang') + '<div style="padding:0 16px 16px">';

    // Item — tanpa catatan per item, pelanggan cukup memilih dan menentukan jumlah
    html += '<div class="kartu kartu-pad mb16">' + k.items.map(function (i, idx) {
      return '<div style="padding-bottom:14px;margin-bottom:14px' +
          (idx < k.items.length - 1 ? ';border-bottom:1px solid var(--oat)' : '') + '">' +
          '<div class="antara"><div class="tebal">' + esc(i.nama) + '</div>' +
            '<button class="ikon-btn" data-buang="' + esc(i.menu_id) + '" aria-label="Hapus">' + ikon('trash', 18) + '</button></div>' +
          '<div class="kecil redup-tx mb8">' + rp(i.harga) + '</div>' +
          '<div class="antara">' +
            '<div class="stepper">' +
              '<button data-kurang="' + esc(i.menu_id) + '" aria-label="Kurangi">−</button>' +
              '<span class="n">' + i.jumlah + '</span>' +
              '<button data-tambah2="' + esc(i.menu_id) + '" aria-label="Tambah">+</button>' +
            '</div>' +
            '<div class="tebal num">' + rp(i.harga * i.jumlah) + '</div>' +
          '</div>' +
        '</div>';
    }).join('') + '</div>';

    // Satu-satunya yang diisi pelanggan: nomor HP, untuk kartu promo
    html += '<div class="kartu kartu-pad mb16">' +
        '<h3 class="mb8">Nomor HP</h3>' +
        '<div class="kecil redup-tx mb16">Dipakai untuk mengumpulkan cup dan menukarkan gelas gratis Anda.</div>' +
        '<input class="input" id="f-hp" type="tel" inputmode="numeric" value="' + esc(k.no_hp) + '" ' +
          'placeholder="08xxxxxxxxxx" autocomplete="tel">' +
        '<div id="info-promo"></div>' +
      '</div>';

    // Ringkasan
    html += '<div class="ringkas-kotak mb16">' +
        '<div class="ringkas-baris"><span>Subtotal</span><span class="num">' + rp(Keranjang.subtotal()) + '</span></div>' +
        '<div class="ringkas-total"><span>Total</span><span class="num">' + rp(Keranjang.subtotal()) + '</span></div>' +
      '</div>' +
      '<div class="spanduk spanduk-info" style="margin-bottom:0">' + ikon('info', 18) +
        '<div class="spanduk-isi">Pembayaran dilakukan di kasir. Tunjukkan nomor pesanan Anda.</div></div>';

    html += '</div><div class="bar-keranjang">' +
      '<button class="btn btn-utama btn-penuh btn-besar" id="kirim">Kirim Pesanan</button></div>';

    ctx.el.className = 'isi-hal plg';
    ctx.el.innerHTML = html;

    function simpanField() {
      k.no_hp = ctx.el.querySelector('#f-hp').value.trim();
      Keranjang.simpan();
    }

    ctx.on('[data-buang]', 'click', function (e, t) { simpanField(); Keranjang.buang(t.getAttribute('data-buang')); Router.tampilkan(true, true); });
    ctx.on('[data-kurang]', 'click', function (e, t) { simpanField(); Keranjang.ubah(t.getAttribute('data-kurang'), -1); Router.tampilkan(true, true); });
    ctx.on('[data-tambah2]', 'click', function (e, t) { simpanField(); Keranjang.ubah(t.getAttribute('data-tambah2'), 1); Router.tampilkan(true, true); });

    // Cek kartu promo saat nomor HP selesai diketik
    var cekPromo = debounce(function () {
      var hp = ctx.el.querySelector('#f-hp').value.replace(/\D/g, ''),
          kotak = ctx.el.querySelector('#info-promo');
      if (hp.length < 9) { kotak.innerHTML = ''; return; }
      Q('promo.kartu', { slug: SLUG, no_hp: hp }, { ttl: 15000 }).then(function (p) {
        if (ctx.basi() || !p) return;
        if (!p.ditemukan) {
          kotak.innerHTML = '<div class="bantuan mt8">' + ikon('cup', 13) +
            ' Nomor baru — kartu promo dibuat otomatis setelah pesanan selesai.</div>';
          return;
        }
        var v = (p.voucher || []).length;
        kotak.innerHTML = v > 0
          ? '<div class="promo-sorot mt16" style="margin-bottom:0">' + ikon('gift', 20) +
            '<div class="tx">Anda punya ' + v + ' gelas gratis!</div>' +
            '<span class="kecil redup-tx">Tunjukkan ke kasir</span></div>'
          : '<div class="bantuan mt8">' + ikon('cup', 13) + ' Halo ' + esc(p.nama) +
            ' — kartu promo Anda: ' + p.cup + ' dari ' + p.syarat + ' cup</div>';
      }).catch(function () {});
    }, 500);
    ctx.on('#f-hp', 'input', cekPromo);

    ctx.on('#kirim', 'click', function (e, btn) {
      simpanField();
      var hp = k.no_hp.replace(/\D/g, '');
      if (hp.length < 9 || hp.length > 15) {
        toast('Masukkan nomor HP Anda dulu.', 'bad');
        return ctx.el.querySelector('#f-hp').focus();
      }

      btn.disabled = true;
      btn.innerHTML = '<span class="putar" style="width:18px;height:18px;border-width:2px"></span> Mengirim…';

      T('pesanan.buat', {
        slug: SLUG,
        no_hp: k.no_hp,
        token_idem: 'plg-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
        items: k.items.map(function (i) { return { menu_id: i.menu_id, jumlah: i.jumlah }; })
      }).then(function (r) {
        HST.konfirmasi = { hasil: r };
        Keranjang.kosongkan();
        Router.pergi('konfirmasi');
      }).catch(function (er) {
        btn.disabled = false;
        btn.textContent = 'Kirim Pesanan';
        // Isi keranjang sengaja TIDAK dihapus agar pelanggan bisa mencoba lagi
        toast(er.message, 'bad');
      });
    });

    ctx.pasang();
    ctx.nanti(function () { if (ctx.el.querySelector('#f-hp').value) cekPromo(); });
  }
});

function bilahAtasPlg(judul, kembali) {
  return '<div class="plg-kepala" style="border-bottom:1px solid var(--sand);padding:14px 16px">' +
    '<a class="ikon-btn" href="#/' + (kembali || 'menu') + '" aria-label="Kembali">' + ikon('back', 22) + '</a>' +
    '<h2 class="serif" style="font-size:21px">' + esc(judul) + '</h2></div>';
}
Router.daftar('konfirmasi', {
  judul: 'Pesanan Terkirim',
  publik: true,
  render: function (ctx) {
    var st = HST.konfirmasi;
    if (!st || !st.hasil) return Router.ganti('menu');
    var r = st.hasil;

    var cup = r.promo ? r.promo.cup : 0,
        syarat = r.promo ? r.promo.syarat : 10;

    ctx.el.className = 'isi-hal plg';
    ctx.el.innerHTML = '<div style="padding:32px 20px;text-align:center">' +
      '<div style="width:72px;height:72px;border-radius:50%;background:var(--ok-bg);color:var(--ok-tx);' +
        'display:flex;align-items:center;justify-content:center;margin:0 auto 18px">' + ikon('check', 32) + '</div>' +
      '<h1 class="serif mb16">Pesanan Terkirim!</h1>' +

      '<div style="border:2px dashed var(--sand);border-radius:14px;background:#fff;padding:22px;margin-bottom:16px">' +
        '<div class="mono" style="font-size:33px;font-weight:700;letter-spacing:.04em">' + esc(r.no_pesanan) + '</div>' +
        '<div class="bantuan">Tunjukkan nomor ini ke kasir</div>' +
        '<button class="btn btn-kedua btn-kecil mt16" data-salin="' + esc(r.no_pesanan) + '">' +
          ikon('copy', 16) + ' Salin Nomor</button>' +
      '</div>' +

      '<div class="spanduk spanduk-wait mb16" style="text-align:left">' + ikon('cash', 20) +
        '<div class="spanduk-isi"><b>Bayar di kasir.</b> Kasir akan menanyakan cara pembayaran ' +
        'dan menghitung kembaliannya.</div></div>' +

      '<div class="kartu kartu-pad mb16">' +
        '<div class="antara"><span class="redup-tx">Total yang harus dibayar</span>' +
        '<span class="tebal num" style="font-size:21px">' + rp(r.total) + '</span></div></div>' +

      (r.promo ? '<div class="kartu-promo mb24" style="text-align:left">' +
        '<div class="antara"><div class="tebal">Kartu Promo Anda</div>' +
        '<span class="lencana l-promo">' + cup + ' dari ' + syarat + ' cup</span></div>' +
        '<div class="cup-grid mt16">' + barisCup(cup, syarat) + '</div>' +
        '<div class="kecil redup-tx">Cup bertambah setelah pesanan dibayar di kasir.</div>' +
      '</div>' : '') +

      '<a class="btn btn-utama btn-penuh btn-besar mb8" href="#/lacak?q=' + encodeURIComponent(r.no_pesanan) + '">Lacak Pesanan</a>' +
      '<a class="btn btn-kedua btn-penuh" href="#/menu">Pesan Lagi</a>' +
      '</div>';

    ctx.on('[data-salin]', 'click', function (e, t) { salin(t.getAttribute('data-salin')); });
    ctx.pasang();
  }
});

function barisCup(terisi, syarat) {
  var s = '', n = Math.max(syarat || 10, 1);
  for (var i = 0; i < n; i++) {
    s += '<div class="cup' + (i < terisi ? ' isi' : '') + '">' + ikon('cup', 18) + '</div>';
  }
  return s;
}

/* ==========================================================================
   LACAK PESANAN
   ========================================================================== */
Router.daftar('lacak', {
  judul: 'Lacak Pesanan',
  publik: true,

  render: function (ctx) {
    var q = ctx.q.q || ctx.st.q || '';

    function gambar(hasil) {
      var html = bilahAtasPlg('Lacak Pesanan') + '<div style="padding:0 16px 24px">' +
        '<div class="grup"><label class="label" for="f-q">Nomor Pesanan atau Nomor HP</label>' +
          '<div class="rata"><input class="input" id="f-q" value="' + esc(q) + '" placeholder="041226-017">' +
          '<button class="btn btn-utama" id="cari">Cari</button></div></div>';

      if (hasil === null) {
        html += '<div class="mt24">' + skeleton(1, 160) + '</div>';
      } else if (!hasil.length) {
        html += kosong('search', 'Pesanan tidak ditemukan',
          'Periksa kembali nomor pesanan atau nomor HP Anda.',
          '<a class="btn btn-kedua" href="#/menu">Lihat Menu</a>');
      } else {
        html += hasil.map(kartuLacak).join('');
      }
      html += '</div>';
      ctx.el.className = 'isi-hal plg';
      ctx.el.innerHTML = html;

      ctx.on('#cari', 'click', function () {
        var v = ctx.el.querySelector('#f-q').value.trim();
        if (!v) return;
        ctx.st.q = v;
        Router.ganti('lacak', { q: v });
      });
      ctx.on('#f-q', 'keydown', function (e) { if (e.key === 'Enter') ctx.el.querySelector('#cari').click(); });
      ctx.pasang();
    }

    if (!q) { gambar([]); return; }

    return Q('pesanan.lacak', { slug: SLUG, q: q }, { ttl: 10000 }).then(function (h) {
      if (ctx.basi()) return;
      gambar(h || []);
      // Segarkan berkala selama halaman terbuka
      if (CFG.REFRESH_LACAK_MS) {
        ctx.nanti(function () {
          var timer = setInterval(function () {
            if (Router.kini !== 'lacak' || document.hidden) return;
            Q('pesanan.lacak', { slug: SLUG, q: q }, { paksa: true }).catch(function () {});
          }, CFG.REFRESH_LACAK_MS);
          window.addEventListener('hashchange', function stop() {
            clearInterval(timer);
            window.removeEventListener('hashchange', stop);
          });
        });
      }
    }).catch(function (e) {
      if (ctx.basi()) return;
      gambar([]);
      toast(e.message, 'bad');
    });
  }
});

function kartuLacak(o) {
  // Alur satu langkah: pelanggan memesan → kasir menerima & dibayar → selesai.
  var urut = [['BARU', 'Menunggu Kasir'], ['SELESAI', 'Selesai']],
      idx = o.status_pesanan === 'SELESAI' ? 1 : 0;

  var html = '<div class="kartu kartu-pad mb16" style="border-width:1.5px;border-color:var(--espresso)">' +
    '<div class="antara"><div><div class="kecil redup-tx">Nomor Pesanan</div>' +
      '<div class="mono tebal" style="font-size:19px">' + esc(o.no_pesanan) + '</div></div>' +
      lencana(o.status_pesanan) + '</div>' +
    '<div class="antara kecil redup-tx mt8"><span>' + esc(tglJam(o.tgl_pesan)) + '</span>' +
      lencana(o.kanal) + '</div>' +
    '<hr class="pk-garis">' +
    o.items.map(function (i) {
      return '<div class="pk-item"><span>' + i.jumlah + '× ' + esc(i.nama) +
        (i.gratis ? ' <span class="lencana l-promo">Gratis</span>' : '') + '</span>' +
        '<span class="num">' + (i.gratis ? 'Rp 0' : rp(i.subtotal)) + '</span></div>';
    }).join('') +
    '<hr class="pk-garis">' +
    '<div class="antara"><div><div class="kecil redup-tx">Total Pembayaran</div>' +
      '<div class="tebal num" style="font-size:18px">' + rp(o.total) + '</div></div>' +
      lencana(o.status_bayar) + '</div>';

  if (o.status_pesanan === 'DIBATALKAN') {
    html += '<div class="spanduk spanduk-bad mt16" style="margin-bottom:0">' + ikon('info', 18) +
      '<div class="spanduk-isi">Alasan: ' + esc(o.alasan_batal || '-') + '</div></div>';
  } else {
    html += '<div class="langkah mt16">' + urut.map(function (s, i) {
      var kelas = i < idx ? 'lewat' : (i === idx ? 'kini' : '');
      return '<div class="nd ' + kelas + '"><div class="bulat">' +
        (i <= idx && idx === 1 ? ikon('check', 14) :
          '<span style="width:8px;height:8px;border-radius:50%;background:' +
          (i === idx ? 'var(--terracotta)' : 'var(--sand)') + '"></span>') +
        '</div><div class="lb">' + esc(s[1]) + '</div></div>';
    }).join('') + '</div>' +
    '<div class="tengah kecil redup-tx mt8">' + ikon('refresh', 13) + ' Diperbarui otomatis tiap 30 detik</div>';
  }

  return html + '</div>';
}

/* ==========================================================================
   KARTU PROMO SAYA
   ========================================================================== */
Router.daftar('promo', {
  judul: 'Kartu Promo Saya',
  publik: true,

  render: function (ctx) {
    var hp = ctx.q.hp || ctx.st.hp || '';

    function gambar(p) {
      var html = bilahAtasPlg('Kartu Promo Saya') + '<div style="padding:0 16px 24px">' +
        '<div class="kartu kartu-pad mb16">' +
          '<label class="label" for="f-hp">Masukkan Nomor HP</label>' +
          '<div class="rata"><input class="input" id="f-hp" type="tel" inputmode="numeric" value="' + esc(hp) + '" placeholder="08xxxxxxxxxx">' +
          '<button class="btn btn-utama" id="lihat">Lihat Kartu</button></div>' +
        '</div>';

      if (p === undefined) { /* belum dicari */ }
      else if (p === null) { html += skeleton(1, 220); }
      else if (!p.ditemukan) {
        html += kosong('cup', 'Belum ada kartu promo untuk nomor ini',
          'Kartu dibuat otomatis setelah pesanan pertama Anda selesai.');
      } else {
        var v = p.voucher || [];
        html += '<div class="kartu-promo mb24">' +
            '<div class="antara"><span class="kecil tebal">' + esc(p.nama || 'Pelanggan') + '</span>' +
              lencana('AKTIF') + '</div>' +
            '<div class="kp-judul">' + esc((p.promo && p.promo.nama) || ('Beli ' + p.syarat + ' Gratis 1')) + '</div>' +
            '<div class="kp-sub mono">' + esc(p.no_hp_samar) + '</div>' +
            '<div class="cup-grid">' + barisCup(p.cup, p.syarat) + '</div>' +
            '<div class="kp-angka">' + p.cup + ' dari ' + p.syarat + ' cup</div>' +
            '<div class="kp-sisa">' + (p.cup >= p.syarat ? 'Voucher siap ditukarkan!' :
              (p.syarat - p.cup) + ' cup lagi untuk 1 gelas gratis') + '</div>' +
          '</div>';

        html += '<h3 class="mb8">Voucher Tersedia</h3>';
        html += v.length ? v.map(function (tglV) {
          return '<div class="voucher"><div class="vi">' + ikon('gift', 20) + '</div>' +
            '<div class="vt"><div class="tebal">1 Gelas Gratis</div>' +
            '<div class="kecil redup-tx">Berlaku s.d. ' + tgl(tglV) + '</div></div></div>';
        }).join('') : '<div class="ringkas-kotak kecil redup-tx mb16">Belum ada voucher.</div>';

        if (v.length) {
          html += '<div class="bantuan mb16">Tunjukkan layar ini ke kasir saat memesan.</div>';
        }

        html += '<h3 class="mb8 mt24">Riwayat Terakhir</h3><div class="kartu">' +
          (p.riwayat.length ? p.riwayat.map(function (r) {
            return '<div class="antara" style="padding:12px 16px;border-bottom:1px solid var(--oat)">' +
              '<div><div class="kecil">' + esc(tglJam(r.waktu)) + '</div>' +
              '<div class="kecil redup-tx">' + labelStatus(r.jenis) + '</div></div>' +
              '<span class="lencana ' + (r.cup > 0 ? 'l-promo' : '') + '">' +
              (r.cup > 0 ? '+' + r.cup + ' cup' : labelStatus(r.jenis)) + '</span></div>';
          }).join('') : '<div class="kosong kecil">Belum ada riwayat.</div>') + '</div>' +
          '<div class="tengah bantuan mt16">Hanya berlaku di kedai ini.</div>';
      }

      html += '</div>';
      ctx.el.className = 'isi-hal plg';
      ctx.el.innerHTML = html;

      ctx.on('#lihat', 'click', function () {
        var v = ctx.el.querySelector('#f-hp').value.replace(/\D/g, '');
        if (v.length < 9) return toast('Nomor HP tidak valid.', 'bad');
        ctx.st.hp = v;
        Router.ganti('promo', { hp: v });
      });
      ctx.on('#f-hp', 'keydown', function (e) { if (e.key === 'Enter') ctx.el.querySelector('#lihat').click(); });
      ctx.pasang();
    }

    if (!hp) { gambar(undefined); return; }

    return Q('promo.kartu', { slug: SLUG, no_hp: hp }, { ttl: 15000 }).then(function (p) {
      if (ctx.basi()) return;
      gambar(p);
    }).catch(function (e) {
      if (ctx.basi()) return;
      gambar(undefined);
      toast(e.message, 'bad');
    });
  }
});

/* ==========================================================================
   KEDAI DITANGGUHKAN — halaman buntu, bukan pesan galat sistem
   ========================================================================== */
Router.daftar('tutup', {
  judul: 'Kedai Tutup',
  publik: true,
  muat: function () { return [['kedai.info', { slug: SLUG }]]; },

  render: function (ctx) {
    return Q('kedai.info', { slug: SLUG }).then(function (info) {
      if (ctx.basi()) return;
      if (info.menerima_pesanan) return Router.ganti('menu');

      ctx.el.className = 'isi-hal tutup-layar';
      ctx.el.innerHTML = '<div class="tutup-isi">' +
        '<div style="color:var(--kabur)">' + ikon('pause', 56) + '</div>' +
        '<h2>Kedai Sedang Tidak Menerima Pesanan</h2>' +
        '<p>Mohon maaf, pemesanan daring di kedai ini sementara tidak tersedia. ' +
        'Silakan hubungi kedai langsung.</p>' +
        (info.no_hp ? '<div class="kontak-kotak">' + ikon('phone', 18) +
          '<a href="tel:' + esc(info.no_hp) + '">' + esc(hpTampil(info.no_hp)) + '</a></div>' : '') +
        '</div>';
      ctx.pasang();
    });
  }
});
