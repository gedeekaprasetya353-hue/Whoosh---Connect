"use strict";

const loginForm = document.getElementById("login-form");
const loginError = document.getElementById("login-error");
const loginButton = document.getElementById("login-submit");
const profileName = document.getElementById("profile-name");
const profileEmail = document.getElementById("profile-email");
const profileAvatar = document.getElementById("profile-avatar");
const profileToggle = document.getElementById("profile-toggle");
const profileMenu = document.getElementById("profile-menu");

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function enterApp(name, email, persist = true) {
  if (persist) {
    localStorage.setItem("whoosConnectName", name);
    localStorage.setItem("whoosConnectEmail", email);
  }
  document.body.classList.add("authenticated");
  profileName.textContent = name;
  profileEmail.textContent = email;
  profileAvatar.textContent = name.trim().charAt(0).toUpperCase() || "W";
}

function closeProfileMenu() {
  profileMenu.hidden = true;
  profileToggle.setAttribute("aria-expanded", "false");
}

profileToggle.addEventListener("click", () => {
  const open = profileMenu.hidden;
  profileMenu.hidden = !open;
  profileToggle.setAttribute("aria-expanded", String(open));
});

document.addEventListener("click", event => {
  if (!event.target.closest(".profile-wrap")) closeProfileMenu();
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeProfileMenu();
});

loginForm.addEventListener("submit", event => {
  event.preventDefault();
  const name = document.getElementById("login-name").value.trim();
  const emailInput = document.getElementById("login-email");
  const email = emailInput.value.trim().toLowerCase();
  if (!name || !email || !emailInput.checkValidity()) {
    loginError.textContent = "Masukkan nama dan alamat email yang valid.";
    loginError.hidden = false;
    loginForm.reportValidity();
    return;
  }

  loginButton.disabled = true;
  loginButton.textContent = "Memproses…";
  loginError.hidden = true;
  try {
    enterApp(name, email);
    window.location.hash = "#home";
    document.getElementById("home").scrollIntoView({ behavior: "smooth" });
  } catch (error) {
    loginError.textContent = `Sesi tidak dapat disimpan di browser ini: ${error.message}`;
    loginError.hidden = false;
  } finally {
    loginButton.disabled = false;
    loginButton.textContent = "Masuk";
  }
});

document.getElementById("profile-logout").addEventListener("click", () => {
  localStorage.removeItem("whoosConnectName");
  localStorage.removeItem("whoosConnectEmail");
  closeProfileMenu();
  document.body.classList.remove("authenticated");
  document.getElementById("login-name").value = "";
  document.getElementById("login-email").value = "";
  loginError.hidden = true;
  document.getElementById("login-name").focus();
});

try {
  const savedName = localStorage.getItem("whoosConnectName");
  const savedEmail = localStorage.getItem("whoosConnectEmail");
  if (savedName && savedEmail) enterApp(savedName, savedEmail, false);
} catch (error) {
  loginError.textContent = `Sesi lokal tidak dapat dibaca: ${error.message}`;
  loginError.hidden = false;
}

function formatCurrency(value) {
  if (!Number.isFinite(value)) return "Belum tersedia";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(value);
}

function formatRange(minimum, maximum, formatter) {
  if (!Number.isFinite(minimum) && !Number.isFinite(maximum)) return "Belum tersedia";
  if (Number.isFinite(minimum) && Number.isFinite(maximum) && minimum === maximum) return formatter(minimum);
  if (Number.isFinite(minimum) && Number.isFinite(maximum)) return `${formatter(minimum)}–${formatter(maximum)}`;
  if (Number.isFinite(minimum)) return `Mulai ${formatter(minimum)}`;
  return `Sampai ${formatter(maximum)}`;
}

function formatDurationRange(component) {
  if (!component) return "Belum tersedia";
  if (Number.isFinite(component.minimum) || Number.isFinite(component.maximum)) {
    return formatRange(component.minimum, component.maximum, value => `${value} menit`);
  }
  if (component.status === "known_no_transfer") return "0 menit (tanpa perpindahan)";
  return "Belum tersedia";
}

function formatDistanceMeters(distanceMeters) {
  if (!Number.isFinite(distanceMeters)) return "Belum tersedia";
  if (distanceMeters >= 1000) {
    return `${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(distanceMeters / 1000)} km`;
  }
  return `${new Intl.NumberFormat("id-ID").format(distanceMeters)} m`;
}

function formatJourneyDistance(value, unit = "km") {
  if (!Number.isFinite(value)) return "Belum tersedia";
  const formatted = new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
  return `${formatted} ${unit}`;
}

function renderJourneyDistanceComponents(journeyDistance) {
  const components = Array.isArray(journeyDistance.components) ? journeyDistance.components : [];
  const list = components.length
    ? `<ul>${components.map(component =>
      `<li>${escapeHtml(component.label)}: ${formatJourneyDistance(component.value, component.unit || journeyDistance.unit || "km")}</li>`
    ).join("")}</ul>`
    : "";
  const method = journeyDistance.measurementMethod
    ? `<p>${escapeHtml(journeyDistance.measurementMethod)}</p>`
    : "";
  return `${list}${method}`;
}

function formatWalkingDistance(component) {
  if (!component) return "Belum tersedia";
  const distance = Number.isFinite(component.distanceMeters)
    ? formatDistanceMeters(component.distanceMeters)
    : "jarak belum tersedia";
  const duration = Number.isFinite(component.durationMinutes)
    ? `${component.durationMinutes} menit`
    : "durasi belum tersedia";
  return `${distance}; ${duration}`;
}

function sourceMarkup(name, sourceByName, urlOverride) {
  const source = sourceByName.get(name);
  const url = urlOverride || source?.url;
  const label = escapeHtml(name || "Sumber belum tersedia");
  return url
    ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`
    : label;
}

function formatEvidenceDate(capturedAt) {
  return capturedAt || "Tanggal bukti belum tersedia";
}

function renderSourceEvidence(route, sourceByName) {
  const evidence = Array.isArray(route.sourceEvidence) ? route.sourceEvidence : [];
  const entries = (route.sources || []).flatMap(name => {
    const matches = evidence.filter(item => item.source === name);
    return matches.length ? matches : [{ source: name, detail: "", capturedAt: null }];
  });
  if (!entries.length) return "<li>Sumber belum tersedia. Tanggal bukti belum tersedia.</li>";
  return entries.map(item => {
    const detail = item.detail ? ` — ${escapeHtml(item.detail)}` : "";
    return `<li>${sourceMarkup(item.source, sourceByName)}${detail}. ${escapeHtml(formatEvidenceDate(item.capturedAt))}.</li>`;
  }).join("");
}

function renderLegs(legs) {
  if (!Array.isArray(legs) || legs.length === 0) return "<li>Urutan rute belum tersedia.</li>";
  return legs.map(leg => `<li><strong>${escapeHtml(leg.mode)}:</strong> ${escapeHtml(leg.from)} → ${escapeHtml(leg.to)}. ${escapeHtml(leg.statusText)}</li>`).join("");
}

function renderFare(fare, sourceByName) {
  if (!fare) return "Belum tersedia";
  const range = formatRange(fare.minimum, fare.maximum, formatCurrency);
  const components = Array.isArray(fare.components) && fare.components.length
    ? `<ul>${fare.components.map(component => `<li><strong>${escapeHtml(component.name)}:</strong> ${formatRange(component.minimum, component.maximum, formatCurrency)}. ${escapeHtml(component.condition)} Sumber: ${sourceMarkup(component.source, sourceByName, component.sourceUrl)}. ${escapeHtml(formatEvidenceDate(component.capturedAt))}.</li>`).join("")}</ul>`
    : `<p>${escapeHtml(fare.status || "Tarif belum tersedia.")}</p>`;
  const actual = Number.isFinite(fare.actual) ? formatCurrency(fare.actual) : "Belum tersedia";
  return `<p><strong>Rentang tarif yang diketahui:</strong> ${range}. <strong>Tarif aktual perjalanan:</strong> ${actual}.</p>${components}`;
}

function getMeasuredWalkingComponents(walking) {
  return [
    ["Akses awal", walking?.initial],
    ["Perpindahan", walking?.transfer],
    ["Akses akhir", walking?.final]
  ].filter(([, item]) =>
    item &&
    !(item.from === "Tidak ada" && item.to === "Tidak ada") &&
    (Number.isFinite(item.distanceMeters) || Number.isFinite(item.durationMinutes))
  );
}

function renderWalking(walking, sourceByName) {
  const parts = getMeasuredWalkingComponents(walking);
  if (!parts.length) return "<p>Akses berjalan kaki belum tersedia.</p>";
  return `<ul>${parts.map(([label, item]) => {
    const source = item?.source
      ? ` Sumber: ${sourceMarkup(item.source, sourceByName)}. ${escapeHtml(formatEvidenceDate(item.capturedAt))}.`
      : "";
    return `<li><strong>${label}:</strong> ${escapeHtml(item?.from || "Titik awal belum tersedia")} → ${escapeHtml(item?.to || "Titik akhir belum tersedia")}; ${escapeHtml(formatWalkingDistance(item))}.${source}</li>`;
  }).join("")}</ul>`;
}

function renderTimeValue(component, sourceByName) {
  const value = formatDurationRange(component);
  if (!component?.source) return value;
  return `${value} · ${sourceMarkup(component.source, sourceByName)}. ${escapeHtml(formatEvidenceDate(component.capturedAt))}.`;
}

function getRouteMapModel(route) {
  const [firstLeg, secondLeg] = route.legs || [];
  const destination = route.destination;

  if (route.id === "A1") {
    const initialWalking = route.walkingComponents?.initial;
    const finalWalking = route.walkingComponents?.final;
    return {
      transferLabel: `Perpindahan antarkereta: ${route.transfers} kali`,
      transferNote: "Dua segmen akses berjalan kaki ditampilkan terpisah; keduanya bukan transfer antarkereta.",
      steps: [
        {
          type: "origin",
          label: "Asal penelitian",
          name: route.origin,
          outgoing: {
            type: "walking",
            label: "Akses jalan kaki",
            detail: `${formatWalkingDistance(initialWalking)} · menuju ${firstLeg?.to || "Stasiun LRT Cawang"}`
          }
        },
        {
          type: "station",
          label: "Stasiun naik LRT",
          name: firstLeg?.to || "Stasiun LRT Cawang",
          outgoing: {
            type: "transit",
            label: "LRT Jabodebek",
            detail: `Menuju ${secondLeg?.to || "Stasiun LRT Halim"} · durasi kereta belum terverifikasi`
          }
        },
        {
          type: "station",
          label: "Stasiun turun LRT",
          name: secondLeg?.to || "Stasiun LRT Halim",
          outgoing: {
            type: "walking",
            label: "Akses jalan kaki",
            detail: `${formatWalkingDistance(finalWalking)} · menuju pintu masuk Whoosh`
          }
        },
        { type: "destination", label: "Tujuan penelitian", name: destination }
      ]
    };
  }

  if (route.id === "A2") {
    return {
      transferLabel: `Perpindahan bus: ${route.transfers} kali`,
      transferNote: "Halte Simpang Cawang dan Cawang Soetoyo 1 berasal dari koordinat yang diberikan pengguna dan belum diverifikasi independen. Geometri bus dan akses berjalan kaki tidak ditampilkan.",
      steps: [
        {
          type: "origin",
          label: "Asal penelitian",
          name: route.origin,
          outgoing: {
            type: "transit",
            label: "TransJakarta Bus 10",
            detail: "Menuju Halte Simpang Cawang · geometri bus belum tersedia."
          }
        },
        {
          type: "transfer",
          label: "Titik turun Bus 10",
          name: "Halte Simpang Cawang",
          outgoing: {
            type: "walking",
            label: "Akses perpindahan berjalan kaki",
            detail: "Menuju Halte Cawang Soetoyo 1 · geometri belum tersedia."
          }
        },
        {
          type: "transfer",
          label: "Titik naik Bus 7W",
          name: "Halte Cawang Soetoyo 1",
          outgoing: {
            type: "transit",
            label: "TransJakarta Bus 7W",
            detail: `Menuju ${destination} · geometri bus belum tersedia.`
          }
        },
        { type: "destination", label: "Tujuan penelitian", name: destination }
      ]
    };
  }

  const time = route.timeBreakdown || {};
  const distance = route.journeyDistance || {};
  const estimatedDistance = Number.isFinite(distance.value)
    ? formatJourneyDistance(distance.value, distance.unit || "km")
    : "jarak belum tersedia";
  const estimatedTime = Number.isFinite(time.totalMinutes)
    ? `${time.totalMinutes} menit${time.totalSource ? ` · estimasi ${time.totalSource}` : ""}`
    : "durasi belum tersedia";

  return {
    transferLabel: `Perpindahan kendaraan: ${route.transfers} kali`,
    transferNote: "Rute langsung. Waktu dan jarak merupakan estimasi Google Maps, bukan track aktual GoRide.",
    steps: [
      {
        type: "origin",
        label: "Asal penelitian",
        name: route.origin,
        outgoing: {
          type: "transit",
          label: "GoRide · rute langsung",
          detail: `${estimatedTime} · ${estimatedDistance}`
        }
      },
      { type: "destination", label: "Tujuan penelitian", name: destination }
    ]
  };
}

function renderGeographicMap(route) {
  const transferLabel = route.id === "A1"
    ? `Perpindahan antarkereta: ${route.transfers} kali`
    : route.id === "A2"
      ? `Perpindahan bus: ${route.transfers} kali`
      : `Perpindahan kendaraan: ${route.transfers} kali`;

  return `<section class="geographic-route-map" aria-label="Peta geografis ${escapeHtml(route.title)}">
    <p class="geographic-map-note">Marker lokasi saja · jalur geografis belum terverifikasi · bukan navigasi GPS</p>
    <p class="geographic-map-transfer">${escapeHtml(transferLabel)}</p>
    <p class="geographic-map-status" id="geographic-map-status-${escapeHtml(route.id)}" role="status" hidden></p>
    <div class="geographic-map-canvas" id="geographic-map-${escapeHtml(route.id)}" role="application" aria-label="Peta marker lokasi ${escapeHtml(route.title)}"></div>
    <ul class="geographic-map-legend" aria-label="Jenis marker lokasi">
      <li><span class="geographic-map-key halte" aria-hidden="true">H</span>Halte</li>
      <li><span class="geographic-map-key stasiun" aria-hidden="true">S</span>Stasiun</li>
      <li><span class="geographic-map-key transfer" aria-hidden="true">T</span>Titik transfer</li>
      <li><span class="geographic-map-key tujuan" aria-hidden="true">D</span>Tujuan</li>
    </ul>
  </section>`;
}

function renderRouteMap(route) {
  const model = getRouteMapModel(route);
  const steps = model.steps.map((step, index) => {
    const isTerminal = index === model.steps.length - 1;
    const outgoing = step.outgoing
      ? `<div class="route-map-leg ${step.outgoing.type}">
          <strong>${escapeHtml(step.outgoing.label)}</strong>
          <span>${escapeHtml(step.outgoing.detail)}</span>
        </div>`
      : "";
    return `<li class="route-map-step ${step.type}${step.outgoing ? ` ${step.outgoing.type}` : ""}${isTerminal ? " terminal" : ""}">
      <svg class="route-map-marker" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
        <circle class="marker-outer" cx="9" cy="9" r="7"></circle>
        <circle class="marker-inner" cx="9" cy="9" r="3"></circle>
      </svg>
      <div class="route-map-copy">
        <span class="route-map-label">${escapeHtml(step.label)}</span>
        <strong class="route-map-name">${escapeHtml(step.name)}</strong>
        ${outgoing}
      </div>
    </li>`;
  }).join("");

  return `<section class="route-map" aria-label="Diagram rute skematis ${escapeHtml(route.title)}">
    <div class="route-map-header">
      <p class="route-map-note">Diagram skematis · fallback visualisasi · tidak berskala atau menunjukkan jalur geografis · bukan navigasi GPS</p>
      <div class="route-map-transfer">
        <strong>${escapeHtml(model.transferLabel)}</strong>
        <span>${escapeHtml(model.transferNote)}</span>
      </div>
    </div>
    <ol class="route-map-steps" aria-label="Urutan titik perjalanan">${steps}</ol>
    <div class="route-map-legend" aria-label="Keterangan jalur">
      <span><i class="route-map-key vehicle"></i>Jalur kendaraan</span>
      <span><i class="route-map-key walking"></i>Akses berjalan kaki</span>
    </div>
  </section>`;
}

const geographicMapInstances = new Map();
const geographicMapLoads = new Set();
let leafletLoadPromise;
const geographicMarkerKinds = {
  halte: { label: "Halte", symbol: "H" },
  stasiun: { label: "Stasiun", symbol: "S" },
  transfer: { label: "Titik transfer", symbol: "T" },
  destination: { label: "Tujuan", symbol: "D" }
};

function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  if (!leafletLoadPromise) {
    leafletLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      script.integrity = "sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=";
      script.crossOrigin = "anonymous";
      script.onload = () => window.L
        ? resolve(window.L)
        : reject(new Error("Leaflet dimuat tetapi tidak tersedia."));
      script.onerror = () => reject(new Error("Leaflet CDN gagal dimuat."));
      document.head.append(script);
    });
  }
  return leafletLoadPromise;
}

function showGeographicMapMessage(routeId, message, hideCanvas) {
  const status = document.getElementById(`geographic-map-status-${routeId}`);
  const canvas = document.getElementById(`geographic-map-${routeId}`);
  if (!status || !canvas) return;
  status.textContent = message;
  status.hidden = false;
  if (hideCanvas) canvas.hidden = true;
}

function createLocationPopup(location, route) {
  const popup = document.createElement("div");
  popup.className = "geographic-map-popup";
  const title = document.createElement("strong");
  title.textContent = location.name;
  popup.append(title);

  const fields = [
    ["Alternatif perjalanan", `${route.id} · ${route.title || "Alternatif penelitian"}`],
    ["Jenis lokasi", geographicMarkerKinds[location.kind]?.label || "Lokasi"],
    ["Sumber koordinat", location.source],
    ["Tanggal sumber", location.sourceDate || "Tanggal sumber belum tersedia"],
    ["Status verifikasi", location.verificationStatus || "Belum tersedia"]
  ];
  const details = document.createElement("dl");
  fields.forEach(([label, value]) => {
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.textContent = label;
    description.textContent = value;
    details.append(term, description);
  });
  popup.append(details);
  return popup;
}

async function initializeGeographicMap(routeId) {
  const canvas = document.getElementById(`geographic-map-${routeId}`);
  if (!canvas) return;
  if (geographicMapInstances.has(canvas)) {
    requestAnimationFrame(() => geographicMapInstances.get(canvas).invalidateSize());
    return;
  }
  if (geographicMapLoads.has(canvas)) return;
  geographicMapLoads.add(canvas);

  try {
    const leaflet = await loadLeaflet();
    if (!canvas.isConnected || !canvas.closest("details")?.open) return;
    const config = window.WHOOSH_RESEARCH_LOCATION_CONFIG;
    const route = window.WHOOSH_OFFICIAL_ROUTE_DATA?.researchAlternatives?.find(item => item.id === routeId);
    const pointIds = config?.routes?.[routeId];
    const locationsById = new Map((config?.mapLocations || []).map(location => [location.id, location]));
    const locations = Array.isArray(pointIds)
      ? pointIds.map(id => locationsById.get(id)).filter(location =>
        location &&
        Number.isFinite(location.latitude) &&
        Number.isFinite(location.longitude) &&
        location.latitude >= -90 && location.latitude <= 90 &&
        location.longitude >= -180 && location.longitude <= 180
      )
      : [];
    if (!route) {
      showGeographicMapMessage(routeId, "Informasi alternatif untuk marker belum tersedia. Diagram skematis di bawah tetap tersedia.", true);
      return;
    }
    if (locations.length === 0) {
      showGeographicMapMessage(routeId, "Koordinat marker untuk alternatif ini belum tersedia. Diagram skematis di bawah tetap tersedia.", true);
      return;
    }

    canvas.hidden = false;
    const status = document.getElementById(`geographic-map-status-${routeId}`);
    if (status) status.hidden = true;
    const map = leaflet.map(canvas, { scrollWheelZoom: false, zoomControl: true });
    const tileLayer = leaflet.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'
    }).addTo(map);
    const markerPoints = [];

    locations.forEach(location => {
      const markerKind = geographicMarkerKinds[location.kind] || geographicMarkerKinds.halte;
      const icon = leaflet.divIcon({
        className: "geographic-map-icon",
        html: `<span class="geographic-map-marker ${escapeHtml(location.kind)}">${markerKind.symbol}</span>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        popupAnchor: [0, -12]
      });
      const point = [location.latitude, location.longitude];
      markerPoints.push(point);
      leaflet.marker(point, {
        icon,
        title: location.name,
        alt: location.name,
        keyboard: true
      }).addTo(map).bindPopup(createLocationPopup(location, route));
    });

    if (markerPoints.length === 1) {
      map.setView(markerPoints[0], 15);
    } else {
      map.fitBounds(leaflet.latLngBounds(markerPoints), { padding: [24, 24], maxZoom: 15 });
    }
    geographicMapInstances.set(canvas, map);
    requestAnimationFrame(() => map.invalidateSize());
    tileLayer.on("tileerror", () => {
      showGeographicMapMessage(routeId, "Peta dasar OpenStreetMap tidak dapat dimuat. Marker tetap ditampilkan; diagram skematis tersedia di bawah.");
    });
  } catch (error) {
    console.error(`Gagal menginisialisasi peta ${routeId}.`, error);
    if (canvas.isConnected) {
      showGeographicMapMessage(routeId, "Peta gagal dimuat atau diinisialisasi. Diagram skematis di bawah tetap tersedia.", true);
    }
  } finally {
    geographicMapLoads.delete(canvas);
  }
}

function destroyGeographicMaps() {
  geographicMapInstances.forEach(map => map.remove());
  geographicMapInstances.clear();
  geographicMapLoads.clear();
}

function setupGeographicMaps(routeList) {
  routeList.querySelectorAll("details.route-details").forEach(details => {
    const routeCard = details.closest(".comparison-card");
    const routeId = routeCard?.querySelector(".route-kicker")?.textContent.match(/^(A[1-3])/)?.[1];
    if (!routeId) return;
    details.addEventListener("toggle", () => {
      if (details.open) initializeGeographicMap(routeId);
    });
  });
}

function renderAlternative(route, index, sourceByName) {
  const title = route.title || ["LRT Jabodebek", "TransJakarta", "GoRide"][index];
  const fare = route.fare || {};
  const time = route.timeBreakdown || {};
  const journeyDistance = route.journeyDistance || {};
  const access = route.walkingComponents;
  const walkingParts = getMeasuredWalkingComponents(access);
  const walkingSummary = walkingParts.length
    ? walkingParts.map(([label, item]) => `${label}: ${formatWalkingDistance(item)}`).join(" + ")
    : "Belum tersedia";
  const totalTime = Number.isFinite(time.totalMinutes)
    ? `${time.totalMinutes} menit${time.totalSource ? ` · estimasi ${escapeHtml(time.totalSource)}` : ""}`
    : route.id === "A1" ? "Kereta: belum terverifikasi" : "Belum tersedia";
  const distance = Number.isFinite(journeyDistance.value)
    ? formatJourneyDistance(journeyDistance.value, journeyDistance.unit || "km")
    : "Belum tersedia";
  const fareLabel = route.id === "A3" ? "Tarif utama" : "Tarif operator";
  const transferLabel = route.id === "A1"
    ? "Perpindahan antarkereta"
    : route.id === "A2"
      ? "Perpindahan bus"
      : "Perpindahan kendaraan";

  return `<article class="comparison-card">
    <p class="route-kicker">${escapeHtml(route.id)} · ALTERNATIF PENELITIAN</p>
    <h3>${escapeHtml(title)}</h3>
    <div class="comparison-meta">
      <span class="comparison-tag source">${route.id === "A3" ? "Tarif aplikasi" : "Tarif operator"}</span>
    </div>
    <dl>
      <dt>${fareLabel}</dt><dd>${formatRange(fare.minimum, fare.maximum, formatCurrency)}</dd>
      <dt>Waktu perjalanan</dt><dd>${totalTime}</dd>
      <dt>Jarak perjalanan</dt><dd>${distance}</dd>
      <dt>${transferLabel}</dt><dd>${Number.isFinite(route.transfers) ? `${route.transfers} kali` : "Belum tersedia"}</dd>
      <dt>Akses jalan kaki</dt><dd>${walkingSummary}</dd>
    </dl>
    <p class="comparison-status">${escapeHtml(route.routeStatus || route.dataStatus || "Belum tersedia")}</p>
    <details class="route-details">
      <summary>Detail perjalanan dan sumber</summary>
      <div class="route-details-content">
        <h4>Visualisasi peta rute</h4>
        ${renderGeographicMap(route)}
        <h4>Diagram rute skematis</h4>
        ${renderRouteMap(route)}
        <h4>Urutan perjalanan</h4>
        <ol>${renderLegs(route.legs)}</ol>
        <h4>Tarif dan sumbernya</h4>
        ${renderFare(fare, sourceByName)}
        <h4>Komponen waktu</h4>
        <ul>
          <li>Berjalan kaki awal: ${renderTimeValue(time.initialWalking, sourceByName)}</li>
          <li>Menunggu: ${renderTimeValue(time.waiting, sourceByName)}</li>
          <li>Perjalanan utama: ${renderTimeValue(time.mainTravel, sourceByName)}</li>
          <li>Perpindahan: ${renderTimeValue(time.transfer, sourceByName)}</li>
          <li>Berjalan kaki akhir: ${renderTimeValue(time.finalWalking, sourceByName)}</li>
          <li>Total: ${Number.isFinite(time.totalMinutes) ? `${totalTime} — Tanggal bukti: ${escapeHtml(formatEvidenceDate(time.totalCapturedAt))}.` : "Belum tersedia; komponen waktu tidak dijumlahkan."}</li>
        </ul>
        <h4>Rincian akses berjalan kaki</h4>
        ${renderWalking(access, sourceByName)}
        <h4>Jarak perjalanan</h4>
        <p>Total: ${distance}${journeyDistance.source && journeyDistance.source !== "Belum tersedia" ? ` · Sumber: ${sourceMarkup(journeyDistance.source, sourceByName)}. ${escapeHtml(formatEvidenceDate(journeyDistance.capturedAt))}.` : ""}</p>
        ${renderJourneyDistanceComponents(journeyDistance)}
        <h4>Sumber informasi</h4>
        <ul class="source-links">${renderSourceEvidence(route, sourceByName)}</ul>
        <p>Estimasi Google Maps bukan durasi perjalanan aktual operator atau GoRide.</p>
      </div>
    </details>
  </article>`;
}

function renderResearchAlternatives(routeSet) {
  const status = document.getElementById("alternatives-status");
  const routeList = document.getElementById("route-list");
  const data = window.WHOOSH_OFFICIAL_ROUTE_DATA;
  if (!Array.isArray(data?.researchAlternatives) || !Array.isArray(data?.sources)) {
    status.textContent = "Data alternatif atau sumber tidak dapat dimuat.";
    return false;
  }

  const alternativeIds = Array.isArray(routeSet?.alternativeIds) ? routeSet.alternativeIds : [];
  const alternatives = alternativeIds.map(id => data.researchAlternatives.find(route => route.id === id));
  if (alternatives.length === 0 || alternatives.some(route => !route)) {
    status.textContent = "Data alternatif untuk pasangan lokasi ini belum tersedia.";
    return false;
  }

  const sourceByName = new Map(data.sources.map(source => [source.name, source]));
  destroyGeographicMaps();
  routeList.innerHTML = alternatives.map((route, index) => renderAlternative(route, index, sourceByName)).join("");
  setupGeographicMaps(routeList);
  status.textContent = "Alternatif yang tercatat untuk pasangan ini ditampilkan. Estimasi, tarif operator, dan tarif aplikasi dibedakan; data yang belum tersedia tetap ditandai.";

  const sourceList = document.getElementById("source-list");
  const sourceNames = [...new Set(alternatives.flatMap(route => route.sources || []))];
  sourceList.innerHTML = sourceNames.map(name => {
    const source = sourceByName.get(name);
    if (!source) return `<li>${escapeHtml(name)}</li>`;
    const link = sourceMarkup(name, sourceByName);
    return `<li>${link}${source.description ? `<div class="source-description">${escapeHtml(source.description)}</div>` : ""}</li>`;
  }).join("");
  return true;
}

function normalizeSearchLocation(value) {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase("id-ID");
}

const journeySearch = document.getElementById("journey-search");
const journeyOrigin = document.getElementById("journey-origin");
const journeyDestination = document.getElementById("journey-destination");
const alternativesPanel = document.getElementById("alternatives");
const informationPanel = document.getElementById("information");
const alternativesStatus = document.getElementById("alternatives-status");

function initializeJourneySearchCatalog() {
  const catalog = window.WHOOSH_OFFICIAL_ROUTE_DATA?.searchCatalog;
  if (!Array.isArray(catalog?.origins) || !Array.isArray(catalog?.destinations)) return;

  const originOptions = document.getElementById("journey-origin-options");
  originOptions.innerHTML = catalog.origins
    .map(origin => `<option value="${escapeHtml(origin.name)}"></option>`)
    .join("");

  journeyDestination.innerHTML = catalog.destinations
    .map(station => `<option value="${escapeHtml(station.id)}">${escapeHtml(station.name)}</option>`)
    .join("");
  journeyDestination.value = catalog.destinations.some(station => station.id === catalog.defaultDestinationId)
    ? catalog.defaultDestinationId
    : catalog.destinations[0]?.id || "";
}

initializeJourneySearchCatalog();

function hideSearchResults() {
  destroyGeographicMaps();
  document.getElementById("route-list").innerHTML = "";
  document.getElementById("source-list").innerHTML = "";
  alternativesStatus.textContent = "Masukkan asal dan tujuan, kemudian pilih Cari alternatif untuk melihat hasil.";
  alternativesPanel.hidden = true;
  informationPanel.hidden = true;
}

journeySearch.addEventListener("submit", event => {
  event.preventDefault();
  const origin = journeyOrigin.value.trim();
  const destinationId = journeyDestination.value.trim();
  if (!origin || !destinationId) {
    const emptyInput = origin ? journeyDestination : journeyOrigin;
    emptyInput.value = "";
    emptyInput.reportValidity();
    return;
  }

  const data = window.WHOOSH_OFFICIAL_ROUTE_DATA;
  const catalog = data?.searchCatalog;
  const normalizedOrigin = normalizeSearchLocation(origin);
  const selectedOrigin = catalog?.origins?.find(location =>
    [location.name, ...(Array.isArray(location.aliases) ? location.aliases : [])]
      .some(name => normalizeSearchLocation(name) === normalizedOrigin)
  );
  const selectedDestination = catalog?.destinations?.find(station => station.id === destinationId);
  const routeSet = catalog?.routeSets?.find(route =>
    route.originId === selectedOrigin?.id &&
    route.destinationId === selectedDestination?.id &&
    route.status === "available"
  );
  const routeList = document.getElementById("route-list");
  const sourceList = document.getElementById("source-list");
  alternativesPanel.hidden = false;
  informationPanel.hidden = false;

  if (!selectedOrigin || !selectedDestination || !routeSet) {
    destroyGeographicMaps();
    routeList.innerHTML = "";
    sourceList.innerHTML = "";
    alternativesStatus.textContent = `Data perjalanan belum tersedia untuk “${origin}” → “${selectedDestination?.name || destinationId}”.`;
  } else {
    const rendered = renderResearchAlternatives(routeSet);
    if (!rendered) {
      destroyGeographicMaps();
      routeList.innerHTML = "";
      sourceList.innerHTML = "";
    }
  }

  alternativesPanel.scrollIntoView({ behavior: "smooth", block: "start" });
  document.getElementById("alternatives-title").focus({ preventScroll: true });
});

journeyOrigin.addEventListener("input", hideSearchResults);
journeyDestination.addEventListener("change", hideSearchResults);
document.getElementById("alternatives-title").setAttribute("tabindex", "-1");

document.getElementById("alternatives-nav-link").addEventListener("click", event => {
  if (!alternativesPanel.hidden) return;
  event.preventDefault();
  document.getElementById("search").scrollIntoView({ behavior: "smooth", block: "start" });
  document.getElementById("journey-origin").focus({ preventScroll: true });
});

document.getElementById("information-nav-link").addEventListener("click", event => {
  if (!informationPanel.hidden) return;
  event.preventDefault();
  informationPanel.hidden = false;
  informationPanel.scrollIntoView({ behavior: "smooth", block: "start" });
});
