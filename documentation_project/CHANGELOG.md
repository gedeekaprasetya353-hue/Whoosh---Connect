# Riwayat Perubahan yang Dapat Dibuktikan

## Batas bukti

Folder proyek yang diperiksa tidak memiliki direktori `.git`; karena itu tidak ada commit, tanggal perubahan, atau urutan pengerjaan yang dapat dipastikan dari riwayat versi. Tidak ada catatan perubahan formal lain pada berkas yang diperiksa. Dokumen ini **bukan** rekonstruksi kronologi dan tidak mengklaim kapan fitur dibuat.

## Snapshot kode yang diperiksa

Pada snapshot proyek yang diaudit, kode memuat hal-hal berikut:

- Antarmuka pencarian rute ke empat stasiun Whoosh, peta, serta perbandingan jarak dan durasi berkendara.
- Integrasi geocoding Nominatim, routing OSRM, dan integrasi Google Maps Routes API yang bersifat opsional.
- Pencarian jadwal/status tiket melalui sistem web KCIC dan tautan ke portal tiket.
- Transit Connection Assistant, estimasi anggaran, dan Connection Score.
- Kartu data statis untuk tiga alternatif antarmoda A1–A3 beserta sumber yang dicantumkan.
- Login berbasis nama/email, pencatatan sesi lokal, dan rekap pemilik dengan PIN.

Pada snapshot audit awal, berkas `whoosh_connect_data_rute_resmi.js` menyatakan `updatedAt: "2026-11-15"`. Revisi data Kramat Jati mencatat pemeriksaan terbaru pada `2026-11-17`. Tanggal tersebut adalah tanggal data diperiksa, bukan bukti tanggal seluruh fitur dibuat atau diubah.

## Revisi lanjutan Whoosh Connect

- Mengganti perbandingan utama menjadi tiga kandidat perjalanan Kramat Jati–Halim, dengan status verifikasi per segmen, tarif LRT Cawang–Halim sebagai komponen saja, dan SAW tetap ditahan.
- Meminta alamat/pin spesifik di Kecamatan Kramat Jati serta menolak label kecamatan saja agar geocoding tidak memakai titik pusat wilayah.
- Menambahkan sumber dan tanggal verifikasi TransJakarta 7W dan tarif LRT; tarif feeder, tarif 7W, dan penawaran taksi tetap ditandai belum tersedia.
- Menyusun ulang UI mobile agar kartu kandidat tampil sebelum peta dan rekomendasi serta tidak memicu overflow horizontal.
- Mengarahkan kartu koridor referensi A1–A4 menuju Halim dan membedakan titik asalnya; rute dengan asal berbeda tidak diperingkatkan bersama.
- Memperbarui rincian transit dinamis untuk menampilkan biaya akses yang belum tersedia, durasi dan jarak berjalan sebagai estimasi provider, waktu tunggu/aksesibilitas tetap kosong, serta tautan sumber.
- Memindahkan skenario akademik, matriks/metodologi SAW, indikator evaluasi, dan register risiko dari beranda ke `RESEARCH_AND_EVALUATION.md`; data serta perhitungannya tetap dipertahankan.
- Menyederhanakan panel SAW di beranda menjadi ringkasan rekomendasi, tanpa menampilkan laporan evaluasi atau tabel akademik.
- Revisi sebelumnya sempat memakai nama Kecamatan Kramat Jati sebagai lokasi awal; versi saat ini meminta alamat/pin spesifik atau GPS agar geocoding tidak memakai titik pusat wilayah.
- Menghitung `total_access_transport_cost` hanya untuk akses menuju Stasiun KCIC Halim. Harga tiket Whoosh tetap sebagai referensi jadwal/tiket saja dan tidak dipakai pada biaya atau SAW.
- Menyelaraskan dokumentasi arah rute, status tarif, keterbatasan, dan data yang belum terverifikasi.
- Database SQL tidak ditambahkan; data penelitian tetap dalam katalog JavaScript runtime sesuai batasan mempertahankan struktur aplikasi.

## Perbaikan alternatif penelitian Cawang (3 Desember 2026)

- Melengkapi ruas A3 untuk memenuhi bentuk data yang digunakan renderer kartu, sehingga kesalahan JavaScript saat pemuatan awal tidak lagi terjadi.
- Menampilkan transportasi online sebagai satu pilihan moda dengan dua opsi terpisah (motor atau mobil), bukan sebagai perjalanan berurutan.
- Memverifikasi render lokal: tiga kartu penelitian tampil, termasuk dua opsi A3; asumsi tetap diberi label estimasi dan data yang tidak tersedia tidak diberi nilai rekaan.
- Menambahkan pemeriksaan kontrak `legs` pada tes alternatif penelitian. Satu tes SAW lama masih gagal pada kasus semua nilai benefit nol; tidak diubah karena tidak terkait perbaikan ini.

## Backend Node.js/PostgreSQL untuk deployment

- Menambahkan Express backend yang mempertahankan sembilan endpoint API, menyajikan aset melalui allowlist, membaca `PORT`, dan bind ke `0.0.0.0`.
- Menambahkan skema PostgreSQL idempotent untuk `users` dan `login_events`; tidak membuat `usage_events` karena kode yang ada hanya mencatat login dan statistiknya dapat dihitung dari login tersebut.
- Menambahkan impor legacy `usage.json` yang hanya dijalankan secara eksplisit, idempotent, dan tidak mengisi email yang tidak tersedia.
- Memperjelas pemberitahuan pencatatan nama/email/waktu masuk, menyiapkan `.env.example` tanpa nilai kredensial, dan mengabaikan variasi `.env`.
- Menambahkan tes API/DB berbasis pool dan provider tiruan. 27/27 tes lulus; koneksi PostgreSQL nyata dan provider eksternal belum dapat diuji pada lingkungan ini.
- Memperbaiki edge case SAW: seluruh nilai benefit nol kini dinormalisasi ke nol agar tidak memperoleh nilai benefit penuh.
