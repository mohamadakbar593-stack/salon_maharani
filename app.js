/* ===== Konfigurasi & utilitas ===== */
const KEY = 'maharani_booking';
const JAM_TUTUP = 18 * 60; // 18:00 dalam menit
const rp = n => 'Rp' + n.toLocaleString('id-ID');
const esc = s => $('<div>').text(s ?? '').html();
const cari = id => LAYANAN.find(l => l.id === id);
const keMenit = j => { const [h, m] = j.split(':').map(Number); return h * 60 + m; };
const tglIndo = (t, singkat) => new Date(t + 'T00:00:00').toLocaleDateString('id-ID', singkat
  ? { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }
  : { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const hariIni = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

// Durasi booking; data lama yang belum punya field durasi dihitung dari nama layanan
const durasiBooking = b => b.durasi || b.layanan.reduce((a, n) => a + ((LAYANAN.find(l => l.nama === n) || {}).durasi || 60), 0);

function ambil() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
function simpan(d) { localStorage.setItem(KEY, JSON.stringify(d)); }

function toast(pesan) {
  $('.toast').remove(); // cegah toast menumpuk
  const t = $('<div class="toast" role="status"></div>').text(pesan).appendTo('body');
  setTimeout(() => t.fadeOut(300, () => t.remove()), 2500);
}

// Cek apakah rentang waktu calon booking bertabrakan dengan booking lain (stylist & tanggal sama)
function bentrok(data, calon, abaikanKode) {
  const mulai = keMenit(calon.jam), selesai = mulai + durasiBooking(calon);
  return data.some(b => b.kode !== abaikanKode && b.status !== 'Dibatalkan'
    && b.tanggal === calon.tanggal && b.stylist === calon.stylist
    && mulai < keMenit(b.jam) + durasiBooking(b) && selesai > keMenit(b.jam));
}

// Kode booking unik
function kodeBaru(data) {
  let k;
  do { k = 'MBS-' + Math.random().toString(36).slice(2, 7).toUpperCase().padEnd(5, '0'); }
  while (data.some(b => b.kode === k));
  return k;
}

function kartu(l) {
  return `<article class="kartu"><span class="tag">${l.kategori}</span><h3>${l.nama}</h3><p>${l.desk}</p>
  <div class="meta"><strong>${rp(l.harga)}</strong><span>${l.durasi} menit</span></div>
  <a class="btn kecil" href="booking.html?layanan=${l.id}">Pesan layanan</a></article>`;
}

/* ===== Logika per halaman ===== */
const pages = {
  home() {
    $('#unggulan').html(LAYANAN.filter(l => ['L01', 'L04', 'L06'].includes(l.id)).map(kartu).join(''));

    // FAQ accordion dengan aria-expanded
    $('.faq button').on('click', function () {
      const buka = !$(this).hasClass('buka');
      $(this).toggleClass('buka', buka).attr('aria-expanded', buka).next().stop().slideToggle(200);
    });

    // Cek status booking
    $('#form-cek').on('submit', function (e) {
      e.preventDefault();
      const kode = $('#kode').val().trim().toUpperCase();
      const b = ambil().find(x => x.kode === kode);
      $('#hasil-cek').html(b
        ? `<strong>${esc(b.nama)}</strong>, ${tglIndo(b.tanggal)} pukul ${b.jam} bersama ${esc(b.stylist)}. Status: <b class="st st-${b.status}">${b.status}</b>`
        : 'Kode tidak ditemukan. Periksa kembali kode booking Anda.');
    });
  },

  layanan() {
    let kat = 'Semua';
    const kategori = ['Semua', ...new Set(LAYANAN.map(l => l.kategori))];
    $('#chips').html(kategori.map(k =>
      `<button type="button" class="chip${k === 'Semua' ? ' aktif' : ''}" data-k="${k}" aria-pressed="${k === 'Semua'}">${k}</button>`).join(''));

    const tampil = () => {
      const q = $('#cari').val().toLowerCase().trim();
      const hasil = LAYANAN.filter(l => (kat === 'Semua' || l.kategori === kat)
        && (l.nama.toLowerCase().includes(q) || l.desk.toLowerCase().includes(q)));
      $('#daftar').html(hasil.length ? hasil.map(kartu).join('') : '<p>Layanan tidak ditemukan. Coba kata kunci lain.</p>');
    };

    $('#chips').on('click', '.chip', function () {
      kat = $(this).data('k');
      $('.chip').removeClass('aktif').attr('aria-pressed', 'false');
      $(this).addClass('aktif').attr('aria-pressed', 'true');
      tampil();
    });
    $('#cari').on('input', tampil);
    tampil();
  },

  booking() {
    const $f = $('#form-booking');
    const pre = new URLSearchParams(location.search).get('layanan');
    const minTgl = hariIni();

    $('#pilih-layanan').html(LAYANAN.map(l =>
      `<label class="opsi"><input type="checkbox" name="layanan" value="${l.id}"${l.id === pre ? ' checked' : ''}><span>${l.nama}<small>${rp(l.harga)} · ${l.durasi} menit</small></span></label>`).join(''));
    $('#stylist').html('<option value="">Pilih stylist</option>' + STYLIST.map(s => `<option>${s}</option>`).join(''));
    $('#tanggal').attr('min', minTgl);

    const terpilih = () => $f.find('[name=layanan]:checked').map((_, c) => cari(c.value)).get();
    const totalDurasi = () => terpilih().reduce((a, l) => a + l.durasi, 0);

    const hitung = () => {
      $('#total').text(rp(terpilih().reduce((a, l) => a + l.harga, 0)));
      $('#durasi').text(totalDurasi() + ' menit');
    };

    // Slot jam: memperhitungkan durasi, jam yang sudah lewat, dan jam tutup
    const slot = () => {
      const tgl = $('#tanggal').val(), sty = $('#stylist').val();
      const dipilih = $f.find('[name=jam]:checked').val();
      if (!tgl || !sty) return $('#slot').html('<p class="info">Pilih tanggal dan stylist terlebih dahulu.</p>');
      if (new Date(tgl + 'T00:00:00').getDay() === 0) return $('#slot').html('<p class="info">Salon tutup hari Minggu. Pilih hari lain.</p>');

      const dur = totalDurasi() || 60;
      const data = ambil();
      const now = new Date(), menitKini = now.getHours() * 60 + now.getMinutes();

      $('#slot').html(JAM.map(j => {
        const mulai = keMenit(j);
        const alasan = tgl === minTgl && mulai <= menitKini ? 'Sudah lewat'
          : mulai + dur > JAM_TUTUP ? 'Selesai melewati jam tutup'
          : bentrok(data, { tanggal: tgl, stylist: sty, jam: j, durasi: dur }) ? 'Stylist sedang melayani'
          : '';
        return `<label class="jam"${alasan ? ` title="${alasan}"` : ''}><input type="radio" name="jam" value="${j}"${alasan ? ' disabled' : (j === dipilih ? ' checked' : '')}><span>${j}</span></label>`;
      }).join(''));
    };

    slot(); hitung();
    $f.on('change', '[name=layanan]', () => { hitung(); slot(); });
    $f.on('change', '#tanggal, #stylist', slot);

    $f.on('submit', function (e) {
      e.preventDefault();
      const err = {};
      const nama = $('#nama').val().trim(), hp = $('#telepon').val().trim(), email = $('#email').val().trim();
      const tgl = $('#tanggal').val(), sty = $('#stylist').val(), jam = $f.find('[name=jam]:checked').val();
      const t = terpilih();

      if (nama.length < 3) err.nama = 'Nama minimal 3 huruf.';
      if (!/^(08|62)\d{8,12}$/.test(hp)) err.telepon = 'Nomor harus diawali 08 atau 62 dan terdiri dari 10–14 digit.';
      if (email && !/^\S+@\S+\.\S+$/.test(email)) err.email = 'Format email tidak valid.';
      if (!t.length) err.layanan = 'Pilih minimal satu layanan.';
      if (!tgl || tgl < minTgl) err.tanggal = 'Pilih tanggal hari ini atau setelahnya.';
      else if (new Date(tgl + 'T00:00:00').getDay() === 0) err.tanggal = 'Salon tutup hari Minggu. Pilih hari lain.';
      if (!sty) err.stylist = 'Pilih stylist.';
      if (!jam) err.jam = 'Pilih jam kunjungan.';

      const data = ambil();
      const calon = { tanggal: tgl, stylist: sty, jam, durasi: t.reduce((a, l) => a + l.durasi, 0) };
      // Cek ulang bentrok (misal data berubah dari tab lain)
      if (!err.jam && !err.tanggal && sty && bentrok(data, calon)) { err.jam = 'Jam ini baru saja terisi. Pilih jam lain.'; slot(); }

      $('.err').each(function () { $(this).text(err[$(this).data('for')] || ''); });
      if (Object.keys(err).length) return toast('Periksa kembali isian formulir.');

      const b = {
        kode: kodeBaru(data),
        nama, telepon: hp, email,
        layanan: t.map(l => l.nama), total: t.reduce((a, l) => a + l.harga, 0),
        ...calon,
        catatan: $('#catatan').val().trim(), status: 'Menunggu',
        dibuat: new Date().toISOString()
      };
      data.push(b); simpan(data);
      $f[0].reset(); slot(); hitung();
      $('#sukses').html(`Booking berhasil untuk ${tglIndo(b.tanggal)} pukul ${b.jam}. Kode Anda <strong>${b.kode}</strong>. Simpan kode ini untuk cek status di halaman Beranda.`)
        .prop('hidden', false).hide().slideDown();
      $('html, body').animate({ scrollTop: 0 }, 300);
      toast('Booking tersimpan');
    });
  },

  riwayat() {
    const STATUS = ['Menunggu', 'Dikonfirmasi', 'Selesai', 'Dibatalkan'];

    const saring = () => {
      const q = $('#filter').val().toLowerCase();
      $('#tabel tbody tr').each(function () { $(this).toggle($(this).text().toLowerCase().includes(q)); });
    };

    const render = () => {
      const d = ambil(), aktif = d.filter(b => b.status !== 'Dibatalkan'), hitungL = {};
      aktif.forEach(b => b.layanan.forEach(n => hitungL[n] = (hitungL[n] || 0) + 1));
      const top = Object.entries(hitungL).sort((a, b) => b[1] - a[1])[0];
      $('#s-total').text(d.length);
      $('#s-aktif').text(d.filter(b => b.status === 'Menunggu' || b.status === 'Dikonfirmasi').length);
      $('#s-omzet').text(rp(aktif.reduce((a, b) => a + b.total, 0)));
      $('#s-top').text(top ? top[0] : '-');

      // Urutkan berdasarkan jadwal terdekat
      const urut = [...d].sort((a, b) => (a.tanggal + a.jam).localeCompare(b.tanggal + b.jam));
      $('#tabel tbody').html(urut.length ? urut.map(b =>
        `<tr><td>${b.kode}</td><td>${esc(b.nama)}<small>${esc(b.telepon)}</small></td><td>${b.layanan.map(esc).join(', ')}</td>
        <td>${tglIndo(b.tanggal, true)}<small>${b.jam} · ${durasiBooking(b)} menit · ${esc(b.stylist)}</small></td><td>${rp(b.total)}</td>
        <td><select class="ubah" data-kode="${b.kode}" aria-label="Status ${b.kode}">${STATUS.map(s => `<option${s === b.status ? ' selected' : ''}>${s}</option>`).join('')}</select></td>
        <td><button type="button" class="hapus" data-kode="${b.kode}">Hapus</button></td></tr>`).join('')
        : '<tr><td colspan="7">Belum ada booking. Buat pesanan pertama di halaman Booking.</td></tr>');
      saring();
    };
    render();

    // Ubah status; booking yang dibatalkan tidak bisa diaktifkan lagi jika jadwalnya sudah terisi
    $('#tabel').on('change', '.ubah', function () {
      const d = ambil(), b = d.find(x => x.kode === $(this).attr('data-kode'));
      if (!b) return;
      if (b.status === 'Dibatalkan' && this.value !== 'Dibatalkan' && bentrok(d, b, b.kode)) {
        this.value = b.status;
        return toast('Tidak bisa diaktifkan: jadwal stylist sudah terisi booking lain.');
      }
      b.status = this.value; simpan(d); render(); toast('Status diperbarui');
    });

    $('#tabel').on('click', '.hapus', function () {
      const kode = $(this).attr('data-kode');
      if (!confirm(`Hapus booking ${kode}?`)) return;
      simpan(ambil().filter(x => x.kode !== kode)); render(); toast('Booking dihapus');
    });

    $('#filter').on('input', saring);
  }
};

$(() => pages[$('body').data('page')]());
