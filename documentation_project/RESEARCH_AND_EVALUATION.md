# Catatan Riset, Evaluasi, dan Risiko

Dokumen ini menyimpan materi akademik proyek secara terpisah dari antarmuka pengguna Whoos Connect. Beranda hanya menampilkan pencarian, rute, biaya akses, estimasi perjalanan, peta, sumber yang relevan, dan ringkasan rekomendasi.

## Skenario penggunaan

1. Aplikasi menampilkan panel penelitian dengan asal tetap Halte Cawang Sentral 1, Jakarta Timur, dan tujuan tetap Stasiun Kereta Cepat Whoosh Halim. Pencarian umum dan GPS tetap menggunakan lokasi yang dipilih pengguna, terpisah dari titik penelitian.
2. A1 adalah jalan kaki ke Stasiun LRT Cawang, LRT ke Stasiun LRT Halim, lalu akses penghubung ke Whoosh. Tarif Rp7.100 hanya untuk segmen LRT; jadwal, waktu tunggu, durasi, dan jarak jalan kaki belum tersedia.
3. A2 memakai TransJakarta 7W, yang tercantum pada daftar rute resmi yang diperiksa 5 Desember 2026 sebagai Cawang–Stasiun Kereta Cepat Halim. Daftar operator mencantumkan 8C Kebayoran Lama–Tanah Abang; halte tepat dari titik asal dan operasi layanan aktual tetap perlu verifikasi.
4. Tarif TransJakarta yang dicatat adalah Rp2.000 pukul 05.00–07.00 WIB dan Rp3.500 pukul 07.01–04.59 WIB. Pada contoh pukul 10.35 WIB, tarif reguler Rp3.500 yang berlaku.
5. A3 menampilkan ojek motor dan taksi mobil. Tarif/waktu/jarak belum tersedia sampai bukti penawaran aplikasi atau observasi dicatat; tidak ada tarif asumsi. OSRM profil `driving` bukan jarak jalan kaki atau ETA transportasi online.
6. Waktu/jarak jalan kaki tiap segmen, tunggu layanan transit, dan total durasi tetap belum tersedia jika komponen wajib kosong. Pengguna harus meninjau sumber/status dan mengonfirmasi layanan kepada operator.
7. SAW utama penelitian dihitung manual di Excel dengan bobot dari lima responden nyata. Fitur SAW aplikasi yang sudah ada bukan pengganti hasil Excel; jangan menampilkan ranking penelitian dari asumsi atau data tidak lengkap.

## Kriteria dan perhitungan SAW

Perhitungan SAW utama dilakukan manual di Excel setelah bobot berasal dari lima responden nyata. Aplikasi tidak mengisi bobot default; ranking diblokir sampai sumber rekap, tanggal pengolahan, jumlah lima responden, seluruh nilai kriteria, dan bukti nilai tersedia. Fitur SAW aplikasi tidak menggantikan perhitungan Excel.

| ID | Kriteria | Jenis | Bobot | Alasan |
|---|---|---|---:|---|
| C1 | Biaya perjalanan menuju Halim | Cost | Dari hasil kuesioner | Tiket Whoosh tidak termasuk. |
| C2 | Total waktu perjalanan | Cost | Dari hasil kuesioner | Perjalanan utama + tunggu + perpindahan + berjalan kaki; komponen kosong tidak dianggap nol. |
| C3 | Aksesibilitas | Benefit | Dari hasil kuesioner | Skor memakai rubrik konsisten dan bukti per alternatif. |
| C4 | Kenyamanan | Benefit | Dari hasil kuesioner | Skor memakai rubrik konsisten dan bukti per alternatif. |

Normalisasi cost menggunakan nilai minimum dibagi nilai alternatif; benefit menggunakan nilai alternatif dibagi nilai maksimum. Preferensi merupakan jumlah nilai normalisasi dikalikan bobot. Normalisasi diblokir jika nilai cost nol atau maksimum benefit nol. Gerbang kelengkapan menolak bobot yang tidak berjumlah 100%, data kosong/negatif/tidak valid/belum diverifikasi, asal berbeda, tujuan selain Halim, atau kurang dari tiga alternatif. Tarif Whoosh tidak menjadi biaya, kriteria, maupun input SAW.

## Indikator evaluasi

Hasil pengukuran belum diperoleh. Baseline yang belum tersedia tidak diisi dengan angka perkiraan.

| Indikator | Kondisi awal | Target | Metode pengukuran |
|---|---|---|---|
| Kelengkapan data alternatif rute | Belum diukur untuk tiga alternatif dari asal yang sama | 3 atau lebih alternatif dengan semua kolom wajib dan sumber | Jumlah kolom wajib terisi dan bersumber dibagi jumlah seluruh kolom wajib. |
| Persentase data terverifikasi | Belum diukur | Minimal 90% data yang dipakai rekomendasi berstatus verified | Data verified dibagi seluruh data yang dipakai, dikali 100%. |
| Selisih estimasi dan waktu perjalanan observasi | Belum ada observasi | MAPE maksimal 15% pada minimal 10 perjalanan tercatat | Bandingkan estimasi dan waktu lapangan pada rute serta tanggal yang sama. |
| Selisih biaya sistem dengan tarif resmi | Belum diukur; sebagian tarif perlu verifikasi ulang | Selisih Rp0 untuk komponen tarif resmi yang dipakai | Bandingkan tiap komponen dengan publikasi tarif operator pada tanggal perjalanan. |
| Keberhasilan SAW saat data lengkap | Belum dapat dihitung karena data wajib kosong | Peringkat hanya dihasilkan untuk 3+ rute dengan semua kriteria numerik dan verified | Uji gerbang kelengkapan, matriks, normalisasi, preferensi, dan urutan peringkat. |

## Register risiko

| Risiko | Dampak | Kemungkinan | Mitigasi | Prosedur cadangan |
|---|---|---|---|---|
| Tarif atau jadwal berubah | Biaya dan waktu yang ditampilkan tidak sesuai kondisi perjalanan. | Sedang | Simpan tanggal pengambilan dan status verifikasi; arahkan pengguna ke halaman operator. | Tandai data kedaluwarsa/belum tersedia dan jangan gunakan untuk SAW. |
| Rute atau titik transit tidak lengkap | Alternatif dapat melewatkan segmen, halte, atau perpindahan. | Sedang | Gunakan sumber rute operator dan tampilkan tiap segmen beserta sumber. | Tampilkan pencarian rute eksternal; jangan menyajikan rute sebagai terverifikasi. |
| Internet atau perangkat gagal | Geocoding, peta, dan rute langsung tidak dapat dimuat. | Sedang | Tangani error dan sediakan alamat yang dapat diketik serta tautan operator. | Tampilkan data referensi yang tersimpan dengan tanggal/statusnya. |
| SAW dipengaruhi mutu data | Peringkat dapat menyesatkan jika kriteria tidak sebanding atau tidak terverifikasi. | Sedang | Gerbang kelengkapan empat kriteria, bobot kuesioner transparan, dan jejak sumber. | Jangan hitung peringkat; tampilkan status bahwa data belum cukup. |
| Pengguna salah menafsirkan rekomendasi | Pengguna menganggap skor sebagai jaminan atau tiket Whoosh termasuk biaya. | Sedang | Jelaskan cakupan, sumber, estimasi, dan keterbatasan di hasil. | Tampilkan peringatan dan tautan konfirmasi resmi. |
| Data aksesibilitas terbatas | Rute tidak cocok untuk kebutuhan akses tertentu. | Tinggi | Audit lift, ramp, jalur pemandu, dan jalur bebas hambatan per segmen. | Tandai belum diverifikasi dan jangan masukkan aksesibilitas ke SAW. |
| Gangguan/darurat operasional | Rute atau layanan terhenti setelah rekomendasi diberikan. | Rendah (perkiraan) | Pantau pengumuman operator dan waktu pengambilan data. | Ikuti petunjuk petugas dan kanal resmi; rekomendasi aplikasi tidak berlaku. |

## Sumber dan status verifikasi

Katalog terstruktur dan metadata lengkap berada pada `whoosh_connect_data_rute_resmi.js`. Sumber tarif, jaringan, rute, jam operasi, dan interval layanan didokumentasikan lebih lanjut di [DATA_SOURCE_REGISTER.md](./DATA_SOURCE_REGISTER.md). Daftar TransJakarta mencantumkan 7W Cawang–Stasiun Kereta Cepat Halim. Tarif LRT Cawang–Halim Rp7.100, tarif reguler TransJakarta Rp3.500, dan tarif ekonomis Rp2.000 pada jam yang ditentukan tercantum di halaman operator. Halte/operasi aktual, waktu tunggu, akses jalan kaki, dan quote online belum dibuktikan; data A3 tetap belum tersedia tanpa bukti. Rute OSRM profil `driving` hanya estimasi berkendara; hasil evaluasi lapangan masih menunggu observasi.
