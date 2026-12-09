"use strict";

require("dotenv").config();

const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const http = require("node:http");
const path = require("node:path");
const express = require("express");
const { Pool } = require("pg");

const ROOT = __dirname;
const BODY_LIMIT = "8kb";
const STATIONS = Object.freeze({
  halim: { name: "Stasiun Kereta Cepat Halim", latitude: -6.2424, longitude: 106.8863 },
  karawang: { name: "Stasiun Kereta Cepat Karawang", latitude: -6.3486, longitude: 107.3001 },
  padalarang: { name: "Stasiun Kereta Cepat Padalarang", latitude: -6.8434, longitude: 107.4921 },
  tegaluar: { name: "Stasiun Kereta Cepat Tegalluar Summarecon", latitude: -6.974, longitude: 107.6897 }
});
const STATION_ORDER = ["halim", "karawang", "padalarang", "tegaluar"];
const STATION_CODES = Object.freeze({
  halim: "IDHMA",
  karawang: "IDKGA",
  padalarang: "IDPGA",
  tegaluar: "IDTLA"
});
const STATIC_FILES = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/app.js", ["app.js", "text/javascript; charset=utf-8"]],
  ["/route-saw.js", ["route-saw.js", "text/javascript; charset=utf-8"]],
  ["/halim-comparison.js", ["halim-comparison.js", "text/javascript; charset=utf-8"]],
  ["/research-location-config.js", ["research-location-config.js", "text/javascript; charset=utf-8"]],
  ["/whoosh_connect_data_rute_resmi.js", ["whoosh_connect_data_rute_resmi.js", "text/javascript; charset=utf-8"]]
]);

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function normalizeName(value) {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\x00-\x1f\x7f]/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 60)
    .trim();
}

function normalizeEmail(value) {
  if (typeof value !== "string") return "";
  return value.replace(/[\x00-\x20\x7f]/g, "").trim().toLowerCase();
}

function isValidEmail(email) {
  return email.length <= 254 &&
    /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i.test(email);
}

function validateCoordinates(coordinates) {
  const isCoordinateValue = value =>
    typeof value === "number" ||
    (typeof value === "string" && value.trim().length > 0);
  if (!coordinates || typeof coordinates !== "object" || Array.isArray(coordinates) ||
      !isCoordinateValue(coordinates.latitude) ||
      !isCoordinateValue(coordinates.longitude)) {
    throw httpError(400, "Koordinat GPS tidak lengkap.");
  }
  const latitude = Number(coordinates.latitude);
  const longitude = Number(coordinates.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
      latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    throw httpError(400, "Koordinat GPS tidak valid.");
  }
  return { latitude, longitude };
}

function jakartaDateParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date);
  return Object.fromEntries(parts.filter(part => part.type !== "literal").map(part => [part.type, part.value]));
}

function jakartaDateString(date = new Date()) {
  const parts = jakartaDateParts(date);
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function jakartaTimestamp(date = new Date()) {
  return new Date(date.getTime() + 7 * 60 * 60 * 1000).toISOString().replace("Z", "+07:00");
}

function makePoolOptions(environment = process.env) {
  const connectionString = environment.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL belum diatur.");
  let parsedUrl;
  try {
    parsedUrl = new URL(connectionString);
  } catch {
    throw new Error("DATABASE_URL tidak valid.");
  }
  if (!["postgres:", "postgresql:"].includes(parsedUrl.protocol)) {
    throw new Error("DATABASE_URL harus menggunakan PostgreSQL.");
  }

  const options = {
    connectionString,
    connectionTimeoutMillis: 10000,
    idleTimeoutMillis: 30000,
    query_timeout: 20000,
    statement_timeout: 20000,
    max: 10
  };
  if (environment.DATABASE_SSL === "true") {
    options.ssl = { rejectUnauthorized: environment.DATABASE_SSL_REJECT_UNAUTHORIZED !== "false" };
  } else if (environment.DATABASE_SSL === "false") {
    options.ssl = false;
  }
  return options;
}

function createPool(environment = process.env) {
  return new Pool(makePoolOptions(environment));
}

async function initializeDatabase(pool, schemaPath = path.join(ROOT, "schema.sql")) {
  const schema = await fs.readFile(schemaPath, "utf8");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(schema);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function recordLogin(pool, name, email) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const userResult = await client.query(
      `INSERT INTO users (name, email)
       VALUES ($1, $2)
       ON CONFLICT (email)
       DO UPDATE SET name = EXCLUDED.name, updated_at = NOW()
       RETURNING id`,
      [name, email]
    );
    const userId = userResult.rows[0]?.id;
    if (userId == null) throw new Error("Database did not return a user identifier.");
    await client.query(
      `INSERT INTO login_events (user_id, display_name)
       VALUES ($1, $2)`,
      [userId, name]
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function getUsageStats(pool) {
  const namedUsersResult = await pool.query(
    `SELECT COUNT(DISTINCT LOWER(BTRIM(display_name)))::int AS "namedUsers"
     FROM login_events`
  );
  const activityResult = await pool.query(
    `SELECT
       TO_CHAR(local_minute::date, 'YYYY-MM-DD') AS date,
       TO_CHAR(local_minute, 'HH24:MI') AS minute,
       COUNT(DISTINCT LOWER(BTRIM(display_name)))::int AS people
     FROM (
       SELECT date_trunc('minute', logged_at AT TIME ZONE 'Asia/Jakarta') AS local_minute,
              display_name
       FROM login_events
     ) AS local_events
     GROUP BY local_minute
     ORDER BY local_minute DESC
     LIMIT 8`
  );
  const dayFormatter = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    timeZone: "Asia/Jakarta"
  });
  return {
    namedUsers: Number(namedUsersResult.rows[0]?.namedUsers || 0),
    activity: activityResult.rows.map(row => ({
      day: dayFormatter.format(new Date(`${row.date}T00:00:00+07:00`)),
      date: row.date,
      time: `${row.minute} WIB`,
      people: Number(row.people)
    }))
  };
}

function safePinMatch(expected, provided) {
  if (typeof expected !== "string" || !expected || typeof provided !== "string") return false;
  const expectedBuffer = Buffer.from(expected, "utf8");
  const providedBuffer = Buffer.from(provided, "utf8");
  return expectedBuffer.length === providedBuffer.length &&
    crypto.timingSafeEqual(expectedBuffer, providedBuffer);
}

function createExternalServices(fetchImpl = globalThis.fetch) {
  const geocodeCache = new Map();
  let lastGeocodeAt = 0;

  async function requestJson(url, { headers = {}, timeoutMs = 25000, serviceName = "Layanan eksternal" } = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl(url, {
        headers,
        signal: controller.signal
      });
      if (!response.ok) {
        throw httpError(502, `${serviceName} sedang tidak tersedia (HTTP ${response.status}). Coba lagi nanti.`);
      }
      return await response.json();
    } catch (error) {
      if (error.status) throw error;
      if (error.name === "AbortError") {
        throw httpError(504, `${serviceName} tidak merespons tepat waktu. Coba lagi nanti.`);
      }
      if (error instanceof SyntaxError) {
        throw httpError(502, `${serviceName} mengembalikan respons yang tidak dapat dibaca.`);
      }
      throw httpError(502, `Tidak dapat menghubungi ${serviceName}. Periksa koneksi, lalu coba lagi.`);
    } finally {
      clearTimeout(timeout);
    }
  }

  async function resolveOrigin(origin, coordinates) {
    if (coordinates != null) return validateCoordinates(coordinates);
    if (geocodeCache.has(origin)) return geocodeCache.get(origin);

    const elapsed = Date.now() - lastGeocodeAt;
    if (elapsed < 1000) await new Promise(resolve => setTimeout(resolve, 1050 - elapsed));
    lastGeocodeAt = Date.now();

    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.search = new URLSearchParams({
      format: "jsonv2",
      limit: "1",
      countrycodes: "id",
      "accept-language": "id",
      q: origin
    });
    const locations = await requestJson(url, {
      headers: { "User-Agent": "WhoosConnect/0.1 (route planning app)" },
      timeoutMs: 20000,
      serviceName: "Nominatim OpenStreetMap"
    });
    if (!Array.isArray(locations)) {
      throw httpError(502, "Nominatim OpenStreetMap memberikan respons lokasi yang tidak valid.");
    }
    if (locations.length === 0) {
      throw httpError(422, "Lokasi tidak ditemukan. Periksa nama atau gunakan koordinat lokasi yang sudah diverifikasi.");
    }
    const rawLocation = locations[0];
    if (!rawLocation || rawLocation.lat == null || rawLocation.lon == null) {
      throw httpError(502, "Nominatim OpenStreetMap memberikan lokasi tanpa koordinat.");
    }
    const location = { latitude: Number(rawLocation.lat), longitude: Number(rawLocation.lon) };
    if (!Number.isFinite(location.latitude) || !Number.isFinite(location.longitude) ||
        location.latitude < -90 || location.latitude > 90 ||
        location.longitude < -180 || location.longitude > 180) {
      throw httpError(502, "Nominatim OpenStreetMap memberikan koordinat yang tidak valid.");
    }
    geocodeCache.set(origin, location);
    return location;
  }

  async function getOSRMRoutes(origin, station, preference, originCoordinates, destinationCoordinates) {
    const location = await resolveOrigin(origin, originCoordinates);
    const destination = destinationCoordinates == null ? validateCoordinates(station) : validateCoordinates(destinationCoordinates);
    const coordinates = `${location.longitude},${location.latitude};${destination.longitude},${destination.latitude}`;
    const url = `https://router.project-osrm.org/route/v1/driving/${coordinates}?alternatives=3&overview=full&geometries=polyline`;
    const result = await requestJson(url, {
      headers: { "User-Agent": "WhoosConnect/0.1 (route planning app)" },
      serviceName: "OSRM"
    });
    if (result?.code === "NoRoute" || result?.code === "NoSegment") {
      throw httpError(422, "OSRM tidak menemukan rute jalan kendaraan untuk titik tersebut.");
    }
    if (result?.code !== "Ok" || !Array.isArray(result.routes)) {
      throw httpError(502, "OSRM memberikan respons rute yang tidak valid.");
    }

    const routes = result.routes.filter(route =>
      Number.isFinite(route?.duration) && route.duration >= 0 &&
      Number.isFinite(route?.distance) && route.distance >= 0 &&
      typeof route.geometry === "string" && route.geometry.length > 0
    ).map(route => ({
      mode: "DRIVE",
      modeLabel: "Kendaraan pribadi",
      summary: route.legs?.[0]?.summary || "Rute kendaraan dari OpenStreetMap",
      durationSeconds: Number(route.duration),
      distanceKm: Number(route.distance) / 1000,
      transferCount: 0,
      segments: [{ label: "Kendaraan pribadi", symbol: "K" }],
      geometry: route.geometry
    }));
    if (routes.length === 0) {
      if (result.routes.length === 0) {
        throw httpError(422, "OSRM tidak menemukan rute jalan kendaraan untuk titik tersebut.");
      }
      throw httpError(502, "OSRM memberikan data rute yang tidak lengkap.");
    }
    if (preference === "distance") routes.sort((a, b) => a.distanceKm - b.distanceKm);
    if (preference === "time" || preference === "transfers") {
      routes.sort((a, b) => a.durationSeconds - b.durationSeconds);
    }
    return routes;
  }

  async function getOSRMConnectionLeg(originLocation, destinationLocation, label) {
    const coordinates = `${originLocation.longitude},${originLocation.latitude};${destinationLocation.longitude},${destinationLocation.latitude}`;
    const url = `https://router.project-osrm.org/route/v1/driving/${coordinates}?overview=full&geometries=polyline`;
    const result = await requestJson(url, { headers: { "User-Agent": "WhoosConnect/0.1 (route planning app)" } });
    if (result.code !== "Ok" || !Array.isArray(result.routes) || result.routes.length === 0) {
      throw new Error(`OSRM tidak menemukan sambungan jalan untuk ${label}.`);
    }
    const route = result.routes[0];
    return {
      label,
      durationSeconds: Number(route.duration),
      distanceKm: Number(route.distance) / 1000,
      geometry: route.geometry
    };
  }

  async function getOSRMComparison(origin, originCoordinates) {
    const location = await resolveOrigin(origin, originCoordinates);
    const coordinates = [
      `${location.longitude},${location.latitude}`,
      ...STATION_ORDER.map(key => `${STATIONS[key].longitude},${STATIONS[key].latitude}`)
    ].join(";");
    const url = `https://router.project-osrm.org/table/v1/driving/${coordinates}?sources=0&destinations=1;2;3;4&annotations=duration,distance`;
    const table = await requestJson(url, {
      headers: { "User-Agent": "WhoosConnect/0.1 (route planning app)" },
      serviceName: "OSRM"
    });
    if (table?.code !== "Ok" || !Array.isArray(table.durations) || !Array.isArray(table.distances)) {
      throw httpError(502, "OSRM tidak dapat membandingkan rute ke semua stasiun saat ini.");
    }

    const comparisons = [];
    for (let index = 0; index < STATION_ORDER.length; index += 1) {
      let distance = table.distances[0]?.[index];
      let duration = table.durations[0]?.[index];
      let snap = table.destinations?.[index]?.location;
      const key = STATION_ORDER[index];
      const snapIsValid = Array.isArray(snap) && snap.length >= 2 &&
        Number.isFinite(snap[0]) && snap[0] >= -180 && snap[0] <= 180 &&
        Number.isFinite(snap[1]) && snap[1] >= -90 && snap[1] <= 90;
      if (!Number.isFinite(distance) || distance < 0 ||
          !Number.isFinite(duration) || duration < 0 || !snapIsValid) {
        const fallbackRoutes = await getOSRMRoutes(origin, STATIONS[key], "balanced", location);
        if (fallbackRoutes.length === 0) continue;
        distance = fallbackRoutes[0].distanceKm * 1000;
        duration = fallbackRoutes[0].durationSeconds;
        snap = [STATIONS[key].longitude, STATIONS[key].latitude];
      }
      comparisons.push({
        key,
        name: STATIONS[key].name,
        distanceKm: Number(distance) / 1000,
        durationSeconds: Number(duration),
        latitude: Number(snap[1]),
        longitude: Number(snap[0])
      });
    }
    if (comparisons.length !== STATION_ORDER.length) {
      throw httpError(502, "OSRM tidak dapat mendeteksi rute ke semua stasiun. Coba lagi nanti.");
    }
    const candidateOriginSnap = table.sources?.[0]?.location;
    const originSnap = Array.isArray(candidateOriginSnap) && candidateOriginSnap.length >= 2 &&
      Number.isFinite(candidateOriginSnap[0]) && candidateOriginSnap[0] >= -180 && candidateOriginSnap[0] <= 180 &&
      Number.isFinite(candidateOriginSnap[1]) && candidateOriginSnap[1] >= -90 && candidateOriginSnap[1] <= 90
      ? candidateOriginSnap
      : [location.longitude, location.latitude];
    return {
      origin: { latitude: Number(originSnap[1]), longitude: Number(originSnap[0]) },
      stations: comparisons
    };
  }

  async function getHalimRouteOptions(destination) {
    const destinationLocation = await resolveOrigin(destination, null);
    const originLocation = { latitude: STATIONS.halim.latitude, longitude: STATIONS.halim.longitude };
    const destinationStation = {
      latitude: destinationLocation.latitude,
      longitude: destinationLocation.longitude
    };
    const capturedAt = jakartaDateString();
    const options = [];
    const warnings = [];
    try {
      const driveRoutes = await getOSRMRoutes(
        "Stasiun Kereta Cepat Halim",
        destinationStation,
        "balanced",
        originLocation
      );
      driveRoutes.forEach((route, index) => {
        const travelMinutes = Math.round((route.durationSeconds / 60) * 100) / 100;
        options.push({
          id: `D${index + 1}`,
          name: `Kendaraan pribadi · rute ${index + 1}`,
          origin: "halim",
          destination,
          sequence: `Stasiun Kereta Cepat Halim → Kendaraan pribadi → ${destination}`,
          transferPoints: [],
          roadSummary: route.summary,
          routeEvidence: { dataType: "simulation", source: "OSRM", capturedAt },
          source: "OSRM",
          capturedAt,
          totalDurationMinutes: null,
          transferCount: 0,
          metrics: {
            travelMinutes: { value: travelMinutes, dataType: "simulation", source: "OSRM", capturedAt },
            waitingMinutes: { value: null, dataType: "unverified", source: "", capturedAt: "" },
            walkingMinutes: { value: null, dataType: "unverified", source: "", capturedAt: "" },
            fareIdr: { value: null, dataType: "unverified", source: "", capturedAt: "" },
            accessibilityScore: { value: null, dataType: "unverified", source: "", capturedAt: "" }
          },
          providerDurationMinutes: travelMinutes,
          distanceKm: route.distanceKm,
          segments: route.segments
        });
      });
    } catch (error) {
      warnings.push(`OSRM tidak memberikan rute kendaraan: ${error.message}`);
    }
    warnings.push("Rute angkutan umum dari Stasiun Halim belum dihitung di aplikasi karena feed jadwal transit gratis yang tervalidasi belum tersedia. Gunakan sumber operator untuk memeriksa layanan.");
    return { routes: options, warnings, capturedAt };
  }

  async function getWhooshSchedules(from, to, date) {
    const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    if (!dateMatch ||
        !Object.hasOwn(STATION_CODES, from) ||
        !Object.hasOwn(STATION_CODES, to) ||
        from === to) {
      throw httpError(400, "Rute atau tanggal keberangkatan tidak valid.");
    }
    const [year, month, day] = dateMatch.slice(1).map(Number);
    const requestedDate = new Date(Date.UTC(year, month - 1, day));
    if (requestedDate.getUTCFullYear() !== year ||
        requestedDate.getUTCMonth() !== month - 1 ||
        requestedDate.getUTCDate() !== day) {
      throw httpError(400, "Rute atau tanggal keberangkatan tidak valid.");
    }
    const todayText = jakartaDateString();
    const [todayYear, todayMonth, todayDay] = todayText.split("-").map(Number);
    const today = Date.UTC(todayYear, todayMonth - 1, todayDay);
    const requested = requestedDate.getTime();
    if (requested < today || requested > today + 14 * 24 * 60 * 60 * 1000) {
      throw httpError(400, "Tanggal harus berada dalam rentang hari ini sampai 14 hari ke depan.");
    }

    const url = new URL("https://ticket.kcic.co.id/ticket/ticketCache/query");
    url.searchParams.set("trainDate", `${year}${String(month).padStart(2, "0")}${String(day).padStart(2, "0")}`);
    url.searchParams.set("fromStationTelecode", STATION_CODES[from]);
    url.searchParams.set("toStationTelecode", STATION_CODES[to]);
    const data = await requestJson(url, {
      headers: {
        "User-Agent": "WhoosConnect/0.1",
        saleMode: "E",
        languageCode: "id_ID",
        versionNo: "v1.0",
        platform: "web",
        appVersion: "1.2.002",
        appVersionCode: "35",
        deviceid: "00000000"
      },
      timeoutMs: 20000
    });
    if (Number(data.returnState) !== 0) {
      throw new Error(data.errorMessage || "KCIC belum dapat memberikan jadwal untuk pencarian ini.");
    }
    const trains = data.data == null ? [] : Array.isArray(data.data) ? data.data : [data.data];
    return { trains, checkedAt: jakartaTimestamp(), date };
  }

  return {
    resolveOrigin,
    getOSRMRoutes,
    getOSRMConnectionLeg,
    getOSRMComparison,
    getHalimRouteOptions,
    getWhooshSchedules
  };
}

function createApp({ pool, ownerPin = process.env.WHOOS_OWNER_PIN, services = createExternalServices() } = {}) {
  if (!pool) throw new Error("PostgreSQL pool wajib diberikan.");
  const app = express();
  let lastOwnerAttempt = 0;

  app.disable("x-powered-by");
  app.use((request, response, next) => {
    response.set("Cache-Control", "no-store");
    response.set("X-Content-Type-Options", "nosniff");
    next();
  });
  app.use(express.json({ limit: BODY_LIMIT, strict: true }));

  app.get("/api/health", async (request, response) => {
    try {
      await pool.query("SELECT 1");
      response.json({
        configured: true,
        mapProvider: "OpenStreetMap",
        routeProvider: "OSRM",
        transitAvailable: false,
        transitProvider: "none",
        transitNotice: "Feed transit gratis terverifikasi belum dikonfigurasi."
      });
    } catch {
      response.status(503).json({ error: "Database belum tersedia." });
    }
  });

  app.get("/api/usage", (request, response) => {
    response.status(404).json({ error: "Statistik hanya tersedia untuk pemilik aplikasi." });
  });

  app.post("/api/owner/usage", async (request, response) => {
    if (!ownerPin) {
      response.status(503).json({ error: "PIN pemilik belum diatur di environment." });
      return;
    }
    const now = Date.now();
    if (now - lastOwnerAttempt < 1000) {
      response.status(429).json({ error: "Tunggu sebentar sebelum mencoba lagi." });
      return;
    }
    lastOwnerAttempt = now;
    if (!safePinMatch(ownerPin, request.body?.pin)) {
      response.status(401).json({ error: "PIN pemilik tidak cocok." });
      return;
    }
    try {
      response.json(await getUsageStats(pool));
    } catch {
      response.status(500).json({ error: "Statistik tidak bisa dibuka saat ini." });
    }
  });

  app.post("/api/login", async (request, response) => {
    const name = normalizeName(request.body?.name);
    const email = normalizeEmail(request.body?.email);
    if (!name) {
      response.status(400).json({ error: "Masukkan nama terlebih dahulu." });
      return;
    }
    if (!isValidEmail(email)) {
      response.status(400).json({ error: "Masukkan alamat email yang valid." });
      return;
    }
    try {
      await recordLogin(pool, name, email);
      response.status(201).json({ name, email });
    } catch {
      response.status(500).json({ error: "Login belum berhasil dicatat. Coba lagi." });
    }
  });

  app.post("/api/routes", async (request, response) => {
    const origin = typeof request.body?.origin === "string" ? request.body.origin.trim() : "";
    const stationKey = request.body?.station;
    const station = Object.hasOwn(STATIONS, stationKey) ? STATIONS[stationKey] : null;
    let originCoordinates = null;
    let destinationCoordinates = null;
    try {
      if (request.body?.originCoordinates != null) {
        originCoordinates = validateCoordinates(request.body.originCoordinates);
      }
      if (request.body?.destinationCoordinates != null) {
        destinationCoordinates = validateCoordinates(request.body.destinationCoordinates);
      }
    } catch (error) {
      response.status(error.status || 400).json({ error: error.message });
      return;
    }
    const modes = Array.isArray(request.body?.modes)
      ? [...new Set(request.body.modes.filter(mode => ["TRANSIT", "DRIVE"].includes(mode)))]
      : [];
    if ((!origin && !originCoordinates) || !station || modes.length === 0) {
      response.status(400).json({ error: "Lokasi asal, stasiun, atau moda tidak valid." });
      return;
    }
    if (request.body?.researchScenario === true && (!originCoordinates || !destinationCoordinates)) {
      response.status(400).json({
        error: "Koordinat asal dan tujuan penelitian harus diisi serta diverifikasi sebelum mencari rute."
      });
      return;
    }
    if (origin.length > 300) {
      response.status(400).json({ error: "Alamat maksimal 300 karakter." });
      return;
    }
    const boundedOrigin = origin.slice(0, 300) || "Titik asal berkoordinat";
    const warnings = [];
    const transitRoutes = [];
    if (modes.includes("TRANSIT")) {
      warnings.push("Rute angkutan umum otomatis belum tersedia. OSM/Nominatim/OSRM gratis yang dipakai saat ini hanya mendukung pencarian lokasi dan rute jalan; feed jadwal transit gratis yang tervalidasi belum tersedia. Periksa rute dan jadwal pada sumber resmi operator.");
    }
    let routes = [];
    if (modes.includes("DRIVE")) {
      try {
        routes = await services.getOSRMRoutes(
          boundedOrigin,
          station,
          request.body?.preference,
          originCoordinates,
          destinationCoordinates
        );
      } catch (error) {
        response.status(error.status || 502).json({ error: error.message });
        return;
      }
    }
    const message = routes.length ? null : warnings[0] || "Tidak ada rute yang tersedia untuk pilihan tersebut.";
    response.json({ routes, transitRoutes, warnings, message });
  });

  app.post("/api/compare", async (request, response) => {
    const origin = typeof request.body?.origin === "string" ? request.body.origin.trim() : "";
    let originCoordinates = null;
    try {
      if (request.body?.originCoordinates != null) {
        originCoordinates = validateCoordinates(request.body.originCoordinates);
      }
    } catch (error) {
      response.status(error.status || 400).json({ error: error.message });
      return;
    }
    if (!origin && !originCoordinates) {
      response.status(400).json({ error: "Masukkan lokasi asal untuk membandingkan stasiun." });
      return;
    }
    if (request.body?.researchScenario === true && !originCoordinates) {
      response.status(400).json({
        error: "Koordinat asal penelitian harus diisi serta diverifikasi sebelum membandingkan stasiun."
      });
      return;
    }
    if (origin.length > 300) {
      response.status(400).json({ error: "Alamat maksimal 300 karakter." });
      return;
    }
    try {
      response.json(await services.getOSRMComparison(
        origin.slice(0, 300) || "Titik asal berkoordinat",
        originCoordinates
      ));
    } catch (error) {
      response.status(error.status || 502).json({ error: error.message });
    }
  });

  app.post("/api/journey", async (request, response) => {
    const origin = typeof request.body?.origin === "string" ? request.body.origin.trim() : "";
    const destination = typeof request.body?.destination === "string" ? request.body.destination.trim() : "";
    const boardKey = request.body?.boardStation;
    const alightKey = request.body?.alightStation;
    if (!origin || !destination ||
        !Object.hasOwn(STATIONS, boardKey) || !Object.hasOwn(STATIONS, alightKey)) {
      response.status(400).json({ error: "Lokasi asal, tujuan akhir, dan stasiun naik/turun harus diisi." });
      return;
    }
    if (boardKey === alightKey) {
      response.status(400).json({ error: "Pilih stasiun naik dan stasiun turun yang berbeda." });
      return;
    }
    if (origin.length > 300 || destination.length > 300) {
      response.status(400).json({ error: "Alamat maksimal 300 karakter." });
      return;
    }
    try {
      const originLocation = await services.resolveOrigin(origin, request.body?.originCoordinates);
      const destinationLocation = await services.resolveOrigin(destination, request.body?.destinationCoordinates);
      const boardStation = STATIONS[boardKey];
      const alightStation = STATIONS[alightKey];
      const firstMile = await services.getOSRMConnectionLeg(originLocation, boardStation, "Asal ke stasiun naik");
      const lastMile = await services.getOSRMConnectionLeg(alightStation, destinationLocation, "Stasiun turun ke tujuan");
      response.json({
        origin,
        destination,
        boardStation: boardStation.name,
        boardStationKey: boardKey,
        alightStation: alightStation.name,
        alightStationKey: alightKey,
        originLocation,
        destinationLocation,
        boardLocation: { latitude: boardStation.latitude, longitude: boardStation.longitude },
        alightLocation: { latitude: alightStation.latitude, longitude: alightStation.longitude },
        firstMile,
        whoosh: { label: "Whoosh", scheduleUrl: "https://ticket.kcic.co.id/webTrade/#/home/index", scheduleVerified: false },
        lastMile
      });
    } catch (error) {
      response.status(error.status || 502).json({ error: error.message });
    }
  });

  app.post("/api/whoosh-schedules", async (request, response) => {
    try {
      response.json(await services.getWhooshSchedules(
        request.body?.from,
        request.body?.to,
        request.body?.date
      ));
    } catch (error) {
      response.status(error.status || 502).json({
        error: error.status ? error.message : "Tidak dapat mengambil jadwal KCIC saat ini. Coba lagi atau buka portal tiket resmi."
      });
    }
  });

  app.post("/api/halim/routes", async (request, response) => {
    const destination = typeof request.body?.destination === "string" ? request.body.destination.trim() : "";
    if (!destination) {
      response.status(400).json({ error: "Masukkan tujuan akhir dari Stasiun Halim." });
      return;
    }
    if (destination.length > 300) {
      response.status(400).json({ error: "Tujuan maksimal 300 karakter." });
      return;
    }
    try {
      response.json(await services.getHalimRouteOptions(destination, request.body?.departureTime));
    } catch (error) {
      response.status(error.status || 502).json({ error: `Tidak dapat mencari rute dari Stasiun Halim: ${error.message}` });
    }
  });

  for (const [url, [filename, contentType]] of STATIC_FILES) {
    app.get(url, async (request, response, next) => {
      try {
        const contents = await fs.readFile(path.join(ROOT, filename));
        response.type(contentType).send(contents);
      } catch (error) {
        next(error);
      }
    });
  }

  app.use((request, response) => {
    if (request.method === "GET") {
      response.status(404).json({ error: "Tidak ditemukan." });
      return;
    }
    response.status(405).json({ error: "Metode tidak didukung." });
  });

  app.use((error, request, response, next) => {
    if (response.headersSent) {
      next(error);
      return;
    }
    if (error.type === "entity.too.large") {
      response.status(413).json({ error: "Permintaan terlalu besar." });
      return;
    }
    if (error.type === "entity.parse.failed") {
      response.status(400).json({ error: "JSON permintaan tidak valid." });
      return;
    }
    response.status(500).json({ error: "Terjadi kesalahan server." });
  });

  return app;
}

async function startServer() {
  let pool;
  try {
    pool = createPool();
    await pool.query("SELECT 1");
    const app = createApp({ pool });
    const port = Number(process.env.PORT || 4173);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error("PORT tidak valid.");
    }
    const server = http.createServer({
      headersTimeout: 10000,
      requestTimeout: 30000,
      keepAliveTimeout: 5000
    }, app);
    server.on("error", async error => {
      console.error(`Server gagal dijalankan (${error.code || "error"}).`);
      await pool.end();
      process.exitCode = 1;
    });
    server.listen(port, "0.0.0.0", () => {
      console.log(`Whoos Connect berjalan pada port ${port}.`);
    });
    const close = async () => {
      server.close(async () => {
        await pool.end();
        process.exit(0);
      });
    };
    process.once("SIGINT", close);
    process.once("SIGTERM", close);
  } catch (error) {
    console.error(`Backend tidak dapat dimulai: ${error.message}`);
    if (pool) await pool.end().catch(() => {});
    process.exitCode = 1;
  }
}

if (require.main === module) {
  startServer();
}

module.exports = {
  createApp,
  createExternalServices,
  createPool,
  getUsageStats,
  initializeDatabase,
  isValidEmail,
  jakartaDateString,
  jakartaTimestamp,
  makePoolOptions,
  normalizeEmail,
  normalizeName,
  recordLogin,
  safePinMatch
};
