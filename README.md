# Maharani Beauty Salon — Service Booking Management

Tugas UAS Pemrograman Web 1 (Paket D) — Universitas Pamulang
Nama: Mohamad Akhbar Al Auzie · No. absen: 13

- Link website: https://mohamadakbar593-stack.github.io/salon_maharani/
- Video demo: https://youtu.be/laXNRvIr-xQ

## Teknologi
HTML, CSS, JavaScript, jQuery 3.7.1, LocalStorage (tanpa backend).

## Halaman
| File | Isi |
|---|---|
| `index.html` | Beranda, layanan unggulan, cek status booking, FAQ |
| `layanan.html` | Daftar layanan dengan filter kategori dan pencarian |
| `booking.html` | Form booking pelanggan |
| `riwayat.html` | Data booking & pelanggan (pengelolaan oleh admin salon) |

## Fitur
1. Filter kategori dan pencarian layanan.
2. Form booking dengan validasi (nama, nomor WhatsApp, email, layanan, tanggal, stylist, jam).
3. Hitung otomatis total biaya dan estimasi durasi.
4. Slot jam pintar: menolak jam yang bentrok dengan durasi booking lain pada stylist yang sama, jam yang sudah lewat, jam yang membuat perawatan selesai setelah salon tutup (18.00), serta hari Minggu.
5. Kode booking unik dan cek status di Beranda.
6. Data booking: ringkasan statistik, urut jadwal terdekat, pencarian, ubah status (dengan cek bentrok saat mengaktifkan kembali booking yang dibatalkan), dan hapus.
7. FAQ accordion dan notifikasi toast.

## Struktur kode
- `data.js` — data layanan, stylist, dan jam operasional.
- `app.js` — logika aplikasi; setiap halaman punya fungsi sendiri di objek `pages` yang dipanggil berdasarkan atribut `data-page` pada `<body>`.
- `style.css` — tampilan dan responsif.

## Batasan
Data tersimpan di LocalStorage browser masing-masing, sehingga tidak tersinkron antarperangkat dan halaman Data Booking belum memakai login.
