/* ==========================================================================
   ALORA SaaS — halaman-pemilik.js
   Panel pemilik kedai: dasbor, menu, promo, kasir, pelanggan, laporan,
   langganan, profil.
   ========================================================================== */

var O = ['OWNER'];

/* ==========================================================================
   DASBOR
   ========================================================================== */
Router.daftar('dasbor', {
  judul: 'Dasbor',
  peran: O,
  muat: function () { return [['pemilik.dasbor', {}]]; },

  render: function (ctx) {
    return Q('pemilik.dasbor', {}).then(function (d) {
      if (ctx.basi()) return;
      var s = d.stat;

      var html = spandukLangganan();

      html += '<div class="stat-grid">' +
        kartuStat('Omzet Hari Ini', rp(s.omzet),
          s.delta_omzet ? (s.delta_omzet > 0 ? '↑ ' : '↓ ') + Math.abs(s.delta_omzet) + '% vs kemarin' : '', s.delta_omzet) +
        kartuStat('Transaksi', s.transaksi,
          s.delta_transaksi ? (s.delta_transaksi > 0 ? '↑ ' : '↓ ') + Math.abs(s.delta_transaksi) + ' vs kemarin' : '', s.delta_transaksi) +
        kartuStat('Rata-rata per Transaksi', rp(s.rata)) +
        kartuStat('Cup Terjual', s.cup) +
        '</div>';

      html += '<div class="dua-kolom">' +
        '<div class="panel"><div class="panel-kepala"><h3>Omzet 7 Hari Terakhir</h3></div>' +
          '<div class="panel-isi">' + grafikBatang(d.omzet7.map(function (x) {
            return { nilai: x.nilai, label: x.tgl, ringkas: namaHari(x.tgl) };
          })) + '</div></div>' +
        '<div class="panel"><div class="panel-kepala"><h3>Metode Pembayaran</h3></div>' +
          '<div class="panel-isi">' + grafikDonat(d.metode) + '</div></div>' +
      '</div>';

      html += '<div class="dua-sama">' +
        '<div class="panel"><div class="panel-kepala"><h3>Pesanan Terakhir</h3>' +
          '<a href="#/laporan">Lihat Semua</a></div>' +
          (d.terakhir.length ? '<div class="tabel-bungkus"><table class="tabel"><tbody>' +
            d.terakhir.map(function (o) {
              return '<tr><td class="mono">' + esc(o.no_pesanan) + '</td><td>' + esc(o.nama) +
                '</td><td class="num">' + rp(o.total) + '</td><td class="kanan">' +
                lencana(o.status_bayar) + '</td></tr>';
            }).join('') + '</tbody></table></div>'
            : kosong('inbox', 'Belum ada pesanan hari ini')) + '</div>' +

        '<div class="panel"><div class="panel-kepala"><h3>Menu Terlaris Hari Ini</h3></div>' +
          (d.terlaris.length ? '<div class="tabel-bungkus"><table class="tabel"><tbody>' +
            d.terlaris.map(function (m, i) {
              var maks = d.terlaris[0].cup || 1;
              return '<tr><td style="width:28px" class="redup-tx">' + (i + 1) + '</td>' +
                '<td>' + esc(m.nama) + '</td><td class="num">' + m.cup + ' cup</td>' +
                '<td style="width:110px"><div class="bar-mini"><i style="width:' +
                Math.round(m.cup / maks * 100) + '%"></i></div></td></tr>';
            }).join('') + '</tbody></table></div>'
            : kosong('chart', 'Belum ada penjualan hari ini')) + '</div>' +
      '</div>';

      ctx.el.innerHTML = html;
      pasangSpandukLangganan(ctx);
      ctx.pasang();
    });
  }
});

function namaHari(t) {
  var n = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  return n[new Date(String(t) + 'T00:00:00').getDay()];
}


/* ---------- Spanduk langganan (dipakai di beberapa halaman) ---------- */
function spandukLangganan() {
  var l = Sesi.boot && Sesi.boot.langganan;
  if (!l) return '';
  if (l.status === 'DITANGGUHKAN' || l.status === 'NONAKTIF') {
    return '<div class="spanduk spanduk-bad">' + ikon('pause', 20) +
      '<div class="spanduk-isi"><b>Kedai Anda ditangguhkan.</b> Halaman pesanan pelanggan dan panel kasir ' +
      'tidak dapat diakses. Unggah bukti bayar untuk mengaktifkan kembali.</div>' +
      '<a class="btn btn-kecil btn-utama" href="#/langganan">Buka Langganan</a></div>';
  }
  if (l.peringatan) {
    var sisa = l.sisa_hari;
    return '<div class="spanduk spanduk-wait" id="spanduk-lg">' + ikon('alert', 20) +
      '<div class="spanduk-isi"><b>Langganan ' +
      (sisa < 0 ? 'lewat jatuh tempo ' + Math.abs(sisa) + ' hari' :
       (sisa === 0 ? 'jatuh tempo hari ini' : 'jatuh tempo dalam ' + sisa + ' hari')) +
      '</b> (' + tgl(l.jatuh_tempo) + ').</div>' +
      '<a class="btn btn-kecil btn-utama" href="#/langganan">Bayar Sekarang</a>' +
      '<button class="tutup-btn" data-tutup-spanduk>&times;</button></div>';
  }
  return '';
}
function pasangSpandukLangganan(ctx) {
  ctx.on('[data-tutup-spanduk]', 'click', function () {
    var s = ctx.el.querySelector('#spanduk-lg');
    if (s) s.remove();
  });
}

/* ==========================================================================
   MENU & KATEGORI
   ========================================================================== */
Router.daftar('menu-kelola', {
  judul: 'Menu & Kategori',
  peran: O,
  muat: function () { return [['menu.list', {}]]; },

  render: function (ctx) {
    return Q('menu.list', {}).then(function (d) {
      if (ctx.basi()) return;
      var cari = (ctx.st.cari || '').toLowerCase(),
          fKat = ctx.st.kat || '',
          /* Bawaannya hanya menu aktif. Sebelumnya arsip ikut tampil, sehingga
             menu yang baru diarsipkan tetap terlihat di daftar — terbaca
             seolah penghapusannya gagal. */
          fStatus = ctx.st.status === undefined ? 'AKTIF' : ctx.st.status,
          jmlArsip = d.menu.filter(function (m) { return m.status !== 'AKTIF'; }).length;

      var baris = d.menu.filter(function (m) {
        if (cari && m.nama.toLowerCase().indexOf(cari) < 0) return false;
        if (fKat && m.kategori_id !== fKat) return false;
        if (fStatus !== 'semua' && m.status !== fStatus) return false;
        return true;
      });

      /* Menu tanpa pelacakan ditulis "\u2014", bukan 0: nol berarti habis,
         sedangkan menu yang tidak dilacak justru tak terbatas. */
      function selStok(m) {
        if (!m.lacak_stok) return '<span class="redup-tx">\u2014</span>';
        var kelas = m.stok === 0 ? 'l-bad' : (m.stok_menipis ? 'l-wait' : 'l-ok');
        return '<span class="lencana ' + kelas + '">' + m.stok + '</span>';
      }

      var html = '<div class="antara halaman-judul"><h2>Menu & Kategori</h2>' +
        '<div class="rata gap8">' +
          '<button class="btn btn-kedua" data-aksi="kategori">Kelola Kategori</button>' +
          '<button class="btn btn-utama" data-aksi="tambah">' + ikon('plus', 18) + ' Tambah Menu</button>' +
        '</div></div>';

      html += '<div class="filter-bar">' +
        '<div class="cari-bungkus">' + ikon('search', 18) +
          '<input class="input" id="f-cari" placeholder="Cari menu" value="' + esc(ctx.st.cari || '') + '"></div>' +
        '<select class="pilih" id="f-kat"><option value="">Semua Kategori</option>' +
          d.kategori.map(function (c) {
            return '<option value="' + esc(c.id) + '"' + (fKat === c.id ? ' selected' : '') + '>' +
              esc(c.nama) + (c.status === 'AKTIF' ? '' : ' (arsip)') + '</option>';
          }).join('') + '</select>' +
        '<select class="pilih" id="f-status">' +
          '<option value="AKTIF"' + (fStatus === 'AKTIF' ? ' selected' : '') + '>Menu Aktif</option>' +
          '<option value="NONAKTIF"' + (fStatus === 'NONAKTIF' ? ' selected' : '') + '>Arsip' +
            (jmlArsip ? ' (' + jmlArsip + ')' : '') + '</option>' +
          '<option value="semua"' + (fStatus === 'semua' ? ' selected' : '') + '>Aktif + Arsip</option>' +
        '</select>' +
      '</div>';

      html += '<div class="panel"><div class="tabel-bungkus"><table class="tabel">' +
        '<thead><tr><th>Nama Menu</th><th>Kategori</th><th class="num">Harga</th>' +
        '<th>Ikut Promo</th>' + (d.stok_aktif ? '<th class="num">Stok</th>' : '') +
        '<th>Ketersediaan</th><th>Status</th><th></th></tr></thead><tbody>' +
        (baris.length ? baris.map(function (m) {
          return '<tr' + (m.status !== 'AKTIF' ? ' class="redup"' : '') + '>' +
            '<td><b>' + esc(m.nama) + '</b>' +
              (m.deskripsi ? '<div class="kecil redup-tx">' + esc(m.deskripsi) + '</div>' : '') + '</td>' +
            '<td>' + esc(m.kategori) + '</td>' +
            '<td class="num">' + rp(m.harga) + '</td>' +
            '<td>' + (m.ikut_promo ? '<span style="color:var(--ok-tx)">' + ikon('check', 16) + '</span>' : '<span class="redup-tx">—</span>') + '</td>' +
            (d.stok_aktif ? '<td class="num">' + selStok(m) + '</td>' : '') +
            '<td>' + lencana(m.habis ? 'HABIS' : 'TERSEDIA') + '</td>' +
            '<td>' + lencana(m.status) + '</td>' +
            '<td class="aksi-sel">' +
              (d.stok_aktif && m.lacak_stok
                ? '<button class="ikon-btn" data-aksi="stok" data-id="' + esc(m.id) +
                  '" data-nama="' + esc(m.nama) + '" data-stok="' + m.stok +
                  '" title="Isi ulang stok">' + ikon('package', 18) + '</button>'
                : '') +
              '<button class="ikon-btn" data-aksi="edit" data-id="' + esc(m.id) + '" title="Ubah">' + ikon('edit', 18) + '</button>' +
              (m.status === 'AKTIF'
                ? '<button class="ikon-btn" data-aksi="arsip" data-id="' + esc(m.id) + '" data-nama="' + esc(m.nama) + '" title="Arsipkan">' + ikon('inbox', 18) + '</button>'
                : '<button class="ikon-btn" data-aksi="pulih" data-id="' + esc(m.id) + '" title="Aktifkan lagi">' + ikon('refresh', 18) + '</button>') +
              /* Hapus permanen hanya muncul bila menu belum pernah masuk satu
                 transaksi pun. Menampilkannya lalu menolak saat diklik membuat
                 pemilik mengira ada yang rusak. */
              (m.dipakai === 0
                ? '<button class="ikon-btn ikon-bahaya" data-aksi="musnah" data-id="' + esc(m.id) +
                  '" data-nama="' + esc(m.nama) + '" title="Hapus permanen">' + ikon('trash', 18) + '</button>'
                : '<span class="ikon-btn mati" title="Sudah dipakai di ' + m.dipakai +
                  ' transaksi — hanya bisa diarsipkan">' + ikon('trash', 18) + '</span>') +
            '</td></tr>';
        }).join('') : '<tr><td colspan="' + (d.stok_aktif ? 8 : 7) + '">' + kosong('package', 'Belum ada menu', 'Tambahkan menu pertama Anda.') + '</td></tr>') +
        '</tbody></table></div>' +
        '<div class="halaman-nav"><span class="info">Menampilkan ' + baris.length + ' dari ' + d.menu.length + ' menu</span></div>' +
      '</div>';

      html += '<div class="bantuan">Menu yang <b>diarsipkan</b> hilang dari halaman pelanggan ' +
        'dan kasir, tetapi laporan lama tetap utuh dan menunya bisa diaktifkan lagi. ' +
        '<b>Hapus permanen</b> hanya tersedia untuk menu yang belum pernah masuk transaksi — ' +
        'setelah dipakai, menghapus baris menunya akan membuat perhitungan cup pada pesanan ' +
        'yang masih di antrean berhenti terhitung.</div>';

      ctx.el.innerHTML = html;

      ctx.on('#f-cari', 'input', debounce(function (e) { ctx.st.cari = e.target.value; Router.tampilkan(true, true); }, 220));
      ctx.on('#f-kat', 'change', function (e) { ctx.st.kat = e.target.value; Router.tampilkan(true, true); });
      ctx.on('#f-status', 'change', function (e) { ctx.st.status = e.target.value; Router.tampilkan(true, true); });

      ctx.aksi({
        tambah: function () { Router.pergi('menu-form'); },
        edit: function (t) { Router.pergi('menu-form', { id: t.getAttribute('data-id') }); },
        kategori: function () { modalKategori(d.kategori); },
        stok: function (t) { modalStok(t.getAttribute('data-id'),
          t.getAttribute('data-nama'), parseInt(t.getAttribute('data-stok'), 10) || 0); },
        arsip: function (t) {
          konfirmasi({
            judul: 'Arsipkan "' + t.getAttribute('data-nama') + '"?',
            isi: '<p>Menu akan hilang dari halaman pelanggan dan kasir, tetapi laporan lama ' +
                 'tetap utuh. Anda bisa mengaktifkannya lagi kapan saja lewat filter ' +
                 '<b>Arsip</b>.</p>',
            ya: 'Arsipkan'
          }).then(function (ok) {
            if (!ok) return;
            T('menu.hapus', { id: t.getAttribute('data-id') }, { sesudah: [['menu.list', {}]] })
              .then(function () { toast('Menu diarsipkan.', 'ok'); Router.muatUlang(); })
              .catch(function (e) { toast(e.message, 'bad'); });
          });
        },
        musnah: function (t) {
          konfirmasi({
            judul: 'Hapus "' + t.getAttribute('data-nama') + '" permanen?',
            isi: '<p>Menu ini belum pernah masuk transaksi, jadi aman dihapus sepenuhnya. ' +
                 'Barisnya akan hilang dari spreadsheet dan <b>tidak bisa dikembalikan</b>.</p>' +
                 '<p>Kalau Anda hanya ingin menyembunyikannya dari pelanggan, pilih ' +
                 '<b>Arsipkan</b> saja.</p>',
            ya: 'Hapus permanen', bahaya: true
          }).then(function (ok) {
            if (!ok) return;
            T('menu.hapus', { id: t.getAttribute('data-id'), permanen: true },
              { sesudah: [['menu.list', {}]] })
              .then(function () { toast('Menu dihapus permanen.', 'ok'); Router.muatUlang(); })
              .catch(function (e) { toast(e.message, 'bad'); });
          });
        },
        pulih: function (t) {
          T('menu.hapus', { id: t.getAttribute('data-id'), pulihkan: true }, { sesudah: [['menu.list', {}]] })
            .then(function () { toast('Menu diaktifkan.', 'ok'); Router.muatUlang(); })
            .catch(function (e) { toast(e.message, 'bad'); });
        }
      });

      ctx.pasang();
    });
  }
});

/**
 * Isi ulang atau setel stok satu menu.
 *
 * Dua mode dipisah karena maksudnya berbeda: "tambah" untuk barang yang baru
 * datang, "setel" untuk hasil menghitung fisik. Menggabungkannya jadi satu
 * kotak isian memaksa pemilik berhitung sendiri, dan di situlah salah angka
 * terjadi.
 */
function modalStok(id, nama, sekarang) {
  Modal.buka({
    judul: 'Stok \u2014 ' + nama,
    isi: '<div class="ringkas-kotak mb16"><div class="ringkas-baris">' +
        '<span>Sisa stok sekarang</span><span class="tebal">' + sekarang + '</span></div></div>' +
      '<div class="grup"><label class="label">Tindakan</label>' +
        '<div class="radio-kartu terpilih" data-mode="tambah"><div class="radio-bulat"></div><div>' +
          '<div class="radio-judul">Tambah stok</div>' +
          '<div class="radio-ket">Barang baru datang. Jumlahnya dijumlahkan ke sisa.</div>' +
        '</div></div>' +
        '<div class="radio-kartu" data-mode="setel"><div class="radio-bulat"></div><div>' +
          '<div class="radio-judul">Setel jadi</div>' +
          '<div class="radio-ket">Hasil hitung fisik. Angka sisa diganti.</div>' +
        '</div></div></div>' +
      '<div class="grup"><label class="label" for="s-jml">Jumlah</label>' +
        '<input class="input num" id="s-jml" inputmode="numeric" value="" placeholder="0"></div>' +
      '<div class="grup"><label class="label" for="s-cat">Catatan <span class="redup-tx">(opsional)</span></label>' +
        '<input class="input" id="s-cat" maxlength="120" placeholder="mis. kiriman pagi"></div>' +
      '<div class="bantuan" id="s-hasil"></div>',
    kaki: '<button class="btn btn-kedua" data-tutup>Batal</button>' +
          '<button class="btn btn-utama" id="s-simpan">Simpan</button>',
    setelah: function (lap) {
      function mode() {
        var t = lap.querySelector('.radio-kartu.terpilih');
        return t ? t.getAttribute('data-mode') : 'tambah';
      }
      function perbarui() {
        var n = parseInt(lap.querySelector('#s-jml').value, 10);
        var out = lap.querySelector('#s-hasil');
        if (isNaN(n)) { out.textContent = ''; return; }
        var hasil = mode() === 'setel' ? n : sekarang + n;
        out.innerHTML = hasil < 0
          ? '<b class="bad-tx">Hasilnya ' + hasil + ' \u2014 stok tidak boleh negatif.</b>'
          : 'Sisa stok menjadi <b>' + hasil + '</b>' + (hasil === 0 ? ' (menu ditandai habis)' : '') + '.';
      }
      lap.addEventListener('click', function (e) {
        var t = e.target.closest('.radio-kartu[data-mode]');
        if (!t) return;
        [].slice.call(lap.querySelectorAll('.radio-kartu[data-mode]'))
          .forEach(function (x) { x.classList.toggle('terpilih', x === t); });
        perbarui();
      });
      lap.querySelector('#s-jml').addEventListener('input', perbarui);
      lap.querySelector('#s-jml').focus();

      lap.querySelector('#s-simpan').addEventListener('click', function () {
        var n = parseInt(lap.querySelector('#s-jml').value, 10);
        if (isNaN(n)) return toast('Isi jumlahnya dulu.', 'bad');
        T('menu.stok', { id: id, mode: mode(), jumlah: n,
                         catatan: lap.querySelector('#s-cat').value.trim() },
          { sesudah: [['menu.list', {}]] })
          .then(function (r) {
            Modal.tutup();
            toast('Stok ' + nama + ': ' + r.sebelum + ' \u2192 ' + r.stok, 'ok');
            Router.muatUlang();
          })
          .catch(function (e) { toast(e.message, 'bad'); });
      });
    }
  });
}

function modalKategori(kategori) {
  /* Dua hitungan yang berbeda, dan dulu tercampur: pengarsipan dihalangi oleh
     menu AKTIF saja, sementara hapus permanen dihalangi oleh SEMUA menu
     termasuk yang diarsipkan. Keduanya ditulis apa adanya supaya tombol yang
     tidak tersedia punya alasan yang terbaca. */
  function barisKat(c) {
    var arsip = c.status !== 'AKTIF',
        ket = c.jumlah === 0 ? 'Belum berisi menu'
            : c.jumlah + ' menu' + (c.jumlah_aktif !== c.jumlah
                ? ' (' + c.jumlah_aktif + ' aktif, ' + (c.jumlah - c.jumlah_aktif) + ' arsip)' : '');
    return '<div class="kat-baris' + (arsip ? ' redup' : '') + '">' +
      '<div class="kat-nama"><b>' + esc(c.nama) + '</b>' +
        '<div class="kecil redup-tx">' + ket + '</div></div>' +
      '<div class="rata gap8">' + lencana(c.status) +
        (arsip
          ? '<button class="ikon-btn" data-pulih-kat="' + esc(c.id) + '" title="Aktifkan lagi">' +
            ikon('refresh', 18) + '</button>'
          : '<button class="ikon-btn" data-arsip-kat="' + esc(c.id) + '" data-nama="' + esc(c.nama) +
            '" title="Arsipkan">' + ikon('inbox', 18) + '</button>') +
        (c.jumlah === 0
          ? '<button class="ikon-btn ikon-bahaya" data-musnah-kat="' + esc(c.id) +
            '" data-nama="' + esc(c.nama) + '" title="Hapus permanen">' + ikon('trash', 18) + '</button>'
          : '<span class="ikon-btn mati" title="Masih dipakai ' + c.jumlah +
            ' menu — pindahkan atau hapus menunya dulu">' + ikon('trash', 18) + '</span>') +
      '</div></div>';
  }

  Modal.buka({
    judul: 'Kelola Kategori',
    isi: '<div id="kat-list">' +
        (kategori.length ? kategori.map(barisKat).join('')
          : '<div class="bantuan">Belum ada kategori.</div>') + '</div>' +
      '<div class="rata mt16"><input class="input" id="kat-baru" placeholder="Nama kategori baru…">' +
      '<button class="btn btn-utama" id="kat-tambah">Tambah</button></div>' +
      '<div class="bantuan mt8">Kategori yang <b>diarsipkan</b> tidak bisa dipilih untuk menu baru, ' +
      'tetapi menu lama yang memakainya tetap menampilkan namanya. <b>Hapus permanen</b> hanya ' +
      'tersedia untuk kategori yang belum berisi menu sama sekali.</div>',
    setelah: function (lap) {
      function kirim(aksi, muatan, pesan) {
        T('kategori.hapus', muatan, { sesudah: [['menu.list', {}]] })
          .then(function () { Modal.tutup(); toast(pesan, 'ok'); Router.muatUlang(); })
          .catch(function (er) { toast(er.message, 'bad'); });
      }

      lap.querySelector('#kat-tambah').addEventListener('click', function () {
        var v = lap.querySelector('#kat-baru').value.trim();
        if (!v) return;
        T('kategori.simpan', { nama: v, urutan: kategori.length + 1 }, { sesudah: [['menu.list', {}]] })
          .then(function () { Modal.tutup(); toast('Kategori ditambahkan.', 'ok'); Router.muatUlang(); })
          .catch(function (e) { toast(e.message, 'bad'); });
      });

      lap.addEventListener('click', function (e) {
        var pulih = e.target.closest('[data-pulih-kat]');
        if (pulih) {
          return kirim('pulih', { id: pulih.getAttribute('data-pulih-kat'), pulihkan: true },
            'Kategori diaktifkan.');
        }

        var arsip = e.target.closest('[data-arsip-kat]');
        if (arsip) {
          return konfirmasi({
            judul: 'Arsipkan kategori "' + arsip.getAttribute('data-nama') + '"?',
            isi: '<p>Kategori tidak lagi bisa dipilih untuk menu baru. Menu yang sudah ' +
                 'memakainya tetap menampilkan namanya.</p>',
            ya: 'Arsipkan'
          }).then(function (ok) {
            if (ok) kirim('arsip', { id: arsip.getAttribute('data-arsip-kat') }, 'Kategori diarsipkan.');
          });
        }

        var musnah = e.target.closest('[data-musnah-kat]');
        if (musnah) {
          return konfirmasi({
            judul: 'Hapus kategori "' + musnah.getAttribute('data-nama') + '" permanen?',
            isi: '<p>Kategori ini belum berisi menu sama sekali, jadi aman dihapus sepenuhnya. ' +
                 'Barisnya akan hilang dari spreadsheet dan <b>tidak bisa dikembalikan</b>.</p>',
            ya: 'Hapus permanen', bahaya: true
          }).then(function (ok) {
            if (ok) kirim('musnah', { id: musnah.getAttribute('data-musnah-kat'), permanen: true },
              'Kategori dihapus permanen.');
          });
        }
      });
    }
  });
}

/* ==========================================================================
   FORM TAMBAH / EDIT MENU
   ========================================================================== */
Router.daftar('menu-form', {
  judul: 'Tambah Menu',
  peran: O,
  muat: function () { return [['menu.list', {}]]; },

  render: function (ctx) {
    return Q('menu.list', {}).then(function (d) {
      if (ctx.basi()) return;
      var id = ctx.q.id || '',
          m = id ? d.menu.filter(function (x) { return x.id === id; })[0] : null,
          foto = null;

      ctx.el.innerHTML =
        '<a class="rata gap8 mb8" href="#/menu-kelola">' + ikon('back', 18) + ' Kembali ke Menu</a>' +
        '<h2 class="halaman-judul">' + (m ? 'Ubah Menu' : 'Tambah Menu') + '</h2>' +

        '<div class="panel"><div class="panel-kepala"><h3>Informasi Dasar</h3></div><div class="panel-isi">' +
          '<div class="grup"><label class="label" for="m-nama">Nama Menu <span class="wajib">*</span></label>' +
            '<input class="input" id="m-nama" value="' + esc(m ? m.nama : '') + '" placeholder="Contoh: Nasi Goreng Spesial"></div>' +
          '<div class="baris2">' +
            '<div class="grup"><label class="label" for="m-kat">Kategori <span class="wajib">*</span></label>' +
              '<select class="pilih" id="m-kat">' + d.kategori.filter(function (c) { return c.status === 'AKTIF'; })
                .map(function (c) {
                  return '<option value="' + esc(c.id) + '"' + (m && m.kategori_id === c.id ? ' selected' : '') + '>' + esc(c.nama) + '</option>';
                }).join('') + '</select></div>' +
            '<div class="grup"><label class="label" for="m-harga">Harga <span class="wajib">*</span></label>' +
              '<input class="input num" id="m-harga" inputmode="numeric" value="' + (m ? m.harga : '') + '" placeholder="0"></div>' +
          '</div>' +
          '<div class="grup"><label class="label" for="m-desk">Deskripsi Singkat</label>' +
            '<textarea class="area" id="m-desk" maxlength="160" placeholder="Tuliskan deskripsi singkat menu…">' +
            esc(m ? m.deskripsi : '') + '</textarea>' +
            '<div class="bantuan kanan"><span id="m-hitung">0</span>/160</div></div>' +
        '</div></div>' +

        '<div class="panel"><div class="panel-kepala"><h3>Foto Menu</h3></div><div class="panel-isi">' +
          '<div id="zona-foto" style="max-width:360px">' +
            '<div class="dropzone">' + ikon('image', 26) +
              '<div class="dropzone-judul">Ketuk untuk unggah foto</div>' +
              '<div class="bantuan">JPG atau PNG — maksimal 2 MB. Foto diperkecil otomatis.</div></div>' +
            '<input type="file" accept="image/*" hidden><div data-pratinjau hidden></div>' +
          '</div>' +
          (m && m.foto ? '<div class="kecil redup-tx mt8">Foto saat ini akan dipertahankan bila Anda tidak memilih foto baru.</div>' : '') +
        '</div></div>' +

        '<div class="panel"><div class="panel-kepala"><h3>Pengaturan</h3></div><div class="panel-isi">' +
          '<div class="antara mb16"><div><b>Ikut dihitung dalam promo</b>' +
            '<div class="kecil redup-tx">Jika dimatikan, menu ini tidak menambah cup pelanggan.</div></div>' +
            '<label class="sakelar"><input type="checkbox" id="m-promo"' + (!m || m.ikut_promo ? ' checked' : '') + '><span></span></label></div>' +
          '<div class="antara mb16"><div><b>Tersedia untuk dipesan</b>' +
            '<div class="kecil redup-tx">Matikan bila bahan sedang habis.</div></div>' +
            '<label class="sakelar"><input type="checkbox" id="m-ada"' + (!m || !m.habis ? ' checked' : '') + '><span></span></label></div>' +

          /* Seluruh blok stok hanya ada bila sakelar kedai menyala. Menampilkan
             kolom yang tidak berpengaruh apa-apa hanya menimbulkan pertanyaan. */
          (d.stok_aktif
            ? '<div class="antara mb16"><div><b>Lacak stok</b>' +
                '<div class="kecil redup-tx">Stok berkurang otomatis tiap kali dipesan, ' +
                'dan kembali bila pesanan dibatalkan.</div></div>' +
                '<label class="sakelar"><input type="checkbox" id="m-lacak"' +
                  (m && m.lacak_stok ? ' checked' : '') + '><span></span></label></div>' +
              '<div id="m-stok-blok" class="rata gap16"' + (m && m.lacak_stok ? '' : ' hidden') + '>' +
                '<div class="grup" style="max-width:170px"><label class="label" for="m-stok">' +
                  (m ? 'Stok Saat Ini' : 'Stok Awal') + '</label>' +
                  '<input class="input num" id="m-stok" inputmode="numeric" value="' +
                    (m ? m.stok : 0) + '"></div>' +
                '<div class="grup" style="max-width:190px"><label class="label" for="m-stok-min">' +
                  'Peringatan Bila Tinggal</label>' +
                  '<input class="input num" id="m-stok-min" inputmode="numeric" value="' +
                    (m ? m.stok_minimum : 0) + '">' +
                  '<div class="bantuan">0 = tanpa peringatan</div></div>' +
              '</div>'
            : '') +
          '<div class="grup" style="max-width:160px"><label class="label" for="m-urut">Urutan Tampil</label>' +
            '<input class="input num" id="m-urut" inputmode="numeric" value="' + (m ? m.urutan : 99) + '"></div>' +
        '</div></div>' +

        '<div class="antara"><a class="btn btn-kedua" href="#/menu-kelola">Batal</a>' +
        '<button class="btn btn-utama" id="m-simpan">Simpan Menu</button></div>';

      pasangDropzone(ctx.el.querySelector('#zona-foto'), {
        maksMb: 2, maksPx: 1000,
        onPilih: function (data) { foto = data; }
      });

      var desk = ctx.el.querySelector('#m-desk'), hitung = ctx.el.querySelector('#m-hitung');
      function perbaruiHitung() { hitung.textContent = desk.value.length; }
      perbaruiHitung();
      ctx.on('#m-desk', 'input', perbaruiHitung);

      ctx.on('#m-simpan', 'click', function (e, btn) {
        var nama = ctx.el.querySelector('#m-nama').value.trim(),
            harga = parseInt(String(ctx.el.querySelector('#m-harga').value).replace(/\D/g, ''), 10) || 0;
        if (!nama) { toast('Nama menu wajib diisi.', 'bad'); return ctx.el.querySelector('#m-nama').focus(); }
        if (!harga) { toast('Harga wajib diisi.', 'bad'); return ctx.el.querySelector('#m-harga').focus(); }

        btn.disabled = true; btn.textContent = 'Menyimpan…';
        T('menu.simpan', {
          id: id, nama: nama, harga: harga,
          kategori_id: ctx.el.querySelector('#m-kat').value,
          deskripsi: desk.value.trim(),
          ikut_promo: ctx.el.querySelector('#m-promo').checked,
          habis: !ctx.el.querySelector('#m-ada').checked,
          urutan: parseInt(ctx.el.querySelector('#m-urut').value, 10) || 99,
          foto: foto || '',
          foto_file_id: m && m.foto ? m.foto : ''
        }, { sesudah: [['menu.list', {}]] })
          .then(function () { toast('Menu tersimpan.', 'ok'); Router.pergi('menu-kelola'); })
          .catch(function (er) {
            btn.disabled = false; btn.textContent = 'Simpan Menu';
            toast(er.message, 'bad');
          });
      });

      ctx.on('#m-lacak', 'change', function (e) {
        var blok = ctx.el.querySelector('#m-stok-blok');
        if (blok) blok.hidden = !e.target.checked;
      });

      ctx.pasang();
    });
  }
});

/* ==========================================================================
   PROMO
   ========================================================================== */
Router.daftar('promo-kelola', {
  judul: 'Promo',
  peran: O,
  muat: function () { return [['promo.ambil', {}]]; },

  render: function (ctx) {
    return Q('promo.ambil', {}).then(function (d) {
      if (ctx.basi()) return;
      var p = d.promo || {
        nama: 'Beli 10 Gratis 1', syarat: 10, berlaku_hari: 90,
        cakupan: 'SEMUA_IKUT_PROMO', tgl_mulai: hariIniStr(), tgl_akhir: '', status: 'AKTIF',
        klaim_semua: true, klaim_menu: []
      };
      var menuKedai = d.menu || [],
          terpilihKlaim = {};
      (p.klaim_menu || []).forEach(function (id) { terpilihKlaim[id] = 1; });

      ctx.el.innerHTML = '<div class="antara halaman-judul"><h2>Promo</h2>' +
        '<label class="rata gap8"><span class="kecil tebal">Promo Aktif</span>' +
        '<span class="sakelar"><input type="checkbox" id="p-aktif"' + (p.status === 'AKTIF' ? ' checked' : '') + '><span></span></span></label></div>' +

        '<div class="dua-kolom">' +
          '<div>' +
            '<div class="panel"><div class="panel-kepala"><h3>Aturan Promo</h3></div><div class="panel-isi">' +
              '<div class="grup"><label class="label" for="p-nama">Nama Promo</label>' +
                '<input class="input" id="p-nama" value="' + esc(p.nama) + '"></div>' +
              '<div class="baris2">' +
                '<div class="grup"><label class="label" for="p-syarat">Jumlah Cup Syarat</label>' +
                  '<input class="input num" id="p-syarat" inputmode="numeric" value="' + p.syarat + '"></div>' +
                '<div class="grup"><label class="label" for="p-hari">Voucher Berlaku</label>' +
                  '<div class="rata"><input class="input num" id="p-hari" inputmode="numeric" value="' + p.berlaku_hari + '">' +
                  '<span class="kecil redup-tx" style="white-space:nowrap">hari</span></div></div>' +
              '</div>' +
              '<div class="grup"><label class="label">Dihitung Berdasarkan</label>' +
                '<div class="radio-kartu terpilih"><div class="radio-bulat"></div><div>' +
                '<div class="radio-judul">Per Cup</div>' +
                '<div class="radio-ket">1 pesanan berisi 3 gelas menambah 3 cup.</div></div></div></div>' +
              '<div class="grup"><label class="label">Cakupan Menu <span class="redup-tx">(pengumpulan cup)</span></label>' +
                '<div class="radio-kartu terpilih"><div class="radio-bulat"></div><div>' +
                '<div class="radio-judul">Semua menu bertanda "Ikut Promo"</div>' +
                '<div class="radio-ket">Atur per menu di halaman Menu & Kategori.</div></div></div></div>' +

              '<div class="grup"><label class="label">Produk yang Bisa Diklaim Gratis</label>' +
                '<div class="radio-kartu klaim-mode' + (p.klaim_semua ? ' terpilih' : '') + '" data-klaim="semua">' +
                  '<div class="radio-bulat"></div><div>' +
                  '<div class="radio-judul">Semua produk</div>' +
                  '<div class="radio-ket">Pelanggan bebas memilih menu apa pun saat menukar voucher.</div>' +
                '</div></div>' +
                '<div class="radio-kartu klaim-mode' + (p.klaim_semua ? '' : ' terpilih') + '" data-klaim="pilih">' +
                  '<div class="radio-bulat"></div><div>' +
                  '<div class="radio-judul">Produk tertentu saja</div>' +
                  '<div class="radio-ket">Hanya menu yang dicentang di bawah yang bisa diambil gratis.</div>' +
                '</div></div>' +
                '<div id="klaim-daftar" class="klaim-daftar"' + (p.klaim_semua ? ' hidden' : '') + '>' +
                  (menuKedai.length
                    ? '<div class="antara klaim-kepala"><span class="kecil tebal" id="klaim-hitung"></span>' +
                        '<span class="rata gap8">' +
                        '<button type="button" class="tautan-btn" id="klaim-semua-btn">Pilih semua</button>' +
                        '<button type="button" class="tautan-btn" id="klaim-kosong-btn">Kosongkan</button>' +
                        '</span></div>' +
                      menuKedai.map(function (m) {
                        return '<label class="klaim-item"><input type="checkbox" class="klaim-cek" value="' +
                          esc(m.id) + '"' + (terpilihKlaim[m.id] ? ' checked' : '') + '>' +
                          '<span class="nm">' + esc(m.nama) + '</span>' +
                          '<span class="kecil redup-tx">' + rp(m.harga) + '</span></label>';
                      }).join('')
                    : '<div class="bantuan">Belum ada menu aktif. Tambahkan menu dulu di halaman ' +
                      'Menu &amp; Kategori sebelum membatasi produk klaim.</div>') +
                '</div>' +
              '</div>' +
              '<div class="baris2">' +
                '<div class="grup"><label class="label" for="p-mulai">Tanggal Mulai</label>' +
                  '<input class="input" id="p-mulai" type="date" value="' + esc(String(p.tgl_mulai).slice(0, 10)) + '"></div>' +
                '<div class="grup"><label class="label" for="p-akhir">Tanggal Akhir <span class="redup-tx">(opsional)</span></label>' +
                  '<input class="input" id="p-akhir" type="date" value="' + esc(String(p.tgl_akhir || '').slice(0, 10)) + '"></div>' +
              '</div>' +
              '<div class="spanduk spanduk-wait">' + ikon('alert', 18) +
                '<div class="spanduk-isi">Mengubah aturan <b>tidak</b> mengubah cup yang sudah terkumpul milik pelanggan.</div></div>' +
              '<button class="btn btn-utama" id="p-simpan">Simpan Aturan Promo</button>' +
            '</div></div>' +
          '</div>' +

          '<div>' +
            '<div class="panel"><div class="panel-kepala"><h3>Pratinjau Kartu Pelanggan</h3></div>' +
              '<div class="panel-isi"><div class="kartu-promo">' +
                '<div class="kp-judul" id="pv-nama">' + esc(p.nama) + '</div>' +
                '<div class="kp-sub">Tampilan di ponsel pelanggan</div>' +
                '<div class="cup-grid" id="pv-cup">' + barisCup(Math.min(8, p.syarat), p.syarat) + '</div>' +
                '<div class="kp-angka" id="pv-angka">' + Math.min(8, p.syarat) + ' dari ' + p.syarat + ' cup</div>' +
              '</div></div></div>' +
            '<div class="panel"><div class="panel-kepala"><h3>Statistik Bulan Ini</h3></div>' +
              '<div class="panel-isi">' +
                barisStat('Voucher Terbit', d.statistik.terbit) +
                barisStat('Voucher Ditukar', d.statistik.tukar) +
                barisStat('Nilai Digratiskan', rp(d.statistik.nilai)) +
              '</div></div>' +
          '</div>' +
        '</div>';

      function perbaruiPratinjau() {
        var s = parseInt(ctx.el.querySelector('#p-syarat').value, 10) || 10,
            isi = Math.min(Math.max(0, s - 2), s);
        ctx.el.querySelector('#pv-cup').innerHTML = barisCup(isi, s);
        ctx.el.querySelector('#pv-angka').textContent = isi + ' dari ' + s + ' cup';
        ctx.el.querySelector('#pv-nama').textContent = ctx.el.querySelector('#p-nama').value;
      }
      ctx.on('#p-syarat', 'input', perbaruiPratinjau);
      ctx.on('#p-nama', 'input', perbaruiPratinjau);

      // --- Pemilih produk yang bisa diklaim gratis ---------------------------
      function klaimSemua() {
        var k = ctx.el.querySelector('.klaim-mode[data-klaim="semua"]');
        return !!(k && k.classList.contains('terpilih'));
      }
      function cek() { return [].slice.call(ctx.el.querySelectorAll('.klaim-cek')); }
      function perbaruiHitung() {
        var el = ctx.el.querySelector('#klaim-hitung');
        if (!el) return;
        var n = cek().filter(function (c) { return c.checked; }).length;
        el.textContent = n + ' dari ' + cek().length + ' produk dipilih';
        /* Nol produk dipilih berarti voucher yang sudah terbit tidak bisa
           dipakai sama sekali. Ditandai di sini, bukan hanya ditolak server
           saat menyimpan. */
        el.className = n ? 'kecil tebal' : 'kecil tebal bad-tx';
      }
      function setMode(mode) {
        [].slice.call(ctx.el.querySelectorAll('.klaim-mode')).forEach(function (k) {
          k.classList.toggle('terpilih', k.getAttribute('data-klaim') === mode);
        });
        var daftar = ctx.el.querySelector('#klaim-daftar');
        if (daftar) daftar.hidden = (mode === 'semua');
        perbaruiHitung();
      }
      ctx.on('.klaim-mode', 'click', function (e, el) { setMode(el.getAttribute('data-klaim')); });
      ctx.on('.klaim-cek', 'change', perbaruiHitung);
      ctx.on('#klaim-semua-btn', 'click', function () {
        cek().forEach(function (c) { c.checked = true; }); perbaruiHitung();
      });
      ctx.on('#klaim-kosong-btn', 'click', function () {
        cek().forEach(function (c) { c.checked = false; }); perbaruiHitung();
      });
      perbaruiHitung();

      ctx.on('#p-simpan', 'click', function (e, btn) {
        btn.disabled = true; btn.textContent = 'Menyimpan…';
        T('promo.simpan', {
          nama: ctx.el.querySelector('#p-nama').value.trim(),
          syarat: parseInt(ctx.el.querySelector('#p-syarat').value, 10) || 10,
          berlaku_hari: parseInt(ctx.el.querySelector('#p-hari').value, 10) || 90,
          cakupan: 'SEMUA_IKUT_PROMO',
          klaim_semua: klaimSemua(),
          klaim_menu: cek().filter(function (c) { return c.checked; })
                           .map(function (c) { return c.value; }),
          tgl_mulai: ctx.el.querySelector('#p-mulai').value,
          tgl_akhir: ctx.el.querySelector('#p-akhir').value,
          aktif: ctx.el.querySelector('#p-aktif').checked
        }, { sesudah: [['promo.ambil', {}]] })
          .then(function () { toast('Aturan promo tersimpan.', 'ok'); Router.muatUlang(); })
          .catch(function (er) { btn.disabled = false; btn.textContent = 'Simpan Aturan Promo'; toast(er.message, 'bad'); });
      });

      ctx.pasang();
    });
  }
});


/* ==========================================================================
   AKUN KASIR
   ========================================================================== */
Router.daftar('kasir-akun', {
  judul: 'Akun Kasir',
  peran: O,
  muat: function () { return [['kasir.akun.list', {}]]; },

  render: function (ctx) {
    return Q('kasir.akun.list', {}).then(function (d) {
      if (ctx.basi()) return;

      ctx.el.innerHTML = '<div class="antara halaman-judul"><h2>Akun Kasir</h2>' +
        '<button class="btn btn-utama" data-aksi="tambah">' + ikon('plus', 18) + ' Tambah Kasir</button></div>' +

        '<div class="spanduk spanduk-info">' + ikon('info', 18) +
          '<div class="spanduk-isi"><b>' + d.kuota.terpakai + ' dari ' + d.kuota.batas +
          '</b> akun kasir terpakai (' + esc(d.kuota.paket) + ').</div>' +
          '<a class="kecil" href="#/langganan">Lihat Paket</a></div>' +

        '<div class="panel"><div class="tabel-bungkus"><table class="tabel">' +
          '<thead><tr><th>Nama</th><th>Nama Pengguna</th><th>Status</th>' +
          '<th>Login Terakhir</th><th class="num">Transaksi Bulan Ini</th><th></th></tr></thead><tbody>' +
          (d.kasir.length ? d.kasir.map(function (k) {
            return '<tr' + (k.status !== 'AKTIF' ? ' class="redup"' : '') + '>' +
              '<td><b>' + esc(k.nama) + '</b></td>' +
              '<td class="mono">' + esc(k.username) + '</td>' +
              '<td>' + lencana(k.status) + '</td>' +
              '<td class="kecil redup-tx">' + esc(k.login_terakhir ? tglJam(k.login_terakhir) : 'Belum pernah') + '</td>' +
              '<td class="num">' + k.transaksi + '</td>' +
              '<td class="aksi-sel">' +
                '<button class="ikon-btn" data-aksi="reset" data-id="' + esc(k.id) + '" data-nama="' + esc(k.nama) + '" title="Reset PIN">' + ikon('key', 18) + '</button>' +
                '<button class="ikon-btn" data-aksi="status" data-id="' + esc(k.id) + '" data-nama="' + esc(k.nama) +
                  '" data-uname="' + esc(k.username) + '" data-ke="' + (k.status === 'AKTIF' ? 'NONAKTIF' : 'AKTIF') + '" title="' +
                  (k.status === 'AKTIF' ? 'Nonaktifkan' : 'Aktifkan') + '">' +
                  ikon(k.status === 'AKTIF' ? 'ban' : 'play', 18) + '</button>' +
              '</td></tr>';
          }).join('') : '<tr><td colspan="6">' + kosong('users', 'Belum ada akun kasir',
            'Buat akun agar kasir bisa masuk ke panel kasir.') + '</td></tr>') +
          '</tbody></table></div></div>';

      ctx.aksi({
        tambah: function () {
          if (d.kuota.batas && d.kuota.terpakai >= d.kuota.batas) {
            return toast('Batas ' + d.kuota.batas + ' akun kasir untuk paket ini sudah tercapai.', 'wait');
          }
          Modal.buka({
            judul: 'Tambah Kasir',
            isi: '<div class="grup"><label class="label" for="k-nama">Nama Lengkap <span class="wajib">*</span></label>' +
                 '<input class="input" id="k-nama"></div>' +
                 '<div class="grup"><label class="label" for="k-uname">Nama Pengguna <span class="wajib">*</span></label>' +
                 '<input class="input mono" id="k-uname" placeholder="mis. sari">' +
                 '<div class="bantuan">Huruf kecil, angka, titik atau strip. Tanpa spasi.</div></div>' +
                 '<div class="grup"><label class="label" for="k-pin">PIN Awal</label>' +
                 '<div class="rata"><input class="input mono" id="k-pin" inputmode="numeric" placeholder="6 digit">' +
                 '<button class="btn btn-kedua btn-kecil" id="k-acak">Buat Acak</button></div></div>' +
                 '<div class="spanduk spanduk-wait">' + ikon('alert', 18) +
                 '<div class="spanduk-isi">Catat PIN ini — tidak dapat dilihat lagi setelah disimpan.</div></div>',
            kaki: '<button class="btn btn-kedua" data-tutup>Batal</button>' +
                  '<button class="btn btn-utama" id="k-simpan">Simpan</button>',
            setelah: function (lap) {
              lap.querySelector('#k-acak').addEventListener('click', function () {
                lap.querySelector('#k-pin').value = String(Math.floor(100000 + Math.random() * 900000));
              });
              lap.querySelector('#k-simpan').addEventListener('click', function (e) {
                var b = e.target;
                b.disabled = true; b.textContent = 'Menyimpan…';
                T('kasir.akun.simpan', {
                  nama: lap.querySelector('#k-nama').value.trim(),
                  username: lap.querySelector('#k-uname').value.trim(),
                  pin: lap.querySelector('#k-pin').value.trim()
                }, { sesudah: [['kasir.akun.list', {}]] })
                  .then(function (r) {
                    Modal.tutup();
                    tampilkanPin(r.pin, lap.querySelector ? '' : '');
                    Router.muatUlang();
                  })
                  .catch(function (er) { b.disabled = false; b.textContent = 'Simpan'; toast(er.message, 'bad'); });
              });
            }
          });
        },

        reset: function (t) {
          konfirmasi({
            judul: 'Reset PIN — ' + t.getAttribute('data-nama'),
            isi: '<p>PIN lama langsung tidak berlaku. PIN baru akan ditampilkan sekali.</p>',
            ya: 'Reset PIN'
          }).then(function (ok) {
            if (!ok) return;
            T('kasir.akun.reset', { id: t.getAttribute('data-id') }, { sesudah: [['kasir.akun.list', {}]] })
              .then(function (r) { tampilkanPin(r.pin); Router.muatUlang(); })
              .catch(function (e) { toast(e.message, 'bad'); });
          });
        },

        status: function (t) {
          T('kasir.akun.simpan', {
            id: t.getAttribute('data-id'),
            nama: t.getAttribute('data-nama'),
            username: t.getAttribute('data-uname'),
            status: t.getAttribute('data-ke')
          }, { sesudah: [['kasir.akun.list', {}]] })
            .then(function () {
              toast(t.getAttribute('data-ke') === 'AKTIF' ? 'Akun diaktifkan.' : 'Akun dinonaktifkan.', 'ok');
              Router.muatUlang();
            })
            .catch(function (e) { toast(e.message, 'bad'); });
        }
      });

      ctx.pasang();
    });
  }
});

function tampilkanPin(pin) {
  Modal.buka({
    judul: 'PIN Kasir',
    isi: '<div class="tengah"><div class="bantuan mb8">Catat atau salin sekarang — PIN tidak dapat dilihat lagi.</div>' +
      '<div class="ringkas-kotak mono" style="font-size:30px;font-weight:700;letter-spacing:.12em">' + esc(pin) + '</div>' +
      '<button class="btn btn-kedua mt16" data-salin-pin="' + esc(pin) + '">' + ikon('copy', 18) + ' Salin PIN</button></div>',
    kaki: '<button class="btn btn-utama" data-tutup>Selesai</button>',
    setelah: function (lap) {
      lap.querySelector('[data-salin-pin]').addEventListener('click', function (e) {
        salin(e.target.closest('[data-salin-pin]').getAttribute('data-salin-pin'));
      });
    }
  });
}

/* ==========================================================================
   PELANGGAN
   ========================================================================== */
Router.daftar('pelanggan', {
  judul: 'Pelanggan',
  peran: O,
  muat: function () { return [['pelanggan.list', { q: '' }]]; },

  render: function (ctx) {
    var cari = ctx.st.cari || '';
    return Q('pelanggan.list', { q: cari }).then(function (d) {
      if (ctx.basi()) return;

      ctx.el.innerHTML = '<div class="antara halaman-judul"><h2>Pelanggan</h2>' +
        '<button class="btn btn-kedua" data-aksi="unduh">' + ikon('download', 18) + ' Unduh CSV</button></div>' +

        '<div class="stat-grid">' +
          kartuStat('Total Pelanggan', d.stat.total) +
          kartuStat('Baru Bulan Ini', d.stat.baru_bulan_ini) +
          kartuStat('Punya Voucher Aktif', d.stat.punya_voucher) +
        '</div>' +

        '<div class="filter-bar"><div class="cari-bungkus">' + ikon('search', 18) +
          '<input class="input" id="f-cari" placeholder="Cari nama atau nomor HP" value="' + esc(cari) + '"></div></div>' +

        '<div class="panel"><div class="tabel-bungkus"><table class="tabel">' +
          '<thead><tr><th>Nama</th><th>Nomor HP</th><th class="num">Transaksi</th>' +
          '<th class="num">Total Belanja</th><th>Kartu Promo</th><th>Voucher</th><th>Terakhir Beli</th><th></th></tr></thead><tbody>' +
          (d.pelanggan.length ? d.pelanggan.slice(0, 200).map(function (c) {
            return '<tr><td><b>' + esc(c.nama) + '</b></td>' +
              '<td class="mono">' + esc(hpTampil(c.no_hp)) + '</td>' +
              '<td class="num">' + c.total_transaksi + '</td>' +
              '<td class="num">' + rp(c.total_belanja) + '</td>' +
              '<td><div class="rata gap8"><div class="bar-mini" style="width:70px"><i style="width:' +
                Math.round(Math.min(1, c.cup / 10) * 100) + '%;background:var(--caramel)"></i></div>' +
                '<span class="kecil num">' + c.cup + '</span></div></td>' +
              '<td>' + (c.voucher ? '<span class="lencana l-promo">' + c.voucher + ' tersedia</span>' : '<span class="redup-tx">—</span>') + '</td>' +
              '<td class="kecil redup-tx">' + esc(tgl(c.terakhir)) + '</td>' +
              '<td class="aksi-sel"><button class="ikon-btn" data-aksi="detail" data-hp="' + esc(c.no_hp) + '">' +
                ikon('eye', 18) + '</button></td></tr>';
          }).join('') : '<tr><td colspan="8">' + kosong('heart', 'Belum ada pelanggan',
            'Pelanggan tercatat otomatis saat memesan dengan nomor HP.') + '</td></tr>') +
          '</tbody></table></div>' +
          '<div class="halaman-nav"><span class="info">Menampilkan ' +
            Math.min(200, d.pelanggan.length) + ' dari ' + d.pelanggan.length + ' pelanggan</span></div></div>';

      ctx.on('#f-cari', 'input', debounce(function (e) { ctx.st.cari = e.target.value; Router.tampilkan(true, true); }, 300));

      ctx.aksi({
        unduh: function () {
          unduhCsv('pelanggan-' + hariIniStr() + '.csv',
            ['Nama', 'Nomor HP', 'Transaksi', 'Total Belanja', 'Cup Berjalan', 'Voucher', 'Terakhir Beli'],
            d.pelanggan.map(function (c) {
              return [c.nama, "'" + c.no_hp, c.total_transaksi, c.total_belanja, c.cup, c.voucher, c.terakhir];
            }));
          toast('Berkas CSV diunduh — bisa dibuka langsung di Excel.', 'ok');
        },
        detail: function (t) { laciPelanggan(t.getAttribute('data-hp')); }
      });

      ctx.pasang();
    });
  }
});

function laciPelanggan(hp) {
  Modal.buka({
    judul: 'Detail Pelanggan', laci: true,
    isi: skeleton(3, 70),
    setelah: function (lap) {
      Q('pelanggan.detail', { no_hp: hp }).then(function (c) {
        var isi = lap.querySelector('.modal-isi');
        if (!isi) return;
        isi.innerHTML =
          '<h2 class="serif">' + esc(c.nama) + '</h2>' +
          '<div class="mono redup-tx mb16">' + esc(hpTampil(c.no_hp)) + '</div>' +
          '<div class="stat-grid" style="grid-template-columns:repeat(3,1fr)">' +
            kartuStat('Transaksi', c.total_transaksi) +
            kartuStat('Belanja', rpSingkat(c.total_belanja)) +
            kartuStat('Cup', c.cup) +
          '</div>' +
          (c.voucher.length ? '<div class="promo-sorot">' + ikon('gift', 20) +
            '<div class="tx">' + c.voucher.length + ' voucher tersedia</div></div>' : '') +
          '<h3 class="mt24 mb8">Riwayat Promo</h3>' +
          '<div class="panel"><div class="tabel-bungkus"><table class="tabel"><tbody>' +
            (c.riwayat_promo.length ? c.riwayat_promo.map(function (r) {
              return '<tr><td class="kecil">' + esc(tglJam(r.waktu)) + '</td>' +
                '<td>' + lencana(r.jenis) + '</td>' +
                '<td class="num">' + (r.cup > 0 ? '+' + r.cup : (r.cup < 0 ? r.cup : '—')) + '</td>' +
                '<td class="num redup-tx">saldo ' + r.saldo + '</td></tr>';
            }).join('') : '<tr><td class="kecil redup-tx">Belum ada riwayat promo.</td></tr>') +
          '</tbody></table></div></div>' +
          '<h3 class="mt24 mb8">Pesanan Terakhir</h3>' +
          '<div class="panel"><div class="tabel-bungkus"><table class="tabel"><tbody>' +
            (c.pesanan.length ? c.pesanan.map(function (o) {
              return '<tr><td class="mono kecil">' + esc(o.no_pesanan) + '</td>' +
                '<td class="kecil">' + esc(tglJam(o.tgl)) + '</td>' +
                '<td class="num">' + rp(o.total) + '</td>' +
                '<td>' + lencana(o.status) + '</td></tr>';
            }).join('') : '<tr><td class="kecil redup-tx">Belum ada pesanan.</td></tr>') +
          '</tbody></table></div></div>';
      }).catch(function (e) {
        var isi = lap.querySelector('.modal-isi');
        if (isi) isi.innerHTML = galatKotak(e);
      });
    }
  });
}

/* ==========================================================================
   LAPORAN
   ========================================================================== */
Router.daftar('laporan', {
  judul: 'Laporan',
  peran: O,
  muat: function () {
    return [['laporan.data', { dari: tambahHari(hariIniStr(), -29), sampai: hariIniStr() }]];
  },

  render: function (ctx) {
    var preset = ctx.st.preset || '30',
        dari = ctx.st.dari || tambahHari(hariIniStr(), -29),
        sampai = ctx.st.sampai || hariIniStr();

    return Q('laporan.data', { dari: dari, sampai: sampai }).then(function (d) {
      if (ctx.basi()) return;
      var s = d.stat;

      var presets = [['hari', 'Hari Ini'], ['7', '7 Hari'], ['30', '30 Hari'],
                     ['bulan', 'Bulan Ini'], ['lalu', 'Bulan Lalu'], ['pilih', 'Rentang Pilihan']];

      var html = '<div class="antara halaman-judul"><h2>Laporan</h2>' +
        '<button class="btn btn-utama" data-aksi="unduh-trx">' + ikon('download', 18) + ' Unduh CSV</button></div>' +

        '<div class="filter-bar">' +
          '<div class="chip-baris">' + presets.map(function (p) {
            return '<button class="chip chip-gelap' + (preset === p[0] ? ' terpilih' : '') +
              '" data-preset="' + p[0] + '">' + p[1] + '</button>';
          }).join('') + '</div>' +
          (preset === 'pilih'
            ? '<input class="input" type="date" id="d-dari" value="' + esc(dari) + '">' +
              '<input class="input" type="date" id="d-sampai" value="' + esc(sampai) + '">' +
              '<button class="btn btn-utama btn-kecil" id="d-terap">Terapkan</button>'
            : '<span class="pil">' + ikon('calendar', 14) + esc(tgl(dari)) + ' – ' + esc(tgl(sampai)) + '</span>') +
        '</div>';

      html += '<div class="stat-grid">' +
        kartuStat('Total Omzet', rp(s.omzet)) +
        kartuStat('Jumlah Transaksi', s.transaksi) +
        kartuStat('Rata-rata', rp(s.rata)) +
        kartuStat('Cup Terjual', s.cup) +
        '<div class="stat"><div class="stat-label">Nilai Promo</div>' +
          '<div class="stat-nilai num" style="color:var(--wait-tx)">' + rp(s.nilai_promo) + '</div>' +
          (s.dibatalkan ? '<div class="stat-delta">' + s.dibatalkan + ' transaksi dibatalkan</div>' : '') +
          (s.kedaluwarsa ? '<div class="stat-delta">' + s.kedaluwarsa +
            ' pesanan kedaluwarsa (tidak pernah diproses)</div>' : '') + '</div>' +
      '</div>';

      html += '<div class="panel"><div class="panel-kepala"><h3>Omzet per Hari</h3></div>' +
        '<div class="panel-isi">' + grafikBatang(d.per_hari.map(function (x) {
          return { nilai: x.nilai, label: x.tgl, ringkas: String(x.tgl).slice(8) };
        }), { tinggi: 260 }) + '</div></div>';

      html += '<div class="dua-kolom">' +
        '<div class="panel"><div class="panel-kepala"><h3>Omzet 12 Bulan Terakhir</h3></div>' +
          '<div class="panel-isi">' + grafikGaris(d.per_bulan) + '</div></div>' +
        '<div class="panel"><div class="panel-kepala"><h3>Kanal Penjualan</h3></div>' +
          '<div class="panel-isi">' + grafikDonat(d.kanal) + '</div></div>' +
      '</div>';

      html += '<div class="dua-sama">' +
        '<div class="panel"><div class="panel-kepala"><h3>Menu Terlaris</h3>' +
          '<a href="#" data-aksi="unduh-menu">Unduh CSV</a></div>' +
          '<div class="tabel-bungkus"><table class="tabel"><thead><tr><th>#</th><th>Menu</th>' +
          '<th class="num">Cup</th><th class="num">Omzet</th><th>Kontribusi</th></tr></thead><tbody>' +
          (d.terlaris.length ? d.terlaris.map(function (m, i) {
            return '<tr><td class="redup-tx">' + (i + 1) + '</td><td><b>' + esc(m.nama) + '</b></td>' +
              '<td class="num">' + m.cup + '</td><td class="num">' + rp(m.omzet) + '</td>' +
              '<td><div class="bar-mini"><i style="width:' + m.kontribusi + '%"></i></div>' +
              '<span class="kecil redup-tx">' + m.kontribusi + '%</span></td></tr>';
          }).join('') : '<tr><td colspan="5" class="kecil redup-tx">Belum ada data.</td></tr>') +
          '</tbody></table></div></div>' +

        '<div class="panel"><div class="panel-kepala"><h3>Pelanggan Paling Sering Beli</h3></div>' +
          '<div class="tabel-bungkus"><table class="tabel"><thead><tr><th>#</th><th>Nama</th>' +
          '<th class="num">Transaksi</th><th class="num">Belanja</th></tr></thead><tbody>' +
          (d.pelanggan.length ? d.pelanggan.map(function (c, i) {
            return '<tr><td class="redup-tx">' + (i + 1) + '</td>' +
              '<td><b>' + esc(c.nama || 'Umum') + '</b><div class="kecil redup-tx mono">' +
              esc(hpTampil(c.no_hp)) + '</div></td>' +
              '<td class="num">' + c.trx + '</td><td class="num">' + rp(c.belanja) + '</td></tr>';
          }).join('') : '<tr><td colspan="4" class="kecil redup-tx">Belum ada data.</td></tr>') +
          '</tbody></table></div></div>' +
      '</div>';

      html += '<div class="panel"><div class="panel-kepala"><h3>Semua Transaksi</h3>' +
        '<span class="kecil redup-tx">' + d.transaksi.length + ' baris</span></div>' +
        '<div class="tabel-bungkus"><table class="tabel"><thead><tr><th>No. Pesanan</th><th>Tanggal</th>' +
        '<th>Kanal</th><th>Pelanggan</th><th class="num">Total</th><th>Metode</th><th>Kasir</th><th>Status</th></tr></thead><tbody>' +
        (d.transaksi.length ? d.transaksi.slice(0, 200).map(function (o) {
          var batal = o.status === 'DIBATALKAN';
          return '<tr' + (batal ? ' class="redup"' : '') + '>' +
            '<td class="mono">' + esc(o.no_pesanan) + '</td>' +
            '<td class="kecil">' + esc(tglJam(o.tgl)) + '</td>' +
            '<td>' + lencana(o.kanal) + '</td>' +
            '<td>' + esc(o.nama) + '</td>' +
            '<td class="num' + (batal ? ' coret' : '') + '">' + rp(o.total) + '</td>' +
            '<td>' + labelStatus(o.metode) + '</td>' +
            '<td class="kecil">' + esc(o.kasir) + '</td>' +
            '<td>' + lencana(o.status) + '</td></tr>';
        }).join('') : '<tr><td colspan="8">' + kosong('file', 'Belum ada transaksi pada periode ini') + '</td></tr>') +
        '</tbody></table></div>' +
        '<div class="halaman-nav"><span class="info">Menampilkan ' + Math.min(200, d.transaksi.length) +
          ' dari ' + d.transaksi.length + ' transaksi</span>' +
          '<span class="info">Transaksi dibatalkan dan pesanan kedaluwarsa tidak dihitung dalam omzet.</span></div></div>';

      ctx.el.innerHTML = html;

      ctx.on('[data-preset]', 'click', function (e, t) {
        var p = t.getAttribute('data-preset'), h = hariIniStr();
        ctx.st.preset = p;
        if (p === 'hari') { ctx.st.dari = h; ctx.st.sampai = h; }
        else if (p === '7') { ctx.st.dari = tambahHari(h, -6); ctx.st.sampai = h; }
        else if (p === '30') { ctx.st.dari = tambahHari(h, -29); ctx.st.sampai = h; }
        else if (p === 'bulan') { ctx.st.dari = h.slice(0, 8) + '01'; ctx.st.sampai = h; }
        else if (p === 'lalu') {
          var dt = new Date(h + 'T00:00:00'); dt.setMonth(dt.getMonth() - 1);
          var b = dt.getFullYear() + '-' + ('0' + (dt.getMonth() + 1)).slice(-2);
          var akhir = new Date(dt.getFullYear(), dt.getMonth() + 1, 0);
          ctx.st.dari = b + '-01';
          ctx.st.sampai = b + '-' + ('0' + akhir.getDate()).slice(-2);
        }
        Router.tampilkan(true, true);
      });
      ctx.on('#d-terap', 'click', function () {
        ctx.st.dari = ctx.el.querySelector('#d-dari').value;
        ctx.st.sampai = ctx.el.querySelector('#d-sampai').value;
        Router.tampilkan(true, true);
      });

      ctx.aksi({
        'unduh-trx': function () {
          unduhCsv('transaksi-' + dari + '_' + sampai + '.csv',
            ['No. Pesanan', 'Tanggal', 'Kanal', 'Pelanggan', 'Nomor HP', 'Total', 'Metode', 'Kasir', 'Status'],
            d.transaksi.map(function (o) {
              return [o.no_pesanan, o.tgl, o.kanal, o.nama, "'" + o.no_hp, o.total, o.metode, o.kasir, o.status];
            }));
          toast('Berkas CSV diunduh.', 'ok');
        },
        'unduh-menu': function () {
          unduhCsv('menu-terlaris-' + dari + '_' + sampai + '.csv',
            ['Peringkat', 'Menu', 'Cup Terjual', 'Omzet', 'Kontribusi %'],
            d.terlaris.map(function (m, i) { return [i + 1, m.nama, m.cup, m.omzet, m.kontribusi]; }));
          toast('Berkas CSV diunduh.', 'ok');
        }
      });

      ctx.pasang();
    });
  }
});

/* ==========================================================================
   LANGGANAN — tetap dapat diakses saat kedai ditangguhkan
   ========================================================================== */
Router.daftar('langganan', {
  judul: 'Langganan',
  peran: O,
  muat: function () { return [['langganan.saya', {}]]; },

  render: function (ctx) {
    return Q('langganan.saya', {}).then(function (d) {
      if (ctx.basi()) return;
      var bukti = null,
          belum = d.tagihan.filter(function (t) { return t.status !== 'LUNAS'; });

      var html = '<h2 class="halaman-judul">Langganan</h2>';

      if (d.kedai.status === 'DITANGGUHKAN' || d.kedai.status === 'NONAKTIF') {
        html += '<div class="spanduk spanduk-bad">' + ikon('pause', 20) +
          '<div class="spanduk-isi"><b>Kedai Anda ditangguhkan.</b><br>' +
          'Halaman pesanan pelanggan dan panel kasir tidak dapat diakses. ' +
          'Unggah bukti bayar di bawah untuk mengaktifkan kembali — halaman ini tetap bisa Anda pakai.</div></div>';
      } else if (d.kedai.sisa_hari <= 7) {
        html += '<div class="spanduk spanduk-wait">' + ikon('alert', 20) +
          '<div class="spanduk-isi">Jatuh tempo ' + tgl(d.kedai.tgl_jatuh_tempo) +
          ' (' + (d.kedai.sisa_hari < 0 ? 'lewat ' + Math.abs(d.kedai.sisa_hari) + ' hari' :
            d.kedai.sisa_hari + ' hari lagi') + ').</div></div>';
      }

      html += '<div class="dua-kolom"><div>' +
        '<div class="panel"><div class="panel-kepala"><h3>Paket Aktif</h3>' + lencana(d.kedai.status) + '</div>' +
          '<div class="panel-isi">' +
            '<div class="serif" style="font-size:22px">' + esc(d.paket ? d.paket.nama : '-') + '</div>' +
            '<div class="stat-nilai num mb16">' + rp(d.paket ? d.paket.harga : 0) +
              ' <span class="kecil redup-tx" style="font-weight:400">/ bulan</span></div>' +
            barisStat('Batas Kasir', (d.paket ? d.paket.batas_kasir : 0) + ' akun') +
            barisStat('Mulai', tgl(d.kedai.tgl_mulai)) +
            barisStat('Jatuh Tempo', tgl(d.kedai.tgl_jatuh_tempo)) +
          '</div></div>';

      if (belum.length) {
        html += '<div class="panel"><div class="panel-kepala"><h3>Tagihan Belum Lunas</h3></div>' +
          '<div class="tabel-bungkus"><table class="tabel"><tbody>' +
          belum.map(function (t) {
            return '<tr><td><b>Periode ' + esc(namaBulan(t.periode)) + '</b>' +
              '<div class="kecil redup-tx">Jatuh tempo ' + tgl(t.tgl_jatuh_tempo) + '</div></td>' +
              '<td class="num">' + rp(t.jumlah) + '</td><td>' + lencana(t.status) + '</td></tr>';
          }).join('') + '</tbody></table></div></div>';
      }

      html += '<div class="panel"><div class="panel-kepala"><h3>Unggah Bukti Bayar</h3></div><div class="panel-isi">' +
          (belum.length
            ? '<div class="grup"><label class="label" for="lg-tagihan">Tagihan</label>' +
                '<select class="pilih" id="lg-tagihan">' + belum.map(function (t) {
                  return '<option value="' + esc(t.id) + '">' + esc(namaBulan(t.periode)) + ' — ' + rp(t.jumlah) + '</option>';
                }).join('') + '</select></div>' +
              '<div class="grup"><label class="label">Metode</label>' +
                '<div class="chip-baris" id="lg-metode">' +
                  ['TRANSFER', 'QRIS', 'TUNAI'].map(function (m, i) {
                    return '<button class="chip' + (i === 0 ? ' terpilih' : '') + '" data-m="' + m + '">' + labelStatus(m) + '</button>';
                  }).join('') + '</div></div>' +
              (d.rekening_sistem ? '<div class="ringkas-kotak mb16"><div class="kecil redup-tx mb8">Rekening tujuan</div>' +
                '<div class="mono tebal">' + esc(d.rekening_sistem) + '</div>' +
                '<button class="btn btn-kedua btn-kecil mt8" data-salin-rek="' + esc(d.rekening_sistem) + '">' +
                ikon('copy', 16) + ' Salin</button></div>' : '') +
              '<div class="grup"><label class="label" for="lg-jumlah">Jumlah Dibayar</label>' +
                '<input class="input num" id="lg-jumlah" inputmode="numeric" value="' + (belum[0] ? belum[0].jumlah : '') + '"></div>' +
              '<div id="lg-zona"><div class="dropzone">' + ikon('upload', 24) +
                '<div class="dropzone-judul">Unggah bukti bayar</div>' +
                '<div class="bantuan">JPG, PNG, atau PDF — maksimal 5 MB</div></div>' +
                '<input type="file" accept="image/*,application/pdf" hidden><div data-pratinjau hidden></div></div>' +
              '<button class="btn btn-utama btn-penuh mt16" id="lg-kirim">Kirim Bukti Bayar</button>'
            : '<div class="kosong kecil">' + ikon('checkC', 36) +
              '<div class="kosong-judul mt8">Semua tagihan sudah lunas</div></div>') +
        '</div></div></div>';

      html += '<div><div class="panel"><div class="panel-kepala"><h3>Riwayat Pembayaran</h3></div>' +
        '<div class="tabel-bungkus"><table class="tabel"><thead><tr><th>Tanggal</th>' +
        '<th class="num">Jumlah</th><th>Metode</th><th>Status</th><th>Catatan</th></tr></thead><tbody>' +
        (d.pembayaran.length ? d.pembayaran.map(function (b) {
          return '<tr><td class="kecil">' + esc(tglJam(b.tgl_unggah)) + '</td>' +
            '<td class="num">' + rp(b.jumlah) + '</td>' +
            '<td>' + labelStatus(b.metode) + '</td>' +
            '<td>' + lencana(b.status) + '</td>' +
            '<td class="kecil redup-tx">' + esc(b.catatan || '—') + '</td></tr>';
        }).join('') : '<tr><td colspan="5" class="kecil redup-tx">Belum ada pembayaran.</td></tr>') +
        '</tbody></table></div></div></div></div>';

      ctx.el.innerHTML = html;

      var zona = ctx.el.querySelector('#lg-zona');
      if (zona) pasangDropzone(zona, { maksMb: 5, maksPx: 1600, onPilih: function (data) { bukti = data; } });

      var metode = 'TRANSFER';
      ctx.on('#lg-metode .chip', 'click', function (e, t) {
        metode = t.getAttribute('data-m');
        Array.prototype.forEach.call(ctx.el.querySelectorAll('#lg-metode .chip'), function (c) {
          c.classList.toggle('terpilih', c === t);
        });
      });
      ctx.on('[data-salin-rek]', 'click', function (e, t) { salin(t.getAttribute('data-salin-rek')); });

      ctx.on('#lg-kirim', 'click', function (e, btn) {
        if (!bukti) return toast('Unggah bukti bayar dulu.', 'wait');
        btn.disabled = true; btn.textContent = 'Mengirim…';
        T('langganan.bayar', {
          tagihan_id: ctx.el.querySelector('#lg-tagihan').value,
          jumlah: parseInt(String(ctx.el.querySelector('#lg-jumlah').value).replace(/\D/g, ''), 10) || 0,
          metode: metode, bukti: bukti
        }, { sesudah: [['langganan.saya', {}]] })
          .then(function () {
            toast('Bukti bayar terkirim. Menunggu verifikasi admin.', 'ok');
            Router.muatUlang();
          })
          .catch(function (er) { btn.disabled = false; btn.textContent = 'Kirim Bukti Bayar'; toast(er.message, 'bad'); });
      });

      ctx.pasang();
    });
  }
});

/* ==========================================================================
   PROFIL KEDAI
   ========================================================================== */
Router.daftar('profil', {
  judul: 'Profil Kedai',
  peran: O,
  muat: function () { return [['kedai.profil', {}]]; },

  render: function (ctx) {
    return Q('kedai.profil', {}).then(function (k) {
      if (ctx.basi()) return;
      var logo = null, qris = null,
          warnaPilihan = ['#C2663C', '#4A3228', '#5F7355', '#C99A4E', '#8A6220', '#3C5F7D'],
          tautan = location.origin + location.pathname + '?kedai=' + k.slug;

      ctx.el.innerHTML = '<h2 class="halaman-judul">Profil Kedai</h2>' +
        '<div class="dua-kolom"><div>' +
          '<div class="panel"><div class="panel-kepala"><h3>Identitas Kedai</h3></div><div class="panel-isi">' +
            '<div class="grup"><label class="label" for="p-nama">Nama Kedai</label>' +
              '<input class="input" id="p-nama" value="' + esc(k.nama) + '"></div>' +
            '<div class="grup"><label class="label" for="p-alamat">Alamat</label>' +
              '<textarea class="area" id="p-alamat">' + esc(k.alamat) + '</textarea></div>' +
            '<div class="baris2">' +
              '<div class="grup"><label class="label" for="p-kota">Kota</label>' +
                '<input class="input" id="p-kota" value="' + esc(k.kota) + '"></div>' +
              '<div class="grup"><label class="label" for="p-hp">Nomor HP Kedai</label>' +
                '<input class="input" id="p-hp" value="' + esc(k.no_hp) + '"></div>' +
            '</div>' +
            '<div class="grup"><label class="label" for="p-jam">Jam Buka</label>' +
              '<input class="input" id="p-jam" value="' + esc(k.jam_buka) + '" placeholder="08.00–22.00"></div>' +
            '<div class="grup"><label class="label">Tautan Pesanan</label>' +
              '<input class="input mono" readonly value="' + esc(tautan) + '">' +
              '<div class="rata gap8 mt8">' +
                '<button class="btn btn-kedua btn-kecil" data-aksi="salin-tautan">' + ikon('copy', 16) + ' Salin Tautan</button>' +
                '<a class="btn btn-kedua btn-kecil" href="' + esc(tautan) + '" target="_blank" rel="noopener">Buka Halaman</a>' +
              '</div></div>' +
          '</div></div>' +

          '<div class="panel"><div class="panel-kepala"><h3>Logo & Tampilan</h3></div><div class="panel-isi">' +
            '<div class="grup"><label class="label">Logo Kedai</label>' +
              '<div id="zona-logo" style="max-width:260px"><div class="dropzone">' + ikon('image', 24) +
                '<div class="dropzone-judul">Unggah logo</div>' +
                '<div class="bantuan">PNG atau JPG — maks 2 MB</div></div>' +
                '<input type="file" accept="image/*" hidden><div data-pratinjau hidden></div></div></div>' +
            '<div class="grup"><label class="label">Warna Aksen</label>' +
              '<div class="rata bungkus gap8" id="p-warna">' +
                warnaPilihan.map(function (w) {
                  return '<button class="warna-pil" data-w="' + w + '" style="width:36px;height:36px;border-radius:50%;' +
                    'background:' + w + ';border:' + (k.warna === w ? '3px solid var(--espresso)' : '1px solid var(--sand)') +
                    ';cursor:pointer"></button>';
                }).join('') +
                '<input class="input mono" id="p-hex" style="width:120px" value="' + esc(k.warna) + '"></div>' +
              '<div class="bantuan">Warna ini hanya tampil di halaman pelanggan kedai Anda.</div></div>' +
          '</div></div>' +

          '<div class="panel"><div class="panel-kepala"><h3>Pembayaran</h3></div><div class="panel-isi">' +
            '<div class="grup"><label class="label" for="p-rek">Rekening Tujuan</label>' +
              '<input class="input" id="p-rek" value="' + esc(k.rekening) + '" placeholder="BCA · 1234567890 · a.n. Nama Pemilik"></div>' +
            '<div class="grup"><label class="label">Gambar QRIS</label>' +
              '<div id="zona-qris" style="max-width:260px"><div class="dropzone">' + ikon('qr', 24) +
                '<div class="dropzone-judul">Unggah QRIS statis</div>' +
                '<div class="bantuan">PNG atau JPG — maks 2 MB</div></div>' +
                '<input type="file" accept="image/*" hidden><div data-pratinjau hidden></div></div></div>' +
          '</div></div>' +

          '<div class="panel"><div class="panel-kepala"><h3>Manajemen Stok</h3>' +
            '<label class="rata gap8"><span class="kecil tebal">Aktifkan</span>' +
            '<span class="sakelar"><input type="checkbox" id="p-stok"' +
              (k.stok_aktif ? ' checked' : '') + '><span></span></span></label></div>' +
            '<div class="panel-isi">' +
              '<div class="bantuan">Saat aktif, tiap menu bisa diberi sakelar ' +
              '<b>Lacak stok</b> beserta jumlahnya. Stok berkurang otomatis saat pesanan ' +
              'masuk antrean, dan kembali bila pesanan dibatalkan atau kedaluwarsa. Menu ' +
              'yang stoknya nol otomatis ditandai habis dan tidak bisa dipesan.<br><br>' +
              'Pelacakan dipilih <b>per menu</b> \u2014 menu yang diracik dari bahan curah ' +
              'tidak perlu dilacak, kue yang dipanggang sejumlah tertentu perlu. ' +
              'Saat sakelar ini dimatikan, angka stok tetap tersimpan tetapi tidak ' +
              'dipakai sama sekali.</div>' +
          '</div></div>' +

          '<div class="panel"><div class="panel-kepala"><h3>Pembayaran Langsung</h3>' +
            '<label class="rata gap8"><span class="kecil tebal">Aktifkan</span>' +
            '<span class="sakelar"><input type="checkbox" id="p-bayar"' +
              (k.bayar_online_aktif ? ' checked' : '') + '><span></span></span></label></div>' +
            '<div class="panel-isi">' +
              '<div class="bantuan">Saat aktif, pelanggan bisa memilih <b>Bayar sekarang</b> ' +
              'di halaman pemesanan, melihat nomor rekening dan kode QRIS Anda, lalu ' +
              'mengunggah bukti transfernya. Bukti itu muncul di antrean kasir untuk ' +
              'disetujui atau ditolak.<br><br>' +
              'Perlu <b>nomor rekening atau kode QRIS</b> terisi dulu — tanpa itu ' +
              'pelanggan sampai di layar bayar yang tidak menyebutkan ke mana harus ' +
              'mengirim.<br><br>' +
              'Pesanan yang buktinya sudah masuk <b>tidak ikut kedaluwarsa otomatis</b>, ' +
              'karena uangnya sudah terkirim. Pesanan itu menunggu sampai kasir ' +
              'memutuskannya.</div>' +
          '</div></div>' +

          '<div class="panel"><div class="panel-kepala"><h3>Layanan Antar</h3>' +
            '<label class="rata gap8"><span class="kecil tebal">Aktifkan</span>' +
            '<span class="sakelar"><input type="checkbox" id="p-antar"' +
              (k.antar_aktif ? ' checked' : '') + '><span></span></span></label></div>' +
            '<div class="panel-isi">' +
              '<div class="bantuan mb16">Saat aktif, pelanggan bisa memilih <b>Diantar</b> dan ' +
              'mengisi alamat. Tombol kirim pesanan sekaligus membuka WhatsApp usaha Anda ' +
              'berisi detail pesanannya. Saat mati, halaman pelanggan sama sekali tidak ' +
              'menampilkan pilihan ini.</div>' +
              '<div class="grup"><label class="label" for="p-wa">Nomor WhatsApp Usaha ' +
                '<span class="wajib">*</span></label>' +
                '<input class="input" id="p-wa" type="tel" inputmode="numeric" value="' +
                  esc(k.wa_usaha) + '" placeholder="08xxxxxxxxxx">' +
                '<div class="bantuan">Ke nomor inilah pesanan antar dikirim. Wajib diisi ' +
                'sebelum layanan antar bisa dinyalakan.</div></div>' +
              '<div class="grup" style="margin-bottom:0"><label class="label" for="p-antar-info">' +
                'Keterangan untuk Pelanggan</label>' +
                '<input class="input" id="p-antar-info" maxlength="200" value="' +
                  esc(k.antar_info) + '" placeholder="Mis. Ongkir Rp 5.000, area Antapani saja">' +
                '<div class="bantuan">Tampil di atas pilihan Ambil Sendiri / Diantar.</div></div>' +
            '</div></div>' +

          '<div class="panel"><div class="panel-kepala"><h3>Struk</h3></div><div class="panel-isi">' +
            '<div class="grup" style="margin-bottom:0"><label class="label" for="p-struk">' +
              'Catatan Kaki Struk</label>' +
              '<input class="input" id="p-struk" maxlength="120" value="' + esc(k.struk_catatan) + '" ' +
                'placeholder="Terima kasih atas kunjungan Anda">' +
              '<div class="bantuan">Tercetak di bagian bawah struk. Nama, alamat, dan nomor HP ' +
              'kedai di bagian atas struk diambil dari Identitas Kedai.</div></div>' +
          '</div></div>' +

          '<button class="btn btn-utama" id="p-simpan">Simpan Perubahan</button>' +
        '</div>' +

        '<div><div class="panel"><div class="panel-kepala"><h3>Pratinjau Halaman Pelanggan</h3></div>' +
          '<div class="panel-isi tengah">' +
            '<div style="max-width:280px;margin:0 auto;border:8px solid var(--espresso);border-radius:26px;overflow:hidden;background:var(--cream)">' +
              '<div style="padding:14px"><div class="rata gap8">' +
                '<div class="plg-logo" style="width:34px;height:34px">' + ikon('shop', 16) + '</div>' +
                '<div class="serif" id="pv-nama" style="font-size:16px">' + esc(k.nama) + '</div></div>' +
                '<div class="menu-kartu mendatar mt16" style="padding:8px"><div class="menu-foto mini">' +
                  ikon('package', 16) + '</div><div class="menu-tubuh">' +
                  '<div class="kecil tebal">Nasi Goreng Spesial</div>' +
                  '<div class="antara mt8"><span class="kecil tebal">Rp 22.000</span>' +
                  '<span class="btn btn-utama btn-kecil" id="pv-btn" style="pointer-events:none">+ Tambah</span></div>' +
                '</div></div>' +
              '</div></div>' +
          '</div></div>' +
          '<div class="panel"><div class="panel-kepala"><h3>Bagikan ke Pelanggan</h3></div>' +
            '<div class="panel-isi"><p class="kecil redup-tx">Cetak tautan di atas sebagai QR code lewat layanan QR ' +
            'mana pun, lalu tempel di meja kedai. Pelanggan cukup memindainya untuk memesan.</p></div></div>' +
        '</div></div>';

      pasangDropzone(ctx.el.querySelector('#zona-logo'), { maksMb: 2, maksPx: 600, onPilih: function (d2) { logo = d2; } });
      pasangDropzone(ctx.el.querySelector('#zona-qris'), { maksMb: 2, maksPx: 900, onPilih: function (d2) { qris = d2; } });

      ctx.on('.warna-pil', 'click', function (e, t) {
        var w = t.getAttribute('data-w');
        ctx.el.querySelector('#p-hex').value = w;
        ctx.el.querySelector('#pv-btn').style.background = w;
        Array.prototype.forEach.call(ctx.el.querySelectorAll('.warna-pil'), function (b) {
          b.style.border = b === t ? '3px solid var(--espresso)' : '1px solid var(--sand)';
        });
      });
      ctx.on('#p-nama', 'input', function (e) { ctx.el.querySelector('#pv-nama').textContent = e.target.value; });
      ctx.on('[data-aksi="salin-tautan"]', 'click', function () { salin(tautan); });

      ctx.on('#p-simpan', 'click', function (e, btn) {
        btn.disabled = true; btn.textContent = 'Menyimpan…';
        T('kedai.profil.simpan', {
          nama: ctx.el.querySelector('#p-nama').value.trim(),
          alamat: ctx.el.querySelector('#p-alamat').value.trim(),
          kota: ctx.el.querySelector('#p-kota').value.trim(),
          no_hp: ctx.el.querySelector('#p-hp').value.trim(),
          jam_buka: ctx.el.querySelector('#p-jam').value.trim(),
          rekening: ctx.el.querySelector('#p-rek').value.trim(),
          warna: ctx.el.querySelector('#p-hex').value.trim(),
          antar_aktif: ctx.el.querySelector('#p-antar').checked,
          stok_aktif: ctx.el.querySelector('#p-stok').checked,
          bayar_online_aktif: ctx.el.querySelector('#p-bayar').checked,
          wa_usaha: ctx.el.querySelector('#p-wa').value.trim(),
          antar_info: ctx.el.querySelector('#p-antar-info').value.trim(),
          struk_catatan: ctx.el.querySelector('#p-struk').value.trim(),
          logo: logo || '', qris: qris || ''
        }, { sesudah: [['kedai.profil', {}], ['auth.boot', {}]] })
          .then(function (r) {
            toast('Profil kedai tersimpan.', 'ok');
            Router.muatUlang();
          })
          .catch(function (er) { btn.disabled = false; btn.textContent = 'Simpan Perubahan'; toast(er.message, 'bad'); });
      });

      ctx.pasang();
    });
  }
});

/* ==========================================================================
   PENGINGAT PROMO VIA WHATSAPP
   --------------------------------------------------------------------------
   Pesan TIDAK dikirim server. Halaman ini menyiapkan daftar pelanggan yang
   layak diingatkan beserta teks pesannya; pemilik meninjau, boleh menyunting,
   lalu menekan kirim dari WhatsApp miliknya sendiri. Tidak perlu WhatsApp
   Business API, tidak ada biaya per pesan, dan nomor pelanggan tidak pernah
   dikirim ke pihak ketiga.
   ========================================================================== */

var JENIS_PENGINGAT = {
  SIAP:  { label: 'Gratis siap ditukar', kelas: 'l-promo', ikon: 'gift' },
  DEKAT: { label: 'Hampir dapat gratis', kelas: 'l-wait',  ikon: 'cup' },
  DIAM:  { label: 'Lama tidak datang',   kelas: 'l-netral', ikon: 'clock' }
};

Router.daftar('pengingat', {
  judul: 'Pengingat Promo',
  peran: O,
  muat: function () { return [['promo.pengingat', { semua: '' }]]; },

  render: function (ctx) {
    var semua = ctx.st.semua ? '1' : '';
    return Q('promo.pengingat', { semua: semua }).then(function (d) {
      if (ctx.basi()) return;

      if (!d.promo_aktif) {
        ctx.el.innerHTML = '<div class="antara halaman-judul"><h2>Pengingat Promo</h2></div>' +
          '<div class="panel">' + kosong('gift', 'Belum ada promo yang aktif',
            'Aktifkan promo di halaman Promo dulu. Pengingat dibuat dari kartu promo pelanggan.') +
          '</div>';
        return ctx.pasang();
      }

      var r = d.ringkas;

      ctx.el.innerHTML = '<div class="antara halaman-judul"><h2>Pengingat Promo</h2>' +
          '<button class="btn btn-kedua" data-aksi="unduh">' + ikon('download', 18) + ' Unduh CSV</button></div>' +

        '<div class="spanduk spanduk-info">' + ikon('info', 18) +
          '<div class="spanduk-isi">Pesan dibuka di WhatsApp Anda sendiri dengan teks yang sudah terisi. ' +
          'Anda masih bisa menyuntingnya sebelum menekan kirim — tidak ada pesan yang terkirim otomatis.</div></div>' +

        '<div class="stat-grid">' +
          kartuStat('Gratis Siap Ditukar', r.siap) +
          kartuStat('Hampir Dapat Gratis', r.dekat) +
          kartuStat('Lama Tidak Datang', r.diam) +
        '</div>' +

        // .sakelar adalah sakelarnya sendiri (52x30px dengan span sebagai
        // relnya), jadi teks label harus di LUAR, bukan di dalam span itu.
        '<div class="filter-bar"><label class="rata gap8">' +
          '<span class="sakelar"><input type="checkbox" id="f-semua"' +
            (semua ? ' checked' : '') + '><span></span></span>' +
          '<span class="kecil">Tampilkan yang baru diingatkan (dalam ' +
            d.jeda_hari + ' hari terakhir)</span></label></div>' +

        '<div class="panel"><div class="tabel-bungkus"><table class="tabel">' +
          '<thead><tr><th>Pelanggan</th><th>Nomor HP</th><th>Keadaan</th>' +
          '<th>Kartu Promo</th><th>Terakhir Beli</th><th>Diingatkan</th><th></th></tr></thead><tbody>' +
          (d.pelanggan.length ? d.pelanggan.map(function (c) {
            var j = JENIS_PENGINGAT[c.jenis] || JENIS_PENGINGAT.DIAM;
            return '<tr' + (c.masih_jeda ? ' class="baris-redup"' : '') + '>' +
              '<td><b>' + esc(c.nama || '—') + '</b></td>' +
              '<td class="mono">' + esc(hpTampil(c.no_hp)) + '</td>' +
              '<td><span class="lencana ' + j.kelas + '">' + esc(j.label) + '</span>' +
                (c.jenis === 'SIAP' && c.voucher_berlaku
                  ? '<div class="kecil redup-tx">s/d ' + esc(tgl(c.voucher_berlaku)) + '</div>' : '') +
              '</td>' +
              '<td><div class="rata gap8"><div class="bar-mini" style="width:70px"><i style="width:' +
                Math.round(Math.min(1, c.cup / c.syarat) * 100) + '%;background:var(--caramel)"></i></div>' +
                '<span class="kecil num">' + c.cup + '/' + c.syarat + '</span></div>' +
                (c.jenis === 'DEKAT' ? '<div class="kecil redup-tx">kurang ' + c.sisa + ' cup</div>' : '') +
              '</td>' +
              '<td class="kecil redup-tx">' + esc(tgl(c.terakhir)) +
                (c.hari_diam !== null ? '<div class="kecil">' + c.hari_diam + ' hari lalu</div>' : '') + '</td>' +
              '<td class="kecil redup-tx">' + (c.pengingat_terakhir
                  ? esc(tgl(c.pengingat_terakhir)) + '<div class="kecil">' + c.hari_sejak_pengingat + ' hari lalu</div>'
                  : '<span class="redup-tx">belum pernah</span>') + '</td>' +
              '<td class="aksi-sel"><button class="btn btn-utama btn-kecil" data-aksi="tinjau" ' +
                'data-hp="' + esc(c.no_hp) + '">' + ikon('send', 16) + ' Tinjau &amp; Kirim</button></td></tr>';
          }).join('') : '<tr><td colspan="7">' + kosong('check', 'Tidak ada yang perlu diingatkan',
            'Semua pelanggan sudah diingatkan belakangan ini, atau kartu promonya masih jauh dari syarat.') +
            '</td></tr>') +
          '</tbody></table></div>' +
          '<div class="halaman-nav"><span class="info">' + d.pelanggan.length + ' pelanggan</span></div></div>';

      ctx.on('#f-semua', 'change', function (e) {
        ctx.st.semua = e.target.checked;
        Router.tampilkan(true, true);
      });

      ctx.on('[data-aksi="tinjau"]', 'click', function (e, t) {
        var hp = t.getAttribute('data-hp'),
            c = d.pelanggan.filter(function (x) { return x.no_hp === hp; })[0];
        if (c) modalPengingat(c);
      });

      ctx.on('[data-aksi="unduh"]', 'click', function () {
        unduhCsv('pengingat-promo-' + hariIniStr() + '.csv',
          ['Nama', 'Nomor HP', 'Keadaan', 'Cup', 'Syarat', 'Sisa', 'Voucher',
           'Berlaku Sampai', 'Terakhir Beli', 'Diingatkan'],
          d.pelanggan.map(function (c) {
            return [c.nama, c.no_hp, (JENIS_PENGINGAT[c.jenis] || {}).label || c.jenis,
                    c.cup, c.syarat, c.sisa, c.voucher, c.voucher_berlaku,
                    c.terakhir, c.pengingat_terakhir];
          }));
      });

      ctx.pasang();
    });
  }
});

/** Tinjau pesan, sunting bila perlu, lalu buka WhatsApp. */
function modalPengingat(c) {
  var j = JENIS_PENGINGAT[c.jenis] || JENIS_PENGINGAT.DIAM;

  Modal.buka({
    judul: 'Pengingat untuk ' + (c.nama || 'pelanggan'),
    lebar: true,
    isi: '<div class="ringkas-kotak mb16">' +
        '<div class="ringkas-baris"><span>Nomor WhatsApp</span>' +
          '<span class="mono">' + esc(hpTampil(c.no_hp)) + '</span></div>' +
        '<div class="ringkas-baris"><span>Keadaan</span>' +
          '<span class="lencana ' + j.kelas + '">' + esc(j.label) + '</span></div>' +
        '<div class="ringkas-baris"><span>Kartu promo</span>' +
          '<span class="num">' + c.cup + ' / ' + c.syarat + ' cup</span></div>' +
        (c.voucher ? '<div class="ringkas-baris"><span>Gelas gratis</span>' +
          '<span class="num">' + c.voucher + ' (s/d ' + esc(tgl(c.voucher_berlaku)) + ')</span></div>' : '') +
      '</div>' +
      (c.masih_jeda
        ? '<div class="spanduk spanduk-wait">' + ikon('alert', 18) +
          '<div class="spanduk-isi">Pelanggan ini sudah diingatkan ' + c.hari_sejak_pengingat +
          ' hari lalu. Mengirim terlalu sering bisa dianggap gangguan.</div></div>'
        : '') +
      '<div class="grup"><label class="label" for="pg-pesan">Isi pesan ' +
        '<span class="redup-tx">(boleh disunting)</span></label>' +
        '<textarea class="area" id="pg-pesan" rows="9">' + esc(c.pesan) + '</textarea>' +
        '<div class="bantuan">Tanda bintang membuat teks jadi <b>tebal</b> di WhatsApp.</div></div>',
    kaki: '<button class="btn btn-kedua" data-tutup>Tutup</button>' +
          '<button class="btn btn-hantu" id="pg-salin">' + ikon('copy', 16) + ' Salin</button>' +
          '<button class="btn btn-utama" id="pg-buka">' + ikon('send', 16) + ' Buka WhatsApp</button>',
    setelah: function (lap) {
      var ta = lap.querySelector('#pg-pesan');

      lap.querySelector('#pg-salin').addEventListener('click', function () {
        salin(ta.value);                       // salin() sudah memunculkan toast sendiri
      });

      lap.querySelector('#pg-buka').addEventListener('click', function () {
        // Jendela dibuka LANGSUNG di dalam penangan klik. Menunggu balasan
        // server dulu membuat peramban menganggapnya pop-up dan memblokirnya.
        var jendela = window.open(tautanWa(c.no_hp, ta.value), '_blank');
        if (!jendela) toast('Peramban memblokir jendela baru. Pakai tombol Salin.', 'bad');

        Modal.tutup();
        T('promo.pengingat.tandai', { no_hp: c.no_hp, jenis: c.jenis },
          { sesudah: [['promo.pengingat', { semua: '' }]] })
          .then(function () {
            toast('Dicatat sebagai sudah diingatkan.', 'ok');
            Router.muatUlang();
          })
          .catch(function (er) { toast('WhatsApp terbuka, tapi catatan gagal: ' + er.message, 'bad'); });
      });
    }
  });
}
