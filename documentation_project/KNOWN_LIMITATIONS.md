# Keterbatasan yang Diketahui

Keterbatasan berikut disimpulkan dari kode, data statis, dan petunjuk proyek yang tersedia. Integrasi eksternal tidak diuji langsung dalam pekerjaan ini.

## Data penelitian antarmoda

- Katalog pencarian menampilkan empat pilihan stasiun Whoosh dan menerima input titik asal, tetapi data alternatif aktif hanya mencakup Halte Cawang Sentral 1 → Stasiun Whoosh Halim. Pasangan lokasi lain menampilkan data belum tersedia; pilihan stasiun bukan bukti adanya rute.
- A1 memakai akses awal, LRT Cawang–Halim, lalu akses akhir ke Whoosh. Jarak total 4,31 km terdiri dari 1,70 km, 1,91 km, dan 0,70 km berdasarkan Google Earth Path; tanggal bukti belum tersedia. Durasi akses yang tercatat 24 dan 10 menit memiliki perbedaan atribusi sumber antara arahan dokumentasi dan metadata runtime. Durasi kereta belum terverifikasi.
- Daftar resmi TransJakarta yang diperiksa 5 Desember 2026 mencantumkan 7W Cawang–Stasiun Kereta Cepat Halim. A2 saat ini mencatat Bus 10 → Bus 7W dan total 2,90 km dari komponen Google Earth Path; tanggal bukti pengukuran belum tersedia. Halte naik Bus 10, lokasi transfer operasional, dan operasi layanan tetap perlu diverifikasi.
- Halaman tarif TransJakarta mencantumkan tarif ekonomis Rp2.000 pukul 05.00–07.00 WIB dan tarif reguler Rp3.500 pukul 07.01–04.59 WIB. Untuk contoh 10.35 WIB, tarif yang sesuai adalah Rp3.500; tarif perjalanan aktual belum dicatat.
- A3 menampilkan tarif GoRide yang diberikan (bukti/tanggal penawaran belum tersedia) terpisah dari estimasi Google Maps 7 menit dan 3,50 km tanggal 9 Desember 2026 pukul 10.16 WIB. Estimasi itu bukan waktu/jarak aktual perjalanan GoRide.
- OSRM yang dipakai server memiliki profil `driving`; hasilnya tidak digunakan sebagai jarak jalan kaki atau ETA transportasi online. Belum ada profil/layanan berjalan kaki yang diverifikasi untuk segmen penelitian.
- Tiket Whoosh tidak dimasukkan ke biaya akses maupun ke SAW. Aplikasi tidak memakai Google Maps Routes API berbayar; itinerary transit otomatis belum tersedia.
- Jam/jadwal, interval aktual, aksesibilitas, dan observasi lapangan untuk waktu perjalanan belum tersedia.
- SAW membutuhkan empat kriteria, bobot dari kuesioner lima responden, minimal tiga alternatif seasal menuju Halim, serta nilai dan bukti yang lengkap. Bobot belum tersedia, jadi ranking belum dihitung.
- Indikator evaluasi memuat baseline/target/metode, tetapi hasil belum diukur; tidak ada klaim hasil observasi.
- Data runtime disimpan sebagai katalog JavaScript, bukan database terstruktur. Workbook yang ada tidak tersinkron otomatis.

## Integrasi dan estimasi

- Pencarian tiket memakai endpoint web KCIC yang tidak didokumentasikan dalam proyek sebagai API integrasi publik. Perubahan endpoint, parameter, atau struktur respons dapat menghentikan fitur.
- Data tiket hanya menampilkan status yang diberikan sistem KCIC; aplikasi tidak menerima/menghitung jumlah kursi pasti. Status ketersediaan dapat berubah dan konfirmasi akhir dilakukan di portal KCIC.
- Pencarian tiket dibatasi pada tanggal hari ini sampai 14 hari berikutnya menurut validasi di server.
- Hasil transit otomatis belum tersedia karena feed GTFS/jadwal gratis yang tervalidasi untuk koridor terkait belum disiapkan. Sebagai pengganti, pengguna dapat mencari lokasi halte/stasiun di OpenStreetMap; hasilnya bukan itinerary atau jadwal transit.
- Geocoding Nominatim serta routing OSRM publik bergantung pada internet dan layanan pihak ketiga. Kode proyek tidak menyediakan SLA. Hasil OSRM adalah rute berkendara, bukan lalu lintas langsung atau ETA armada Gojek/Grab.
- Transit Connection Assistant menerima estimasi biaya akses pengguna menuju Halim; nilai itu belum diverifikasi dan tidak otomatis menjadi data resmi ataupun input SAW.
- Selector jadwal Whoosh dapat menampilkan harga tiket sebagai referensi KCIC, tetapi harga tersebut tidak masuk total biaya transportasi akses maupun kriteria SAW.
- Health server lokal melaporkan `transitAvailable: false`; kartu penelitian menampilkan referensi statis dan status belum tersedia, bukan itinerary transit live atau bukti layanan saat keberangkatan.

## Batas implementasi dan validasi

- Pengujian lokal yang dilakukan hanya mencakup endpoint kesehatan, halaman/berkas statis, dan validasi input rute tidak valid. Login penuh, peta pada browser, izin GPS, layanan eksternal, dan fungsi bisnis belum diuji end-to-end.
- JavaScript tidak dapat diperiksa dengan `node --check` pada lingkungan ini karena Node.js tidak tersedia.
- Tidak ditemukan direktori `.git`, berkas uji otomatis, atau manifest dependensi pada inventaris proyek. Riwayat perubahan tidak dapat direkonstruksi.
- `server-osm.ps1` memiliki dua blok `POST /api/journey` dengan path sama; blok kedua tidak tercapai karena blok pertama telah menangani request dan melanjutkan loop.
- Berkas `index.html` mengandung blok contoh bertipe `text/plain`; blok tersebut tidak dieksekusi browser dan jangan dianggap sebagai data runtime.
