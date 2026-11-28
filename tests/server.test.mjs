import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { request } from "node:http";
import { openStore } from "../server/store.mjs";
import { createApp } from "../server/app.mjs";
import { emptyState } from "../src/care/storage.ts";

test("account API enforces sessions, CSRF, ownership, revision checks and encrypted storage", async (t) => {
  let clock = Date.now();
  const store = openStore({
    dbPath: ":memory:",
    key: randomBytes(32),
    now: () => clock,
  });
  const a = await store.addUser(
    "qa-nurse-a",
    "QA-only password for user A!",
    "qingchuan",
    "nurse",
  );
  await store.addUser(
    "qa-nurse-b",
    "QA-only password for user B!",
    "qingchuan",
    "nurse",
  );
  await store.addUser(
    "qa-harbor",
    "QA-only password for Harbor!",
    "harbor",
    "admin",
  );
  const origin = "https://care.example.test",
    host = "care.example.test";
  const server = createApp({
    store,
    origin,
    distDir: "dist",
    now: () => clock,
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}`;
  async function call(
    path,
    {
      method = "GET",
      body,
      cookie,
      csrf,
      customOrigin = origin,
      customHost = host,
    } = {},
  ) {
    return new Promise((resolve, reject) => {
      const req = request(
        base + path,
        {
          method,
          headers: {
            Host: customHost,
            ...(method !== "GET"
              ? { Origin: customOrigin, "Content-Type": "application/json" }
              : {}),
            ...(cookie ? { Cookie: cookie } : {}),
            ...(csrf ? { "X-CSRF-Token": csrf } : {}),
          },
        },
        (res) => {
          const chunks = [];
          res.on("data", (c) => chunks.push(c));
          res.on("end", () =>
            resolve({
              status: res.statusCode,
              data: JSON.parse(Buffer.concat(chunks).toString()),
              headers: new Headers(
                Object.entries(res.headers).map(([k, v]) => [
                  k,
                  Array.isArray(v) ? v.join(", ") : v,
                ]),
              ),
            }),
          );
        },
      );
      req.on("error", reject);
      req.end(body !== undefined ? JSON.stringify(body) : undefined);
    });
  }
  const login = async (username, password) => {
    const r = await call("/api/login", {
      method: "POST",
      body: { username, password },
    });
    assert.equal(r.status, 200);
    return {
      cookie: r.headers.get("set-cookie").split(";")[0],
      csrf: r.data.csrf,
      user: r.data.user,
      headers: r.headers,
    };
  };
  try {
    await t.test(
      "static runtime declares real password backend, not SSO",
      async () => {
        const r = await call("/runtime.json");
        assert.deepEqual(r.data, {
          backend: true,
          auth: "password",
          sso: false,
        });
        assert.equal(r.headers.get("cache-control"), "no-store");
      },
    );
    await t.test(
      "unauthenticated reads and forged hosts are rejected",
      async () => {
        assert.equal((await call("/api/records")).status, 401);
        assert.equal(
          (await call("/api/session", { customHost: "evil.example.test" }))
            .status,
          400,
        );
      },
    );
    const session = await login("qa-nurse-a", "QA-only password for user A!");
    await t.test(
      "session cookie is HttpOnly, Secure, SameSite and contains no credentials",
      () => {
        const cookie = session.headers.get("set-cookie");
        assert.match(cookie, /HttpOnly/);
        assert.match(cookie, /SameSite=Strict/);
        assert.match(cookie, /Secure/);
        assert.match(cookie, /__Host-aura=/);
        assert.ok(!cookie.includes("qa-nurse"));
      },
    );
    const data = emptyState();
    data.checkins = [
      {
        id: "personal-a",
        hospital: "qingchuan",
        persona: "nurse",
        date: "2026-11-28",
        values: [2, 3, 4, 3, 2],
        note: "PRIVATE_QA_NOT_A_PERSON",
        immediateSupport: false,
      },
    ];
    await t.test("mutation checks origin and CSRF independently", async () => {
      assert.equal(
        (
          await call("/api/records", {
            method: "PUT",
            cookie: session.cookie,
            csrf: session.csrf,
            customOrigin: "https://evil.test",
            body: { expectedRevision: 0, data },
          })
        ).status,
        403,
      );
      assert.equal(
        (
          await call("/api/records", {
            method: "PUT",
            cookie: session.cookie,
            body: { expectedRevision: 0, data },
          })
        ).status,
        403,
      );
    });
    await t.test(
      "own write/read works and stale overwrite is blocked",
      async () => {
        const r = await call("/api/records", {
          method: "PUT",
          ...session,
          body: { expectedRevision: 0, data },
        });
        assert.equal(r.status, 200);
        assert.equal(r.data.revision, 1);
        const read = await call("/api/records", { cookie: session.cookie });
        assert.equal(
          read.data.data.checkins[0].note,
          "PRIVATE_QA_NOT_A_PERSON",
        );
        const conflict = await call("/api/records", {
          method: "PUT",
          ...session,
          body: { expectedRevision: 0, data: emptyState() },
        });
        assert.equal(conflict.status, 409);
        assert.equal(
          (await call("/api/records", { cookie: session.cookie })).data.data
            .checkins.length,
          1,
        );
      },
    );
    await t.test(
      "another account at the same hospital cannot read the first account",
      async () => {
        const b = await login("qa-nurse-b", "QA-only password for user B!");
        const result = await call(`/api/records?user=${a.id}`, {
          cookie: b.cookie,
        });
        assert.equal(result.data.data.checkins.length, 0);
        assert.equal(result.data.revision, 0);
      },
    );
    await t.test(
      "another hospital cannot read or write records under a forged scope",
      async () => {
        const other = await login("qa-harbor", "QA-only password for Harbor!");
        assert.equal(
          (await call("/api/records", { cookie: other.cookie })).data.data
            .checkins.length,
          0,
        );
        assert.equal(
          (
            await call("/api/records", {
              method: "PUT",
              ...other,
              body: { expectedRevision: 0, data },
            })
          ).status,
          403,
        );
      },
    );
    await t.test(
      "database stores encrypted records and salted hashes, audit omits payloads",
      () => {
        const row = store.db
          .prepare("SELECT envelope FROM records WHERE user_id=?")
          .get(a.id);
        assert.ok(!row.envelope.includes("PRIVATE_QA"));
        const user = store.db
          .prepare("SELECT * FROM users WHERE id=?")
          .get(a.id);
        assert.ok(!JSON.stringify(user).includes("QA-only password"));
        assert.equal(user.password_hash.length, 128);
        const logs = JSON.stringify(
          store.db.prepare("SELECT * FROM audit").all(),
        );
        assert.ok(!logs.includes("PRIVATE_QA"));
        assert.ok(!logs.includes("password for user"));
        const sessions = JSON.stringify(
          store.db.prepare("SELECT * FROM sessions").all(),
        );
        assert.ok(!sessions.includes(session.cookie.split("=")[1]));
      },
    );
    await t.test("password change revokes previous sessions", async () => {
      const result = await call("/api/password", {
        method: "POST",
        ...session,
        body: {
          current: "QA-only password for user A!",
          next: "Another QA-only password for A!",
        },
      });
      assert.equal(result.status, 200);
      assert.equal(
        (await call("/api/records", { cookie: session.cookie })).status,
        401,
      );
    });
    await t.test("idle sessions expire and logout clears cookie", async () => {
      const fresh = await login(
        "qa-nurse-a",
        "Another QA-only password for A!",
      );
      clock += 15 * 60000 + 1;
      assert.equal(
        (await call("/api/records", { cookie: fresh.cookie })).status,
        401,
      );
      const logout = await call("/api/logout", {
        method: "POST",
        ...fresh,
        body: {},
      });
      assert.equal(logout.status, 200);
      assert.match(logout.headers.get("set-cookie"), /Max-Age=0/);
    });
    await t.test(
      "operator password reset preserves account identity and revokes sessions",
      async () => {
        const b = await login("qa-nurse-b", "QA-only password for user B!");
        assert.equal(
          await store.resetPassword(
            "qa-nurse-b",
            "Reset QA-only password for B!",
          ),
          true,
        );
        assert.equal(
          (await call("/api/records", { cookie: b.cookie })).status,
          401,
        );
        const changed = await login(
          "qa-nurse-b",
          "Reset QA-only password for B!",
        );
        assert.equal(changed.user.id, b.user.id);
      },
    );
    await t.test("repeated login attempts are rate limited", async () => {
      let status = 0;
      for (let i = 0; i < 12; i++)
        status = (
          await call("/api/login", {
            method: "POST",
            body: { username: "unknown", password: "invalid" },
          })
        ).status;
      assert.equal(status, 429);
    });
  } finally {
    await new Promise((r) => server.close(r));
    store.close();
  }
});
