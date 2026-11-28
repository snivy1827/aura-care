import type { CheckIn, SavedState } from "./types";
import { validHospitalId } from "./directory.ts";
import { validMeasurement } from "./measurements.ts";
export const STORAGE_KEY = "aura-care-demo-v1";
export const emptyState = (): SavedState => ({
  version: 1,
  checkins: [],
  bookings: [],
  measurements: [],
  checkinHistory: [],
  seeded: false,
});
export function localDate(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function validState(value: unknown): value is SavedState {
  if (!value || typeof value !== "object") return false;
  const s = value as SavedState;
  return (
    s.version === 1 &&
    (s.checkinHistory === undefined ||
      (Array.isArray(s.checkinHistory) &&
        s.checkinHistory.length <= 10000 &&
        s.checkinHistory.every(validCheckIn))) &&
    (s.measurements === undefined ||
      (Array.isArray(s.measurements) &&
        s.measurements.length <= 10000 &&
        s.measurements.every(validMeasurement))) &&
    typeof s.seeded === "boolean" &&
    Array.isArray(s.checkins) &&
    s.checkins.length <= 10000 &&
    s.checkins.every(validCheckIn) &&
    Array.isArray(s.bookings) &&
    s.bookings.length <= 10000 &&
    s.bookings.every(
      (b) =>
        b &&
        typeof b.id === "string" &&
        typeof b.resource === "string" &&
        validHospitalId(b.hospital) &&
        ["nurse", "admin"].includes(b.persona) &&
        typeof b.created === "string" &&
        Number.isFinite(Date.parse(b.created)),
    )
  );
}
function validCheckIn(c: CheckIn) {
  return (
    !!c &&
    typeof c.id === "string" &&
    c.id.length <= 200 &&
    validHospitalId(c.hospital) &&
    ["nurse", "admin"].includes(c.persona) &&
    typeof c.date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(c.date) &&
    Number.isFinite(Date.parse(`${c.date}T00:00:00Z`)) &&
    new Date(`${c.date}T00:00:00Z`).toISOString().slice(0, 10) === c.date &&
    Array.isArray(c.values) &&
    c.values.length === 5 &&
    c.values.every((v) => Number.isInteger(v) && v >= 1 && v <= 5) &&
    typeof c.note === "string" &&
    c.note.length <= 2000 &&
    (c.simulated === undefined || typeof c.simulated === "boolean") &&
    (c.recordedAt === undefined ||
      (typeof c.recordedAt === "string" &&
        Number.isFinite(Date.parse(c.recordedAt)))) &&
    typeof c.immediateSupport === "boolean"
  );
}
export function loadState(): SavedState {
  try {
    const s = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    return validState(s)
      ? {
          ...s,
          measurements: s.measurements ?? [],
          checkinHistory: s.checkinHistory ?? [],
        }
      : emptyState();
  } catch {
    return emptyState();
  }
}
export function saveState(s: SavedState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}
export function score(values: number[]) {
  return (
    Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10
  );
}
export function currentRecords(
  s: SavedState,
  hospital: string,
  persona: string,
) {
  return s.checkins
    .filter((c) => c.hospital === hospital && c.persona === persona)
    .sort((a, b) => a.date.localeCompare(b.date));
}
export function upsertCheckIn(s: SavedState, c: CheckIn): SavedState {
  const old = s.checkins.find(
    (x) =>
      x.hospital === c.hospital && x.persona === c.persona && x.date === c.date,
  );
  const changed =
    old &&
    old.id !== c.id &&
    JSON.stringify([old.values, old.note, old.immediateSupport]) !==
      JSON.stringify([c.values, c.note, c.immediateSupport]);
  return {
    ...s,
    checkinHistory: changed
      ? [...(s.checkinHistory ?? []).filter((x) => x.id !== old.id), old]
      : (s.checkinHistory ?? []),
    checkins: [
      ...s.checkins.filter(
        (old) =>
          !(
            old.hospital === c.hospital &&
            old.persona === c.persona &&
            old.date === c.date
          ),
      ),
      c,
    ],
  };
}
export function seedState(today = new Date()): SavedState {
  const checkins: CheckIn[] = [];
  for (const hospital of ["qingchuan", "harbor"])
    for (const persona of ["nurse", "admin"]) {
      for (let i = 14; i >= 1; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const base = persona === "nurse" ? (i > 8 ? 3 : i > 3 ? 2 : 3) : 4;
        checkins.push({
          id: `sample-${hospital}-${persona}-${i}`,
          hospital,
          persona,
          date: localDate(d),
          values: [
            base,
            Math.max(1, base - (i % 3 === 0 ? 1 : 0)),
            Math.max(1, base - 1),
            base,
            Math.min(5, base + 1),
          ],
          note: "",
          immediateSupport: false,
          simulated: true,
        });
      }
    }
  return {
    version: 1,
    checkins,
    bookings: [],
    measurements: [],
    checkinHistory: [],
    seeded: true,
  };
}
export const MIN_COHORT = 5;
export function cohortSummary(
  hospital: string,
  department: string,
  shift: string,
) {
  // Entirely separate synthetic, aggregate fixture. Never reads personal local records.
  const base = hospital === "qingchuan" ? 48 : 36;
  const n =
    department === "all"
      ? shift === "all"
        ? base
        : 18
      : department === "admin"
        ? shift === "all"
          ? 9
          : 3
        : shift === "all"
          ? 16
          : 7;
  const suppressed = n < MIN_COHORT;
  return {
    n,
    suppressed,
    mean: suppressed
      ? null
      : department === "admin"
        ? 3.7
        : shift === "night"
          ? 2.6
          : 3.2,
    domains: suppressed
      ? []
      : [3.1, shift === "night" ? 2.2 : 2.9, 2.8, 2.5, 3.8],
  };
}
