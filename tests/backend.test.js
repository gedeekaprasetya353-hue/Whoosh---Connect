"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const test = require("node:test");
const {
  createApp,
  createExternalServices,
  getUsageStats,
  initializeDatabase,
  jakartaDateString,
  jakartaTimestamp,
  makePoolOptions,
  recordLogin
} = require("../server");
const { importUsageSessions, makeLegacyKey } = require("../scripts/import-usage-json");

class MockPool {
  constructor(queryHandler = async () => ({ rows: [] }), clientHandler = queryHandler) {
    this.calls = [];
    this.queryHandler = queryHandler;
    this.clientHandler = clientHandler;
    this.client = {
      query: async (sql, values = []) => {
        this.calls.push({ sql, values });
        return this.clientHandler(sql, values);
      },
      release: () => {}
    };
  }

  async query(sql, values = []) {
    this.calls.push({ sql, values });
    return this.queryHandler(sql, values);
  }

  async connect() {
    return this.client;
  }
}

async function withServer(options, callback) {
  const server = createApp(options).listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  const address = server.address();
  try {
    await callback(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
}

function fakeServices(overrides = {}) {
  return {
    resolveOrigin: async value => ({ latitude: -6.2, longitude: 106.8, source: value }),
    getOSRMRoutes: async () => [{
      mode: "DRIVE",
      modeLabel: "Kendaraan pribadi",
      summary: "Test road",
      durationSeconds: 600,
      distanceKm: 5,
      transferCount: 0,
      segments: [{ label: "Kendaraan pribadi", symbol: "K" }],
      geometry: "test-geometry"
    }],
    getOSRMConnectionLeg: async (origin, destination, label) => ({
      label,
      durationSeconds: 600,
      distanceKm: 5,
      geometry: "test-geometry"
    }),
    getOSRMComparison: async () => ({
      origin: { latitude: -6.2, longitude: 106.8 },
      stations: ["halim", "karawang", "padalarang", "tegaluar"].map(key => ({
        key,
        name: key,
        distanceKm: 5,
        durationSeconds: 600,
        latitude: -6.2,
        longitude: 106.8
      }))
    }),
    getHalimRouteOptions: async destination => ({
      routes: [{ id: "D1", destination }],
      warnings: ["Transit belum tersedia."],
      capturedAt: "2026-12-03"
    }),
    getWhooshSchedules: async (from, to, date) => ({
      trains: [{ trainCode: "TEST" }],
      checkedAt: jakartaTimestamp(),
      date,
      from,
      to
    }),
    ...overrides
  };
}

test("PostgreSQL configuration requires a URL and can enable verified SSL", () => {
  assert.throws(() => makePoolOptions({}), /DATABASE_URL/);
  assert.throws(
    () => makePoolOptions({ DATABASE_URL: "https://example.invalid/database" }),
    /PostgreSQL/
  );
  const options = makePoolOptions({
    DATABASE_URL: "postgresql://localhost/whoosh_connect",
    DATABASE_SSL: "true"
  });
  assert.equal(options.ssl.rejectUnauthorized, true);
  assert.equal(options.connectionTimeoutMillis, 10000);
});

test("schema initialization is transactional and only creates missing tables/indexes", async () => {
  const pool = new MockPool();
  await initializeDatabase(pool);
  assert.equal(pool.calls[0].sql, "BEGIN");
  assert.match(pool.calls[1].sql, /CREATE TABLE IF NOT EXISTS users/);
  assert.match(pool.calls[1].sql, /CREATE TABLE IF NOT EXISTS login_events/);
  assert.match(pool.calls[1].sql, /CREATE INDEX IF NOT EXISTS/);
  assert.doesNotMatch(pool.calls[1].sql, /\bDROP TABLE\b|\bDELETE FROM\b|\bTRUNCATE\b/i);
  assert.equal(pool.calls[2].sql, "COMMIT");
});

test("health endpoint checks the database but keeps its successful response contract", async () => {
  const pool = new MockPool(async sql => {
    assert.equal(sql, "SELECT 1");
    return { rows: [{ "?column?": 1 }] };
  });
  await withServer({ pool, services: fakeServices() }, async baseUrl => {
    const response = await fetch(`${baseUrl}/api/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      configured: true,
      mapProvider: "OpenStreetMap",
      routeProvider: "OSRM",
      transitAvailable: false,
      transitProvider: "none",
      transitNotice: "Feed transit gratis terverifikasi belum dikonfigurasi."
    });
  });

  const unavailablePool = new MockPool(async () => {
    throw new Error("database down");
  });
  await withServer({ pool: unavailablePool, services: fakeServices() }, async baseUrl => {
    const response = await fetch(`${baseUrl}/api/health`);
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: "Database belum tersedia." });
  });
});

test("login records normalized identity and a separate event with parameterized SQL", async () => {
  const pool = new MockPool(async sql => {
    if (/INSERT INTO users/.test(sql)) return { rows: [{ id: 12 }] };
    if (/INSERT INTO login_events/.test(sql)) return { rowCount: 1, rows: [] };
    return { rows: [] };
  });
  await recordLogin(pool, "Test User", "test@example.invalid");
  const userInsert = pool.calls.find(call => /INSERT INTO users/.test(call.sql));
  const eventInsert = pool.calls.find(call => /INSERT INTO login_events/.test(call.sql));
  assert.match(userInsert.sql, /VALUES \(\$1, \$2\)/);
  assert.deepEqual(userInsert.values, ["Test User", "test@example.invalid"]);
  assert.match(eventInsert.sql, /VALUES \(\$1, \$2\)/);
  assert.deepEqual(eventInsert.values, [12, "Test User"]);
  assert.equal(pool.calls[0].sql, "BEGIN");
  assert.equal(pool.calls.at(-1).sql, "COMMIT");
});

test("owner statistics aggregate names only and do not return email addresses", async () => {
  const pool = new MockPool(async sql => {
    if (/date_trunc/.test(sql)) {
      return { rows: [{ date: "2026-12-03", minute: "10:35", people: 1 }] };
    }
    return { rows: [{ namedUsers: 2 }] };
  });
  const stats = await getUsageStats(pool);
  assert.equal(stats.namedUsers, 2);
  assert.deepEqual(stats.activity[0], {
    day: "Kamis",
    date: "2026-12-03",
    time: "10:35 WIB",
    people: 1
  });
  assert.equal(JSON.stringify(stats).includes("@"), false);
});

test("login endpoint preserves response and rejects invalid input without writing", async () => {
  const pool = new MockPool(async sql => {
    if (/INSERT INTO users/.test(sql)) return { rows: [{ id: 7 }] };
    return { rowCount: 1, rows: [] };
  });
  await withServer({ pool, services: fakeServices() }, async baseUrl => {
    const invalid = await fetch(`${baseUrl}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "", email: "not-an-email" })
    });
    assert.equal(invalid.status, 400);
    assert.deepEqual(await invalid.json(), { error: "Masukkan nama terlebih dahulu." });
    assert.equal(pool.calls.length, 0);

    const response = await fetch(`${baseUrl}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "  Test   User ", email: "TEST@example.invalid" })
    });
    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), {
      name: "Test User",
      email: "test@example.invalid"
    });
  });
});

test("owner PIN endpoint handles missing, invalid, and valid PIN without exposing it", async () => {
  const pool = new MockPool(async sql => {
    if (/date_trunc/.test(sql)) return { rows: [] };
    return { rows: [{ namedUsers: 1 }] };
  });
  await withServer({ pool, services: fakeServices(), ownerPin: "local-test-pin" }, async baseUrl => {
    const invalid = await fetch(`${baseUrl}/api/owner/usage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: "wrong" })
    });
    assert.equal(invalid.status, 401);

    await new Promise(resolve => setTimeout(resolve, 1010));
    const valid = await fetch(`${baseUrl}/api/owner/usage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: "local-test-pin" })
    });
    assert.equal(valid.status, 200);
    const stats = await valid.json();
    assert.equal(stats.namedUsers, 1);
    assert.equal(JSON.stringify(stats).includes("local-test-pin"), false);
  });

  await withServer({ pool, services: fakeServices(), ownerPin: "" }, async baseUrl => {
    const response = await fetch(`${baseUrl}/api/owner/usage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: "local-test-pin" })
    });
    assert.equal(response.status, 503);
  });
});

test("public usage stays private and app files are served without exposing data files", async () => {
  const pool = new MockPool();
  await withServer({ pool, services: fakeServices() }, async baseUrl => {
    const usage = await fetch(`${baseUrl}/api/usage`);
    assert.equal(usage.status, 404);
    assert.deepEqual(await usage.json(), { error: "Statistik hanya tersedia untuk pemilik aplikasi." });

    for (const asset of ["/", "/app.js", "/route-saw.js", "/halim-comparison.js", "/research-location-config.js", "/whoosh_connect_data_rute_resmi.js"]) {
      assert.equal((await fetch(`${baseUrl}${asset}`)).status, 200, asset);
    }
    const researchConfig = await fetch(`${baseUrl}/research-location-config.js`);
    const researchConfigSource = await researchConfig.text();
    assert.match(researchConfigSource, /status: "needs_verification"/);
    assert.match(researchConfigSource, /Google Maps/);
    assert.match(researchConfigSource, /verificationStatus: "Perlu verifikasi"/);
    assert.match(researchConfigSource, /id: "simpang-cawang"/);
    assert.match(researchConfigSource, /id: "cawang-soetoyo-1"/);
    assert.match(researchConfigSource, /latitude: -6\.243972/);
    assert.match(researchConfigSource, /longitude: 106\.868361/);
    assert.match(researchConfigSource, /city: "Jakarta Timur"/);
    assert.match(researchConfigSource, /latitude: -6\.246111/);
    assert.match(researchConfigSource, /longitude: 106\.884194/);
    for (const privateFile of ["/.env", "/usage.json", "/schema.sql"]) {
      assert.equal((await fetch(`${baseUrl}${privateFile}`)).status, 404, privateFile);
    }
  });
});

test("routes endpoint keeps payload shape and does not invent transit results", async () => {
  const pool = new MockPool();
  const services = fakeServices();
  await withServer({ pool, services }, async baseUrl => {
    const drive = await fetch(`${baseUrl}/api/routes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        origin: "Test origin",
        station: "halim",
        modes: ["DRIVE"],
        preference: "time",
        originCoordinates: { latitude: -6.2, longitude: 106.8 }
      })
    });
    assert.equal(drive.status, 200);
    const result = await drive.json();
    assert.equal(result.routes[0].mode, "DRIVE");
    assert.deepEqual(result.transitRoutes, []);
    assert.deepEqual(result.warnings, []);

    const transitOnly = await fetch(`${baseUrl}/api/routes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ origin: "Test origin", station: "halim", modes: ["TRANSIT"] })
    });
    assert.equal(transitOnly.status, 200);
    const transit = await transitOnly.json();
    assert.deepEqual(transit.routes, []);
    assert.deepEqual(transit.transitRoutes, []);
    assert.match(transit.warnings[0], /belum tersedia/);

    const invalid = await fetch(`${baseUrl}/api/routes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ origin: "Test origin", station: "__proto__", modes: ["DRIVE"] })
    });
    assert.equal(invalid.status, 400);
    assert.deepEqual(await invalid.json(), {
      error: "Lokasi asal, stasiun, atau moda tidak valid."
    });
  });
});

test("routes endpoint uses coordinate-format fixtures and only returns a valid mocked OSRM route", async () => {
  const requests = [];
  const services = createExternalServices(async url => {
    requests.push(String(url));
    return {
      ok: true,
      json: async () => ({
        code: "Ok",
        routes: [{
          duration: 900,
          distance: 4200,
          geometry: "test-only-polyline",
          legs: [{ summary: "Mock OSRM response" }]
        }]
      })
    };
  });
  const originCoordinates = { latitude: -6.243972, longitude: 106.868361 };
  const destinationCoordinates = { latitude: -6.246111, longitude: 106.884194 };
  await withServer({ pool: new MockPool(), services }, async baseUrl => {
    const response = await fetch(`${baseUrl}/api/routes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        originCoordinates,
        destinationCoordinates,
        researchScenario: true,
        station: "halim",
        modes: ["DRIVE"]
      })
    });
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.routes.length, 1);
    assert.equal(result.routes[0].distanceKm, 4.2);
    assert.equal(result.routes[0].durationSeconds, 900);
    assert.match(requests[0], /106\.868361,-6\.243972;106\.884194,-6\.246111/);
    assert.equal(requests.some(url => url.includes("nominatim.openstreetmap.org")), false);
  });
});

test("routes endpoint returns a clear not-found response when geocoding returns no results", async () => {
  const services = createExternalServices(async () => ({
    ok: true,
    json: async () => []
  }));
  await withServer({ pool: new MockPool(), services }, async baseUrl => {
    const response = await fetch(`${baseUrl}/api/routes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ origin: "No matching place", station: "halim", modes: ["DRIVE"] })
    });
    assert.equal(response.status, 422);
    assert.deepEqual(await response.json(), {
      error: "Lokasi tidak ditemukan. Periksa nama atau gunakan koordinat lokasi yang sudah diverifikasi."
    });
  });
});

test("routes endpoint distinguishes geocoding provider failure from an empty search result", async () => {
  const services = createExternalServices(async () => {
    throw new TypeError("network failure detail");
  });
  await withServer({ pool: new MockPool(), services }, async baseUrl => {
    const response = await fetch(`${baseUrl}/api/routes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ origin: "Any place", station: "halim", modes: ["DRIVE"] })
    });
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), {
      error: "Tidak dapat menghubungi Nominatim OpenStreetMap. Periksa koneksi, lalu coba lagi."
    });
  });
});

test("routes endpoint rejects malformed coordinates before calling a provider", async () => {
  let requests = 0;
  const services = createExternalServices(async () => {
    requests += 1;
    throw new Error("provider must not be called");
  });
  await withServer({ pool: new MockPool(), services }, async baseUrl => {
    const response = await fetch(`${baseUrl}/api/routes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        station: "halim",
        modes: ["DRIVE"],
        originCoordinates: { latitude: "", longitude: 106.8 }
      })
    });
    assert.equal(response.status, 400);
    assert.equal(requests, 0);

    const missingDestination = await fetch(`${baseUrl}/api/routes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        originCoordinates: { latitude: 12.3456, longitude: 45.6789 },
        researchScenario: true,
        station: "halim",
        modes: ["DRIVE"]
      })
    });
    assert.equal(missingDestination.status, 400);
    assert.match((await missingDestination.json()).error, /asal dan tujuan penelitian/);
    assert.equal(requests, 0);
  });
});

test("routes endpoint rejects malformed provider routes instead of returning them", async () => {
  let providerResponse = {
    code: "Ok",
    routes: [{ duration: "unknown", distance: 4200, geometry: "invalid-route" }]
  };
  const services = createExternalServices(async () => ({
    ok: true,
    json: async () => providerResponse
  }));
  await withServer({ pool: new MockPool(), services }, async baseUrl => {
    const request = () => fetch(`${baseUrl}/api/routes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        originCoordinates: { latitude: 12.3456, longitude: 45.6789 },
        station: "halim",
        modes: ["DRIVE"]
      })
    });
    const malformed = await request();
    assert.equal(malformed.status, 502);
    assert.deepEqual(await malformed.json(), {
      error: "OSRM memberikan data rute yang tidak lengkap."
    });

    providerResponse = { code: "NoRoute", routes: [] };
    const noRoute = await request();
    assert.equal(noRoute.status, 422);
    assert.deepEqual(await noRoute.json(), {
      error: "OSRM tidak menemukan rute jalan kendaraan untuk titik tersebut."
    });
  });
});

test("compare endpoint keeps the origin/stations response contract", async () => {
  await withServer({ pool: new MockPool(), services: fakeServices() }, async baseUrl => {
    const response = await fetch(`${baseUrl}/api/compare`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ origin: "Test origin" })
    });
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.deepEqual(Object.keys(result), ["origin", "stations"]);
    assert.equal(result.stations.length, 4);
  });
});

test("compare endpoint accepts explicit coordinates without geocoding", async () => {
  const originCoordinates = { latitude: -6.243972, longitude: 106.868361 };
  let receivedCoordinates;
  const services = fakeServices({
    getOSRMComparison: async (origin, coordinates) => {
      assert.equal(origin, "Titik asal berkoordinat");
      receivedCoordinates = coordinates;
      return {
        origin: coordinates,
        stations: ["halim", "karawang", "padalarang", "tegaluar"].map(key => ({
          key, name: key, distanceKm: 5, durationSeconds: 600, latitude: -6.2, longitude: 106.8
        }))
      };
    }
  });
  await withServer({ pool: new MockPool(), services }, async baseUrl => {
    const response = await fetch(`${baseUrl}/api/compare`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ originCoordinates, researchScenario: true })
    });
    assert.equal(response.status, 200);
    assert.deepEqual(receivedCoordinates, originCoordinates);
  });
});

test("journey and Halim endpoints preserve frontend response fields and validations", async () => {
  await withServer({ pool: new MockPool(), services: fakeServices() }, async baseUrl => {
    const journey = await fetch(`${baseUrl}/api/journey`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        origin: "Origin",
        destination: "Destination",
        boardStation: "halim",
        alightStation: "karawang"
      })
    });
    assert.equal(journey.status, 200);
    const journeyData = await journey.json();
    for (const field of ["origin", "destination", "boardStation", "boardStationKey", "alightStation", "alightStationKey", "originLocation", "destinationLocation", "boardLocation", "alightLocation", "firstMile", "whoosh", "lastMile"]) {
      assert.ok(Object.hasOwn(journeyData, field), field);
    }
    assert.equal(journeyData.whoosh.scheduleVerified, false);

    const sameStations = await fetch(`${baseUrl}/api/journey`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ origin: "A", destination: "B", boardStation: "halim", alightStation: "halim" })
    });
    assert.equal(sameStations.status, 400);

    const halim = await fetch(`${baseUrl}/api/halim/routes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ destination: "Destination", departureTime: "" })
    });
    assert.equal(halim.status, 200);
    assert.deepEqual(Object.keys(await halim.json()), ["routes", "warnings", "capturedAt"]);

    const missingDestination = await fetch(`${baseUrl}/api/halim/routes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ destination: " " })
    });
    assert.equal(missingDestination.status, 400);
  });
});

test("KCIC schedule integration validates input and preserves response fields with a mocked provider", async () => {
  let requestedUrl;
  let requestedHeaders;
  const services = createExternalServices(async (url, options) => {
    requestedUrl = String(url);
    requestedHeaders = options.headers;
    return {
      ok: true,
      json: async () => ({ returnState: 0, data: [{ trainCode: "TEST" }] })
    };
  });
  const today = jakartaDateString();
  const result = await services.getWhooshSchedules("halim", "karawang", today);
  assert.deepEqual(Object.keys(result), ["trains", "checkedAt", "date"]);
  assert.equal(result.date, today);
  assert.equal(result.trains[0].trainCode, "TEST");
  assert.match(requestedUrl, /fromStationTelecode=IDHMA/);
  assert.match(requestedUrl, /toStationTelecode=IDKGA/);
  assert.equal(requestedHeaders.saleMode, "E");
  await assert.rejects(services.getWhooshSchedules("halim", "halim", today), /Rute atau tanggal/);
});

test("KCIC API endpoint forwards valid search and returns its legacy response shape", async () => {
  const services = fakeServices({
    getWhooshSchedules: async (from, to, date) => ({
      trains: [{ trainCode: "TEST" }],
      checkedAt: "2026-12-03T10:35:00+07:00",
      date
    })
  });
  await withServer({ pool: new MockPool(), services }, async baseUrl => {
    const response = await fetch(`${baseUrl}/api/whoosh-schedules`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ from: "halim", to: "karawang", date: "2026-12-03" })
    });
    assert.equal(response.status, 200);
    assert.deepEqual(Object.keys(await response.json()), ["trains", "checkedAt", "date"]);
  });
});

test("Nominatim adapter validates and caches geocoded locations without logging the query", async () => {
  let requests = 0;
  const services = createExternalServices(async (url, options) => {
    requests += 1;
    assert.match(String(url), /nominatim\.openstreetmap\.org\/search/);
    assert.equal(options.headers["User-Agent"], "WhoosConnect/0.1 (route planning app)");
    return {
      ok: true,
      json: async () => [{ lat: "-6.24", lon: "106.88" }]
    };
  });
  const first = await services.resolveOrigin("Test origin", null);
  const second = await services.resolveOrigin("Test origin", null);
  assert.deepEqual(first, { latitude: -6.24, longitude: 106.88 });
  assert.deepEqual(second, first);
  assert.equal(requests, 1);
  await assert.rejects(
    services.resolveOrigin("", { latitude: 100, longitude: 106 }),
    /Koordinat GPS tidak valid/
  );
});

test("OSRM route and comparison adapters preserve the data consumed by the frontend", async () => {
  const calls = [];
  const services = createExternalServices(async url => {
    calls.push(String(url));
    if (String(url).includes("/table/")) {
      return {
        ok: true,
        json: async () => ({
          code: "Ok",
          sources: [{ location: [106.8, -6.2] }],
          destinations: Array.from({ length: 4 }, (_, index) => ({ location: [106.9 + index, -6.3] })),
          durations: [[600, 700, 800, 900]],
          distances: [[5000, 6000, 7000, 8000]]
        })
      };
    }
    return {
      ok: true,
      json: async () => ({
        code: "Ok",
        routes: [{
          duration: 600,
          distance: 5000,
          geometry: "encoded-route",
          legs: [{ summary: "Test road" }]
        }]
      })
    };
  });
  const originCoordinates = { latitude: -6.2, longitude: 106.8 };
  const routes = await services.getOSRMRoutes(
    "Test origin",
    { latitude: -6.24, longitude: 106.88 },
    "time",
    originCoordinates
  );
  assert.equal(routes[0].mode, "DRIVE");
  assert.equal(routes[0].distanceKm, 5);
  assert.equal(routes[0].geometry, "encoded-route");

  const comparison = await services.getOSRMComparison("Test origin", originCoordinates);
  assert.equal(comparison.stations.length, 4);
  assert.deepEqual(Object.keys(comparison), ["origin", "stations"]);
  assert.equal(calls.length, 2);
});

test("Halim provider adapter retains the no-transit warning and route evidence fields", async () => {
  const services = createExternalServices(async url => {
    if (String(url).includes("nominatim.openstreetmap.org")) {
      return { ok: true, json: async () => [{ lat: "-6.3", lon: "106.9" }] };
    }
    return {
      ok: true,
      json: async () => ({
        code: "Ok",
        routes: [{
          duration: 900,
          distance: 7000,
          geometry: "encoded-route",
          legs: [{ summary: "Test road" }]
        }]
      })
    };
  });
  const result = await services.getHalimRouteOptions("Test destination");
  assert.equal(result.routes.length, 1);
  assert.equal(result.routes[0].origin, "halim");
  assert.equal(result.routes[0].totalDurationMinutes, null);
  assert.equal(result.routes[0].metrics.travelMinutes.dataType, "simulation");
  assert.ok(result.warnings.some(warning => warning.includes("feed jadwal transit gratis")));
});

test("body size and JSON parsing errors return JSON errors", async () => {
  await withServer({ pool: new MockPool(), services: fakeServices() }, async baseUrl => {
    const invalidJson = await fetch(`${baseUrl}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{"
    });
    assert.equal(invalidJson.status, 400);
    assert.ok((await invalidJson.json()).error);

    const largeBody = await fetch(`${baseUrl}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "x".repeat(9000), email: "a@example.invalid" })
    });
    assert.equal(largeBody.status, 413);
    assert.deepEqual(await largeBody.json(), { error: "Permintaan terlalu besar." });
  });
});

test("legacy usage import is idempotent and keeps email out of login event rows", async () => {
  const importedKeys = new Set();
  const pool = new MockPool(
    async () => ({ rows: [] }),
    async (sql, values) => {
      if (/INSERT INTO users/.test(sql)) return { rows: [{ id: 22 }] };
      if (/INSERT INTO login_events/.test(sql)) {
        assert.match(sql, /ON CONFLICT \(legacy_import_key\) DO NOTHING/);
        assert.doesNotMatch(sql, /email/i);
        assert.equal(values.length, 4);
        assert.equal(values[0], 22);
        const inserted = !importedKeys.has(values[3]);
        importedKeys.add(values[3]);
        return { rowCount: inserted ? 1 : 0, rows: [] };
      }
      return { rows: [] };
    }
  );
  const sessions = [{
    name: "Local Test",
    email: "local-test@example.invalid",
    day: "Kamis",
    date: "2026-12-03",
    time: "10:35:00",
    loggedAt: "2026-12-03T10:35:00+07:00"
  }, {
    name: "Legacy without email",
    day: "Kamis",
    date: "2026-12-03",
    time: "10:36:00",
    loggedAt: "2026-12-03T10:36:00+07:00"
  }];
  const first = await importUsageSessions(pool, sessions);
  const second = await importUsageSessions(pool, sessions);
  assert.deepEqual(first, { processed: 2, inserted: 2 });
  assert.deepEqual(second, { processed: 2, inserted: 0 });
  const missingEmailUser = pool.calls.find(call =>
    /INSERT INTO users/.test(call.sql) && /VALUES \(\$1, NULL/.test(call.sql)
  );
  assert.ok(missingEmailUser);
  assert.equal(missingEmailUser.values[0], "Legacy without email");
  assert.equal(missingEmailUser.values[1], "2026-12-03T03:36:00.000Z");
  const loggedAt = new Date(sessions[0].loggedAt).toISOString();
  const key = makeLegacyKey(sessions[0], 0, "Local Test", "local-test@example.invalid", loggedAt);
  assert.equal(key, makeLegacyKey(sessions[0], 0, "Local Test", "local-test@example.invalid", loggedAt));
  assert.notEqual(key, makeLegacyKey(sessions[0], 1, "Local Test", "local-test@example.invalid", loggedAt));
});

test("static frontend uses local data, no backend requests, and repository-relative assets", async () => {
  const index = await fs.readFile(path.join(__dirname, "..", "index.html"), "utf8");
  const appSource = await fs.readFile(path.join(__dirname, "..", "app.js"), "utf8");
  const halimComparisonSource = await fs.readFile(path.join(__dirname, "..", "halim-comparison.js"), "utf8");
  assert.match(index, /localStorage browser ini; data tidak dikirim ke server/i);
  assert.match(index, /bukan autentikasi aman/i);
  assert.match(index, /<script src="\.\/whoosh_connect_data_rute_resmi\.js"><\/script>/);
  assert.match(index, /<script src="\.\/research-location-config\.js"><\/script>/);
  assert.match(index, /<script src="\.\/app\.js"><\/script>/);
  assert.ok(index.indexOf('<script src="./research-location-config.js">') < index.indexOf('<script src="./app.js">'));
  assert.match(index, /family=DM\+Sans/);
  assert.match(index, /family=Manrope/);
  assert.match(index, /<header class="topbar">/);
  assert.match(index, /id="journey-origin"[^>]*required/);
  assert.match(index, /id="journey-destination"[^>]*required/);
  assert.doesNotMatch(index, /id="journey-origin"[^>]*readonly/i);
  assert.doesNotMatch(index, /id="journey-destination"[^>]*readonly/i);
  assert.match(index, /id="alternatives"[^>]*hidden/);
  assert.match(index, /id="information"[^>]*hidden/);
  assert.match(appSource, /https:\/\/unpkg\.com\/leaflet@1\.9\.4\/dist\/leaflet\.js/);
  assert.match(appSource, /script\.integrity = "sha256-20nQCchB9co0qIjJZRGuk2\/Z9VM\+kNiyxNV1lvTlZBo="/);
  assert.doesNotMatch(appSource, /leaflet\.polyline|L\.polyline|routing-machine/i);
  assert.match(appSource, /localStorage\.setItem\("whoosConnectName"/);
  assert.doesNotMatch(appSource, /fetch\s*\(/);
  assert.doesNotMatch(halimComparisonSource, /fetch\s*\(/);
  assert.match(index, /leaflet@1\.9\.4\/dist\/leaflet\.css/);
  assert.doesNotMatch(index, /route-saw\.js|halim-comparison\.js|kcic-search-form|journey-map|<section class="hero"/i);
});
