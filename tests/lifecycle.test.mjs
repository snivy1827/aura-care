import test from "node:test";
import assert from "node:assert/strict";
import {
  emptyState,
  seedState,
  upsertCheckIn,
  validState,
} from "../src/care/storage.ts";
import {
  KINDS,
  counts,
  createBackup,
  parseBackup,
  restoreBackup,
  removeRecords,
  scopedState,
  encrypt,
  decrypt,
  seal,
  normalizeState,
} from "../src/care/lifecycle.ts";
const scope = { hospital: "qingchuan", persona: "nurse" };
const entry = (id, date = "2026-11-28") => ({
  id,
  ...scope,
  date,
  values: [2, 3, 4, 3, 2],
  note: "FICTIONAL sensitive fixture",
  immediateSupport: false,
  recordedAt: "2026-11-28T09:00:00Z",
});
test("changed same-day checkins preserve prior revisions without duplicating unchanged data", () => {
  let s = upsertCheckIn(emptyState(), entry("first"));
  s = upsertCheckIn(s, {
    ...entry("second"),
    note: "different fictional note",
  });
  assert.equal(s.checkins.length, 1);
  assert.equal(s.checkinHistory.length, 1);
  assert.equal(s.checkinHistory[0].id, "first");
  s = upsertCheckIn(s, { ...s.checkins[0], id: "third" });
  assert.equal(s.checkinHistory.length, 1);
  assert.ok(validState(s));
});
test("single checkin deletion includes its historical versions and preserves other scopes", () => {
  let s = seedState();
  s = upsertCheckIn(s, entry("first"));
  s = upsertCheckIn(s, { ...entry("next"), values: [1, 1, 1, 1, 1] });
  const other = scopedState(s, { hospital: "harbor", persona: "nurse" });
  const result = removeRecords(s, scope, { kind: "checkins", id: "next" });
  assert.ok(!result.checkins.some((r) => r.id === "next"));
  assert.ok(!result.checkinHistory.some((r) => r.id === "first"));
  assert.deepEqual(
    scopedState(result, { hospital: "harbor", persona: "nurse" }),
    other,
  );
});
test("range deletion honors selected type, inclusive dates and selected hospital/persona", () => {
  const s = emptyState();
  s.checkins = [
    entry("a", "2026-11-20"),
    entry("b", "2026-11-21"),
    { ...entry("other", "2026-11-21"), persona: "admin" },
  ];
  s.bookings = [
    {
      id: "booking",
      ...scope,
      resource: "demo",
      created: "2026-11-21T08:00:00Z",
    },
  ];
  const after = removeRecords(s, scope, {
    kind: "checkins",
    from: "2026-11-21",
    to: "2026-11-21",
  });
  assert.deepEqual(
    after.checkins.map((r) => r.id),
    ["a", "other"],
  );
  assert.equal(after.bookings.length, 1);
  assert.throws(() =>
    removeRecords(s, scope, { from: "2026-11-22", to: "2026-11-21" }),
  );
});
test("backup exports only the selected scope and verifies owner, scope and payload", () => {
  const b = createBackup(seedState(), scope, "owner-a");
  assert.equal(counts(b.data).total, 14);
  assert.ok(
    KINDS.every((k) =>
      b.data[k].every(
        (r) => r.hospital === scope.hospital && r.persona === scope.persona,
      ),
    ),
  );
  assert.equal(parseBackup(b, scope, "owner-a").owner, "owner-a");
  assert.throws(() => parseBackup(b, scope, "owner-b"));
  assert.throws(() => parseBackup(b, { ...scope, hospital: "harbor" }));
  assert.throws(() =>
    parseBackup(
      {
        ...b,
        data: {
          ...b.data,
          checkins: [{ ...entry("bad"), hospital: "harbor" }],
        },
      },
      scope,
    ),
  );
});
test("legacy export restore selects current scope and rejects malformed or empty input", () => {
  const b = parseBackup(seedState(), scope);
  assert.equal(b.data.checkins.length, 14);
  assert.equal(b.data.checkinHistory.length, 0);
  assert.throws(() => parseBackup({ version: 1 }, scope));
  assert.throws(() => parseBackup(emptyState(), scope));
});
test("merge is idempotent, keeps current same-day values and archives distinct backup versions", () => {
  const existing = upsertCheckIn(
    seedState(new Date("2026-11-29T12:00:00Z")),
    entry("current"),
  );
  const backup = createBackup(
    upsertCheckIn(emptyState(), {
      ...entry("backup"),
      values: [5, 5, 5, 5, 5],
    }),
    scope,
  );
  const merged = restoreBackup(existing, backup, "merge");
  assert.equal(
    scopedState(merged, scope).checkins.find((c) => c.date === "2026-11-28").id,
    "current",
  );
  assert.equal(merged.checkinHistory.at(-1).id, "backup");
  assert.deepEqual(restoreBackup(merged, backup, "merge"), merged);
  assert.deepEqual(
    scopedState(merged, { hospital: "harbor", persona: "nurse" }),
    scopedState(existing, { hospital: "harbor", persona: "nurse" }),
  );
});
test("replace and undo restore only selected scope without dropping other hospital data", () => {
  const before = seedState();
  const b = createBackup(upsertCheckIn(emptyState(), entry("new")), scope);
  const replaced = restoreBackup(before, b, "replace");
  assert.equal(scopedState(replaced, scope).checkins.length, 1);
  const undone = restoreBackup(
    replaced,
    createBackup(before, scope),
    "replace",
  );
  assert.deepEqual(scopedState(undone, scope), scopedState(before, scope));
  assert.deepEqual(
    scopedState(replaced, { hospital: "harbor", persona: "admin" }),
    scopedState(before, { hospital: "harbor", persona: "admin" }),
  );
});
test("encrypted backup round-trip, wrong password and tamper handling", async () => {
  const b = createBackup(upsertCheckIn(emptyState(), entry("private")), scope);
  const { key, envelope } = await encrypt(b, "QA passphrase for tests only");
  assert.equal(key.extractable, false);
  assert.ok(!JSON.stringify(envelope).includes("FICTIONAL sensitive"));
  assert.deepEqual(
    (await decrypt(envelope, "QA passphrase for tests only")).value,
    b,
  );
  await assert.rejects(() => decrypt(envelope, "wrong passphrase"));
  const bytes = Uint8Array.from(atob(envelope.ciphertext), (c) =>
    c.charCodeAt(0),
  );
  bytes[4] ^= 1;
  await assert.rejects(() =>
    decrypt(
      { ...envelope, ciphertext: btoa(String.fromCharCode(...bytes)) },
      "QA passphrase for tests only",
    ),
  );
  await assert.rejects(() =>
    decrypt({ ...envelope, iterations: 1 }, "QA passphrase for tests only"),
  );
  const fresh = await seal(b, key, envelope.salt);
  assert.notEqual(fresh.iv, envelope.iv);
});
test("malformed historical data and invalid dates are rejected", () => {
  assert.equal(
    validState({
      ...emptyState(),
      checkinHistory: [{ ...entry("bad"), date: "2026-02-31" }],
    }),
    false,
  );
  assert.equal(
    validState({
      ...emptyState(),
      checkins: [{ ...entry("bad"), simulated: "yes" }],
    }),
    false,
  );
});
test("normalization strips undeclared health payloads and clones editable arrays", () => {
  const s = emptyState();
  s.checkins = [{ ...entry("minimal"), rawVideo: "never persist this" }];
  const clean = normalizeState(s);
  assert.equal(clean.checkins[0].rawVideo, undefined);
  clean.checkins[0].values[0] = 5;
  assert.equal(s.checkins[0].values[0], 2);
});
