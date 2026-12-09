
/*
 * WHOOSH CONNECT
 * DATA KORIDOR AKSES MENUJU STASIUN KCIC HALIM
 * Sumber: KCIC, LRT Jabodebek, MRT Jakarta, TransJakarta
 *
 * Catatan:
 * Biaya di sini hanya untuk akses menuju Halim, tidak termasuk tiket Whoosh.
 * Nilai lama yang belum diverifikasi ulang ditandai dan tidak boleh dipakai SAW.
 */

window.WHOOSH_OFFICIAL_ROUTE_DATA = {

  updatedAt: "2026-12-03",

  sources: [
    {
      name: "KCIC",
      url: "https://kcic.co.id/kcic-siaran-pers/kolaborasi-kcic-dengan-seluruh-stakeholder-untuk-tingkatkan-aksesibilitas-konektivitas-dan-integrasi-antarmoda-di-stasiun-halim/",
      description: "Publikasi konektivitas Stasiun Halim dan LRT Jabodebek melalui skybridge"
    },
    {
      name: "LRT Jabodebek",
      url: "https://lrtjabodebek.kai.id/informasi-tarif",
      description: "Informasi tarif LRT Jabodebek"
    },
    {
      name: "LRT Jabodebek — Stasiun Halim",
      url: "https://lrtjabodebek.kai.id/stations/halim",
      description: "Tarif per stasiun dan informasi Stasiun LRT Halim"
    },
    {
      name: "MRT Jakarta",
      url: "https://www.jakartamrt.co.id/id/tarif-mrt-jakarta",
      description: "Informasi tarif MRT Jakarta"
    },
    {
      name: "TransJakarta",
      url: "https://www.transjakarta.co.id/rute",
      description: "Daftar rute TransJakarta; 7W tercantum dari Cawang ke Stasiun Kereta Cepat Halim pada 5 Desember 2026"
    },
    {
      name: "Peta rute TransJakarta 7W",
      url: "https://smk.transjakarta.co.id/aset/berkas/rute/7W-20260606.jpeg",
      description: "Peta rute TransJakarta 7W Cawang–Stasiun Kereta Cepat Halim"
    },
    {
      name: "Tarif TransJakarta",
      url: "https://transjakarta.co.id/tentang/profil-perusahaan",
      description: "Tarif ekonomis Rp2.000 pukul 05.00–07.00 WIB dan tarif reguler Rp3.500 pukul 07.01–04.59 WIB"
    },
    {
      name: "Peta rute LRT Jabodebek",
      url: "https://lrtjabodebek.kai.id/informasi-peta-rute",
      description: "Jaringan stasiun, koridor, dan interval layanan LRT Jabodebek"
    },
    {
      name: "Bukti penawaran aplikasi belum diberikan",
      url: null,
      description: "Tarif dan waktu Gojek/Grab belum tersedia sampai bukti penawaran aplikasi atau observasi diberikan"
    },
    {
      name: "Gojek",
      url: "https://www.gojek.com/",
      description: "Informasi layanan Gojek; tarif aplikasi dibedakan dari estimasi Google Maps"
    },
    {
      name: "Google Maps",
      url: "https://maps.google.com/",
      description: "Estimasi waktu dan jarak rute; bukan data perjalanan aktual operator atau GoRide"
    },
    {
      name: "Google Earth",
      url: "https://earth.google.com/web/",
      description: "Pengukuran jarak menggunakan fitur Path; bukan hasil pengukuran lapangan"
    },
    {
      name: "Tarif GoRide yang diberikan",
      url: null,
      description: "Nilai tarif GoRide dari data yang diberikan; tanggal bukti penawaran belum tersedia"
    },
    {
      name: "Data penelitian yang diberikan",
      url: null,
      description: "Rincian akses jalan kaki yang diberikan; sumber eksternal dan tanggal pengambilan belum tersedia"
    },
    {
      name: "Grab",
      url: "https://www.grab.com/id/transport/",
      description: "Periksa penawaran tarif aktual di aplikasi penyedia"
    },
    {
      name: "OSRM",
      url: "https://project-osrm.org/",
      description: "Estimasi rute jalan dan durasi; tidak menyediakan tarif atau lalu lintas aktual"
    }
  ],

  routes: [

    // Koridor referensi ini memakai titik asal berbeda, bukan alternatif SAW yang sebanding.
    {
      id: "A1",
      title: "Dukuh Atas BNI → Stasiun KCIC Halim",
      origin: "Stasiun LRT Dukuh Atas BNI",
      destination: "Stasiun KCIC Halim",
      transitPoints: ["Cawang"],
      modes: ["LRT Jabodebek"],
      firstMode: "LRT Jabodebek",
      nextModes: [],
      arrivalPoint: "Stasiun LRT Halim / skybridge ke Stasiun KCIC Halim",
      total_access_transport_cost: null,

      fare: {
        nonPeak: 10000,
        peak: 13400,
        unit: "Rupiah per perjalanan",
        verificationStatus: "verified_official_page",
        scope: "Tarif LRT Jabodebek saja; tiket Whoosh tidak termasuk"
      },

      transfers: 0,
      duration: null,
      waitingTime: null,
      walkingDistance: null,
      durationStatus: "Belum diverifikasi",
      accessibilityStatus: "Perlu verifikasi",
      sources: [
        "Peta rute LRT Jabodebek",
        "LRT Jabodebek"
      ],
      dataStatus: "Tarif tercantum pada halaman resmi LRT; waktu dan aksesibilitas belum tersedia."
    },

    {
      id: "A2",
      title: "Bundaran HI Bank DKI → Stasiun KCIC Halim",
      origin: "Stasiun MRT Bundaran HI Bank DKI",
      destination: "Stasiun KCIC Halim",
      transitPoints: ["Dukuh Atas BNI"],
      modes: ["MRT Jakarta", "LRT Jabodebek"],
      firstMode: "MRT Jakarta",
      nextModes: ["LRT Jabodebek"],
      arrivalPoint: "Stasiun LRT Halim / skybridge ke Stasiun KCIC Halim",
      total_access_transport_cost: null,

      fare: {
        nonPeak: 13000,
        peak: 16400,
        unit: "Rupiah per perjalanan",
        verificationStatus: "needs_revalidation",
        scope: "Tarif gabungan MRT dan LRT dari workbook 2026-11-15; komponen MRT perlu diverifikasi ulang"
      },

      transfers: 0,
      duration: null,
      waitingTime: null,
      walkingDistance: null,
      durationStatus: "Belum diverifikasi",
      accessibilityStatus: "Perlu verifikasi",
      sources: [
        "MRT Jakarta",
        "Peta rute LRT Jabodebek",
        "LRT Jabodebek"
      ],
      dataStatus: "Nilai tarif MRT berasal dari data proyek lama dan belum diverifikasi ulang."
    },

    {
      id: "A3",
      title: "Cawang → Stasiun Kereta Cepat Halim",
      origin: "Cawang",
      destination: "Stasiun Kereta Cepat Halim",
      transitPoints: [],
      modes: ["TransJakarta 7W"],
      firstMode: "TransJakarta 7W",
      nextModes: [],
      arrivalPoint: "Stasiun Kereta Cepat Halim",
      total_access_transport_cost: null,

      fare: {
        nonPeak: null,
        peak: null,
        unit: "Rupiah per perjalanan",
        verificationStatus: "unavailable",
        scope: "Tarif rute 7W belum tersedia pada sumber yang diperiksa"
      },

      transfers: 0,
      duration: null,
      waitingTime: null,
      walkingDistance: null,
      durationStatus: "Belum diverifikasi",
      accessibilityStatus: "Perlu verifikasi",
      sources: [
        "TransJakarta"
      ],
      dataStatus: "Daftar resmi menyebut rute 7W Cawang–Stasiun Kereta Cepat Halim; tarif, durasi, dan detail halte belum tersedia."
    },
    {
      id: "A4",
      title: "Blok M BCA → Stasiun KCIC Halim",
      origin: "Stasiun MRT Blok M BCA",
      destination: "Stasiun KCIC Halim",
      transitPoints: ["Dukuh Atas BNI"],
      modes: ["MRT Jakarta", "LRT Jabodebek"],
      firstMode: "MRT Jakarta",
      nextModes: ["LRT Jabodebek"],
      arrivalPoint: "Stasiun LRT Halim / skybridge ke Stasiun KCIC Halim",
      total_access_transport_cost: null,
      fare: {
        nonPeak: 17000,
        peak: 20400,
        unit: "Rupiah per perjalanan",
        verificationStatus: "needs_revalidation",
        scope: "Tarif gabungan MRT dan LRT dari workbook 2026-11-15; komponen MRT perlu diverifikasi ulang"
      },
      transfers: 1,
      duration: null,
      waitingTime: null,
      walkingDistance: null,
      durationStatus: "Belum diverifikasi",
      accessibilityStatus: "Perlu verifikasi",
      sources: ["MRT Jakarta", "Peta rute LRT Jabodebek", "LRT Jabodebek"],
      dataStatus: "Nilai tarif MRT berasal dari data proyek lama dan belum diverifikasi ulang."
    }
  ],

  researchContext: {
    origin: "Halte Cawang Sentral 1, Jakarta Timur",
    destination: "Stasiun Kereta Cepat Whoosh Halim",
    exampleDepartureAt: "2026-12-03T10:35:00+07:00",
    observationWindow: "Hari kerja pukul 07.00–09.00 WIB"
  },

  searchCatalog: {
    defaultDestinationId: "halim",
    origins: [
      { id: "cawang-sentral-1", name: "Halte Cawang Sentral 1, Jakarta Timur" }
    ],
    destinations: [
      { id: "halim", name: "Stasiun Kereta Cepat Whoosh Halim" },
      { id: "karawang", name: "Stasiun Kereta Cepat Karawang" },
      { id: "padalarang", name: "Stasiun Kereta Cepat Padalarang" },
      { id: "tegaluar", name: "Stasiun Kereta Cepat Tegalluar Summarecon" }
    ],
    routeSets: [
      {
        id: "cawang-sentral-1-halim",
        originId: "cawang-sentral-1",
        destinationId: "halim",
        status: "available",
        alternativeIds: ["A1", "A2", "A3"]
      }
    ]
  },

  researchAlternatives: [
    {
      id: "A1",
      title: "LRT Jabodebek",
      capturedAt: null,
      origin: "Halte Cawang Sentral 1, Jakarta Timur",
      destination: "Stasiun Kereta Cepat Whoosh Halim",
      modes: ["Berjalan kaki", "LRT Jabodebek"],
      transitPoints: ["Stasiun LRT Cawang", "Stasiun LRT Halim"],
      transfers: 0,
      journeyDistance: {
        value: 4.31,
        unit: "km",
        status: "measured_on_map",
        source: "Google Earth",
        sourceUrl: "https://earth.google.com/web/",
        capturedAt: null,
        measurementMethod: "Diukur menggunakan fitur pengukuran Path pada Google Earth; bukan hasil pengukuran lapangan.",
        components: [
          { label: "Akses awal", value: 1.70 },
          { label: "Lintasan LRT", value: 1.91 },
          { label: "Akses akhir", value: 0.70 }
        ]
      },
      fare: {
        minimum: 7100,
        maximum: 7100,
        actual: null,
        unit: "Rupiah",
        atExampleDeparture: 7100,
        capturedAt: "2026-12-05",
        additionalAccessCost: null,
        components: [
          {
            name: "Tarif LRT Cawang–Halim",
            minimum: 7100,
            maximum: 7100,
            actual: null,
            condition: "Tarif resmi per perjalanan LRT; tidak termasuk biaya akses tambahan",
            dataType: "official",
            verificationStatus: "verified_official_page",
            source: "LRT Jabodebek — Stasiun Halim",
            sourceUrl: "https://lrtjabodebek.kai.id/stations/halim",
            capturedAt: "2026-12-05"
          }
        ]
      },
      timeBreakdown: {
        initialWalking: { minimum: 24, maximum: 24, status: "provided", source: "Data penelitian yang diberikan", capturedAt: null },
        waiting: { minimum: null, maximum: null, status: "unavailable" },
        mainTravel: { minimum: null, maximum: null, status: "unavailable" },
        transfer: { minimum: 0, maximum: 0, status: "known_no_transfer" },
        finalWalking: { minimum: 10, maximum: 10, status: "provided", source: "Data penelitian yang diberikan", capturedAt: null },
        totalMinutes: null
      },
      walkingComponents: {
        initial: { from: "Halte Cawang Sentral 1", to: "Stasiun LRT Cawang", distanceMeters: 1700, durationMinutes: 24, source: "Data penelitian yang diberikan", capturedAt: null },
        transfer: { from: "Tidak ada", to: "Tidak ada", distanceMeters: 0, durationMinutes: 0 },
        final: { from: "Stasiun LRT Halim", to: "Pintu masuk Stasiun Whoosh Halim", distanceMeters: 700, durationMinutes: 10, source: "Data penelitian yang diberikan", capturedAt: null },
        totalDistanceMeters: null
      },
      accessibilityStatus: "Belum diverifikasi",
      routeStatus: "Tarif LRT Rp7.100 bersumber dari operator. Durasi kereta belum terverifikasi; waktu akses jalan kaki ditampilkan terpisah.",
      verificationStatus: "needs_verification",
      legs: [
        {
          mode: "Berjalan kaki",
          from: "Halte Cawang Sentral 1",
          to: "Stasiun LRT Cawang",
          verificationStatus: "unavailable",
          statusText: "Data yang diberikan: 1,7 km dan 24 menit; sumber eksternal dan tanggal pengambilan belum tersedia."
        },
        {
          mode: "LRT Jabodebek",
          from: "Stasiun LRT Cawang",
          to: "Stasiun LRT Halim",
          verificationStatus: "verified_official_page",
          statusText: "Tarif relasi tercantum pada halaman resmi; jadwal dan waktu perjalanan tidak diperoleh."
        },
        {
          mode: "Berjalan kaki melalui akses penghubung",
          from: "Stasiun LRT Halim",
          to: "Pintu masuk Stasiun Whoosh Halim",
          verificationStatus: "needs_verification",
          statusText: "Data yang diberikan: 700 meter dan 10 menit; sumber eksternal dan tanggal pengambilan belum tersedia."
        }
      ],
      sources: ["LRT Jabodebek", "LRT Jabodebek — Stasiun Halim", "Peta rute LRT Jabodebek", "KCIC", "Data penelitian yang diberikan", "Google Earth"],
      sourceEvidence: [
        { source: "LRT Jabodebek", detail: "Catatan tarif Halim–Dukuh Atas BNI; bukan tarif alternatif A1", capturedAt: "2026-12-03" },
        { source: "LRT Jabodebek — Stasiun Halim", detail: "Tarif LRT Cawang–Halim Rp7.100", capturedAt: "2026-12-05" },
        { source: "Peta rute LRT Jabodebek", detail: "Informasi jaringan LRT", capturedAt: "2026-11-17" },
        { source: "KCIC", detail: "Konteks integrasi antarmoda", capturedAt: null },
        { source: "Data penelitian yang diberikan", detail: "Akses jalan kaki awal 24 menit/1,7 km dan akhir 10 menit/700 m", capturedAt: null },
        { source: "Google Earth", detail: "Total jarak 4,31 km: akses awal 1,70 km, lintasan LRT 1,91 km, dan akses akhir 0,70 km; diukur dengan fitur Path, bukan pengukuran lapangan", capturedAt: null }
      ],
      dataStatus: "Tarif operator Rp7.100 (diperiksa 5 Desember 2026). Akses jalan kaki diberikan sebagai data penelitian; durasi kereta dan tanggal sumber akses belum tersedia."
    },
    {
      id: "A2",
      title: "TransJakarta Bus 10 → Bus 7W",
      capturedAt: null,
      origin: "Halte Cawang Sentral 1, Jakarta Timur",
      destination: "Stasiun Kereta Cepat Whoosh Halim",
      modes: ["TransJakarta Bus 10", "TransJakarta Bus 7W"],
      transitPoints: ["Titik perpindahan Bus 10 ke Bus 7W belum tersedia"],
      transfers: 1,
      journeyDistance: {
        value: 2.90,
        unit: "km",
        status: "measured_on_map",
        source: "Google Earth",
        sourceUrl: "https://earth.google.com/web/",
        capturedAt: null,
        measurementMethod: "Diukur menggunakan fitur pengukuran Path pada Google Earth; bukan hasil pengukuran lapangan.",
        components: [
          { label: "Bus 10", value: 0.67 },
          { label: "Akses/perpindahan menuju Bus 7W", value: 0.29 },
          { label: "Bus 7W", value: 1.80 },
          { label: "Akses akhir", value: 0.14 }
        ]
      },
      fare: {
        minimum: 2000,
        maximum: 3500,
        actual: null,
        unit: "Rupiah",
        atExampleDeparture: 3500,
        capturedAt: "2026-12-05",
        additionalAccessCost: null,
        components: [
          {
            name: "Tarif ekonomis TransJakarta",
            minimum: 2000,
            maximum: 2000,
            actual: null,
            condition: "Hanya pukul 05.00–07.00 WIB",
            dataType: "official",
            verificationStatus: "verified_official_page",
            source: "Tarif TransJakarta",
            sourceUrl: "https://transjakarta.co.id/tentang/profil-perusahaan",
            capturedAt: "2026-12-05"
          },
          {
            name: "Tarif reguler TransJakarta",
            minimum: 3500,
            maximum: 3500,
            actual: null,
            condition: "Pukul 07.01–04.59 WIB; berlaku untuk contoh pukul 10.35 WIB",
            dataType: "official",
            verificationStatus: "verified_official_page",
            source: "Tarif TransJakarta",
            sourceUrl: "https://transjakarta.co.id/tentang/profil-perusahaan",
            capturedAt: "2026-12-05"
          }
        ]
      },
      timeBreakdown: {
        initialWalking: { minimum: null, maximum: null, status: "unavailable" },
        waiting: { minimum: null, maximum: null, status: "unavailable" },
        mainTravel: { minimum: null, maximum: null, status: "unavailable" },
        transfer: { minimum: null, maximum: null, status: "unavailable" },
        finalWalking: { minimum: null, maximum: null, status: "unavailable" },
        totalMinutes: 26,
        totalSource: "Google Maps",
        totalCapturedAt: null
      },
      walkingComponents: {
        initial: { from: "Halte Cawang Sentral 1", to: "Halte keberangkatan Bus 10 (belum tersedia)", distanceMeters: null, durationMinutes: null },
        transfer: { from: "Bus 10", to: "Bus 7W", distanceMeters: 290, durationMinutes: null, source: "Google Earth", capturedAt: null },
        final: { from: "Halte tujuan 7W", to: "Pintu masuk Stasiun Whoosh Halim", distanceMeters: 140, durationMinutes: null, source: "Google Earth", capturedAt: null },
        totalDistanceMeters: null
      },
      accessibilityStatus: "Belum diverifikasi",
      routeStatus: "Estimasi total Google Maps 26 menit. Total jarak 2,90 km diukur menggunakan fitur Path Google Earth; rincian waktu dan halte perpindahan belum tersedia.",
      verificationStatus: "needs_stop_and_operational_verification",
      legs: [
        {
          mode: "TransJakarta Bus 10",
          from: "Halte Cawang Sentral 1",
          to: "Titik transit menuju Bus 7W (belum tersedia)",
          verificationStatus: "unavailable",
          statusText: "Bus 10 digunakan sebelum Bus 7W; halte naik dan titik perpindahan belum tersedia."
        },
        {
          mode: "TransJakarta 7W",
          from: "Titik transit menuju Bus 7W (belum tersedia)",
          to: "Stasiun Kereta Cepat Halim",
          verificationStatus: "verified_route_listing",
          statusText: "Rute 7W tercantum pada daftar rute resmi yang diperiksa 5 Desember 2026; titik perpindahan dari Bus 10 belum diverifikasi."
        }
      ],
      sources: ["TransJakarta", "Peta rute TransJakarta 7W", "Tarif TransJakarta", "Google Maps", "Google Earth"],
      sourceEvidence: [
        { source: "TransJakarta", detail: "Daftar rute Bus 7W Cawang–Stasiun Kereta Cepat Halim", capturedAt: "2026-12-05" },
        { source: "Peta rute TransJakarta 7W", detail: "Peta rute 7W", capturedAt: null },
        { source: "Tarif TransJakarta", detail: "Tarif operator Rp2.000–Rp3.500", capturedAt: "2026-12-05" },
        { source: "Google Maps", detail: "Estimasi total perjalanan 26 menit", capturedAt: null },
        { source: "Google Earth", detail: "Total jarak 2,90 km: Bus 10 0,67 km, akses/perpindahan menuju Bus 7W 0,29 km, Bus 7W 1,80 km, dan akses akhir 0,14 km; diukur dengan fitur Path, bukan pengukuran lapangan", capturedAt: null }
      ],
      dataStatus: "Tarif operator Rp2.000–Rp3.500 (diperiksa 5 Desember 2026); estimasi total Google Maps 26 menit, tanggal bukti belum tersedia. Total jarak 2,90 km diukur dengan fitur Path Google Earth; tanggal bukti belum tersedia."
    },
    {
      id: "A3",
      title: "GoRide",
      capturedAt: null,
      origin: "Halte Cawang Sentral 1, Jakarta Timur",
      destination: "Stasiun Kereta Cepat Whoosh Halim",
      modes: ["Gojek GoRide"],
      transitPoints: [],
      transfers: 0,
      journeyDistance: {
        value: 3.5,
        unit: "km",
        status: "estimate",
        source: "Google Maps",
        sourceUrl: "https://maps.google.com/",
        capturedAt: "2026-12-09",
        measurementMethod: "Estimasi rute sepeda motor Google Maps; bukan hasil pengukuran lapangan atau perjalanan aktual GoRide."
      },
      fare: {
        minimum: 9200,
        maximum: 9200,
        actual: null,
        unit: "Rupiah",
        capturedAt: null,
        components: [
          { name: "GoRide Murah (tarif utama)", minimum: 9200, maximum: 9200, condition: "Tarif utama untuk perbandingan; tanggal bukti aplikasi belum tersedia", dataType: "app_quote", source: "Tarif GoRide yang diberikan", sourceUrl: null, capturedAt: null },
          { name: "GoRide Cepat", minimum: 13000, maximum: 13000, condition: "Tarif aplikasi yang diberikan; tanggal bukti belum tersedia", dataType: "app_quote", source: "Tarif GoRide yang diberikan", sourceUrl: null, capturedAt: null },
          { name: "GoRide Comfort", minimum: 18000, maximum: 18000, condition: "Tarif aplikasi yang diberikan; tanggal bukti belum tersedia", dataType: "app_quote", source: "Tarif GoRide yang diberikan", sourceUrl: null, capturedAt: null }
        ]
      },
      timeBreakdown: {
        initialWalking: { minimum: null, maximum: null, status: "unavailable" },
        waiting: { minimum: null, maximum: null, status: "unavailable" },
        mainTravel: { minimum: 7, maximum: 7, status: "estimate", source: "Google Maps", capturedAt: "2026-12-09" },
        transfer: { minimum: 0, maximum: 0, status: "known_no_transfer" },
        finalWalking: { minimum: null, maximum: null, status: "unavailable" },
        totalMinutes: 7,
        totalSource: "Google Maps",
        totalCapturedAt: "2026-12-09"
      },
      verificationStatus: "user_supplied_estimates",
      accessibilityStatus: "Belum tersedia",
      legs: [
        {
          mode: "Gojek GoRide",
          from: "Halte Cawang Sentral 1, Jakarta Timur",
          to: "Stasiun Kereta Cepat Whoosh Halim",
          verificationStatus: "user_supplied_estimates",
          statusText: "Tarif GoRide yang diberikan ditampilkan terpisah. Estimasi Google Maps rute sepeda motor 7 menit dan 3,5 km berasal dari screenshot 9 Desember 2026 pukul 10.16 WIB, bukan perjalanan aktual Gojek."
        }
      ],
      walkingComponents: {
        initial: { from: "Halte Cawang Sentral 1", to: "Titik penjemputan", distanceMeters: null, durationMinutes: null },
        transfer: { from: "Tidak ada", to: "Tidak ada", distanceMeters: 0, durationMinutes: 0 },
        final: { from: "Titik turun", to: "Pintu masuk Stasiun Whoosh Halim", distanceMeters: null, durationMinutes: null },
        totalDistanceMeters: null
      },
      sources: ["Gojek", "Tarif GoRide yang diberikan", "Google Maps"],
      sourceEvidence: [
        { source: "Gojek", detail: "Informasi layanan GoRide", capturedAt: null },
        { source: "Tarif GoRide yang diberikan", detail: "GoRide Murah Rp9.200, Cepat Rp13.000, dan Comfort Rp18.000", capturedAt: null },
        { source: "Google Maps", detail: "Estimasi waktu rute sepeda motor 7 menit; screenshot 9 Desember 2026 pukul 10.16 WIB", capturedAt: "2026-12-09" },
        { source: "Google Maps", detail: "Estimasi jarak rute sepeda motor 3,5 km; screenshot 9 Desember 2026 pukul 10.16 WIB", capturedAt: "2026-12-09" }
      ],
      routeStatus: "GoRide Murah Rp9.200 menjadi tarif utama. Waktu 7 menit dan jarak 3,5 km adalah estimasi Google Maps rute sepeda motor dari screenshot 9 Desember 2026 pukul 10.16 WIB, bukan data aktual GoRide.",
      dataStatus: "Estimasi Google Maps 7 menit dan 3,5 km berasal dari screenshot 9 Desember 2026 pukul 10.16 WIB. Tanggal bukti tarif aplikasi belum tersedia."
    }
  ],

  dataCatalog: [
    {
      id: "F-LRT-HALIM-DUKUH",
      category: "Data tarif transportasi",
      name: "Tarif LRT Halim–Dukuh Atas BNI",
      value: { nonPeak: 10000, peak: 13400 },
      unit: "Rupiah per perjalanan",
      source: "LRT Jabodebek",
      sourceUrl: "https://lrtjabodebek.kai.id/informasi-tarif",
      capturedAt: "2026-12-03",
      location: "Stasiun Halim ↔ Dukuh Atas BNI",
      method: "Transkripsi langsung tabel tarif resmi LRT, baris Halim dan kolom Dukuh Atas BNI.",
      limitations: "Tarif peak berlaku pada jam 06.00–08.59 dan 16.00–19.59; tidak berlaku pada Sabtu, Minggu, dan hari libur.",
      verificationStatus: "verified_official_page"
    },
    {
      id: "F-LRT-CAWANG-HALIM",
      category: "Data tarif transportasi",
      name: "Tarif LRT Cawang–Halim",
      value: { nonPeak: 7100, peak: 7100 },
      unit: "Rupiah per perjalanan LRT",
      source: "LRT Jabodebek",
      sourceUrl: "https://lrtjabodebek.kai.id/stations/halim",
      capturedAt: "2026-12-05",
      location: "Stasiun LRT Cawang → Stasiun LRT Halim",
      method: "Pemeriksaan halaman resmi Stasiun Halim yang mencantumkan tarif per stasiun Rp7.100 dan tabel tarif relasi Cawang–Halim.",
      limitations: "Hanya tarif segmen LRT; tidak mencakup biaya akses jalan kaki atau biaya akses tambahan. Tarif dan layanan perlu dicek kembali sebelum perjalanan.",
      verificationStatus: "verified_official_page"
    },
    {
      id: "F-MRT-RECORDED",
      category: "Data tarif transportasi",
      name: "Tarif MRT dari Bundaran HI/Blok M ke Dukuh Atas",
      value: { bundaranHIRecorded: 3000, blokMRecorded: 7000 },
      unit: "Rupiah per perjalanan",
      source: "MRT Jakarta (nilai yang sudah tercatat di workbook proyek)",
      sourceUrl: "https://www.jakartamrt.co.id/id/tarif-mrt-jakarta",
      capturedAt: "2026-11-15",
      location: "Bundaran HI Bank DKI / Blok M BCA → Dukuh Atas BNI",
      method: "Nilai disalin dari workbook sumber yang ada; halaman resmi saat audit hanya mengirim kerangka aplikasi dan tarif tidak berhasil dibaca ulang.",
      limitations: "Nilai tidak digunakan sebagai tarif terverifikasi hingga diperiksa kembali pada sumber MRT.",
      verificationStatus: "needs_revalidation"
    },
    {
      id: "F-TJ-7W",
      category: "Data tarif transportasi",
      name: "Tarif TransJakarta 7W Cawang–Stasiun Kereta Cepat Halim",
      value: { economic: 2000, regular: 3500 },
      unit: "Rupiah per perjalanan",
      source: "Tarif TransJakarta",
      sourceUrl: "https://transjakarta.co.id/tentang/profil-perusahaan",
      capturedAt: "2026-12-05",
      location: "Cawang → Stasiun Kereta Cepat Halim",
      method: "Pemeriksaan halaman resmi tarif TransJakarta: tarif ekonomis pukul 05.00–07.00 WIB dan tarif reguler pukul 07.01–04.59 WIB.",
      limitations: "Tarif operator umum; biaya akhir perjalanan/keberlakuan rute perlu dikonfirmasi saat perjalanan. Pada pukul 10.35 WIB berlaku tarif reguler.",
      verificationStatus: "verified_official_page"
    },
    {
      id: "F-ONLINE-MOTOR",
      category: "Data tarif transportasi",
      name: "Tarif GoRide Murah, Cepat, dan Comfort",
      value: { murah: 9200, cepat: 13000, comfort: 18000 },
      unit: "Rupiah per perjalanan",
      source: "Tarif GoRide yang diberikan",
      sourceUrl: null,
      capturedAt: null,
      location: "Halte Cawang Sentral 1 → Stasiun Kereta Cepat Whoosh Halim",
      method: "Nilai tarif diberikan dalam instruksi; bukti penawaran aplikasi tidak disertakan.",
      limitations: "Tanggal rekam belum tersedia; bukan jaminan tarif real-time atau biaya transaksi aktual.",
      verificationStatus: "user_supplied_not_verified"
    },
    {
      id: "F-ONLINE-CAR",
      category: "Data tarif transportasi",
      name: "Penawaran aplikasi taksi online (mobil)",
      value: null,
      unit: "Rupiah per perjalanan",
      source: "Bukti penawaran aplikasi belum diberikan",
      sourceUrl: null,
      capturedAt: null,
      location: "Halte Cawang Sentral 1 → Stasiun Kereta Cepat Whoosh Halim",
      method: "Belum ada bukti tarif dari aplikasi penyedia.",
      limitations: "Jangan mengisi atau menggunakan tarif sebelum pengguna memberikan bukti penawaran; tanggal penawaran harus dicatat.",
      verificationStatus: "unavailable"
    },
    {
      id: "N-LRT-STATIONS",
      category: "Data jaringan dan stasiun",
      name: "Jaringan LRT Jabodebek",
      value: { stationCount: 18, relevantStations: ["Halim", "Cawang", "Dukuh Atas BNI"] },
      unit: "Stasiun",
      source: "LRT Jabodebek",
      sourceUrl: "https://lrtjabodebek.kai.id/informasi-peta-rute",
      capturedAt: "2026-11-17",
      location: "Jabodebek",
      method: "Ekstraksi keterangan jaringan dan peta rute pada halaman resmi LRT.",
      limitations: "Rincian platform, waktu transfer, dan aksesibilitas tiap stasiun tidak dinilai.",
      verificationStatus: "verified_official_page"
    },
    {
      id: "R-TJ-7W",
      category: "Data rute transportasi",
      name: "TransJakarta feeder 7W",
      value: { routeCode: "7W", origin: "Cawang", destination: "Stasiun Kereta Cepat Halim" },
      unit: "Rute",
      source: "TransJakarta",
      sourceUrl: "https://www.transjakarta.co.id/rute",
      capturedAt: "2026-12-05",
      location: "Cawang–Halim",
      method: "Pemeriksaan daftar rute resmi terbaru yang mencantumkan 7W Cawang–Stasiun Kereta Cepat Halim; peta 7W juga tersedia.",
      limitations: "Daftar rute tidak memastikan halte yang tepat dari Halte Cawang Sentral 1 atau operasi aktual pada waktu keberangkatan. 8C tercantum sebagai Kebayoran Lama–Tanah Abang.",
      verificationStatus: "verified_route_listing"
    },
    {
      id: "R-LRT-CAWANG-HALIM",
      category: "Data jaringan dan rute transportasi",
      name: "Relasi LRT Cawang–Halim",
      value: { originStation: "Cawang", destinationStation: "Halim" },
      unit: "Relasi stasiun LRT",
      source: "LRT Jabodebek",
      sourceUrl: "https://lrtjabodebek.kai.id/stations/halim",
      capturedAt: "2026-12-05",
      location: "Jaringan LRT Jabodebek",
      method: "Pemeriksaan daftar stasiun pada tabel tarif resmi; kedua stasiun tersedia sebagai pasangan tarif.",
      limitations: "Daftar tarif bukan konfirmasi jadwal perjalanan; operasi, arah, dan akses transfer harus diperiksa kembali sebelum keberangkatan.",
      verificationStatus: "official_page_observed_needs_operational_confirmation"
    },
    {
      id: "R-ORIGIN-CAWANG-WALK",
      category: "Data rute transportasi",
      name: "Akses jalan kaki LRT via Stasiun Cawang dan Halim",
      value: {
        initial: { distanceMeters: 1700, durationMinutes: 24 },
        final: { distanceMeters: 700, durationMinutes: 10 }
      },
      unit: "Meter dan menit",
      source: "Data penelitian yang diberikan",
      sourceUrl: null,
      capturedAt: null,
      location: "Halte Cawang Sentral 1 → Stasiun LRT Cawang; Stasiun LRT Halim → pintu masuk Stasiun Whoosh Halim",
      method: "Nilai jarak dan waktu diberikan dalam instruksi; tidak ada bukti eksternal atau tanggal pengambilan.",
      limitations: "Belum diverifikasi independen dan tidak menunjukkan durasi perjalanan LRT.",
      verificationStatus: "user_supplied_not_verified"
    },
    {
      id: "O-HOURS",
      category: "Data jam operasional",
      name: "Jam operasional pada koridor akses Halim",
      value: null,
      unit: "Jam lokal",
      source: "KCIC, LRT Jabodebek, TransJakarta",
      sourceUrl: "https://lrtjabodebek.kai.id/informasi-peta-rute",
      capturedAt: "2026-11-17",
      location: "Koridor akses menuju Stasiun KCIC Halim",
      method: "Penelusuran halaman operator yang dirujuk dalam proyek.",
      limitations: "Jam operasional hari kerja/libur belum diperoleh dari sumber resmi yang dapat dibaca.",
      verificationStatus: "unavailable"
    },
    {
      id: "I-LRT-PEAK",
      category: "Data interval keberangkatan",
      name: "Headway LRT Jabodebek saat peak",
      value: { minutesFromCawangToDukuhAtas: 3, minutesFromCawangToJatimulyaOrHarjamukti: 6 },
      unit: "Menit antar kereta",
      source: "LRT Jabodebek",
      sourceUrl: "https://lrtjabodebek.kai.id/informasi-peta-rute",
      capturedAt: "2026-11-17",
      location: "Cawang–Dukuh Atas BNI dan Cawang–Jatimulya/Harjamukti",
      method: "Transkripsi keterangan headway pada halaman resmi peta rute LRT.",
      limitations: "Hanya berlaku pada jam peak menurut halaman; tanggal pembaruan konten tidak dicantumkan dan bukan jaminan headway saat perjalanan.",
      verificationStatus: "official_page_observed_needs_operational_confirmation"
    }
  ],

  sawWeightEvidence: null,

  sawCriteria: [
    { id: "C1", field: "total_access_transport_cost", label: "Biaya perjalanan", type: "cost", weight: null, rationale: "Biaya akses menuju Halim; tidak termasuk tiket Whoosh. Bobot menunggu hasil kuesioner." },
    { id: "C2", field: "totalDurationMinutes", label: "Total waktu perjalanan", type: "cost", weight: null, rationale: "Jumlah waktu utama, tunggu, perpindahan, dan berjalan kaki tanpa hitung ganda. Bobot menunggu hasil kuesioner." },
    { id: "C3", field: "accessibilityScore", label: "Aksesibilitas", type: "benefit", weight: null, rationale: "Skor memerlukan rubrik dan bukti yang konsisten. Bobot menunggu hasil kuesioner." },
    { id: "C4", field: "comfortScore", label: "Kenyamanan", type: "benefit", weight: null, rationale: "Skor memerlukan rubrik dan bukti yang konsisten. Bobot menunggu hasil kuesioner." }
  ],

  evaluationMetrics: [
    { id: "route-completeness", name: "Kelengkapan data alternatif", baseline: "Belum diukur untuk tiga alternatif dari asal yang sama", target: "3+ alternatif dengan semua kolom wajib dan sumber", method: "Jumlah kolom terisi dan bersumber ÷ jumlah kolom wajib." },
    { id: "source-verification", name: "Persentase data terverifikasi", baseline: "Belum diukur", target: "≥ 90% data yang dipakai rekomendasi berstatus verified", method: "Data verified ÷ seluruh data yang dipakai × 100%." },
    { id: "time-error", name: "Selisih durasi estimasi vs observasi", baseline: "Belum ada observasi", target: "MAPE ≤ 15% pada minimal 10 perjalanan tercatat", method: "Bandingkan estimasi dengan waktu perjalanan lapangan pada rute/tanggal yang sama." },
    { id: "fare-error", name: "Selisih biaya vs tarif resmi", baseline: "Belum diukur; sebagian tarif perlu diverifikasi ulang", target: "Selisih Rp0 untuk komponen tarif resmi yang dipakai", method: "Bandingkan setiap komponen dengan publikasi tarif operator pada tanggal perjalanan." },
    { id: "saw-readiness", name: "Keberhasilan SAW saat data lengkap", baseline: "Belum dapat dihitung karena data wajib kosong", target: "Peringkat terhitung hanya untuk 3+ rute dengan semua kriteria numeric dan verified", method: "Uji gerbang kelengkapan lalu cek matriks normalisasi, nilai preferensi, dan urutan." }
  ],

  risks: [
    { name: "Tarif atau jadwal berubah", likelihood: "Sedang", impact: "Biaya dan waktu yang ditampilkan tidak sesuai kondisi perjalanan.", mitigation: "Simpan tanggal pengambilan dan status verifikasi; arahkan pengguna ke halaman operator.", fallback: "Tandai data kedaluwarsa/belum tersedia dan jangan gunakan untuk SAW." },
    { name: "Rute atau titik transit tidak lengkap", likelihood: "Sedang", impact: "Alternatif dapat melewatkan segmen, halte, atau perpindahan.", mitigation: "Gunakan sumber rute operator dan tampilkan tiap segmen beserta sumber.", fallback: "Tampilkan pencarian rute eksternal; jangan menyajikan rute sebagai terverifikasi." },
    { name: "Internet/perangkat gagal", likelihood: "Sedang", impact: "Geocoding, peta, dan rute langsung tidak dapat dimuat.", mitigation: "Validasi error dan sediakan alamat yang dapat diketik serta tautan operator.", fallback: "Tampilkan data referensi yang tersimpan dengan tanggal/statusnya." },
    { name: "SAW dipengaruhi mutu data", likelihood: "Sedang", impact: "Peringkat dapat menyesatkan bila kriteria tidak sebanding atau tidak terverifikasi.", mitigation: "Gerbang kelengkapan 6 kriteria, bobot transparan, dan jejak sumber.", fallback: "Jangan hitung peringkat; tampilkan matriks dengan nilai kosong." },
    { name: "Pengguna salah menafsirkan rekomendasi", likelihood: "Sedang", impact: "Pengguna menganggap skor sebagai jaminan atau tiket Whoosh termasuk biaya.", mitigation: "Jelaskan cakupan, sumber, estimasi, dan keterbatasan tepat di hasil.", fallback: "Tampilkan peringatan dan tautan konfirmasi resmi." },
    { name: "Data aksesibilitas terbatas", likelihood: "Tinggi", impact: "Rute tidak cocok untuk pengguna dengan kebutuhan akses tertentu.", mitigation: "Audit lift, ramp, jalur pemandu, dan jalur bebas hambatan per segmen.", fallback: "Tandai belum diverifikasi dan jangan masukkan benefit aksesibilitas ke SAW." },
    { name: "Gangguan/darurat operasional", likelihood: "Rendah (perkiraan)", impact: "Rute atau layanan terhenti setelah rekomendasi diberikan.", mitigation: "Pantau pengumuman operator dan beri waktu pengambilan data.", fallback: "Ikuti petunjuk petugas dan kanal resmi; rekomendasi aplikasi tidak berlaku." }
  ],

  sawStatus: {
    calculated: false,
    message: "SAW penelitian utama dilakukan manual di Excel. Data aplikasi belum lengkap dan belum tervalidasi untuk menghitung peringkat."
  }

};
