const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const sourcePath = path.join(__dirname, "..", "whoosh_connect_data_rute_resmi.js");
const context = { window: {} };
vm.runInNewContext(fs.readFileSync(sourcePath, "utf8"), context, {
  filename: sourcePath
});

const data = context.window.WHOOSH_OFFICIAL_ROUTE_DATA;
const locationConfigPath = path.join(__dirname, "..", "research-location-config.js");
const locationContext = { window: {} };
vm.runInNewContext(fs.readFileSync(locationConfigPath, "utf8"), locationContext, {
  filename: locationConfigPath
});
const locationConfig = locationContext.window.WHOOSH_RESEARCH_LOCATION_CONFIG;

function createSearchHarness(savedProfile = {}) {
  const elements = new Map();
  const storedValues = new Map(Object.entries(savedProfile));
  const classes = new Set();
  const storage = {
    getItem(key) { return storedValues.has(key) ? storedValues.get(key) : null; },
    setItem(key, value) { storedValues.set(key, String(value)); },
    removeItem(key) { storedValues.delete(key); }
  };
  const defaultValues = {
    "journey-origin": "Halte Cawang Sentral 1, Jakarta Timur",
    "journey-destination": "halim"
  };
  const getElementById = id => {
    if (!elements.has(id)) {
      elements.set(id, {
        listeners: {},
        addEventListener(eventName, listener) { this.listeners[eventName] = listener; },
        querySelectorAll() { return []; },
        setAttribute() {},
        scrollIntoView() {},
        focus() {},
        reportValidity() { this.reportedValidity = true; return true; },
        checkValidity() {
          return id === "login-email"
            ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.value)
            : Boolean(this.value.trim());
        },
        hidden: id === "alternatives" || id === "information",
        innerHTML: "",
        textContent: "",
        value: defaultValues[id] || ""
      });
    }
    return elements.get(id);
  };
  const appContext = {
    document: {
      body: { classList: { add(value) { classes.add(value); }, remove(value) { classes.delete(value); } } },
      addEventListener() {},
      getElementById
    },
    localStorage: storage,
    window: { WHOOSH_OFFICIAL_ROUTE_DATA: data, location: { hash: "" } }
  };
  const appPath = path.join(__dirname, "..", "app.js");
  vm.runInNewContext(fs.readFileSync(appPath, "utf8"), appContext, { filename: appPath });
  ["alternatives", "information", "alternatives-status", "route-list", "source-list"].forEach(getElementById);
  return {
    elements,
    classes,
    storage,
    location: appContext.window.location,
    submit() {
      elements.get("journey-search").listeners.submit({ preventDefault() {} });
    },
    login(name, email) {
      getElementById("login-name").value = name;
      getElementById("login-email").value = email;
      getElementById("login-form").listeners.submit({ preventDefault() {} });
    },
    logout() {
      elements.get("profile-logout").listeners.click();
    },
    edit(id, value) {
      const input = elements.get(id);
      input.value = value;
      input.listeners[id === "journey-destination" ? "change" : "input"]({ target: input });
    }
  };
}

function renderRouteCards() {
  const harness = createSearchHarness();
  harness.submit();
  return harness.elements.get("route-list").innerHTML.split(/(?=<article class="comparison-card">)/).filter(Boolean);
}

test("research alternatives retain the fixed Cawang Sentral 1 to Halim endpoints", () => {
  assert.deepEqual(
    [...data.researchAlternatives.map(route => route.id)],
    ["A1", "A2", "A3"]
  );
  assert.ok(data.researchAlternatives.every(route =>
    route.origin === "Halte Cawang Sentral 1, Jakarta Timur" &&
    route.destination === "Stasiun Kereta Cepat Whoosh Halim" &&
    Array.isArray(route.legs)
  ));
});

test("search catalog lists all Whoosh stations but only registers the research pair", () => {
  assert.deepEqual(
    [...data.searchCatalog.destinations.map(station => station.id)],
    ["halim", "karawang", "padalarang", "tegaluar"]
  );
  assert.deepEqual(
    [...data.searchCatalog.origins.map(origin => origin.id)],
    ["cawang-sentral-1"]
  );
  assert.deepEqual(
    [...data.searchCatalog.routeSets.map(route => [
      route.originId,
      route.destinationId,
      route.status,
      [...route.alternativeIds]
    ])],
    [["cawang-sentral-1", "halim", "available", ["A1", "A2", "A3"]]]
  );
});

test("destination selector is populated from the central catalog", () => {
  const harness = createSearchHarness();
  const destination = harness.elements.get("journey-destination");
  const originOptions = harness.elements.get("journey-origin-options");

  assert.equal(destination.value, "halim");
  for (const station of data.searchCatalog.destinations) {
    assert.match(destination.innerHTML, new RegExp(station.id));
    assert.match(destination.innerHTML, new RegExp(station.name));
  }
  assert.match(originOptions.innerHTML, /Halte Cawang Sentral 1/);
});

test("browser login stores the profile locally and opens the application home", () => {
  const harness = createSearchHarness();
  harness.login("  Pengguna Lokal ", "PENGGUNA@CONTOH.ID");

  assert.equal(harness.storage.getItem("whoosConnectName"), "Pengguna Lokal");
  assert.equal(harness.storage.getItem("whoosConnectEmail"), "pengguna@contoh.id");
  assert.equal(harness.location.hash, "#home");
  assert.ok(harness.classes.has("authenticated"));
  assert.equal(harness.elements.get("profile-name").textContent, "Pengguna Lokal");
  assert.equal(harness.elements.get("profile-email").textContent, "pengguna@contoh.id");
});

test("invalid browser login is rejected without persisting profile data", () => {
  const harness = createSearchHarness();
  harness.login("Pengguna", "bukan-email");

  assert.equal(harness.storage.getItem("whoosConnectName"), null);
  assert.equal(harness.storage.getItem("whoosConnectEmail"), null);
  assert.equal(harness.elements.get("login-error").hidden, false);
  assert.equal(harness.location.hash, "");
  assert.ok(!harness.classes.has("authenticated"));
});

test("logout removes the locally stored profile and returns to login", () => {
  const harness = createSearchHarness();
  harness.login("Pengguna", "pengguna@contoh.id");
  harness.logout();

  assert.equal(harness.storage.getItem("whoosConnectName"), null);
  assert.equal(harness.storage.getItem("whoosConnectEmail"), null);
  assert.ok(!harness.classes.has("authenticated"));
});

test("saved browser profile restores the application on reload", () => {
  const harness = createSearchHarness({
    whoosConnectName: "Pengguna Tersimpan",
    whoosConnectEmail: "tersimpan@contoh.id"
  });

  assert.ok(harness.classes.has("authenticated"));
  assert.equal(harness.elements.get("profile-name").textContent, "Pengguna Tersimpan");
  assert.equal(harness.elements.get("profile-email").textContent, "tersimpan@contoh.id");
});

test("legacy provider module degrades cleanly when its SAW context is unavailable", () => {
  const modulePath = path.join(__dirname, "..", "halim-comparison.js");
  const button = { disabled: false };
  const form = { querySelector() { return button; } };
  const status = { textContent: "" };
  const moduleContext = {
    window: { WHOOSH_SAW: null },
    document: {
      getElementById(id) {
        return id === "halim-route-search" ? form : status;
      }
    }
  };

  assert.doesNotThrow(() => vm.runInNewContext(
    fs.readFileSync(modulePath, "utf8"),
    moduleContext,
    { filename: modulePath }
  ));
  assert.equal(button.disabled, true);
  assert.match(status.textContent, /Modul SAW tidak berhasil dimuat/);
});

test("SAW criteria follow the four research criteria without default weights", () => {
  assert.deepEqual(
    [...data.sawCriteria.map(criterion => [criterion.id, criterion.type])],
    [["C1", "cost"], ["C2", "cost"], ["C3", "benefit"], ["C4", "benefit"]]
  );
  assert.ok(data.sawCriteria.every(criterion => criterion.weight === null));
  assert.equal(data.sawWeightEvidence, null);
});

test("A1 and A2 show the supplied route data without inventing missing components", () => {
  const [lrt, transjakarta] = data.researchAlternatives;

  assert.equal(lrt.fare.minimum, 7100);
  assert.equal(lrt.fare.maximum, 7100);
  assert.equal(lrt.fare.actual, null);
  assert.equal(lrt.journeyDistance.value, 4.31);
  assert.equal(lrt.journeyDistance.source, "Google Earth");
  assert.equal(lrt.journeyDistance.capturedAt, null);
  assert.deepEqual(
    [...lrt.journeyDistance.components.map(component => [component.label, component.value])],
    [["Akses awal", 1.70], ["Lintasan LRT", 1.91], ["Akses akhir", 0.70]]
  );
  assert.equal(lrt.journeyDistance.components.reduce((total, component) => total + component.value, 0), 4.31);
  assert.equal(lrt.walkingComponents.initial.distanceMeters, 1700);
  assert.equal(lrt.walkingComponents.initial.durationMinutes, 24);
  assert.equal(lrt.walkingComponents.final.distanceMeters, 700);
  assert.equal(lrt.walkingComponents.final.durationMinutes, 10);
  assert.equal(lrt.timeBreakdown.mainTravel.minimum, null);
  assert.equal(lrt.timeBreakdown.totalMinutes, null);

  assert.equal(transjakarta.fare.minimum, 2000);
  assert.equal(transjakarta.fare.maximum, 3500);
  assert.equal(transjakarta.fare.actual, null);
  assert.deepEqual([...transjakarta.modes], ["TransJakarta Bus 10", "TransJakarta Bus 7W"]);
  assert.equal(transjakarta.transfers, 1);
  assert.equal(transjakarta.journeyDistance.value, 2.90);
  assert.equal(transjakarta.journeyDistance.source, "Google Earth");
  assert.equal(transjakarta.journeyDistance.capturedAt, null);
  assert.deepEqual(
    [...transjakarta.journeyDistance.components.map(component => [component.label, component.value])],
    [["Bus 10", 0.67], ["Akses/perpindahan menuju Bus 7W", 0.29], ["Bus 7W", 1.80], ["Akses akhir", 0.14]]
  );
  assert.equal(transjakarta.journeyDistance.components.reduce((total, component) => total + component.value, 0), 2.90);
  assert.equal(transjakarta.walkingComponents.transfer.distanceMeters, 290);
  assert.equal(transjakarta.walkingComponents.final.distanceMeters, 140);
  assert.equal(transjakarta.timeBreakdown.totalMinutes, 26);
  assert.equal(transjakarta.timeBreakdown.totalSource, "Google Maps");
  assert.equal(transjakarta.timeBreakdown.totalCapturedAt, null);
  assert.equal(transjakarta.journeyDistance.value, 2.90);

  const [lrtCard, transjakartaCard] = renderRouteCards();
  assert.match(lrtCard, /<dt>Jarak perjalanan<\/dt><dd>4,31 km<\/dd>/);
  assert.match(lrtCard, /Total: 4,31 km · Sumber: <a href="https:\/\/earth\.google\.com\/web\/"/);
  assert.match(lrtCard, /Akses awal: 1,70 km/);
  assert.match(lrtCard, /Lintasan LRT: 1,91 km/);
  assert.match(lrtCard, /Akses akhir: 0,70 km/);
  assert.match(lrtCard, /fitur pengukuran Path pada Google Earth; bukan hasil pengukuran lapangan/);
  assert.match(transjakartaCard, /<dt>Jarak perjalanan<\/dt><dd>2,90 km<\/dd>/);
  assert.match(transjakartaCard, /Bus 10: 0,67 km/);
  assert.match(transjakartaCard, /Akses\/perpindahan menuju Bus 7W: 0,29 km/);
  assert.match(transjakartaCard, /Bus 7W: 1,80 km/);
  assert.match(transjakartaCard, /Akses akhir: 0,14 km/);
  assert.match(transjakartaCard, /Perpindahan: 290 m; durasi belum tersedia/);
  assert.match(transjakartaCard, /Akses akhir: 140 m; durasi belum tersedia/);
  assert.doesNotMatch(transjakartaCard, /jarak belum tersedia/);
  const accessDetails = transjakartaCard.split("<h4>Rincian akses berjalan kaki<\/h4>")[1]
    .split("<h4>Jarak perjalanan<\/h4>")[0];
  assert.match(accessDetails, /Perpindahan:<\/strong> Bus 10 → Bus 7W; 290 m; durasi belum tersedia/);
  assert.match(accessDetails, /Akses akhir:<\/strong> Halte tujuan 7W → Pintu masuk Stasiun Whoosh Halim; 140 m; durasi belum tersedia/);
  assert.doesNotMatch(accessDetails, /Akses awal:/);
});

test("source evidence keeps independent capture dates and marks missing dates clearly", () => {
  const [lrt, transjakarta, goRide] = data.researchAlternatives;

  assert.deepEqual(
    [...lrt.sourceEvidence.map(item => [item.source, item.capturedAt])],
    [
      ["LRT Jabodebek", "2026-12-03"],
      ["LRT Jabodebek — Stasiun Halim", "2026-12-05"],
      ["Peta rute LRT Jabodebek", "2026-11-17"],
      ["KCIC", null],
      ["Data penelitian yang diberikan", null],
      ["Google Earth", null]
    ]
  );
  assert.equal(transjakarta.sourceEvidence.find(item => item.source === "TransJakarta").capturedAt, "2026-12-05");
  assert.equal(transjakarta.sourceEvidence.find(item => item.source === "Tarif TransJakarta").capturedAt, "2026-12-05");
  assert.equal(transjakarta.sourceEvidence.find(item => item.source === "Google Maps").capturedAt, null);
  assert.equal(goRide.sourceEvidence.filter(item => item.source === "Google Maps").length, 2);
  assert.ok(goRide.sourceEvidence
    .filter(item => item.source === "Google Maps")
    .every(item => item.capturedAt === "2026-12-09"));

  const [lrtCard, transjakartaCard, goRideCard] = renderRouteCards();
  assert.match(lrtCard, /2026-12-03/);
  assert.match(lrtCard, /2026-12-05/);
  assert.match(lrtCard, /Tanggal bukti belum tersedia/);
  assert.match(transjakartaCard, /Estimasi total perjalanan 26 menit\. Tanggal bukti belum tersedia/);
  assert.match(transjakartaCard, /2026-12-05/);
  assert.match(goRideCard, /GoRide Murah \(tarif utama\)/);
  assert.match(goRideCard, /GoRide Cepat/);
  assert.match(goRideCard, /GoRide Comfort/);
  assert.match(goRideCard, /Estimasi waktu rute sepeda motor 7 menit; screenshot 9 Desember 2026 pukul 10\.16 WIB\. 2026-12-09/);
  assert.match(goRideCard, /Estimasi jarak rute sepeda motor 3,5 km; screenshot 9 Desember 2026 pukul 10\.16 WIB\. 2026-12-09/);
});

test("A3 uses only GoRide and keeps its app fare separate from Google Maps estimates", () => {
  const online = data.researchAlternatives.find(route => route.id === "A3");
  assert.deepEqual([...online.modes], ["Gojek GoRide"]);
  assert.equal(online.options, undefined);
  assert.equal(online.fare.minimum, 9200);
  assert.equal(online.fare.maximum, 9200);
  assert.equal(online.fare.actual, null);
  assert.deepEqual(
    [...online.fare.components.map(component => component.minimum)],
    [9200, 13000, 18000]
  );
  assert.equal(online.timeBreakdown.mainTravel.minimum, 7);
  assert.equal(online.timeBreakdown.mainTravel.maximum, 7);
  assert.equal(online.timeBreakdown.mainTravel.capturedAt, "2026-12-09");
  assert.equal(online.timeBreakdown.totalMinutes, 7);
  assert.equal(online.timeBreakdown.totalSource, "Google Maps");
  assert.equal(online.timeBreakdown.totalCapturedAt, "2026-12-09");
  assert.equal(online.journeyDistance.value, 3.5);
  assert.equal(online.journeyDistance.source, "Google Maps");
  assert.equal(online.journeyDistance.capturedAt, "2026-12-09");
  assert.match(online.journeyDistance.measurementMethod, /Estimasi.*Google Maps.*bukan hasil pengukuran lapangan/);
  assert.match(online.legs[0].statusText, /7 menit dan 3,5 km.*bukan perjalanan aktual Gojek/);
  assert.match(online.routeStatus, /Waktu 7 menit dan jarak 3,5 km.*bukan data aktual GoRide/);
  const goRideCard = renderRouteCards()[2];
  assert.match(goRideCard, /<dt>Jarak perjalanan<\/dt><dd>3,50 km<\/dd>/);
  assert.match(goRideCard, /Total: 3,50 km · Sumber: <a href="https:\/\/maps\.google\.com\/"/);
  assert.match(goRideCard, /7 menit · estimasi Google Maps/);
  assert.match(goRideCard, /7 menit · <a href="https:\/\/maps\.google\.com\/"/);
  assert.match(goRideCard, /Estimas[i]? Google Maps/);
  assert.equal(JSON.stringify(online).includes("Grab"), false);
  assert.equal(JSON.stringify(online).includes("GoCar"), false);

  const motorcycleFare = data.dataCatalog.find(item => item.id === "F-ONLINE-MOTOR");
  assert.deepEqual(
    { ...motorcycleFare.value },
    { murah: 9200, cepat: 13000, comfort: 18000 }
  );
  assert.equal(motorcycleFare.capturedAt, null);
});

test("route diagrams preserve the supplied sequence and distinguish transfer types", () => {
  const [lrt, transjakarta, goRide] = renderRouteCards();

  assert.match(lrt, /Perpindahan antarkereta: 0 kali/);
  assert.match(lrt, /Dua segmen akses berjalan kaki[^<]*/);
  assert.match(lrt, /1,7 km; 24 menit/);
  assert.match(lrt, /Stasiun LRT Cawang/);
  assert.match(lrt, /Stasiun LRT Halim/);
  assert.match(lrt, /durasi kereta belum terverifikasi/);

  assert.match(transjakarta, /Perpindahan bus: 1 kali/);
  assert.match(transjakarta, /TransJakarta Bus 10/);
  assert.match(transjakarta, /TransJakarta Bus 7W/);
  assert.match(transjakarta, /Halte Simpang Cawang/);
  assert.match(transjakarta, /Halte Cawang Soetoyo 1/);
  assert.match(transjakarta, /geometri bus belum tersedia/);

  assert.match(goRide, /Perpindahan kendaraan: 0 kali/);
  assert.match(goRide, /GoRide · rute langsung/);
  assert.match(goRide, /estimasi Google Maps/);

  for (const card of [lrt, transjakarta, goRide]) {
    assert.match(card, /Diagram skematis · fallback visualisasi · tidak berskala atau menunjukkan jalur geografis · bukan navigasi GPS/);
    assert.match(card, /<svg class="route-map-marker"/);
    assert.match(card, /geographic-route-map/);
    assert.match(card, /Marker lokasi saja · jalur geografis belum terverifikasi/);
  }
});

test("alternatives and application information stay hidden until a valid search", () => {
  const harness = createSearchHarness();
  const alternatives = harness.elements.get("alternatives");
  const information = harness.elements.get("information");
  const routeList = harness.elements.get("route-list");

  assert.equal(alternatives.hidden, true);
  assert.equal(information.hidden, true);
  assert.equal(routeList.innerHTML, "");

  harness.submit();

  assert.equal(alternatives.hidden, false);
  assert.equal(information.hidden, false);
  assert.equal((routeList.innerHTML.match(/<article class="comparison-card">/g) || []).length, 3);
});

test("unsupported origin clears results and a repeated supported search restores them", () => {
  const harness = createSearchHarness();
  const routeList = harness.elements.get("route-list");
  const status = harness.elements.get("alternatives-status");

  harness.submit();
  assert.equal((routeList.innerHTML.match(/<article class="comparison-card">/g) || []).length, 3);

  harness.edit("journey-origin", "Halte Simpang Cawang");
  assert.equal(harness.elements.get("alternatives").hidden, true);
  assert.equal(harness.elements.get("information").hidden, true);
  assert.equal(routeList.innerHTML, "");

  harness.submit();
  assert.equal(routeList.innerHTML, "");
  assert.match(status.textContent, /Data perjalanan belum tersedia/);
  assert.match(status.textContent, /Data perjalanan belum tersedia/);

  harness.edit("journey-origin", "  HALTE   CAWANG SENTRAL 1, JAKARTA TIMUR ");
  harness.edit("journey-destination", "halim");
  assert.equal(harness.elements.get("alternatives").hidden, true);
  harness.submit();
  assert.equal((routeList.innerHTML.match(/<article class="comparison-card">/g) || []).length, 3);
});

test("a listed station without a route set shows no fabricated alternatives", () => {
  const harness = createSearchHarness();
  const routeList = harness.elements.get("route-list");
  const status = harness.elements.get("alternatives-status");

  harness.edit("journey-destination", "karawang");
  harness.submit();

  assert.equal(routeList.innerHTML, "");
  assert.match(status.textContent, /Data perjalanan belum tersedia/);
  assert.match(status.textContent, /Stasiun Kereta Cepat Karawang/);
});

test("changing the selected destination hides results until another search", () => {
  const harness = createSearchHarness();
  const routeList = harness.elements.get("route-list");

  harness.submit();
  assert.equal((routeList.innerHTML.match(/<article class="comparison-card">/g) || []).length, 3);

  harness.edit("journey-destination", "karawang");
  assert.equal(harness.elements.get("alternatives").hidden, true);
  assert.equal(routeList.innerHTML, "");
  harness.submit();
  assert.equal(routeList.innerHTML, "");
  assert.match(harness.elements.get("alternatives-status").textContent, /Data perjalanan belum tersedia/);
});

test("empty or whitespace-only search fields are rejected without showing results", () => {
  const harness = createSearchHarness();
  const origin = harness.elements.get("journey-origin");
  origin.value = "   ";

  harness.submit();

  assert.equal(origin.value, "");
  assert.equal(origin.reportedValidity, true);
  assert.equal(harness.elements.get("alternatives").hidden, true);
  assert.equal(harness.elements.get("route-list").innerHTML, "");
});

test("geographic marker data uses documented coordinates and per-point verification status", () => {
  assert.equal(locationConfig.verification.status, "needs_verification");
  assert.deepEqual(
    [...locationConfig.mapLocations.map(location => [location.id, location.latitude, location.longitude, location.verificationStatus])],
    [
      ["origin", -6.243972, 106.868361, "Perlu verifikasi"],
      ["lrt-cawang", -6.24574487536181, 106.87129141874176, "Perlu verifikasi"],
      ["lrt-halim", -6.245753337947579, 106.88738202676939, "Perlu verifikasi"],
      ["simpang-cawang", -6.244546025018732, 106.87594781000105, "Perlu verifikasi"],
      ["cawang-soetoyo-1", -6.24535068146981, 106.8754407253447, "Perlu verifikasi"],
      ["destination", -6.246111, 106.884194, "Perlu verifikasi"]
    ]
  );
  assert.deepEqual([...locationConfig.routes.A1], ["origin", "lrt-cawang", "lrt-halim", "destination"]);
  assert.deepEqual([...locationConfig.routes.A2], ["origin", "simpang-cawang", "cawang-soetoyo-1", "destination"]);
  assert.deepEqual([...locationConfig.routes.A3], ["origin", "destination"]);
  assert.ok(locationConfig.mapLocations.every(location =>
    location.source && location.sourceDate && location.verificationStatus === "Perlu verifikasi"
  ));
  const appSource = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  assert.match(appSource, /function createLocationPopup\(location, route\)/);
  assert.match(appSource, /\["Alternatif perjalanan", `\$\{route\.id\} · \$\{route\.title \|\| "Alternatif penelitian"\}`\]/);
});
