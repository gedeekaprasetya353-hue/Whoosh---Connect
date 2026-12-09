(function () {
  const saw = window.WHOOSH_SAW;
  const form = document.getElementById("halim-route-search");
  const destinationInput = document.getElementById("halim-destination");
  const providerList = document.getElementById("halim-provider-routes");
  const alternativesList = document.getElementById("halim-alternatives");
  const weightInputs = document.getElementById("halim-weight-inputs");
  const searchStatus = document.getElementById("halim-search-status");
  const STORAGE_KEY = "whoosConnectHalimAlternatives";
  const evidenceTypes = [
    ["official", "Resmi"],
    ["observed", "Hasil observasi"],
    ["simulation", "Simulasi"],
    ["unverified", "Belum terverifikasi"]
  ];
  const labels = {
    official: "Resmi",
    observed: "Observasi",
    simulation: "Simulasi",
    unverified: "Belum terverifikasi"
  };
  let alternatives = [];
  let providerRoutes = [];
  let storedAlternatives = {};
  let storageError = "";
  let searchError = "";

  if (!saw) {
    document.getElementById("halim-saw-status").textContent = "Modul SAW tidak berhasil dimuat.";
    form.querySelector('button[type="submit"]').disabled = true;
    return;
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function destinationKey(value) {
    return String(value || "").trim().toLocaleLowerCase("id-ID");
  }

  function emptyEvidence() {
    return { dataType: "unverified", source: "", capturedAt: "" };
  }

  function isRecord(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function normalizeEvidence(evidence) {
    const value = isRecord(evidence) ? evidence : {};
    return {
      dataType: evidenceTypes.some(([type]) => type === value.dataType) ? value.dataType : "unverified",
      source: typeof value.source === "string" ? value.source : "",
      capturedAt: typeof value.capturedAt === "string" ? value.capturedAt : ""
    };
  }

  const HALIM_ORIGIN = "Stasiun Kereta Cepat Whoosh Halim";

  function emptyAlternative(index, destination) {
    const metrics = {};

    saw.CRITERIA.filter(criterion => criterion.id !== "totalDurationMinutes").forEach(criterion => {
      metrics[criterion.id] = { value: null, evidence: emptyEvidence() };
    });
    saw.TIME_COMPONENTS.forEach(component => {
      metrics[component.id] = { value: null, evidence: emptyEvidence() };
    });

    return {
      id: `A${index + 1}`,
      name: "",
      origin: HALIM_ORIGIN,
      destination,
      sequence: "",
      transferPoints: "",
      routeEvidence: emptyEvidence(),
      metrics
    };
  }

  function readStoredAlternatives() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return {};
      const parsed = JSON.parse(saved);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("Format data lokal bukan objek tujuan.");
      }
      return parsed;
    } catch (error) {
      storageError = `Data alternatif lokal tidak bisa dibaca: ${error.message}. Data belum ditimpa.`;
      return {};
    }
  }

  function persistAlternatives() {
    if (storageError) return;
    const key = destinationKey(destinationInput.value);
    if (!key) return;
    try {
      storedAlternatives[key] = alternatives;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(storedAlternatives));
    } catch (error) {
      storageError = `Perubahan belum tersimpan di browser: ${error.message}.`;
      searchStatus.textContent = storageError;
    }
  }

  function loadDestinationAlternatives() {
    const key = destinationKey(destinationInput.value);
    const destination = destinationInput.value.trim();
    const saved = key ? storedAlternatives[key] : null;
    const validSavedAlternatives = Array.isArray(saved) && saved.length === 3 && saved.every(isRecord);
    if (saved != null && !validSavedAlternatives && !storageError) {
      storageError = "Format alternatif lokal tidak valid. Data yang ada belum ditimpa.";
      searchStatus.textContent = storageError;
    }
    alternatives = validSavedAlternatives
      ? saved
      : [0, 1, 2].map(index => emptyAlternative(index, destinationInput.value.trim()));
    alternatives.forEach((alternative, index) => {
      alternative.id = `A${index + 1}`;
      alternative.origin = HALIM_ORIGIN;
      alternative.destination = destination;
      alternative.name = typeof alternative.name === "string" ? alternative.name : "";
      alternative.sequence = typeof alternative.sequence === "string" ? alternative.sequence : "";
      alternative.transferPoints = typeof alternative.transferPoints === "string" ? alternative.transferPoints : "";
      alternative.metrics = isRecord(alternative.metrics) ? alternative.metrics : {};
      const metricIds = [
        ...saw.CRITERIA.filter(criterion => criterion.id !== "totalDurationMinutes").map(criterion => criterion.id),
        ...saw.TIME_COMPONENTS.map(component => component.id)
      ];
      metricIds.forEach(metricId => {
        const metric = alternative.metrics[metricId];
        if (!isRecord(metric)) {
          alternative.metrics[metricId] = { value: null, evidence: emptyEvidence() };
        } else {
          metric.value = typeof metric.value === "number" && Number.isFinite(metric.value) ? metric.value : null;
          metric.evidence = normalizeEvidence(metric.evidence);
        }
      });
      alternative.routeEvidence = normalizeEvidence(alternative.routeEvidence);
    });
    renderAlternativeEditors();
    renderSaw();
  }

  function typeOptions(selected) {
    return evidenceTypes.map(([value, label]) =>
      `<option value="${value}"${selected === value ? " selected" : ""}>${label}</option>`
    ).join("");
  }

  function metricEditor(alternative, routeIndex, criterion) {
    const metric = alternative.metrics[criterion.id];
    const value = metric.value == null ? "" : metric.value;
    const evidence = metric.evidence || emptyEvidence();
    const step = criterion.id === "fareIdr" ? "100" : "0.1";
    const max = ["accessibilityScore", "comfortScore"].includes(criterion.id) ? ' max="5"' : "";
    return `<fieldset class="halim-metric">
      <label for="${alternative.id}-${criterion.id}">${escapeHtml(criterion.label)}</label>
      <input id="${alternative.id}-${criterion.id}" data-route-index="${routeIndex}" data-metric="${criterion.id}" data-part="value" type="number" min="0"${max} step="${step}" value="${escapeHtml(value)}" placeholder="Belum tersedia">
      <div class="halim-evidence">
        <select data-route-index="${routeIndex}" data-metric="${criterion.id}" data-part="dataType" aria-label="Jenis data ${escapeHtml(criterion.label)}">${typeOptions(evidence.dataType)}</select>
        <input data-route-index="${routeIndex}" data-metric="${criterion.id}" data-part="source" value="${escapeHtml(evidence.source)}" placeholder="Sumber data" aria-label="Sumber ${escapeHtml(criterion.label)}">
        <input data-route-index="${routeIndex}" data-metric="${criterion.id}" data-part="capturedAt" type="date" value="${escapeHtml(evidence.capturedAt)}" aria-label="Tanggal data ${escapeHtml(criterion.label)}">
      </div>
    </fieldset>`;
  }

  function renderAlternativeEditors() {
    alternativesList.innerHTML = alternatives.map((alternative, index) => {
      const durationComponents = saw.TIME_COMPONENTS
        .map(component => metricEditor(alternative, index, component))
        .join("");
      return `
      <details class="halim-alternative-editor"${index === 0 ? " open" : ""}>
        <summary>${escapeHtml(alternative.id)} · ${escapeHtml(alternative.name || "Belum tersedia")}</summary>
        <div class="halim-route-fields">
          <div class="halim-field"><label for="${alternative.id}-name">NAMA ALTERNATIF</label><input id="${alternative.id}-name" data-route-index="${index}" data-field="name" value="${escapeHtml(alternative.name)}" placeholder="Nama sesuai sumber rute"></div>
          <div class="halim-field"><label>ASAL</label><input value="${escapeHtml(HALIM_ORIGIN)}" disabled></div>
          <div class="halim-field"><label for="${alternative.id}-destination">TUJUAN</label><input id="${alternative.id}-destination" value="${escapeHtml(alternative.destination)}" disabled></div>
          <div class="halim-field"><label for="${alternative.id}-sequence">URUTAN MODA DAN TITIK</label><textarea id="${alternative.id}-sequence" data-route-index="${index}" data-field="sequence" placeholder="Stasiun Halim → moda → titik perpindahan → tujuan">${escapeHtml(alternative.sequence)}</textarea></div>
          <div class="halim-field"><label for="${alternative.id}-transfers">TITIK PERPINDAHAN</label><textarea id="${alternative.id}-transfers" data-route-index="${index}" data-field="transferPoints" placeholder="Tulis titik perpindahan atau “Tidak ada”">${escapeHtml(alternative.transferPoints)}</textarea></div>
          <div class="halim-field"><label>JENIS SUMBER RUTE</label><select data-route-index="${index}" data-route-evidence="dataType">${typeOptions(alternative.routeEvidence.dataType)}</select></div>
          <div class="halim-field"><label>SUMBER DAN TANGGAL RUTE</label><input data-route-index="${index}" data-route-evidence="source" value="${escapeHtml(alternative.routeEvidence.source)}" placeholder="Sumber urutan moda"><input data-route-index="${index}" data-route-evidence="capturedAt" type="date" value="${escapeHtml(alternative.routeEvidence.capturedAt)}" aria-label="Tanggal sumber rute"></div>
        </div>
        <p>C2 total waktu dihitung dari perjalanan utama + tunggu + perpindahan + berjalan kaki. Isi setiap komponen dengan sumbernya; aplikasi tidak mengisi komponen yang kosong dengan nol.</p>
        <h4>Komponen total waktu</h4>
        <div class="halim-metric-grid">${durationComponents}</div>
        <h4>Kriteria SAW</h4>
        <div class="halim-metric-grid">${saw.CRITERIA.filter(criterion => criterion.id !== "totalDurationMinutes").map(criterion => metricEditor(alternative, index, criterion)).join("")}</div>
      </details>`;
    }).join("");
  }

  function formatMetric(metric, criterion) {
    if (!metric || !Number.isFinite(metric.value)) return "Belum tersedia";
    if (criterion.id === "fareIdr") {
      return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(metric.value);
    }
    if (["accessibilityScore", "comfortScore"].includes(criterion.id)) return `${metric.value}/5`;
    return `${metric.value} menit`;
  }

  function criterionMetric(alternative, criterion) {
    return criterion.id === "totalDurationMinutes"
      ? { value: saw.totalDurationMinutes(alternative) }
      : alternative.metrics[criterion.id];
  }

  function metricEvidenceText(metric, criterion, alternative) {
    if (!metric || !Number.isFinite(metric.value)) return "Belum tersedia";
    if (criterion.id === "totalDurationMinutes") {
      return saw.TIME_COMPONENTS.map(component => {
        const evidence = alternative.metrics[component.id]?.evidence || {};
        return `${component.label}: ${labels[evidence.dataType] || "Belum terverifikasi"} · ${evidence.source?.trim() || "sumber belum diisi"} · ${evidence.capturedAt || "tanggal belum diisi"}`;
      }).join("; ");
    }
    const evidence = metric.evidence || {};
    const kind = labels[evidence.dataType] || "Belum terverifikasi";
    const source = evidence.source?.trim() || "sumber belum diisi";
    const date = evidence.capturedAt || "tanggal belum diisi";
    return `${kind} · ${source} · ${date}`;
  }

  function renderWeightInputs() {
    weightInputs.innerHTML = saw.CRITERIA.map(criterion => `
      <label for="weight-${criterion.id}">
        ${escapeHtml(criterion.label)}<span>%</span>
        <input
          id="weight-${criterion.id}"
          type="number"
          min="0"
          max="100"
          step="0.1"
          value=""
          placeholder="Hasil kuesioner"
          data-weight="${criterion.id}"
        >
      </label>
    `).join("");
  }

  function getWeights() {
    return Object.fromEntries([...weightInputs.querySelectorAll("[data-weight]")].map(input => [
      input.dataset.weight,
      input.value.trim() === "" ? Number.NaN : Number(input.value)
    ]));
  }

  function getWeightEvidence() {
    const countValue = document.getElementById("halim-weight-respondents").value.trim();
    return {
      method: "questionnaire",
      source: document.getElementById("halim-weight-source").value.trim(),
      capturedAt: document.getElementById("halim-weight-date").value,
      respondentCount: countValue ? Number(countValue) : null
    };
  }

  function weightLabel(id) {
    const weight = Number(getWeights()[id]);
    return Number.isFinite(weight) ? `${weight}%` : "Belum valid";
  }

  function renderProviderRoutes() {
    if (!providerRoutes.length) {
      providerList.innerHTML = `<p class="empty-state">${searchError ? escapeHtml(searchError) : "Belum ada hasil provider. Cari tujuan untuk memeriksa rute yang tersedia."}</p>`;
      return;
    }
    providerList.innerHTML = providerRoutes.map((route, index) => {
      const transfers = Array.isArray(route.transferPoints) && route.transferPoints.length
        ? route.transferPoints.join(", ")
        : route.transferCount === 0 ? "Tidak ada yang dilaporkan" : "Belum tersedia";
      const duration = Number.isFinite(route.totalDurationMinutes)
        ? `${route.totalDurationMinutes.toFixed(1)} menit · estimasi total provider`
        : Number.isFinite(route.providerDurationMinutes)
          ? `${route.providerDurationMinutes.toFixed(1)} menit · estimasi berkendara OSRM, bukan total perjalanan`
          : "Belum tersedia";
      const segments = Array.isArray(route.segments) && route.segments.length
        ? route.segments.map(segment => `${segment.line || segment.label || segment.modeLabel || "Moda"}${segment.departureStop ? ` (${segment.departureStop} → ${segment.arrivalStop || "tujuan"})` : ""}`).join(" → ")
        : route.sequence;
      return `<article class="halim-provider-card">
        <h3>${escapeHtml(route.name || `Rute provider ${index + 1}`)}</h3>
        <p><strong>Urutan:</strong> ${escapeHtml(segments || "Belum tersedia")}</p>
        <p><strong>Titik perpindahan:</strong> ${escapeHtml(transfers)}</p>
        <p><strong>Durasi:</strong> ${escapeHtml(duration)}</p>
        ${route.roadSummary ? `<p><strong>Ringkasan jalan:</strong> ${escapeHtml(route.roadSummary)}</p>` : ""}
        ${Number.isFinite(route.distanceKm) ? `<p><strong>Jarak berkendara:</strong> ${route.distanceKm.toFixed(2)} km</p>` : ""}
        ${Number.isFinite(route.walkingDistanceMeters) ? `<p><strong>Jarak jalan kaki:</strong> ${escapeHtml(route.walkingDistanceMeters)} meter · durasi belum tersedia</p>` : ""}
        <p><strong>Berjalan kaki:</strong> ${Number.isFinite(route.walkingMinutes) ? `${route.walkingMinutes} menit · ${escapeHtml(route.source)}` : "Belum tersedia"}</p>
        <p><strong>Tarif / tunggu / aksesibilitas:</strong> Belum tersedia</p>
        <p><strong>Sumber:</strong> ${escapeHtml(route.source || "Belum tersedia")} · ${escapeHtml(route.capturedAt || "tanggal belum tersedia")} · Simulasi</p>
        <button class="select-route" type="button" data-import-route="${index}">Isi slot alternatif kosong</button>
      </article>`;
    }).join("");
  }

  function renderRouteSummary(alternative, index) {
    const total = saw.totalDurationMinutes(alternative);
    const duration = total == null ? "Belum tersedia" : `${total.toFixed(1)} menit`;
    const fields = saw.CRITERIA.map(criterion => {
      const metric = criterionMetric(alternative, criterion);
      return `<dt>${escapeHtml(criterion.label)}</dt><dd>${escapeHtml(formatMetric(metric, criterion))}<br><small>${escapeHtml(metricEvidenceText(metric, criterion, alternative))}</small></dd>`;
    }).join("");
    const routeEvidence = alternative.routeEvidence || {};
    return `<article class="comparison-card">
      <h3>${escapeHtml(alternative.id)} · ${escapeHtml(alternative.name || "Belum tersedia")}</h3>
      <p><strong>Asal:</strong> ${escapeHtml(alternative.origin)}</p>
      <p><strong>Tujuan:</strong> ${escapeHtml(alternative.destination || "Belum tersedia")}</p>
      <p><strong>Rute:</strong> ${escapeHtml(alternative.sequence || "Belum tersedia")}</p>
      <p><strong>Titik perpindahan:</strong> ${escapeHtml(alternative.transferPoints || "Belum tersedia")}</p>
      <p><strong>Total durasi:</strong> ${escapeHtml(duration)} <small>(perjalanan utama + tunggu + perpindahan + berjalan kaki)</small></p>
      <p><strong>Urutan moda tercatat:</strong> ${escapeHtml(labels[routeEvidence.dataType] || "Belum terverifikasi")} · ${escapeHtml(routeEvidence.source || "sumber belum diisi")} · ${escapeHtml(routeEvidence.capturedAt || "tanggal belum diisi")}</p>
      <dl>${fields}</dl>
      <button class="select-route" type="button" data-edit-route="${index}">Ubah data</button>
    </article>`;
  }

  function renderSaw() {
    alternativesList.querySelectorAll(".halim-alternative-editor").forEach((editor, index) => {
      const summary = editor.querySelector("summary");
      if (summary) summary.textContent = `${alternatives[index].id} · ${alternatives[index].name || "Belum tersedia"}`;
    });
    const weights = getWeights();
    const weightValidation = saw.validateWeights(weights);
    const evidence = getWeightEvidence();
    const evidenceValidation = saw.validateWeightEvidence(evidence);
    const totalWeight = weightValidation.total;
    document.getElementById("halim-weight-status").textContent =
      `${Object.values(weights).some(Number.isFinite) ? `Jumlah bobot: ${totalWeight}%. ` : "Bobot belum diisi. "}${weightValidation.errors[0] || evidenceValidation.errors[0] || "Bobot dan sumber kuesioner valid."}`;

    const result = saw.calculate(alternatives, weights, evidence);
    const status = document.getElementById("halim-saw-status");
    const recommendation = document.getElementById("halim-recommendation");
    const headers = `<tr><th>Alternatif</th>${saw.CRITERIA.map(criterion => `<th>${escapeHtml(criterion.label)} · ${weightLabel(criterion.id)}</th>`).join("")}</tr>`;
    document.getElementById("halim-decision-head").innerHTML = headers;
    document.getElementById("halim-normalized-head").innerHTML = headers;
    document.getElementById("halim-decision-body").innerHTML = alternatives.map(alternative =>
      `<tr><th>${escapeHtml(alternative.id)} · ${escapeHtml(alternative.name || "Belum tersedia")}</th>${saw.CRITERIA.map(criterion => `<td>${escapeHtml(formatMetric(criterionMetric(alternative, criterion), criterion))}</td>`).join("")}</tr>`
    ).join("");
    document.getElementById("halim-normalized-body").innerHTML = result.calculated
      ? alternatives.map((alternative, index) => `<tr><th>${escapeHtml(alternative.id)}</th>${saw.CRITERIA.map(criterion => {
        const normalized = result.normalized[index][criterion.id];
        const contribution = normalized * Number(weights[criterion.id]) / 100;
        return `<td>${normalized.toFixed(4)} · ${contribution.toFixed(4)}</td>`;
      }).join("")}</tr>`).join("")
      : `<tr><td colspan="${saw.CRITERIA.length + 1}">Belum dihitung karena data wajib atau bobot belum valid.</td></tr>`;

    if (!result.calculated) {
      const blockerList = result.blockers.slice(0, 5).map(error => `<li>${escapeHtml(error)}</li>`).join("");
      const remaining = result.blockers.length > 5 ? `<li>Dan ${result.blockers.length - 5} kekurangan lainnya.</li>` : "";
      status.innerHTML = `<strong>SAW belum dihitung.</strong><p>Perhitungan akhir menunggu hasil kuesioner dari lima responden dan data rute resmi/observasi yang lengkap.</p><ul>${blockerList}${remaining}</ul>`;
      document.getElementById("halim-ranking-body").innerHTML = "";
      recommendation.textContent = "Rekomendasi belum tersedia. Lengkapi data rute dan masukkan bobot hanya setelah hasil kuesioner nyata tersedia.";
      return;
    }

    let previousRank = 0;
    const rankingRows = result.ranking.map((route, index) => {
      const sameAsPrevious = index > 0 && Math.abs(route.preference - result.ranking[index - 1].preference) < 1e-10;
      const rank = sameAsPrevious ? previousRank : index + 1;
      previousRank = rank;
      const winner = index === 0 && Math.abs(route.preference - result.ranking[0].preference) >= 1e-10;
      return `<tr${winner ? ' class="recommended-row"' : ""}><th>${escapeHtml(route.id)} · ${escapeHtml(route.name)}</th><td>${route.preference.toFixed(4)}</td><td>${rank}</td></tr>`;
    }).join("");
    document.getElementById("halim-ranking-body").innerHTML = rankingRows;
    const tiedTop = result.ranking.length > 1 && Math.abs(result.ranking[0].preference - result.ranking[1].preference) < 1e-10;
    const top = result.ranking[0];
    const runnerUp = result.ranking[1];
    const strongest = saw.CRITERIA.map(criterion => ({
      label: criterion.label,
      difference: top.contributions[criterion.id] - runnerUp.contributions[criterion.id]
    })).sort((first, second) => second.difference - first.difference)[0];
    status.innerHTML = `<strong>SAW dihitung dari data lengkap.</strong><p>Alternatif dengan nilai preferensi tertinggi: ${escapeHtml(top.id)} · ${top.preference.toFixed(4)}.</p>`;
    recommendation.textContent = tiedTop
      ? `Belum ada satu rekomendasi tunggal: ${top.id} dan ${result.ranking[1].id} memiliki nilai yang sama.`
      : `Rekomendasi SAW: ${top.id} · ${top.name}. Nilai tertinggi ${top.preference.toFixed(4)}; keunggulan kontribusi terbesar dibanding peringkat berikutnya berasal dari ${strongest.label}. Hasil hanya mencerminkan data dan bobot yang dicatat.`;
  }

  function updateAlternativeFromInput(input) {
    const routeIndex = Number(input.dataset.routeIndex);
    const alternative = alternatives[routeIndex];
    if (!alternative) return;
    if (input.dataset.metric) {
      const metric = alternative.metrics[input.dataset.metric];
      const part = input.dataset.part;
      if (part === "value") {
        metric.value = input.value.trim() === "" ? null : Number(input.value);
      } else {
        metric.evidence[part] = input.value;
      }
    } else if (input.dataset.routeEvidence) {
      alternative.routeEvidence[input.dataset.routeEvidence] = input.value;
    } else if (input.dataset.field) {
      alternative[input.dataset.field] = input.value;
    }
    alternative.destination = destinationInput.value.trim();
    persistAlternatives();
    renderSaw();
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const destination = destinationInput.value.trim();
    if (!destination) {
      searchStatus.textContent = "Masukkan tujuan akhir dari Stasiun Halim.";
      destinationInput.focus();
      return;
    }
    loadDestinationAlternatives();
    searchStatus.textContent = `Mencari rute nyata dari Stasiun Halim ke ${destination}…${storageError ? ` ${storageError}` : ""}`;
    searchError = "";
    providerRoutes = [];
    renderProviderRoutes();
    const departureValue = document.getElementById("halim-departure").value;
    const departureTime = departureValue ? new Date(departureValue).toISOString() : "";
    try {
      const response = await fetch("/api/halim/routes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ destination, departureTime })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Pencarian rute dari Halim gagal.");
      providerRoutes = Array.isArray(data.routes) ? data.routes : [];
      searchError = data.warnings?.join(" ") || "";
      renderProviderRoutes();
      searchStatus.textContent = providerRoutes.length
        ? `${providerRoutes.length} rute provider ditemukan. Semua hasil provider ditandai simulasi; rute tidak ditambah jika layanan tidak mengembalikannya.${providerRoutes.length < 3 ? ` Baru tersedia ${providerRoutes.length} dari tiga slot; lengkapi slot lain dengan sumber data nyata.` : ""} ${searchError} ${storageError}`
        : `Belum ada rute provider untuk tujuan ini. ${searchError} ${storageError}`;
    } catch (error) {
      searchError = error.message;
      providerRoutes = [];
      renderProviderRoutes();
      searchStatus.textContent = `Pencarian gagal: ${error.message} ${storageError}`;
    }
  });

  alternativesList.addEventListener("input", event => {
    if (event.target.matches("[data-route-index]")) updateAlternativeFromInput(event.target);
  });
  alternativesList.addEventListener("change", event => {
    if (event.target.matches("[data-route-index]")) updateAlternativeFromInput(event.target);
  });
  weightInputs.addEventListener("input", renderSaw);
  ["halim-weight-source", "halim-weight-date", "halim-weight-respondents"].forEach(id => {
    document.getElementById(id).addEventListener("input", renderSaw);
    document.getElementById(id).addEventListener("change", renderSaw);
  });
  providerList.addEventListener("click", event => {
    const button = event.target.closest("[data-import-route]");
    if (!button) return;
    const route = providerRoutes[Number(button.dataset.importRoute)];
    const slot = alternatives.find(alternative => !alternative.name.trim() && !alternative.sequence.trim());
    if (!route || !slot) {
      searchStatus.textContent = "Tidak ada slot kosong. Ubah salah satu alternatif secara manual agar data yang sudah diisi tidak tertimpa.";
      return;
    }
    slot.name = route.name || route.id;
    slot.sequence = route.sequence || "";
    slot.transferPoints = Array.isArray(route.transferPoints) && route.transferPoints.length
      ? route.transferPoints.join(", ")
      : route.transferCount === 0 ? "Tidak ada" : "";
    slot.routeEvidence = { ...route.routeEvidence };
    const metricIds = [
      ...saw.CRITERIA.filter(criterion => criterion.id !== "totalDurationMinutes").map(criterion => criterion.id),
      ...saw.TIME_COMPONENTS.map(component => component.id)
    ];
    metricIds.forEach(metricId => {
      const sourceMetric = route.metrics?.[metricId];
      if (sourceMetric && Number.isFinite(sourceMetric.value)) {
        slot.metrics[metricId] = {
          value: sourceMetric.value,
          evidence: {
            dataType: sourceMetric.dataType || "simulation",
            source: sourceMetric.source || route.source || "",
            capturedAt: sourceMetric.capturedAt || route.capturedAt || ""
          }
        };
      }
    });
    slot.destination = destinationInput.value.trim();
    persistAlternatives();
    renderAlternativeEditors();
    renderSaw();
    searchStatus.textContent = `${route.name || route.id} dimasukkan sebagai data provider/simulasi ke ${slot.id}. Data tersebut belum layak untuk ranking SAW. ${storageError}`;
  });
  alternativesList.addEventListener("click", event => {
    const button = event.target.closest("[data-edit-route]");
    if (!button) return;
    const editor = alternativesList.querySelectorAll(".halim-alternative-editor")[Number(button.dataset.editRoute)];
    editor?.scrollIntoView({ behavior: "smooth", block: "start" });
    editor?.setAttribute("open", "");
  });

  renderWeightInputs();
  storedAlternatives = readStoredAlternatives();
  renderProviderRoutes();
  loadDestinationAlternatives();
  if (storageError) searchStatus.textContent = storageError;
  })();