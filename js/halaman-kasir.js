/* ==========================================================================
   ALORA SaaS — halaman-kasir.js
   Panel kasir: antrean pesanan, kasir cepat (POS), ketersediaan menu.
   Dipakai sambil berdiri saat ramai — target sentuh besar, gerak minimal.
   ========================================================================== */

var PERAN_KASIR = ['KASIR', 'OWNER'];

/* ==========================================================================
   PESANAN MASUK
   ========================================================================== */
/* Pesanan mana yang sudah pernah dilihat kasir.
   Disimpan agar muat ulang halaman tidak membunyikan lonceng untuk pesanan
   lama, dan agar dua tab tidak saling membunyikan ulang. */
var AntreanTerlihat = {
  _kunci: 'antrean_terlihat',

  ambil: function () {
    try { return JSON.parse(sessionStorage.getItem(this._kunci) || '[]') || []; }
    catch (e) { return []; }
  },
  simpan: function (ids) {
    // Dibatasi agar tidak tumbuh tanpa henti sepanjang hari.
    try { sessionStorage.setItem(this._kunci, JSON.stringify(ids.slice(-200))); } catch (e) {}
  },

  /**
   * Bandingkan antrean terbaru dengan yang sudah dilihat.
   * Pemuatan PERTAMA tidak pernah dianggap pesanan baru — kalau tidak, kasir
   * yang baru membuka halaman akan dibanjiri notifikasi pesanan lama.
   */
  periksa: function (daftarBaru) {
    var idBaru = daftarBaru.map(function (o) { return o.id; }),
        pernah = this.ambil(),
        pertamaKali = pernah.length === 0 && !this._sudahJalan;

    this._sudahJalan = true;

    var belumDilihat = pertamaKali ? [] : daftarBaru.filter(function (o) {
      return pernah.indexOf(o.id) < 0;
    });

    this.simpan(pernah.concat(idBaru.filter(function (id) {
      return pernah.indexOf(id) < 0;
    })));

    return belumDilihat;
  }
};

/** Beri tahu kasir bahwa ada pesanan masuk. */
function beriTahuPesananBaru(baru) {
  if (!baru.length) return;

  Lonceng.bunyi();

  var pesan = baru.length === 1
    ? 'Pesanan ' + baru[0].no_pesanan + ' dari ' + (baru[0].nama || 'pelanggan')
    : baru.length + ' pesanan baru masuk antrean';

  // Di luar halaman Pesanan Masuk, toast diberi pintasan ke sana — kasir
  // yang sedang mencatat di Kasir Cepat tidak perlu mencari menunya.
  if (Router.kini === 'antrean') {
    toast(pesan, 'ok');
  } else {
    toast(pesan, 'ok', { label: 'Lihat', fn: function () { Router.pergi('antrean'); } });
  }

  // Hanya saat tab tidak dilihat — kalau kasir sedang menatap layar,
  // notifikasi sistem dan judul berkedip justru mengganggu.
  if (document.hidden) {
    JudulKedip.mulai(baru.length);
    Notifikasi.tampilkan('Pesanan baru', pesan, 'pesanan');
  }
}

/* ==========================================================================
   PENGAWAS PESANAN MASUK
   --------------------------------------------------------------------------
   Berjalan selama sesi kasir aktif, TIDAK terikat pada satu halaman.
   Sebelumnya pengawasan hidup di dalam rute "antrean", sehingga kasir yang
   sedang membuka Kasir Cepat atau Ketersediaan tidak pernah diberi tahu ada
   pesanan masuk — padahal justru saat itulah dia tidak sedang melihat
   antrean.

   Modul ini dimuat untuk peran KASIR maupun OWNER, jadi pemilik yang sedang
   menunggui konter ikut mendapatkannya.
   ========================================================================== */
var PengawasPesanan = {
  _timer: null,
  _terakhirAmbil: 0,
  diperbarui: 0,

  // HANYA peran KASIR. Pemilik boleh membuka panel kasir, tetapi tidak
  // diawasi: pemilik yang sedang mengerjakan laporan tidak perlu dibunyikan
  // tiap ada pesanan masuk.
  boleh: function () {
    return !!(Sesi.me && Sesi.me.kedai_id && Sesi.me.peran === 'KASIR');
  },

  mulai: function () {
    if (this._timer || !this.boleh() || !CFG.REFRESH_KASIR_MS) return;
    var self = this;
    this._periksa(true);                       // sekali di awal untuk menyemai daftar
    // Denyut 5 detik hanya untuk mengecek apakah sudah waktunya; permintaan
    // jaringan tetap mengikuti tempo di _periksa.
    this._timer = setInterval(function () { self._periksa(false); }, 5000);
  },

  berhenti: function () {
    if (this._timer) { clearInterval(this._timer); this._timer = null; }
    JudulKedip.berhenti();
  },

  _periksa: function (awal) {
    if (!this.boleh()) return this.berhenti();

    // Tetap berjalan saat tab tersembunyi, hanya lebih jarang — kalau
    // berhenti, kasir yang sedang membuka aplikasi lain tidak akan tahu.
    var jeda = document.hidden
      ? (CFG.REFRESH_KASIR_SEMBUNYI_MS || CFG.REFRESH_KASIR_MS * 2)
      : CFG.REFRESH_KASIR_MS;
    if (!awal && Date.now() - this._terakhirAmbil < jeda) return;
    this._terakhirAmbil = Date.now();

    var self = this;
    Q('kasir.antrean', {}, { paksa: true }).then(function (d) {
      if (!d || !d.pesanan) return;
      self.diperbarui = Date.now();

      beriTahuPesananBaru(AntreanTerlihat.periksa(
        d.pesanan.filter(function (o) { return o.status_pesanan === 'BARU'; })));

      // Halaman antrean ikut tergambar ulang supaya kartunya tidak basi.
      if (Router.kini === 'antrean') Router.segarkanDiam();
    }).catch(function () { /* jaringan putus sesaat bukan alasan berhenti */ });
  }
};

// Kasir kembali melihat layar: judul berhenti berkedip, dan antrean disegarkan.
document.addEventListener('visibilitychange', function () {
  if (document.hidden) return;
  JudulKedip.berhenti();
  if (PengawasPesanan._timer) PengawasPesanan._periksa(false);
});

// Dimulai saat modul dimuat. Kalau sesi belum siap, dicoba sekali lagi.
PengawasPesanan.mulai();
if (!PengawasPesanan._timer) setTimeout(function () { PengawasPesanan.mulai(); }, 1500);

Router.daftar('antrean', {
  judul: 'Pesanan Masuk',
  peran: PERAN_KASIR,
  muat: function () { return [['kasir.antrean', {}], ['kasir.menu', {}]]; },

  render: function (ctx) {
    return Promise.all([Q('kasir.antrean', {}, { ttl: 12000 }), Q('kasir.menu', {})]).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], info = h[1];

      // Dicek SEBELUM disaring: pesanan baru harus terdeteksi walau kasir
      // sedang membuka tab "Selesai".
      beriTahuPesananBaru(AntreanTerlihat.periksa(
        d.pesanan.filter(function (o) { return o.status_pesanan === 'BARU'; })));

      var saring = ctx.st.saring || 'BARU',
          daftar = d.pesanan.filter(function (o) {
            return saring === 'SEMUA' || o.status_pesanan === saring;
          });

      var chips = [['BARU', 'Menunggu'], ['SELESAI', 'Selesai'],
                   ['DIBATALKAN', 'Dibatalkan'], ['SEMUA', 'Semua']];

      var html = '<div class="antara mb16">' +
          '<div class="chip-baris">' + chips.map(function (c) {
            var n = c[0] === 'SEMUA' ? d.pesanan.length : (d.ringkas[c[0].toLowerCase()] || 0);
            return '<button class="chip chip-gelap' + (saring === c[0] ? ' terpilih' : '') +
              '" data-saring="' + c[0] + '">' + c[1] + (n ? ' <b>' + n + '</b>' : '') + '</button>';
          }).join('') + '</div>' +
          '<div class="rata gap8">' +
            // Kontrol notifikasi hanya untuk kasir: pengawasnya memang tidak
            // berjalan untuk peran lain, jadi menampilkannya hanya menyesatkan.
            (PengawasPesanan.boleh()
              ? '<button class="ikon-btn" id="btn-bunyi" title="Bunyi pesanan baru" ' +
                  'aria-label="Bunyi pesanan baru">' +
                  ikon(Lonceng.nyala() ? 'bell' : 'bell-off', 20) + '</button>' +
                '<button class="btn btn-kedua btn-kecil" id="btn-dorong">' +
                  ikon('bell', 15) + ' ' +
                  (Dorong.aktif() ? 'Notifikasi Aktif' : 'Nyalakan Notifikasi') + '</button>'
              : '') +
            '<span class="pil">' + ikon('refresh', 14) + '<span id="umur">baru saja</span></span>' +
          '</div>' +
        '</div>';

      html += daftar.length
        ? '<div class="kasir-grid">' + daftar.map(kartuPesananKasir).join('') + '</div>'
        : kosong('inbox', 'Tidak ada pesanan di kategori ini',
            'Pesanan daring akan muncul di sini secara otomatis.');

      ctx.el.innerHTML = html;

      ctx.on('#btn-bunyi', 'click', function (e, t) {
        var nyala = !Lonceng.nyala();
        Lonceng.setNyala(nyala);
        t.innerHTML = ikon(nyala ? 'bell' : 'bell-off', 20);
        if (nyala) Lonceng.bunyi(true);          // contoh bunyinya, agar kasir tahu
        toast(nyala ? 'Bunyi pesanan baru dinyalakan.' : 'Bunyi dimatikan.', 'info');
      });

      ctx.on('#btn-dorong', 'click', function () { modalDorong(); });

      ctx.on('[data-saring]', 'click', function (e, t) {
        ctx.st.saring = t.getAttribute('data-saring');
        Router.tampilkan(true, true);
      });

      ctx.aksi({
        // Satu tombol: terima pesanan, tanyakan cara bayar, selesai.
        'terima': function (t) {
          var id = t.getAttribute('data-id'),
              o = d.pesanan.filter(function (x) { return x.id === id; })[0];
          if (o) modalBayar(o, info.bayar || {});
        },

        /* Pesanan yang sudah lunas: langsung ditutup tanpa modal pembayaran.
           Sebelumnya kasir menyetujui bukti, lalu masih ditanyai cara bayar
           dan uang diterima — satu pembayaran dikerjakan dua kali, dan
           jawaban bawaan TUNAI justru menimpa catatan transfer yang benar. */
        'selesai': function (t) {
          var id = t.getAttribute('data-id'), no = t.getAttribute('data-no');
          t.disabled = true;
          var oSel = d.pesanan.filter(function (x) { return x.id === id; })[0];
          T('kasir.terima', { pesanan_id: id })
            .then(function (r) {
              toast('Pesanan ' + (no || '') + ' selesai.', 'ok');
              setelahPesananSelesai(r, id, oSel && oSel.nama);
            })
            .catch(function (er) {
              t.disabled = false;
              toast(er.message, 'bad');
            });
        },

        // Periksa bukti bayar yang diunggah pelanggan.
        'bukti': function (t) {
          modalBukti(t.getAttribute('data-id'), t.getAttribute('data-no'));
        },

        // Cetak ulang struk pesanan yang sudah selesai.
        'struk': function (t) { modalStruk(t.getAttribute('data-id')); },

        'batal': function (t) {
          var id = t.getAttribute('data-id'), no = t.getAttribute('data-no');
          konfirmasi({
            judul: 'Batalkan Transaksi ' + no,
            peringatan: 'Transaksi tidak dihapus, hanya ditandai dibatalkan. ' +
                        'Cup promo pelanggan akan dikembalikan secara otomatis.',
            alasan: 'Alasan Pembatalan',
            alasanPh: 'mis. salah input item',
            ya: 'Batalkan Transaksi',
            bahaya: true
          }).then(function (alasan) {
            if (!alasan) return;
            T('kasir.batal', { pesanan_id: id, alasan: alasan }, {
              sesudah: [['kasir.antrean', {}]]
            }).then(function () {
              toast('Transaksi ' + no + ' dibatalkan.', 'ok');
              Router.muatUlang();
            }).catch(function (er) { toast(er.message, 'bad'); });
          });
        }
      });

      if (!ctx.pasang()) return;

      // Label umur halaman; pengawasan pesanan berjalan global di luar rute ini.
      ctx.nanti(function () {
        // Label umur saja — TIDAK memanggil jaringan. Pengambilan datanya
        // milik PengawasPesanan; kalau rute ini ikut memanggil, setiap kasir
        // yang membuka halaman antrean menggandakan permintaan ke server.
        var umur = ctx.el.querySelector('#umur');
        var t1 = setInterval(function () {
          if (!umur) return;
          var detik = Math.round((Date.now() - (PengawasPesanan.diperbarui || Date.now())) / 1000);
          umur.textContent = detik < 5 ? 'baru saja' : 'Diperbarui ' + detik + ' detik lalu';
        }, 5000);

        window.addEventListener('hashchange', function stop() {
          clearInterval(t1);
          window.removeEventListener('hashchange', stop);
        });
      });
    });
  }
});

function kelasStatusKartu(o) {
  if (o.status_pesanan === 'DIBATALKAN') return 's-bad';
  if (o.status_pesanan === 'KEDALUWARSA') return 's-netral';
  if (o.status_pesanan === 'SELESAI') return 's-ok';
  return 's-wait';
}

/**
 * Memeriksa bukti bayar satu pesanan.
 *
 * Gambarnya baru diunduh ketika kasir menekan Lihat, bukan ikut dimuat
 * bersama antrean: satu antrean bisa berisi puluhan pesanan berbukti, dan
 * memuat semuanya di depan berarti puluhan unduhan yang hampir seluruhnya
 * tidak pernah dibuka.
 */
function modalBukti(id, no) {
  Modal.buka({
    judul: 'Bukti Bayar ' + (no || ''),
    isi: '<div class="tengah" style="padding:28px 0">' +
      '<span class="putar"></span><div class="kecil redup-tx mt8">Mengambil bukti\u2026</div></div>',
    kaki: '<button class="btn btn-kedua" data-tutup>Tutup</button>',
    setelah: function (lap) {
      var isi = lap.querySelector('.modal-isi');

      T('kasir.bukti', { pesanan_id: id }, { diam: true }).then(function (b) {
        isi.innerHTML =
          '<img src="' + esc(b.dataUrl) + '" alt="Bukti bayar ' + esc(no || '') + '" ' +
            'class="bukti-gambar">' +
          '<div class="bantuan mt16">Cocokkan nominal dan waktu transfernya dengan pesanan ini. ' +
          'Menolak bukti <b>tidak membatalkan pesanan</b> \u2014 pelanggan bisa mengunggah ulang.</div>' +
          '';
        var kaki = lap.querySelector('.modal-kaki');
        if (kaki) {
          /* Dua pilihan menyetujui, bukan satu. Kalau pesanannya sudah siap
             diserahkan, "Setujui & Selesaikan" menutup transaksinya sekali
             tekan — tanpa itu kasir menyetujui bukti lalu masih harus
             menekan Selesaikan di kartu antrean untuk pembayaran yang
             sudah jelas lunas. Kalau pesanannya belum siap, "Setujui saja"
             mencatat uangnya tanpa menutup pesanan. */
          kaki.innerHTML =
            '<button class="btn btn-kedua" data-b="tolak">Tolak</button>' +
            '<button class="btn btn-kedua" data-b="setuju">Setujui saja</button>' +
            '<button class="btn btn-utama" data-b="selesai">Setujui &amp; Selesaikan</button>';
        }
      }).catch(function (er) {
        isi.innerHTML = '<div class="spanduk spanduk-bad">' + ikon('alert', 18) +
          '<div class="spanduk-isi">' + esc(er.message) + '</div></div>';
      });

      lap.addEventListener('click', function (e) {
        var t = e.target.closest('[data-b]');
        if (!t) return;

        var pilih = t.getAttribute('data-b');
        if (pilih === 'setuju' || pilih === 'selesai') {
          t.disabled = true;
          T('kasir.bukti.putuskan', { pesanan_id: id, setuju: true })
            .then(function () {
              // Pesanan ditutup hanya bila kasir memilih sekalian menyelesaikan.
              if (pilih !== 'selesai') return null;
              return T('kasir.terima', { pesanan_id: id });
            })
            .then(function (r) {
              Modal.tutup();
              toast(pilih === 'selesai'
                ? 'Pesanan ' + (no || '') + ' lunas dan selesai.'
                : 'Pembayaran ' + (no || '') + ' disetujui.', 'ok');
              if (pilih === 'selesai') setelahPesananSelesai(r, id, null);
              else Router.muatUlang();
            })
            .catch(function (er) {
              t.disabled = false;
              toast(er.message, 'bad');
            });
          return;
        }

        Modal.tutup();
        konfirmasi({
          judul: 'Tolak Bukti Bayar ' + (no || ''),
          peringatan: 'Pesanannya tetap di antrean. Pelanggan bisa mengunggah bukti lagi ' +
                      'setelah memperbaiki yang Anda sebutkan.',
          alasan: 'Alasan Penolakan',
          alasanPh: 'mis. nominalnya kurang Rp 5.000',
          ya: 'Tolak Bukti'
        }).then(function (alasan) {
          if (!alasan) return;
          return T('kasir.bukti.putuskan', { pesanan_id: id, setuju: false, alasan: alasan })
            .then(function () {
              toast('Bukti ditolak. Pesanan tetap di antrean.', 'ok');
              Router.muatUlang();
            });
        }).catch(function (er) { if (er && er.message) toast(er.message, 'bad'); });
      });
    }
  });
}

/**
 * Apa yang terjadi setelah sebuah pesanan selesai dibayar.
 *
 * Dipusatkan di sini karena ada TIGA jalur yang menyelesaikan pesanan:
 * pembayaran tunai di konter, tombol Selesaikan pada pesanan yang sudah
 * lunas, dan Setujui & Selesaikan di dalam bukti bayar. Sebelumnya hanya
 * jalur tunai yang menawarkan notanya, jadi kasir yang melayani pembayaran
 * daring harus mencarinya sendiri di daftar pesanan selesai.
 */
function setelahPesananSelesai(r, pesananId, namaPelanggan) {
  Router.muatUlang();

  // Voucher baru didahulukan: itu kabar yang harus disampaikan ke pelanggan
  // yang masih berdiri di depan kasir, dan notanya tetap bisa dibuka dari
  // kartu pesanan.
  if (r && r.voucher_baru > 0) {
    setTimeout(function () {
      modalVoucherBaru(namaPelanggan, r.voucher_baru, r.cup);
    }, 400);
    return;
  }

  if (!notaOtomatis()) return;      // dimatikan di perangkat ini
  setTimeout(function () { modalStruk(pesananId); }, 300);
}

function kartuPesananKasir(o) {
  var html = '<div class="pesanan-kartu ' + kelasStatusKartu(o) + '">';

  if (o.voucher_pelanggan > 0 && o.status_pesanan === 'BARU') {
    html += '<div class="pk-promo">' + ikon('gift', 16) +
      'Pelanggan punya ' + o.voucher_pelanggan + ' voucher</div>';
  }

  html += '<div class="pk-isi">' +
    '<div class="pk-atas"><span class="pk-no mono">' + esc(o.no_pesanan) + '</span>' +
      lencana(o.status_pesanan, o.status_pesanan === 'BARU' ? 'Menunggu' : null) + '</div>' +
    '<div class="pk-meta"><span>' + esc(jam(o.tgl_pesan)) + '</span>' +
      lencana(o.kanal) + '</div>' +
    '<div class="kecil">' + esc(o.nama || 'Pelanggan') +
      (o.no_hp ? ' · <span class="mono">' + esc(hpTampil(o.no_hp)) + '</span>' : '') + '</div>' +
    '<hr class="pk-garis">' +
    o.items.map(function (i) {
      return '<div class="pk-item"><span>' + i.jumlah + '× ' + esc(i.nama) +
        (i.gratis ? ' <span class="lencana l-promo">GRATIS</span>' : '') + '</span>' +
        '<span class="num">' + (i.gratis ? 'Rp 0' : rp(i.subtotal)) + '</span></div>';
    }).join('') +
    (o.antar
      ? '<div class="pk-antar">' + ikon('truck', 16) +
        '<div><div class="tebal kecil">DIANTAR</div>' +
        '<div class="kecil">' + esc(o.alamat_antar || '-') + '</div></div></div>'
      : '') +
    (o.catatan ? '<div class="pk-catatan">"' + esc(o.catatan) + '"</div>' : '') +
    '<hr class="pk-garis">' +
    '<div class="antara"><div><div class="kecil redup-tx">Total Bayar</div>' +
      '<div class="tebal num" style="font-size:18px">' + rp(o.total) + '</div></div>' +
      '<div class="rata gap8">' +
        (o.status_pesanan === 'SELESAI'
          ? lencana(o.metode_bayar || 'TUNAI') + lencana('TERVERIFIKASI', 'Lunas')
          : (o.metode_bayar ? lencana(o.metode_bayar) : '') +
            lencana(o.status_bayar || 'BELUM_BAYAR')) +
      '</div></div>';

  /* Bukti bayar pelanggan. Sengaja TIDAK ditampilkan sebagai gambar di
     dalam kartu: antrean bisa berisi puluhan pesanan, dan memuat setiap
     bukti berarti puluhan unduhan gambar yang hampir semuanya tidak
     dilihat. Kasir membukanya saat perlu. */
  if (o.punya_bukti && o.status_pesanan !== 'DIBATALKAN') {
    // Setelah disetujui, kotaknya berhenti menyuruh memeriksa: kalimat yang
    // tidak ikut berubah membuat kasir mengira masih ada yang harus dikerjakan.
    var sudahCek = o.status_bayar === 'TERVERIFIKASI';
    html += '<div class="pk-bukti' + (sudahCek ? ' selesai' : '') + '">' + ikon('image', 16) +
      '<div class="pk-bukti-teks"><div class="tebal kecil">' +
        (sudahCek ? 'Bukti bayar disetujui' : 'Bukti bayar masuk') + '</div>' +
        '<div class="kecil redup-tx">' +
        (sudahCek ? 'Pembayaran sudah tercatat lunas.' : 'Periksa dulu sebelum pesanan diselesaikan.') +
        '</div></div>' +
      '<button class="btn btn-kedua btn-kecil" data-aksi="bukti" data-id="' + esc(o.id) +
        '" data-no="' + esc(o.no_pesanan) + '">Lihat</button></div>';
  }

  if (o.status_pesanan === 'DIBATALKAN') {
    html += '<div class="spanduk spanduk-bad mt16" style="margin-bottom:0;padding:10px 12px">' +
      ikon('info', 16) + '<div class="spanduk-isi kecil">' + esc(o.alasan_batal) + '</div></div>';
  } else if (o.status_pesanan === 'SELESAI') {
    html += '<div class="pk-aksi">' +
      (o.uang_diterima > 0
        ? '<div class="kecil redup-tx" style="flex:1">Uang ' + rp(o.uang_diterima) +
          ' · kembali ' + rp(Math.max(0, o.uang_diterima - o.total)) + '</div>'
        : '<div style="flex:1"></div>') +
      '<button class="btn btn-kedua btn-kecil" data-aksi="struk" data-id="' + esc(o.id) + '">' +
        ikon('printer', 16) + ' Struk</button>' +
      '<button class="btn btn-kedua btn-kecil" data-aksi="batal" data-id="' + esc(o.id) +
      '" data-no="' + esc(o.no_pesanan) + '">Batalkan</button></div>';
  } else {
    /* Pesanan yang pembayarannya sudah terverifikasi tidak lagi menanyakan
       cara bayar: uangnya sudah masuk dan tercatat. Satu tombol menutup
       transaksinya. */
    var lunas = o.status_bayar === 'TERVERIFIKASI';
    html += '<div class="pk-aksi">' +
      '<button class="btn btn-kedua" data-aksi="batal" data-id="' + esc(o.id) +
        '" data-no="' + esc(o.no_pesanan) + '">Batalkan</button>' +
      (lunas
        ? '<button class="btn btn-utama" data-aksi="selesai" data-id="' + esc(o.id) +
            '" data-no="' + esc(o.no_pesanan) + '">' +
            ikon('check', 18) + ' Selesaikan</button>'
        : '<button class="btn btn-utama" data-aksi="terima" data-id="' + esc(o.id) + '">' +
            ikon('cash', 18) + ' Terima &amp; Bayar</button>') +
    '</div>';
  }

  return html + '</div></div>';
}

/* --------------------------------------------------------------------------
   Modal pembayaran: kasir menanyakan cara bayar, kalkulator menghitung
   kembalian, lalu pesanan langsung selesai dalam satu panggilan.
   -------------------------------------------------------------------------- */
function modalBayar(o, bayarInfo) {
  var metode = 'TUNAI',
      uang = 0,
      total = o.total,
      gratisItemId = null,
      sudahAdaGratis = o.items.some(function (i) { return i.gratis; });

  /** Ringkasan item + total, digambar ulang saat voucher dipakai. */
  function ringkasanHtml() {
    return o.items.map(function (i) {
      var jadiGratis = i.id === gratisItemId;
      return '<div class="ringkas-baris"><span>' +
          (jadiGratis && i.jumlah > 1 ? (i.jumlah - 1) + '× ' + esc(i.nama) +
            '<br><span class="lencana l-promo">1× GRATIS</span>'
            : i.jumlah + '× ' + esc(i.nama) +
              (jadiGratis || i.gratis ? ' <span class="lencana l-promo">GRATIS</span>' : '')) +
        '</span><span class="num">' +
          (i.gratis ? 'Rp 0'
            : (jadiGratis ? (i.jumlah > 1 ? rp(i.subtotal - i.harga) : 'Rp 0')
                          : rp(i.subtotal))) +
        '</span></div>';
    }).join('') +
      '<div class="ringkas-total"><span>Total</span>' +
      '<span class="num" id="mb-total">' + rp(total) + '</span></div>';
  }

  /** Blok voucher: pemberitahuan, lalu daftar item yang bisa digratiskan. */
  function voucherHtml(mode) {
    if (sudahAdaGratis || !(o.voucher_pelanggan > 0) || !o.no_hp) return '';

    if (gratisItemId) {
      return '<div class="promo-sorot mb16">' + ikon('gift', 20) +
        '<div class="tx">Voucher dipakai — 1 gelas gratis</div>' +
        '<button class="btn btn-kecil btn-kedua" data-aksi-v="batal">Batal</button></div>';
    }
    if (mode === 'pilih') {
      /* Pemilik bisa membatasi produk mana yang boleh diambil gratis. Item di
         luar daftar itu tetap DITAMPILKAN, tapi tidak bisa dipilih dan diberi
         alasannya — disembunyikan begitu saja akan membuat kasir mengira
         pesanannya tidak lengkap, dan pelanggan tidak mendapat penjelasan. */
      var bisa = o.items.filter(function (i) { return !i.gratis && i.boleh_klaim !== false; }),
          takBisa = o.items.filter(function (i) { return !i.gratis && i.boleh_klaim === false; });

      return '<div class="kartu kartu-pad mb16" style="border-color:var(--caramel)">' +
        '<div class="tebal mb8">Gelas mana yang digratiskan?</div>' +
        (bisa.length ? '' :
          '<div class="spanduk spanduk-wait mb8">' + ikon('info', 18) +
          '<div class="spanduk-isi">Tidak ada item di pesanan ini yang termasuk produk ' +
          'yang bisa diklaim gratis. Voucher pelanggan tetap tersimpan dan bisa ' +
          'dipakai di pembelian berikutnya.</div></div>') +
        bisa.map(function (i) {
          return '<div class="radio-kartu" data-aksi-v="pilih" data-item="' + esc(i.id) + '">' +
            '<div class="radio-bulat"></div><div style="flex:1">' +
            '<div class="radio-judul">' + esc(i.nama) + '</div>' +
            '<div class="radio-ket">' + rp(i.harga) + ' · dipesan ' + i.jumlah + '</div></div></div>';
        }).join('') +
        takBisa.map(function (i) {
          return '<div class="radio-kartu mati-klaim">' +
            '<div class="radio-bulat"></div><div style="flex:1">' +
            '<div class="radio-judul">' + esc(i.nama) + '</div>' +
            '<div class="radio-ket">Tidak termasuk produk yang bisa diklaim</div></div></div>';
        }).join('') +
        '<button class="btn btn-hantu btn-kecil btn-penuh" data-aksi-v="tutup">' +
        (bisa.length ? 'Batal' : 'Tutup') + '</button></div>';
    }
    return '<div class="promo-sorot mb16">' + ikon('gift', 20) +
      '<div class="tx">Pelanggan punya ' + o.voucher_pelanggan + ' gelas gratis</div>' +
      '<button class="btn btn-kecil btn-utama" data-aksi-v="buka">Gunakan</button></div>';
  }

  function panelUang() {
    if (metode !== 'TUNAI') {
      if (metode === 'TRANSFER') {
        return '<div class="ringkas-kotak"><div class="kecil redup-tx mb8">Rekening tujuan</div>' +
          '<div class="mono tebal" style="font-size:17px">' +
          esc(bayarInfo.rekening || 'Rekening belum diisi di Profil Kedai') + '</div>' +
          (bayarInfo.rekening ? '<button class="btn btn-kedua btn-kecil mt8" id="mb-salin">' +
            ikon('copy', 16) + ' Salin</button>' : '') + '</div>';
      }
      return '<div class="ringkas-kotak tengah" id="mb-qris">' +
        (bayarInfo.qris
          ? '<div class="kecil redup-tx mb8">Tunjukkan QRIS ini ke pelanggan</div>' +
            '<div class="putar"></div>'
          : '<div class="redup-tx">' + ikon('qr', 36) +
            '<div class="kecil mt8">QRIS belum diunggah di Profil Kedai.</div></div>') + '</div>';
    }

    // Tombol nominal cepat: uang pas, lalu pembulatan ke atas pecahan umum
    var saran = [];
    [5000, 10000, 20000, 50000, 100000].forEach(function (n) {
      var bulat = Math.ceil(total / n) * n;
      if (total > 0 && bulat !== total && saran.indexOf(bulat) < 0) saran.push(bulat);
    });
    saran = saran.sort(function (a, b) { return a - b; }).slice(0, 4);

    return '<div class="grup"><label class="label" for="mb-uang">Uang Diterima ' +
        '<span class="wajib">*</span></label>' +
        '<input class="input num" id="mb-uang" inputmode="numeric" placeholder="0" value="' +
        (uang || '') + '" style="font-size:20px;font-weight:700"></div>' +
      '<div class="chip-baris mb16">' +
        (total > 0 ? '<button class="chip" data-uang="' + total + '">Uang Pas</button>' : '') +
        saran.map(function (n) {
          return '<button class="chip" data-uang="' + n + '">' + rp(n) + '</button>';
        }).join('') + '</div>' +
      // Total sudah tampil di ringkasan pesanan, dan uang diterima sudah terlihat
      // di kolom isian tepat di atas. Yang tersisa hanya satu angka yang benar-benar
      // dibutuhkan kasir: kembaliannya.
      '<div class="antara" style="padding:14px 16px;background:var(--oat);border-radius:var(--r-kartu)">' +
        '<span class="tebal" id="mb-lb">Kembalian</span>' +
        '<span class="num" id="mb-nilai" style="font-size:27px;font-weight:700">Rp 0</span>' +
      '</div>';
  }

  /** Satu-satunya tempat kembalian dihitung dan digambar. */
  function hitungKembalian(lap) {
    var lb = lap.querySelector('#mb-lb'),
        nilai = lap.querySelector('#mb-nilai');
    if (!nilai) return;

    var kurang = uang > 0 && uang < total,
        hasil = uang > 0 ? Math.abs(uang - total) : 0;

    lb.textContent = kurang ? 'Kurang' : 'Kembalian';
    nilai.textContent = rp(hasil);
    nilai.style.color = kurang ? 'var(--bad-tx)' : 'var(--ok-tx)';
    perbaruiTombol(lap);
  }

  /** Transaksi tidak boleh diselesaikan sebelum pembayarannya masuk. */
  function cukupBayar() {
    if (metode !== 'TUNAI') return true;     // transfer/QRIS dipastikan kasir sendiri
    if (total <= 0) return true;
    return uang >= total;
  }

  function perbaruiTombol(lap) {
    var btn = lap.querySelector('#mb-simpan');
    if (!btn) return;
    var bisa = cukupBayar();
    btn.disabled = !bisa;
    btn.classList.toggle('mati', !bisa);
    btn.textContent = bisa ? 'Terima & Selesaikan' : 'Uang Belum Cukup';
  }

  Modal.buka({
    judul: 'Pembayaran — ' + o.no_pesanan,
    isi: '<div id="mb-voucher">' + voucherHtml() + '</div>' +
      '<div class="ringkas-kotak mb16" id="mb-ringkas">' + ringkasanHtml() + '</div>' +
      '<label class="label">Cara Pembayaran</label>' +
      '<div class="chip-baris mb16" id="mb-metode">' +
        ['TUNAI', 'TRANSFER', 'QRIS'].map(function (m, i) {
          return '<button class="chip chip-gelap' + (i === 0 ? ' terpilih' : '') +
            '" data-m="' + m + '">' + labelStatus(m) + '</button>';
        }).join('') + '</div>' +
      '<div id="mb-panel">' + panelUang() + '</div>',
    kaki: '<button class="btn btn-kedua" data-tutup>Batal</button>' +
          '<button class="btn btn-utama btn-besar" id="mb-simpan">Terima &amp; Selesaikan</button>',

    setelah: function (lap) {
      function gambarVoucher(mode) {
        var el = lap.querySelector('#mb-voucher');
        if (el) el.innerHTML = voucherHtml(mode);
      }
      function gambarRingkas() {
        var el = lap.querySelector('#mb-ringkas');
        if (el) el.innerHTML = ringkasanHtml();
      }
      function gambarPanel() {
        lap.querySelector('#mb-panel').innerHTML = panelUang();
        if (metode === 'TUNAI') hitungKembalian(lap);
        else perbaruiTombol(lap);
        if (metode === 'QRIS' && bayarInfo.qris) muatQrisModal(lap, bayarInfo.qris);
      }

      lap.addEventListener('click', function (e) {
        var m = e.target.closest('[data-m]');
        if (m) {
          metode = m.getAttribute('data-m');
          uang = 0;
          Array.prototype.forEach.call(lap.querySelectorAll('[data-m]'), function (c) {
            c.classList.toggle('terpilih', c === m);
          });
          gambarPanel();
          return;
        }
        var u = e.target.closest('[data-uang]');
        if (u) {
          uang = parseInt(u.getAttribute('data-uang'), 10) || 0;
          var inp = lap.querySelector('#mb-uang');
          if (inp) inp.value = uang;          // isi kolom, jangan gambar ulang panel
          hitungKembalian(lap);
          return;
        }
        var s = e.target.closest('#mb-salin');
        if (s) { salin(bayarInfo.rekening); return; }

        var v = e.target.closest('[data-aksi-v]');
        if (!v) return;
        var aksi = v.getAttribute('data-aksi-v');

        if (aksi === 'buka')  { gambarVoucher('pilih'); return; }
        if (aksi === 'tutup') { gambarVoucher(); return; }

        if (aksi === 'pilih') {
          var id = v.getAttribute('data-item'),
              item = o.items.filter(function (x) { return x.id === id; })[0];
          if (!item) return;
          gratisItemId = id;
          total = Math.max(0, o.total - item.harga);
          gambarVoucher(); gambarRingkas(); hitungKembalian(lap);
          toast('1 gelas ' + item.nama + ' digratiskan.', 'wait');
          return;
        }
        if (aksi === 'batal') {
          gratisItemId = null;
          total = o.total;
          gambarVoucher(); gambarRingkas(); hitungKembalian(lap);
        }
      });

      lap.addEventListener('input', function (e) {
        if (!e.target.matches('#mb-uang')) return;
        uang = parseInt(String(e.target.value).replace(/\D/g, ''), 10) || 0;
        hitungKembalian(lap);
      });

      lap.querySelector('#mb-simpan').addEventListener('click', function (e) {
        var btn = e.target.closest('button');
        if (!cukupBayar()) {
          var inp = lap.querySelector('#mb-uang');
          if (inp) inp.focus();
          return toast(uang === 0
            ? 'Masukkan dulu uang yang diterima dari pelanggan.'
            : 'Uang diterima kurang ' + rp(total - uang) + ' dari total.', 'bad');
        }
        btn.disabled = true;
        btn.innerHTML = '<span class="putar" style="width:18px;height:18px;border-width:2px"></span> Menyimpan…';

        T('kasir.terima', {
          pesanan_id: o.id, metode_bayar: metode, uang_diterima: uang,
          gratis_item_id: gratisItemId || ''
        }, { sesudah: [['kasir.antrean', {}]] })
          .then(function (r) {
            Modal.tutup();
            toast('Pesanan ' + r.no_pesanan + ' selesai' +
              (r.kembalian > 0 ? ' · Kembalian ' + rp(r.kembalian) : ''), 'ok');
            setelahPesananSelesai(r, o.id, o.nama);
          })
          .catch(function (er) {
            btn.disabled = false;
            perbaruiTombol(lap);
            toast(er.message, 'bad');
          });
      });

      hitungKembalian(lap);
      var fokus = lap.querySelector('#mb-uang');
      if (fokus) fokus.focus();
    }
  });
}

function muatQrisModal(lap, fileId) {
  T('file.lihat', { file_id: fileId }, { diam: true }).then(function (f) {
    var kotak = lap.querySelector('#mb-qris');
    if (!kotak) return;
    kotak.innerHTML = '<div class="kecil redup-tx mb8">Tunjukkan QRIS ini ke pelanggan</div>' +
      '<img src="' + f.dataUrl + '" alt="QRIS" style="max-width:240px;margin:0 auto;border-radius:10px">';
  }).catch(function () {
    var kotak = lap.querySelector('#mb-qris');
    if (kotak) kotak.innerHTML = '<div class="kecil redup-tx">QRIS tidak dapat dimuat.</div>';
  });
}

/* ==========================================================================
   KASIR CEPAT — hanya MENCATAT pesanan
   --------------------------------------------------------------------------
   Dipakai untuk pelanggan yang memesan langsung di konter, bukan lewat HP.
   Hasilnya masuk ke antrean Pesanan Masuk sama seperti pesanan daring, lalu
   dibayar dan diselesaikan dari sana. Tidak ada pembayaran di layar ini.
   ========================================================================== */
/* Stok menu sebagai angka; menu tanpa pelacakan dianggap tak terbatas. */
function angka0(v) { var n = parseInt(v, 10); return isNaN(n) ? 0 : n; }
function angkaStok(m) { return m && m.lacak_stok ? angka0(m.stok) : Infinity; }

var POS = {
  items: [],          // { menu_id, nama, harga, jumlah }
  pelanggan: null,
  nama: '',
  diskon: 0,

  reset: function () {
    this.items = []; this.pelanggan = null; this.nama = ''; this.diskon = 0;
    this.simpan();
  },
  simpan: function () {
    try {
      sessionStorage.setItem('pos', JSON.stringify({
        items: this.items, pelanggan: this.pelanggan, nama: this.nama, diskon: this.diskon
      }));
    } catch (e) {}
  },
  pulihkan: function () {
    try {
      var s = JSON.parse(sessionStorage.getItem('pos') || 'null');
      if (s) {
        this.items = s.items || [];
        this.pelanggan = s.pelanggan || null;
        this.nama = s.nama || '';
        this.diskon = s.diskon || 0;
      }
    } catch (e) {}
  },
  tambah: function (m) {
    var ada = this.items.filter(function (i) { return i.menu_id === m.id; })[0],
        sudah = ada ? ada.jumlah : 0;
    /* Server tetap yang menegakkan batas stok — ini hanya mencegah kasir
       menyusun pesanan yang sudah pasti ditolak nanti, saat pelanggan sudah
       menunggu di depan konter. Batasnya dibaca dari menu yang sama yang
       dipakai menggambar petak, jadi angkanya selalu sinkron dengan layar. */
    if (m.lacak_stok && sudah >= angkaStok(m)) {
      toast('Stok "' + m.nama + '" tinggal ' + angkaStok(m) + '.', 'bad');
      return;
    }
    if (ada) ada.jumlah++;
    else this.items.push({ menu_id: m.id, nama: m.nama, harga: m.harga, jumlah: 1,
                           lacak_stok: true, stok: angkaStok(m) });
    this.simpan();
  },
  ubah: function (idx, d) {
    var i = this.items[idx];
    if (!i) return;
    if (d > 0 && i.lacak_stok && i.jumlah >= angka0(i.stok)) {
      toast('Stok "' + i.nama + '" tinggal ' + angka0(i.stok) + '.', 'bad');
      return;
    }
    i.jumlah += d;
    if (i.jumlah <= 0) this.items.splice(idx, 1);
    this.simpan();
  },
  subtotal: function () {
    return this.items.reduce(function (s, i) { return s + i.harga * i.jumlah; }, 0);
  },
  total: function () { return Math.max(0, this.subtotal() - this.diskon); },
  jumlahMenu: function (menuId) {
    return this.items.reduce(function (s, i) { return s + (i.menu_id === menuId ? i.jumlah : 0); }, 0);
  },
  /** Pelanggan sudah dikenal namanya? Kalau belum, kasir harus mengisinya sekali. */
  butuhNama: function () {
    if (!this.pelanggan || !this.pelanggan.no_hp) return false;
    return !this.pelanggan.ditemukan && !this.nama.trim();
  }
};

Router.daftar('pos', {
  judul: 'Kasir Cepat',
  peran: PERAN_KASIR,
  penuh: true,
  muat: function () { return [['kasir.menu', {}]]; },

  render: function (ctx) {
    POS.pulihkan();
    return Q('kasir.menu', {}).then(function (d) {
      if (ctx.basi()) return;

      var kat = ctx.st.kat || 'semua',
          cari = (ctx.st.cari || '').toLowerCase();

      function daftarMenu() {
        return d.menu.filter(function (m) {
          if (kat !== 'semua' && m.kategori_id !== kat) return false;
          if (cari && m.nama.toLowerCase().indexOf(cari) < 0) return false;
          return true;
        });
      }

      function panelKanan() {
        var sub = POS.subtotal(), tot = POS.total(), p = POS.pelanggan;
        var h = '';

        // --- Pelanggan (opsional, hanya untuk kartu promo) ---
        h += '<div class="pos-bagian">' +
          '<label class="label" for="pos-hp">Nomor HP <span class="redup-tx">(opsional, untuk promo)</span></label>' +
          '<div class="rata"><input class="input" id="pos-hp" type="tel" inputmode="numeric" ' +
            'placeholder="08xxxxxxxxxx" value="' + esc(p ? p.no_hp : '') + '">' +
          '<button class="btn btn-kedua btn-kecil" id="pos-cek">Cek</button></div>';

        if (p && p.ditemukan) {
          h += '<div class="ringkas-kotak mt8 kecil">' +
            '<b>' + esc(p.nama) + '</b> · ' + p.cup + ' dari ' + p.syarat + ' cup' +
            (p.voucher > 0 ? ' · <span class="lencana l-promo">' + p.voucher + ' gelas gratis</span>' : '') +
            '</div>' +
            (p.voucher > 0
              ? '<div class="bantuan mt8">' + ikon('gift', 13) +
                ' Voucher ditukarkan saat pembayaran di Pesanan Masuk.</div>'
              : '');
        } else if (p && !p.ditemukan) {
          h += '<div class="grup mt8"><label class="label" for="pos-nama">Nama Pelanggan ' +
            '<span class="wajib">*</span></label>' +
            '<input class="input" id="pos-nama" placeholder="Nama pelanggan baru" value="' +
            esc(POS.nama) + '">' +
            '<div class="bantuan">Nomor ini baru pertama kali memesan. Cukup sekali saja — ' +
            'pembelian berikutnya tinggal nomor HP.</div></div>';
        }
        h += '</div>';

        // --- Item ---
        h += '<div class="pos-item-wadah">';
        if (!POS.items.length) {
          h += '<div class="kosong kecil">Belum ada item.<br>Ketuk menu di sebelah kiri.</div>';
        } else {
          h += POS.items.map(function (i, idx) {
            return '<div class="pos-item">' +
              '<div class="nm">' + esc(i.nama) +
                '<div class="kecil redup-tx">@ ' + rp(i.harga) + '</div></div>' +
              '<div class="stepper">' +
                '<button data-kurang="' + idx + '">−</button><span class="n">' + i.jumlah + '</span>' +
                '<button data-tambah="' + idx + '">+</button></div>' +
              '<div class="hr">' + rp(i.harga * i.jumlah) + '</div>' +
              '<button class="ikon-btn" data-hapus="' + idx + '">' + ikon('x', 18) + '</button>' +
            '</div>';
          }).join('');
        }
        h += '</div>';

        // --- Total & simpan ---
        h += '<div class="pos-kaki">' +
          '<div class="ringkas-kotak">' +
            '<div class="ringkas-baris"><span>Subtotal</span><span class="num">' + rp(sub) + '</span></div>' +
            (d.boleh_diskon
              ? '<div class="ringkas-baris"><span>Diskon Manual</span>' +
                '<input class="input num" id="pos-diskon" style="width:120px;min-height:34px;text-align:right" ' +
                'inputmode="numeric" value="' + POS.diskon + '"></div>'
              : '<div class="ringkas-baris baris-kunci"><span>' + ikon('key', 13) +
                ' Diskon Manual <span class="kecil">(hanya pemilik)</span></span><span class="num">− Rp 0</span></div>') +
            '<div class="ringkas-total"><span>TOTAL</span><span class="num">' + rp(tot) + '</span></div>' +
          '</div>' +
          '<div class="spanduk spanduk-info mt16" style="margin-bottom:0;padding:10px 12px">' +
            ikon('info', 16) + '<div class="spanduk-isi kecil">Pesanan masuk ke antrean. ' +
            'Pembayaran dilakukan di <b>Pesanan Masuk</b>.</div></div>' +
          '<button class="btn btn-utama btn-penuh btn-besar mt16" id="pos-simpan" style="min-height:58px">' +
            ikon('inbox', 20) + ' Kirim ke Antrean</button>' +
          '<button class="btn btn-hantu btn-penuh btn-kecil mt8" id="pos-kosong">Kosongkan</button>' +
        '</div>';

        return h;
      }

      function gambarKanan() {
        var el = ctx.el.querySelector('.pos-kanan');
        if (el) el.innerHTML = panelKanan();
      }

      ctx.el.innerHTML = '<div class="pos">' +
        '<div class="pos-kiri">' +
          '<div class="cari-bungkus mb16">' + ikon('search', 18) +
            '<input class="input" id="pos-cari" placeholder="Cari menu…" value="' + esc(ctx.st.cari || '') + '"></div>' +
          '<div class="chip-baris">' +
            '<button class="chip chip-gelap' + (kat === 'semua' ? ' terpilih' : '') + '" data-kat="semua">Semua</button>' +
            d.kategori.map(function (c) {
              return '<button class="chip chip-gelap' + (kat === c.id ? ' terpilih' : '') +
                '" data-kat="' + esc(c.id) + '">' + esc(c.nama) + '</button>';
            }).join('') + '</div>' +
          '<div class="menu-petak" id="petak"></div>' +
        '</div>' +
        '<div class="pos-kanan">' + panelKanan() + '</div>' +
      '</div>';

      // Kedai yang belum mengunggah foto sama sekali tidak perlu diberi deretan
      // kotak kosong — petaknya dibiarkan ringkas seperti semula.
      var adaFoto = d.menu.some(function (m) { return !!m.foto; });

      function gambarPetak() {
        var el = ctx.el.querySelector('#petak'),
            list = daftarMenu();
        el.innerHTML = list.length ? list.map(function (m) {
          var n = POS.jumlahMenu(m.id);
          return '<button class="petak' + (m.habis ? ' mati' : (n ? ' ada' : '')) + '" data-menu="' + esc(m.id) + '"' +
            (m.habis ? ' disabled' : '') + '>' +
            (adaFoto
              ? '<span class="petak-foto">' +
                  (m.foto ? '<img data-foto="' + esc(m.foto) + '" alt="">' : ikon('package', 26)) +
                '</span>'
              : '') +
            '<div class="antara"><span class="pn">' + esc(m.nama) + '</span>' +
            (m.habis ? '<span class="lencana l-bad">Habis</span>' : (n ? '<span class="petak-jml">' + n + '</span>' : '')) +
            '</div><span class="ph">' + rp(m.harga) +
            /* Kasir melihat sisanya di petak, bukan baru tahu saat pesanan
               ditolak. Yang sudah masuk keranjang ikut dikurangi, supaya
               angkanya adalah sisa yang benar-benar masih bisa diambil. */
            (m.lacak_stok && !m.habis
              ? '<span class="petak-stok' + ((m.stok - n) <= 3 ? ' tipis' : '') + '">sisa ' +
                Math.max(0, m.stok - n) + '</span>'
              : '') +
            '</span></button>';
        }).join('') : kosong('search', 'Menu tidak ditemukan');

        // Foto yang sudah pernah dimuat dipasang dari cache tanpa panggilan
        // server, jadi mengetik di kotak cari tidak menarik ulang gambar.
        if (adaFoto) {
          muatFotoDalam(el, function (id) {
            return T('file.lihat', { file_id: id }, { diam: true });
          });
        }
      }
      gambarPetak();

      // --- Menu ---
      ctx.on('[data-menu]', 'click', function (e, t) {
        var m = d.menu.filter(function (x) { return x.id === t.getAttribute('data-menu'); })[0];
        if (!m || m.habis) return;
        simpanNama();
        POS.tambah(m);                       // pembaruan optimistis, tanpa panggilan server
        gambarPetak(); gambarKanan();
      });
      ctx.on('[data-kat]', 'click', function (e, t) {
        kat = t.getAttribute('data-kat'); ctx.st.kat = kat;
        Array.prototype.forEach.call(ctx.el.querySelectorAll('[data-kat]'), function (b) {
          b.classList.toggle('terpilih', b.getAttribute('data-kat') === kat);
        });
        gambarPetak();
      });
      ctx.on('#pos-cari', 'input', debounce(function (e) {
        cari = e.target.value.toLowerCase(); ctx.st.cari = e.target.value;
        gambarPetak();
      }, 180));

      // --- Panel kanan ---
      function simpanNama() {
        var el = ctx.el.querySelector('#pos-nama');
        if (el) { POS.nama = el.value; POS.simpan(); }
      }

      ctx.on('[data-kurang]', 'click', function (e, t) { simpanNama(); POS.ubah(+t.getAttribute('data-kurang'), -1); gambarPetak(); gambarKanan(); });
      ctx.on('[data-tambah]', 'click', function (e, t) { simpanNama(); POS.ubah(+t.getAttribute('data-tambah'), 1); gambarPetak(); gambarKanan(); });
      ctx.on('[data-hapus]', 'click', function (e, t) {
        simpanNama(); POS.items.splice(+t.getAttribute('data-hapus'), 1); POS.simpan();
        gambarPetak(); gambarKanan();
      });
      ctx.on('#pos-nama', 'input', function (e) { POS.nama = e.target.value; POS.simpan(); });
      ctx.on('#pos-diskon', 'change', function (e) {
        POS.diskon = parseInt(String(e.target.value).replace(/\D/g, ''), 10) || 0;
        POS.simpan(); gambarKanan();
      });

      ctx.on('#pos-cek', 'click', function () {
        var hp = ctx.el.querySelector('#pos-hp').value.replace(/\D/g, '');
        if (hp.length < 9) return toast('Nomor HP tidak valid.', 'bad');
        Q('kasir.cekPelanggan', { no_hp: hp }, { ttl: 5000 }).then(function (p) {
          POS.pelanggan = p;
          if (p.ditemukan) POS.nama = p.nama || '';
          POS.simpan(); gambarKanan();

          if (p.ditemukan && p.voucher > 0) {
            // Cukup cup: beri tahu kasir lewat pop-up, bukan toast yang mudah terlewat
            modalVoucherSiap(p, null);
          } else if (!p.ditemukan) {
            toast('Pelanggan baru — mohon isi namanya.', 'info');
            var nm = ctx.el.querySelector('#pos-nama');
            if (nm) nm.focus();
          } else {
            toast(p.nama + ' · ' + p.cup + ' dari ' + p.syarat + ' cup', 'info');
          }
        }).catch(function (er) { toast(er.message, 'bad'); });
      });
      ctx.on('#pos-hp', 'keydown', function (e) { if (e.key === 'Enter') ctx.el.querySelector('#pos-cek').click(); });

      ctx.on('#pos-kosong', 'click', function () {
        POS.reset(); gambarPetak(); gambarKanan();
      });

      ctx.on('#pos-simpan', 'click', function (e, btn) {
        simpanNama();
        if (!POS.items.length) return toast('Belum ada item.', 'wait');

        var hp = ctx.el.querySelector('#pos-hp').value.replace(/\D/g, '');
        if (hp && hp.length < 9) return toast('Nomor HP tidak valid. Kosongkan bila tidak dipakai.', 'bad');
        if (POS.butuhNama()) {
          toast('Isi dulu nama pelanggan baru ini.', 'bad');
          var nm = ctx.el.querySelector('#pos-nama');
          if (nm) nm.focus();
          return;
        }

        btn.disabled = true;
        btn.innerHTML = '<span class="putar" style="width:18px;height:18px;border-width:2px"></span> Menyimpan…';

        var idem = 'pos-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
        T('kasir.pos.simpan', {
          no_hp: hp,
          nama: POS.nama.trim(),
          diskon_manual: POS.diskon,
          token_idem: idem,
          items: POS.items.map(function (i) { return { menu_id: i.menu_id, jumlah: i.jumlah }; })
        }, { sesudah: [['kasir.antrean', {}], ['kasir.menu', {}]] })
          .then(function (r) {
            POS.reset();
            toast('Pesanan ' + r.no_pesanan + ' masuk antrean.', 'ok', {
              label: 'Buka Pesanan Masuk',
              fn: function () { Router.pergi('antrean'); }
            });
            Router.muatUlang();
          })
          .catch(function (er) {
            btn.disabled = false;
            btn.innerHTML = 'Kirim ke Antrean';
            // Keranjang TIDAK dikosongkan — kasir bisa coba lagi tanpa mengetik ulang
            if (er.code === 'BUTUH_NAMA') {
              toast(er.message, 'bad');
              var el = ctx.el.querySelector('#pos-nama');
              if (el) el.focus();
            } else {
              toast(er.message + ' Isi keranjang tetap tersimpan.', 'bad');
            }
          });
      });

      ctx.pasang();
    });
  }
});
/* ==========================================================================
   KETERSEDIAAN MENU
   ========================================================================== */
Router.daftar('ketersediaan', {
  judul: 'Ketersediaan Menu',
  peran: PERAN_KASIR,
  muat: function () { return [['kasir.menu', {}]]; },

  render: function (ctx) {
    return Q('kasir.menu', {}).then(function (d) {
      if (ctx.basi()) return;
      var cari = (ctx.st.cari || '').toLowerCase(),
          katMap = {};
      d.kategori.forEach(function (c) { katMap[c.id] = c.nama; });

      var grup = {};
      d.menu.forEach(function (m) {
        if (cari && m.nama.toLowerCase().indexOf(cari) < 0) return;
        var k = katMap[m.kategori_id] || 'Lainnya';
        (grup[k] = grup[k] || []).push(m);
      });

      var html = '<div class="antara mb16">' +
          '<h2>Ketersediaan Menu</h2>' +
          '<div class="cari-bungkus" style="max-width:280px">' + ikon('search', 18) +
          '<input class="input" id="cari" placeholder="Cari menu" value="' + esc(ctx.st.cari || '') + '"></div>' +
        '</div>' +
        '<div class="spanduk spanduk-info">' + ikon('info', 18) +
          '<div class="spanduk-isi">Perubahan tampil di halaman pelanggan dalam waktu 1 menit.</div></div>';

      var kunci = Object.keys(grup);
      html += kunci.length ? kunci.map(function (k) {
        return '<div class="kat-judul">' + esc(k) + '</div>' + grup[k].map(function (m) {
          return '<div class="ters-baris' + (m.habis ? ' mati' : '') + '" data-baris="' + esc(m.id) + '">' +
            '<div class="nm"><div class="tebal">' + esc(m.nama) + '</div>' +
            '<div class="kecil redup-tx num">' + rp(m.harga) + '</div></div>' +
            '<span class="kecil redup-tx" data-label="' + esc(m.id) + '">' + (m.habis ? 'Habis' : 'Tersedia') + '</span>' +
            '<label class="sakelar"><input type="checkbox" data-ters="' + esc(m.id) + '"' +
            (m.habis ? '' : ' checked') + '><span></span></label></div>';
        }).join('');
      }).join('') : kosong('search', 'Menu tidak ditemukan');

      html += '<div class="bantuan mt24">Harga dan nama menu hanya dapat diubah oleh pemilik.</div>';
      ctx.el.innerHTML = html;

      ctx.on('#cari', 'input', debounce(function (e) {
        ctx.st.cari = e.target.value;
        Router.tampilkan(true, true);
      }, 220));

      ctx.on('[data-ters]', 'change', function (e, t) {
        var id = t.getAttribute('data-ters'),
            habis = !t.checked,
            baris = ctx.el.querySelector('[data-baris="' + id + '"]'),
            label = ctx.el.querySelector('[data-label="' + id + '"]');
        // Optimistis: tampilan berubah seketika
        baris.classList.toggle('mati', habis);
        label.textContent = habis ? 'Habis' : 'Tersedia';

        T('kasir.ketersediaan', { menu_id: id, habis: habis }, { diam: true })
          .then(function () { toast(habis ? 'Ditandai habis.' : 'Ditandai tersedia.', 'ok'); })
          .catch(function (er) {
            t.checked = !t.checked;                 // kembalikan bila server menolak
            baris.classList.toggle('mati', !habis);
            label.textContent = !habis ? 'Habis' : 'Tersedia';
            toast(er.message, 'bad');
          });
      });

      ctx.pasang();
    });
  }
});

/* ==========================================================================
   POP-UP VOUCHER — dipakai panel kasir di dua momen:
     1. saat nomor HP dicek dan pelanggan ternyata sudah cukup cup
     2. saat sebuah transaksi baru saja membuat pelanggan mencapai syarat
   Sengaja modal, bukan toast: ini informasi yang tidak boleh terlewat kasir.
   ========================================================================== */
function modalVoucherSiap(p, onPakai) {
  Modal.buka({
    judul: 'Pelanggan Punya Gelas Gratis',
    jangan_fokus: true,
    isi: '<div class="kartu-promo tengah">' +
        '<div style="color:var(--caramel)">' + ikon('gift', 44) + '</div>' +
        '<div class="kp-judul">' + p.voucher + ' Gelas Gratis</div>' +
        '<div class="kp-sub">atas nama <b>' + esc(p.nama || 'Pelanggan') + '</b></div>' +
        '<div class="cup-grid">' + barisCup(p.syarat, p.syarat) + '</div>' +
      '</div>' +
      (onPakai
        ? '<p class="mt16 mb0">Tanyakan ke pelanggan minuman mana yang ingin digratiskan, ' +
          'lalu tekan <b>Gunakan Sekarang</b>.</p>'
        : '<p class="mt16 mb0">Catat dulu pesanannya. Gelas gratis ditukarkan saat ' +
          '<b>pembayaran</b> di halaman Pesanan Masuk.</p>'),
    kaki: onPakai
      ? '<button class="btn btn-kedua" data-tutup>Nanti</button>' +
        '<button class="btn btn-utama" id="vs-pakai">Gunakan Sekarang</button>'
      : '<button class="btn btn-utama" data-tutup>Mengerti</button>',
    setelah: function (lap) {
      var b = lap.querySelector('#vs-pakai');
      if (b) b.addEventListener('click', function () {
        Modal.tutup();
        onPakai();
      });
    }
  });
}

function modalVoucherBaru(nama, jumlah, sisaCup) {
  Modal.buka({
    judul: 'Pelanggan Dapat Gelas Gratis!',
    jangan_fokus: true,
    isi: '<div class="kartu-promo tengah">' +
        '<div style="color:var(--caramel)">' + ikon('gift', 48) + '</div>' +
        '<div class="kp-judul">' + jumlah + ' Gelas Gratis</div>' +
        '<div class="kp-sub">untuk <b>' + esc(nama || 'pelanggan ini') + '</b></div>' +
      '</div>' +
      '<p class="mt16">Cup-nya sudah genap. Sampaikan ke pelanggan bahwa mereka berhak ' +
      '<b>1 gelas gratis</b> dan bisa menukarkannya pada pembelian berikutnya.</p>' +
      '<p class="kecil redup-tx mb0">Sisa cup berjalan sekarang: <b>' + (sisaCup || 0) + '</b>.</p>',
    kaki: '<button class="btn btn-utama btn-penuh" data-tutup>Sudah Disampaikan</button>'
  });
}

/* ==========================================================================
   PENGATURAN NOTIFIKASI
   --------------------------------------------------------------------------
   Dibuat sebagai modal, bukan tombol tunggal, karena keadaannya bisa
   bermacam-macam: belum disiapkan, perlu Home Screen di iPhone, sudah
   diblokir peramban, atau sudah aktif dan ingin diuji.
   ========================================================================== */
/* Panel diagnosa: dilipat, hanya dibuka saat ada yang perlu dilaporkan.
   Tanpa ini, "kenapa notifikasi tidak bisa" hanya bisa ditebak dari jauh —
   keadaan sebenarnya ada di perangkat kasir, bukan di sini. */
function panelDiagnosa() {
  var d = Dorong.diagnosa();
  var LBL = {
    lingkungan: 'Dijalankan dari',
    notification: 'API Notification',
    push: 'API Push',
    serviceWorker: 'Service worker',
    izin: 'Status izin',
    firebase: 'Kunci Firebase',
    aman: 'Koneksi aman (HTTPS)'
  };
  var NAMA_LING = {
    'apk-webview': 'Aplikasi APK (WebView)',
    'apk-chrome': 'Aplikasi APK (Chrome)',
    'peramban': 'Peramban'
  };
  var NAMA_IZIN = {
    'default': 'belum ditanyakan', 'granted': 'diberikan',
    'denied': 'diblokir', 'tidak ada API': 'tidak ada API'
  };
  var baris = Object.keys(LBL).map(function (k) {
    var v = d[k], teks;
    if (k === 'lingkungan') teks = NAMA_LING[v] || v;
    else if (k === 'izin') teks = NAMA_IZIN[v] || v;
    else if (v === true) teks = 'Ada';
    else if (v === false) teks = 'Tidak ada';
    else if (v === null) teks = '\u2014';
    else teks = String(v);
    /* Hanya ada/tidak-ada yang diberi lencana; sisanya teks biasa agar yang
       perlu diperhatikan langsung terlihat. */
    var isi = (typeof v === 'boolean')
      ? '<span class="lencana ' + (v ? 'l-ok' : 'l-bad') + '">' + esc(teks) + '</span>'
      : '<span class="kecil">' + esc(teks) + '</span>';
    return '<div class="ringkas-baris"><span>' + LBL[k] + '</span>' + isi + '</div>';
  }).join('');
  /* Proyek sisi server diisi belakangan (perlu satu panggilan). Dua proyek
     yang berbeda antara js/config.js dan Script Properties adalah penyebab
     400 INVALID_ARGUMENT yang tidak terlihat dari sisi mana pun sendirian. */
  var proyekApl = (typeof CFG !== 'undefined' && CFG.FIREBASE && CFG.FIREBASE.projectId) || '';
  baris += '<div class="ringkas-baris"><span>Proyek Firebase (aplikasi)</span>' +
    '<span class="kecil">' + esc(proyekApl || '—') + '</span></div>' +
    '<div class="ringkas-baris"><span>Proyek Firebase (server)</span>' +
    '<span class="kecil" id="dg-proyek">memeriksa…</span></div>';

  var masalah = Dorong.periksaKonfig();
  var daftarMasalah = masalah.length
    ? '<div class="spanduk spanduk-bad mt8">' + ikon('alert', 18) +
      '<div class="spanduk-isi"><b>Kolom di js/config.js yang perlu diperbaiki:</b>' +
      '<ul class="daftar-masalah">' + masalah.map(function (x) {
        return '<li><code>' + esc(x.kolom) + '</code> — ' + esc(x.masalah) + '</li>';
      }).join('') + '</ul></div></div>'
    : '';

  return '<details class="diagnosa mt16"><summary>Rincian teknis perangkat ini</summary>' +
    '<div class="ringkas-kotak mt8">' + baris + '</div>' + daftarMasalah +
    '<div class="bantuan mt8">Tunjukkan daftar ini bila melaporkan masalah ' +
    'notifikasi — isinya menjelaskan penyebabnya.</div></details>';
}

/* Mengisi baris "Proyek Firebase (server)" dan menandainya bila berbeda dari
   yang tertulis di js/config.js. */
function isiProyekServer(lap) {
  var sel = lap.querySelector('#dg-proyek');
  if (!sel) return;
  Q('kasir.perangkat.proyek', {}, { diam: true }).then(function (d) {
    var server = (d && d.proyek) || '';
    var apl = (typeof CFG !== 'undefined' && CFG.FIREBASE && CFG.FIREBASE.projectId) || '';
    if (!server) { sel.className = 'lencana l-bad'; sel.textContent = 'belum diisi'; }
    else if (apl && server !== apl) {
      sel.className = 'lencana l-bad';
      sel.textContent = server + ' ≠ aplikasi';
    } else { sel.className = 'kecil'; sel.textContent = server; }
  }).catch(function () {
    sel.className = 'kecil'; sel.textContent = 'tidak terbaca';
  });
}

function modalDorong() {
  var aktif = Dorong.aktif(),
      kendala = Dorong.kendala(),
      bisaNyala = !kendala && !aktif;

  var KEPALA = {
    'belum-disiapkan': ['wait', 'info', 'Belum disiapkan.'],
    'apk-webview':     ['bad',  'alert', 'Tidak tersedia di aplikasi APK ini.'],
    'tak-didukung':    ['wait', 'info', 'Tidak didukung perangkat ini.'],
    'ios-layar-utama': ['wait', 'info', 'Satu langkah lagi di iPhone/iPad.'],
    'diblokir':        ['bad',  'alert', 'Diblokir peramban.'],
    'konfig-salah':    ['bad',  'alert', 'Konfigurasi Firebase belum benar.']
  };

  var keadaan;
  if (kendala) {
    var h = KEPALA[kendala] || KEPALA['tak-didukung'];
    /* Dorong.pesan() sudah memuat rincian kolom untuk konfig-salah, jadi
       penyebabnya terbaca di spanduk, tanpa harus membuka panel diagnosa. */
    keadaan = '<div class="spanduk spanduk-' + h[0] + '">' + ikon(h[1], 18) +
      '<div class="spanduk-isi"><b>' + h[2] + '</b> ' + esc(Dorong.pesan(kendala)) +
      '</div></div>';
  } else if (aktif) {
    keadaan = '<div class="spanduk spanduk-ok">' + ikon('check', 18) +
      '<div class="spanduk-isi"><b>Aktif di perangkat ini.</b> Pesanan baru akan muncul ' +
      'walau tab ALORA sudah ditutup.</div></div>';
  } else {
    keadaan = '<div class="spanduk spanduk-info">' + ikon('bell', 18) +
      '<div class="spanduk-isi">Nyalakan agar pesanan baru tetap sampai walau tab ALORA ' +
      'ditutup. Perlu dinyalakan sekali di tiap perangkat.</div></div>';
  }

  Modal.buka({
    judul: 'Notifikasi Pesanan Baru',
    isi: keadaan +
      '<div class="ringkas-kotak mt16">' +
        '<div class="ringkas-baris"><span>Bunyi bel</span><span>' +
          (Lonceng.nyala() ? 'Menyala' : 'Mati') + '</span></div>' +
        '<div class="ringkas-baris"><span>Judul tab berkedip</span><span>Menyala</span></div>' +
        '<div class="ringkas-baris"><span>Notifikasi di luar aplikasi</span><span>' +
          (aktif ? 'Aktif' : 'Belum') + '</span></div>' +
        '<div class="ringkas-baris"><span>Perangkat</span><span class="kecil">' +
          esc(Dorong.namaPerangkat()) + '</span></div>' +
      '</div>' +
      '<div class="bantuan mt8">Bunyi bel dan judul berkedip hanya bekerja selama tab ' +
      'ALORA terbuka. Notifikasi di luar aplikasi tetap sampai walau tabnya ditutup.</div>' +
      panelDiagnosa(),
    kaki: '<button class="btn btn-kedua" data-tutup>Tutup</button>' +
      (aktif
        ? '<button class="btn btn-hantu" id="dg-mati">Matikan</button>' +
          '<button class="btn btn-utama" id="dg-uji">Kirim Uji</button>'
        : (bisaNyala
            ? '<button class="btn btn-utama" id="dg-nyala">Nyalakan</button>' : '')),
    setelah: function (lap) {
      isiProyekServer(lap);
      var bNyala = lap.querySelector('#dg-nyala');
      if (bNyala) bNyala.addEventListener('click', function () {
        bNyala.disabled = true;
        bNyala.innerHTML = '<span class="putar" style="width:16px;height:16px;border-width:2px"></span> Menyiapkan…';
        Dorong.nyalakan()
          .then(function () {
            Modal.tutup();
            toast('Notifikasi aktif di perangkat ini.', 'ok');
            Router.muatUlang();
          })
          .catch(function (er) {
            bNyala.disabled = false;
            bNyala.textContent = 'Nyalakan';
            toast(er.message, 'bad');
          });
      });

      var bUji = lap.querySelector('#dg-uji');
      if (bUji) bUji.addEventListener('click', function () {
        bUji.disabled = true;
        Dorong.uji()
          .then(function () { toast('Uji terkirim. Tutup tab ini sebentar untuk melihatnya.', 'ok'); })
          .catch(function (er) { toast(er.message, 'bad'); })
          .then(function () { bUji.disabled = false; });
      });

      var bMati = lap.querySelector('#dg-mati');
      if (bMati) bMati.addEventListener('click', function () {
        Dorong.matikan().then(function () {
          Modal.tutup();
          toast('Notifikasi dimatikan di perangkat ini.', 'info');
          Router.muatUlang();
        });
      });
    }
  });
}

/* ==========================================================================
   STRUK
   --------------------------------------------------------------------------
   Tiga cara mengeluarkan struk yang sama: printer Bluetooth, dialog cetak,
   dan WhatsApp pelanggan. Mesin strukyya ada di ui.js supaya isinya satu
   sumber; di sini hanya tampilannya.
   ========================================================================== */
function modalStruk(pesananId) {
  Modal.buka({
    judul: 'Struk',
    isi: '<div class="tengah" style="padding:26px 0">' +
      '<span class="putar"></span><div class="kecil redup-tx mt8">Menyiapkan struk…</div></div>',
    kaki: '<button class="btn btn-kedua" data-tutup>Tutup</button>',
    setelah: function (lap) {
      T('kasir.struk', { pesanan_id: pesananId }, { diam: true })
        .then(function (d) { isiModalStruk(lap, d); })
        .catch(function (er) {
          lap.querySelector('.modal-isi').innerHTML =
            '<div class="spanduk spanduk-bad">' + ikon('alert', 18) +
            '<div class="spanduk-isi">Gagal memuat struk: ' + esc(er.message) + '</div></div>';
        });
    }
  });
}

function isiModalStruk(lap, d) {
  var o = d.pesanan,
      kertas = kertasStruk(),
      bisaBt = adaBluetooth(),
      // RawBT hanya ada di Android, dan justru di sanalah printer Bluetooth
      // klasik yang tidak terjangkau Web Bluetooth paling banyak dipakai.
      bisaRawBt = adaRawBt();

  function gambarPratinjau() {
    var kotak = lap.querySelector('.struk-pratinjau');
    if (!kotak) return;
    var k = kertasStruk();
    kotak.classList.toggle('kolom-48', k.kolom === 48);
    kotak.querySelector('pre').textContent = barisStrukLengkap(d, k.kolom).join('\n');
  }

  lap.querySelector('.modal-isi').innerHTML =
    /* Pemilih kertas ada di sini, bukan di pengaturan kedai: printer menempel
       pada perangkat kasir, dan satu kedai bisa punya dua mesin berbeda. */
    '<div class="antara mb8"><span class="kecil tebal">Ukuran kertas</span>' +
      '<select class="pilih" id="st-kertas" style="max-width:190px">' +
        Object.keys(PROFIL_KERTAS).map(function (mm) {
          return '<option value="' + mm + '"' +
            (kertas.kertas === PROFIL_KERTAS[mm].kertas ? ' selected' : '') + '>' +
            esc(PROFIL_KERTAS[mm].label) + '</option>';
        }).join('') +
      '</select></div>' +
    '<div class="struk-pratinjau' + (kertas.kolom === 48 ? ' kolom-48' : '') + '">' +
      '<pre>' + esc(barisStrukLengkap(d, kertas.kolom).join('\n')) + '</pre></div>' +
    (bisaBt || bisaRawBt
      ? ''
      : '<div class="bantuan mt8">' + ikon('info', 13) +
        ' Peramban ini tidak mendukung printer Bluetooth langsung. ' +
        'Tombol <b>Cetak</b> tetap bisa dipakai untuk printer yang sudah terpasang di perangkat.</div>') +
    '<div class="struk-aksi mt16">' +
      (bisaBt ? '<button class="btn btn-utama" id="st-bt">' + ikon('bluetooth', 18) +
        ' Cetak Bluetooth</button>' : '') +
      (bisaRawBt ? '<button class="btn btn-' + (bisaBt ? 'kedua' : 'utama') + '" id="st-rawbt">' +
        ikon('printer', 18) + ' Cetak via RawBT</button>' : '') +
      '<button class="btn btn-kedua" id="st-cetak">' + ikon('printer', 18) + ' Cetak</button>' +
      '<button class="btn btn-kedua" id="st-pdf">' + ikon('download', 18) + ' Simpan PDF</button>' +
      (o.no_hp ? '<button class="btn btn-kedua" id="st-wa">' + ikon('send', 18) +
        ' Kirim WhatsApp</button>' : '') +
      '<button class="btn btn-hantu" id="st-salin">' + ikon('copy', 18) + ' Salin</button>' +
    '</div>' +
    '<label class="rata gap8 mt16"><span class="sakelar"><input type="checkbox" id="st-auto"' +
      (notaOtomatis() ? ' checked' : '') + '><span></span></span>' +
      '<span class="kecil">Buka nota otomatis setiap transaksi selesai</span></label>';

  lap.querySelector('#st-kertas').addEventListener('change', function (e) {
    setKertasStruk(e.target.value);
    gambarPratinjau();
    toast('Kertas ' + PROFIL_KERTAS[e.target.value].label + ' dipakai di perangkat ini.', 'ok');
  });

  var bRawBt = lap.querySelector('#st-rawbt');
  if (bRawBt) {
    bRawBt.addEventListener('click', function () {
      cetakRawBt(d);
      /* Hasilnya tidak bisa ditunggu: halaman tidak diberi tahu apakah
         RawBT terbuka atau tidak ada sama sekali. Jadi kasir yang diberi
         tahu apa artinya kalau layarnya diam saja. */
      toast('Dibuka di RawBT. Kalau tidak terjadi apa-apa, aplikasi RawBT belum terpasang.', 'ok');
    });
  }

  lap.querySelector('#st-auto').addEventListener('change', function (e) {
    setNotaOtomatis(e.target.checked);
    toast(e.target.checked
      ? 'Nota akan terbuka otomatis di perangkat ini.'
      : 'Nota tidak lagi terbuka otomatis di perangkat ini.', 'ok');
  });

  lap.querySelector('#st-cetak').addEventListener('click', function () { cetakStruk(d); });
  /* Jalur terpisah dari tombol Cetak, bukan pelengkap: di Android, dialog
     cetak selalu memaksa A4/Letter dan mengabaikan ukuran yang diminta CSS.
     PDF ini dibuat sendiri, jadi ukurannya pasti di semua perangkat. */
  lap.querySelector('#st-pdf').addEventListener('click', function () { simpanPdfStruk(d); });
  lap.querySelector('#st-salin').addEventListener('click', function () { salin(strukTeks(d)); });

  var bWa = lap.querySelector('#st-wa');
  if (bWa) bWa.addEventListener('click', function () {
    window.open(tautanWa(o.no_hp, strukTeks(d)), '_blank');
  });

  var bBt = lap.querySelector('#st-bt');
  if (bBt) bBt.addEventListener('click', function () {
    bBt.disabled = true;
    bBt.innerHTML = '<span class="putar" style="width:18px;height:18px;border-width:2px"></span> Mencetak…';
    cetakBluetooth(d)
      .then(function () { toast('Struk terkirim ke printer.', 'ok'); })
      .catch(function (er) {
        // Pengguna menutup dialog pemilihan perangkat bukan kegagalan.
        if (er && (er.name === 'NotFoundError' || /cancel/i.test(er.message || ''))) return;
        toast('Gagal mencetak: ' + (er.message || er) + ' Coba tombol Cetak.', 'bad');
      })
      .then(function () {
        bBt.disabled = false;
        bBt.innerHTML = ikon('bluetooth', 18) + ' Cetak Bluetooth';
      });
  });
}
