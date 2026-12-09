# Whoos Connect

## GitHub Pages (versi statis)

Whoosh Connect dapat dipublikasikan sebagai situs statis dari direktori root repository. Tidak diperlukan build, Node.js saat runtime, Neon, Render, atau environment variable. Aktifkan GitHub Pages pada branch publikasi dan folder `/ (root)`; halaman utama adalah `index.html`. Script frontend memakai path relatif agar tetap berjalan pada URL project Pages yang memiliki base path repository.

Versi ini mempertahankan pencarian lokal Cawang–Halim, detail dan peta rute. Peta membutuhkan koneksi internet untuk memuat Leaflet dari CDN dan tile OpenStreetMap; penggunaan layanan publik tetap mengikuti kebijakan dan atribusinya. Login hanya menyimpan nama/email dalam `localStorage` browser, bukan autentikasi akun dan tidak melindungi data privat. Lookup rute provider yang memerlukan backend dinonaktifkan; hasil data lokal yang sudah dicatat tidak berubah.

Sebelum publikasi, pastikan `.env` dan `usage.json` tidak pernah ditambahkan ke commit (`git check-ignore -v .env usage.json` dan pastikan `git ls-files .env usage.json` tidak menghasilkan apa pun). Situs publik dapat diakses siapa saja. Jika source repository tetap private, pastikan plan akun/org mengizinkan penggunaan Pages dari repo private; visibilitas situs Pages private memerlukan GitHub Enterprise Cloud. Bila plan saat ini tidak mendukungnya, opsi tanpa biaya adalah memakai repository publik. Jangan menaruh data pribadi atau rahasia di dalam berkas situs. Lihat [dokumentasi visibilitas GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/changing-the-visibility-of-your-github-pages-site).

Catatan: pembahasan OSRM, jadwal KCIC, Transit Connection Assistant, dan layanan Node.js di bagian bawah adalah dokumentasi varian backend/legacy; fitur tersebut tidak dimuat atau tersedia pada versi GitHub Pages statis.

Whoosh Connect menyiapkan pencarian menuju Stasiun Halim, Karawang, Padalarang, dan Tegalluar Summarecon. Data alternatif penelitian yang aktif saat ini hanya mencakup Halte Cawang Sentral 1 → Stasiun Whoosh Halim; pilihan stasiun lain tidak berarti data rute tersedia. Backend juga menyediakan estimasi rute berkendara OSRM, bukan rute kendaraan aktual atau itinerary transit. Peta memakai OpenStreetMap dan geocoding memakai Nominatim. Perhitungan itinerary angkutan umum otomatis belum diaktifkan karena feed GTFS/jadwal transit gratis yang tervalidasi untuk koridor terkait belum tersedia di proyek. Pencarian lokasi OpenStreetMap bukan jadwal atau itinerary transit terverifikasi. Form jadwal memanggil pencarian baca-saja dari sistem tiket web KCIC untuk tanggal/rute yang dipilih dan menampilkan jadwal, tarif kelas, serta status ketersediaan kelas yang diberikan sistem tiket KCIC saat pencarian. Pemeriksaan dapat diperbarui manual atau otomatis tiap 60 detik saat halaman aktif. Status menggunakan flag ketersediaan kelas yang dikirim sistem KCIC; kolom jumlah kursi tidak disediakan oleh respons. Sistem tidak memberikan jumlah kursi pasti, jadi aplikasi tidak menebak angka; status dapat berubah dan konfirmasi/pemesanan akhir tetap melalui portal tiket. Karena endpoint tersebut bukan API integrasi publik yang didokumentasikan KCIC, integrasi ini bergantung pada ketersediaan endpoint web KCIC. Tidak ada Google Maps Routes API atau API berbayar yang diperlukan untuk rute jalan.

Transit Connection Assistant menyusun kaki jalan OSRM dari asal ke stasiun naik dan dari stasiun turun ke tujuan akhir, dengan tautan resmi jadwal/tiket Whoosh di tengahnya. Pemesanan Gojek/Grab dilanjutkan manual di layanan masing-masing; aplikasi tidak menampilkan tarif atau ETA ojek buatan.

Biaya yang dihitung pada Transit Connection Assistant adalah **Total Biaya Transportasi Menuju Stasiun KCIC Halim**. Biaya ini hanya mencakup transportasi akses menuju Halim; harga tiket Whoosh tidak termasuk. Estimasi biaya akses pengguna ditandai belum terverifikasi. Tarif Whoosh yang tampil pada pilihan jadwal hanya referensi tiket KCIC dan tidak masuk ke total biaya, matriks, normalisasi, atau peringkat SAW. Empat kriteria SAW adalah biaya (cost), total waktu pintu-ke-pintu (cost), aksesibilitas (benefit), dan kenyamanan (benefit). Bobot tidak diisi otomatis; peringkat menunggu bobot dari lima responden nyata dan data seluruh kriteria yang lengkap serta terverifikasi.

Panel penelitian memakai data tetap Halte Cawang Sentral 1 → Stasiun Kereta Cepat Whoosh Halim untuk A1–A3: LRT Jabodebek, TransJakarta Bus 10 → Bus 7W, dan GoRide. A1 mencatat jarak 4,31 km dan tarif segmen LRT Rp7.100; durasi kereta belum terverifikasi. A2 mencatat total 2,90 km dengan empat komponen; lokasi halte dan operasi transfer masih perlu verifikasi. A3 mencatat tarif penawaran Gojek secara terpisah dari estimasi Google Maps 7 menit/3,50 km, yang bukan waktu atau jarak aktual GoRide. Stasiun tujuan lain dapat dipilih, tetapi data rute belum tersedia sampai sumbernya dikumpulkan. Data penelitian dan pencarian umum tetap terpisah. SAW penelitian utama dihitung manual di Excel; aplikasi tidak mengklaim hasil Excel atau hasil observasi.

## Perbandingan dari Stasiun Halim

Tab **Dari Stasiun Halim** menambahkan tiga slot alternatif untuk satu tujuan akhir bersama. Asal dikunci ke Stasiun Halim. Pencarian hanya menampilkan rute jalan yang benar-benar dikembalikan Nominatim/OSRM; itinerary transit otomatis belum tersedia karena feed gratis terverifikasi belum disiapkan. Pengguna juga dapat mencatat alternatif hasil observasi secara manual. Data slot disimpan di `localStorage` browser per tujuan.

Setiap alternatif memisahkan urutan moda/titik perpindahan dari metrik dan bukti tiap nilai. Pilihan data adalah resmi, observasi, simulasi, atau belum terverifikasi; sumber dan tanggal wajib dicantumkan. Klasifikasi bukti merupakan catatan pengguna, bukan verifikasi otomatis. Nilai kosong tetap “Belum tersedia”. Estimasi OSRM/provider bukan data resmi, ETA transit, atau otomatis layak untuk SAW.

SAW pada tab ini menggunakan empat kriteria: biaya (cost), total waktu perjalanan (cost), aksesibilitas (benefit 0–5), dan kenyamanan (benefit 0–5). Total waktu merupakan jumlah perjalanan utama, tunggu, perpindahan, dan berjalan kaki tanpa mengisi komponen kosong sebagai nol. Bobot tidak memiliki nilai awal dan hanya boleh dimasukkan setelah hasil kuesioner lima responden nyata tersedia, disertai sumber rekap dan tanggal. Matriks normalisasi dan ranking hanya dihitung jika bobot berjumlah 100%, bukti bobot valid, dan data ketiga alternatif lengkap dengan sumber serta tanggal. Normalisasi menggunakan minimum/nilai untuk cost dan nilai/maksimum untuk benefit; cost nol dan maksimum benefit nol memblokir perhitungan.

Tab **Dari Stasiun Halim** tetap merupakan fitur perjalanan arah sebaliknya dan terpisah dari perbandingan penelitian Cawang Sentral 1 → Halim. Fitur SAW yang sudah ada dipertahankan, tetapi bukan pengganti perhitungan manual Excel. Jangan tampilkan peringkat sebelum alternatif dan nilai wajib lengkap serta terverifikasi; bobot penelitian harus berasal dari lima responden nyata.

## Menjalankan backend Node.js

Persyaratan: Node.js 20 atau lebih baru dan server PostgreSQL.

1. Pasang dependensi dengan `npm ci`.
2. Atur `DATABASE_URL`, `DATABASE_SSL`, dan `WHOOS_OWNER_PIN` di environment lokal. Jangan menimpa `.env` yang sudah ada; jangan commit `.env` atau kredensial.
3. `npm run db:migrate` adalah langkah manual untuk menyiapkan skema, bukan bagian dari startup. Tinjau `schema.sql` dan pastikan target database benar sebelum menjalankannya; startup server tidak membuat atau mengubah skema.
4. Jalankan `npm start`, lalu buka `http://localhost:4173` atau port dari `PORT`.
5. Jalankan tes lokal dengan `npm test`.

`npm run db:import-usage` adalah perintah opsional untuk mengimpor catatan lama dari `usage.json`. Perintah ini menulis data nama/email yang sudah ada ke database, idempotent untuk file yang sama, dan tidak menghapus file sumber. Tinjau tujuan database dan kebijakan privasi sebelum menjalankannya; perintah tersebut tidak dijalankan otomatis oleh server.

Login tetap tanpa kata sandi. Sebelum mengirim formulir, pengguna diberi tahu bahwa nama, email, dan waktu masuk dicatat untuk statistik penggunaan. Email tidak ditampilkan dalam statistik pemilik.

## Deployment Render

Buat **Web Service** dari direktori proyek ini, bukan Static Site saja, karena aplikasi memerlukan API backend. Build command: `npm ci`; start command: `npm start`; health check path: `/api/health`. Render menyediakan `PORT`; server bind ke `0.0.0.0`. Atur `DATABASE_URL`, `DATABASE_SSL`, dan `WHOOS_OWNER_PIN` pada environment service, bukan di repository. Pastikan tabel yang dipakai aplikasi sudah ada; startup tidak menjalankan migrasi. Jangan mengunggah `.env`, `usage.json`, atau data database sebagai aset publik.

Free Web Service dapat berhenti sementara saat idle, dan filesystem lokalnya tidak persisten. Karena itu, catatan login hanya permanen jika PostgreSQL yang dipilih mempertahankan datanya. Periksa masa simpan/limit provider sebelum memilih database gratis; layanan PostgreSQL gratis Render yang saat ini didokumentasikan mempunyai batas kedaluwarsa. Lihat [Render Free](https://render.com/docs/free) dan [Render Web Services](https://render.com/docs/web-services).

Layanan publik OSM dan OSRM bersifat best-effort, bukan SLA produksi. Pencarian geocoding hanya dipanggil saat pengguna mengirim form, dengan jeda minimum satu detik per proses. Untuk penggunaan publik berskala besar, patuhi atribusi dan kebijakan tiap layanan.

## Backend PowerShell lama

`server-osm.ps1` dipertahankan sebagai implementasi lama/local fallback dan tidak dihapus. Gunakan satu backend saja pada satu port. Endpoint Node.js menjaga kontrak frontend yang sama, tetapi pengujian layanan eksternal tetap bergantung pada ketersediaan Nominatim, OSRM, dan sistem tiket web KCIC.

Jalankan uji SAW dengan `node --test .\tests\route-saw.test.js`. Fixture di dalam tes bersifat sintetis dan tidak digunakan sebagai data perjalanan aplikasi.

## Login dan rekap penggunaan

Pengguna masuk dengan nama dan email, tanpa kata sandi atau verifikasi identitas. Menu profil menampilkan data sesi aktif dan menyediakan tombol keluar; sesi browser dihapus saat keluar. Backend Node mencatat identitas pada `users` dan waktu masuk pada `login_events` di PostgreSQL setelah pemberitahuan privasi ditampilkan. Statistik pemilik dilindungi `WHOOS_OWNER_PIN` dan hanya mengembalikan jumlah nama unik serta aktivitas per menit, bukan alamat email.

Backend PowerShell lama tetap menggunakan `usage.json` untuk catatan lokalnya. File tersebut tidak disajikan melalui HTTP dan diabaikan Git. Impor ke PostgreSQL hanya dilakukan secara manual dengan `npm run db:import-usage`; email yang tidak tersedia pada catatan lama tetap kosong.
