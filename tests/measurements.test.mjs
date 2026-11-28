import test from "node:test";
import assert from "node:assert/strict";
import {
  analyzeRR,
  baseline,
  contextPairs,
  DEFAULT_CONTEXT,
  eligible,
  estimatePulse,
  pairedPulseAttention,
  parseRR,
  pearson,
  pvtSummary,
  relationshipExamples,
  sampleRR,
  validMeasurement,
} from "../src/care/measurements.ts";
import { emptyState, loadState, validState } from "../src/care/storage.ts";
const record = (overrides = {}) => ({
  id: crypto.randomUUID(),
  hospital: "qingchuan",
  persona: "nurse",
  measuredAt: "2026-11-20T08:00:00Z",
  device: "Laptop / keyboard",
  source: "captured",
  context: { ...DEFAULT_CONTEXT, sleepHours: 6 },
  result: pvtSummary([200, 300, 400], 0, 0, 180, false),
  ...overrides,
});
const fullPVT = () =>
  pvtSummary(
    Array.from({ length: 30 }, (_, i) => 250 + i),
    1,
    2,
    180,
    false,
  );

test("PVT uses valid responses, 355ms reference and separate errors", () => {
  const r = pvtSummary(
    [99, 100, 200, 354, 355, 500, NaN, Infinity],
    3,
    2,
    180,
    false,
  );
  assert.deepEqual(r.responses, [100, 200, 354, 355, 500]);
  assert.equal(r.medianMs, 354);
  assert.equal(r.lapses, 2);
  assert.equal(r.falseStarts, 3);
  assert.equal(r.omissions, 2);
});
test("practice, incomplete and sparse PVT cannot enter analysis", () => {
  assert.equal(
    eligible(
      record({ result: pvtSummary(Array(30).fill(200), 0, 0, 30, true) }),
    ),
    false,
  );
  assert.equal(
    eligible(
      record({ result: pvtSummary(Array(30).fill(200), 0, 0, 100, false) }),
    ),
    false,
  );
  assert.equal(eligible(record()), false);
  assert.equal(eligible(record({ result: fullPVT() })), true);
});
function wave(
  bpm,
  { motion = 0.01, brightness = 130, duration = 60, noise = false } = {},
) {
  let seed = 42;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  return Array.from({ length: duration * 30 + 1 }, (_, i) => ({
    t: (i * 1000) / 30,
    g:
      120 +
      (noise
        ? (random() - 0.5) * 5
        : Math.sin((((2 * Math.PI * bpm) / 60) * i) / 30) * 1.8 +
          Math.sin((2 * Math.PI * 0.12 * i) / 30) * 0.2),
    motion,
    brightness,
  }));
}
for (const bpm of [48, 72, 120, 165])
  test(`pulse frequency fixture at ${bpm} bpm is not clamped to normal`, () => {
    const r = estimatePulse(wave(bpm));
    assert.equal(r.quality, "usable");
    assert.ok(Math.abs(r.bpm - bpm) <= 1);
    assert.ok(r.periodicity > 0.8);
  });
test("flat, dark, moving, short and noise pulse captures produce no heart rate", () => {
  for (const samples of [
    wave(72).map((s) => ({ ...s, g: 100 })),
    wave(72, { brightness: 20 }),
    wave(72, { motion: 0.12 }),
    wave(72, { duration: 15 }),
    wave(72, { noise: true }),
  ]) {
    const r = estimatePulse(samples);
    assert.equal(r.quality, "insufficient");
    assert.equal(r.bpm, null);
  }
});
test("frame gaps and low frame rate fail pulse coverage", () => {
  const a = wave(72);
  a.splice(200, 30);
  assert.equal(estimatePulse(a).reason, "coverage");
  assert.equal(
    estimatePulse(wave(72).filter((_, i) => i % 3 === 0)).quality,
    "insufficient",
  );
});
test("RR computes sample SDNN and adjacent RMSSD without bridging artifacts", () => {
  const d = sampleRR();
  d.intervalsMs = Array.from({ length: 100 }, (_, i) => (i % 2 ? 820 : 800));
  const r = analyzeRR(d);
  assert.equal(r.quality, "usable");
  assert.equal(r.rmssdMs, 20);
  assert.ok(Math.abs(r.meanBpm - 60000 / 810) < 0.001);
  assert.ok(Math.abs(r.sdnnMs - 10.050378) < 0.001);
  const short = {
    ...d,
    intervalsMs: [800, 810, 1800, 830, 850],
    artifactIndices: [2],
  };
  assert.equal(analyzeRR(short).rmssdMs, Math.sqrt((10 ** 2 + 20 ** 2) / 2));
});
test("RR quality requires coverage, duration and <=5% rejected", () => {
  const d = sampleRR();
  assert.equal(analyzeRR(d).quality, "usable");
  assert.equal(
    analyzeRR({ ...d, intervalsMs: Array(60).fill(400) }).quality,
    "insufficient",
  );
  assert.equal(
    analyzeRR({
      ...d,
      artifactIndices: Array.from({ length: 30 }, (_, i) => i),
    }).quality,
    "insufficient",
  );
  assert.equal(
    analyzeRR({ ...d, intervalsMs: Array(180).fill(50) }).quality,
    "insufficient",
  );
});
test("RR import requires provenance, units, explicit synthetic flag and artifact bounds", () => {
  assert.equal(parseRR(sampleRR()).simulated, true);
  for (const patch of [
    { simulated: undefined },
    { method: "camera" },
    { device: "" },
    { measuredAt: "bad" },
    { measuredAt: "2026-11-20T08:00:00" },
    { measuredAt: "2026-02-31T08:00:00Z" },
    { intervalsMs: Array(60).fill(0) },
    { artifactIndices: [9999] },
    { intervalsMs: [800] },
  ])
    assert.throws(() => parseRR({ ...sampleRR(), ...patch }));
});
test("saved measurements reject malformed context and forged PVT summary", () => {
  const m = record({ result: fullPVT() });
  assert.equal(validMeasurement(m), true);
  assert.equal(
    validMeasurement({ ...m, context: { ...m.context, sleepHours: 25 } }),
    false,
  );
  assert.equal(
    validMeasurement({ ...m, result: { ...m.result, medianMs: 100 } }),
    false,
  );
  assert.equal(validState({ ...emptyState(), measurements: [m] }), true);
  assert.equal(validState({ ...emptyState(), measurements: [{}] }), false);
});
test("legacy local data migrates without losing existing checkins", () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const legacy = emptyState();
  delete legacy.measurements;
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: () => JSON.stringify(legacy) },
  });
  try {
    assert.deepEqual(loadState().measurements, []);
    assert.equal(loadState().version, 1);
  } finally {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else delete globalThis.localStorage;
  }
});
test("Pearson needs seven varying pairs, gives signed correlation", () => {
  const pairs = Array.from({ length: 7 }, (_, i) => ({
    date: `day${i}`,
    x: i,
    y: 10 - i,
  }));
  assert.equal(pearson(pairs.slice(0, 6)), null);
  assert.equal(pearson(pairs), -1);
  assert.equal(pearson(pairs.map((p) => ({ ...p, x: 1 }))), null);
});
test("one latest eligible point per day; exercise and bad quality are excluded", () => {
  const a = record({ result: fullPVT() }),
    b = {
      ...a,
      id: "later",
      measuredAt: "2026-11-20T09:00:00Z",
      context: { ...a.context, sleepHours: 7 },
    };
  assert.deepEqual(
    contextPairs([a, b], "pvt", "sleepHours").map((p) => p.x),
    [7],
  );
  assert.equal(
    contextPairs(
      [{ ...a, context: { ...a.context, activity: "recent-exercise" } }],
      "pvt",
      "sleepHours",
    ).length,
    0,
  );
});
test("ECG and PPG are never pooled", () => {
  const m = record({ result: analyzeRR(sampleRR()) });
  assert.equal(contextPairs([m], "rr", "sleepHours", "ECG").length, 1);
  assert.equal(contextPairs([m], "rr", "sleepHours", "PPG").length, 0);
});
test("interval analysis requires five minutes and comparable recording lengths", () => {
  const d = sampleRR();
  const short = record({
    result: analyzeRR({ ...d, intervalsMs: Array(180).fill(800) }),
  });
  assert.equal(short.result.quality, "usable");
  assert.equal(eligible(short), false);
  const a = record({
    measuredAt: "2026-11-18T08:00:00Z",
    result: analyzeRR(d),
  });
  const b = record({
    measuredAt: "2026-11-19T08:00:00Z",
    result: analyzeRR({ ...d, intervalsMs: Array(600).fill(800) }),
  });
  assert.equal(contextPairs([a, b], "rr", "sleepHours", "ECG").length, 1);
  assert.equal(baseline([a], b).n, 0);
});
test("unstable half-window frequencies cannot produce camera pulse", () => {
  const samples = wave(60).map((s, i) =>
    i < 900
      ? s
      : { ...s, g: 120 + 2 * Math.sin((((2 * Math.PI * 130) / 60) * i) / 30) },
  );
  assert.equal(estimatePulse(samples).bpm, null);
});
test("personal baseline excludes simulated, same day, other devices and shifts", () => {
  const latest = record({
    measuredAt: "2026-11-25T08:00:00Z",
    result: fullPVT(),
  });
  const prior = [20, 21, 22].map((day) =>
    record({ measuredAt: `2026-11-${day}T08:00:00Z`, result: fullPVT() }),
  );
  assert.equal(baseline(prior, latest).n, 3);
  assert.notEqual(baseline(prior, latest).value, null);
  assert.equal(
    baseline(
      prior.map((m) => ({ ...m, source: "simulated" })),
      latest,
    ).value,
    null,
  );
  assert.equal(
    baseline(
      prior.map((m) => ({ ...m, device: "Other" })),
      latest,
    ).n,
    0,
  );
  assert.equal(
    baseline(
      prior.map((m) => ({ ...m, context: { ...m.context, shift: "night" } })),
      latest,
    ).n,
    0,
  );
});
test("pulse-attention pairing respects 30 minute window and shift", () => {
  const pvt = record({ result: fullPVT() }),
    pulse = record({
      result: estimatePulse(wave(72)),
      measuredAt: "2026-11-20T08:20:00Z",
    });
  assert.equal(pairedPulseAttention([pvt, pulse]).length, 1);
  assert.equal(
    pairedPulseAttention([
      pvt,
      { ...pulse, measuredAt: "2026-11-20T08:31:00Z" },
    ]).length,
    0,
  );
  assert.equal(
    pairedPulseAttention([
      pvt,
      { ...pulse, context: { ...pulse.context, shift: "night" } },
    ]).length,
    0,
  );
});
test("relationship examples are explicitly synthetic and all schema-valid", () => {
  const examples = relationshipExamples("qingchuan", "nurse");
  assert.equal(examples.length, 56);
  assert.ok(
    examples.every((m) => m.source === "simulated" && validMeasurement(m)),
  );
  assert.equal(baseline(examples, record({ result: fullPVT() })).n, 0);
});
