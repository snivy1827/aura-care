import type { SavedState } from "./types";
import { emptyState, localDate, validState } from "./storage.ts";
export type Scope = { hospital: string; persona: string };
export type RecordKind =
  "checkins" | "checkinHistory" | "measurements" | "bookings";
export const KINDS: RecordKind[] = [
  "checkins",
  "checkinHistory",
  "measurements",
  "bookings",
];
export function normalizeState(s: SavedState): SavedState {
  const pick = (value: object, keys: string[]) =>
    Object.fromEntries(
      keys.filter((k) => value[k] !== undefined).map((k) => [k, value[k]]),
    );
  const checkin = (c) => ({
    ...pick(c, [
      "id",
      "hospital",
      "persona",
      "date",
      "note",
      "immediateSupport",
      "simulated",
      "recordedAt",
    ]),
    values: [...c.values],
  });
  const measurement = (m) => ({
    ...pick(m, ["id", "hospital", "persona", "measuredAt", "device", "source"]),
    context: pick(m.context, [
      "sleepHours",
      "shiftHours",
      "caffeineMg",
      "shift",
      "activity",
    ]),
    result:
      m.result.kind === "pvt"
        ? {
            ...pick(m.result, [
              "kind",
              "durationSeconds",
              "practice",
              "falseStarts",
              "omissions",
              "medianMs",
              "meanMs",
              "lapses",
            ]),
            responses: [...m.result.responses],
          }
        : pick(
            m.result,
            m.result.kind === "pulse"
              ? [
                  "kind",
                  "bpm",
                  "quality",
                  "reason",
                  "durationSeconds",
                  "fps",
                  "snr",
                  "periodicity",
                  "motion",
                  "brightness",
                ]
              : [
                  "kind",
                  "method",
                  "deviceName",
                  "meanBpm",
                  "rmssdMs",
                  "sdnnMs",
                  "durationSeconds",
                  "accepted",
                  "rejected",
                  "total",
                  "quality",
                ],
          ),
  });
  return {
    version: 1,
    seeded: s.seeded,
    checkins: s.checkins.map(checkin),
    checkinHistory: (s.checkinHistory ?? []).map(checkin),
    measurements: (s.measurements ?? []).map(measurement),
    bookings: s.bookings.map((b) =>
      pick(b, ["id", "hospital", "persona", "resource", "created"]),
    ),
  } as SavedState;
}
export const belongs = (
  r: { hospital: string; persona: string },
  scope: Scope,
) => r.hospital === scope.hospital && r.persona === scope.persona;
export function scopedState(s: SavedState, scope: Scope): SavedState {
  const out = emptyState();
  out.seeded = s.seeded;
  for (const kind of KINDS)
    (out[kind] as unknown[]) = s[kind].filter((r) => belongs(r, scope));
  return out;
}
export function counts(s: SavedState) {
  return {
    checkins: s.checkins.length,
    history: s.checkinHistory.length,
    measurements: s.measurements.length,
    bookings: s.bookings.length,
    total: KINDS.reduce((n, k) => n + s[k].length, 0),
  };
}
export function recordDate(
  kind: RecordKind,
  r: SavedState[RecordKind][number],
) {
  if (kind === "checkins" || kind === "checkinHistory")
    return (r as SavedState["checkins"][number]).date;
  return localDate(
    new Date(
      kind === "measurements"
        ? (r as SavedState["measurements"][number]).measuredAt
        : (r as SavedState["bookings"][number]).created,
    ),
  );
}
export type Deletion = {
  kind?: RecordKind;
  id?: string;
  from?: string;
  to?: string;
};
export function removeRecords(
  s: SavedState,
  scope: Scope,
  selection: Deletion,
): SavedState {
  if (selection.from && selection.to && selection.from > selection.to)
    throw new Error("Invalid date range");
  const matched = (kind: RecordKind, r: SavedState[RecordKind][number]) =>
    belongs(r, scope) &&
    (!selection.kind || selection.kind === kind) &&
    (!selection.id || selection.id === r.id) &&
    (!selection.from || recordDate(kind, r) >= selection.from) &&
    (!selection.to || recordDate(kind, r) <= selection.to);
  const deletedDays = new Set(
    s.checkins.filter((c) => matched("checkins", c)).map((c) => c.date),
  );
  const out = { ...s };
  for (const kind of KINDS)
    (out[kind] as unknown[]) = s[kind].filter(
      (r) =>
        !matched(kind, r) &&
        !(
          kind === "checkinHistory" &&
          belongs(r, scope) &&
          deletedDays.has(recordDate(kind, r))
        ),
    );
  return out;
}
export type Backup = {
  format: "aura-care-backup";
  version: 2;
  createdAt: string;
  scope: Scope;
  owner?: string;
  data: SavedState;
};
export function createBackup(
  s: SavedState,
  scope: Scope,
  owner?: string,
): Backup {
  return {
    format: "aura-care-backup",
    version: 2,
    createdAt: new Date().toISOString(),
    scope,
    ...(owner ? { owner } : {}),
    data: scopedState(s, scope),
  };
}
export function parseBackup(v: unknown, scope: Scope, owner?: string): Backup {
  const b = v as Backup;
  let data: SavedState;
  if (b?.format === "aura-care-backup" && b.version === 2) {
    if (
      !b.scope ||
      b.scope.hospital !== scope.hospital ||
      b.scope.persona !== scope.persona ||
      typeof b.createdAt !== "string" ||
      !Number.isFinite(Date.parse(b.createdAt)) ||
      (b.owner !== undefined && typeof b.owner !== "string") ||
      (owner && b.owner && owner !== b.owner) ||
      !validState(b.data)
    )
      throw new Error("Backup scope mismatch");
    data = normalizeState(b.data);
    if (KINDS.some((k) => data[k].some((r) => !belongs(r, scope))))
      throw new Error("Mixed backup scope");
    return { ...b, data };
  }
  // Legacy plaintext exports may include several demo personas. Restore only selected scope.
  if (!validState(v)) throw new Error("Invalid backup");
  data = scopedState(normalizeState(v), scope);
  if (!counts(data).total) throw new Error("No records in selected scope");
  return {
    format: "aura-care-backup",
    version: 2,
    createdAt: new Date().toISOString(),
    scope,
    data,
  };
}
export function restoreBackup(
  s: SavedState,
  b: Backup,
  mode: "merge" | "replace",
): SavedState {
  const source = mode === "replace" ? removeRecords(s, b.scope, {}) : s;
  const out = normalizeState(source),
    incoming = b.data;
  const currentKeys = new Set(
    out.checkins.map((c) => `${c.hospital}/${c.persona}/${c.date}`),
  );
  const allIds = new Set(
    [...out.checkins, ...out.checkinHistory].map(
      (c) => `${c.hospital}/${c.persona}/${c.id}`,
    ),
  );
  for (const c of incoming.checkins) {
    const id = `${c.hospital}/${c.persona}/${c.id}`;
    if (allIds.has(id)) continue;
    if (currentKeys.has(`${c.hospital}/${c.persona}/${c.date}`))
      out.checkinHistory.push(c);
    else {
      out.checkins.push(c);
      currentKeys.add(`${c.hospital}/${c.persona}/${c.date}`);
    }
    allIds.add(id);
  }
  for (const c of incoming.checkinHistory) {
    const id = `${c.hospital}/${c.persona}/${c.id}`;
    if (!allIds.has(id)) {
      out.checkinHistory.push(c);
      allIds.add(id);
    }
  }
  for (const kind of ["measurements", "bookings"] as const) {
    const seen = new Set(
      out[kind].map((r) => `${r.hospital}/${r.persona}/${r.id}`),
    );
    for (const r of incoming[kind]) {
      const key = `${r.hospital}/${r.persona}/${r.id}`;
      if (!seen.has(key)) {
        (out[kind] as unknown[]).push(r);
        seen.add(key);
      }
    }
  }
  if (!validState(out)) throw new Error("Restored data exceeds limits");
  return out;
}
const ENCODER = new TextEncoder(),
  DECODER = new TextDecoder();
export const ITERATIONS = 600000;
const bytes64 = (bytes: Uint8Array) => {
  let s = "";
  for (const byte of bytes) s += String.fromCharCode(byte);
  return btoa(s);
};
function from64(s: string, max: number) {
  if (
    typeof s !== "string" ||
    s.length > max ||
    !/^[A-Za-z0-9+/]*={0,2}$/.test(s)
  )
    throw new Error("Invalid encoding");
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
export type Envelope = {
  format: "aura-care-encrypted";
  version: 1;
  kdf: "PBKDF2-SHA256";
  iterations: number;
  salt: string;
  iv: string;
  ciphertext: string;
};
export function isEnvelope(v: unknown): v is Envelope {
  const e = v as Envelope;
  return (
    !!e &&
    e.format === "aura-care-encrypted" &&
    e.version === 1 &&
    e.kdf === "PBKDF2-SHA256" &&
    e.iterations === ITERATIONS &&
    typeof e.salt === "string" &&
    typeof e.iv === "string" &&
    typeof e.ciphertext === "string"
  );
}
async function derive(password: string, salt: Uint8Array) {
  const material = await crypto.subtle.importKey(
    "raw",
    ENCODER.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: salt as BufferSource,
      iterations: ITERATIONS,
    },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
const aad = (salt: string) =>
  ENCODER.encode(`aura-care-encrypted|1|PBKDF2-SHA256|${ITERATIONS}|${salt}`);
export async function seal(
  value: unknown,
  key: CryptoKey,
  salt: string,
): Promise<Envelope> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: aad(salt) },
    key,
    ENCODER.encode(JSON.stringify(value)),
  );
  return {
    format: "aura-care-encrypted",
    version: 1,
    kdf: "PBKDF2-SHA256",
    iterations: ITERATIONS,
    salt,
    iv: bytes64(iv),
    ciphertext: bytes64(new Uint8Array(cipher)),
  };
}
export async function encrypt(value: unknown, password: string) {
  if ([...password].length < 12 || [...password].length > 256)
    throw new Error("Use 12–256 characters");
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    key = await derive(password, salt);
  return { key, envelope: await seal(value, key, bytes64(salt)) };
}
export async function decrypt(value: unknown, password: string) {
  if (!isEnvelope(value) || password.length > 1024)
    throw new Error("Invalid encrypted document");
  const salt = from64(value.salt, 32),
    iv = from64(value.iv, 24),
    ciphertext = from64(value.ciphertext, 8000000);
  if (salt.length !== 16 || iv.length !== 12 || ciphertext.length < 16)
    throw new Error("Invalid encryption parameters");
  const key = await derive(password, salt);
  const plain = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: iv as BufferSource,
      additionalData: aad(value.salt),
    },
    key,
    ciphertext as BufferSource,
  );
  return { key, value: JSON.parse(DECODER.decode(plain)) };
}
