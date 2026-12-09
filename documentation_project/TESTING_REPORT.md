# Laporan Pengujian

## Koordinat penelitian Google Maps dan uji OSRM nyata (6 Desember 2026)

### Konfigurasi

`research-location-config.js` kini memakai koordinat yang diberikan dan diverifikasi pengguna:

| Titik | Latitude | Longitude | Kota |
|---|---:|---:|---|
| Halte Cawang Sentral 1 | -6.243972 | 106.868361 | Jakarta Timur |
| Stasiun Kereta Cepat Whoosh Halim | -6.246111 | 106.884194 | Jakarta Timur |

Status disimpan sebagai `verified`; sumber dicatat sebagai Google Maps (verifikasi oleh pengguna), URL Google Maps mengarah ke pasangan titik, tanggal verifikasi `2026-12-06`. Di konfigurasi objek mengikuti format `latitude`, `longitude`. Server menyusun URL OSRM dalam urutan wajib `longitude,latitude` untuk setiap titik. Permintaan penelitian menggunakan kedua koordinat eksplisit, sehingga tidak melakukan geocoding nama melalui Nominatim. Pencarian umum manual/GPS tetap dinamis.

### File yang diubah

- `research-location-config.js`: koordinat, kota, status, sumber, URL, dan tanggal verifikasi.
- `tests/backend.test.js`: assert nilai konfigurasi dan nama sumber; tes endpoint `/api/routes` kini memastikan kedua koordinat penelitian dikirim ke URL OSRM dengan urutan longitude,latitude dan tidak memanggil Nominatim.
- `USER_TESTING_GUIDE.md`: nilai koordinat dan status uji paling baru.
- `documentation_project/TESTING_REPORT.md`: laporan hasil uji ini.

Backend `server.js` dan frontend `app.js` tidak perlu diubah: keduanya sudah menerima koordinat eksplisit, memvalidasi konfigurasi penelitian, meneruskan koordinat ke OSRM, dan tidak menampilkan rute kendaraan ketika API gagal.

### Hasil pengujian

| Pemeriksaan | Hasil | Jenis bukti |
|---|---|---|
| Validasi berkas konfigurasi di VM JavaScript | Lulus; kedua koordinat, kota, sumber, status, dan tanggal terverifikasi | Lokal. |
| Sintaks JavaScript proyek | **12/12 lulus** | `node --check`. |
| `npm.cmd test` | **37/37 lulus, 0 gagal** | Tes otomatis. Pengujian kegagalan dan kontrak API memakai mock. |
| OSRM publik dengan pasangan titik penelitian | **HTTP berhasil, `code: Ok`, 1 rute** | Permintaan eksternal nyata ke OSRM. Respons: jarak **3.260,8 m**, durasi **235,7 detik**. Ini rute jalan OSRM, bukan kondisi lalu lintas live, bukan waktu angkutan umum, dan bukan hasil observasi perjalanan. |
| Endpoint Node `/api/routes` dengan OSRM nyata | **HTTP 200**, 1 rute | Server Express sementara lokal meneruskan koordinat nyata ke layanan OSRM. Respons: `3.2608 km`, `235.7 s`, `mode: DRIVE`. Tidak menjalankan geocoding Nominatim. |
| Tombol **Cari alternatif** di browser | **Berhasil, HTTP 200 dari `/api/routes`**, 1 rute kendaraan muncul | Browser lokal `127.0.0.1:4176`, backend Node sementara dan OSRM nyata. Body request berisi asal `(-6.243972, 106.868361)` dan tujuan `(-6.246111, 106.884194)`. Kartu penelitian A1, A2, A3 tetap tampil; angkutan umum tetap berlabel belum tersedia. |
| Tombol **Bandingkan** di browser | **Berhasil, HTTP 200 dari `/api/compare`**, 4 stasiun dibandingkan | Uji nyata OSRM melalui backend lokal. Body perbandingan memakai koordinat asal penelitian secara eksplisit; tiga kartu A1–A3 tetap tampil terpisah. |
| Kegagalan `/api/routes` pada UI | Pesan error terlihat, rute kendaraan tidak ditampilkan; A1–A3 tetap tampil | Uji browser dengan respons 502 yang diintersep (mock), terpisah dari tes OSRM nyata. |
| Kegagalan provider pada backend | Ditangani oleh tes yang lulus | Tes otomatis mensimulasikan kegagalan upstream; bukan kegagalan OSRM live. |

Browser test menggunakan akun uji lokal `example.invalid` dan pool memori sementara; tidak membuat data login permanen atau responden. Server uji sementara dihentikan setelah pengujian.

### Error dan langkah menjalankan ulang

Halaman yang sebelumnya berjalan di `localhost:4173` masih memuat backend PowerShell lama. Browser mencatat `GET /research-location-config.js` gagal 404 dan browser menolak MIME `application/json`, sehingga halaman itu belum dapat memuat koordinat terbaru. Proses tersebut tidak dihentikan atau direstart dalam pengujian ini. Pengujian end-to-end dilakukan pada server Node sementara port `4176`, yang melayani berkas terbaru.

Untuk memakai Node backend terbaru, di terminal proyek hentikan proses lama dengan `Ctrl+C`, pastikan `.env` telah berisi `DATABASE_URL` yang diperlukan, lalu jalankan:

```powershell
npm.cmd start
```

Server membaca `PORT` dari environment (default 4173), dan koordinat publik dimuat ulang ketika halaman meminta berkas konfigurasi; setelah backend dimulai, lakukan hard refresh browser dan pastikan `GET /research-location-config.js` berstatus 200. Jika ingin tetap memakai backend PowerShell, hentikan proses di terminalnya dengan `Ctrl+C` dan mulai ulang `server-osm.ps1`; pastikan script versi terbaru dijalankan dan verifikasi endpoint konfigurasi sebelum menguji UI.

---

## Perbaikan geocoding dan koordinat penelitian (5 Desember 2026)

### Diagnosis

Penyebab HTTP 502 sebelumnya adalah hasil Nominatim kosong diperlakukan sebagai exception biasa. Handler `/api/routes` lalu memakai status default `error.status || 502`, sehingga “tidak menemukan tempat” salah diklasifikasikan sebagai kegagalan upstream. Endpoint hanya menggeocode asal; tujuan stasiun sebelumnya memakai koordinat stasiun yang tertanam di backend.

Perilaku sekarang dibedakan:

- Nominatim merespons normal tetapi tidak menemukan lokasi: **HTTP 422**, dengan instruksi memeriksa nama atau memakai koordinat yang sudah diverifikasi.
- Provider Nominatim/OSRM tidak dapat dihubungi atau memberikan error HTTP: **HTTP 502**; timeout: **HTTP 504**.
- Koordinat input kosong, bukan angka, atau di luar rentang lintang/bujur: **HTTP 400**.
- OSRM menjawab `NoRoute`/`NoSegment`: **HTTP 422**. Bentuk respons OSRM yang tidak valid/tidak lengkap ditolak; tidak diubah menjadi rute.

### Berkas yang diperbarui

- `server.js`: validasi koordinat asal/tujuan; dukungan koordinat langsung pada `/api/routes` dan asal pada `/api/compare`; klasifikasi error Nominatim/OSRM; validasi isi rute sebelum dikirim.
- `server-osm.ps1`: perilaku sepadan untuk geocoding, koordinat asal/tujuan, klasifikasi error, dan penyajian berkas konfigurasi.
- `app.js`: tombol skenario hanya memakai koordinat penelitian jika konfigurasi lengkap dan berstatus terverifikasi; mengirim penanda skenario agar backend juga menolak permintaan penelitian tanpa koordinat; status error lebih jelas.
- `index.html`: memuat berkas konfigurasi titik penelitian.
- `research-location-config.js`: konfigurasi titik tetap dengan koordinat `null` dan verifikasi `unverified`; tidak ada koordinat tebakan.
- `tests/backend.test.js`: tes kontrak koordinat, empty result, kegagalan geocoding, input koordinat tidak valid, respons OSRM invalid/no-route, endpoint perbandingan, serta konfigurasi publik.
- `USER_TESTING_GUIDE.md`: langkah mengisi koordinat setelah verifikasi dan batasan uji prototype.
- `documentation_project/TESTING_REPORT.md`: diagnosis, perubahan, dan hasil tes terbaru.

### Cara mengisi koordinat penelitian

Edit `research-location-config.js` hanya setelah asal **Halte Cawang Sentral 1** dan tujuan **Stasiun Kereta Cepat Whoosh Halim** diverifikasi pada peta:

1. Isi `origin.latitude/longitude` dan `destination.latitude/longitude` sebagai angka desimal.
2. Pastikan nama kedua titik tetap sama dengan nama penelitian.
3. Isi `verification.sourceName`, `sourceUrl`, dan `verifiedAt` (`YYYY-MM-DD`).
4. Ubah `verification.status` ke `"verified"` hanya jika bukti peta benar-benar mengonfirmasi kedua titik.

Status/koordinat awal tetap kosong. Selama konfigurasi belum lengkap, tombol skenario menampilkan penjelasan dan tidak mengirim rute atau perbandingan titik penelitian yang ambigu. Pencarian umum manual/GPS tetap tersedia. OSRM hanya mengembalikan rute jalan kendaraan, bukan operasional LRT atau TransJakarta.

### Hasil pengujian

| Pemeriksaan | Hasil | Jenis bukti |
|---|---|---|
| `npm.cmd test` | **37/37 lulus** | Tes otomatis. Tes API/provider memakai mock; bukan keberhasilan layanan eksternal. |
| Sintaks seluruh JavaScript di luar `node_modules` | **12/12 lulus** | Pemeriksaan `node --check`. |
| Parser `server-osm.ps1` | Lulus | Parsing saja, tidak menjalankan semua cabang layanan. |
| `/api/routes` dengan koordinat valid asal/tujuan | Lulus, 200 | Mock OSRM dengan koordinat format-uji sintetis; membuktikan kontrak/validasi saja, bukan koordinat penelitian atau rute nyata. |
| `/api/routes` ketika geocoder mengembalikan `[]` | Lulus, 422 | Mock Nominatim. |
| `/api/routes` ketika fetch geocoder gagal | Lulus, 502 | Mock kegagalan jaringan. |
| Input koordinat rusak | Lulus, 400 | Ditolak sebelum memanggil provider. |
| Penanda skenario penelitian tanpa kedua koordinat untuk `/api/routes` | Lulus, 400 | Backend menolak permintaan sebelum memanggil provider; tes mencakup kasus ini. |
| Respons OSRM rute malformed / `NoRoute` | Lulus, masing-masing 502 / 422 | Mock OSRM; hasil tidak diteruskan ke frontend. |
| `/api/compare` memakai koordinat eksplisit | Lulus, 200 | Mock provider; koordinat diteruskan tanpa geocoding. |
| Payload skenario penelitian pada frontend | Lulus | Tes kontrak sumber frontend memastikan konfigurasi dimuat dan `researchScenario` dikirim; tes API memastikan backend menolak koordinat penelitian yang tidak lengkap. |
| Tombol pencarian dan perbandingan di browser | Lulus pada uji wiring UI sebelumnya; belum dijalankan ulang setelah penambahan flag backend | Uji sebelumnya mengintersep API dengan fixture sintetis: koordinat terkirim, satu kartu jalan dan empat kartu perbandingan tampil. **Bukan** bukti hasil OSRM/Nominatim nyata. |
| Tombol skenario dengan konfigurasi `unverified` | Lulus | Browser tidak mengirim request `/api/routes` maupun `/api/compare` (0 request); penjelasan konfigurasi tampil. |
| Query langsung Nominatim untuk nama asal persis | Layanan menjawab `[]` | Pemeriksaan eksternal nyata; tidak memperoleh koordinat. |
| `/api/routes` Node.js dengan nama asal persis, Nominatim nyata | **HTTP 422** dan pesan lokasi tidak ditemukan | Uji integrasi nyata; OSRM tidak dipanggil karena geocoding kosong. |
| `server-osm.ps1` sementara: konfigurasi dan nama asal persis | Berkas konfigurasi HTTP 200; `/api/routes` HTTP 422 | Server lokal sementara pada port alternatif; Nominatim nyata menjawab tanpa kecocokan. Proses dihentikan setelah pemeriksaan. |
| `server-osm.ps1` sementara: penanda skenario tanpa koordinat | Berkas konfigurasi HTTP 200; `/api/routes` dan `/api/compare` HTTP 400 | Uji API lokal di port 4175; backend menolak sebelum menghubungi provider. Proses sementara dihentikan setelah tes. |
| OSRM dengan koordinat penelitian terverifikasi | **Belum diuji** | Konfigurasi koordinat penelitian masih `null`; tidak ada rute nyata yang diklaim. |

Catatan lingkungan: proses lama di `localhost:4173` telah dimulai sebelum berkas konfigurasi ditambahkan dan saat dicek masih mengembalikan 404 untuk `/research-location-config.js`. Kode `server-osm.ps1` terbaru telah memuat route berkas tersebut dan diverifikasi pada server sementara; proses lama perlu direstart agar memuat perubahan. Proses yang sudah berjalan tidak dihentikan atau diganti.

---

## Validasi revisi kesiapan prototype sebelum perbaikan geocoding (5 Desember 2026)

| Pemeriksaan | Hasil | Ruang lingkup |
|---|---|---|
| `npm.cmd test` | Lulus, 31/31 | Tes endpoint/backend memakai database dan provider tiruan; bukan koneksi PostgreSQL nyata. |
| Pemeriksaan sintaks JavaScript | Lulus, 11/11 | Seluruh berkas JavaScript proyek di luar `node_modules`. |
| Parser PowerShell `server-osm.ps1` | Lulus | Tidak ditemukan kesalahan sintaks. |
| Login dan render awal di browser | Lulus dengan API mock lokal | Login memakai identitas sintetis; tidak mengirim atau menyimpan data ke database. |
| Kartu penelitian dan A3 | Lulus | Tiga kartu Cawang–Halim tampil; A3.1 motor dan A3.2 mobil terpisah dan nilainya tetap “Belum tersedia” tanpa quote/observasi. |
| SAW | Lulus sebagai gerbang | Empat kriteria tampil tanpa bobot bawaan; ranking tetap kosong menunggu kuesioner dan bukti. |
| Tampilan desktop dan mobile | Lulus, tanpa overflow horizontal | Panel penelitian dan tab Halim diuji pada viewport 1440 px dan 390 px; lebar dokumen sama dengan lebar viewport yang dirender browser. |
| Error runtime browser | Lulus | Tidak ada `pageerror` pada render ulang halaman melalui server UI mock. |

Tidak diuji terhadap PostgreSQL nyata, layanan eksternal, quote Gojek/Grab, jadwal langsung, atau operasi lapangan. Port server UI mock hanya untuk validasi lokal dan tidak melakukan deployment.

## Ringkasan

Pemeriksaan terdahulu dilakukan pada server lokal di port sementara `4174`. Pemeriksaan revisi tampilan dilakukan pada aplikasi yang berjalan di `localhost:4173`. Pengujian revisi Kramat Jati memeriksa UI desktop/mobile dan health endpoint; tidak meminta hasil transit live dari Google, KCIC, Nominatim, atau OSRM.

## Hasil pengujian

| Pemeriksaan | Hasil | Bukti/ruang lingkup |
|---|---|---|
| Parsing sintaks `server-osm.ps1` dengan parser PowerShell | Lulus | Parser tidak melaporkan kesalahan sintaks. |
| Membaca `usage.json` sebagai JSON | Lulus | JSON berhasil diparse dan properti `sessions` tersedia. Isi pribadi tidak disalin ke laporan. |
| Memeriksa arah dan jumlah koridor referensi (uji terdahulu) | Lulus | Sebelum revisi lokasi, browser merender empat kartu A1–A4 dan semuanya berakhir di Halim; bukan uji kartu kandidat Kramat Jati saat ini. |
| `GET /api/health` pada server lokal | Lulus | HTTP 200; provider peta OpenStreetMap dan rute OSRM, `transitAvailable: false`. |
| `GET /` pada server lokal | Lulus | HTTP 200 dan respons memuat halaman Whoos Connect. |
| `GET /app.js` pada server lokal | Lulus | HTTP 200 dan respons memuat fungsi logika rute yang diharapkan. |
| `POST /api/routes` dengan asal kosong, stasiun tidak valid, dan moda kosong | Lulus | Server menolak input dengan HTTP 400. Tidak memanggil OSRM/Google karena validasi gagal lebih dahulu. |
| Parsing ulang `server-osm.ps1` setelah penambahan jarak jalan kaki | Lulus | Parser PowerShell tidak melaporkan kesalahan sintaks. |
| Render halaman dan urutan tampilan | Lulus | Tujuan Halim dan kartu koridor referensi tampil; catatan revisi menambahkan kandidat Kramat Jati serta meminta alamat/pin spesifik, bukan titik pusat kecamatan. |
| Pemisahan konten akademik dari UI | Lulus | Judul indikator, risiko, skenario, matriks, dan kriteria tidak muncul pada teks halaman; catatan tersimpan di `RESEARCH_AND_EVALUATION.md`. |
| Status SAW setelah memuat halaman | Lulus | Tabel peringkat tersembunyi ketika belum ada tiga alternatif nyata yang terverifikasi. |
| Gerbang dan tabel SAW dengan data sintetis | Lulus | Tiga rute seasal terverifikasi menampilkan tiga peringkat. Nilai biaya/perpindahan nol dinormalisasi; data tidak disimpan sebagai data aplikasi. Data tidak terverifikasi ditahan dan tidak menampilkan ranking. |
| Total biaya akses vs harga tiket Whoosh | Lulus | Dengan estimasi akses sintetis Rp12.000 dan harga tiket sintetis Rp99.999, UI menampilkan total Rp12.000; label menyatakan tiket Whoosh tidak termasuk. Data uji tidak disimpan. |
| Panel rencana perjalanan setelah pemindahan SAW | Lulus | Biaya tetap dirender tanpa panel Connection Score/placeholder SAW pada kartu anggaran. |
| Pemeriksaan error JavaScript saat pemuatan halaman | Lulus | Playwright tidak menerima `pageerror`; pencarian, rute referensi, dan rekomendasi ter-render. |
| Respons HTTP aplikasi dan aset | Lulus | `GET /`, `/app.js`, dan `/whoosh_connect_data_rute_resmi.js` pada `localhost:4173` mengembalikan HTTP 200. |
| `node --check app.js` dan `node --check whoosh_connect_data_rute_resmi.js` | Tidak dapat dijalankan | Perintah `node` tidak tersedia (`not recognized`). Ini bukan hasil lulus/gagal sintaks JavaScript. |

## Validasi revisi Kramat Jati (17 November 2026)

| Pemeriksaan | Hasil | Bukti/ruang lingkup |
|---|---|---|
| Menampilkan kandidat penelitian dari Kramat Jati ke Halim | Lulus | Tepat tiga kartu A1–A3; arah tiap segmen menuju Stasiun KCIC Halim, status setiap segmen dan tautan sumber terlihat. |
| Total biaya transportasi lanjutan | Lulus | A1, A2, A3 total tetap “Belum dapat dihitung”; A2 hanya menampilkan Rp7.100 non-peak/peak sebagai segmen LRT Cawang–Halim. Tidak ada tarif Whoosh pada total. |
| Status rute serta data yang belum tersedia | Lulus | Feeder A1/A2, tarif 7W, waktu tunggu, durasi, jarak berjalan, aksesibilitas, dan quote taksi tidak diberi angka tanpa sumber. |
| Masukan asal berupa nama kecamatan saja | Lulus | Form menolak “Kecamatan Kramat Jati, Jakarta Timur” dan meminta alamat/pin spesifik atau GPS. |
| Status rekomendasi SAW saat data tidak lengkap | Lulus | Tabel peringkat tetap tersembunyi; tidak ada ranking dari data kosong. |
| Tampilan responsif Android 390 px | Lulus | Tiga kartu tersusun satu kolom; lebar dokumen tidak melampaui viewport; kontrol bobot tersembunyi. |
| Tampilan desktop 1440 px | Lulus | Tiga kartu tampil dan tidak ada overflow horizontal. |
| Render cabang estimasi A3 | Lulus (uji sintetis sementara) | Nilai uji 4,2 km/10 menit dari objek sintetis ditampilkan dengan label estimasi OSRM, sementara biaya tetap belum tersedia. Nilai tidak disimpan sebagai data rute. |
| Error JavaScript saat reload UI | Lulus | Playwright tidak menerima `pageerror`; aplikasi merender tiga kartu dan panel SAW. |
| `GET /api/health` | Lulus, dengan keterbatasan | HTTP 200; `transitAvailable: false`, `routeProvider: OSRM`, `mapProvider: OpenStreetMap`. Rute transit live tidak teruji/tersedia pada server ini. |

## Tidak diuji

- Login dan pencatatan sesi baru, PIN pemilik, serta rekap statistik.
- Ketersediaan feed transit gratis yang tervalidasi dan itinerary transit otomatis untuk asal Kramat Jati.
- Peta Leaflet, izin GPS, dan navigasi eksternal.
- Respons langsung layanan KCIC, Nominatim, dan OSRM.
- Kebenaran tarif operator, jadwal, status kursi, serta perhitungan skor/ranking secara akademik.
- Regresi penuh seluruh fitur lama. Tes Node bawaan untuk modul SAW empat kriteria tidak mencakup layanan eksternal atau seluruh aplikasi.

Pengujian browser mencakup render awal, pemisahan konten, gerbang SAW, validasi asal, dan tampilan responsif. Uji sintetik A3 hanya menguji render UI, bukan data nyata. Pengujian ini tidak membuktikan tarif atau operasi layanan eksternal. Fitur yang bergantung pada layanan tersebut tetap **diperiksa melalui kode**, bukan dinyatakan lulus uji operasional.

## Validasi fitur Halim → tujuan akhir

Uji berikut dijalankan terhadap berkas terbaru dan server lokal sementara pada port `4174`. Tidak ada pencarian tujuan live yang memanggil layanan eksternal.

| Pemeriksaan | Hasil | Bukti/ruang lingkup |
|---|---|---|
| `node --check` untuk `app.js`, `route-saw.js`, dan `halim-comparison.js` | Lulus | Ketiga berkas lolos pemeriksaan sintaks JavaScript. |
| Parser PowerShell untuk `server-osm.ps1` | Lulus | Tidak ditemukan kesalahan sintaks. |
| `node --test .\tests\route-saw.test.js` | Lulus | 5/5 tes; mencakup nilai manual sintetis, bobot 100%, bukti tidak valid, nilai nol, dan definisi durasi. |
| `GET /`, `/app.js`, `/route-saw.js`, dan `/halim-comparison.js` | Lulus | Seluruh respons HTTP 200 dari server lokal port `4174`. |
| `GET /api/health` | Lulus | HTTP 200; OpenStreetMap/OSRM tersedia, `transitAvailable: false`. |
| `POST /api/halim/routes` dengan tujuan kosong | Lulus | HTTP 400; validasi berhenti sebelum pencarian eksternal. |
| Render halaman perbandingan Halim | Lulus | Browser menampilkan tiga slot alternatif dan lima input bobot; tidak ada `pageerror`. |
| Perhitungan SAW pada UI menggunakan fixture sintetis | Lulus | A3 mendapatkan 0,7667 dan ranking 1, sama dengan perhitungan manual; fixture tidak disimpan setelah pengujian. |
| Ranking seri pada UI | Lulus | Tiga alternatif bernilai sama tampil pada ranking 1; fixture dibersihkan sesudahnya. |
| Validasi tujuan kosong/whitespace pada UI dan server terbaru `localhost:4173` | Lulus | UI menampilkan pesan tujuan wajib, tidak mengirim request provider, dan tidak menghasilkan `pageerror`; endpoint server mengembalikan HTTP 400. Aset halaman dan modul mengembalikan HTTP 200. |

### Belum diuji / belum tersedia

- Pencarian rute valid ke Nominatim dan OSRM belum dijalankan dalam uji ini.
- Transit otomatis tidak diuji dan belum tersedia; integrasi Google Routes API telah dihapus untuk menghindari ketergantungan layanan berbayar. Feed gratis yang tervalidasi belum disiapkan.
- Tarif, waktu tunggu, durasi berjalan kaki, aksesibilitas, serta klasifikasi sumber resmi/observasi masih membutuhkan data yang dapat dirujuk. Karena itu belum ada ranking perjalanan nyata.
- Pemeriksaan ini tidak memverifikasi kebenaran klasifikasi sumber yang dimasukkan pengguna atau operasional layanan transportasi.

## Validasi perbandingan penelitian Cawang (3 Desember 2026)

| Pemeriksaan | Hasil | Bukti/ruang lingkup |
|---|---|---|
| `node --check app.js` dan `node --check whoosh_connect_data_rute_resmi.js` | Lulus | Kedua berkas lolos pemeriksaan sintaks JavaScript. |
| `node --test .\tests\research-alternatives.test.js` | Lulus | 3/3 tes untuk endpoint tetap, tarif yang dipisahkan dari biaya aktual, dan opsi estimasi A3. |
| Render halaman lokal setelah login uji | Lulus | Tepat tiga kartu A1–A3 dan dua opsi A3 terlihat; judul, status estimasi, dan nilai yang belum tersedia dirender. Tidak ada error JavaScript saat pemuatan ulang. |
| Rangkaian A3 pada kartu | Lulus | Satu ruas umum menyatakan perjalanan online dan meminta pengguna memilih motor atau mobil; tidak menampilkan dua pilihan sebagai moda berurutan. Rute jalan aktual tetap belum diverifikasi. |
| `node --test .\tests\*.test.js` | 7 lulus, 1 gagal | Kegagalan pada tes lama `route-saw.test.js`: normalisasi kriteria benefit untuk seluruh nilai nol menghasilkan `[1, 1, 1]`, sementara tes mengharapkan `[0, 0, 0]`. Tidak berkaitan dengan perbaikan render penelitian dan tidak diubah. |

Render browser memverifikasi struktur dan label UI saja, bukan kebenaran operasional rute. Jarak jalan kaki, jadwal/frekuensi transit, durasi kendaraan resmi, tarif aktual, dan hasil observasi tetap belum tersedia atau perlu verifikasi.

## Backend Node.js dan PostgreSQL (3 Desember 2026)

| Pemeriksaan | Hasil | Bukti/ruang lingkup |
|---|---|---|
| `npm ci --no-audit --no-fund` | Lulus | Dependensi berhasil dipasang ulang dari lockfile. |
| `node --check` untuk `server.js` dan skrip migrasi/import | Lulus | Berkas backend baru lolos pemeriksaan sintaks. |
| `npm test` | Lulus, 27/27 | Tes backend API/database tiruan, data penelitian, dan SAW. Tidak ada data uji yang ditulis ke database atau `usage.json`. |
| `npm audit --omit=dev --audit-level=high` | Lulus | Tidak ditemukan advisori produksi pada dependency lock saat pemeriksaan. |
| Startup dengan `DATABASE_URL` kosong | Lulus | Proses berhenti dengan pesan konfigurasi yang jelas sebelum mencoba koneksi database. |
| Endpoint Node dan aset frontend | Lulus pada server uji lokal | Semua kontrak endpoint diuji melalui Express dengan PostgreSQL dan provider eksternal tiruan. File `.env`, `usage.json`, dan `schema.sql` mendapat 404; path fetch frontend tetap relatif. |
| Perbandingan validasi dengan PowerShell lama | Lulus pada kasus terbatas | `GET /api/health`, `GET /api/usage`, serta validasi gagal login/rute diperiksa terhadap server PowerShell lokal. Respons sukses dinamis provider diuji lewat mock, bukan perbandingan dua provider live. |
| Dry check bentuk legacy `usage.json` | Lulus dengan catatan | 39 catatan dapat dibaca; 13 tidak memiliki email. Importer tidak mengarang email dan mendukung record legacy tanpa email. File sumber tidak diubah atau diimpor. |

### Belum dapat dibuktikan secara lokal

- Tidak ada `DATABASE_URL` yang tersedia di environment proses, dan executable/server PostgreSQL lokal tidak tersedia. Karena itu koneksi PostgreSQL nyata, eksekusi DDL terhadap server PostgreSQL, serta login/statistik terhadap database sungguhan belum diuji. Tes koneksi menggunakan pool tiruan.
- Nominatim, OSRM, dan sistem tiket KCIC dimock; request live dan deployment Render tidak dijalankan.
- Tes SAW semua-benefit-nol yang sebelumnya gagal kini lulus setelah normalisasi benefit nol diubah menjadi `0`, sesuai ekspektasi tes agar nilai nol tidak memperoleh skor benefit palsu.
