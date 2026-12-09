# Status Fitur

## Arti status

- **Diperiksa melalui kode**: struktur atau perilaku tampak pada berkas, tetapi tidak dibuktikan dengan uji fungsional.
- **Diuji lokal**: skenario yang dicatat pada [TESTING_REPORT.md](./TESTING_REPORT.md) benar-benar dijalankan.
- **Belum tersedia / menunggu**: belum dihitung, belum diimplementasikan, atau bergantung pada data yang belum dikumpulkan.

Status di bawah tidak menyamakan pemeriksaan kode dengan validasi operasional.

## Fitur aplikasi

| Fitur | Status bukti | Catatan |
|---|---|---|
| Server HTTP dan penyajian halaman | Diuji lokal dengan server Express tiruan | Endpoint, aset, batas request, dan path private diuji. Koneksi database PostgreSQL nyata belum tersedia untuk pengujian. `server-osm.ps1` tetap dipertahankan. |
| Login nama/email, sesi browser, dan penyimpanan | Diuji dengan pool PostgreSQL tiruan | Node menulis identitas ke `users` dan setiap masuk ke `login_events`; sesi browser tetap menggunakan `sessionStorage`. Login/database live belum diuji. |
| Rekap aktivitas yang dilindungi PIN pemilik | Diuji dengan pool PostgreSQL tiruan | Validasi PIN, agregasi nama tanpa email pada respons, PIN kosong/salah, dan status pembatasan diuji. |
| Izin lokasi GPS pada pencarian rute | Diperiksa melalui kode | Kode menangani izin/perolehan lokasi; tidak diuji dengan perangkat atau browser. |
| Rute berkendara ke empat stasiun melalui geocoding Nominatim dan OSRM | Diuji dengan provider tiruan | Bentuk hasil rute dan validasi diuji; layanan eksternal live tidak dipanggil. |
| Perbandingan jarak dan durasi berkendara ke empat stasiun | Diuji dengan provider tiruan | Kontrak empat stasiun diuji; tabel OSRM live tidak dipanggil. |
| Hasil transit langsung dalam aplikasi | Belum tersedia | Integrasi Google Routes API berbayar dihapus. Feed GTFS/jadwal transit gratis yang tervalidasi untuk koridor terkait belum tersedia; aplikasi tidak mengarang itinerary. |
| Pencarian lokasi halte/stasiun melalui OpenStreetMap | Diperiksa melalui kode | Membantu menemukan lokasi, tetapi bukan jadwal atau itinerary transit terverifikasi. |
| Pencarian jadwal/tiket KCIC, status kelas, dan pembaruan berkala | Diuji dengan provider tiruan | Validasi tanggal dan bentuk kontrak diuji; request live tidak dijalankan. Jumlah kursi pasti tidak disediakan oleh respons yang dipakai kode. |
| Transit Connection Assistant | Diperiksa melalui kode | Membuat dua rute jalan OSRM, menautkan portal KCIC, dan menerima estimasi biaya akses dari pengguna. Tidak diuji terhadap geocoding/routing eksternal. |
| Biaya akses menuju Stasiun KCIC Halim | Diperiksa melalui kode | Variabel `total_access_transport_cost` hanya menerima biaya akses menuju Halim. Harga tiket Whoosh dan biaya setelah stasiun tidak termasuk; estimasi pengguna tetap belum terverifikasi. |
| Alternatif penelitian A1–A3 Halte Cawang Sentral 1 → Whoosh Halim | Data statis dan tes lokal | A1 LRT, A2 Bus 10 → Bus 7W, dan A3 GoRide memakai pasangan lokasi penelitian yang sama. Metrik yang belum tersedia atau belum terverifikasi tetap diberi status per nilai. |
| Tarif LRT Cawang–Halim | Diperiksa pada halaman tarif dan halaman Stasiun Halim operator | Rp7.100 dicatat sebagai komponen resmi segmen LRT; waktu/jarak jalan kaki, tunggu, dan durasi belum tersedia. |
| Tarif TransJakarta | Diperiksa pada halaman profil perusahaan operator | Rp2.000 hanya pukul 05.00–07.00; Rp3.500 pukul 07.01–04.59. Contoh 10.35 WIB memakai Rp3.500. |
| Katalog pencarian multi-stasiun | Diuji lokal | Form menyediakan empat stasiun Whoosh dan input asal; hanya pasangan Cawang Sentral 1 → Halim yang memiliki route set data. Pasangan lain menampilkan data belum tersedia tanpa kartu alternatif. |
| Titik asal penelitian dan peta | Diperiksa melalui kode | Dataset/peta penelitian tetap memakai Halte Cawang Sentral 1 → Halim; input asal lain tidak mengubah data penelitian atau marker. |
| Rute transit dari asal pengguna ke Halim | Diperiksa melalui kode | Itinerary transit otomatis belum tersedia; pencarian lokasi OpenStreetMap tidak menghasilkan jadwal atau itinerary. Biaya, waktu tunggu, dan aksesibilitas yang tidak tersedia tetap kosong. |
| Matriks keputusan, normalisasi, dan SAW | Diperiksa melalui kode | Empat kriteria cost/benefit dipakai; bobot default dihapus dan ranking menunggu hasil kuesioner lima responden, data sumber, serta seluruh nilai terverifikasi. Detail akademik tersedia di `RESEARCH_AND_EVALUATION.md`. |
| Katalog lima kelompok data bersumber | Diperiksa melalui kode | Metadata dan status disimpan pada katalog serta dokumentasi proyek; sumber yang relevan ditampilkan bersama kartu koridor dan hasil rute. |
| Evaluasi dan register risiko | Didokumentasikan | Kondisi awal, target, metode, hasil yang belum diukur, serta tujuh risiko dan mitigasinya dipertahankan di `RESEARCH_AND_EVALUATION.md`, bukan pada UI pengguna. |

## Data yang belum lengkap

- Tarif MRT pada data referensi lama perlu diverifikasi ulang. Titik halte A2 yang cocok dengan asal dan operasi layanan aktual belum tersedia.
- Tarif, waktu, dan jarak transportasi online tetap belum tersedia sampai bukti quote/observasi diberikan. Durasi/jarak OSRM bukan ETA armada.
- Jam operasional lengkap belum tersedia. Headway peak LRT tercatat pada sumber, tetapi perlu konfirmasi operasional.
- Data waktu tunggu dan aksesibilitas belum tersedia. Itinerary transit otomatis belum tersedia; OSRM hanya memberikan estimasi rute jalan.
- Jarak berjalan kaki, tarif, waktu tunggu, dan aksesibilitas angkutan umum tetap belum tersedia sampai ada sumber terverifikasi.
- Karena data wajib belum lengkap/terverifikasi, normalisasi, preferensi, dan peringkat SAW tidak dihasilkan.

## Catatan implementasi yang memengaruhi status

- Bobot SAW tidak diisi otomatis. Peringkat menunggu hasil kuesioner lima responden dan sumber/tanggal pengolahan.
- Ada blok contoh lama pada `index.html` dengan tipe `text/plain`; browser tidak mengeksekusinya sebagai JavaScript.
- Duplikasi handler `POST /api/journey` yang pernah tercatat pada audit telah dibersihkan; saat ini hanya ada satu handler.

## Fitur tambahan: perbandingan Stasiun Halim → tujuan akhir

| Fitur | Status bukti | Catatan |
|---|---|---|
| Form tujuan bersama dengan asal dikunci ke Stasiun Halim | Diuji lokal | UI menampilkan satu tujuan dan tiga slot alternatif. |
| Endpoint `POST /api/halim/routes` | Diuji dengan provider tiruan | Validasi input dan bentuk respons diuji. Pencarian provider live belum dijalankan. |
| Saran rute dari Stasiun Halim | Belum tersedia untuk transit | Rute jalan OSRM tetap tersedia; itinerary transit otomatis menunggu feed gratis yang tervalidasi. |
| Editor tiga alternatif, urutan moda, titik perpindahan, sumber, tanggal, dan jenis data | Diuji lokal | Isian disimpan di `localStorage` browser per tujuan. Klasifikasi resmi/observasi tidak diperiksa independen. |
| Empat kriteria SAW, bobot 100%, matriks, normalisasi, preferensi, ranking, dan alasan | Diuji dengan unit test dan fixture UI sintetis | Ranking ditahan sampai bobot kuesioner lima responden, tiga alternatif seasal/tujuan sama, dan semua nilai serta buktinya lengkap, valid, dan bertipe resmi/observasi. Belum ada hasil perjalanan nyata. |
| Total durasi tanpa hitung ganda | Diuji dengan unit test | Total adalah perjalanan utama + waktu tunggu + perpindahan + berjalan kaki; total tidak tersedia jika salah satu komponen kosong. |

SAW empat kriteria pada tab baru terpisah dari data perbandingan penelitian Cawang–Halim. Bobot tidak diisi otomatis dan penelitian utama tetap dihitung manual di Excel.
