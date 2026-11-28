import { seedState, validState } from "./storage.ts";
import { relationshipExamples } from "./measurements.ts";
import {
  belongs,
  KINDS,
  normalizeState,
  scopedState,
  type Scope,
} from "./lifecycle.ts";
import type { SavedState } from "./types";

export const DEMO_NOTE = "示範：連續夜班後睡不安穩，想找輪班休息的支持。";
export const DEMO_NOTE_EN =
  "Demo: I cannot sleep after consecutive night shifts and would like recovery support.";
const canonical = (value: unknown): string =>
  JSON.stringify(value, (_key, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, v[k]]),
        )
      : v,
  );
export function demoState(scope: Scope): SavedState {
  const state = scopedState(seedState(), scope);
  state.checkins = state.checkins.map((c) => ({
    ...c,
    note: DEMO_NOTE,
    simulated: true,
  }));
  state.measurements = relationshipExamples(scope.hospital, scope.persona);
  return normalizeState(state);
}
// Public accounts accept only the built-in synthetic measurement results.
// A source label alone must not authorize uploading a captured measurement.
export function validDemoState(
  value: unknown,
  scope: Scope,
): value is SavedState {
  if (!validState(value)) return false;
  if (
    KINDS.some(
      (k) =>
        (value[k] ?? []).length > 300 ||
        (value[k] ?? []).some((r) => !belongs(r, scope)),
    )
  )
    return false;
  if (
    [...value.checkins, ...(value.checkinHistory ?? [])].some(
      (c) => !c.simulated || !["", DEMO_NOTE, DEMO_NOTE_EN].includes(c.note),
    )
  )
    return false;
  const examples = relationshipExamples(scope.hospital, scope.persona);
  const fixtures = new Set(
    examples.map((m) => canonical({ context: m.context, result: m.result })),
  );
  const cleaned = normalizeState(value);
  if (
    cleaned.measurements.some(
      (m) =>
        m.source !== "simulated" ||
        m.device !== "synthetic" ||
        !fixtures.has(canonical({ context: m.context, result: m.result })),
    )
  )
    return false;
  return cleaned.bookings.every((b) =>
    /^[a-z][a-z0-9-]{0,79}$/.test(b.resource),
  );
}
