window.WHOOSH_RESEARCH_LOCATION_CONFIG = {
  verification: {
    status: "needs_verification",
    sourceName: "Koordinat Google Maps terdahulu dan koordinat yang diberikan pengguna",
    sourceUrl: "https://www.google.com/maps/dir/?api=1&origin=-6.243972%2C106.868361&destination=-6.246111%2C106.884194",
    verifiedAt: null
  },
  origin: {
    name: "Halte Cawang Sentral 1, Jakarta Timur",
    city: "Jakarta Timur",
    latitude: -6.243972,
    longitude: 106.868361,
    verificationStatus: "Perlu verifikasi"
  },
  destination: {
    name: "Stasiun Kereta Cepat Whoosh Halim",
    city: "Jakarta Timur",
    latitude: -6.246111,
    longitude: 106.884194,
    verificationStatus: "Perlu verifikasi"
  },
  mapLocations: [
    {
      id: "origin",
      name: "Halte Cawang Sentral 1, Jakarta Timur",
      kind: "halte",
      latitude: -6.243972,
      longitude: 106.868361,
      source: "Google Maps (koordinat terdahulu); koordinat diberikan kembali oleh pengguna",
      sourceDate: "2026-12-09 (diberikan kembali; bukti terdahulu 2026-12-06)",
      verificationStatus: "Perlu verifikasi"
    },
    {
      id: "lrt-cawang",
      name: "Stasiun LRT Cawang",
      kind: "stasiun",
      latitude: -6.24574487536181,
      longitude: 106.87129141874176,
      source: "Koordinat diberikan pengguna; belum diverifikasi secara independen",
      sourceDate: "2026-12-09",
      verificationStatus: "Perlu verifikasi"
    },
    {
      id: "lrt-halim",
      name: "Stasiun LRT Halim",
      kind: "stasiun",
      latitude: -6.245753337947579,
      longitude: 106.88738202676939,
      source: "Koordinat diberikan pengguna; belum diverifikasi secara independen",
      sourceDate: "2026-12-09",
      verificationStatus: "Perlu verifikasi"
    },
    {
      id: "simpang-cawang",
      name: "Halte Simpang Cawang",
      kind: "transfer",
      latitude: -6.244546025018732,
      longitude: 106.87594781000105,
      source: "Koordinat diberikan pengguna; belum diverifikasi secara independen",
      sourceDate: "2026-12-09",
      verificationStatus: "Perlu verifikasi"
    },
    {
      id: "cawang-soetoyo-1",
      name: "Halte Cawang Soetoyo 1",
      kind: "transfer",
      latitude: -6.24535068146981,
      longitude: 106.8754407253447,
      source: "Koordinat diberikan pengguna; belum diverifikasi secara independen",
      sourceDate: "2026-12-09",
      verificationStatus: "Perlu verifikasi"
    },
    {
      id: "destination",
      name: "Stasiun Kereta Cepat Whoosh Halim",
      kind: "destination",
      latitude: -6.246111,
      longitude: 106.884194,
      source: "Google Maps (koordinat terdahulu); koordinat diberikan kembali oleh pengguna",
      sourceDate: "2026-12-09 (diberikan kembali; bukti terdahulu 2026-12-06)",
      verificationStatus: "Perlu verifikasi"
    }
  ],
  routes: {
    A1: ["origin", "lrt-cawang", "lrt-halim", "destination"],
    A2: ["origin", "simpang-cawang", "cawang-soetoyo-1", "destination"],
    A3: ["origin", "destination"]
  }
};
