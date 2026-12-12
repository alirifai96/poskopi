/* ==========================================================================
   ALORA SaaS — halaman-pelanggan.js
   Portal pelanggan: tanpa akun, mobile-first, dikenali lewat nomor HP.
   ========================================================================== */

var SLUG = '';   // diisi app.js dari ?kedai=...

/* ---------- Keranjang (disimpan per kedai, bertahan bila tab tertutup) ---------- */
/* ==========================================================================
   INGATAN PERANGKAT PELANGGAN
   --------------------------------------------------------------------------
   Keranjang memakai sessionStorage yang hilang begitu tab ditutup, jadi
   alamat antar disimpan terpisah di localStorage agar bertahan antar
   kunjungan.

   Alamat TIDAK pernah disimpan di server untuk keperluan ini. Pencarian
   kartu promo bersifat publik — siapa pun yang mengetik nomor HP orang lain
   bisa memanggilnya. Kalau alamat ikut dikembalikan dari sana, nomor HP
   seseorang menjadi cara mengetahui alamat rumahnya. Karena itu alamat hanya
   tersimpan di perangkat yang memesannya.

   Penjaga kedua, untuk perangkat yang dipakai bergantian (mis. tablet di
   kedai): alamat baru terisi bila nomor HP yang diketik SAMA dengan nomor
   yang tersimpan. Orang berikutnya tidak akan melihat alamat orang sebelumnya.
   ========================================================================== */
var ProfilPlg = {
  _kunci: function () { return 'plg_' + SLUG; },

  ambil: function () {
    try { return JSON.parse(localStorage.getItem(this._kunci()) || '{}') || {}; }
    catch (e) { return {}; }
  },

  simpan: function (no_hp, nama, alamat) {
    try {
      localStorage.setItem(this._kunci(), JSON.stringify({
        no_hp: String(no_hp || '').replace(/\D/g, ''),
        nama: nama || '',
        alamat: alamat || ''
      }));
    } catch (e) {}
  },

  lupakan: function () {
    try { localStorage.removeItem(this._kunci()); } catch (e) {}
  },

  /** Alamat tersimpan, HANYA bila nomornya cocok. */
  alamatUntuk: function (no_hp) {
    var p = this.ambil(), hp = String(no_hp || '').replace(/\D/g, '');
    return (p.alamat && hp && p.no_hp === hp) ? p.alamat : '';
  }
};

var Keranjang = {
  d: { items: [], no_hp: '', nama: '', layanan: 'AMBIL', bayar: 'KASIR', alamat: '', catatan: '' },

  muat: function () {
    try {
      var s = sessionStorage.getItem('krj_' + SLUG);
      if (s) this.d = JSON.parse(s);
    } catch (e) {}
    if (!this.d.items) this.d.items = [];
    if (!this.d.layanan) this.d.layanan = 'AMBIL';
    if (!this.d.bayar) this.d.bayar = 'KASIR';
    return this.d;
  },
  simpan: function () {
    try { sessionStorage.setItem('krj_' + SLUG, JSON.stringify(this.d)); } catch (e) {}
  },
  kosongkan: function () {
    this.d = { items: [], no_hp: this.d.no_hp, nama: this.d.nama,
               layanan: this.d.layanan || 'AMBIL', alamat: this.d.alamat || '',
               catatan: '' };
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
        ? '<img data-foto="' + esc(info.logo) + '" alt="" style="width:46px;height:46px;border-radius:50%;object-fit:cover">'
        : ikon('shop', 22)) + '</div>' +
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

/** Foto menu & logo di halaman pelanggan.
    Memakai 'menu.foto' (publik, hanya melayani berkas milik kedai ini) —
    BUKAN 'file.lihat' yang menuntut peran dan membuat pengunjung terlempar
    ke halaman masuk. */
function muatFoto(el) {
  muatFotoDalam(el, function (id) {
    return T('menu.foto', { slug: SLUG, file_id: id }, { diam: true });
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
        document.title = info.nama + ' — Pesan Online';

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
          html += kosong('package', 'Belum ada menu di kategori ini',
            'Coba pilih kategori lain.');
        } else {
          html += '<div class="menu-daftar">' + daftarMenu.map(function (m) {
            return '<div class="menu-kartu' + (m.habis ? ' habis' : '') + '">' +
                '<div class="menu-foto">' + (m.foto
                  ? '<img data-foto="' + esc(m.foto) + '" alt="">'
                  : ikon('package', 22)) + '</div>' +
                '<div class="menu-tubuh">' +
                  '<div class="menu-nama">' + esc(m.nama) + '</div>' +
                  (m.deskripsi ? '<div class="menu-desk">' + esc(m.deskripsi) + '</div>' : '<div class="menu-desk"></div>') +
                  '<div class="menu-kaki">' +
                    '<span class="menu-harga">' + rp(m.harga) + '</span>' +
                    (m.habis
                      ? '<span class="lencana l-bad">Habis</span>'
                      : (m.sisa ? '<span class="lencana l-wait">Tersisa ' + m.sisa + '</span>' : '') +
                        '<button class="btn btn-utama btn-kecil" data-tambah="' + esc(m.id) + '">+ Tambah</button>') +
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
  muat: function () { return [['kedai.info', { slug: SLUG }]]; },

  render: function (ctx) {
    // kedai.info dipakai untuk satu hal: tahu apakah pemilik menyalakan
    // layanan antar. Kalau mati, form alamat tidak dirender sama sekali.
    return Q('kedai.info', { slug: SLUG }).then(function (info) {
      if (ctx.basi()) return;
      gambarKeranjang(ctx, (info && info.antar) || { aktif: false }, info || {});
    });
  }
});

function gambarKeranjang(ctx, antar, info) {
  var bayarLangsung = !!(info && info.bayar_langsung);
  {
    Keranjang.muat();
    if (!Keranjang.d.items.length) {
      ctx.el.className = 'isi-hal plg';
      ctx.el.innerHTML = bilahAtasPlg('Keranjang') +
        kosong('package', 'Keranjang masih kosong', 'Pilih menu favorit Anda dulu.',
          '<a class="btn btn-utama" href="#/menu">Lihat Menu</a>');
      ctx.pasang();
      return;
    }

    // Fitur antar mati -> pilihan layanan dipaksa AMBIL, form alamat
    // tidak pernah muncul.
    if (!antar.aktif && Keranjang.d.layanan !== 'AMBIL') {
      Keranjang.d.layanan = 'AMBIL'; Keranjang.simpan();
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

    /* Cara bayar — HANYA dirender bila pemilik menyalakannya DAN sudah
       mengisi tujuan pembayaran. Pilihannya tidak mengubah apa pun di sisi
       kedai selain mencatat niat: uang baru dianggap masuk setelah kasir
       menyetujui buktinya. */
    if (bayarLangsung) {
      var mauBayar = k.bayar === 'SEKARANG';
      html += '<div class="kartu kartu-pad mb16">' +
          '<h3 class="mb8">Cara Bayar</h3>' +
          '<div class="pilih-layanan">' +
            '<button class="radio-kartu' + (mauBayar ? '' : ' terpilih') + '" data-bayar="KASIR">' +
              ikon('cash', 20) + '<div><div class="tebal">Bayar di Kasir</div>' +
              '<div class="kecil redup-tx">Saat mengambil pesanan</div></div></button>' +
            '<button class="radio-kartu' + (mauBayar ? ' terpilih' : '') + '" data-bayar="SEKARANG">' +
              ikon('qr', 20) + '<div><div class="tebal">Bayar Sekarang</div>' +
              '<div class="kecil redup-tx">Transfer atau QRIS</div></div></button>' +
          '</div>' +
          (mauBayar
            ? '<div class="bantuan mt16">Nomor rekening dan kode QRIS-nya muncul setelah ' +
              'pesanan terkirim, berikut tempat mengunggah bukti transfernya.</div>'
            : '') +
        '</div>';
    }

    // Layanan antar — HANYA dirender bila pemilik menyalakannya
    if (antar.aktif) {
      var mauAntar = k.layanan === 'ANTAR';
      html += '<div class="kartu kartu-pad mb16">' +
          '<h3 class="mb8">Cara Terima Pesanan</h3>' +
          (antar.info ? '<div class="kecil redup-tx mb16">' + esc(antar.info) + '</div>' : '') +
          '<div class="pilih-layanan">' +
            '<button class="radio-kartu' + (mauAntar ? '' : ' terpilih') + '" data-layanan="AMBIL">' +
              ikon('shop', 20) + '<div><div class="tebal">Ambil Sendiri</div>' +
              '<div class="kecil redup-tx">Datang ke kedai</div></div></button>' +
            '<button class="radio-kartu' + (mauAntar ? ' terpilih' : '') + '" data-layanan="ANTAR">' +
              ikon('truck', 20) + '<div><div class="tebal">Diantar</div>' +
              '<div class="kecil redup-tx">Dikirim ke alamat Anda</div></div></button>' +
          '</div>' +
          (mauAntar
            ? (function () {
                // Alamat tersimpan dipakai hanya bila nomor HP-nya cocok.
                var tersimpan = ProfilPlg.alamatUntuk(k.no_hp),
                    isi = k.alamat || tersimpan,
                    dariIngatan = !k.alamat && !!tersimpan;
                return '<div class="grup mt16"><label class="label" for="f-alamat">' +
                  'Alamat Pengiriman <span class="wajib">*</span></label>' +
                  '<textarea class="area" id="f-alamat" rows="3" ' +
                    'placeholder="Nama jalan, nomor rumah, patokan…">' + esc(isi) + '</textarea>' +
                  (dariIngatan
                    ? '<div class="bantuan antara"><span>' + ikon('check', 13) +
                      ' Alamat terakhir Anda, boleh diubah.</span>' +
                      '<button class="tautan-btn" id="f-lupa-alamat">Hapus</button></div>'
                    : '') +
                  '</div>';
              })() +
              '<div class="grup" style="margin-bottom:0"><label class="label" for="f-catatan">Catatan ' +
                '<span class="redup-tx">(opsional)</span></label>' +
                '<input class="input" id="f-catatan" maxlength="200" ' +
                  'placeholder="Mis. pagar hijau, titip satpam, es sedikit" value="' + esc(k.catatan) + '">' +
                '</div>'
            : '') +
        '</div>';
    }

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

    var pelDikenal = null;       // hasil pengecekan nomor HP terakhir

    function simpanField() {
      k.no_hp = ctx.el.querySelector('#f-hp').value.trim();
      var nm = ctx.el.querySelector('#f-nama');
      if (nm) k.nama = nm.value.trim();
      var al = ctx.el.querySelector('#f-alamat');
      if (al) k.alamat = al.value.trim();
      var ct = ctx.el.querySelector('#f-catatan');
      if (ct) k.catatan = ct.value.trim();
      Keranjang.simpan();
    }

    ctx.on('#f-lupa-alamat', 'click', function () {
      ProfilPlg.lupakan();
      k.alamat = ''; Keranjang.simpan();
      toast('Alamat tersimpan dihapus dari perangkat ini.', 'ok');
      Router.tampilkan(true, true);
    });

    // Nomor HP diganti: kalau cocok dengan yang tersimpan dan kolom alamat
    // masih kosong, isikan alamat terakhirnya.
    ctx.on('#f-hp', 'change', function (e) {
      var el = ctx.el.querySelector('#f-alamat');
      if (!el || el.value.trim()) return;
      var a = ProfilPlg.alamatUntuk(e.target.value);
      if (!a) return;
      el.value = a; k.alamat = a; Keranjang.simpan();
      Router.tampilkan(true, true);
    });

    ctx.on('[data-layanan]', 'click', function (e, t) {
      simpanField();
      k.layanan = t.getAttribute('data-layanan');
      Keranjang.simpan();
      Router.tampilkan(true, true);
    });

    ctx.on('[data-bayar]', 'click', function (e, t) {
      simpanField();
      k.bayar = t.getAttribute('data-bayar');
      Keranjang.simpan();
      Router.tampilkan(true, true);
    });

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
        pelDikenal = p;

        if (!p.ditemukan) {
          // Pertama kali memesan: minta nama sekali saja.
          kotak.innerHTML = '<div class="grup mt16" style="margin-bottom:0">' +
            '<label class="label" for="f-nama">Nama Anda <span class="wajib">*</span></label>' +
            '<input class="input" id="f-nama" placeholder="Masukkan nama Anda" value="' +
              esc(k.nama) + '" autocomplete="name">' +
            '<div class="bantuan">Nomor ini baru pertama kali memesan. Pembelian berikutnya ' +
            'cukup nomor HP saja.</div></div>';
          return;
        }

        // Sudah terdaftar: nama diambil dari kartu promo, bukan dari isian lama.
        if (k.nama) { k.nama = ''; Keranjang.simpan(); }

        var v = (p.voucher || []).length;
        kotak.innerHTML = v > 0
          ? '<div class="promo-sorot mt16" style="margin-bottom:0">' + ikon('gift', 20) +
            '<div class="tx">Halo ' + esc(p.nama) + ', Anda punya ' + v + ' gelas gratis!</div>' +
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
      if (pelDikenal && !pelDikenal.ditemukan && !k.nama) {
        toast('Isi nama Anda dulu.', 'bad');
        var elNama = ctx.el.querySelector('#f-nama');
        return elNama && elNama.focus();
      }

      var kirimAntar = antar.aktif && k.layanan === 'ANTAR';
      if (kirimAntar && !k.alamat) {
        toast('Isi alamat pengiriman dulu.', 'bad');
        var elAl = ctx.el.querySelector('#f-alamat');
        return elAl && elAl.focus();
      }

      // Jendela WhatsApp HARUS dibuka di dalam penangan klik ini. Kalau
      // menunggu balasan server dulu, peramban menganggapnya pop-up dan
      // memblokirnya. Jadi jendela kosong dibuka sekarang, alamatnya diisi
      // setelah nomor pesanan diterima.
      var jendelaWa = kirimAntar ? window.open('', '_blank') : null;

      btn.disabled = true;
      btn.innerHTML = '<span class="putar" style="width:18px;height:18px;border-width:2px"></span> Mengirim…';

      T('pesanan.buat', {
        slug: SLUG,
        no_hp: k.no_hp,
        nama: k.nama,
        jenis_layanan: kirimAntar ? 'ANTAR' : '',
        // QRIS dipakai sebagai nilai bawaan saat pelanggan memilih bayar
        // sekarang; kasir tetap bisa menggantinya setelah bukti masuk.
        metode_bayar: k.bayar === 'SEKARANG' ? 'QRIS' : '',
        alamat: kirimAntar ? k.alamat : '',
        catatan: kirimAntar ? k.catatan : '',
        token_idem: 'plg-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
        items: k.items.map(function (i) { return { menu_id: i.menu_id, jumlah: i.jumlah }; })
      }).then(function (r) {
        // Diingat SETELAH pesanan benar-benar tercatat, bukan saat diketik —
        // alamat yang ditolak server tidak perlu diingat.
        if (kirimAntar) ProfilPlg.simpan(k.no_hp, k.nama, k.alamat);

        if (r.antar && r.antar.wa) {
          var url = tautanWa(r.antar.wa, r.antar.pesan);
          if (jendelaWa) jendelaWa.location = url;      // jendela yang tadi dibuka
          else window.open(url, '_blank');              // percobaan kedua bila perlu
        } else if (jendelaWa) {
          jendelaWa.close();                            // pesanan ternyata bukan antar
        }
        HST.konfirmasi = {
          hasil: r,
          bayarSekarang: k.bayar === 'SEKARANG',
          no_hp: k.no_hp,
          kedai: {
            bayar_langsung: bayarLangsung,
            rekening: (info && info.rekening) || '',
            qris: (info && info.qris) || ''
          }
        };
        Keranjang.kosongkan();
        Router.pergi('konfirmasi');
      }).catch(function (er) {
        if (jendelaWa) jendelaWa.close();               // jangan tinggalkan tab kosong
        btn.disabled = false;
        btn.textContent = 'Kirim Pesanan';
        // Isi keranjang sengaja TIDAK dihapus agar pelanggan bisa mencoba lagi
        toast(er.message, 'bad');
        if (er.code === 'BUTUH_NAMA') {
          pelDikenal = { ditemukan: false };
          Router.tampilkan(true, true);
        }
      });
    });

    ctx.pasang();
    ctx.nanti(function () { if (ctx.el.querySelector('#f-hp').value) cekPromo(); });
  }
}

function bilahAtasPlg(judul, kembali) {
  return '<div class="plg-kepala" style="border-bottom:1px solid var(--sand);padding:14px 16px">' +
    '<a class="ikon-btn" href="#/' + (kembali || 'menu') + '" aria-label="Kembali">' + ikon('back', 22) + '</a>' +
    '<h2 class="serif" style="font-size:21px">' + esc(judul) + '</h2></div>';
}
/**
 * Petunjuk bayar dan tempat mengunggah bukti, di halaman setelah pesanan
 * terkirim.
 *
 * Nomor pesanannya ditampilkan lebih dulu dan tetap ada: pelanggan yang
 * menutup halaman ini sebelum sempat transfer tidak kehilangan pesanannya,
 * dan buktinya masih bisa diunggah belakangan lewat tautan yang sama.
 */
function blokBayarLangsung(st) {
  var b = st.kedai;
  return '<div class="kartu kartu-pad mb16" style="text-align:left" id="blok-bayar">' +
    '<h3 class="mb8">Selesaikan Pembayaran</h3>' +

    /* Nominalnya ditaruh DI DALAM blok ini, bukan di kartu total yang ada di
       bawah. Pelanggan sedang menyalin angka ke aplikasi banknya; angka yang
       harus dicari dulu di bagian lain halaman adalah angka yang gampang
       salah ketik. */
    '<div class="bayar-nominal">' +
      '<div class="kecil redup-tx">Kirim tepat sejumlah</div>' +
      '<div class="antara gap8 mt8">' +
        '<div class="tebal num" style="font-size:26px">' + rp(st.hasil.total) + '</div>' +
        '<button class="btn btn-kedua btn-kecil" data-salin="' + esc(String(st.hasil.total)) + '">' +
          ikon('copy', 16) + ' Salin</button>' +
      '</div></div>' +

    '<div class="kecil redup-tx mb16">Setelah transfer, unggah buktinya di bawah. ' +
    'Kasir memeriksanya sebelum pesanan Anda diproses.</div>' +

    (b.rekening
      ? '<div class="grup"><label class="label">Transfer ke</label>' +
        '<div class="antara gap8">' +
          '<div class="tebal" style="flex:1;min-width:0;word-break:break-word">' + esc(b.rekening) + '</div>' +
          '<button class="btn btn-kedua btn-kecil" data-salin="' + esc(b.rekening) + '">' +
            ikon('copy', 16) + ' Salin</button>' +
        '</div></div>'
      : '') +

    (b.qris
      ? '<div class="grup"><label class="label">Atau pindai QRIS</label>' +
        '<img data-foto="' + esc(b.qris) + '" alt="Kode QRIS kedai" class="qris-gambar"></div>'
      : '') +

    '<div id="bayar-status"></div>' +
    '<input type="file" id="bukti-berkas" accept="image/jpeg,image/png,image/webp" hidden>' +
    '<button class="btn btn-utama btn-penuh btn-besar mt8" id="bukti-pilih">' +
      ikon('upload', 18) + ' Unggah Bukti Transfer</button>' +
    '<div class="bantuan mt8">JPG, PNG, atau WEBP. Bisa diunggah ulang kalau salah kirim.</div>' +
  '</div>';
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

      (r.antar
        // Pesanan antar: WhatsApp usaha seharusnya sudah terbuka otomatis.
        // Tombol ini jaring pengaman kalau peramban memblokir jendela baru.
        ? '<div class="spanduk spanduk-info mb16" style="text-align:left">' + ikon('truck', 20) +
            '<div class="spanduk-isi"><b>Pesanan antar.</b> Detail pesanan sudah dibuka di ' +
            'WhatsApp. Kalau belum terkirim, tekan tombol di bawah.</div></div>' +
          '<button class="btn btn-utama btn-penuh btn-besar mb16" id="kirim-wa">' +
            ikon('send', 18) + ' Kirim Detail ke WhatsApp</button>'
        : (st.bayarSekarang && st.kedai && st.kedai.bayar_langsung
            ? blokBayarLangsung(st)
            : '<div class="spanduk spanduk-wait mb16" style="text-align:left">' + ikon('cash', 20) +
              '<div class="spanduk-isi"><b>Bayar di kasir.</b> Kasir akan menanyakan cara pembayaran ' +
              'dan menghitung kembaliannya.</div></div>')) +

      '<div class="kartu kartu-pad mb16">' +
        '<div class="antara"><span class="redup-tx">Total yang harus dibayar</span>' +
        '<span class="tebal num" style="font-size:21px">' + rp(r.total) + '</span></div></div>' +

      (r.promo ? '<div class="kartu-promo mb24" style="text-align:left">' +
        '<div class="antara"><div class="tebal">Kartu Promo Anda</div>' +
        '<span class="lencana l-promo">' + cup + ' dari ' + syarat + ' cup</span></div>' +
        '<div class="cup-grid mt16">' + barisCup(cup, syarat) + '</div>' +
        '<div class="kecil redup-tx">Cup bertambah setelah pesanan dibayar di kasir.</div>' +
      '</div>' : '') +

      '<a class="btn btn-utama btn-penuh btn-besar mb8" href="#/menu">Pesan Lagi</a>' +
      '<a class="btn btn-kedua btn-penuh" href="#/promo">Lihat Kartu Promo</a>' +
      '</div>';

    ctx.on('[data-salin]', 'click', function (e, t) { salin(t.getAttribute('data-salin')); });

    /* Unggah bukti transfer. Berkasnya dibaca di peramban jadi data URL,
       jenis yang sama dengan yang dipakai unggahan lain di aplikasi ini,
       lalu dikirim ke pesanan.bukti bersama nomor HP pemesannya — nomor
       itulah yang membuktikan pesanan ini miliknya. */
    ctx.on('#bukti-pilih', 'click', function () {
      var f = ctx.el.querySelector('#bukti-berkas');
      if (f) f.click();
    });

    ctx.on('#bukti-berkas', 'change', function (e, t) {
      var berkas = t.files && t.files[0];
      if (!berkas) return;

      var tombol = ctx.el.querySelector('#bukti-pilih'),
          status = ctx.el.querySelector('#bayar-status');
      tombol.disabled = true;
      tombol.textContent = 'Mengunggah\u2026';

      bacaBerkas(berkas, 5, 1600).then(function (dataUrl) {
        return T('pesanan.bukti', {
          slug: SLUG,
          pesanan_id: r.id,
          no_hp: st.no_hp,
          bukti: dataUrl
        });
      }).then(function () {
        var blok = ctx.el.querySelector('#blok-bayar');
        if (blok) {
          blok.innerHTML = '<div class="spanduk spanduk-ok" style="text-align:left;margin:0">' +
            ikon('check', 20) + '<div class="spanduk-isi"><b>Bukti terkirim.</b> ' +
            'Kasir akan memeriksanya sebentar lagi. Tunjukkan nomor pesanan Anda ' +
            'saat mengambil.</div></div>';
        }
        toast('Bukti bayar terkirim.', 'ok');
      }).catch(function (er) {
        tombol.disabled = false;
        tombol.innerHTML = ikon('upload', 18) + ' Unggah Bukti Transfer';
        if (status) {
          status.innerHTML = '<div class="spanduk spanduk-bad mb16" style="text-align:left">' +
            ikon('alert', 18) + '<div class="spanduk-isi">' + esc(er.message) + '</div></div>';
        }
      });
      t.value = '';                 // supaya berkas yang sama bisa dipilih lagi
    });
    ctx.on('#kirim-wa', 'click', function () {
      if (r.antar && r.antar.wa) window.open(tautanWa(r.antar.wa, r.antar.pesan), '_blank');
    });
    muatFoto(ctx.el);
    ctx.pasang();
  }
});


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

        /* Batasan produk klaim ditampilkan di sini, bukan hanya di meja kasir:
           pelanggan yang datang mengira bisa menukar apa saja lalu ditolak
           adalah kekecewaan yang bisa dihindari dengan satu baris. */
        if (p.klaim && p.klaim.semua === false && p.klaim.menu.length) {
          html += '<div class="kartu kartu-pad mb16">' +
            '<div class="kecil tebal mb8">Bisa ditukar dengan:</div>' +
            '<div class="chip-baris">' + p.klaim.menu.map(function (n) {
              return '<span class="chip">' + esc(n) + '</span>';
            }).join('') + '</div></div>';
        }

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
