# Kamus Data Transportasi Menuju Halim

Dokumen ini mencatat struktur runtime di `whoosh_connect_data_rute_resmi.js` dan keluaran transit dari `server-osm.ps1`. Berkas JavaScript merupakan katalog data prototype; proyek tidak menggunakan database SQL. Workbook proyek tidak otomatis tersinkron dengan data runtime.

## Alternatif penelitian Cawang–Halim

`researchContext` menetapkan titik asal **Halte Cawang Sentral 1, Jakarta Timur**, tujuan **Stasiun Kereta Cepat Whoosh Halim**, contoh waktu 3 Desember 2026 pukul 10.35 WIB, dan periode observasi hari kerja 07.00–09.00 WIB. Ketiga ID utama memakai asal/tujuan yang sama. Data penelitian tidak berubah saat pengguna memakai pencarian umum atau GPS.

> **Catatan status:** snapshot skema/pernyataan lama di bagian awal ini dipertahankan sebagai riwayat, bukan data aktif. Ringkasan dan tabel sumber data terkini yang berwenang ada pada bagian **Data aktif dan audit sumber** di bawah.

| ID | Urutan kandidat | Komponen biaya | Status verifikasi |
|---|---|---|---|---|
| A1 | Jalan kaki ke Stasiun LRT Cawang → tunggu dan naik LRT ke Stasiun LRT Halim → akses penghubung/jalan kaki ke Whoosh | Tarif LRT Rp7.100 untuk segmen Cawang–Halim; biaya tambahan dan aktual belum tersedia | Tarif tercantum pada halaman operator; jarak/durasi jalan kaki, tunggu, durasi perjalanan, dan akses aktual belum tersedia |
| A2 | Jalan kaki ke titik naik 7W di kawasan Cawang → TransJakarta 7W → jalan kaki ke pintu masuk Whoosh | Rp2.000 hanya pukul 05.00–07.00; Rp3.500 pukul 07.01–04.59. Contoh 10.35 memakai tarif reguler Rp3.500 | 7W Cawang–Stasiun Kereta Cepat Halim tercantum di daftar resmi yang diperiksa 5 Desember 2026. Halte yang sesuai dengan asal dan operasi aktual belum diverifikasi. 8C tercantum sebagai Kebayoran Lama–Tanah Abang |
| A3.1 | Ojek online (motor), langsung dari asal ke Halim | Minimum, maksimum, aktual, waktu, dan jarak `null` | Belum tersedia sampai bukti penawaran aplikasi atau observasi diberikan |
| A3.2 | Taksi online (mobil), langsung dari asal ke Halim | Minimum, maksimum, aktual, waktu, dan jarak `null` | Belum tersedia sampai bukti penawaran aplikasi atau observasi diberikan |

Waktu tunggu, durasi utama, kondisi normal/jam sibuk, dan jarak A3 belum tersedia. Total durasi belum dihitung jika komponen waktu wajib belum tersedia. Jarak OSRM profil `driving` bukan jarak berjalan kaki atau ETA transportasi online. Harga aktual A3 tetap `null` sampai bukti penawaran aplikasi dicatat. Tiket Whoosh tidak termasuk biaya akses.

### Data aktif dan audit sumber

Data aktif aplikasi untuk alternatif penelitian adalah A1 LRT Jabodebek, A2 TransJakarta Bus 10 → Bus 7W, dan A3 GoRide. Nilai jarak pada kartu/detail:

| ID | Urutan perjalanan | Jarak total | Perpindahan |
|---|---|---:|---:|
| A1 | Akses awal → LRT Cawang–LRT Halim → akses akhir | 4,31 km | 0 |
| A2 | Bus 10 → akses/perpindahan → Bus 7W → akses akhir | 2,90 km | 1 kali perpindahan bus |
| A3 | GoRide dari Halte Cawang Sentral 1 ke Stasiun Whoosh Halim | 3,50 km | 0 |

`searchCatalog` memisahkan titik asal, pilihan stasiun tujuan, dan cakupan pasangan rute dari isi `researchAlternatives[]`. Katalog tujuan memuat Halim, Karawang, Padalarang, dan Tegalluar Summarecon, tetapi saat ini hanya pasangan `cawang-sentral-1` → `halim` yang memiliki `routeSet` berstatus `available` dan mengacu ke A1–A3. Pilihan stasiun lain tidak berarti data rute, tarif, waktu, atau jaraknya tersedia. Untuk menambah pasangan baru, tambahkan data lokasi dan route set hanya setelah sumbernya tersedia; jangan menyalin atau mengestimasi nilai dari rute lain.

Jenis sumber, nilai, tanggal bukti, dan status verifikasi dicatat terpisah. Tanggal yang tidak tercatat ditulis **Belum tersedia**; tidak disimpulkan dari tanggal pembaruan dokumen atau sumber lain.

| Alternatif | Data dan nilai | Jenis sumber | Tanggal bukti | Status verifikasi |
|---|---|---|---|---|
| A1 LRT | Tarif Cawang–Halim Rp7.100 | Halaman resmi operator LRT Jabodebek | 5 Desember 2026 | Halaman operator diperiksa; tarif tidak mencakup biaya akses |
| A1 LRT | Akses awal 1,70 km | Google Earth, fitur Path | Belum tersedia | Metode dicatat; tanggal bukti dan verifikasi independen belum tersedia |
| A1 LRT | Jalur LRT 1,91 km | Google Earth, fitur Path | Belum tersedia | Metode dicatat; tanggal bukti dan verifikasi independen belum tersedia |
| A1 LRT | Akses akhir 0,70 km | Google Earth, fitur Path | Belum tersedia | Metode dicatat; tanggal bukti dan verifikasi independen belum tersedia |
| A1 LRT | Total 4,31 km (1,70 + 1,91 + 0,70 km) | Google Earth, fitur Path; bukan pengukuran lapangan | Belum tersedia | Penjumlahan komponen sesuai; bukti bertanggal/verifikasi independen belum tersedia |
| A1 LRT | Akses awal 24 menit; akses akhir 10 menit | Google Maps, sesuai arahan sumber untuk dokumentasi ini | Belum tersedia | Atribusi perlu diselaraskan: metadata runtime masih menyebut “Data penelitian yang diberikan”; bukti Google Maps bertanggal belum tersedia |
| A1 LRT | Durasi perjalanan kereta | Belum tersedia | Belum tersedia | Belum terverifikasi; tidak diisi dengan estimasi |
| A2 TransJakarta | Tarif ekonomis Rp2.000 (05.00–07.00) dan reguler Rp3.500 (07.01–04.59) | Halaman resmi tarif TransJakarta | 5 Desember 2026 | Halaman operator diperiksa; tarif aktual tetap perlu dikonfirmasi |
| A2 TransJakarta | Bus 10 0,67 km | Google Earth, fitur Path | Belum tersedia | Metode dicatat; tanggal bukti dan verifikasi independen belum tersedia |
| A2 TransJakarta | Akses/perpindahan 0,29 km | Google Earth, fitur Path | Belum tersedia | Metode dicatat; tanggal bukti dan verifikasi independen belum tersedia |
| A2 TransJakarta | Bus 7W 1,80 km | Google Earth, fitur Path | Belum tersedia | Metode dicatat; tanggal bukti dan verifikasi independen belum tersedia |
| A2 TransJakarta | Akses akhir 0,14 km | Google Earth, fitur Path | Belum tersedia | Metode dicatat; tanggal bukti dan verifikasi independen belum tersedia |
| A2 TransJakarta | Total 2,90 km (0,67 + 0,29 + 1,80 + 0,14 km) | Google Earth, fitur Path; bukan pengukuran lapangan | Belum tersedia | Penjumlahan komponen sesuai; bukti bertanggal/verifikasi independen belum tersedia |
| A2 TransJakarta | Estimasi total waktu 26 menit | Google Maps | Belum tersedia | Estimasi, bukan waktu observasi aktual; tanggal bukti tidak tercatat |
| A2 TransJakarta | Bus 10 → Bus 7W; 1 perpindahan | Data rute penelitian; daftar resmi mendukung rute 7W Cawang–Stasiun Kereta Cepat Halim | Daftar rute diperiksa 5 Desember 2026; bukti sambungan Bus 10/transfer belum tersedia | Rute 7W tercantum; halte asal, titik perpindahan, dan operasi sambungan belum terverifikasi |
| A3 GoRide | Jarak 3,50 km | Estimasi rute sepeda motor Google Maps | 9 Desember 2026, 10.16 WIB | Estimasi screenshot, bukan jarak perjalanan aktual GoRide atau pengukuran lapangan |
| A3 GoRide | Waktu 7 menit | Estimasi rute sepeda motor Google Maps | 9 Desember 2026, 10.16 WIB | Estimasi screenshot, bukan waktu aktual/ETA GoRide |
| A3 GoRide | GoRide Murah Rp9.200; Cepat Rp13.000; Comfort Rp18.000 | Penawaran aplikasi Gojek yang diberikan; berbeda dari estimasi Google Maps | Belum tersedia | Bukti penawaran bertanggal belum tersedia; bukan jaminan tarif saat pemesanan |

Untuk A1, jarak akses dan durasinya merupakan metrik berbeda. Atribusi durasi akses ke Google Maps dicatat sesuai arahan dokumentasi terbaru, tetapi metadata runtime saat ini menyebut sumber durasi sebagai data penelitian yang diberikan. Tanggal/bukti Google Maps untuk durasi tersebut belum tersedia, sehingga perbedaan sumber belum dianggap terverifikasi. Durasi kereta tetap belum tersedia.

Untuk A2, jarak berjalan kaki yang diketahui ialah akses/perpindahan 0,29 km dan akses akhir 0,14 km; keduanya bagian dari total 2,90 km. Akses awal ke halte Bus 10 dan durasinya belum tersedia. Jarak OSRM profil `driving` bukan jarak berjalan kaki atau ETA transportasi online. Harga aktual Gojek tidak tersedia.

#### Riwayat dan ringkasan audit akhir

Slot A3.1 motor dan A3.2 mobil beserta nilai `null` pada dokumentasi terdahulu dipertahankan sebagai riwayat skema; keduanya bukan alternatif aktif pengganti A3 GoRide. Estimasi Google Maps terdahulu 6 menit juga dipertahankan sebagai bukti historis, dengan tanggal tangkapan **Belum tersedia**. Estimasi aktif adalah 7 menit dari screenshot 9 Desember 2026 pukul 10.16 WIB.

- Diperbarui: ringkasan alternatif aktif, total dan komponen jarak A1/A2, jarak A3, pembedaan jenis sumber, nilai tarif/waktu yang tersedia, serta status tanggal/verifikasi.
- Masih perlu dilengkapi: tanggal bukti Google Earth A1/A2; tanggal bukti Google Maps A2; bukti/tanggal penawaran Gojek; bukti bertanggal Google Maps untuk durasi akses A1; durasi perjalanan kereta A1; akses awal A2 ke halte Bus 10; serta titik dan durasi transfer operasional A2.
- Tidak ada tanggal, sumber, jarak, tarif, atau durasi baru yang diperkirakan dalam pembaruan dokumentasi ini.

### Struktur alternatif penelitian

Objek `researchAlternatives[]` memiliki `id`, `title`, `origin`, `destination`, `modes`, `transitPoints`, `legs`, `transfers`, `journeyDistance`, `fare`, `timeBreakdown`, `walkingComponents`, `accessibilityStatus`, `routeStatus`, `verificationStatus`, `sources`, dan `capturedAt`. Nilai yang belum diketahui disimpan sebagai `null`, bukan nol.

- `searchCatalog.origins[]` dan `searchCatalog.destinations[]` berisi ID serta nama lokasi untuk form; `routeSets[]` menghubungkan pasangan ID ke status ketersediaan dan ID alternatif. Katalog menyiapkan struktur multi-stasiun, tetapi tidak menyatakan semua kombinasi memiliki data.
- `fare.minimum`, `fare.maximum`, dan `fare.actual` terpisah. Setiap `fare.components[]` mencatat biaya per komponen, kondisi, status verifikasi, dan sumber. `additionalAccessCost: null` berarti belum diketahui, bukan Rp0.
- `timeBreakdown` memisahkan jalan kaki awal, waktu tunggu, perjalanan utama, perpindahan, dan jalan kaki akhir. `totalMinutes` tetap `null` jika komponen penting belum tersedia.
- `walkingComponents` memisahkan jarak/durasi awal, perpindahan, dan akhir. Total jarak jalan kaki tidak memasukkan jarak kendaraan dan tetap `null` jika belum dihitung.
- Deskripsi `options[]` untuk A3.1 motor dan A3.2 mobil adalah catatan skema terdahulu. Data aktif penelitian memakai A3 GoRide; tarif penawaran Gojek dan estimasi Google Maps didokumentasikan terpisah pada bagian **Data aktif dan audit sumber**. Field lama yang masih bernilai `null` tidak menghapus atau menggantikan data aktif tersebut.
- `journeyDistance.value` menyimpan jarak total perjalanan; `components[]` merinci segmen yang membentuk total tersebut, termasuk akses berjalan kaki bila ada. Jumlah komponen harus sesuai total. `measurementMethod` menjelaskan apakah nilainya pengukuran Google Earth Path atau estimasi Google Maps; jangan menyebut hasil peta sebagai pengukuran lapangan. `capturedAt` tetap `null` jika tanggal bukti tidak tersedia. Rincian ini tidak menggantikan durasi atau status segmen pada `walkingComponents`.

## Koridor lama yang dipertahankan

Array `routes[]` masih menyimpan koridor referensi sebelumnya (Dukuh Atas, Bundaran HI, Cawang, dan Blok M) untuk menjaga data terdahulu. Koridor tersebut bukan alternatif penelitian tetap Cawang Sentral 1–Halim dan tidak dipakai pada kartu perbandingan utama. Data tarif MRT lama tetap berstatus perlu verifikasi ulang.

## Properti objek rute statis

| Properti | Tipe | Makna |
|---|---|---|
| `id`, `title` | String | Identitas dan ringkasan koridor |
| `origin`, `destination` | String | Titik awal dan tujuan akhir, yakni Halim |
| `transitPoints` | Array string | Titik transit yang dicatat |
| `modes`, `firstMode`, `nextModes` | Array/string | Moda dan urutan perjalanan |
| `arrivalPoint` | String | Stasiun/titik kedatangan pada koridor |
| `total_access_transport_cost` | Number atau `null` | Total biaya akses untuk penggunaan perhitungan; `null` jika belum dapat dihitung/ditetapkan |
| `fare.nonPeak`, `fare.peak` | Number atau `null` | Tarif referensi menurut periode |
| `fare.verificationStatus`, `fare.scope` | String | Status dan batas tarif, tidak termasuk tiket Whoosh |
| `transfers` | Integer | Jumlah perpindahan moda yang dicatat |
| `duration`, `waitingTime`, `walkingDistance` | Number atau `null` | Durasi menit, waktu tunggu menit, dan jarak jalan meter; `null` berarti belum tersedia |
| `accessibilityStatus` | String | Status audit aksesibilitas |
| `sources`, `dataStatus` | Array/string | Rujukan data dan keterbatasan yang ditampilkan |

## Katalog data pendukung

Setiap entri `dataCatalog[]` memuat `id`, `category`, `name`, `value`, `unit`, `source`, `sourceUrl`, `capturedAt`, `location`, `method`, `limitations`, dan `verificationStatus`. Kategori katalog mencakup tarif, jaringan/stasiun, rute, jam operasional, dan interval keberangkatan. Nilai `null` ditampilkan sebagai “Belum tersedia”, bukan diisi dengan angka perkiraan. `researchAlternatives[]` memuat urutan moda, titik transit, `capturedAt`, `legs[].verificationStatus`, `knownFareComponents`, sumber, status rute, serta metrik kosong sampai tersedia. `total_access_transport_cost` tetap `null` sampai seluruh biaya penghubung dapat dihitung; tarif per segmen yang diketahui tidak otomatis menjadi total rute.

Status yang digunakan mencakup halaman resmi yang diperiksa, listing rute resmi, perlu verifikasi ulang, belum tersedia, atau teramati tetapi perlu konfirmasi operasional. Status tidak menjamin data real-time.

## Rute transit dinamis

Objek itinerary transit otomatis belum dihasilkan karena feed transit gratis terverifikasi belum tersedia. Field durasi, jarak, tarif, waktu tunggu, dan aksesibilitas tidak boleh diisi dengan perkiraan tanpa sumber. Tarif Whoosh tidak dipakai sebagai biaya akses.

## Kriteria SAW

`sawCriteria[]` berisi `id`, `field`, `label`, `type` (`cost`/`benefit`), `weight`, dan `rationale`.

| ID | Field | Jenis | Bobot |
|---|---|---|---:|
| C1 | `total_access_transport_cost` | Cost | Menunggu hasil kuesioner |
| C2 | `totalDurationMinutes` | Cost | Menunggu hasil kuesioner |
| C3 | `accessibilityScore` | Benefit | Menunggu hasil kuesioner |
| C4 | `comfortScore` | Benefit | Menunggu hasil kuesioner |

Bobot tidak diisi otomatis dan hanya dapat berasal dari hasil kuesioner lima responden nyata dengan sumber rekap dan tanggal pengolahan. C2 dijumlahkan dari durasi perjalanan utama, tunggu, perpindahan, dan berjalan kaki; satu komponen kosong membuat total belum tersedia. Normalisasi cost adalah minimum/nilai dan benefit adalah nilai/maksimum. Ranking ditahan jika bobot tidak berjumlah 100%, data penting kosong/tidak terverifikasi, ada nilai cost nol, atau nilai maksimum benefit nol.

## Perbandingan lanjutan: Halim ke tujuan akhir

Fitur lain berada pada tab **Dari Stasiun Halim** dan terpisah dari alternatif penelitian Halte Cawang Sentral 1 → Whoosh Halim di atas. Asal tiap alternatif tab tersebut ditetapkan ke `halim`; pengguna mengisi satu tujuan akhir bersama.

### Endpoint dan kandidat provider

`POST /api/halim/routes` menerima `destination` (string, maksimal 300 karakter) dan `departureTime` opsional. Respons berisi `routes[]`, `warnings[]`, dan tanggal pengambilan `capturedAt`. Keluaran provider bukan data resmi tarif maupun operasi:

| Properti kandidat | Makna |
|---|---|
| `id`, `name` | ID dan label opsi provider |
| `origin`, `destination` | Asal `halim` dan tujuan yang diminta |
| `sequence`, `segments`, `transferPoints`, `transferCount` | Urutan moda/segmen, titik pindah, dan jumlah perpindahan bila provider menyediakannya |
| `source`, `capturedAt`, `routeEvidence` | Provider dan tanggal; klasifikasi hasil pencarian adalah `simulation` |
| `totalDurationMinutes` | Estimasi durasi total yang diberikan provider, jika tersedia |
| `providerDurationMinutes` | Durasi rute provider; untuk OSRM merupakan durasi berkendara, bukan total perjalanan multimoda |
| `distanceKm`, `walkingDistanceMeters`, `roadSummary` | Jarak/ringkasan provider jika tersedia; jarak jalan bukan durasi berjalan |
| `metrics` | Objek metrik dengan `value`, `dataType`, `source`, dan `capturedAt`; data yang tidak diberikan provider bernilai `null` dan `unverified` |

OSRM memberi rute berkendara dan estimasi waktu/jarak. Itinerary transit otomatis belum tersedia sampai feed GTFS/jadwal operator gratis yang tervalidasi ditambahkan. Aplikasi tidak membuat rute buatan.

### Alternatif lokal dan bukti

Tiga slot disimpan pada browser/perangkat yang sama dengan key `whoosConnectHalimAlternatives`, dikelompokkan berdasarkan tujuan. Data tidak disinkronkan ke backend. Tiap alternatif memiliki:

| Properti | Tipe | Makna |
|---|---|---|
| `id`, `name` | String | ID A1–A3 dan nama alternatif |
| `origin` | String | Selalu `halim` |
| `destination` | String | Tujuan akhir bersama |
| `sequence`, `transferPoints` | String | Urutan moda dan titik pindah yang dicatat pengguna |
| `routeEvidence` | Objek | `{ dataType, source, capturedAt }` untuk rute |
| `metrics` | Objek keyed by criterion | Tiap nilai memiliki `value` dan `evidence: { dataType, source, capturedAt }` |

`dataType` hanya menerima `official`, `observed`, `simulation`, atau `unverified`; tanggal harus berupa `YYYY-MM-DD`. Klasifikasi merupakan input pengguna, bukan pemeriksaan autentisitas oleh aplikasi. Nilai kosong tidak diberi angka otomatis.

### Empat kriteria SAW

`route-saw.js` mendefinisikan empat kriteria dan membentuk total waktu dari empat komponen yang terpisah.

| ID | Field | Jenis | Satuan/aturan |
|---|---|---|---|
| C1 | `fareIdr` | Cost | Tarif perjalanan dalam rupiah |
| C2 | `totalDurationMinutes` | Cost | Perjalanan utama + tunggu + perpindahan + berjalan kaki |
| C3 | `accessibilityScore` | Benefit | Skor 0–5 dengan rubrik yang sama untuk seluruh alternatif |
| C4 | `comfortScore` | Benefit | Skor 0–5 dengan rubrik yang sama untuk seluruh alternatif |

Bobot tidak memiliki nilai bawaan; aplikasi memerlukan hasil kuesioner lima responden beserta sumber dan tanggal. Bobot wajib berjumlah 100%. Ranking memerlukan tiga alternatif seasal dengan tujuan sama, urutan rute tercatat, seluruh kriteria valid, serta sumber dan tanggal tiap nilai. Hanya bukti berjenis `official` atau `observed` yang dapat digunakan; data simulasi/tidak terverifikasi tidak dihitung. Total waktu tidak dibuat jika salah satu dari empat komponen waktunya belum tersedia.
