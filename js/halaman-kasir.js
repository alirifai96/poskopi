/* ==========================================================================
   POSKOPI SaaS — halaman-kasir.js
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
  muat: function () { return [['kasir.antrean', {}], ['kasir.menu', {}]]; },

  render: function (ctx) {
    return Promise.all([Q('kasir.antrean', {}, { ttl: 12000 }), Q('kasir.menu', {})]).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], info = h[1];

      var saring = ctx.st.saring || 'BARU',
          daftar = d.pesanan.filter(function (o) {
            return saring === 'SEMUA' || o.status_pesanan === saring;
          });

      var chips = [['BARU', 'Menunggu'], ['SELESAI', 'Selesai'],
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
        // Satu tombol: terima pesanan, tanyakan cara bayar, selesai.
        'terima': function (t) {
          var id = t.getAttribute('data-id'),
              o = d.pesanan.filter(function (x) { return x.id === id; })[0];
          if (o) modalBayar(o, info.bayar || {});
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

function kelasStatusKartu(o) {
  if (o.status_pesanan === 'DIBATALKAN') return 's-bad';
  if (o.status_pesanan === 'SELESAI') return 's-ok';
  return 's-wait';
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
    (o.catatan ? '<div class="pk-catatan">"' + esc(o.catatan) + '"</div>' : '') +
    '<hr class="pk-garis">' +
    '<div class="antara"><div><div class="kecil redup-tx">Total Bayar</div>' +
      '<div class="tebal num" style="font-size:18px">' + rp(o.total) + '</div></div>' +
      '<div class="rata gap8">' +
        (o.status_pesanan === 'SELESAI'
          ? lencana(o.metode_bayar || 'TUNAI') + lencana('TERVERIFIKASI', 'Lunas')
          : lencana('BELUM_BAYAR')) +
      '</div></div>';

  if (o.status_pesanan === 'DIBATALKAN') {
    html += '<div class="spanduk spanduk-bad mt16" style="margin-bottom:0;padding:10px 12px">' +
      ikon('info', 16) + '<div class="spanduk-isi kecil">' + esc(o.alasan_batal) + '</div></div>';
  } else if (o.status_pesanan === 'SELESAI') {
    html += '<div class="pk-aksi">' +
      (o.uang_diterima > 0
        ? '<div class="kecil redup-tx" style="flex:1">Uang ' + rp(o.uang_diterima) +
          ' · kembali ' + rp(Math.max(0, o.uang_diterima - o.total)) + '</div>'
        : '<div style="flex:1"></div>') +
      '<button class="btn btn-kedua btn-kecil" data-aksi="batal" data-id="' + esc(o.id) +
      '" data-no="' + esc(o.no_pesanan) + '">Batalkan</button></div>';
  } else {
    html += '<div class="pk-aksi">' +
      '<button class="btn btn-kedua" data-aksi="batal" data-id="' + esc(o.id) +
        '" data-no="' + esc(o.no_pesanan) + '">Batalkan</button>' +
      '<button class="btn btn-utama" data-aksi="terima" data-id="' + esc(o.id) + '">' +
        ikon('cash', 18) + ' Terima &amp; Bayar</button>' +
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
      return '<div class="kartu kartu-pad mb16" style="border-color:var(--caramel)">' +
        '<div class="tebal mb8">Gelas mana yang digratiskan?</div>' +
        o.items.filter(function (i) { return !i.gratis; }).map(function (i) {
          return '<div class="radio-kartu" data-aksi-v="pilih" data-item="' + esc(i.id) + '">' +
            '<div class="radio-bulat"></div><div style="flex:1">' +
            '<div class="radio-judul">' + esc(i.nama) + '</div>' +
            '<div class="radio-ket">' + rp(i.harga) + ' · dipesan ' + i.jumlah + '</div></div></div>';
        }).join('') +
        '<button class="btn btn-hantu btn-kecil btn-penuh" data-aksi-v="tutup">Batal</button></div>';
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

    return '<div class="grup"><label class="label" for="mb-uang">Uang Diterima</label>' +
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
  }

  Modal.buka({
    judul: 'Pembayaran — ' + o.no_pesanan,
    isi: '<div id="mb-voucher">' + voucherHtml() + '</div>' +
      '<div class="ringkas-kotak mb16" id="mb-ringkas">' + ringkasanHtml() + '</div>' +
      '<label class="label">Cara Pembayaran</label>' +
      '<div class="chip-baris mb16" id="mb-metode">' +
        ['TUNAI', 'TRANSFER', 'QRIS'].map(function (m, i) {
          return '<button class="chip chip-gelap' + (i === 0 ? ' pilih' : '') +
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
        if (metode === 'QRIS' && bayarInfo.qris) muatQrisModal(lap, bayarInfo.qris);
      }

      lap.addEventListener('click', function (e) {
        var m = e.target.closest('[data-m]');
        if (m) {
          metode = m.getAttribute('data-m');
          uang = 0;
          Array.prototype.forEach.call(lap.querySelectorAll('[data-m]'), function (c) {
            c.classList.toggle('pilih', c === m);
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
        if (metode === 'TUNAI' && uang > 0 && uang < total) {
          return toast('Uang diterima kurang dari total.', 'bad');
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
            Router.muatUlang();
            if (r.voucher_baru > 0) {
              setTimeout(function () {
                modalVoucherBaru(o.nama, r.voucher_baru, r.cup);
              }, 400);
            }
          })
          .catch(function (er) {
            btn.disabled = false;
            btn.innerHTML = 'Terima &amp; Selesaikan';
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
          var kurang = POS.uang > 0 && POS.uang < tot,
              kembali = kurang ? tot - POS.uang : Math.max(0, POS.uang - tot);

          // Nominal cepat: uang pas, lalu pembulatan ke atas pecahan umum
          var saran = [];
          [5000, 10000, 20000, 50000, 100000].forEach(function (n) {
            var bulat = Math.ceil(tot / n) * n;
            if (tot > 0 && bulat !== tot && saran.indexOf(bulat) < 0) saran.push(bulat);
          });
          saran = saran.sort(function (a, b) { return a - b; }).slice(0, 4);

          h += '<div class="baris2 mt16">' +
            '<div><label class="label" for="pos-uang">Uang Diterima</label>' +
              '<input class="input num" id="pos-uang" inputmode="numeric" value="' + (POS.uang || '') + '" placeholder="0"></div>' +
            '<div><label class="label" id="pos-kembali-lb">' + (kurang ? 'Kurang' : 'Kembalian') + '</label>' +
              '<div id="pos-kembali" class="num" style="font-size:23px;font-weight:700;padding-top:6px;color:' +
              (kurang ? 'var(--bad-tx)' : 'var(--ok-tx)') + '">' + rp(kembali) + '</div></div></div>' +
            '<div class="chip-baris mt8">' +
              (tot > 0 ? '<button class="chip" data-cepat="' + tot + '">Uang Pas</button>' : '') +
              saran.map(function (n) {
                return '<button class="chip" data-cepat="' + n + '">' + rp(n) + '</button>';
              }).join('') + '</div>';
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
      function perbaruiKembalian() {
        var tot = POS.total(),
            kurang = POS.uang > 0 && POS.uang < tot,
            box = ctx.el.querySelector('#pos-kembali'),
            lb = ctx.el.querySelector('#pos-kembali-lb');
        if (!box) return;
        box.textContent = rp(kurang ? tot - POS.uang : Math.max(0, POS.uang - tot));
        box.style.color = kurang ? 'var(--bad-tx)' : 'var(--ok-tx)';
        if (lb) lb.textContent = kurang ? 'Kurang' : 'Kembalian';
      }

      ctx.on('#pos-uang', 'input', function (e) {
        POS.uang = parseInt(String(e.target.value).replace(/\D/g, ''), 10) || 0;
        perbaruiKembalian();
      });

      ctx.on('[data-cepat]', 'click', function (e, t) {
        POS.uang = parseInt(t.getAttribute('data-cepat'), 10) || 0;
        var inp = ctx.el.querySelector('#pos-uang');
        if (inp) inp.value = POS.uang;
        perbaruiKembalian();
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
          if (p.ditemukan && p.voucher > 0) {
            // Cukup 10 cup: beri tahu kasir lewat pop-up, bukan toast yang mudah terlewat
            modalVoucherSiap(p, function () {
              var tombol = ctx.el.querySelector('#pos-pakai');
              if (tombol) tombol.click();
              else toast('Tambahkan dulu minuman yang akan digratiskan.', 'wait');
            });
          } else if (!p.ditemukan) {
            toast('Pelanggan baru — kartu promo dibuat otomatis.', 'info');
          } else {
            toast(p.nama + ' · ' + p.cup + ' dari ' + p.syarat + ' cup', 'info');
          }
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
            var namaPel = POS.pelanggan && POS.pelanggan.nama ? POS.pelanggan.nama : 'Pelanggan';
            POS.reset();
            Router.muatUlang();
            if (r.voucher_baru > 0) {
              setTimeout(function () { modalVoucherBaru(namaPel, r.voucher_baru, r.cup); }, 400);
            }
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
      '<p class="mt16 mb0">Tanyakan ke pelanggan minuman mana yang ingin digratiskan, ' +
      'lalu tekan <b>Gunakan Sekarang</b>.</p>',
    kaki: '<button class="btn btn-kedua" data-tutup>Nanti</button>' +
          '<button class="btn btn-utama" id="vs-pakai">Gunakan Sekarang</button>',
    setelah: function (lap) {
      lap.querySelector('#vs-pakai').addEventListener('click', function () {
        Modal.tutup();
        if (onPakai) onPakai();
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
