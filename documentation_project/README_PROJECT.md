# Dokumentasi Proyek Whoos Connect

## Ringkasan

Whoos Connect adalah prototipe web untuk membantu pengguna merencanakan perjalanan menuju empat stasiun Whoosh: Halim, Karawang, Padalarang, dan Tegalluar Summarecon. Aplikasi menyediakan pencarian rute jalan, perbandingan jarak dan durasi berkendara ke stasiun, tautan pencarian transit, pencarian jadwal tiket KCIC, serta penyusun perjalanan dengan akses sebelum dan sesudah perjalanan Whoosh.

Dokumentasi ini dibuat dari pemeriksaan berkas proyek yang tersedia. Fitur yang hanya diperiksa melalui kode dibedakan dari fitur yang benar-benar diuji; lihat [FEATURE_STATUS.md](./FEATURE_STATUS.md), [TESTING_REPORT.md](./TESTING_REPORT.md), dan catatan akademik terpisah di [RESEARCH_AND_EVALUATION.md](./RESEARCH_AND_EVALUATION.md).

## Struktur proyek yang diperiksa

| Berkas | Peran |
|---|---|
| `index.html` | Antarmuka, formulir, tampilan peta, dan gaya aplikasi. |
| `app.js` | Logika antarmuka, permintaan API, penyajian rute, jadwal, dan perbandingan data. |
| `server-osm.ps1` | Server HTTP lokal, endpoint API, geocoding, dan integrasi layanan eksternal. |
| `whoosh_connect_data_rute_resmi.js` | Empat koridor referensi menuju Halim, katalog lima kelompok data, kriteria SAW, metrik evaluasi, risiko, dan sumber yang dicantumkan. |
| `README.md` | Petunjuk proyek yang tersedia sebelum dokumentasi ini. |
| `usage.json` | Catatan sesi penggunaan lokal; dapat berisi data pribadi dan tidak disalin ke dokumentasi. |
| `.env`, `.env.example` | Konfigurasi lokal. Nilai rahasia `.env` tidak diperiksa atau dicantumkan. |
| `.gitignore` | Mengabaikan `.env`, `node_modules/`, dan `usage.json`. |

Folder `documentation_project/` berisi dokumentasi penelitian yang dibuat dalam pekerjaan ini.

## Teknologi dan dependensi

- Antarmuka HTML, CSS, dan JavaScript tanpa bundler yang tampak pada berkas proyek.
- Server lokal berbasis `HttpListener` dalam Windows PowerShell.
- Leaflet untuk peta; tile OpenStreetMap.
- Nominatim untuk geocoding alamat dan OSRM untuk rute/jarak jalan.
- Belum ada mesin itinerary angkutan umum otomatis. Feed GTFS/jadwal transit gratis yang tervalidasi untuk koridor terkait belum tersedia; aplikasi memberi penjelasan keterbatasan dan tautan pencarian lokasi OpenStreetMap.
- Portal dan endpoint web tiket KCIC untuk pencarian jadwal serta status kelas.
- Pustaka Leaflet dan font eksternal dimuat melalui internet.

Layanan publik tersebut bergantung pada koneksi internet dan kebijakan/availabilitas penyedia. Proyek tidak menyertakan pengujian otomatis atau manifest paket pada berkas yang diperiksa.

## Cara menjalankan

1. Pastikan Windows PowerShell tersedia dan perangkat terhubung ke internet.
2. Dari direktori root proyek (`whoos-connect`), pastikan berkas `.env` lokal tersedia dan isi `WHOOS_OWNER_PIN` dengan PIN khusus pemilik. Jangan membagikan atau memasukkan nilai rahasia ke dokumentasi maupun repositori.
3. Secara opsional, atur `PORT` bila port bawaan `4173` tidak tersedia.
4. Tidak diperlukan API key untuk peta, geocoding, atau rute jalan. Transit otomatis belum tersedia sampai feed gratis yang tervalidasi ditambahkan.
5. Jalankan:

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\server-osm.ps1
   ```

6. Buka `http://localhost:4173` (atau port yang dipilih).

Tidak ada proses build atau instalasi dependency lokal yang tertera pada struktur proyek yang diperiksa. Peta, font, geocoding, routing, dan integrasi eksternal tetap memerlukan internet.

## Alur aplikasi

1. Pengguna memasukkan nama dan email. Server mencatat sesi ke `usage.json`; sesi tampilan disimpan di `sessionStorage` browser.
2. Pengguna dapat mencari alternatif berkendara ke salah satu dari empat stasiun, meminta lokasi GPS, atau membandingkan semua stasiun.
3. Pengguna dapat membuka pencarian lokasi OpenStreetMap untuk meninjau halte/stasiun. Pencarian ini tidak dianggap sebagai jadwal atau itinerary transit terverifikasi.
4. Form jadwal mengirim stasiun dan tanggal ke server, yang meminta data dari sistem tiket web KCIC.
5. Panel penelitian membandingkan A1–A3 dari Halte Cawang Sentral 1 menuju Stasiun Kereta Cepat Whoosh Halim. Pencarian umum dan GPS tetap menerima lokasi pengguna tanpa mengubah titik data penelitian.
6. Rekomendasi SAW menunggu bobot dari kuesioner lima responden, minimal tiga rute seasal, dan empat kriteria lengkap serta terverifikasi. Matriks, normalisasi, dan detail akademik disimpan dalam dokumentasi riset.
7. Evaluasi dan risiko dijelaskan terpisah di `RESEARCH_AND_EVALUATION.md`; keduanya bukan konten halaman pengguna.

Perbandingan penelitian statis memakai asal Halte Cawang Sentral 1 dan tujuan Stasiun Kereta Cepat Whoosh Halim untuk semua alternatif. Rute 7W tercantum pada daftar TransJakarta; halte tepat dari titik asal dan operasi aktual masih perlu verifikasi. Tarif LRT Rp7.100 dan TransJakarta ditampilkan terpisah sebagai tarif operator; waktu/jarak jalan kaki serta waktu tunggu belum tersedia. Tarif/waktu/jarak A3 tidak diisi sebelum tersedia bukti quote atau observasi. Total durasi pintu-ke-pintu tidak ditampilkan jika komponennya belum lengkap; SAW penelitian utama dilakukan manual di Excel.

## Data dan basis penyimpanan

Tidak ditemukan database relasional atau skema SQL. Data rute dan katalog bersifat statis di `whoosh_connect_data_rute_resmi.js`; hasil rute jalan dinamis berasal dari OSRM. Itinerary transit otomatis belum tersedia karena feed gratis terverifikasi belum disiapkan. Lima kelompok yang dicatat adalah tarif, jaringan/stasiun, rute, jam operasional, dan interval keberangkatan. Tiap entri katalog menyatakan nilai, satuan, sumber, tanggal pengambilan, lokasi, metode, keterbatasan, dan status verifikasi. Nilai yang belum ditemukan tetap `null`/belum tersedia.

## Endpoint lokal yang terlihat pada kode

| Metode dan path | Fungsi |
|---|---|
| `GET /api/health` | Informasi status dasar server dan penyedia peta/rute. |
| `POST /api/login` | Validasi nama/email dan pencatatan sesi. |
| `POST /api/owner/usage` | Rekap penggunaan setelah PIN pemilik diperiksa. |
| `POST /api/routes` | Rute kendaraan OSRM; transit otomatis belum tersedia. |
| `POST /api/compare` | Perbandingan berkendara ke empat stasiun. |
| `POST /api/journey` | Rute jalan awal dan akhir untuk Transit Connection Assistant. |
| `POST /api/whoosh-schedules` | Pencarian jadwal dan data tiket KCIC untuk tanggal yang diizinkan. |

## Cakupan dan batas penggunaan

Ini adalah prototipe, bukan jaminan navigasi, tarif, kapasitas kursi, atau waktu tiba. Rute OSRM adalah estimasi berkendara, bukan jarak jalan kaki, ETA kendaraan sewaan, atau kondisi lalu lintas langsung. **Biaya akses menuju Stasiun Kereta Cepat Whoosh Halim** tidak termasuk tiket Whoosh. TransJakarta 7W tercantum sebagai Cawang–Stasiun Kereta Cepat Halim pada daftar resmi yang diperiksa 5 Desember 2026; halte dan operasi aktual tetap perlu verifikasi. Tarif LRT Cawang–Halim Rp7.100 dan tarif TransJakarta tersedia di halaman operator. Tarif transportasi online belum tersedia tanpa bukti quote/observasi. Data waktu tunggu, jalan kaki, dan aksesibilitas belum lengkap. SAW utama penelitian dihitung manual di Excel; aplikasi tidak mengklaim hasil Excel atau hasil observasi.
