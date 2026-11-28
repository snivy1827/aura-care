import assert from "node:assert/strict";
import {
  createBackup,
  parseBackup,
  restoreBackup,
  encrypt,
  decrypt,
} from "../src/care/lifecycle.ts";
import { emptyState, upsertCheckIn, localDate } from "../src/care/storage.ts";
import { DEMO_NOTE } from "../src/care/demo.ts";

// Creates disposable SYNTHETIC accounts. Credentials and session tokens stay in memory.
const origin =
  process.env.AURA_DEMO_ORIGIN || "https://aura-care-judges.pages.dev";
async function call(
  path,
  { method = "GET", body, cookie, csrf, expected = 200 } = {},
) {
  const response = await fetch(origin + "/api/" + path, {
    method,
    headers: {
      ...(method !== "GET"
        ? { Origin: origin, "Content-Type": "application/json" }
        : {}),
      ...(cookie ? { Cookie: cookie } : {}),
      ...(csrf ? { "X-CSRF-Token": csrf } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(20000),
  });
  const data = await response.json();
  assert.equal(
    response.status,
    expected,
    `${path}: ${data.error || response.status}`,
  );
  return { data, headers: response.headers };
}
async function create(hospital = "qingchuan", persona = "nurse") {
  return (
    await call("demo-account", {
      method: "POST",
      body: { hospital, persona, mockOnly: true },
      expected: 201,
    })
  ).data;
}
async function login(credentials) {
  const result = await call("login", { method: "POST", body: credentials });
  assert.match(
    result.headers.get("Set-Cookie"),
    /HttpOnly; Secure; SameSite=Strict/,
  );
  return {
    cookie: result.headers.get("Set-Cookie").split(";")[0],
    csrf: result.data.csrf,
    user: result.data.user,
  };
}
const aCredentials = await create(),
  a = await login(aCredentials);
const initial = (await call("records", a)).data;
assert.equal(initial.data.checkins.length, 14);
assert.equal(initial.data.measurements.length, 56);
const added = upsertCheckIn(initial.data, {
  id: crypto.randomUUID(),
  hospital: a.user.hospital,
  persona: a.user.persona,
  date: localDate(),
  recordedAt: new Date().toISOString(),
  simulated: true,
  values: [2, 1, 2, 2, 4],
  note: DEMO_NOTE,
  immediateSupport: false,
});
const write = async (data, revision, session = a, expected = 200) =>
  (
    await call("records", {
      ...session,
      method: "PUT",
      body: { data, expectedRevision: revision },
      expected,
    })
  ).data;
let revision = (await write(added, initial.revision)).revision;
await write(initial.data, initial.revision, a, 409);
const { envelope } = await encrypt(
  createBackup(added, a.user, a.user.id),
  "Synthetic QA backup phrase only!",
);
const { value } = await decrypt(envelope, "Synthetic QA backup phrase only!");
const parsed = parseBackup(value, a.user, a.user.id);
revision = (await write(emptyState(), revision)).revision;
assert.equal((await call("records", a)).data.data.checkins.length, 0);
const restored = restoreBackup(emptyState(), parsed, "replace");
revision = (await write(restored, revision)).revision;
await call("logout", { ...a, method: "POST", body: {} });
await call("records", { ...a, expected: 401 });
const returned = await login(aCredentials);
assert.deepEqual((await call("records", returned)).data.data, restored);
const b = await login(await create());
const other = (await call("records", b)).data;
assert.equal(other.data.checkins.length, 14);
assert.ok(!other.data.checkins.some((c) => c.id === added.checkins.at(-1).id));
const foreign = structuredClone(restored);
foreign.checkins[0].hospital = "harbor";
await write(foreign, revision, returned, 422);
const actual = structuredClone(restored);
actual.measurements[0].source = "captured";
await write(actual, revision, returned, 422);
for (const session of [returned, b])
  await call("logout", { ...session, method: "POST", body: {} });
console.log(
  JSON.stringify({
    origin,
    passed: true,
    checks: [
      "unique demo credentials",
      "secure cookie",
      "14 synthetic check-ins + 56 measurements",
      "save",
      "stale revision 409",
      "encrypted backup",
      "clear",
      "restore",
      "logout revocation",
      "login persistence",
      "same-hospital account isolation",
      "cross-hospital rejection",
      "real-measurement rejection",
    ],
    restoredCheckins: restored.checkins.length,
    restoredMeasurements: restored.measurements.length,
    revision,
  }),
);
