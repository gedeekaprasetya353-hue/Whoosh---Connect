const test = require("node:test");
const assert = require("node:assert/strict");
const { calculate, totalDurationMinutes, validateWeightEvidence, validateWeights } = require("../route-saw.js");

const weights = {
  fareIdr: 25,
  totalDurationMinutes: 35,
  accessibilityScore: 20,
  comfortScore: 20
};

const weightEvidence = {
  method: "questionnaire",
  source: "Synthetic unit-test questionnaire summary",
  capturedAt: "2026-01-15",
  respondentCount: 5
};

function metric(value) {
  return {
    value,
    evidence: {
      dataType: "observed",
      source: "Synthetic unit-test fixture",
      capturedAt: "2026-01-15"
    }
  };
}

function alternative(id, destination, values) {
  return {
    id,
    name: id,
    origin: "Stasiun Kereta Cepat Whoosh Halim",
    destination,
    sequence: "Stasiun Halim → moda hasil observasi → tujuan uji",
    routeEvidence: {
      dataType: "observed",
      source: "Synthetic unit-test fixture",
      capturedAt: "2026-01-15"
    },
    metrics: {
      fareIdr: metric(values[0]),
      travelMinutes: metric(values[1]),
      waitingMinutes: metric(values[2]),
      transferMinutes: metric(values[3]),
      walkingMinutes: metric(values[4]),
      accessibilityScore: metric(values[5]),
      comfortScore: metric(values[6])
    }
  };
}

test("uses four criteria and standard cost/benefit normalization for an auditable ranking", () => {
  const routes = [
    alternative("A1", "tujuan-uji", [20000, 30, 10, 5, 10, 4, 3]),
    alternative("A2", "tujuan-uji", [30000, 20, 5, 0, 20, 3, 4]),
    alternative("A3", "tujuan-uji", [10000, 40, 15, 0, 5, 5, 5])
  ];

  const result = calculate(routes, weights, weightEvidence);
  assert.equal(result.calculated, true);
  assert.deepEqual(result.criteria.map(criterion => criterion.id), [
    "fareIdr", "totalDurationMinutes", "accessibilityScore", "comfortScore"
  ]);
  assert.deepEqual(result.matrix.map(route => route.values.totalDurationMinutes), [55, 45, 60]);
  assert.deepEqual(result.normalized.map(row => row.fareIdr), [0.5, 1 / 3, 1]);
  assert.deepEqual(result.normalized.map(row => row.totalDurationMinutes), [45 / 55, 1, 45 / 60]);
  assert.deepEqual(result.normalized.map(row => row.accessibilityScore), [0.8, 0.6, 1]);
  assert.deepEqual(result.normalized.map(row => row.comfortScore), [0.6, 0.8, 1]);
  assert.equal(result.ranking[0].id, "A3");
  assert.ok(Math.abs(result.ranking[0].preference - 0.9125) < 1e-10);
});

test("blocks ranking unless all four weights total exactly 100 percent", () => {
  const routes = [
    alternative("A1", "tujuan-uji", [1000, 10, 1, 0, 1, 1, 1]),
    alternative("A2", "tujuan-uji", [2000, 20, 2, 0, 2, 2, 2]),
    alternative("A3", "tujuan-uji", [3000, 30, 3, 0, 3, 3, 3])
  ];
  assert.equal(validateWeights(weights).valid, true);
  for (const fareWeight of [24, 25.0005]) {
    const result = calculate(routes, { ...weights, fareIdr: fareWeight }, weightEvidence);
    assert.equal(result.calculated, false);
    assert.match(result.blockers.join(" "), /harus 100%/);
  }
});

test("reports unset questionnaire weights as missing instead of malformed", () => {
  const result = validateWeights({
    fareIdr: Number.NaN,
    totalDurationMinutes: Number.NaN,
    accessibilityScore: Number.NaN,
    comfortScore: Number.NaN
  });
  assert.equal(result.valid, false);
  assert.match(result.errors[0], /belum diisi/);
});

test("requires source, date, and five real questionnaire respondents before calculating", () => {
  const routes = [
    alternative("A1", "tujuan-uji", [1000, 10, 1, 0, 1, 1, 1]),
    alternative("A2", "tujuan-uji", [2000, 20, 2, 0, 2, 2, 2]),
    alternative("A3", "tujuan-uji", [3000, 30, 3, 0, 3, 3, 3])
  ];
  assert.equal(calculate(routes, weights).calculated, false);
  assert.equal(validateWeightEvidence({ ...weightEvidence, respondentCount: 4 }).valid, false);
  assert.equal(validateWeightEvidence({ ...weightEvidence, method: "assumption" }).valid, false);
  assert.equal(calculate(routes, weights, weightEvidence).calculated, true);
});

test("blocks incomplete evidence, mismatched endpoints, and simulation data", () => {
  const routes = [
    alternative("A1", "tujuan-uji", [1000, 10, 1, 0, 1, 1, 1]),
    alternative("A2", "tujuan-uji", [2000, 20, 2, 0, 2, 2, 2]),
    alternative("A3", "tujuan-lain", [3000, 30, 3, 0, 3, 3, 3])
  ];
  routes[1].metrics.fareIdr.evidence.dataType = "simulation";
  const result = calculate(routes, weights, weightEvidence);
  assert.equal(result.calculated, false);
  assert.match(result.blockers.join(" "), /tujuan akhir yang sama/);
  assert.match(result.blockers.join(" "), /resmi atau hasil observasi/);
});

test("does not substitute zero for missing time components or zero cost denominators", () => {
  const routes = [
    alternative("A1", "tujuan-uji", [0, 10, 1, 0, 1, 1, 1]),
    alternative("A2", "tujuan-uji", [2000, 20, 2, 0, 2, 2, 2]),
    alternative("A3", "tujuan-uji", [3000, 30, 3, 0, 3, 3, 3])
  ];
  routes[0].metrics.travelMinutes.value = null;
  assert.equal(totalDurationMinutes(routes[0]), null);
  const result = calculate(routes, weights, weightEvidence);
  assert.equal(result.calculated, false);
  assert.match(result.blockers.join(" "), /nilai belum tersedia/);
  assert.match(result.blockers.join(" "), /lebih besar dari 0/);
});

test("rejects benefit normalization when every value is zero", () => {
  const routes = [
    alternative("A1", "tujuan-uji", [1000, 10, 1, 0, 1, 0, 0]),
    alternative("A2", "tujuan-uji", [2000, 20, 2, 0, 2, 0, 0]),
    alternative("A3", "tujuan-uji", [3000, 30, 3, 0, 3, 0, 0])
  ];
  const result = calculate(routes, weights, weightEvidence);
  assert.equal(result.calculated, false);
  assert.match(result.blockers.join(" "), /nilai maksimum benefit harus lebih besar dari 0/);
});

test("total duration includes each known component once and stays unavailable when one is missing", () => {
  const route = alternative("A1", "tujuan-uji", [1000, 30, 5, 7, 10, 3, 4]);
  assert.equal(totalDurationMinutes(route), 52);
  route.metrics.transferMinutes.value = null;
  assert.equal(totalDurationMinutes(route), null);
});
