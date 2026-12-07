/* ==========================================================================
   ALORA SaaS — halaman-admin.js
   Panel Super Admin: dasbor sistem, kelola kedai, paket, verifikasi, audit.
   ========================================================================== */

var SA = ['SUPERADMIN'];

/* ==========================================================================
   DASBOR SISTEM
   ========================================================================== */
Router.daftar('sysdasbor', {
  judul: 'Dasbor Sistem',
  peran: SA,
  muat: function () { return [['admin.dasbor', {}]]; },

  render: function (ctx) {
    return Q('admin.dasbor', {}).then(function (d) {
      if (ctx.basi()) return;

      /* Masa Coba dan Terkunci ikut ditampilkan karena keduanya status yang
         paling menentukan tindakan: yang satu akan segera jatuh tempo, yang
         satu lagi sudah berhenti bisa bertransaksi. Sebelumnya keduanya
         terhitung "Aktif", sehingga layar ini terlihat sehat justru ketika
         ada kedai yang perlu dihubungi. */
      var terkunci = d.hitung.READONLY || 0;
      var html = '<div class="stat-grid">' +
        kartuStat('Masa Coba', d.hitung.TRIAL || 0) +
        kartuStat('Kedai Aktif', d.hitung.AKTIF || 0) +
        kartuStat('Masa Tenggang', d.hitung.TENGGANG || 0) +
        '<div class="stat' + (terkunci > 0 ? ' sorot' : '') + '">' +
          '<div class="stat-label">Terkunci</div>' +
          '<div class="stat-nilai num">' + terkunci + '</div></div>' +
        '<div class="stat' + ((d.hitung.DITANGGUHKAN || 0) > 0 ? ' sorot' : '') + '">' +
          '<div class="stat-label">Ditangguhkan</div>' +
          '<div class="stat-nilai num">' + (d.hitung.DITANGGUHKAN || 0) + '</div></div>' +
        kartuStat('Nonaktif', d.hitung.NONAKTIF || 0) +
      '</div>';

      if (d.menunggu_verifikasi > 0) {
        html += '<div class="spanduk spanduk-wait">' + ikon('alert', 20) +
          '<div class="spanduk-isi"><b>' + d.menunggu_verifikasi +
          ' pembayaran menunggu verifikasi.</b></div>' +
          '<a class="btn btn-kecil btn-utama" href="#/sysverif">Periksa Sekarang</a></div>';
      }

      html += '<div class="dua-kolom">' +
        '<div class="panel"><div class="panel-kepala"><h3>Pendapatan Langganan 12 Bulan Terakhir</h3></div>' +
          '<div class="panel-isi">' + grafikBatang(d.pendapatan.per_bulan.map(function (x) {
            return { nilai: x.nilai, label: x.bulan, ringkas: namaBulan(x.bulan).split(' ')[0] };
          }), { tinggi: 230 }) +
          '<div class="mt16">' +
            barisStat('Terkumpul Bulan Ini', rp(d.pendapatan.terkumpul)) +
            barisStat('Potensi Bulan Ini', rp(d.pendapatan.potensi)) +
          '</div></div></div>' +

        '<div class="panel"><div class="panel-kepala"><h3>Kedai Jatuh Tempo</h3>' +
          '<a href="#/syskedai">Lihat Semua</a></div>' +
          (d.jatuh_tempo.length ? '<div class="panel-isi" style="padding-top:8px">' +
            d.jatuh_tempo.slice(0, 8).map(function (k) {
              var lewat = k.lewat;
              return '<div class="antara" style="padding:12px 0;border-bottom:1px solid var(--oat)">' +
                '<div><b>' + esc(k.nama) + '</b>' +
                '<div class="kecil redup-tx">' + esc(k.paket) + ' · ' + tgl(k.jatuh_tempo) + '</div></div>' +
                '<div class="rata gap8">' +
                (lewat > 0
                  ? '<span class="lencana l-bad">Lewat ' + lewat + ' hari</span>'
                  : '<span class="lencana l-wait">' + (lewat === 0 ? 'Hari ini' : Math.abs(lewat) + ' hari') + '</span>') +
                '</div></div>';
            }).join('') + '</div>'
            : kosong('checkC', 'Tidak ada yang mendekati jatuh tempo')) + '</div>' +
      '</div>';

      html += '<div class="panel"><div class="panel-kepala"><h3>Semua Kedai</h3>' +
        '<a href="#/syskedai">Kelola</a></div>' +
        '<div class="tabel-bungkus"><table class="tabel"><thead><tr><th>Kedai</th><th>Paket</th>' +
        '<th>Status</th><th>Jatuh Tempo</th></tr></thead><tbody>' +
        (d.kedai.length ? d.kedai.map(function (k) {
          return '<tr><td><b>' + esc(k.nama) + '</b> <span class="kecil redup-tx mono">' + esc(k.id) + '</span></td>' +
            '<td>' + esc(k.paket) + '</td><td>' + lencana(k.status) + '</td>' +
            '<td class="kecil">' + esc(tgl(k.jatuh_tempo)) + '</td></tr>';
        }).join('') : '<tr><td colspan="4">' + kosong('store', 'Belum ada kedai terdaftar',
          'Daftarkan kedai pertama Anda.',
          '<a class="btn btn-utama" href="#/syskedai-baru">Daftarkan Kedai</a>') + '</td></tr>') +
        '</tbody></table></div></div>';

      ctx.el.innerHTML = html;
      ctx.pasang();
    });
  }
});

/* ==========================================================================
   KELOLA KEDAI
   ========================================================================== */
Router.daftar('syskedai', {
  judul: 'Kelola Kedai',
  peran: SA,
  muat: function () { return [['admin.kedai.list', {}]]; },

  render: function (ctx) {
    return Q('admin.kedai.list', {}).then(function (d) {
      if (ctx.basi()) return;
      var cari = (ctx.st.cari || '').toLowerCase(),
          fStatus = ctx.st.status || '';

      var baris = d.filter(function (k) {
        if (cari && (k.nama + ' ' + k.kota + ' ' + k.id).toLowerCase().indexOf(cari) < 0) return false;
        if (fStatus && k.status !== fStatus) return false;
        return true;
      });

      ctx.el.innerHTML = '<div class="antara halaman-judul"><h2>Kelola Kedai</h2>' +
        '<a class="btn btn-utama" href="#/syskedai-baru">' + ikon('plus', 18) + ' Daftarkan Kedai Baru</a></div>' +

        '<div class="filter-bar">' +
          '<div class="cari-bungkus">' + ikon('search', 18) +
            '<input class="input" id="f-cari" placeholder="Cari nama kedai, kota, atau kode" value="' + esc(ctx.st.cari || '') + '"></div>' +
          '<select class="pilih" id="f-status"><option value="">Semua Status</option>' +
            ['TRIAL', 'AKTIF', 'TENGGANG', 'READONLY', 'DITANGGUHKAN', 'NONAKTIF'].map(function (s) {
              return '<option value="' + s + '"' + (fStatus === s ? ' selected' : '') + '>' + labelStatus(s) + '</option>';
            }).join('') + '</select>' +
        '</div>' +

        '<div class="panel"><div class="tabel-bungkus"><table class="tabel">' +
          '<thead><tr><th>Kode</th><th>Nama Kedai</th><th>Kota</th><th>Pemilik</th>' +
          '<th>Paket</th><th>Status</th><th>Jatuh Tempo</th><th>Kasir</th><th></th></tr></thead><tbody>' +
          (baris.length ? baris.map(function (k) {
            return '<tr' + (k.status === 'DITANGGUHKAN' || k.status === 'NONAKTIF' || k.status === 'READONLY' ? ' class="redup"' : '') + '>' +
              '<td class="mono">' + esc(k.id) + '</td>' +
              '<td><b>' + esc(k.nama) + '</b><div class="kecil redup-tx mono">' + esc(k.slug) + '</div></td>' +
              '<td>' + esc(k.kota) + '</td>' +
              '<td>' + esc(k.pemilik) + '<div class="kecil redup-tx">' + esc(k.email) + '</div></td>' +
              '<td>' + esc(k.paket) + '<div class="kecil redup-tx num">' + rp(k.harga) +
                (k.harga && k.harga !== k.harga_per_bulan ? ' <span class="redup-tx">(' + rp(k.harga_per_bulan) + '/bln)</span>' : '') +
                '</div></td>' +
              '<td>' + lencana(k.status) +
                (k.status !== k.tersimpan ? '<div class="kecil redup-tx">tersimpan: ' + esc(labelStatus(k.tersimpan)) + '</div>' : '') +
                '</td>' +
              '<td class="kecil">' + esc(tgl(k.jatuh_tempo)) +
                '<div class="kecil redup-tx">' + (k.sisa_hari >= 0 ? 'sisa ' + k.sisa_hari + ' hari' : 'lewat ' + (-k.sisa_hari) + ' hari') + '</div></td>' +
              '<td class="num">' + esc(k.kasir) + '</td>' +
              '<td class="aksi-sel">' +
                '<button class="ikon-btn" data-aksi="detail" data-id="' + esc(k.id) + '" title="Detail">' + ikon('eye', 18) + '</button>' +
                '<button class="ikon-btn" data-aksi="riwayat" data-id="' + esc(k.id) + '" title="Riwayat langganan">' + ikon('file', 18) + '</button>' +
                (k.status === 'DITANGGUHKAN' || k.status === 'NONAKTIF'
                  ? '<button class="ikon-btn" data-aksi="aktifkan" data-id="' + esc(k.id) + '" data-nama="' + esc(k.nama) + '" title="Aktifkan">' + ikon('play', 18) + '</button>'
                  : '<button class="ikon-btn" data-aksi="tangguhkan" data-id="' + esc(k.id) + '" data-nama="' + esc(k.nama) + '" title="Tangguhkan">' + ikon('pause', 18) + '</button>') +
              '</td></tr>';
          }).join('') : '<tr><td colspan="9">' + kosong('store', 'Tidak ada kedai yang cocok') + '</td></tr>') +
          '</tbody></table></div>' +
          '<div class="halaman-nav"><span class="info">Menampilkan ' + baris.length + ' dari ' + d.length + ' kedai</span></div></div>';

      ctx.on('#f-cari', 'input', debounce(function (e) { ctx.st.cari = e.target.value; Router.tampilkan(true, true); }, 250));
      ctx.on('#f-status', 'change', function (e) { ctx.st.status = e.target.value; Router.tampilkan(true, true); });

      ctx.aksi({
        detail: function (t) { laciKedai(t.getAttribute('data-id')); },
        riwayat: function (t) { Router.pergi('sysriwayat', { id: t.getAttribute('data-id') }); },

        tangguhkan: function (t) {
          konfirmasi({
            judul: 'Tangguhkan ' + t.getAttribute('data-nama'),
            peringatan: 'Halaman pesanan pelanggan dan panel kasir akan diblokir. ' +
                        '<b>Pemilik tetap dapat masuk dan mengunggah bukti bayar.</b> ' +
                        'Tidak ada data yang dihapus.',
            alasan: 'Alasan', alasanPh: 'mis. jatuh tempo terlampaui',
            ya: 'Tangguhkan', bahaya: true
          }).then(function (alasan) {
            if (!alasan) return;
            T('admin.kedai.status', { kedai_id: t.getAttribute('data-id'), status: 'DITANGGUHKAN', alasan: alasan },
              { sesudah: [['admin.kedai.list', {}], ['admin.dasbor', {}]] })
              .then(function () { toast('Kedai ditangguhkan.', 'wait'); Router.muatUlang(); })
              .catch(function (e) { toast(e.message, 'bad'); });
          });
        },

        aktifkan: function (t) {
          konfirmasi({
            judul: 'Aktifkan kembali ' + t.getAttribute('data-nama') + '?',
            isi: '<p>Halaman pesanan pelanggan dan panel kasir akan terbuka kembali dalam beberapa menit.</p>',
            ya: 'Aktifkan'
          }).then(function (ok) {
            if (!ok) return;
            T('admin.kedai.status', { kedai_id: t.getAttribute('data-id'), status: 'AKTIF', alasan: 'Diaktifkan manual' },
              { sesudah: [['admin.kedai.list', {}], ['admin.dasbor', {}]] })
              .then(function () { toast('Kedai diaktifkan.', 'ok'); Router.muatUlang(); })
              .catch(function (e) { toast(e.message, 'bad'); });
          });
        }
      });

      ctx.pasang();
    });
  }
});

function laciKedai(id) {
  Modal.buka({
    judul: 'Detail Kedai', laci: true,
    isi: skeleton(4, 60),
    setelah: function (lap) {
      Q('admin.kedai.detail', { kedai_id: id }).then(function (k) {
        var isi = lap.querySelector('.modal-isi');
        if (!isi) return;
        isi.innerHTML =
          '<div class="antara mb16"><div><h2 class="serif">' + esc(k.nama) + '</h2>' +
            '<div class="mono redup-tx">' + esc(k.id) + ' · ' + esc(k.slug) + '</div></div>' +
            lencana(k.status) + '</div>' +

          '<h3 class="mb8">Identitas</h3><div class="panel panel-isi">' +
            barisStat('Alamat', k.alamat || '-') +
            barisStat('Kota', k.kota || '-') +
            barisStat('Nomor HP', k.no_hp ? hpTampil(k.no_hp) : '-') +
          '</div>' +

          '<h3 class="mb8 mt24">Akun</h3><div class="panel panel-isi">' +
            barisStat('Pemilik', k.pemilik ? k.pemilik.nama : '-') +
            barisStat('Email', k.pemilik ? k.pemilik.email : '-') +
            barisStat('Kasir Aktif', k.kasir_aktif + ' / ' + (k.paket ? k.paket.batas_kasir : 0)) +
          '</div>' +

          '<h3 class="mb8 mt24">Langganan</h3><div class="panel panel-isi">' +
            barisStat('Paket', k.paket ? k.paket.nama : '-') +
            barisStat('Harga', k.paket ? rp(k.paket.harga) + ' / bulan' : '-') +
            barisStat('Mulai', tgl(k.tgl_mulai)) +
            barisStat('Jatuh Tempo', tgl(k.tgl_jatuh_tempo)) +
          '</div>' +

          '<h3 class="mb8 mt24">Pemakaian</h3>' +
          '<div class="stat-grid" style="grid-template-columns:repeat(3,1fr)">' +
            kartuStat('Transaksi Bulan Ini', k.pemakaian.bulan_ini) +
            kartuStat('Total Transaksi', k.pemakaian.total) +
            kartuStat('Pelanggan', k.pemakaian.pelanggan) +
          '</div>' +
          '<div class="ringkas-kotak kecil redup-tx">Super Admin tidak melihat rincian transaksi ' +
            'atau data pelanggan kedai — hanya angka pemakaian untuk penagihan dan dukungan teknis.</div>' +

          '<div class="mt24"><a class="btn btn-kedua btn-penuh" href="#/sysriwayat?id=' + esc(k.id) + '" ' +
            'onclick="Modal.tutup()">Lihat Riwayat Langganan</a></div>';
      }).catch(function (e) {
        var isi = lap.querySelector('.modal-isi');
        if (isi) isi.innerHTML = galatKotak(e);
      });
    }
  });
}

/* ==========================================================================
   DAFTARKAN KEDAI BARU
   ========================================================================== */
Router.daftar('syskedai-baru', {
  judul: 'Daftarkan Kedai Baru',
  peran: SA,
  muat: function () { return [['admin.paket.list', {}]]; },

  render: function (ctx) {
    return Q('admin.paket.list', {}).then(function (paket) {
      if (ctx.basi()) return;
      var aktif = paket.filter(function (p) { return p.status === 'AKTIF'; }),
          pilih = aktif[Math.min(1, aktif.length - 1)] || aktif[0];

      if (!aktif.length) {
        ctx.el.innerHTML = '<h2 class="halaman-judul">Daftarkan Kedai Baru</h2>' +
          kosong('package', 'Belum ada paket langganan aktif',
            'Buat paket terlebih dahulu sebelum mendaftarkan kedai.',
            '<a class="btn btn-utama" href="#/syspaket">Buat Paket</a>');
        return ctx.pasang();
      }

      ctx.el.innerHTML =
        '<a class="rata gap8 mb8" href="#/syskedai">' + ikon('back', 18) + ' Kembali ke Kelola Kedai</a>' +
        '<h2 class="halaman-judul">Daftarkan Kedai Baru</h2>' +

        '<div class="panel"><div class="panel-kepala"><h3>1 · Data Kedai</h3></div><div class="panel-isi">' +
          '<div class="grup"><label class="label" for="n-nama">Nama Kedai <span class="wajib">*</span></label>' +
            '<input class="input" id="n-nama" placeholder="Contoh: Kopi Senja"></div>' +
          '<div class="grup"><label class="label" for="n-slug">Tautan Pesanan <span class="wajib">*</span></label>' +
            '<div class="rata"><span class="pil mono">?kedai=</span>' +
            '<input class="input mono" id="n-slug" placeholder="warung-senja"></div>' +
            '<div class="bantuan" id="n-slug-info">Huruf kecil, angka, dan tanda strip saja.</div></div>' +
          '<div class="grup"><label class="label" for="n-alamat">Alamat</label>' +
            '<textarea class="area" id="n-alamat" placeholder="Masukkan alamat lengkap kedai…"></textarea></div>' +
          '<div class="baris2">' +
            '<div class="grup"><label class="label" for="n-kota">Kota</label><input class="input" id="n-kota"></div>' +
            '<div class="grup"><label class="label" for="n-hp">Nomor HP Kedai</label>' +
              '<input class="input" id="n-hp" placeholder="0812-3456-7890"></div>' +
          '</div>' +
        '</div></div>' +

        '<div class="panel"><div class="panel-kepala"><h3>2 · Akun Pemilik</h3></div><div class="panel-isi">' +
          '<div class="baris2">' +
            '<div class="grup"><label class="label" for="n-pemilik">Nama Pemilik <span class="wajib">*</span></label>' +
              '<input class="input" id="n-pemilik"></div>' +
            '<div class="grup"><label class="label" for="n-email">Email <span class="wajib">*</span></label>' +
              '<input class="input" id="n-email" type="email" placeholder="pemilik@kedai.com"></div>' +
          '</div>' +
          '<div class="grup"><label class="label" for="n-sandi">Kata Sandi Awal</label>' +
            '<div class="rata"><input class="input mono" id="n-sandi" placeholder="minimal 8 karakter">' +
            '<button class="btn btn-kedua btn-kecil" id="n-acak">Buat Acak</button></div></div>' +
          '<div class="spanduk spanduk-info">' + ikon('info', 18) +
            '<div class="spanduk-isi">Kredensial ini perlu Anda sampaikan ke pemilik kedai secara manual — ' +
            'sistem tidak mengirim email.</div></div>' +
        '</div></div>' +

        '<div class="panel"><div class="panel-kepala"><h3>3 · Paket Langganan</h3></div><div class="panel-isi">' +
          '<div class="stat-grid" id="n-paket">' + aktif.map(function (p) {
            return '<div class="radio-kartu' + (p.id === pilih.id ? ' terpilih' : '') + '" data-paket="' + esc(p.id) + '" ' +
              'style="flex-direction:column;align-items:flex-start;gap:6px">' +
              '<div class="rata gap8"><div class="radio-bulat"></div><b>' + esc(p.nama) + '</b></div>' +
              '<div class="stat-nilai num" style="font-size:22px">' + rp(p.harga) + '</div>' +
              '<div class="kecil redup-tx">per bulan · maks ' + p.batas_kasir + ' kasir</div></div>';
          }).join('') + '</div>' +
          '<div class="baris2 mt16">' +
            '<div class="grup"><label class="label" for="n-mulai">Tanggal Mulai</label>' +
              '<input class="input" id="n-mulai" type="date" value="' + hariIniStr() + '"></div>' +
          '</div>' +
        '</div></div>' +

        '<div class="antara"><a class="btn btn-kedua" href="#/syskedai">Batal</a>' +
        '<button class="btn btn-utama" id="n-simpan">Daftarkan Kedai</button></div>';

      var paketTerpilih = pilih.id;

      ctx.on('[data-paket]', 'click', function (e, t) {
        paketTerpilih = t.getAttribute('data-paket');
        Array.prototype.forEach.call(ctx.el.querySelectorAll('[data-paket]'), function (c) {
          c.classList.toggle('terpilih', c === t);
        });
      });

      ctx.on('#n-acak', 'click', function () {
        ctx.el.querySelector('#n-sandi').value = 'Alora' + Math.floor(1000 + Math.random() * 9000) + '!' +
          Math.random().toString(36).slice(2, 5);
      });

      ctx.on('#n-nama', 'input', function (e) {
        var s = ctx.el.querySelector('#n-slug');
        if (!s.dataset.diubah) {
          s.value = e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        }
      });
      ctx.on('#n-slug', 'input', function (e) { e.target.dataset.diubah = '1'; });

      ctx.on('#n-simpan', 'click', function (e, btn) {
        var data = {
          nama: ctx.el.querySelector('#n-nama').value.trim(),
          slug: ctx.el.querySelector('#n-slug').value.trim(),
          alamat: ctx.el.querySelector('#n-alamat').value.trim(),
          kota: ctx.el.querySelector('#n-kota').value.trim(),
          no_hp: ctx.el.querySelector('#n-hp').value.trim(),
          nama_pemilik: ctx.el.querySelector('#n-pemilik').value.trim(),
          email: ctx.el.querySelector('#n-email').value.trim(),
          sandi: ctx.el.querySelector('#n-sandi').value.trim(),
          paket_id: paketTerpilih,
          tgl_mulai: ctx.el.querySelector('#n-mulai').value
        };
        if (!data.nama || !data.slug || !data.nama_pemilik || !data.email) {
          return toast('Lengkapi dulu kolom bertanda bintang.', 'bad');
        }

        btn.disabled = true;
        modalProvisioning();

        T('admin.kedai.daftar', data, { sesudah: [['admin.kedai.list', {}], ['admin.dasbor', {}]], batasMs: 120000 })
          .then(function (r) {
            modalKedaiSiap(r);
          })
          .catch(function (er) {
            Modal.tutup();
            btn.disabled = false;
            toast(er.message, 'bad');
          });
      });

      ctx.pasang();
    });
  }
});

/** Penyiapan kedai bisa sampai 60 detik — tunjukkan progresnya. */
function modalProvisioning() {
  var langkah = ['Membuat basis data kedai', 'Membuat folder penyimpanan',
                 'Menyiapkan lembar data', 'Membuat akun pemilik', 'Menerbitkan tagihan pertama'],
      n = 0;

  Modal.buka({
    judul: 'Menyiapkan Kedai Baru',
    jangan_fokus: true,
    isi: '<div id="pv-langkah">' + langkah.map(function (l, i) {
        return '<div class="rata gap8" style="padding:9px 0" data-l="' + i + '">' +
          '<span data-ik="' + i + '" style="color:var(--sand)">' + ikon('info', 18) + '</span>' +
          '<span class="redup-tx">' + esc(l) + '</span></div>';
      }).join('') + '</div>' +
      '<div class="bar-mini" style="height:8px;margin-top:12px"><i id="pv-bar" style="width:8%;background:var(--terracotta);transition:width .5s"></i></div>' +
      '<div class="bantuan mt8">Mohon jangan tutup halaman ini.</div>',
    setelah: function (lap) {
      var timer = setInterval(function () {
        if (lap.hidden || n >= langkah.length) return clearInterval(timer);
        var ik = lap.querySelector('[data-ik="' + n + '"]');
        if (ik) { ik.style.color = 'var(--sage)'; ik.innerHTML = ikon('check', 18); }
        n++;
        var bar = lap.querySelector('#pv-bar');
        if (bar) bar.style.width = Math.min(95, n / langkah.length * 100) + '%';
        var ik2 = lap.querySelector('[data-ik="' + n + '"]');
        if (ik2) { ik2.style.color = 'var(--terracotta)'; ik2.innerHTML = '<span class="putar" style="width:16px;height:16px;border-width:2px"></span>'; }
      }, 2500);
    }
  });
}

function modalKedaiSiap(r) {
  var tautan = location.origin + location.pathname + '?kedai=' + r.slug;
  Modal.buka({
    judul: 'Kedai Siap Digunakan',
    isi: '<div class="tengah mb16"><div style="width:64px;height:64px;border-radius:50%;background:var(--ok-bg);' +
        'color:var(--ok-tx);display:flex;align-items:center;justify-content:center;margin:0 auto 12px">' +
        ikon('check', 30) + '</div>' +
        '<h3>Kedai ' + esc(r.kedai_id) + ' siap digunakan</h3></div>' +
      '<div class="ringkas-kotak"><div class="kecil redup-tx mb8">Ringkasan Kredensial</div>' +
        barisStat('Email', r.email) +
        barisStat('Kata Sandi', r.sandi) +
        barisStat('Tautan Pesanan', '<span class="mono kecil">' + esc(tautan) + '</span>') +
        barisStat('Jatuh Tempo', tgl(r.jatuh_tempo)) +
      '</div>' +
      '<div class="spanduk spanduk-wait mt16">' + ikon('alert', 18) +
        '<div class="spanduk-isi">Salin dan kirimkan ke pemilik sekarang — kata sandi tidak dapat dilihat lagi.</div></div>',
    kaki: '<button class="btn btn-kedua" id="ks-salin">' + ikon('copy', 18) + ' Salin Semua</button>' +
          '<button class="btn btn-utama" id="ks-selesai">Selesai</button>',
    setelah: function (lap) {
      lap.querySelector('#ks-salin').addEventListener('click', function () {
        salin('Kedai: ' + r.kedai_id + '\nEmail: ' + r.email + '\nKata sandi: ' + r.sandi +
              '\nTautan pesanan: ' + tautan);
      });
      lap.querySelector('#ks-selesai').addEventListener('click', function () {
        Modal.tutup();
        Router.pergi('syskedai');
      });
    }
  });
}

/* Baris ketentuan: nilainya kalimat, bukan angka, jadi tidak memakai
   barisStat yang merata-kanankan angka tabular. */
function barisKetentuan(label, nilai) {
  return '<div class="ket-baris"><span class="ket-label">' + esc(label) + '</span>' +
    '<span class="ket-nilai">' + esc(nilai) + '</span></div>';
}

/* ==========================================================================
   PAKET LANGGANAN
   ========================================================================== */
Router.daftar('syspaket', {
  judul: 'Paket Langganan',
  peran: SA,
  /* Dua aksi di muat() digabung frontend jadi satu permintaan batch, jadi
     ketentuan ikut terbaca tanpa perjalanan jaringan tambahan. */
  muat: function () { return [['admin.paket.list', {}], ['admin.ketentuan', {}]]; },

  render: function (ctx) {
    return Promise.all([Q('admin.paket.list', {}), Q('admin.ketentuan', {})]).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], aturan = h[1];

      ctx.el.innerHTML = '<div class="antara halaman-judul"><h2>Paket Langganan</h2>' +
        '<button class="btn btn-utama" data-aksi="tambah">' + ikon('plus', 18) + ' Tambah Paket</button></div>' +

        '<div class="stat-grid">' + (d.length ? d.map(function (p) {
          return '<div class="kartu kartu-pad' + (p.status !== 'AKTIF' ? ' redup' : '') + '">' +
            '<div class="antara mb8"><div class="serif" style="font-size:19px">' + esc(p.nama) + '</div>' +
              lencana(p.status) + '</div>' +
            '<div class="stat-nilai num">' + rp(p.harga) + '</div>' +
            '<div class="kecil redup-tx mb16">per ' + p.durasi + ' bulan' +
              /* Setara-bulanan ditampilkan hanya untuk paket berdurasi lebih
                 dari sebulan. Tanpa ini, paket Tahunan Rp 360.000 berdiri di
                 samping Bulanan Rp 45.000 dan terbaca delapan kali lebih
                 mahal, padahal justru lebih murah per bulannya. */
              (p.durasi > 1 ? ' \u00b7 setara ' + rp(p.per_bulan) + '/bulan' : '') + '</div>' +
            barisStat('Batas Kasir', p.batas_kasir + ' akun') +
            barisStat('Dipakai', p.dipakai + ' kedai') +
            (p.deskripsi ? '<div class="kecil redup-tx mt8">' + esc(p.deskripsi) + '</div>' : '') +
            '<div class="rata gap8 mt16">' +
              '<button class="btn btn-kedua btn-kecil" data-aksi="edit" data-id="' + esc(p.id) + '">Edit</button>' +
              '<button class="btn btn-hantu btn-kecil" data-aksi="toggle" data-id="' + esc(p.id) +
                '" data-ke="' + (p.status === 'AKTIF' ? '0' : '1') + '">' +
                (p.status === 'AKTIF' ? 'Nonaktifkan' : 'Aktifkan') + '</button>' +
            '</div></div>';
        }).join('') : '') + '</div>' +

        (!d.length ? kosong('package', 'Belum ada paket langganan',
          'Buat paket agar bisa mendaftarkan kedai.') : '') +

        /* Ketentuan yang tidak tersimpan sebagai paket — lama masa coba,
           tenggang, dan apa yang terjadi setelah jatuh tempo — ditulis di
           sini supaya super admin tidak perlu menebaknya dari perilaku
           aplikasi atau membuka kode. */
        '<div class="kartu kartu-pad mt24">' +
          '<div class="tebal mb8">Ketentuan yang berlaku</div>' +
          barisKetentuan('Masa coba kedai baru', aturan.trial_hari + ' hari, fitur lengkap') +
          barisKetentuan('Masa tenggang setelah jatuh tempo', aturan.tenggang_hari + ' hari') +
          barisKetentuan('Setelah masa aktif habis', 'Kedai jadi terkunci — data lama tetap terlihat, transaksi baru berhenti') +
          barisKetentuan('Membuka kembali', 'Otomatis begitu pembayaran disetujui di halaman Verifikasi') +
        '</div>' +

        '<div class="spanduk spanduk-info mt16">' + ikon('info', 18) +
          '<div class="spanduk-isi">Mengubah harga paket <b>tidak</b> mengubah tagihan yang sudah diterbitkan. ' +
          'Paket yang sedang dipakai kedai aktif sebaiknya dinonaktifkan, bukan dihapus.</div></div>';

      function formPaket(p) {
        p = p || {};
        Modal.buka({
          judul: p.id ? 'Edit ' + p.nama : 'Tambah Paket',
          isi: '<div class="grup"><label class="label" for="pk-nama">Nama Paket <span class="wajib">*</span></label>' +
              '<input class="input" id="pk-nama" value="' + esc(p.nama || '') + '"></div>' +
            '<div class="baris2">' +
              '<div class="grup"><label class="label" for="pk-harga">Harga Bulanan</label>' +
                '<input class="input num" id="pk-harga" inputmode="numeric" value="' + (p.harga || '') + '"></div>' +
              '<div class="grup"><label class="label" for="pk-durasi">Durasi (bulan)</label>' +
                '<input class="input num" id="pk-durasi" inputmode="numeric" value="' + (p.durasi || 1) + '"></div>' +
            '</div>' +
            '<div class="grup"><label class="label" for="pk-kasir">Batas Akun Kasir</label>' +
              '<input class="input num" id="pk-kasir" inputmode="numeric" value="' + (p.batas_kasir || 2) + '"></div>' +
            '<div class="grup"><label class="label" for="pk-desk">Deskripsi</label>' +
              '<textarea class="area" id="pk-desk">' + esc(p.deskripsi || '') + '</textarea></div>',
          kaki: '<button class="btn btn-kedua" data-tutup>Batal</button>' +
                '<button class="btn btn-utama" id="pk-simpan">Simpan</button>',
          setelah: function (lap) {
            lap.querySelector('#pk-simpan').addEventListener('click', function (e) {
              var b = e.target;
              b.disabled = true; b.textContent = 'Menyimpan…';
              T('admin.paket.simpan', {
                id: p.id || '',
                nama: lap.querySelector('#pk-nama').value.trim(),
                harga: parseInt(String(lap.querySelector('#pk-harga').value).replace(/\D/g, ''), 10) || 0,
                durasi: parseInt(lap.querySelector('#pk-durasi').value, 10) || 1,
                batas_kasir: parseInt(lap.querySelector('#pk-kasir').value, 10) || 2,
                deskripsi: lap.querySelector('#pk-desk').value.trim(),
                aktif: true
              }, { sesudah: [['admin.paket.list', {}]] })
                .then(function () { Modal.tutup(); toast('Paket tersimpan.', 'ok'); Router.muatUlang(); })
                .catch(function (er) { b.disabled = false; b.textContent = 'Simpan'; toast(er.message, 'bad'); });
            });
          }
        });
      }

      ctx.aksi({
        tambah: function () { formPaket(null); },
        edit: function (t) { formPaket(d.filter(function (x) { return x.id === t.getAttribute('data-id'); })[0]); },
        toggle: function (t) {
          var p = d.filter(function (x) { return x.id === t.getAttribute('data-id'); })[0];
          T('admin.paket.simpan', {
            id: p.id, nama: p.nama, harga: p.harga, durasi: p.durasi,
            batas_kasir: p.batas_kasir, deskripsi: p.deskripsi,
            aktif: t.getAttribute('data-ke') === '1'
          }, { sesudah: [['admin.paket.list', {}]] })
            .then(function () { toast('Status paket diperbarui.', 'ok'); Router.muatUlang(); })
            .catch(function (e) { toast(e.message, 'bad'); });
        }
      });

      ctx.pasang();
    });
  }
});

/* ==========================================================================
   VERIFIKASI PEMBAYARAN
   ========================================================================== */
Router.daftar('sysverif', {
  judul: 'Verifikasi Pembayaran',
  peran: SA,
  muat: function () { return [['admin.verifikasi.antrean', { status: 'MENUNGGU' }]]; },

  render: function (ctx) {
    var filter = ctx.st.filter || 'MENUNGGU';
    return Q('admin.verifikasi.antrean', { status: filter }).then(function (d) {
      if (ctx.basi()) return;
      var pilihId = ctx.st.pilih || (d[0] && d[0].id),
          pilih = d.filter(function (x) { return x.id === pilihId; })[0] || d[0];

      ctx.el.innerHTML = '<div class="antara halaman-judul"><h2>Verifikasi Pembayaran</h2>' +
        '<div class="chip-baris">' +
          [['MENUNGGU', 'Menunggu'], ['DISETUJUI', 'Disetujui'], ['DITOLAK', 'Ditolak'], ['SEMUA', 'Semua']]
            .map(function (f) {
              return '<button class="chip chip-gelap' + (filter === f[0] ? ' terpilih' : '') +
                '" data-filter="' + f[0] + '">' + f[1] + '</button>';
            }).join('') + '</div></div>' +

        (d.length ? '<div class="dua-kolom" style="grid-template-columns:340px 1fr">' +
          '<div class="panel" style="max-height:70vh;overflow-y:auto">' +
            d.map(function (b) {
              return '<div class="antara" data-pilih="' + esc(b.id) + '" style="padding:14px 16px;cursor:pointer;' +
                'border-bottom:1px solid var(--oat);border-left:3px solid ' +
                (pilih && b.id === pilih.id ? 'var(--terracotta);background:var(--cream)' : 'transparent') + '">' +
                '<div><b>' + esc(b.kedai) + '</b>' +
                '<div class="kecil redup-tx">' + esc(namaBulan(b.periode)) + ' · ' + esc(tglJam(b.tgl_unggah)) + '</div>' +
                '<div class="mt8">' + lencana(b.metode) + ' ' + lencana(b.status) + '</div></div>' +
                '<div class="tebal num">' + rpSingkat(b.jumlah) + '</div></div>';
            }).join('') + '</div>' +

          '<div class="panel"><div class="panel-isi">' + (pilih ? panelVerif(pilih) : '') + '</div></div>' +
        '</div>'
        : kosong('checkC', 'Tidak ada pembayaran di kategori ini',
            'Antrean verifikasi Anda bersih.'));

      ctx.on('[data-filter]', 'click', function (e, t) {
        ctx.st.filter = t.getAttribute('data-filter');
        ctx.st.pilih = null;
        Router.tampilkan(true, true);
      });
      ctx.on('[data-pilih]', 'click', function (e, t) {
        ctx.st.pilih = t.getAttribute('data-pilih');
        Router.tampilkan(true, true);
      });

      ctx.aksi({
        bukti: function (t) { lihatBerkas(t.getAttribute('data-file'), 'Bukti Bayar Langganan'); },
        setuju: function (t, ev) {
          var btn = t;
          konfirmasi({
            judul: 'Setujui Pembayaran',
            isi: '<p>Tagihan ditandai <b>Lunas</b>, jatuh tempo diperpanjang ke <b>' +
                 tgl(pilih.jatuh_tempo_baru) + '</b>, dan kedai <b>' + esc(pilih.kedai) +
                 '</b> diaktifkan kembali.</p>',
            ya: 'Setujui Pembayaran'
          }).then(function (ok) {
            if (!ok) return;
            btn.disabled = true;
            T('admin.verifikasi.putuskan', { bayar_id: pilih.id, aksi: 'setuju' },
              { sesudah: [['admin.verifikasi.antrean', { status: filter }], ['admin.dasbor', {}], ['admin.kedai.list', {}]] })
              .then(function (r) {
                toast('Pembayaran disetujui. Kedai aktif sampai ' + tgl(r.jatuh_tempo) + '.', 'ok');
                ctx.st.pilih = null;
                Router.muatUlang();
              })
              .catch(function (e) { btn.disabled = false; toast(e.message, 'bad'); });
          });
        },
        tolak: function () {
          konfirmasi({
            judul: 'Tolak Pembayaran',
            alasan: 'Catatan untuk Pemilik (wajib)',
            alasanPh: 'mis. nominal transfer tidak sesuai tagihan',
            isi: '<p class="kecil redup-tx">Catatan ini akan terlihat oleh pemilik kedai di halaman Langganan.</p>',
            ya: 'Konfirmasi Penolakan', bahaya: true
          }).then(function (catatan) {
            if (!catatan) return;
            T('admin.verifikasi.putuskan', { bayar_id: pilih.id, aksi: 'tolak', catatan: catatan },
              { sesudah: [['admin.verifikasi.antrean', { status: filter }], ['admin.dasbor', {}]] })
              .then(function () { toast('Pembayaran ditolak.', 'wait'); ctx.st.pilih = null; Router.muatUlang(); })
              .catch(function (e) { toast(e.message, 'bad'); });
          });
        }
      });

      ctx.pasang();
    });
  }
});

function panelVerif(b) {
  return '<div class="antara mb16"><h3>' + esc(b.kedai) + '</h3>' + lencana(b.status_kedai) + '</div>' +
    (b.bukti_file_id
      ? '<div class="ringkas-kotak tengah mb16"><button class="btn btn-kedua" data-aksi="bukti" ' +
        'data-file="' + esc(b.bukti_file_id) + '">' + ikon('image', 18) + ' Lihat Bukti Bayar</button></div>'
      : '<div class="spanduk spanduk-wait">' + ikon('alert', 18) +
        '<div class="spanduk-isi">Tidak ada berkas bukti terlampir.</div></div>') +

    '<div class="panel panel-isi">' +
      barisStat('Periode Tagihan', namaBulan(b.periode)) +
      barisStat('Jumlah Tagihan', rp(b.tagihan)) +
      barisStat('Jumlah Dibayar', rp(b.jumlah)) +
      barisStat('Metode', labelStatus(b.metode)) +
      barisStat('Diunggah', tglJam(b.tgl_unggah)) +
    '</div>' +

    (b.jumlah !== b.tagihan
      ? '<div class="spanduk spanduk-wait mt16">' + ikon('alert', 18) +
        '<div class="spanduk-isi">Nominal dibayar berbeda dari tagihan (selisih ' +
        rp(Math.abs(b.jumlah - b.tagihan)) + ').</div></div>' : '') +

    (b.status === 'MENUNGGU'
      ? '<div class="spanduk spanduk-info mt16">' + ikon('info', 18) +
          '<div class="spanduk-isi">Menyetujui akan memperpanjang jatuh tempo ke <b>' +
          tgl(b.jatuh_tempo_baru) + '</b> dan mengaktifkan kembali kedai.</div></div>' +
        '<button class="btn btn-utama btn-penuh btn-besar mt16" data-aksi="setuju">Setujui Pembayaran</button>' +
        '<button class="btn btn-bahaya btn-penuh mt8" data-aksi="tolak">Tolak Pembayaran</button>'
      : '<div class="ringkas-kotak mt16"><div class="kecil redup-tx">Catatan admin</div>' +
        '<div>' + esc(b.catatan || '—') + '</div></div>');
}

/* ==========================================================================
   LOG AUDIT
   ========================================================================== */
Router.daftar('sysaudit', {
  judul: 'Log Audit',
  peran: SA,
  muat: function () { return [['admin.audit', {}]]; },

  render: function (ctx) {
    var f = ctx.st.f || {};
    return Q('admin.audit', f).then(function (d) {
      if (ctx.basi()) return;

      ctx.el.innerHTML = '<div class="antara halaman-judul"><h2>Log Audit</h2>' +
        '<button class="btn btn-kedua" data-aksi="unduh">' + ikon('download', 18) + ' Unduh CSV</button></div>' +

        '<div class="filter-bar">' +
          '<div class="cari-bungkus">' + ikon('search', 18) +
            '<input class="input" id="f-q" placeholder="Cari keterangan" value="' + esc(f.q || '') + '"></div>' +
          '<select class="pilih" id="f-peran"><option value="">Semua Peran</option>' +
            ['SUPERADMIN', 'OWNER', 'KASIR', 'SISTEM'].map(function (p) {
              return '<option value="' + p + '"' + (f.peran === p ? ' selected' : '') + '>' + p + '</option>';
            }).join('') + '</select>' +
          '<select class="pilih" id="f-aksi"><option value="">Semua Aksi</option>' +
            d.pilihan_aksi.map(function (a) {
              return '<option value="' + esc(a) + '"' + (f.aksi === a ? ' selected' : '') + '>' + esc(a) + '</option>';
            }).join('') + '</select>' +
          '<input class="input" type="date" id="f-dari" value="' + esc(f.dari || '') + '">' +
          '<input class="input" type="date" id="f-sampai" value="' + esc(f.sampai || '') + '">' +
          '<button class="btn btn-utama btn-kecil" id="f-terap">Terapkan</button>' +
        '</div>' +

        '<div class="spanduk spanduk-info">' + ikon('info', 18) +
          '<div class="spanduk-isi">Log tidak dapat diubah atau dihapus dari dalam aplikasi.</div></div>' +

        '<div class="panel"><div class="tabel-bungkus"><table class="tabel">' +
          '<thead><tr><th>Waktu</th><th>Kedai</th><th>Peran</th><th>Pengguna</th>' +
          '<th>Aksi</th><th>Entitas</th><th>Keterangan</th></tr></thead><tbody>' +
          (d.baris.length ? d.baris.map(function (a) {
            return '<tr><td class="mono kecil">' + esc(tglJam(a.waktu)) + '</td>' +
              '<td class="mono kecil">' + esc(a.kedai_id) + '</td>' +
              '<td>' + lencana(a.peran === 'SUPERADMIN' ? 'AKTIF' : '', a.peran) + '</td>' +
              '<td class="kecil">' + esc(a.nama) + '</td>' +
              '<td>' + lencana(kelasAksiAudit(a.aksi), a.aksi) + '</td>' +
              '<td class="mono kecil">' + esc(a.entitas) + '</td>' +
              '<td class="kecil">' + esc(a.keterangan) + '</td></tr>';
          }).join('') : '<tr><td colspan="7">' + kosong('file', 'Tidak ada catatan yang cocok') + '</td></tr>') +
          '</tbody></table></div>' +
          '<div class="halaman-nav"><span class="info">Menampilkan ' + d.baris.length +
            ' dari ' + d.total + ' catatan</span></div></div>';

      function terap() {
        ctx.st.f = {
          q: ctx.el.querySelector('#f-q').value.trim(),
          peran: ctx.el.querySelector('#f-peran').value,
          aksi: ctx.el.querySelector('#f-aksi').value,
          dari: ctx.el.querySelector('#f-dari').value,
          sampai: ctx.el.querySelector('#f-sampai').value
        };
        Router.tampilkan(true, true);
      }
      ctx.on('#f-terap', 'click', terap);
      ctx.on('#f-q', 'keydown', function (e) { if (e.key === 'Enter') terap(); });

      ctx.aksi({
        unduh: function () {
          unduhCsv('log-audit-' + hariIniStr() + '.csv',
            ['Waktu', 'Kedai', 'Peran', 'Pengguna', 'Aksi', 'Entitas', 'Keterangan'],
            d.baris.map(function (a) {
              return [a.waktu, a.kedai_id, a.peran, a.nama, a.aksi, a.entitas, a.keterangan];
            }));
          toast('Berkas CSV diunduh.', 'ok');
        }
      });

      ctx.pasang();
    });
  }
});

function kelasAksiAudit(aksi) {
  var a = String(aksi);
  if (/Batalkan|Tangguhkan|Tolak/.test(a)) return 'DIBATALKAN';
  if (/Voucher/.test(a)) return '';
  if (/Diskon/.test(a)) return 'BARU';
  if (/Setujui|Aktifkan/.test(a)) return 'AKTIF';
  return '';
}

/* ==========================================================================
   RIWAYAT LANGGANAN KEDAI
   ========================================================================== */
Router.daftar('sysriwayat', {
  judul: 'Riwayat Langganan',
  peran: SA,

  render: function (ctx) {
    var id = ctx.q.id;
    if (!id) return Router.ganti('syskedai');

    return Q('admin.kedai.riwayat', { kedai_id: id }).then(function (d) {
      if (ctx.basi()) return;

      ctx.el.innerHTML =
        '<a class="rata gap8 mb8" href="#/syskedai">' + ikon('back', 18) + ' Kembali</a>' +
        '<div class="antara halaman-judul"><h2>Riwayat Langganan — ' + esc(d.kedai.nama) + '</h2>' +
          lencana(d.kedai.status) + '</div>' +

        '<div class="stat-grid">' +
          kartuStat('Total Dibayar', rp(d.stat.total_dibayar)) +
          kartuStat('Bulan Berlangganan', d.stat.bulan_berlangganan) +
          '<div class="stat' + (d.stat.keterlambatan > 0 ? ' sorot' : '') + '">' +
            '<div class="stat-label">Keterlambatan</div>' +
            '<div class="stat-nilai num">' + d.stat.keterlambatan + ' kali</div></div>' +
        '</div>' +

        '<div class="panel"><div class="panel-kepala"><h3>Tagihan</h3></div>' +
          '<div class="tabel-bungkus"><table class="tabel"><thead><tr><th>Periode</th><th>Paket</th>' +
          '<th class="num">Jumlah</th><th>Terbit</th><th>Jatuh Tempo</th><th>Status</th></tr></thead><tbody>' +
          (d.tagihan.length ? d.tagihan.map(function (t) {
            return '<tr><td><b>' + esc(namaBulan(t.periode)) + '</b></td><td>' + esc(t.paket) + '</td>' +
              '<td class="num">' + rp(t.jumlah) + '</td><td class="kecil">' + esc(tgl(t.tgl_terbit)) + '</td>' +
              '<td class="kecil">' + esc(tgl(t.tgl_jatuh_tempo)) + '</td><td>' + lencana(t.status) + '</td></tr>';
          }).join('') : '<tr><td colspan="6" class="kecil redup-tx">Belum ada tagihan.</td></tr>') +
          '</tbody></table></div></div>' +

        '<div class="panel"><div class="panel-kepala"><h3>Pembayaran</h3></div>' +
          '<div class="tabel-bungkus"><table class="tabel"><thead><tr><th>Tanggal Unggah</th>' +
          '<th class="num">Jumlah</th><th>Metode</th><th>Bukti</th><th>Status</th>' +
          '<th>Diverifikasi Oleh</th><th>Catatan</th></tr></thead><tbody>' +
          (d.pembayaran.length ? d.pembayaran.map(function (b) {
            return '<tr><td class="kecil">' + esc(tglJam(b.tgl_unggah)) + '</td>' +
              '<td class="num">' + rp(b.jumlah) + '</td><td>' + labelStatus(b.metode) + '</td>' +
              '<td>' + (b.bukti_file_id
                ? '<button class="ikon-btn" data-aksi="bukti" data-file="' + esc(b.bukti_file_id) + '">' + ikon('image', 18) + '</button>'
                : '<span class="redup-tx">—</span>') + '</td>' +
              '<td>' + lencana(b.status) + '</td><td class="kecil">' + esc(b.oleh || '—') + '</td>' +
              '<td class="kecil redup-tx">' + esc(b.catatan || '—') + '</td></tr>';
          }).join('') : '<tr><td colspan="7" class="kecil redup-tx">Belum ada pembayaran.</td></tr>') +
          '</tbody></table></div></div>' +

        '<div class="panel"><div class="panel-kepala"><h3>Perubahan Status Kedai</h3></div>' +
          '<div class="panel-isi">' + (d.linimasa.length ? d.linimasa.map(function (a) {
            return '<div class="rata gap16" style="padding:12px 0;border-left:2px solid var(--sand);padding-left:18px;margin-left:6px">' +
              '<div class="kecil mono redup-tx" style="min-width:110px">' + esc(tglJam(a.waktu)) + '</div>' +
              '<div style="flex:1"><b class="kecil">' + esc(a.aksi) + '</b>' +
              '<div class="kecil redup-tx">' + esc(a.keterangan) + ' · oleh ' + esc(a.oleh) + '</div></div></div>';
          }).join('') : '<div class="kecil redup-tx">Belum ada perubahan status tercatat.</div>') + '</div></div>';

      ctx.aksi({
        bukti: function (t) { lihatBerkas(t.getAttribute('data-file'), 'Bukti Bayar Langganan'); }
      });

      ctx.pasang();
    });
  }
});
