/* ==========================================================================
   KOPI POS SaaS — halaman-kasir.js
   Panel kasir: antrean pesanan, kasir cepat (POS), ketersediaan menu.
   Dipakai sambil berdiri saat ramai — target sentuh besar, gerak minimal.
   ========================================================================== */

var PERAN_KASIR = ['KASIR', 'OWNER'];

/* ==========================================================================
   PESANAN MASUK
   ========================================================================== */
Router.daftar('antrean', {
  judul: 'Pesanan Masuk',
  peran: PERAN_KASIR,
  muat: function () { return [['kasir.antrean', {}]]; },

  render: function (ctx) {
    return Q('kasir.antrean', {}, { ttl: 12000 }).then(function (d) {
      if (ctx.basi()) return;

      var saring = ctx.st.saring || 'BARU',
          daftar = d.pesanan.filter(function (o) {
            return saring === 'SEMUA' || o.status_pesanan === saring;
          });

      var chips = [['BARU', 'Baru'], ['DIPROSES', 'Diproses'], ['SELESAI', 'Selesai'],
                   ['DIBATALKAN', 'Dibatalkan'], ['SEMUA', 'Semua']];

      var html = '<div class="antara mb16">' +
          '<div class="chip-baris">' + chips.map(function (c) {
            var n = c[0] === 'SEMUA' ? d.pesanan.length : (d.ringkas[c[0].toLowerCase()] || 0);
            return '<button class="chip chip-gelap' + (saring === c[0] ? ' pilih' : '') +
              '" data-saring="' + c[0] + '">' + c[1] + (n ? ' <b>' + n + '</b>' : '') + '</button>';
          }).join('') + '</div>' +
          '<span class="pil">' + ikon('refresh', 14) + '<span id="umur">baru saja</span></span>' +
        '</div>';

      html += daftar.length
        ? '<div class="kasir-grid">' + daftar.map(kartuPesananKasir).join('') + '</div>'
        : kosong('inbox', 'Tidak ada pesanan di kategori ini',
            'Pesanan daring akan muncul di sini secara otomatis.');

      ctx.el.innerHTML = html;

      ctx.on('[data-saring]', 'click', function (e, t) {
        ctx.st.saring = t.getAttribute('data-saring');
        Router.tampilkan(true, true);
      });

      ctx.aksi({
        'bukti': function (t) { lihatBerkas(t.getAttribute('data-file'), 'Bukti Bayar — ' + t.getAttribute('data-no')); },

        'verifikasi': function (t) { modalVerifikasiBukti(t.getAttribute('data-id'), t.getAttribute('data-no'), t.getAttribute('data-file')); },

        'proses': function (t) {
          ubahStatusPesanan(t, t.getAttribute('data-id'), 'DIPROSES');
        },
        'selesai': function (t) {
          ubahStatusPesanan(t, t.getAttribute('data-id'), 'SELESAI');
        },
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

      // Penyegaran otomatis hanya saat tab terlihat
      ctx.nanti(function () {
        var mulai = Date.now(),
            umur = ctx.el.querySelector('#umur');
        var t1 = setInterval(function () {
          if (umur) umur.textContent = 'Diperbarui ' + Math.round((Date.now() - mulai) / 1000) + ' detik lalu';
        }, 5000);
        var t2 = CFG.REFRESH_KASIR_MS ? setInterval(function () {
          if (Router.kini !== 'antrean' || document.hidden) return;
          Q('kasir.antrean', {}, { paksa: true }).then(function () { mulai = Date.now(); }).catch(function () {});
        }, CFG.REFRESH_KASIR_MS) : null;
        window.addEventListener('hashchange', function stop() {
          clearInterval(t1); if (t2) clearInterval(t2);
          window.removeEventListener('hashchange', stop);
        });
      });
    });
  }
});

function ubahStatusPesanan(btn, id, status) {
  btn.disabled = true;
  var lama = btn.innerHTML;
  btn.innerHTML = '<span class="putar" style="width:16px;height:16px;border-width:2px"></span>';
  T('kasir.status', { pesanan_id: id, status: status }, { sesudah: [['kasir.antrean', {}]] })
    .then(function (r) {
      if (r.voucher_baru > 0) toast('Pelanggan mendapat ' + r.voucher_baru + ' gelas gratis!', 'wait');
      else toast('Status diperbarui.', 'ok');
      Router.muatUlang();
    })
    .catch(function (er) {
      btn.disabled = false; btn.innerHTML = lama;
      toast(er.message, 'bad');
    });
}

function kelasStatusKartu(o) {
  if (o.status_pesanan === 'DIBATALKAN') return 's-bad';
  if (o.status_pesanan === 'SELESAI') return 's-ok';
  if (o.status_pesanan === 'DIPROSES') return 's-go';
  return 's-wait';
}

function kartuPesananKasir(o) {
  var html = '<div class="pesanan-kartu ' + kelasStatusKartu(o) + '">';

  if (o.voucher_pelanggan > 0 && o.status_pesanan !== 'DIBATALKAN') {
    html += '<div class="pk-promo">' + ikon('gift', 16) +
      'Pelanggan punya ' + o.voucher_pelanggan + ' voucher</div>';
  }

  html += '<div class="pk-isi">' +
    '<div class="pk-atas"><span class="pk-no mono">' + esc(o.no_pesanan) + '</span>' +
      lencana(o.status_pesanan) + '</div>' +
    '<div class="pk-meta"><span>' + esc(jam(o.tgl_pesan)) + '</span>' +
      lencana(o.kanal) + lencana(o.jenis_layanan) + '</div>' +
    '<div class="kecil">' + esc(o.nama || 'Pelanggan Umum') +
      (o.no_hp ? ' · <span class="mono">' + esc(hpTampil(o.no_hp)) + '</span>' : '') + '</div>' +
    '<hr class="pk-garis">' +
    o.items.map(function (i) {
      return '<div class="pk-item"><span>' + i.jumlah + '× ' + esc(i.nama) +
        (i.gratis ? ' <span class="lencana l-promo">GRATIS</span>' : '') + '</span>' +
        '<span class="num">' + (i.gratis ? 'Rp 0' : rp(i.subtotal)) + '</span></div>';
    }).join('') +
    (o.catatan ? '<div class="pk-catatan">"' + esc(o.catatan) + '"</div>' : '') +
    '<hr class="pk-garis">' +
    '<div class="antara"><div><div class="kecil redup-tx">Total Bayar</div>' +
      '<div class="tebal num" style="font-size:18px">' + rp(o.total) + '</div></div>' +
      '<div class="rata gap8">' + lencana(o.status_bayar) +
      (o.punya_bukti
        ? '<button class="ikon-btn" data-aksi="bukti" data-file="' + esc(o.bukti_file_id) +
          '" data-no="' + esc(o.no_pesanan) + '" title="Lihat bukti">' + ikon('image', 20) + '</button>'
        : '') + '</div></div>';

  if (o.status_pesanan === 'DIBATALKAN') {
    html += '<div class="spanduk spanduk-bad mt16" style="margin-bottom:0;padding:10px 12px">' +
      ikon('info', 16) + '<div class="spanduk-isi kecil">' + esc(o.alasan_batal) + '</div></div>';
  } else {
    html += '<div class="pk-aksi">';
    if (o.status_bayar === 'MENUNGGU_VERIFIKASI' && o.punya_bukti) {
      html += '<button class="btn btn-utama" data-aksi="verifikasi" data-id="' + esc(o.id) +
        '" data-no="' + esc(o.no_pesanan) + '" data-file="' + esc(o.bukti_file_id) + '">Periksa Bukti</button>';
    } else if (o.status_pesanan === 'BARU') {
      html += '<button class="btn btn-kedua" data-aksi="batal" data-id="' + esc(o.id) +
        '" data-no="' + esc(o.no_pesanan) + '">Batalkan</button>' +
        '<button class="btn btn-utama" data-aksi="proses" data-id="' + esc(o.id) + '">Proses</button>';
    } else if (o.status_pesanan === 'DIPROSES') {
      html += '<button class="btn btn-kedua" data-aksi="batal" data-id="' + esc(o.id) +
        '" data-no="' + esc(o.no_pesanan) + '">Batalkan</button>' +
        '<button class="btn btn-utama" data-aksi="selesai" data-id="' + esc(o.id) + '">Selesaikan</button>';
    } else {
      html += '<button class="btn btn-kedua" data-aksi="batal" data-id="' + esc(o.id) +
        '" data-no="' + esc(o.no_pesanan) + '">Batalkan</button>';
    }
    html += '</div>';
  }

  return html + '</div></div>';
}

/* ---------- Modal verifikasi bukti bayar ---------- */
function modalVerifikasiBukti(id, no, fileId) {
  Modal.buka({
    judul: 'Verifikasi Bukti Bayar — ' + no,
    lebar: true,
    isi: '<div class="dua-kolom">' +
        '<div id="v-gambar" class="tengah" style="background:var(--oat);border-radius:10px;padding:40px">' +
          '<div class="putar"></div><div class="kecil redup-tx mt16">Memuat bukti…</div></div>' +
        '<div><div class="spanduk spanduk-info" style="margin-bottom:16px">' + ikon('info', 18) +
          '<div class="spanduk-isi kecil">Menyetujui akan menandai pembayaran pesanan ini terverifikasi.</div></div>' +
          '<button class="btn btn-utama btn-penuh btn-besar mb8" id="v-setuju">Setujui Pembayaran</button>' +
          '<button class="btn btn-bahaya btn-penuh" id="v-tolak">Tolak Pembayaran</button>' +
        '</div></div>',
    setelah: function (lap) {
      T('file.lihat', { file_id: fileId }, { diam: true }).then(function (f) {
        var g = lap.querySelector('#v-gambar');
        if (!g) return;
        g.style.padding = '10px';
        g.innerHTML = f.mime === 'application/pdf'
          ? '<embed src="' + f.dataUrl + '" type="application/pdf" style="width:100%;height:60vh;border-radius:8px">'
          : '<img src="' + f.dataUrl + '" alt="Bukti" style="width:100%;border-radius:8px">';
      }).catch(function (e) {
        var g = lap.querySelector('#v-gambar');
        if (g) g.innerHTML = '<div class="kecil" style="color:var(--bad-tx)">' + esc(e.message) + '</div>';
      });

      lap.querySelector('#v-setuju').addEventListener('click', function (b) {
        var btn = b.target;
        btn.disabled = true; btn.textContent = 'Menyimpan…';
        T('kasir.bukti', { pesanan_id: id, aksi: 'setuju' }, { sesudah: [['kasir.antrean', {}]] })
          .then(function () { Modal.tutup(); toast('Pembayaran diverifikasi.', 'ok'); Router.muatUlang(); })
          .catch(function (er) { btn.disabled = false; btn.textContent = 'Setujui Pembayaran'; toast(er.message, 'bad'); });
      });

      lap.querySelector('#v-tolak').addEventListener('click', function () {
        Modal.tutup();
        konfirmasi({
          judul: 'Tolak Pembayaran — ' + no,
          alasan: 'Catatan (wajib)',
          alasanPh: 'mis. nominal transfer tidak sesuai atau bukti buram',
          ya: 'Konfirmasi Penolakan', bahaya: true
        }).then(function (catatan) {
          if (!catatan) return;
          T('kasir.bukti', { pesanan_id: id, aksi: 'tolak', catatan: catatan }, { sesudah: [['kasir.antrean', {}]] })
            .then(function () { toast('Pembayaran ditolak.', 'wait'); Router.muatUlang(); })
            .catch(function (er) { toast(er.message, 'bad'); });
        });
      });
    }
  });
}

/* ==========================================================================
   KASIR CEPAT (POS)
   ========================================================================== */
var POS = {
  items: [],       // { menu_id, nama, harga, jumlah, gratis }
  pelanggan: null,
  metode: 'TUNAI',
  uang: 0,
  diskon: 0,

  reset: function () {
    this.items = []; this.pelanggan = null; this.metode = 'TUNAI'; this.uang = 0; this.diskon = 0;
    this.simpan();
  },
  simpan: function () {
    try {
      sessionStorage.setItem('pos', JSON.stringify({
        items: this.items, pelanggan: this.pelanggan, metode: this.metode, diskon: this.diskon
      }));
    } catch (e) {}
  },
  pulihkan: function () {
    try {
      var s = JSON.parse(sessionStorage.getItem('pos') || 'null');
      if (s) { this.items = s.items || []; this.pelanggan = s.pelanggan || null; this.metode = s.metode || 'TUNAI'; this.diskon = s.diskon || 0; }
    } catch (e) {}
  },
  tambah: function (m) {
    var ada = this.items.filter(function (i) { return i.menu_id === m.id && !i.gratis; })[0];
    if (ada) ada.jumlah++;
    else this.items.push({ menu_id: m.id, nama: m.nama, harga: m.harga, jumlah: 1, gratis: false });
    this.simpan();
  },
  ubah: function (idx, d) {
    var i = this.items[idx];
    if (!i) return;
    i.jumlah += d;
    if (i.jumlah <= 0) this.items.splice(idx, 1);
    this.simpan();
  },
  subtotal: function () {
    return this.items.reduce(function (s, i) { return s + (i.gratis ? 0 : i.harga * i.jumlah); }, 0);
  },
  nilaiPromo: function () {
    return this.items.reduce(function (s, i) { return s + (i.gratis ? i.harga : 0); }, 0);
  },
  total: function () { return Math.max(0, this.subtotal() - this.diskon); },
  jumlahMenu: function (menuId) {
    return this.items.reduce(function (s, i) { return s + (i.menu_id === menuId && !i.gratis ? i.jumlah : 0); }, 0);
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
        var sub = POS.subtotal(), promo = POS.nilaiPromo(), tot = POS.total();
        var h = '';

        // Pelanggan
        h += '<div class="pos-bagian">' +
          '<label class="label" for="pos-hp">Nomor HP <span class="redup-tx">(opsional)</span></label>' +
          '<div class="rata"><input class="input" id="pos-hp" type="tel" inputmode="numeric" placeholder="08xxxxxxxxxx" value="' +
            esc(POS.pelanggan ? POS.pelanggan.no_hp : '') + '">' +
          '<button class="btn btn-kedua btn-kecil" id="pos-cek">Cek</button></div>';

        if (POS.pelanggan && POS.pelanggan.ditemukan) {
          if (POS.pelanggan.voucher > 0 && !POS.items.some(function (i) { return i.gratis; })) {
            h += '<div class="voucher-sorot mt16">' + ikon('gift', 20) +
              '<span style="flex:1">' + esc(POS.pelanggan.nama) + ' punya ' + POS.pelanggan.voucher + ' GELAS GRATIS</span>' +
              '<button class="btn btn-kecil" id="pos-pakai">Gunakan</button></div>';
          } else {
            h += '<div class="ringkas-kotak mt16 kecil">' +
              '<b>' + esc(POS.pelanggan.nama) + '</b> · ' + POS.pelanggan.cup + ' dari ' + POS.pelanggan.syarat + ' cup</div>';
          }
        }
        h += '</div>';

        // Item
        h += '<div class="pos-item-wadah">';
        if (!POS.items.length) {
          h += '<div class="kosong kecil">Belum ada item.<br>Ketuk menu di sebelah kiri.</div>';
        } else {
          h += POS.items.map(function (i, idx) {
            return '<div class="pos-item">' +
              '<div class="nm">' + esc(i.nama) +
                (i.gratis ? '<div><span class="lencana l-promo">GRATIS PROMO</span></div>'
                          : '<div class="kecil redup-tx">@ ' + rp(i.harga) + '</div>') + '</div>' +
              (i.gratis ? '' : '<div class="stepper">' +
                '<button data-kurang="' + idx + '">−</button><span class="n">' + i.jumlah + '</span>' +
                '<button data-tambah="' + idx + '">+</button></div>') +
              '<div class="hr">' + (i.gratis
                ? '<span class="coret kecil">' + rp(i.harga) + '</span> Rp 0'
                : rp(i.harga * i.jumlah)) + '</div>' +
              '<button class="ikon-btn" data-hapus="' + idx + '">' + ikon('x', 18) + '</button>' +
            '</div>';
          }).join('');
        }
        h += '</div>';

        // Total
        h += '<div class="pos-bagian" style="border-top:1px solid var(--sand);border-bottom:none">' +
          '<div class="ringkas-kotak">' +
            '<div class="ringkas-baris"><span>Subtotal</span><span class="num">' + rp(sub) + '</span></div>' +
            (promo ? '<div class="ringkas-baris" style="color:var(--wait-tx)"><span>Potongan Promo</span>' +
              '<span class="num">− ' + rp(promo) + '</span></div>' : '') +
            (d.boleh_diskon
              ? '<div class="ringkas-baris"><span>Diskon Manual</span>' +
                '<input class="input" id="pos-diskon" style="width:120px;min-height:34px;text-align:right" ' +
                'inputmode="numeric" value="' + POS.diskon + '"></div>'
              : '<div class="ringkas-baris baris-kunci"><span>' + ikon('key', 13) +
                ' Diskon Manual <span class="kecil">(hanya pemilik)</span></span><span class="num">− Rp 0</span></div>') +
            '<div class="ringkas-total"><span>TOTAL</span><span class="num">' + rp(tot) + '</span></div>' +
          '</div>';

        // Pembayaran
        h += '<div class="chip-baris mt16">' +
          ['TUNAI', 'TRANSFER', 'QRIS'].map(function (m) {
            return '<button class="chip chip-gelap' + (POS.metode === m ? ' pilih' : '') +
              '" data-metode="' + m + '">' + labelStatus(m) + '</button>';
          }).join('') + '</div>';

        if (POS.metode === 'TUNAI') {
          var kembali = Math.max(0, POS.uang - tot);
          h += '<div class="baris2 mt16">' +
            '<div><label class="label" for="pos-uang">Uang Diterima</label>' +
              '<input class="input num" id="pos-uang" inputmode="numeric" value="' + (POS.uang || '') + '" placeholder="0"></div>' +
            '<div><label class="label">Kembalian</label>' +
              '<div id="pos-kembali" class="num" style="font-size:23px;font-weight:700;color:var(--ok-tx);padding-top:6px">' +
              rp(kembali) + '</div></div></div>';
        }

        h += '<button class="btn btn-utama btn-penuh btn-besar mt16" id="pos-simpan" style="min-height:62px">' +
            'Simpan Transaksi</button>' +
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
            '<button class="chip chip-gelap' + (kat === 'semua' ? ' pilih' : '') + '" data-kat="semua">Semua</button>' +
            d.kategori.map(function (c) {
              return '<button class="chip chip-gelap' + (kat === c.id ? ' pilih' : '') +
                '" data-kat="' + esc(c.id) + '">' + esc(c.nama) + '</button>';
            }).join('') + '</div>' +
          '<div class="menu-petak" id="petak"></div>' +
        '</div>' +
        '<div class="pos-kanan">' + panelKanan() + '</div>' +
      '</div>';

      function gambarPetak() {
        var el = ctx.el.querySelector('#petak');
        var list = daftarMenu();
        el.innerHTML = list.length ? list.map(function (m) {
          var n = POS.jumlahMenu(m.id);
          return '<button class="petak' + (m.habis ? ' mati' : (n ? ' ada' : '')) + '" data-menu="' + esc(m.id) + '"' +
            (m.habis ? ' disabled' : '') + '>' +
            '<div class="antara"><span class="pn">' + esc(m.nama) + '</span>' +
            (m.habis ? '<span class="lencana l-bad">Habis</span>' : (n ? '<span class="petak-jml">' + n + '</span>' : '')) +
            '</div><span class="ph">' + rp(m.harga) + '</span></button>';
        }).join('') : kosong('search', 'Menu tidak ditemukan');
      }
      gambarPetak();

      // --- Interaksi menu ---
      ctx.on('[data-menu]', 'click', function (e, t) {
        var m = d.menu.filter(function (x) { return x.id === t.getAttribute('data-menu'); })[0];
        if (!m || m.habis) return;
        POS.tambah(m);                       // pembaruan optimistis, tanpa panggilan server
        gambarPetak(); gambarKanan();
      });
      ctx.on('[data-kat]', 'click', function (e, t) {
        kat = t.getAttribute('data-kat'); ctx.st.kat = kat;
        Array.prototype.forEach.call(ctx.el.querySelectorAll('[data-kat]'), function (b) {
          b.classList.toggle('pilih', b.getAttribute('data-kat') === kat);
        });
        gambarPetak();
      });
      ctx.on('#pos-cari', 'input', debounce(function (e) {
        cari = e.target.value.toLowerCase(); ctx.st.cari = e.target.value;
        gambarPetak();
      }, 180));

      // --- Interaksi panel kanan (delegasi, panel sering digambar ulang) ---
      ctx.on('[data-kurang]', 'click', function (e, t) { POS.ubah(+t.getAttribute('data-kurang'), -1); gambarPetak(); gambarKanan(); });
      ctx.on('[data-tambah]', 'click', function (e, t) { POS.ubah(+t.getAttribute('data-tambah'), 1); gambarPetak(); gambarKanan(); });
      ctx.on('[data-hapus]', 'click', function (e, t) {
        POS.items.splice(+t.getAttribute('data-hapus'), 1); POS.simpan(); gambarPetak(); gambarKanan();
      });
      ctx.on('[data-metode]', 'click', function (e, t) { POS.metode = t.getAttribute('data-metode'); POS.simpan(); gambarKanan(); });
      ctx.on('#pos-uang', 'input', function (e) {
        POS.uang = parseInt(String(e.target.value).replace(/\D/g, ''), 10) || 0;
        var box = ctx.el.querySelector('#pos-kembali');
        if (box) box.textContent = rp(Math.max(0, POS.uang - POS.total()));
      });
      ctx.on('#pos-diskon', 'change', function (e) {
        POS.diskon = parseInt(String(e.target.value).replace(/\D/g, ''), 10) || 0;
        POS.simpan(); gambarKanan();
      });

      ctx.on('#pos-cek', 'click', function () {
        var hp = ctx.el.querySelector('#pos-hp').value.replace(/\D/g, '');
        if (hp.length < 9) return toast('Nomor HP tidak valid.', 'bad');
        Q('kasir.cekPelanggan', { no_hp: hp }, { ttl: 5000 }).then(function (p) {
          POS.pelanggan = p; POS.simpan(); gambarKanan();
          if (p.ditemukan && p.voucher > 0) toast(p.nama + ' punya ' + p.voucher + ' gelas gratis.', 'wait');
          else if (!p.ditemukan) toast('Pelanggan baru — akan dibuat otomatis.', 'info');
        }).catch(function (er) { toast(er.message, 'bad'); });
      });
      ctx.on('#pos-hp', 'keydown', function (e) { if (e.key === 'Enter') ctx.el.querySelector('#pos-cek').click(); });

      ctx.on('#pos-pakai', 'click', function () {
        var layak = POS.items.filter(function (i) { return !i.gratis; });
        if (!layak.length) return toast('Tambahkan dulu minuman yang akan digratiskan.', 'wait');
        Modal.buka({
          judul: 'Pilih Item yang Digratiskan',
          isi: layak.map(function (i, idx) {
            return '<div class="radio-kartu" data-pilih="' + idx + '"><div class="radio-bulat"></div>' +
              '<div style="flex:1"><div class="radio-judul">' + esc(i.nama) + '</div>' +
              '<div class="radio-ket">' + rp(i.harga) + '</div></div></div>';
          }).join(''),
          setelah: function (lap) {
            lap.addEventListener('click', function (e) {
              var t = e.target.closest('[data-pilih]');
              if (!t) return;
              var i = layak[+t.getAttribute('data-pilih')];
              if (i.jumlah > 1) i.jumlah--;
              else POS.items.splice(POS.items.indexOf(i), 1);
              POS.items.push({ menu_id: i.menu_id, nama: i.nama, harga: i.harga, jumlah: 1, gratis: true });
              POS.simpan(); Modal.tutup(); gambarPetak(); gambarKanan();
            });
          }
        });
      });

      ctx.on('#pos-kosong', 'click', function () {
        POS.reset(); gambarPetak(); gambarKanan();
      });

      ctx.on('#pos-simpan', 'click', function (e, btn) {
        if (!POS.items.length) return toast('Belum ada item.', 'wait');
        var tot = POS.total();
        if (POS.metode === 'TUNAI' && POS.uang && POS.uang < tot) {
          return toast('Uang diterima kurang dari total.', 'bad');
        }
        btn.disabled = true;
        btn.innerHTML = '<span class="putar" style="width:18px;height:18px;border-width:2px"></span> Menyimpan…';

        var idem = 'pos-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
        T('kasir.pos.simpan', {
          no_hp: POS.pelanggan ? POS.pelanggan.no_hp : '',
          nama: POS.pelanggan && POS.pelanggan.nama ? POS.pelanggan.nama : '',
          jenis_layanan: 'DINE_IN',
          metode_bayar: POS.metode,
          uang_diterima: POS.uang,
          diskon_manual: POS.diskon,
          token_idem: idem,
          items: POS.items.map(function (i) {
            return { menu_id: i.menu_id, jumlah: i.jumlah, gratis_promo: i.gratis };
          })
        }, { sesudah: [['kasir.antrean', {}], ['kasir.menu', {}]] })
          .then(function (r) {
            toast('Tersimpan: ' + r.no_pesanan +
              (POS.metode === 'TUNAI' && POS.uang ? ' · Kembalian ' + rp(r.kembalian) : ''), 'ok');
            if (r.voucher_baru > 0) {
              setTimeout(function () { toast('Pelanggan dapat ' + r.voucher_baru + ' gelas gratis!', 'wait'); }, 600);
            }
            POS.reset();
            Router.muatUlang();
          })
          .catch(function (er) {
            btn.disabled = false;
            btn.textContent = 'Simpan Transaksi';
            // Keranjang TIDAK dikosongkan — kasir bisa coba lagi tanpa mengetik ulang
            toast(er.message + ' Isi keranjang tetap tersimpan.', 'bad');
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
