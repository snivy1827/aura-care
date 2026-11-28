import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { handle } from "../cloud/worker.mjs";
import {
  createBackup,
  parseBackup,
  restoreBackup,
} from "../src/care/lifecycle.ts";
import { validDemoState, DEMO_NOTE } from "../src/care/demo.ts";

function setup() {
  const sql = new DatabaseSync(":memory:");
  sql.exec(
    readFileSync(new URL("../cloud/schema.sql", import.meta.url), "utf8"),
  );
  const db = {
    prepare(query) {
      return {
        values: [],
        bind(...values) {
          this.values = values;
          return this;
        },
        async first() {
          return sql.prepare(query).get(...this.values) ?? null;
        },
        async run() {
          return sql.prepare(query).run(...this.values);
        },
      };
    },
    async batch(statements) {
      sql.exec("BEGIN");
      try {
        const rows = [];
        for (const s of statements) rows.push(await s.run());
        sql.exec("COMMIT");
        return rows;
      } catch (e) {
        sql.exec("ROLLBACK");
        throw e;
      }
    },
  };
  const origin = "https://demo.example.test",
    env = {
      CARE_DB: db,
      PUBLIC_ORIGIN: origin,
      ASSETS: { fetch: async () => new Response("app") },
    };
  let now = Date.now();
  async function call(
    path,
    {
      method = "GET",
      body,
      cookie,
      csrf,
      customOrigin = origin,
      ip = "test-ip",
    } = {},
  ) {
    const response = await handle(
      new Request(origin + path, {
        method,
        headers: {
          "CF-Connecting-IP": ip,
          ...(method !== "GET"
            ? { Origin: customOrigin, "Content-Type": "application/json" }
            : {}),
          ...(cookie ? { Cookie: cookie } : {}),
          ...(csrf ? { "X-CSRF-Token": csrf } : {}),
        },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      }),
      env,
      now,
    );
    return {
      status: response.status,
      headers: response.headers,
      data: await response.json(),
    };
  }
  const issue = (hospital = "qingchuan", persona = "nurse", ip = "test-ip") =>
    call("/api/demo-account", {
      method: "POST",
      body: { hospital, persona, mockOnly: true },
      ip,
    });
  async function login(credentials) {
    const result = await call("/api/login", {
      method: "POST",
      body: credentials,
    });
    assert.equal(result.status, 200);
    return {
      ...result,
      cookie: result.headers.get("Set-Cookie").split(";")[0],
      csrf: result.data.csrf,
    };
  }
  return {
    sql,
    call,
    issue,
    login,
    advance: (ms) => {
      now += ms;
    },
  };
}
test("cloud accounts isolate records, persist login state, restore backups and reject unsafe writes", async () => {
  const { sql, call, issue, login } = setup();
  try {
    assert.equal((await call("/runtime.json")).data.demoOnly, true);
    assert.equal((await call("/api/records")).status, 401);
    assert.equal(
      (
        await call("/api/demo-account", {
          method: "POST",
          body: { mockOnly: false },
        })
      ).status,
      400,
    );
    const issued = await issue();
    assert.equal(issued.status, 201);
    assert.match(issued.data.password, /^[a-f0-9]{64}$/);
    assert.ok(
      !JSON.stringify(sql.prepare("SELECT * FROM demo_users").all()).includes(
        issued.data.password,
      ),
    );
    const a = await login(issued.data),
      b = await login((await issue("harbor", "admin")).data);
    assert.match(
      a.headers.get("Set-Cookie"),
      /HttpOnly; Secure; SameSite=Strict/,
    );
    assert.equal((await call("/api/session", a)).data.user.id, a.data.user.id);
    const original = (await call("/api/records", a)).data;
    assert.equal(original.data.measurements.length, 56);
    assert.ok(validDemoState(original.data, a.data.user));
    const altered = structuredClone(original.data);
    altered.checkins[0].values = [1, 2, 3, 4, 5];
    altered.checkins[0].note = DEMO_NOTE;
    const write = (data, revision, opts = a) =>
      call("/api/records", {
        ...opts,
        method: "PUT",
        body: { data, expectedRevision: revision },
      });
    assert.equal((await write(altered, 0, { cookie: a.cookie })).status, 403);
    assert.equal(
      (await write(altered, 0, { ...a, customOrigin: "https://evil.test" }))
        .status,
      403,
    );
    assert.equal((await write(altered, 0)).status, 200);
    assert.equal((await write(original.data, 0)).status, 409);
    const personal = structuredClone(altered);
    personal.measurements[0].source = "captured";
    assert.equal((await write(personal, 1)).data.error, "mock_data_only");
    const disguised = structuredClone(altered);
    disguised.measurements[0].result.meanMs += 1;
    assert.equal((await write(disguised, 1)).status, 422);
    const note = structuredClone(altered);
    note.checkins[0].note = "real personal content";
    assert.equal((await write(note, 1)).status, 422);
    const foreign = structuredClone(altered);
    foreign.checkins[0].hospital = "harbor";
    assert.equal((await write(foreign, 1)).status, 422);
    assert.equal((await write(altered, 0, b)).status, 422);
    assert.equal((await call("/api/records", b)).data.revision, 0);
    const backup = createBackup(altered, a.data.user, a.data.user.id);
    const parsed = parseBackup(backup, a.data.user, a.data.user.id);
    const empty = {
      version: 1,
      seeded: original.data.seeded,
      checkins: [],
      checkinHistory: [],
      measurements: [],
      bookings: [],
    };
    assert.equal((await write(empty, 1)).status, 200);
    const restored = restoreBackup(empty, parsed, "replace");
    assert.equal((await write(restored, 2)).status, 200);
    assert.deepEqual((await call("/api/records", a)).data.data, altered);
    const out = await call("/api/logout", { ...a, method: "POST", body: {} });
    assert.equal(out.status, 200);
    assert.equal((await call("/api/records", a)).status, 401);
    const again = await login(issued.data);
    assert.equal((await call("/api/records", again)).data.revision, 3);
    assert.equal(
      (await call("/api/records", again)).headers.get("Cache-Control"),
      "no-store",
    );
  } finally {
    sql.close();
  }
});
test("cloud session expiry, capacity-safe issuance and persistent rate limits", async () => {
  const { sql, call, issue, login, advance } = setup();
  try {
    const credentials = (await issue()).data,
      a = await login(credentials);
    advance(15 * 60000 + 1);
    assert.equal((await call("/api/records", a)).status, 401);
    const next = await login(credentials);
    for (let i = 0; i < 10; i++)
      assert.equal((await issue("qingchuan", "nurse", "other-ip")).status, 201);
    assert.equal((await issue("qingchuan", "nurse", "other-ip")).status, 429);
    advance(31 * 86400000);
    assert.equal((await call("/api/records", next)).status, 401);
    assert.equal(
      (await call("/api/login", { method: "POST", body: credentials })).status,
      401,
    );
  } finally {
    sql.close();
  }
});
