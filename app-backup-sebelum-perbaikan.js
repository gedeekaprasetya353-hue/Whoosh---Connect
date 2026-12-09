const stations = {
  halim: "Stasiun Kereta Cepat Halim, Jakarta Timur, Indonesia",
  karawang: "Stasiun Kereta Cepat Karawang, Kabupaten Karawang, Indonesia",
  padalarang: "Stasiun Kereta Cepat Padalarang, Kabupaten Bandung Barat, Indonesia",
  tegaluar: "Stasiun Kereta Cepat Tegalluar Summarecon, Kabupaten Bandung, Indonesia"
};

const routeList = document.getElementById("route-list");
const originInput = document.getElementById("origin");
if (!originInput.value.trim()) originInput.value = "Kramat Jati, Jakarta Timur";
const originStatus = document.getElementById("origin-status");
const stationInput = document.getElementById("station");
const form = document.getElementById("route-form");
const journeyForm = document.getElementById("journey-form");
const journeyResult = document.getElementById("journey-result");
const journeyOriginInput = document.getElementById("journey-origin");
const journeyOriginStatus = document.getElementById("journey-origin-status");
const statusLabel = document.getElementById("api-status");
const compareList = document.getElementById("compare-list");
const loginForm = document.getElementById("login-form");
const loginError = document.getElementById("login-error");
const loginButton = document.getElementById("login-submit");
const map = L.map("map", { scrollWheelZoom: false }).setView([-6.4, 107.1], 8);
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).addTo(map);
L.control.zoom({ position: "bottomright" }).addTo(map);
const comparisonLayer = L.layerGroup().addTo(map);
const journeyMap = L.map("journey-map", { scrollWheelZoom: false }).setView([-6.4, 107.1], 8);
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).addTo(journeyMap);
L.control.zoom({ position: "bottomright" }).addTo(journeyMap);
const journeyLayer = L.layerGroup().addTo(journeyMap);
let routes = [];
let comparisons = [];
let originCoordinates = null;
let journeyOriginCoordinates = null;
let currentJourney = null;
let journeyTicketOptions = [];
let selectedRoute = 0;
let routeLine;
let routeMarkers = [];
statusLabel.textContent = "Peta OpenStreetMap aktif · rute jalan OSRM";

function googleMapsDirectionsUrl(origin, destination, travelMode, transitMode) {
  const routeOrigin = originCoordinates
    ? `${originCoordinates.latitude},${originCoordinates.longitude}`
    : origin;
  const url = new URL("https://www.google.com/maps/dir/");
  url.searchParams.set("api", "1");
  url.searchParams.set("origin", routeOrigin);
  url.searchParams.set("destination", destination);
  url.searchParams.set("travelmode", travelMode);
  if (transitMode) url.searchParams.set("transit_mode", transitMode);
  url.searchParams.set("dir_action", "navigate");
  return url.href;
}

function updateOwnerStats(stats) {
  document.getElementById("usage-users").textContent = stats.namedUsers ?? 0;
  const activityList = document.getElementById("usage-activity");
  if (!stats.activity?.length) {
    activityList.innerHTML = '<p class="usage-empty">Belum ada aktivitas tercatat.</p>';
    return;
  }
  activityList.innerHTML = stats.activity.map(activity => `<div class="usage-hour-row"><div class="usage-date"><strong>${escapeHtml(activity.day)}</strong><span>${escapeHtml(formatUsageDate(activity.date))}</span></div><time>${escapeHtml(activity.time)}</time><div class="usage-people"><strong>${activity.people}</strong><span>orang</span></div></div>`).join("");
}

function lockOwnerStats() {
  document.getElementById("owner-stats").hidden = true;
  document.getElementById("owner-locked").hidden = false;
  document.getElementById("owner-open").hidden = false;
  document.getElementById("owner-pin-form").hidden = true;
  document.getElementById("owner-pin").value = "";
  document.getElementById("owner-error").hidden = true;
}

document.getElementById("owner-open").addEventListener("click", () => {
  document.getElementById("owner-open").hidden = true;
  document.getElementById("owner-pin-form").hidden = false;
  document.getElementById("owner-pin").focus();
});

document.getElementById("owner-pin-form").addEventListener("submit", async event => {
  event.preventDefault();
  const pinInput = document.getElementById("owner-pin");
  const submitButton = event.currentTarget.querySelector("button[type='submit']");
  const errorMessage = document.getElementById("owner-error");
  submitButton.disabled = true;
  errorMessage.hidden = true;
  try {
    const response = await fetch("/api/owner/usage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: pinInput.value })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Statistik tidak bisa dibuka.");
    updateOwnerStats(result);
    document.getElementById("owner-locked").hidden = true;
    document.getElementById("owner-pin-form").hidden = true;
    document.getElementById("owner-stats").hidden = false;
    pinInput.value = "";
  } catch (error) {
    errorMessage.textContent = error.message;
    errorMessage.hidden = false;
    pinInput.select();
  } finally {
    submitButton.disabled = false;
  }
});
document.getElementById("owner-lock").addEventListener("click", lockOwnerStats);

function enterApp(name, email) {
  document.body.classList.add("authenticated");
  sessionStorage.setItem("whoosConnectName", name);
  sessionStorage.setItem("whoosConnectEmail", email);
  const profile = document.querySelector(".profile");
  profile.textContent = name.trim().charAt(0).toUpperCase();
  profile.title = `${name} · ${email}`;
  profile.setAttribute("aria-label", `Pengguna ${name}, ${email}`);
  document.getElementById("profile-name").textContent = name;
  document.getElementById("profile-email").textContent = email;
  map.invalidateSize();
}

function closeProfileMenu() {
  document.getElementById("profile-menu").hidden = true;
  document.getElementById("profile-toggle").setAttribute("aria-expanded", "false");
}

document.getElementById("profile-toggle").addEventListener("click", () => {
  const menu = document.getElementById("profile-menu");
  const open = menu.hidden;
  menu.hidden = !open;
  document.getElementById("profile-toggle").setAttribute("aria-expanded", String(open));
});
document.addEventListener("click", event => {
  if (!event.target.closest(".profile-wrap")) closeProfileMenu();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeProfileMenu();
});
document.getElementById("profile-logout").addEventListener("click", () => {
  sessionStorage.removeItem("whoosConnectName");
  sessionStorage.removeItem("whoosConnectEmail");
  closeProfileMenu();
  document.body.classList.remove("authenticated");
  document.getElementById("login-name").value = "";
  document.getElementById("login-email").value = "";
  loginError.hidden = true;
  document.getElementById("login-name").focus();
});

loginForm.addEventListener("submit", async event => {
  event.preventDefault();
  const name = document.getElementById("login-name").value.trim();
  const email = document.getElementById("login-email").value.trim().toLowerCase();
  if (!name || !email) return;
  loginButton.disabled = true;
  loginButton.textContent = "Memproses…";
  loginError.hidden = true;
  try {
    const response = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Login belum berhasil.");
    enterApp(result.name, result.email);
  } catch (error) {
    loginError.textContent = error.message;
    loginError.hidden = false;
  } finally {
    loginButton.disabled = false;
    loginButton.textContent = "Masuk";
  }
});

const savedName = sessionStorage.getItem("whoosConnectName");
const savedEmail = sessionStorage.getItem("whoosConnectEmail");
if (savedName && savedEmail) enterApp(savedName, savedEmail);

function formatDuration(seconds) {
  const minutes = Math.round(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return hours ? `${hours} jam ${remainder} mnt` : `${minutes} mnt`;
}

function formatUsageDate(date) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta"
  }).format(new Date(`${date}T00:00:00+07:00`));
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function useCurrentLocation() {
  if (!navigator.geolocation) {
    originStatus.textContent = "Browser ini tidak menyediakan akses lokasi.";
    return;
  }
  const button = document.getElementById("use-location");
  button.disabled = true;
  originStatus.textContent = "Meminta izin lokasi perangkat…";
  navigator.geolocation.getCurrentPosition(position => {
    originCoordinates = {
      latitude: Number(position.coords.latitude.toFixed(6)),
      longitude: Number(position.coords.longitude.toFixed(6))
    };
    originInput.value = "Lokasi saya";
    originStatus.textContent = `Lokasi GPS digunakan · akurasi ±${Math.round(position.coords.accuracy)} m`;
    button.disabled = false;
  }, error => {
    originStatus.textContent = error.code === error.PERMISSION_DENIED
      ? "Izin lokasi ditolak. Masukkan alamat atau izinkan lokasi di browser."
      : "Lokasi belum bisa ditentukan. Coba lagi atau masukkan alamat manual.";
    button.disabled = false;
  }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
}

function useJourneyCurrentLocation() {
  if (!navigator.geolocation) {
    journeyOriginStatus.textContent = "Browser ini tidak menyediakan akses lokasi.";
    return;
  }
  const button = document.getElementById("journey-use-location");
  button.disabled = true;
  journeyOriginStatus.textContent = "Meminta izin lokasi perangkat…";
  navigator.geolocation.getCurrentPosition(position => {
    journeyOriginCoordinates = {
      latitude: Number(position.coords.latitude.toFixed(6)),
      longitude: Number(position.coords.longitude.toFixed(6))
    };
    journeyOriginInput.value = "Lokasi saya";
    journeyOriginStatus.textContent = `Lokasi GPS digunakan · akurasi ±${Math.round(position.coords.accuracy)} m`;
    button.disabled = false;
  }, error => {
    journeyOriginStatus.textContent = error.code === error.PERMISSION_DENIED
      ? "Izin lokasi ditolak. Masukkan alamat atau izinkan lokasi di browser."
      : "Lokasi belum bisa ditentukan. Coba lagi atau masukkan alamat manual.";
    button.disabled = false;
  }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
}

function decodePolyline(encoded) {
  const points = [];
  let index = 0;
  let latitude = 0;
  let longitude = 0;
  while (index < encoded.length) {
    let result = 0;
    let shift = 0;
    let value;
    do {
      value = encoded.charCodeAt(index++) - 63;
      result |= (value & 0x1f) << shift;
      shift += 5;
    } while (value >= 0x20);
    latitude += result & 1 ? ~(result >> 1) : result >> 1;
    result = 0;
    shift = 0;
    do {
      value = encoded.charCodeAt(index++) - 63;
      result |= (value & 0x1f) << shift;
      shift += 5;
    } while (value >= 0x20);
    longitude += result & 1 ? ~(result >> 1) : result >> 1;
    points.push([latitude / 1e5, longitude / 1e5]);
  }
  return points;
}

function renderMap(route, index) {
  if (!route) return;
  comparisonLayer.clearLayers();
  if (routeLine) routeLine.remove();
  routeMarkers.forEach(marker => marker.remove());
  routeMarkers = [];
  const points = decodePolyline(route.geometry);
  if (points.length < 2) return;
  routeLine = L.polyline(points, { color: "#d6003d", weight: 5, opacity: 0.9 }).addTo(map);
  routeMarkers = [
    L.circleMarker(points[0], { radius: 7, color: "#fff", weight: 2, fillColor: "#e77743", fillOpacity: 1 }).addTo(map),
    L.circleMarker(points.at(-1), { radius: 7, color: "#fff", weight: 2, fillColor: "#d6003d", fillOpacity: 1 }).addTo(map)
  ];
  map.fitBounds(routeLine.getBounds().pad(0.16), { maxZoom: 13 });
  document.getElementById("map-route-title").textContent = `${originInput.value.trim()} → ${stations[stationInput.value].split(",")[0]}`;
  document.getElementById("map-route-summary").textContent = `${route.modeLabel} · ${formatDuration(route.durationSeconds)} · ${route.distanceKm.toFixed(1)} km`;
  document.getElementById("map-route-index").textContent = `Rute ${index + 1}`;
}

function journeyCurrency(amount) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(amount);
}

function renderJourneyBudget() {
  const accessValue = document.getElementById("journey-first-cost").value;
  const parsedAccessCost = accessValue === "" ? null : Number(accessValue);
  const boardStation = document.getElementById("journey-board").value;
  const total_access_transport_cost = boardStation === "halim"
    && Number.isFinite(parsedAccessCost)
    && parsedAccessCost >= 0
    ? parsedAccessCost
    : null;
  document.getElementById("journey-total-amount").textContent = total_access_transport_cost === null
    ? "Belum tersedia"
    : journeyCurrency(total_access_transport_cost);
  document.getElementById("journey-budget-caption").textContent = total_access_transport_cost === null
    ? "Isi estimasi biaya akses pengguna; pilih Stasiun Halim sebagai tujuan."
    : "Estimasi pengguna — belum diverifikasi";
  document.getElementById("journey-budget-detail").textContent = total_access_transport_cost === null
    ? "Tarif resmi untuk rute yang dipilih belum tersedia."
    : "Total biaya akses satu arah menuju Stasiun KCIC Halim.";
  document.getElementById("journey-budget-missing").textContent = boardStation === "halim"
    ? "Biaya tidak termasuk tiket perjalanan Whoosh."
    : "Biaya akses hanya dihitung untuk Stasiun KCIC Halim; biaya ke stasiun lain tidak ditampilkan.";
  const scoreNumber = document.getElementById("journey-score-number");
  const scoreMeter = document.getElementById("journey-score-meter");
  const scoreDetail = document.getElementById("journey-score-detail");
  if (scoreNumber) scoreNumber.textContent = "--";
  if (scoreMeter) scoreMeter.style.width = "0%";
  if (scoreDetail) scoreDetail.textContent = "Peringkat SAW belum tersedia karena data wajib belum lengkap dan terverifikasi.";
}

function addJourneyBudget(result, ticketData, ticketError) {
  currentJourney = result;
  journeyTicketOptions = [];
  (ticketData?.trains || []).forEach(train => (train.priceData || []).forEach(seat => {
    const fare = Number(seat.mulCurrencyPriceData?.["360"]?.ticketPrice);
    if (!["1", "2"].includes(String(seat.ticketNumFlag)) || !Number.isFinite(fare)) return;
    const time = String(train.startTime || "").replace(/^(\d{2})(\d{2})$/, "$1:$2");
    const arrival = String(train.arriveTime || "").replace(/^(\d{2})(\d{2})$/, "$1:$2");
    const parts = String(train.travelTime || "").split(",").map(Number);
    const durationMinutes = (parts[0] || 0) * 1440 + (parts[1] || 0) * 60 + (parts[2] || 0);
    const className = ({ "9": "First Class", M: "Business Class", O: "Premium Economy" })[seat.seatType] || `Kelas ${seat.seatType}`;
    journeyTicketOptions.push({ fare, durationMinutes, label: `${train.trainCode || train.trainNo} · ${time}-${arrival} · ${className} · ${journeyCurrency(fare)}` });
  }));
  const ticketSelect = journeyTicketOptions.length
    ? `<select id="journey-ticket-option" class="journey-ticket-select" aria-label="Pilih jadwal dan kelas Whoosh">${journeyTicketOptions.map((option, index) => `<option value="${index}">${escapeHtml(option.label)}</option>`).join("")}</select>`
    : `<p class="journey-note">${escapeHtml(ticketError || "Tidak ada tiket tersedia untuk pilihan ini.")}</p>`;
  document.querySelector(".whoosh-leg")?.insertAdjacentHTML("beforeend", ticketSelect);
  const summary = `<div class="trip-summary access-only"><article class="trip-budget"><h3>Total Biaya Transportasi Menuju Stasiun KCIC Halim</h3><p id="journey-total-amount" class="trip-total">—</p><p id="journey-budget-caption" class="trip-breakdown"></p><p id="journey-budget-detail" class="trip-breakdown"></p><p class="journey-extra-note">Biaya tidak termasuk tiket perjalanan Whoosh.</p><p id="journey-budget-missing" class="journey-extra-note"></p></article></div>`;
  journeyResult.insertAdjacentHTML("afterbegin", summary);
  renderJourneyBudget();
}

function showJourney(result) {
  const firstPoints = decodePolyline(result.firstMile.geometry);
  const lastPoints = decodePolyline(result.lastMile.geometry);
  journeyLayer.clearLayers();
  const bounds = [];
  if (firstPoints.length > 1) {
    L.polyline(firstPoints, { color: "#d6003d", weight: 5, opacity: 0.9 }).addTo(journeyLayer);
    bounds.push(...firstPoints);
  }
  if (lastPoints.length > 1) {
    L.polyline(lastPoints, { color: "#e77743", weight: 5, opacity: 0.9, dashArray: "8 7" }).addTo(journeyLayer);
    bounds.push(...lastPoints);
  }
  [firstPoints[0], firstPoints.at(-1), lastPoints[0], lastPoints.at(-1)].filter(Boolean).forEach((point, index) => {
    L.circleMarker(point, {
      radius: index === 0 || index === 3 ? 7 : 6,
      color: "#fff",
      weight: 2,
      fillColor: index === 0 || index === 3 ? "#d6003d" : "#e77743",
      fillOpacity: 1
    }).addTo(journeyLayer);
  });
  if (bounds.length) journeyMap.fitBounds(L.latLngBounds(bounds).pad(0.14), { maxZoom: 11 });
  document.getElementById("map-route-title").textContent = `${result.origin} → ${result.destination}`;
  document.getElementById("map-route-summary").textContent = `${result.boardStation} → Whoosh → ${result.alightStation}`;
  document.getElementById("map-route-index").textContent = "Sambungan";

  journeyResult.innerHTML = `<div class="journey-legs">
    <article class="journey-leg road-leg"><span class="journey-step">01 · KE STASIUN</span><h3>${escapeHtml(result.origin)} → ${escapeHtml(result.boardStation)}</h3><p>${result.firstMile.distanceKm.toFixed(1)} km <span>·</span> ${formatDuration(result.firstMile.durationSeconds)} <span>·</span> rute jalan OSRM</p><div class="journey-handoff"><span>Pesan kendaraan manual</span><a href="https://www.gojek.com/" target="_blank" rel="noopener noreferrer">Gojek ↗</a><a href="https://www.grab.com/id/transport/" target="_blank" rel="noopener noreferrer">Grab ↗</a></div></article>
    <article class="journey-leg whoosh-leg"><span class="journey-step">02 · KERETA CEPAT</span><h3>${escapeHtml(result.boardStation)} → ${escapeHtml(result.alightStation)}</h3><p>Periksa jadwal dan ketersediaan kursi sebelum berangkat.</p><a class="journey-ticket" href="${escapeHtml(result.whoosh.scheduleUrl)}" target="_blank" rel="noopener noreferrer">Cek jadwal & tiket Whoosh ↗</a><p class="journey-note">Jadwal dan harga tiket dari KCIC hanya untuk referensi; harga tiket Whoosh tidak dihitung sebagai biaya lanjutan.</p></article>
    <article class="journey-leg road-leg"><span class="journey-step">03 · KE TUJUAN</span><h3>${escapeHtml(result.alightStation)} → ${escapeHtml(result.destination)}</h3><p>${result.lastMile.distanceKm.toFixed(1)} km <span>·</span> ${formatDuration(result.lastMile.durationSeconds)} <span>·</span> rute jalan OSRM</p><div class="journey-handoff"><span>Pesan kendaraan manual</span><a href="https://www.gojek.com/" target="_blank" rel="noopener noreferrer">Gojek ↗</a><a href="https://www.grab.com/id/transport/" target="_blank" rel="noopener noreferrer">Grab ↗</a></div></article>
  </div><p class="journey-disclaimer">Estimasi OSRM adalah rute berkendara, bukan ETA langsung armada ojek. Pemesanan dilanjutkan di aplikasi penyedia.</p>`;
}

async function planJourney(event) {
  event.preventDefault();
  currentJourney = null;
  journeyTicketOptions = [];
  const origin = journeyOriginInput.value.trim();
  const destination = document.getElementById("journey-destination").value.trim();
  const boardStation = document.getElementById("journey-board").value;
  const alightStation = document.getElementById("journey-alight").value;
  const journeyDate = document.getElementById("journey-date").value;
  if (!origin || !destination) {
    journeyResult.innerHTML = '<div class="empty-state">Masukkan lokasi asal dan tujuan akhir.</div>';
    return;
  }
  if (boardStation === alightStation) {
    journeyResult.innerHTML = '<div class="empty-state">Pilih stasiun naik dan turun yang berbeda.</div>';
    return;
  }
  journeyResult.innerHTML = '<div class="empty-state">Menyusun sambungan perjalanan…</div>';
  statusLabel.textContent = "Menghitung sambungan jalan dan stasiun…";
  try {
    const response = await fetch("/api/journey", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        origin: journeyOriginCoordinates ? "Lokasi saya" : origin,
        originCoordinates: journeyOriginCoordinates,
        destination,
        boardStation,
        alightStation
      })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Sambungan perjalanan gagal disusun.");
    statusLabel.textContent = "Sambungan jalan aktual · OSRM / OpenStreetMap";
    let ticketData = null;
    let ticketError = "";
    try {
      const ticketResponse = await fetch("/api/whoosh-schedules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ from: boardStation, to: alightStation, date: journeyDate })
      });
      ticketData = await ticketResponse.json();
      if (!ticketResponse.ok) throw new Error(ticketData.error || "Jadwal KCIC tidak tersedia.");
    } catch (error) {
      ticketError = error.message;
      ticketData = null;
    }
    showJourney(result);
    addJourneyBudget(result, ticketData, ticketError);
  } catch (error) {
    journeyResult.innerHTML = `<div class="empty-state">${escapeHtml(error.message)}</div>`;
    statusLabel.textContent = "Sambungan perjalanan tidak tersedia";
  }
}

function calculateSaw(alternatives) {
  const criteria = window.WHOOSH_OFFICIAL_ROUTE_DATA?.sawCriteria || [];
  const missing = [];
  if (alternatives.length < 3) missing.push("Minimal tiga alternatif dari lokasi asal yang sama diperlukan.");
  if (new Set(alternatives.map(route => route.origin)).size > 1) missing.push("Lokasi asal alternatif tidak sama.");
  if (new Set(alternatives.map(route => route.destination)).size > 1 || alternatives.some(route => route.destination !== "halim")) {
    missing.push("Semua alternatif harus memiliki tujuan yang sama, yaitu Stasiun KCIC Halim.");
  }
  if (!criteria.length) missing.push("Kriteria SAW belum tersedia.");
  alternatives.forEach(route => {
    criteria.forEach(criterion => {
      const value = route[criterion.field];
      const verified = route.criterionVerification?.[criterion.field] === "verified";
      const invalid = value < 0 || (criterion.field === "accessibilityScore" && value > 1);
      if (!Number.isFinite(value) || invalid || !verified) {
        const valueStatus = !Number.isFinite(value) ? "nilai belum tersedia" : invalid ? "nilai tidak valid" : "belum terverifikasi";
        missing.push(`${route.id} · ${criterion.label}: ${valueStatus}`);
      }
    });
  });
  if (missing.length || !criteria.length) return { calculated: false, missing, criteria };

  const normalized = alternatives.map(() => ({}));
  criteria.forEach(criterion => {
    const values = alternatives.map(route => route[criterion.field]);
    const reference = criterion.type === "cost" ? Math.min(...values) : Math.max(...values);
    values.forEach((value, index) => {
      if (reference === 0) {
        normalized[index][criterion.field] = criterion.type === "cost" && value > 0 ? 0 : 1;
      } else {
        normalized[index][criterion.field] = criterion.type === "cost" ? reference / value : value / reference;
      }
    });
  });
  if (missing.length) return { calculated: false, missing, criteria };

  const ranking = alternatives.map((route, index) => ({
    id: route.id,
    preference: criteria.reduce((sum, criterion) => sum + normalized[index][criterion.field] * criterion.weight, 0),
    normalized: normalized[index]
  })).sort((first, second) => second.preference - first.preference);
  return { calculated: true, criteria, normalized, ranking, missing: [] };
}

function renderRoutes() {
  routeList.innerHTML = "";
  if (!routes.length) {
    routeList.innerHTML = '<div class="empty-state">Belum ada rute untuk ditampilkan. Masukkan lokasi asal lalu cari alternatif.</div>';
    return;
  }
  routes.forEach((route, index) => {
    const card = document.createElement("article");
    card.className = `route-card${index === selectedRoute ? " selected" : ""}`;
    card.tabIndex = 0;
    card.setAttribute("aria-label", `${route.modeLabel}, ${formatDuration(route.durationSeconds)}, ${route.distanceKm.toFixed(1)} kilometer`);
    const segments = route.segments.map((segment, segmentIndex) => {
      const arrow = segmentIndex ? '<span class="transfer-arrow" aria-hidden="true">›</span>' : "";
      return `${arrow}<span class="segment"><span class="mode-icon" aria-hidden="true">${escapeHtml(segment.symbol)}</span>${escapeHtml(segment.label)}</span>`;
    }).join("");
    const mapsUrl = googleMapsDirectionsUrl(originInput.value.trim(), stations[stationInput.value], "driving");
    const scoreMarkup = `<div class="route-score muted"><span>SAW</span><strong>Belum dihitung</strong><small>Data kriteria belum lengkap</small></div>`;
    const costText = Number.isFinite(route.total_access_transport_cost)
      ? journeyCurrency(route.total_access_transport_cost)
      : "Biaya akses belum tersedia";
    card.innerHTML = `<div class="route-main"><div class="route-index">0${index + 1}</div><div><h3 class="route-title">${escapeHtml(route.modeLabel)}${index === 0 ? '<span class="route-badge">Rute OSRM</span>' : ""}</h3><p class="route-subtitle">${escapeHtml(route.summary)}</p></div>${scoreMarkup}</div><div class="route-line">${segments}</div><div class="route-footer"><div class="route-meta"><span><strong>${route.transferCount}</strong> transfer</span><span>${escapeHtml(costText)}</span></div><div class="route-actions"><button class="select-route" type="button">Tampilkan di peta</button><a class="select-route transit-link" href="${escapeHtml(mapsUrl)}" target="_blank" rel="noopener noreferrer">Navigasi real-time di Maps ↗</a></div></div>`;
    card.addEventListener("click", () => selectRoute(index));
    card.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectRoute(index);
      }
    });
    routeList.append(card);
  });
  selectRoute(Math.min(selectedRoute, routes.length - 1));
}

function renderRouteComparison(liveDriveRoute = null) {
  const comparisonGrid = document.getElementById("comparison-grid");
  if (!comparisonGrid) return;
  const officialData = window.WHOOSH_OFFICIAL_ROUTE_DATA;
  const alternatives = officialData?.researchAlternatives;
  const sources = officialData?.sources;
  if (!Array.isArray(alternatives) || !Array.isArray(sources)) {
    comparisonGrid.innerHTML = '<p class="comparison-status">Data alternatif rute tidak dapat dimuat. Periksa berkas sumber Whoosh Connect.</p>';
    return;
  }

  document.getElementById("route-comparison-title").textContent = "Alternatif dari Kramat Jati ke Stasiun KCIC Halim";
  document.querySelector("#route-comparison-panel .comparison-header p").textContent =
    "Tiga kandidat sesuai lokasi penelitian. Titik asal yang spesifik diperlukan untuk memastikan akses pengumpan; rute parsial tidak dianggap tervalidasi penuh.";
  document.querySelector("#route-comparison-panel .comparison-controls").hidden = true;
  document.querySelector("#route-comparison-panel .comparison-footnote").textContent =
    "Total biaya hanya mencakup transportasi menuju Stasiun KCIC Halim; tiket Whoosh tidak termasuk. Tarif LRT Rp7.100 adalah komponen segmen Cawang–Halim, bukan total A2. Tarif feeder, tarif 7W, dan penawaran taksi belum tersedia. SAW ditahan sampai data ketiga alternatif lengkap dan terverifikasi.";

  const sourceByName = new Map(sources.map(source => [source.name, source]));
  const updatedAt = new Date(`${officialData.updatedAt}T00:00:00+07:00`);
  const updatedAtLabel = Number.isNaN(updatedAt.getTime())
    ? escapeHtml(officialData.updatedAt)
    : new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Jakarta"
    }).format(updatedAt);
  const missing = "Belum tersedia";

  comparisonGrid.innerHTML = alternatives.map(route => {
    const routeSources = route.sources.map(sourceName => {
      const source = sourceByName.get(sourceName);
      if (!source) return `<span class="comparison-tag source">${escapeHtml(sourceName)}</span>`;
      return `<a class="comparison-tag source" href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.name)} ↗</a>`;
    }).join("");
    const transitPoints = route.transitPoints.length ? route.transitPoints.map(escapeHtml).join(", ") : "Tidak ada";
    const nextModes = route.nextModes.length ? route.nextModes.map(escapeHtml).join(" → ") : "Tidak ada";
    const fareComponents = route.knownFareComponents.length
      ? route.knownFareComponents.map(component => `<li>${escapeHtml(component.name)}: ${journeyCurrency(component.nonPeak)} non-peak / ${journeyCurrency(component.peak)} peak · tarif resmi untuk segmen ini saja</li>`).join("")
      : "<li>Belum ada komponen tarif yang dapat dicantumkan.</li>";
    const isLiveDriveRoute = route.id === "A3" && liveDriveRoute;
    const legDetails = route.legs.map(leg =>
      `<li><strong>${escapeHtml(leg.mode)}</strong>: ${escapeHtml(leg.from)} → ${escapeHtml(leg.to)} — ${escapeHtml(leg.statusText)}</li>`
    ).join("");
    const roadDistance = isLiveDriveRoute && Number.isFinite(liveDriveRoute.distanceKm)
      ? `${liveDriveRoute.distanceKm.toFixed(1)} km · estimasi rute jalan OSRM`
      : missing;
    const roadDuration = isLiveDriveRoute && Number.isFinite(liveDriveRoute.durationSeconds)
      ? `${formatDuration(liveDriveRoute.durationSeconds)} · estimasi rute jalan OSRM, bukan ETA taksi/trafik`
      : missing;
    const navigationLink = isLiveDriveRoute
      ? `<br><a href="${escapeHtml(googleMapsDirectionsUrl(originInput.value.trim(), stations.halim, "driving"))}" target="_blank" rel="noopener noreferrer">Buka navigasi di Maps ↗</a>`
      : "";
    const routeStatus = isLiveDriveRoute ? "Rute jalan tersedia sebagai estimasi; tarif masih menunggu quote penyedia" : route.routeStatus;
    const routeDataStatus = isLiveDriveRoute
      ? `${route.dataStatus} OSRM memperkirakan jarak/durasi jalan; bukan ETA atau tarif taksi.`
      : route.dataStatus;

    return `<article class="comparison-card">
      <h3>${escapeHtml(route.id)} · ${escapeHtml(route.title)}</h3>
      <div class="comparison-meta">${routeSources}</div>
      <dl>
        <dt>Lokasi asal</dt><dd>${escapeHtml(route.origin)}</dd>
        <dt>Moda pertama</dt><dd>${escapeHtml(route.firstMode)}</dd>
        <dt>Titik transit</dt><dd>${transitPoints}</dd>
        <dt>Moda berikutnya</dt><dd>${nextModes}</dd>
        <dt>Stasiun/titik kedatangan</dt><dd>${escapeHtml(route.arrivalPoint)}</dd>
        <dt>Status tiap segmen</dt><dd><ul>${legDetails}</ul></dd>
        <dt>Total Biaya Transportasi Menuju Stasiun KCIC Halim</dt><dd>${Number.isFinite(route.total_access_transport_cost) ? journeyCurrency(route.total_access_transport_cost) : "Belum dapat dihitung"}<br>${escapeHtml(route.fareStatus)}</dd>
        <dt>Komponen tarif diketahui</dt><dd><ul>${fareComponents}</ul></dd>
        <dt>Pergantian moda</dt><dd>${Number.isFinite(route.transfers) ? `${escapeHtml(route.transfers)} kali (rencana)` : missing}</dd>
        <dt>Durasi perjalanan</dt><dd>${isLiveDriveRoute ? roadDuration : route.duration === null ? missing : `${escapeHtml(route.duration)} menit`}</dd>
        <dt>Jarak rute langsung</dt><dd>${route.id === "A3" ? roadDistance : missing}</dd>
        <dt>Waktu tunggu</dt><dd>${route.waitingTime === null ? missing : `${escapeHtml(route.waitingTime)} menit`}</dd>
        <dt>Jarak berjalan kaki</dt><dd>${route.walkingDistance === null ? missing : `${escapeHtml(route.walkingDistance)} m`}</dd>
        <dt>Aksesibilitas</dt><dd>${escapeHtml(route.accessibilityStatus)}</dd>
      </dl>
      <div class="comparison-score"><strong>${escapeHtml(routeStatus)}</strong><span>${escapeHtml(routeDataStatus)}</span></div>
      <p class="comparison-status empty">Data diperiksa ${escapeHtml(route.capturedAt || updatedAtLabel)}; bukan status layanan real-time. ${navigationLink}<br>Biaya tidak termasuk tiket perjalanan Whoosh.</p>
    </article>`;
  }).join("");
}

function formatSawValue(value, criterion) {
  if (!Number.isFinite(value)) return "Belum tersedia";
  if (criterion.field === "total_access_transport_cost") return journeyCurrency(value);
  if (criterion.field === "accessibilityScore") return `${value}/1`;
  if (criterion.field === "transferCount") return `${value} kali`;
  return `${value} ${criterion.field === "durationMinutes" || criterion.field === "waitingMinutes" ? "menit" : "m"}`;
}

function renderSawComparison(origin, stationKey, transitRoutes = []) {
  const data = window.WHOOSH_OFFICIAL_ROUTE_DATA;
  const status = document.getElementById("saw-status");
  const decisionBody = document.getElementById("saw-decision-matrix");
  const normalizedBody = document.getElementById("saw-normalized-matrix");
  const rankingBody = document.getElementById("saw-ranking");
  if (!status || !rankingBody) return;

  const alternatives = transitRoutes.map((route, index) => ({
    id: `R${index + 1}`,
    origin: origin.trim().toLowerCase(),
    destination: stationKey,
    total_access_transport_cost: route.total_access_transport_cost,
    durationMinutes: Number.isFinite(route.durationSeconds) ? route.durationSeconds / 60 : null,
    waitingMinutes: route.waitingMinutes,
    transferCount: route.transferCount,
    walkingDistanceMeters: route.walkingDistanceMeters,
    accessibilityScore: route.accessibilityScore,
    criterionVerification: route.criterionVerification || {}
  }));
  const criteria = data?.sawCriteria || [];
  const saw = stationKey === "halim"
    ? calculateSaw(alternatives)
    : { calculated: false, criteria, missing: ["Perbandingan dan rekomendasi hanya ditujukan ke Stasiun KCIC Halim."] };
  const reason = stationKey !== "halim"
    ? "Pilih Stasiun Halim sebagai tujuan untuk memeriksa alternatif akses."
    : saw.calculated
      ? `Rute terbaik: ${saw.ranking[0].id} · nilai ${saw.ranking[0].preference.toFixed(4)}.`
      : alternatives.length === 0
      ? "Rekomendasi A1–A3 belum dihitung: data akses pengumpan, tarif, dan kriteria wajib dari alamat spesifik Kramat Jati belum lengkap."
      : alternatives.length < 3
        ? `Ditemukan ${alternatives.length} alternatif. Peringkat memerlukan minimal tiga rute seasal dengan data lengkap dan terverifikasi.`
        : "Belum cukup data tarif, waktu, atau aksesibilitas yang terverifikasi untuk menentukan rute terbaik.";
  status.innerHTML = `<strong>${saw.calculated ? "Rekomendasi berdasarkan data terverifikasi" : "Rekomendasi belum tersedia"}</strong><p>${escapeHtml(reason)}</p>`;

  const headers = criteria.map(criterion => `<th scope="col">${escapeHtml(criterion.id)} · ${escapeHtml(criterion.label)}</th>`).join("");
  if (decisionBody) {
    decisionBody.innerHTML = alternatives.length
      ? alternatives.map(route => `<tr><th scope="row">${escapeHtml(route.id)}</th>${criteria.map(criterion => `<td>${formatSawValue(route[criterion.field], criterion)}</td>`).join("")}</tr>`).join("")
      : `<tr><td colspan="${criteria.length + 1}">Tentukan asal dan cari angkutan umum menuju Halim untuk membentuk matriks keputusan.</td></tr>`;
  }
  if (normalizedBody) {
    normalizedBody.innerHTML = saw.calculated
      ? alternatives.map((route, index) => `<tr><th scope="row">${escapeHtml(route.id)}</th>${criteria.map(criterion => `<td>${saw.normalized[index][criterion.field].toFixed(4)}</td>`).join("")}</tr>`).join("")
      : `<tr><td colspan="${criteria.length + 1}">Belum dihitung karena satu atau lebih kriteria wajib kosong/tidak terverifikasi.</td></tr>`;
  }
  rankingBody.innerHTML = saw.calculated
    ? saw.ranking.map((item, index) => `<tr><th scope="row">${escapeHtml(item.id)}</th><td>${item.preference.toFixed(4)}</td><td>${index + 1}</td></tr>`).join("")
    : "";
  const rankingTable = document.getElementById("saw-ranking-table");
  if (rankingTable) rankingTable.hidden = !saw.calculated;

  const decisionHeaders = document.getElementById("saw-matrix-headers");
  const normalizedHeaders = document.getElementById("saw-normalized-headers");
  if (decisionHeaders) decisionHeaders.innerHTML = `<th scope="col">Alternatif</th>${headers}`;
  if (normalizedHeaders) normalizedHeaders.innerHTML = `<th scope="col">Alternatif</th>${headers}`;
}

function formatCatalogValue(value) {
  if (value === null || value === undefined) return "Belum tersedia";
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "object") {
    return Object.entries(value)
      .map(([key, item]) => `${key}: ${Array.isArray(item) ? item.join(", ") : item}`)
      .join("; ");
  }
  return String(value);
}

function verificationLabel(status) {
  const labels = {
    verified_official_page: "Tercatat pada halaman resmi",
    verified_route_listing: "Rute tercantum pada halaman resmi",
    needs_revalidation: "Perlu verifikasi ulang",
    unavailable: "Belum tersedia",
    official_page_observed_needs_operational_confirmation: "Teramati pada halaman; perlu konfirmasi operasional"
  };
  return labels[status] || "Belum diverifikasi";
}

function renderDataPanels() {
  const data = window.WHOOSH_OFFICIAL_ROUTE_DATA;
  if (!data) return;

  const catalog = document.getElementById("data-catalog");
  if (catalog) {
    catalog.innerHTML = data.dataCatalog.map(item => `<tr>
      <th scope="row">${escapeHtml(item.category)} · ${escapeHtml(item.name)}</th>
      <td>${escapeHtml(formatCatalogValue(item.value))} ${escapeHtml(item.unit)}</td>
      <td><a href="${escapeHtml(item.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.source)}</a></td>
      <td>${escapeHtml(item.capturedAt)}</td>
      <td>${escapeHtml(item.location)}</td>
      <td>${escapeHtml(item.method)}</td>
      <td>${escapeHtml(item.limitations)}</td>
      <td>${escapeHtml(verificationLabel(item.verificationStatus))}</td>
    </tr>`).join("");
  }

  const criteria = document.getElementById("saw-criteria");
  if (criteria) {
    criteria.innerHTML = data.sawCriteria.map(item => `<tr>
      <th scope="row">${escapeHtml(item.id)} · ${escapeHtml(item.label)} (${escapeHtml(item.type === "cost" ? "Cost" : "Benefit")})</th>
      <td>${(item.weight * 100).toFixed(1)}%</td>
      <td>${escapeHtml(item.rationale)}</td>
    </tr>`).join("");
  }

  const metrics = document.getElementById("evaluation-metrics");
  if (metrics) {
    metrics.innerHTML = data.evaluationMetrics.map(item => `<tr>
      <th scope="row">${escapeHtml(item.name)}</th>
      <td>${escapeHtml(item.baseline)}</td>
      <td>${escapeHtml(item.target)}</td>
      <td>${escapeHtml(item.method)}</td>
      <td>Belum diukur</td>
    </tr>`).join("");
  }

  const risks = document.getElementById("risk-register");
  if (risks) {
    risks.innerHTML = data.risks.map(item => `<tr>
      <th scope="row">${escapeHtml(item.name)}</th>
      <td>${escapeHtml(item.impact)}</td>
      <td>${escapeHtml(item.likelihood)}</td>
      <td>${escapeHtml(item.mitigation)}</td>
      <td>${escapeHtml(item.fallback)}</td>
    </tr>`).join("");
  }
}

function formatTransitClock(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(date);
}

function appendTransitOption(origin, stationKey, transitRoutes = [], warnings = [], departureTime = "") {
  const station = stations[stationKey];
  const card = document.createElement("article");
  card.className = "route-card transit-option";
  const routeCards = transitRoutes.map((route, index) => {
    const segments = route.segments || [];
    const lineLabels = [...new Set(segments.map(segment => segment.line || segment.agency || "Angkutan umum"))];
    const steps = lineLabels.map((line, stepIndex) => `${stepIndex ? '<span class="transfer-arrow" aria-hidden="true">›</span>' : ""}<span class="segment"><span class="mode-icon" aria-hidden="true">${stepIndex + 1}</span>${escapeHtml(line)}</span>`).join("");
    const first = segments[0];
    const last = segments[segments.length - 1];
    const departure = formatTransitClock(first?.departureTime) || formatTransitClock(departureTime);
    const arrival = formatTransitClock(last?.arrivalTime);
    const timeRange = departure && arrival ? `${departure} – ${arrival}` : departure || "Waktu layanan";
    const mapsUrl = googleMapsDirectionsUrl(origin, station, "transit");
    const stops = segments.length ? `${segments[0].departureStop || "Asal"} → ${segments[segments.length - 1].arrivalStop || "Tujuan"}` : "Rincian pemberhentian tersedia di Maps";
    const walking = Number.isFinite(route.walkingDistanceMeters) ? `${Math.round(route.walkingDistanceMeters)} m` : "Belum tersedia";
    const waiting = Number.isFinite(route.waitingMinutes) ? `${route.waitingMinutes} menit` : "Belum tersedia";
    const accessCost = Number.isFinite(route.total_access_transport_cost) ? journeyCurrency(route.total_access_transport_cost) : "Belum tersedia";
    return `<article class="transit-result"><div class="transit-result-head"><h4>Alternatif ${index + 1} · ${escapeHtml(lineLabels[0] || "Angkutan umum")}</h4><strong>${escapeHtml(timeRange)}</strong></div><p class="transit-result-metrics"><strong>${formatDuration(route.durationSeconds || 0)}</strong><span>${Number(route.distanceKm || 0).toFixed(1)} km</span><span>${route.transferCount ?? 0} perpindahan</span></p><div class="route-line">${steps || '<span class="segment">Rincian moda tidak tersedia</span>'}</div><p class="transit-result-stops">${escapeHtml(stops)} → ${escapeHtml(station)}</p><dl class="transit-data"><dt>Total biaya menuju Halim</dt><dd>${accessCost}</dd><dt>Waktu tunggu</dt><dd>${waiting}</dd><dt>Jarak berjalan</dt><dd>${walking}</dd><dt>Aksesibilitas</dt><dd>Belum diverifikasi</dd><dt>Sumber</dt><dd><a href="https://developers.google.com/maps/documentation/routes" target="_blank" rel="noopener noreferrer">Google Routes API · estimasi</a></dd></dl><a class="select-route transit-link" href="${escapeHtml(mapsUrl)}" target="_blank" rel="noopener noreferrer">Buka navigasi di Maps ↗</a></article>`;
  }).join("");
  const fallbackModes = [
    { name: "TransJakarta", kind: "bus" }, { name: "MRT Jakarta", kind: "subway" },
    { name: "LRT Jabodebek", kind: "train" }, { name: "KRL Commuter Line", kind: "train" },
    { name: "Bus kota / antarkota", kind: "bus" }, { name: "Semua angkutan umum", kind: "" }
  ];
  const fallbackLinks = fallbackModes.map(mode => {
    const mapsUrl = googleMapsDirectionsUrl(origin, station, "transit", mode.kind || undefined);
    return `<a class="transit-mode-link" href="${escapeHtml(mapsUrl)}" target="_blank" rel="noopener noreferrer"><strong>${escapeHtml(mode.name)}</strong><span>Cari rute di Maps ↗</span></a>`;
  }).join("");
  const hasLiveRoutes = transitRoutes.length > 0;
  const alternativeNotice = hasLiveRoutes && transitRoutes.length < 3
    ? `<p class="transit-live-note">Penyedia hanya mengembalikan ${transitRoutes.length} alternatif untuk pencarian ini. Aplikasi tidak membuat rute tambahan sebagai data nyata.</p>`
    : "";
  const warning = warnings.length ? `<p class="transit-live-note">${escapeHtml(warnings.join(" "))}</p>` : "";
  card.innerHTML = `<div class="route-main"><div class="route-index" aria-hidden="true">A</div><div><h3 class="route-title">Rute angkutan umum <span class="route-badge">${hasLiveRoutes ? "Data Maps" : "Cari di Maps"}</span></h3><p class="route-subtitle">${hasLiveRoutes ? `Jadwal transit dari data Google Maps · ${escapeHtml(station)}` : `Pilih armada untuk mencari rute dari lokasi Anda ke ${escapeHtml(station)}.`}</p></div><div class="route-metrics"><p class="duration">${hasLiveRoutes ? `${transitRoutes.length} opsi` : "Transit"}</p><p class="distance">${hasLiveRoutes ? "tersedia" : "real-time"}</p></div></div>${hasLiveRoutes ? `<div class="transit-results">${routeCards}</div>` : `<div class="transit-mode-grid">${fallbackLinks}</div>`}${alternativeNotice}${warning}<div class="route-footer"><div class="route-meta"><span>${hasLiveRoutes ? "Durasi dan layanan mengikuti hasil transit untuk waktu yang dipilih" : "Estimasi dalam aplikasi perlu konfigurasi Routes API; Maps menampilkan pilihan tersedia"}</span><a href="https://kcic.co.id/kcic-siaran-pers/stasiun-tegalluar-sediakan-layanan-intermoda-yang-aman-dan-nyaman-penumpang-whoosh-yang-memilih-kendaraan-on-line-diimbau-menunggu-di-area-stasiun/" target="_blank" rel="noopener noreferrer">Info integrasi KCIC ↗</a></div></div>`;
  routeList.append(card);
}
function renderComparison() {
  const sortBy = document.getElementById("compare-sort").value;
  const ordered = [...comparisons].sort((first, second) => sortBy === "distance"
    ? first.distanceKm - second.distanceKm
    : first.durationSeconds - second.durationSeconds);
  compareList.innerHTML = "";
  if (!ordered.length) {
    compareList.innerHTML = '<div class="empty-state">Belum ada hasil perbandingan.</div>';
    return;
  }
  ordered.forEach((station, index) => {
    const card = document.createElement("article");
    card.className = `compare-item${index === 0 ? " nearest" : ""}`;
    const nearest = index === 0 ? `<span class="route-badge">${sortBy === "distance" ? "Terdekat" : "Tercepat"}</span>` : "";
    card.innerHTML = `<div class="compare-item-heading"><h3>${escapeHtml(station.name)}</h3>${nearest}</div><p class="compare-distance">${station.distanceKm.toFixed(1)} <span>km</span></p><p class="compare-duration">${formatDuration(station.durationSeconds)} berkendara</p><button class="compare-select" type="button">Lihat alternatif rute <span aria-hidden="true">↗</span></button>`;
    card.querySelector(".compare-select").addEventListener("click", () => {
      stationInput.value = station.key;
      form.requestSubmit();
    });
    compareList.append(card);
  });
}

async function compareAllStations() {
  let origin = originInput.value.trim();
  let coordinates = originCoordinates;
  if ((!origin || origin.toLocaleLowerCase("id-ID") === "lokasi saya") && !coordinates) {
    if (!navigator.geolocation) {
      document.getElementById("compare-context").textContent = "Lokasi tidak dapat dideteksi browser ini. Masukkan alamat asal atau gunakan browser yang mendukung GPS.";
      return;
    }
    document.getElementById("compare-context").textContent = "Meminta izin lokasi perangkat…";
    try {
      const position = await new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }));
      coordinates = { latitude: Number(position.coords.latitude.toFixed(6)), longitude: Number(position.coords.longitude.toFixed(6)) };
      originCoordinates = coordinates;
      originInput.value = "Lokasi saya";
      origin = "Lokasi saya";
      originStatus.textContent = `Lokasi GPS terdeteksi · akurasi ±${Math.round(position.coords.accuracy)} m`;
    } catch (error) {
      const reason = error.code === 1 ? "Izin lokasi ditolak." : "Lokasi perangkat belum terdeteksi.";
      document.getElementById("compare-context").textContent = `${reason} Masukkan alamat asal atau izinkan akses lokasi, lalu coba lagi.`;
      return;
    }
  }
  if (!origin) {
    originInput.focus();
    document.getElementById("compare-context").textContent = "Masukkan alamat asal atau izinkan akses lokasi perangkat.";
    return;
  }
  const compareButton = document.getElementById("compare-all");
  compareButton.disabled = true;
  compareList.innerHTML = '<div class="empty-state">Menghitung jarak dan waktu keempat stasiun…</div>';
  document.getElementById("compare-context").textContent = `Dari ${origin} dengan kendaraan pribadi`;
  statusLabel.textContent = "Membandingkan semua stasiun dengan OSRM…";
  if (routeLine) routeLine.remove();
  routeMarkers.forEach(marker => marker.remove());
  routeMarkers = [];
  try {
    const response = await fetch("/api/compare", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ origin: coordinates ? "Lokasi saya" : origin, originCoordinates: coordinates })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Perbandingan stasiun gagal.");
    comparisons = result.stations || [];
    if (comparisons.length !== 4) throw new Error("Belum semua stasiun terdeteksi. Periksa alamat asal dan coba lagi.");
    comparisonLayer.clearLayers();
    const points = [[result.origin.latitude, result.origin.longitude]];
    L.circleMarker(points[0], { radius: 7, color: "#fff", weight: 2, fillColor: "#e77743", fillOpacity: 1 })
      .bindTooltip("Lokasi asal")
      .addTo(comparisonLayer);
    comparisons.forEach(station => {
      const point = [station.latitude, station.longitude];
      points.push(point);
      L.circleMarker(point, { radius: 7, color: "#fff", weight: 2, fillColor: "#d6003d", fillOpacity: 1 })
        .bindTooltip(station.name)
        .addTo(comparisonLayer);
    });
    map.fitBounds(L.latLngBounds(points).pad(0.14), { maxZoom: 9 });
    document.getElementById("map-route-title").textContent = `${origin} → empat stasiun Whoosh`;
    document.getElementById("map-route-summary").textContent = "Perbandingan jarak dan waktu berkendara";
    document.getElementById("map-route-index").textContent = "4 tujuan";
    statusLabel.textContent = "Perbandingan aktual · OSRM / OpenStreetMap";
    renderComparison();
  } catch (error) {
    comparisons = [];
    compareList.innerHTML = `<div class="empty-state">${escapeHtml(error.message)}</div>`;
    document.getElementById("compare-context").textContent = "Lokasi asal atau rute stasiun tidak berhasil dideteksi.";
    statusLabel.textContent = "Perbandingan stasiun gagal";
  } finally {
    compareButton.disabled = false;
  }
}
function selectRoute(index) {
  selectedRoute = index;
  routeList.querySelectorAll(".route-card").forEach((card, cardIndex) => card.classList.toggle("selected", cardIndex === index));
  renderMap(routes[index], index);
}

function sortRoutes() {
  const sort = document.getElementById("sort").value;
  if (sort === "time") routes.sort((a, b) => a.durationSeconds - b.durationSeconds);
  if (sort === "distance") routes.sort((a, b) => a.distanceKm - b.distanceKm);
  if (sort === "transfers") routes.sort((a, b) => a.transferCount - b.transferCount || a.durationSeconds - b.durationSeconds);
  selectedRoute = 0;
  renderRoutes();
}

async function searchRoutes(event) {
  event.preventDefault();
  const origin = originInput.value.trim();
  const broadResearchOrigins = [
    "kramat jati",
    "kecamatan kramat jati",
    "kramat jati, jakarta timur",
    "kecamatan kramat jati, jakarta timur"
  ];
  if (broadResearchOrigins.includes(origin.toLocaleLowerCase("id-ID"))) {
    routeList.innerHTML = '<div class="empty-state">Pilih alamat atau pin yang lebih spesifik di Kecamatan Kramat Jati, atau gunakan lokasi GPS. Kecamatan ini terlalu luas untuk menghitung rute dengan akurat.</div>';
    statusLabel.textContent = "Titik asal spesifik diperlukan";
    return;
  }
  const preference = document.getElementById("preference").value;
  const departureInput = document.getElementById("transit-departure");
  const selectedModes = [...document.querySelectorAll('input[name="mode"]:checked')].map(input => input.value);
  const wantsTransit = selectedModes.includes("transit");
  const wantsDrive = selectedModes.includes("drive");
  if (!wantsTransit && !wantsDrive) {
    routeList.innerHTML = '<div class="empty-state">Pilih setidaknya satu moda transportasi.</div>';
    return;
  }
  routes = [];
  if (routeLine) routeLine.remove();
  routeMarkers.forEach(marker => marker.remove());
  routeList.innerHTML = '<div class="empty-state">Mencari rute dan waktu perjalanan…</div>';
  statusLabel.textContent = wantsTransit ? "Mencari rute transit dan jadwal…" : "Mengambil rute jalan dari OSRM…";
  document.getElementById("result-context").textContent = `Dari ${origin} ke ${stations[stationInput.value].split(",")[0]}`;
  try {
    const response = await fetch("/api", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        origin: originCoordinates ? "Lokasi saya" : origin,
        originCoordinates,
        station: stationInput.value,
        modes: [...(wantsDrive ? ["DRIVE"] : []), ...(wantsTransit ? ["TRANSIT"] : [])],
        preference,
        departureTime: departureInput?.value ? new Date(departureInput.value).toISOString() : ""
      })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Permintaan rute gagal.");
    routes = result.routes || [];
    renderSawComparison(origin, stationInput.value, result.transitRoutes || []);
    renderRouteComparison(wantsDrive && stationInput.value === "halim" ? routes[0] : null);
    routeList.innerHTML = "";
    if (routes.length) {
      sortRoutes();
      statusLabel.textContent = "Data rute jalan aktual · OSRM / OpenStreetMap";
    }
    if (wantsTransit) {
      appendTransitOption(origin, stationInput.value, result.transitRoutes || [], result.warnings || [], departureInput?.value || "");
      statusLabel.textContent = result.transitRoutes?.length ? "Rute transit dan estimasi waktu berhasil dimuat" : "Jadwal transit belum terhubung; tersedia tautan pencarian Google Maps";
    }
    if (!routes.length && !wantsTransit) routeList.innerHTML = `<div class="empty-state">${escapeHtml(result.message || "Belum ada rute untuk lokasi dan moda ini.")}</div>`;
  } catch (error) {
    routes = [];
    renderSawComparison(origin, stationInput.value, []);
    renderRouteComparison();
    routeList.innerHTML = "";
    if (wantsTransit) appendTransitOption(origin, stationInput.value, [], [error.message], departureInput?.value || "");
    if (wantsDrive) {
      const notice = document.createElement("div");
      notice.className = "empty-state";
      notice.textContent = `Rute kendaraan tidak tersedia: ${error.message}`;
      routeList.prepend(notice);
    }
    statusLabel.textContent = "Layanan pencarian rute tidak tersedia";
  }
}
const transitDepartureInput = document.getElementById("transit-departure");
const transitLocalNow = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
transitDepartureInput.value = transitLocalNow;
transitDepartureInput.min = transitLocalNow;
form.addEventListener("submit", searchRoutes);
journeyForm.addEventListener("submit", planJourney);
document.getElementById("journey-last-cost").addEventListener("input", () => currentJourney && renderJourneyBudget(currentJourney));
document.getElementById("use-location").addEventListener("click", useCurrentLocation);
document.getElementById("journey-use-location").addEventListener("click", useJourneyCurrentLocation);
function showPlannerTab(tabName) {
  const views = {
    station: ["station-tab", "station-view"],
    halim: ["halim-tab", "halim-comparison-view"],
    journey: ["journey-tab", "journey-view"]
  };
  Object.entries(views).forEach(([name, [tabId, viewId]]) => {
    const active = name === tabName;
    const tab = document.getElementById(tabId);
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
    document.getElementById(viewId).hidden = !active;
  });
  window.setTimeout(() => {
    if (tabName === "journey") journeyMap.invalidateSize();
    if (tabName === "station") map.invalidateSize();
  }, 50);
}

document.getElementById("station-tab").addEventListener("click", () => showPlannerTab("station"));
document.getElementById("halim-tab").addEventListener("click", () => showPlannerTab("halim"));
document.getElementById("journey-tab").addEventListener("click", () => showPlannerTab("journey"));
document.getElementById("show-whoosh").addEventListener("click", () => {
  showPlannerTab("journey");
  document.getElementById("journey-origin")?.focus();
});
originInput.addEventListener("input", () => {
  if (originCoordinates) {
    originCoordinates = null;
    originStatus.textContent = "Lokasi GPS dihapus; pencarian memakai alamat yang diketik.";
  }
});
journeyOriginInput.addEventListener("input", () => {
  if (journeyOriginCoordinates) {
    journeyOriginCoordinates = null;
    journeyOriginStatus.textContent = "Lokasi GPS dihapus; pencarian memakai alamat yang diketik.";
  }
});
document.getElementById("compare-all").addEventListener("click", compareAllStations);
document.getElementById("compare-sort").addEventListener("change", renderComparison);
renderRouteComparison();
renderDataPanels();
renderSawComparison("", stationInput.value);
const kcicSearchForm = document.getElementById("kcic-search-form");
const kcicDateInput = document.getElementById("kcic-date");
const kcicToday = new Date();
const toLocalDateInput = date => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};
const kcicLatestDate = new Date(kcicToday);
kcicLatestDate.setDate(kcicLatestDate.getDate() + 14);
kcicDateInput.min = toLocalDateInput(kcicToday);
kcicDateInput.max = toLocalDateInput(kcicLatestDate);
kcicDateInput.value = kcicDateInput.min;
const journeyDateInput = document.getElementById("journey-date");
journeyDateInput.min = kcicDateInput.min;
journeyDateInput.max = kcicDateInput.max;
journeyDateInput.value = kcicDateInput.value;
let kcicLastQuery = null;
let kcicRefreshInProgress = false;
const kcicRefreshButton = document.getElementById("kcic-refresh");

async function refreshKcicAvailability(query = kcicLastQuery) {
  if (!query || kcicRefreshInProgress) return;
  kcicRefreshInProgress = true;
  const status = document.getElementById("kcic-search-status");
  const results = document.getElementById("kcic-results");
  const submitButton = kcicSearchForm.querySelector('button[type="submit"]');
  const stationLabels = new Map([...document.getElementById("kcic-from").options, ...document.getElementById("kcic-to").options].map(option => [option.value, option.textContent]));
  const previousStatus = status.textContent;
  const isInitial = !results.children.length;
  status.textContent = `Memeriksa status resmi KCIC untuk ${stationLabels.get(query.from)} → ${stationLabels.get(query.to)}…`;
  kcicRefreshButton.disabled = true;
  kcicRefreshButton.textContent = "Memeriksa…";
  if (isInitial) submitButton.disabled = true;
  try {
    const response = await fetch("/api/whoosh-schedules", { method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store", body: JSON.stringify(query) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Pencarian jadwal gagal.");
    const checked = data.checkedAt ? new Date(data.checkedAt) : new Date();
    const checkedLabel = new Intl.DateTimeFormat("id-ID", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(checked);
    const freshness = `Dicek ${checkedLabel} WIB · pembaruan otomatis tiap 60 detik selama halaman aktif.`;
    if (!data.trains?.length) {
      results.innerHTML = '<div class="kcic-live-note">KCIC tidak mengembalikan jadwal untuk tanggal dan rute ini.</div>';
      status.textContent = freshness;
      return;
    }
    const seatsHtml = train => (train.priceData || []).map(seat => {
      const availabilityFlag = String(seat.ticketNumFlag ?? "");
      const saleFlag = String(train.saleFlag ?? "");
      const saleOpen = saleFlag !== "0";
      const available = ["1", "2"].includes(availabilityFlag) && saleOpen;
      const soldOut = availabilityFlag === "0" && saleOpen;
      const availabilityLabel = saleFlag === "0" ? "Penjualan ditutup" : available ? "Tiket tersedia" : soldOut ? "Habis" : "Status tidak diberikan";
      const statusClass = available ? "available" : soldOut ? "sold" : "unknown";
      const price = seat.mulCurrencyPriceData?.["360"]?.ticketPrice;
      const fare = price != null && Number.isFinite(Number(price)) ? ` · ${new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(price))}` : "";
      const name = ({ "9": "First Class", M: "Kelas Bisnis", O: "Kelas Ekonomi Premium" })[seat.seatType] || `Kelas ${seat.seatType || "Whoosh"}`;
      return `<div class="kcic-seat"><span>${escapeHtml(name)}${fare}</span><span class="kcic-seat-status ${statusClass}">${availabilityLabel}</span></div>`;
    }).join("");
    results.innerHTML = data.trains.map(train => {
      const departure = String(train.startTime || "").replace(/^(\d{2})(\d{2})$/, "$1:$2");
      const arrival = String(train.arriveTime || "").replace(/^(\d{2})(\d{2})$/, "$1:$2");
      const durationParts = String(train.travelTime || "").split(",");
      const duration = durationParts.length === 3 ? `${Number(durationParts[1]) * 60 + Number(durationParts[2])} menit` : "Durasi tidak tersedia";
      const sale = String(train.saleFlag) === "1" ? "Dapat dipesan" : (train.saleFlagMsg || "Tidak dapat dipesan");
      const seatRows = seatsHtml(train) || '<div class="kcic-live-note">KCIC tidak mengembalikan rincian ketersediaan kelas.</div>';
      return `<article class="kcic-result"><div class="kcic-result-head"><h3>${escapeHtml(train.trainCode || train.trainNo || "Whoosh")}</h3><strong>${escapeHtml(sale)}</strong></div><p class="kcic-result-time">${escapeHtml(departure)} berangkat · ${escapeHtml(arrival)} tiba · ${escapeHtml(duration)}</p><div class="kcic-seat-list">${seatRows}</div><a class="journey-ticket" href="https://ticket.kcic.co.id/webTrade/#/home/index" target="_blank" rel="noopener noreferrer">Konfirmasi & pesan di KCIC ↗</a></article>`;
    }).join("");
    status.textContent = `${data.trains.length} jadwal dari sistem tiket KCIC · ${freshness} Jumlah kursi pasti tidak disediakan oleh KCIC.`;
  } catch (error) {
    status.textContent = `${error.message} Status kursi tidak diperkirakan; cek langsung pada portal tiket KCIC.`;
    if (results.children.length) results.insertAdjacentHTML("afterbegin", '<p class="kcic-live-note">Pembaruan gagal. Status yang tampil adalah hasil pemeriksaan sebelumnya dan mungkin sudah berubah.</p>');
    else results.innerHTML = '<a class="kcic-book-link" href="https://ticket.kcic.co.id/webTrade/#/home/index" target="_blank" rel="noopener noreferrer">Buka portal tiket KCIC ↗</a>';
  } finally {
    kcicRefreshInProgress = false;
    submitButton.disabled = false;
    kcicRefreshButton.disabled = !kcicLastQuery;
    kcicRefreshButton.textContent = "↻ Perbarui ketersediaan";
  }
}

kcicSearchForm.addEventListener("submit", event => {
  event.preventDefault();
  const from = document.getElementById("kcic-from");
  const to = document.getElementById("kcic-to");
  if (from.value === to.value) { document.getElementById("kcic-search-status").textContent = "Pilih stasiun asal dan tujuan yang berbeda."; to.focus(); return; }
  kcicLastQuery = { from: from.value, to: to.value, date: kcicDateInput.value };
  kcicRefreshButton.disabled = false;
  refreshKcicAvailability(kcicLastQuery);
});
kcicRefreshButton.addEventListener("click", () => refreshKcicAvailability());
["kcic-from", "kcic-to", "kcic-date"].forEach(id => document.getElementById(id).addEventListener("change", () => {
  kcicLastQuery = null;
  kcicRefreshButton.disabled = true;
  document.getElementById("kcic-results").replaceChildren();
  document.getElementById("kcic-search-status").textContent = "Pilihan berubah. Cek jadwal untuk mengambil status terbaru langsung dari KCIC.";
}));
window.setInterval(() => {
  if (!document.hidden && kcicLastQuery) refreshKcicAvailability();
}, 60_000);
document.getElementById("sort").addEventListener("change", sortRoutes);
document.querySelectorAll('input[name="mode"]').forEach(input => input.addEventListener("change", () => {
  if (routes.length) searchRoutes(new Event("submit", { cancelable: true }));
}));
stationInput.addEventListener("change", () => {
  if (routes.length) searchRoutes(new Event("submit", { cancelable: true }));
});
document.getElementById("swap-locations").addEventListener("click", () => {
  originInput.value = "";
  originInput.focus();
});
window.addEventListener("resize", () => {
  map.invalidateSize();
  journeyMap.invalidateSize();
});
