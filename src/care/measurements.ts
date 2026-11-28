// Transparent measurement calculations. These are not diagnostic models.
export type Context = {
  sleepHours: number | null;
  shiftHours: number | null;
  caffeineMg: number | null;
  shift: "day" | "evening" | "night" | "off";
  activity: "resting" | "recent-exercise";
};
export type PVTResult = {
  kind: "pvt";
  durationSeconds: number;
  practice: boolean;
  responses: number[];
  falseStarts: number;
  omissions: number;
  medianMs: number | null;
  meanMs: number | null;
  lapses: number;
};
export type PulseResult = {
  kind: "pulse";
  bpm: number | null;
  quality: "usable" | "insufficient";
  reason: string;
  durationSeconds: number;
  fps: number;
  snr: number;
  periodicity: number;
  motion: number;
  brightness: number;
};
export type RRResult = {
  kind: "rr";
  method: "ECG" | "PPG";
  deviceName: string;
  meanBpm: number;
  rmssdMs: number | null;
  sdnnMs: number;
  durationSeconds: number;
  accepted: number;
  rejected: number;
  total: number;
  quality: "usable" | "insufficient";
};
export type Measurement = {
  id: string;
  hospital: string;
  persona: string;
  measuredAt: string;
  device: string;
  source: "captured" | "imported" | "simulated";
  context: Context;
  result: PVTResult | PulseResult | RRResult;
};
export const DEFAULT_CONTEXT: Context = {
  sleepHours: null,
  shiftHours: null,
  caffeineMg: null,
  shift: "day",
  activity: "resting",
};
const finite = (x: unknown): x is number =>
  typeof x === "number" && Number.isFinite(x);
const between = (x: unknown, lo: number, hi: number) =>
  finite(x) && x >= lo && x <= hi;
const nullable = (x: unknown, lo: number, hi: number) =>
  x === null || between(x, lo, hi);
export const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
export function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const a = [...xs].sort((x, y) => x - y),
    i = Math.floor(a.length / 2);
  return a.length % 2 ? a[i] : (a[i - 1] + a[i]) / 2;
}
export function pvtSummary(
  responses: number[],
  falseStarts: number,
  omissions: number,
  durationSeconds: number,
  practice: boolean,
): PVTResult {
  const valid = responses.filter((x) => finite(x) && x >= 100 && x <= 10000);
  return {
    kind: "pvt",
    durationSeconds,
    practice,
    responses: valid,
    falseStarts,
    omissions,
    medianMs: median(valid),
    meanMs: valid.length ? mean(valid) : null,
    lapses: valid.filter((x) => x >= 355).length,
  };
}

export type PulseSample = {
  t: number;
  g: number;
  brightness: number;
  motion: number;
};
// Uniform resampling, linear detrending, spectral concentration and autocorrelation.
// HR only: webcam timing is insufficient for beat-to-beat HRV claims.
export function estimatePulse(samples: PulseSample[]): PulseResult {
  const durationSeconds =
    samples.length > 1 ? (samples.at(-1)!.t - samples[0].t) / 1000 : 0;
  const brightness = samples.length
    ? mean(samples.map((s) => s.brightness))
    : 0;
  const motion = samples.length ? mean(samples.map((s) => s.motion)) : 0;
  const fps = durationSeconds > 0 ? (samples.length - 1) / durationSeconds : 0;
  const base: PulseResult = {
    kind: "pulse",
    bpm: null,
    quality: "insufficient",
    reason: "coverage",
    durationSeconds,
    fps,
    snr: 0,
    periodicity: 0,
    motion,
    brightness,
  };
  if (
    durationSeconds < 45 ||
    fps < 15 ||
    fps > 120 ||
    samples.some(
      (s, i) =>
        !finite(s.t) ||
        !finite(s.g) ||
        !finite(s.brightness) ||
        !finite(s.motion) ||
        (i > 0 && (s.t <= samples[i - 1].t || s.t - samples[i - 1].t > 250)),
    )
  )
    return base;
  if (brightness < 35 || brightness > 225)
    return { ...base, reason: "lighting" };
  if (motion > 0.08) return { ...base, reason: "motion" };
  const hz = 30,
    n = Math.floor(durationSeconds * hz),
    values: number[] = [];
  let j = 1;
  for (let i = 0; i < n; i++) {
    const t = samples[0].t + (i * 1000) / hz;
    while (j < samples.length - 1 && samples[j].t < t) j++;
    const a = samples[j - 1],
      b = samples[j],
      f = (t - a.t) / (b.t - a.t);
    values.push(a.g + (b.g - a.g) * f);
  }
  const center = (n - 1) / 2,
    avg = mean(values);
  const slope =
    values.reduce((s, v, i) => s + (i - center) * (v - avg), 0) /
    values.reduce((s, _, i) => s + (i - center) ** 2, 0);
  const detrended = values.map((v, i) => v - avg - slope * (i - center));
  const variance = mean(detrended.map((v) => v * v));
  if (variance < 0.00001) return { ...base, reason: "flat" };
  const powers: number[] = [];
  // Deliberately broad search 40–180 bpm; no clamp toward normal values.
  for (let bpm = 40; bpm <= 180; bpm++) {
    const omega = (2 * Math.PI * bpm) / 60 / hz;
    let re = 0,
      im = 0;
    detrended.forEach((v, i) => {
      const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1));
      re += v * w * Math.cos(omega * i);
      im += v * w * Math.sin(omega * i);
    });
    powers.push(re * re + im * im);
  }
  const peak = powers.indexOf(Math.max(...powers)),
    bpm = peak + 40;
  const total = powers.reduce((a, b) => a + b, 0),
    snr =
      powers.reduce((s, v, i) => s + (Math.abs(i - peak) <= 3 ? v : 0), 0) /
      total;
  const lag = Math.round((hz * 60) / bpm);
  let dot = 0,
    aa = 0,
    bb = 0;
  for (let i = lag; i < n; i++) {
    dot += detrended[i] * detrended[i - lag];
    aa += detrended[i] ** 2;
    bb += detrended[i - lag] ** 2;
  }
  const periodicity = aa * bb > 0 ? dot / Math.sqrt(aa * bb) : 0;
  // Reject nonstationary captures: spectral peak must agree across both halves.
  const halfPeaks = [
    detrended.slice(0, Math.floor(n / 2)),
    detrended.slice(Math.floor(n / 2)),
  ].map((segment) => {
    let best = 0,
      winner = 0;
    for (let f = 40; f <= 180; f++) {
      let re = 0,
        im = 0;
      segment.forEach((v, i) => {
        const w =
          0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (segment.length - 1));
        re += v * w * Math.cos(((2 * Math.PI * f) / 60 / hz) * i);
        im += v * w * Math.sin(((2 * Math.PI * f) / 60 / hz) * i);
      });
      const p = re * re + im * im;
      if (p > best) {
        best = p;
        winner = f;
      }
    }
    return winner;
  });
  const usable =
    snr >= 0.45 &&
    periodicity >= 0.55 &&
    Math.abs(halfPeaks[0] - halfPeaks[1]) <= 6 &&
    bpm > 40 &&
    bpm < 180;
  return {
    ...base,
    bpm: usable ? bpm : null,
    quality: usable ? "usable" : "insufficient",
    reason: usable ? "ok" : "periodicity",
    snr,
    periodicity,
  };
}

export type RRDocument = {
  version: 1;
  method: "ECG" | "PPG";
  device: string;
  measuredAt: string;
  simulated: boolean;
  intervalsMs: number[];
  artifactIndices?: number[];
};
export function parseRR(value: unknown): RRDocument {
  const v = value as RRDocument;
  if (
    !v ||
    v.version !== 1 ||
    !["ECG", "PPG"].includes(v.method) ||
    typeof v.device !== "string" ||
    !v.device.trim() ||
    v.device.length > 100 ||
    typeof v.measuredAt !== "string" ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(
      v.measuredAt,
    ) ||
    !Number.isFinite(Date.parse(v.measuredAt)) ||
    new Date(`${v.measuredAt.slice(0, 10)}T00:00:00Z`)
      .toISOString()
      .slice(0, 10) !== v.measuredAt.slice(0, 10) ||
    typeof v.simulated !== "boolean" ||
    !Array.isArray(v.intervalsMs) ||
    v.intervalsMs.length < 60 ||
    v.intervalsMs.length > 10000 ||
    !v.intervalsMs.every((x) => between(x, 1, 10000)) ||
    (v.artifactIndices !== undefined &&
      (!Array.isArray(v.artifactIndices) ||
        !v.artifactIndices.every(
          (i) => Number.isInteger(i) && i >= 0 && i < v.intervalsMs.length,
        )))
  )
    throw new Error("Invalid RR document");
  return v;
}
export function analyzeRR(doc: RRDocument): RRResult {
  const flagged = new Set(doc.artifactIndices ?? []);
  const accepted = doc.intervalsMs.map(
    (v, i) => !flagged.has(i) && v >= 300 && v <= 2000,
  );
  const clean = doc.intervalsMs.filter((_, i) => accepted[i]);
  const diffs = doc.intervalsMs.flatMap((v, i) =>
    i > 0 && accepted[i] && accepted[i - 1]
      ? [(v - doc.intervalsMs[i - 1]) ** 2]
      : [],
  );
  const rejected = accepted.length - clean.length,
    durationSeconds = doc.intervalsMs.reduce((a, b) => a + b, 0) / 1000;
  const avg = clean.length ? mean(clean) : 0;
  return {
    kind: "rr",
    method: doc.method,
    deviceName: doc.device,
    meanBpm: avg ? 60000 / avg : 0,
    rmssdMs: diffs.length ? Math.sqrt(mean(diffs)) : null,
    sdnnMs:
      clean.length > 1
        ? Math.sqrt(
            clean.reduce((s, v) => s + (v - avg) ** 2, 0) / (clean.length - 1),
          )
        : 0,
    durationSeconds,
    accepted: clean.length,
    rejected,
    total: accepted.length,
    quality:
      clean.length >= 60 &&
      durationSeconds >= 60 &&
      rejected / accepted.length <= 0.05 &&
      diffs.length >= 50
        ? "usable"
        : "insufficient",
  };
}
export function validMeasurement(value: unknown): value is Measurement {
  const m = value as Measurement;
  if (
    !m ||
    typeof m.id !== "string" ||
    !/^[a-z][a-z0-9-]{0,63}$/.test(m.hospital) ||
    !["nurse", "admin"].includes(m.persona) ||
    typeof m.measuredAt !== "string" ||
    !Number.isFinite(Date.parse(m.measuredAt)) ||
    typeof m.device !== "string" ||
    !m.device ||
    !["captured", "imported", "simulated"].includes(m.source) ||
    !m.context ||
    !m.result
  )
    return false;
  const c = m.context,
    r = m.result;
  if (
    !nullable(c.sleepHours, 0, 24) ||
    !nullable(c.shiftHours, 0, 48) ||
    !nullable(c.caffeineMg, 0, 2000) ||
    !["day", "evening", "night", "off"].includes(c.shift) ||
    !["resting", "recent-exercise"].includes(c.activity)
  )
    return false;
  if (r.kind === "pvt") {
    if (
      !between(r.durationSeconds, 1, 181) ||
      typeof r.practice !== "boolean" ||
      !Array.isArray(r.responses) ||
      r.responses.length > 1000 ||
      !r.responses.every((x) => between(x, 100, 10000)) ||
      !Number.isInteger(r.falseStarts) ||
      r.falseStarts < 0 ||
      !Number.isInteger(r.omissions) ||
      r.omissions < 0
    )
      return false;
    const s = pvtSummary(
      r.responses,
      r.falseStarts,
      r.omissions,
      r.durationSeconds,
      r.practice,
    );
    return (
      r.medianMs === s.medianMs &&
      r.meanMs === s.meanMs &&
      r.lapses === s.lapses
    );
  }
  if (r.kind === "pulse")
    return (
      ["usable", "insufficient"].includes(r.quality) &&
      nullable(r.bpm, 40, 180) &&
      (r.quality !== "usable" || r.bpm !== null) &&
      between(r.durationSeconds, 0, 300) &&
      between(r.fps, 0, 150) &&
      between(r.snr, 0, 1) &&
      between(r.periodicity, -1, 1) &&
      between(r.motion, 0, 1) &&
      between(r.brightness, 0, 255) &&
      typeof r.reason === "string"
    );
  if (r.kind === "rr")
    return (
      ["ECG", "PPG"].includes(r.method) &&
      typeof r.deviceName === "string" &&
      ["usable", "insufficient"].includes(r.quality) &&
      between(r.meanBpm, 0, 200) &&
      nullable(r.rmssdMs, 0, 1700) &&
      between(r.sdnnMs, 0, 1700) &&
      between(r.durationSeconds, 0, 100000) &&
      Number.isInteger(r.accepted) &&
      r.accepted >= 0 &&
      Number.isInteger(r.rejected) &&
      r.rejected >= 0 &&
      r.total === r.accepted + r.rejected
    );
  return false;
}
export function eligible(m: Measurement) {
  const r = m.result;
  return r.kind === "pvt"
    ? !r.practice && r.durationSeconds >= 179 && r.responses.length >= 20
    : r.quality === "usable" && (r.kind !== "rr" || r.durationSeconds >= 300);
}
export function metric(m: Measurement): number | null {
  const r = m.result;
  return r.kind === "pvt" ? r.medianMs : r.kind === "pulse" ? r.bpm : r.rmssdMs;
}
export function dayOf(m: Measurement) {
  const d = new Date(m.measuredAt);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function dailyLatest(records: Measurement[]) {
  const days = new Map<string, Measurement>();
  [...records]
    .sort((a, b) => Date.parse(a.measuredAt) - Date.parse(b.measuredAt))
    .forEach((m) => days.set(dayOf(m), m));
  return [...days.values()];
}
export type Pair = { date: string; x: number; y: number };
export function pearson(pairs: Pair[]): number | null {
  if (pairs.length < 7) return null;
  const x = mean(pairs.map((p) => p.x)),
    y = mean(pairs.map((p) => p.y));
  let xx = 0,
    yy = 0,
    xy = 0;
  pairs.forEach((p) => {
    xx += (p.x - x) ** 2;
    yy += (p.y - y) ** 2;
    xy += (p.x - x) * (p.y - y);
  });
  return xx > 0 && yy > 0
    ? Math.max(-1, Math.min(1, xy / Math.sqrt(xx * yy)))
    : null;
}
export function contextPairs(
  records: Measurement[],
  kind: Measurement["result"]["kind"],
  field: "sleepHours" | "shiftHours" | "caffeineMg",
  method?: "ECG" | "PPG",
): Pair[] {
  const candidates = records.filter(
    (m) =>
      eligible(m) &&
      m.context.activity === "resting" &&
      m.result.kind === kind &&
      (kind !== "rr" || (m.result.kind === "rr" && m.result.method === method)),
  );
  const reference = [...candidates]
    .sort((a, b) => Date.parse(a.measuredAt) - Date.parse(b.measuredAt))
    .at(-1);
  return dailyLatest(
    candidates.filter(
      (m) =>
        kind !== "rr" ||
        !reference ||
        Math.abs(m.result.durationSeconds - reference.result.durationSeconds) <=
          5,
    ),
  ).flatMap((m) => {
    const x = m.context[field],
      y = metric(m);
    return x !== null && y !== null ? [{ date: dayOf(m), x, y }] : [];
  });
}
// Paired sensor/behavior readings must be close in time, not merely on the same date.
export function pairedPulseAttention(records: Measurement[]): Pair[] {
  const pvts = dailyLatest(
    records.filter(
      (m) =>
        eligible(m) &&
        m.result.kind === "pvt" &&
        m.context.activity === "resting",
    ),
  );
  const pulses = records.filter(
    (m) =>
      eligible(m) &&
      m.result.kind === "pulse" &&
      m.context.activity === "resting",
  );
  return pvts.flatMap((p) => {
    const near = pulses
      .filter(
        (m) =>
          dayOf(m) === dayOf(p) &&
          m.context.shift === p.context.shift &&
          Math.abs(Date.parse(m.measuredAt) - Date.parse(p.measuredAt)) <=
            30 * 60000,
      )
      .sort(
        (a, b) =>
          Math.abs(Date.parse(a.measuredAt) - Date.parse(p.measuredAt)) -
          Math.abs(Date.parse(b.measuredAt) - Date.parse(p.measuredAt)),
      )[0];
    const x = near ? metric(near) : null,
      y = metric(p);
    return x !== null && y !== null ? [{ date: dayOf(p), x, y }] : [];
  });
}
export function baseline(records: Measurement[], latest: Measurement) {
  const previous = dailyLatest(
    records.filter(
      (m) =>
        m.id !== latest.id &&
        Date.parse(m.measuredAt) < Date.parse(latest.measuredAt) &&
        dayOf(m) !== dayOf(latest) &&
        m.device === latest.device &&
        m.source !== "simulated" &&
        eligible(m) &&
        m.result.kind === latest.result.kind &&
        m.context.activity === "resting" &&
        m.context.shift === latest.context.shift &&
        (m.result.kind !== "rr" ||
          (latest.result.kind === "rr" &&
            m.result.method === latest.result.method &&
            Math.abs(
              m.result.durationSeconds - latest.result.durationSeconds,
            ) <= 5)),
    ),
  ).slice(-14);
  const values = previous.map(metric).filter((v): v is number => v !== null);
  return {
    n: values.length,
    value: values.length >= 3 ? median(values) : null,
  };
}
export function sampleRR(): RRDocument {
  return {
    version: 1,
    method: "ECG",
    device: "SYNTHETIC demonstration",
    measuredAt: new Date().toISOString(),
    simulated: true,
    intervalsMs: Array.from(
      { length: 450 },
      (_, i) => 800 + Math.round(25 * Math.sin(i * 0.7)),
    ),
  };
}
export function relationshipExamples(
  hospital: string,
  persona: string,
): Measurement[] {
  const out: Measurement[] = [];
  for (let i = 14; i >= 1; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    d.setHours(9, 0, 0, 0);
    const sleep = 5 + (i % 5) * 0.5,
      context: Context = {
        sleepHours: sleep,
        shiftHours: 4 + (i % 7),
        caffeineMg: 100 + (i % 3) * 50,
        shift: "night",
        activity: "resting",
      };
    out.push({
      id: `synthetic-pvt-${i}`,
      hospital,
      persona,
      measuredAt: d.toISOString(),
      device: "synthetic",
      source: "simulated",
      context,
      result: pvtSummary(
        Array.from({ length: 45 }, (_, j) =>
          Math.round(460 - sleep * 20 + ((j % 7) - 3) * 16 + (i % 3) * 9),
        ),
        2,
        0,
        180,
        false,
      ),
    });
    out.push({
      id: `synthetic-pulse-${i}`,
      hospital,
      persona,
      measuredAt: d.toISOString(),
      device: "synthetic",
      source: "simulated",
      context,
      result: {
        kind: "pulse",
        bpm: 65 + (i % 3) * 4 + (i % 2),
        quality: "usable",
        reason: "synthetic",
        durationSeconds: 60,
        fps: 30,
        snr: 0.8,
        periodicity: 0.9,
        motion: 0.01,
        brightness: 130,
      },
    });
    const doc = sampleRR();
    doc.intervalsMs = doc.intervalsMs.map(
      (_, j) => 800 + Math.round((sleep * 5 + (i % 3)) * Math.sin(j * 0.7)),
    );
    out.push({
      id: `synthetic-rr-${i}`,
      hospital,
      persona,
      measuredAt: d.toISOString(),
      device: "synthetic",
      source: "simulated",
      context,
      result: analyzeRR(doc),
    });
    out.push({
      id: `synthetic-prv-${i}`,
      hospital,
      persona,
      measuredAt: d.toISOString(),
      device: "synthetic",
      source: "simulated",
      context,
      result: analyzeRR({
        ...doc,
        method: "PPG",
        intervalsMs: doc.intervalsMs.map(
          (_, j) =>
            820 + Math.round((sleep * 4 + (i % 3)) * Math.sin(j * 0.72)),
        ),
      }),
    });
  }
  return out;
}
