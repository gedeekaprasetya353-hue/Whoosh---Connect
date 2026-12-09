(function (root, factory) {
  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.WHOOSH_SAW = api;
  }
})(typeof globalThis === "undefined" ? this : globalThis, function () {
  const ELIGIBLE_DATA_TYPES = new Set(["official", "observed"]);

  const CRITERIA = Object.freeze([
    { id: "fareIdr", label: "Biaya perjalanan", unit: "IDR", type: "cost" },
    { id: "totalDurationMinutes", label: "Total waktu perjalanan", unit: "menit", type: "cost" },
    { id: "accessibilityScore", label: "Aksesibilitas (skala 0–5)", unit: "skor", type: "benefit", maximum: 5 },
    { id: "comfortScore", label: "Kenyamanan (skala 0–5)", unit: "skor", type: "benefit", maximum: 5 }
  ]);

  const TIME_COMPONENTS = Object.freeze([
    { id: "travelMinutes", label: "Durasi perjalanan utama" },
    { id: "waitingMinutes", label: "Waktu tunggu" },
    { id: "transferMinutes", label: "Durasi perpindahan antarmoda" },
    { id: "walkingMinutes", label: "Durasi berjalan kaki" }
  ]);

  function isValidDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }

  function validateEvidence(evidence, label, errors) {
    if (!evidence || !ELIGIBLE_DATA_TYPES.has(evidence.dataType)) {
      errors.push(`${label}: data harus berstatus resmi atau hasil observasi.`);
      return;
    }
    if (typeof evidence.source !== "string" || !evidence.source.trim()) {
      errors.push(`${label}: sumber data belum diisi.`);
    }
    if (!isValidDate(evidence.capturedAt)) {
      errors.push(`${label}: tanggal pengambilan data tidak valid.`);
    }
  }

  function validateWeightEvidence(evidence) {
    const errors = [];
    if (!evidence || evidence.method !== "questionnaire") {
      errors.push("Bobot harus berasal dari hasil kuesioner responden.");
    }
    if (typeof evidence?.source !== "string" || !evidence.source.trim()) {
      errors.push("Sumber rekap bobot kuesioner belum diisi.");
    }
    if (!isValidDate(evidence?.capturedAt)) {
      errors.push("Tanggal pengolahan bobot kuesioner belum valid.");
    }
    if (evidence?.respondentCount !== 5) {
      errors.push("Bobot penelitian harus berasal dari lima responden nyata.");
    }
    return { valid: errors.length === 0, errors };
  }

  function validateWeights(weights) {
    const errors = [];
    if (!weights || typeof weights !== "object") {
      return { valid: false, errors: ["Isi bobot untuk semua kriteria."] };
    }

    let total = 0;
    for (const criterion of CRITERIA) {
      if (!Object.prototype.hasOwnProperty.call(weights, criterion.id)) {
        errors.push(`Bobot ${criterion.label} belum diisi.`);
        continue;
      }
      const value = weights[criterion.id];
      if (typeof value === "number" && Number.isNaN(value)) {
        errors.push(`Bobot ${criterion.label} belum diisi.`);
      } else if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 100) {
        errors.push(`Bobot ${criterion.label} harus berupa angka antara 0% dan 100%.`);
      } else {
        total += value;
      }
    }

    for (const id of Object.keys(weights)) {
      if (!CRITERIA.some(criterion => criterion.id === id)) {
        errors.push(`Bobot kriteria tidak dikenal: ${id}.`);
      }
    }
    if (Math.abs(total - 100) > 1e-8) errors.push(`Jumlah bobot harus 100% (saat ini ${total}%).`);
    return { valid: errors.length === 0, errors, total };
  }

  function totalDurationMinutes(alternative) {
    const metrics = alternative?.metrics || {};
    const values = TIME_COMPONENTS.map(component => metrics[component.id]?.value);
    return values.every(value => typeof value === "number" && Number.isFinite(value) && value >= 0)
      ? values.reduce((total, value) => total + value, 0)
      : null;
  }

  function validateAlternatives(alternatives) {
    const errors = [];
    if (!Array.isArray(alternatives) || alternatives.length < 3) {
      return { valid: false, errors: ["SAW memerlukan sedikitnya tiga alternatif."] };
    }

    const ids = new Set();
    const origins = new Set();
    const destinations = new Set();

    alternatives.forEach((alternative, index) => {
      const label = alternative?.name || alternative?.id || `Alternatif ${index + 1}`;
      if (!alternative || typeof alternative !== "object") {
        errors.push(`${label}: data alternatif tidak valid.`);
        return;
      }
      if (typeof alternative.id !== "string" || !alternative.id.trim() || ids.has(alternative.id)) {
        errors.push(`${label}: ID kosong atau duplikat.`);
      }
      ids.add(alternative.id);

      if (typeof alternative.origin !== "string" || !alternative.origin.trim()) {
        errors.push(`${label}: titik asal belum diisi.`);
      } else {
        origins.add(alternative.origin.trim().toLocaleLowerCase("id-ID"));
      }
      if (typeof alternative.destination !== "string" || !alternative.destination.trim()) {
        errors.push(`${label}: tujuan akhir belum diisi.`);
      } else {
        destinations.add(alternative.destination.trim().toLocaleLowerCase("id-ID"));
      }
      if (typeof alternative.sequence !== "string" || !alternative.sequence.trim()) {
        errors.push(`${label}: urutan moda dan titik perpindahan belum diisi.`);
      }
      validateEvidence(alternative.routeEvidence, `${label} (rute)`, errors);

      for (const criterion of CRITERIA) {
        if (criterion.id === "totalDurationMinutes") {
          for (const component of TIME_COMPONENTS) {
            const metric = alternative.metrics?.[component.id];
            const componentLabel = `${label} · ${component.label}`;
            if (!metric || typeof metric.value !== "number" || !Number.isFinite(metric.value) || metric.value < 0) {
              errors.push(`${componentLabel}: nilai belum tersedia atau tidak valid.`);
              continue;
            }
            validateEvidence(metric.evidence, componentLabel, errors);
          }
          continue;
        }

        const metric = alternative.metrics?.[criterion.id];
        const metricLabel = `${label} · ${criterion.label}`;
        if (!metric || typeof metric.value !== "number" || !Number.isFinite(metric.value) || metric.value < 0) {
          errors.push(`${metricLabel}: nilai belum tersedia atau tidak valid.`);
          continue;
        }
        if (Number.isFinite(criterion.maximum) && metric.value > criterion.maximum) {
          errors.push(`${metricLabel}: nilai maksimum adalah ${criterion.maximum}.`);
        }
        validateEvidence(metric.evidence, metricLabel, errors);
      }
    });

    if (origins.size > 1) errors.push("Semua alternatif harus menggunakan titik asal yang sama.");
    if (destinations.size > 1) errors.push("Semua alternatif harus menggunakan titik tujuan akhir yang sama.");
    return { valid: errors.length === 0, errors };
  }

  function metricValue(alternative, criterion) {
    return criterion.id === "totalDurationMinutes"
      ? totalDurationMinutes(alternative)
      : alternative.metrics[criterion.id].value;
  }

  function calculate(alternatives, weights, weightEvidence) {
    const weightValidation = validateWeights(weights);
    const evidenceValidation = validateWeightEvidence(weightEvidence);
    const alternativeValidation = validateAlternatives(alternatives);
    const blockers = [
      ...weightValidation.errors,
      ...evidenceValidation.errors,
      ...alternativeValidation.errors
    ];
    const valuesByCriterion = {};

    if (Array.isArray(alternatives)) {
      for (const criterion of CRITERIA) {
        const values = alternatives.map(alternative =>
          alternative && typeof alternative === "object" ? metricValue(alternative, criterion) : null
        );
        valuesByCriterion[criterion.id] = values;
        if (values.some(value => typeof value !== "number" || !Number.isFinite(value))) continue;
        if (criterion.type === "cost" && values.some(value => value <= 0)) {
          blockers.push(`${criterion.label}: normalisasi cost memerlukan nilai lebih besar dari 0.`);
        }
        if (criterion.type === "benefit" && Math.max(...values) <= 0) {
          blockers.push(`${criterion.label}: nilai maksimum benefit harus lebih besar dari 0.`);
        }
      }
    }

    if (blockers.length > 0) return { calculated: false, blockers, criteria: CRITERIA };

    const normalized = alternatives.map(() => ({}));
    for (const criterion of CRITERIA) {
      const values = valuesByCriterion[criterion.id];
      const reference = criterion.type === "cost" ? Math.min(...values) : Math.max(...values);
      values.forEach((value, index) => {
        normalized[index][criterion.id] = criterion.type === "cost"
          ? reference / value
          : value / reference;
      });
    }

    const matrix = alternatives.map(alternative => ({
      id: alternative.id,
      name: alternative.name,
      values: Object.fromEntries(CRITERIA.map(criterion => [
        criterion.id,
        metricValue(alternative, criterion)
      ]))
    }));

    const ranking = alternatives.map((alternative, index) => {
      const contributions = {};
      let preference = 0;
      for (const criterion of CRITERIA) {
        const contribution = normalized[index][criterion.id] * weights[criterion.id] / 100;
        contributions[criterion.id] = contribution;
        preference += contribution;
      }
      return { id: alternative.id, name: alternative.name, preference, normalized: normalized[index], contributions };
    }).sort((first, second) => second.preference - first.preference);

    return { calculated: true, blockers: [], criteria: CRITERIA, matrix, normalized, ranking };
  }

  return Object.freeze({
    CRITERIA,
    TIME_COMPONENTS,
    calculate,
    totalDurationMinutes,
    validateAlternatives,
    validateWeightEvidence,
    validateWeights
  });
});
