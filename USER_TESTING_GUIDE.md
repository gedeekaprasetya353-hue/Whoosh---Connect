# Panduan Pengujian Prototype Whoosh Connect

## Tujuan dan batas pengujian

Panduan ini membantu peneliti mengamati apakah pengguna baru dapat memahami dan mencoba prototype Whoosh Connect. Ini bukan kuesioner, bukan pengumpulan bobot SAW, dan bukan bukti bahwa tarif, jadwal, atau waktu perjalanan telah diobservasi.

Skenario penelitian harus tetap:

- Asal: **Halte Cawang Sentral 1, Jakarta Timur**.
- Tujuan: **Stasiun Kereta Cepat Whoosh Halim, Jakarta Timur**.
- Alternatif: **A1 LRT Jabodebek**, **A2 TransJakarta 7W**, dan **A3 transportasi daring** (motor dan mobil ditampilkan sebagai pilihan terpisah jika tersedia).
- Periode observasi lapangan yang direncanakan: hari kerja pukul **07.00–09.00 WIB**.

Waktu contoh yang tersimpan di data proyek, 3 Desember 2026 pukul 10.35 WIB, hanya konteks contoh; bukan waktu keberangkatan langsung, hasil pengamatan, atau prakiraan.

## Batasan yang harus disampaikan

1. Login meminta nama dan email. Sebelum pengguna masuk, jelaskan pemberitahuan pada layar: nama, email, dan waktu login dicatat di database untuk statistik penggunaan. Minta persetujuan terlebih dahulu; jangan meminta atau mencatat data tersebut jika pengguna tidak setuju.
2. Kartu A1–A3 adalah perbandingan penelitian statis. Nilai yang belum didukung sumber atau bukti ditandai **Belum tersedia** dan tidak boleh dianggap nol.
3. Tarif LRT dan TransJakarta yang tampil adalah data referensi operator, bukan hasil observasi responden. Periksa status, cakupan tarif, dan sumber yang ditampilkan.
4. Tarif, waktu tunggu, durasi, serta jarak perjalanan daring tidak boleh diisi dari perkiraan peneliti. Tarif aktual hanya boleh dicatat dari bukti penawaran aplikasi dengan waktu pengambilan yang jelas.
5. Pencarian rute dinamis memakai geocoding dan rute jalan. OSRM tidak menyediakan jadwal atau itinerary angkutan umum; garis rute jalan bukan rute LRT atau TransJakarta.
6. Jangan memilih lokasi Cawang yang berdekatan sebagai pengganti Halte Cawang Sentral 1 tanpa verifikasi peneliti. Hasil OpenStreetMap yang ditemukan bernama **Cawang Sentral** / **Halte Cawang Sentral**, tanpa angka “1”; identitasnya belum terbukti sama dengan titik penelitian. Jangan mengubah asal penelitian hanya agar pencarian berhasil.
7. Peringkat SAW penelitian tidak ditampilkan sebelum bobot dari lima responden nyata dan data alternatif yang diwajibkan lengkap serta tervalidasi. Perhitungan utama tetap dilakukan manual di Excel.

## Konfigurasi koordinat penelitian

Koordinat penelitian telah diberikan dan diverifikasi oleh pengguna melalui Google Maps. Asal Halte Cawang Sentral 1, Jakarta Timur adalah latitude `-6.243972`, longitude `106.868361`; tujuan Stasiun Kereta Cepat Whoosh Halim, Jakarta Timur adalah latitude `-6.246111`, longitude `106.884194`. Sumber tersimpan sebagai Google Maps, status `verified`, tanggal `2026-12-06`.

Koordinat saat ini tersimpan di [research-location-config.js](./research-location-config.js) dengan urutan objek `latitude`, `longitude`. Jangan mengubah titik atau status verifikasinya kecuali peneliti melakukan verifikasi baru dan mencatat sumber serta tanggalnya. Aplikasi memeriksa nama tetap, koordinat, URL sumber, status, dan tanggal sebelum mengaktifkan skenario penelitian.

Untuk skenario penelitian, pencarian rute dan perbandingan menggunakan koordinat eksplisit; Nominatim tidak dipanggil ulang untuk geocoding nama titik tersebut. Pencarian umum manual/GPS tetap tersedia. Berkas konfigurasi ini bersifat publik dan bukan tempat menyimpan rahasia.

## Persiapan peneliti

Sebelum sesi:

- Jalankan prototype pada perangkat peneliti dan pastikan halaman dapat dibuka serta layanan backend berstatus sehat.
- Setelah memperbarui backend Node, hentikan proses yang berjalan dengan `Ctrl+C`, pastikan `DATABASE_URL` sudah disiapkan, lalu jalankan `npm.cmd start`. Hard refresh browser dan pastikan `GET /research-location-config.js` mengembalikan HTTP 200 sebelum uji UI. Backend PowerShell lama juga perlu dihentikan dan dimulai ulang dari script terbaru.
- Gunakan browser desktop atau ponsel dengan ukuran layar yang akan diuji; pastikan koneksi internet tersedia untuk sumber peta dan geocoding.
- Pastikan pengguna membaca pemberitahuan privasi sebelum login. Jangan menggunakan atau membuat identitas responden palsu.
- Siapkan lembar catatan penelitian yang disetujui protokol penelitian. Catat pengamatan dengan kode peserta, bukan menyalin email atau informasi pribadi ke catatan.
- Jangan mengubah tarif, rute, bobot SAW, atau data alternatif selama sesi.
- Minta pengguna mencoba sendiri. Peneliti boleh mengulang instruksi tugas, tetapi jangan menunjukkan tombol atau menyelesaikan tugas untuk pengguna.

## Skenario dan tugas pengguna

Berikan tugas satu per satu dengan bahasa netral. Jangan menjanjikan bahwa semua pencarian akan menghasilkan rute.

### Tugas 1 — Masuk dan memahami halaman

Minta pengguna membaca pemberitahuan login, memutuskan apakah bersedia, lalu masuk jika menyetujui. Setelah halaman utama terbuka, minta pengguna menjelaskan menurut pemahamannya fungsi aplikasi ini.

**Amati:** apakah tujuan aplikasi mudah dipahami; apakah pengguna menyadari bahwa nama, email, dan waktu login dicatat; apakah pengguna dapat menemukan profil dan navigasi utama.

### Tugas 2 — Menyiapkan titik penelitian dan mencoba pencarian

Pada halaman **Ke stasiun Whoosh**, minta pengguna memilih **Siapkan titik penelitian di pencarian**. Periksa bahwa asal terisi **Halte Cawang Sentral 1, Jakarta Timur** dan tujuan **Halim**. Koordinatnya sudah diverifikasi dan dimuat dari konfigurasi; pengguna dapat menjalankan pencarian lalu mencatat hasil dan status sumber. Jangan meminta pengguna mengganti titik penelitian.

**Catatan hasil pemeriksaan terbaru (6 Desember 2026):** karena pasangan koordinat diberikan secara eksplisit, skenario penelitian tidak lagi bergantung pada pencarian Nominatim nama asal yang sebelumnya menghasilkan `[]`. Uji `/api/routes` dan tombol pencarian melalui server lokal menggunakan OSRM nyata mengembalikan satu rute jalan. Jarak/durasi OSRM adalah hasil perutean jalan, bukan kondisi lalu lintas live maupun itinerary LRT/TransJakarta. Lihat `documentation_project/TESTING_REPORT.md` untuk pemisahan uji nyata dan mock.

**Amati:** apakah pengguna memahami perbedaan antara menyiapkan titik dan berhasil memperoleh rute; apakah pesan kegagalan jelas; apakah pengguna menghindari penggantian titik yang tidak terverifikasi.

### Tugas 3 — Membandingkan tiga alternatif penelitian

Minta pengguna menemukan panel alternatif penelitian dan membandingkan A1, A2, serta A3. Minta pengguna menyebutkan urutan perjalanan dan menunjukkan tarif, durasi, jarak, waktu tunggu, perpindahan, status verifikasi, dan sumber yang tersedia. Untuk A3, minta pengguna membedakan motor dari mobil dan menjelaskan informasi mana yang belum tersedia.

**Amati:** apakah kartu mudah ditemukan dan dibedakan; apakah istilah “Belum tersedia” dipahami; apakah pengguna dapat membedakan tarif referensi operator dari hasil observasi atau penawaran aplikasi; apakah urutan dan titik tujuan jelas.

### Tugas 4 — Melihat peta dan hasil pencarian

Minta pengguna melihat peta OpenStreetMap dan menjelaskan apa yang ditampilkan. Jika pencarian dinamis menghasilkan rute, minta pengguna memilih kartu rute untuk melihat jalurnya. Jika pencarian gagal, jangan menyediakan rute pengganti; catat bahwa overlay rute perjalanan belum dapat diuji pada sesi tersebut.

**Amati:** apakah pengguna memahami bahwa peta/jalur dinamis adalah rute jalan OSRM, bukan rute angkutan umum atau lalu lintas real-time; apakah sumber peta dan keterbatasan estimasi terlihat.

### Tugas 5 — Navigasi dan fitur perbandingan

Minta pengguna berpindah ke tab **Dari Stasiun Halim** dan **Transit Connection Assistant**, lalu kembali ke **Ke stasiun Whoosh**. Minta pengguna mencoba **Bandingkan** untuk seluruh stasiun hanya jika ingin menguji pencarian umum; fitur ini tidak mengubah titik tetap kartu A1–A3.

**Amati:** apakah tab aktif dan kontennya jelas; apakah peta tetap tampil setelah perpindahan tab; apakah hasil kosong atau kegagalan layanan disertai penjelasan; apakah pengguna dapat kembali ke skenario penelitian.

### Tugas 6 — Menemukan status rekomendasi

Minta pengguna menemukan bagian perhitungan/rekomendasi dan menjelaskan apakah sudah ada peringkat penelitian yang dapat digunakan.

**Amati:** apakah pengguna memahami bahwa rekomendasi SAW penelitian menunggu bobot dan data tervalidasi; pastikan tidak ada peringkat yang ditafsirkan sebagai hasil responden atau hasil penelitian.

## Catatan peneliti

Untuk setiap tugas, catat secara faktual:

- Selesai, tidak selesai, atau tidak dapat diuji; dan langkah terakhir yang berhasil.
- Bagian yang dicari pengguna, kesalahan klik, kebingungan istilah, serta pesan yang muncul.
- Apakah pengguna menyadari sumber dan status verifikasi data.
- Masalah tampilan pada ukuran layar yang digunakan.
- Ucapan pengguna seperlunya sesuai persetujuan dan protokol; jangan mengubahnya menjadi ulasan atau skor buatan.

Jangan menyimpulkan akurasi rute, tarif, atau durasi dari keberhasilan pengguna menavigasi UI. Jangan mengubah catatan menjadi bobot atau hasil SAW tanpa prosedur penelitian yang disetujui.

## Syarat sebelum pengujian penelitian penuh

Pengujian kegunaan terbatas dapat membantu menemukan masalah antarmuka, tetapi jangan menganggap prototype siap untuk pengumpulan hasil penelitian penuh sebelum:

- Pencarian titik asal Halte Cawang Sentral 1 diselesaikan dengan sumber lokasi yang benar-benar terverifikasi.
- Titik naik/turun dan operasi TransJakarta 7W untuk perjalanan penelitian dikonfirmasi.
- Data jarak dan durasi setiap komponen didukung sumber atau observasi yang sesuai.
- Peta dinamis diuji pada rute yang benar dan tidak disalahartikan sebagai itinerary angkutan umum.
- Pemberitahuan privasi dan persetujuan pencatatan data dipastikan sesuai protokol.
- Bobot SAW tersedia dari lima responden nyata dan kelengkapan data alternatif telah diperiksa.
