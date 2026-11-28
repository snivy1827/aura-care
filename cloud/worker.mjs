import { demoState, validDemoState } from "../src/care/demo.ts";
import { normalizeState } from "../src/care/lifecycle.ts";

const COOKIE = "__Host-aura-demo";
const IDLE = 15 * 60 * 1000,
  ABSOLUTE = 8 * 3600 * 1000,
  RETENTION = 30 * 86400000;
const security = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Strict-Transport-Security": "max-age=31536000",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; media-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'",
};
const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      ...security,
      "Content-Type": "application/json; charset=utf-8",
      ...extra,
    },
  });
const fail = (name, status) => {
  throw Object.assign(new Error(name), { status });
};
const hex = (bytes) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const hash = async (value) =>
  hex(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
    ),
  );
const publicUser = (u) => ({
  id: u.id,
  username: u.username,
  hospital: u.hospital,
  persona: u.persona,
});
const cookie = (token = "") =>
  `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${token ? ABSOLUTE / 1000 : 0}`;
async function body(request) {
  if (
    !request.headers
      .get("Content-Type")
      ?.toLowerCase()
      .startsWith("application/json")
  )
    fail("json_required", 415);
  if (Number(request.headers.get("Content-Length")) > 262144)
    fail("body_too_large", 413);
  const reader = request.body?.getReader();
  if (!reader) fail("json_required", 400);
  const chunks = [];
  let length = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > 262144) {
      await reader.cancel();
      fail("body_too_large", 413);
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const c of chunks) {
    bytes.set(c, offset);
    offset += c.length;
  }
  try {
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
      fail("invalid_json", 400);
    return parsed;
  } catch {
    fail("invalid_json", 400);
  }
}
async function rate(db, category, identity, limit, now) {
  const window = 10 * 60000,
    slot = Math.floor(now / window);
  const id = await hash(`${category}:${identity}:${slot}`);
  const row = await db
    .prepare(
      "INSERT INTO demo_rates(id,attempts,expires) VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET attempts=attempts+1 WHERE attempts<? RETURNING attempts",
    )
    .bind(id, (slot + 2) * window, limit)
    .first();
  if (!row) fail("rate_limited", 429);
}
async function session(db, request, now) {
  const raw = request.headers
    .get("Cookie")
    ?.split(";")
    .map((p) => p.trim())
    .find((p) => p.startsWith(COOKIE + "="))
    ?.slice(COOKIE.length + 1);
  if (!raw || !/^[a-f0-9]{64}$/.test(raw)) return null;
  const tokenHash = await hash(raw);
  const row = await db
    .prepare(
      "SELECT s.*,u.username,u.hospital,u.persona,u.expires AS user_expires FROM demo_sessions s JOIN demo_users u ON u.id=s.user_id WHERE s.token_hash=?",
    )
    .bind(tokenHash)
    .first();
  if (
    !row ||
    row.expires <= now ||
    row.user_expires <= now ||
    row.last_seen + IDLE <= now
  )
    return null;
  // Coalesce touches to one write per minute, rather than one per API request.
  if (row.last_seen + 60000 <= now)
    await db
      .prepare(
        "UPDATE demo_sessions SET last_seen=? WHERE token_hash=? AND last_seen=?",
      )
      .bind(now, tokenHash, row.last_seen)
      .run();
  return { ...row, id: row.user_id };
}
async function signIn(db, user, now) {
  const token = random(),
    csrf = random();
  await db.batch([
    db
      .prepare(
        "DELETE FROM demo_sessions WHERE user_id=? AND token_hash NOT IN (SELECT token_hash FROM demo_sessions WHERE user_id=? ORDER BY created DESC LIMIT 4)",
      )
      .bind(user.id, user.id),
    db
      .prepare(
        "INSERT INTO demo_sessions(token_hash,user_id,csrf,created,last_seen,expires) VALUES(?,?,?,?,?,?)",
      )
      .bind(await hash(token), user.id, csrf, now, now, now + ABSOLUTE),
  ]);
  return json({ user: publicUser(user), csrf }, 200, {
    "Set-Cookie": cookie(token),
  });
}
export async function handle(request, env, now = Date.now()) {
  const url = new URL(request.url),
    path = url.pathname;
  const origin = env.PUBLIC_ORIGIN || "https://aura-care-judges.pages.dev";
  if (url.origin !== origin || url.protocol !== "https:")
    return json({ error: "wrong_origin" }, 403);
  if (!path.startsWith("/api/") && path !== "/runtime.json") {
    const response = await env.ASSETS.fetch(request);
    const headers = new Headers(response.headers);
    for (const [key, value] of Object.entries(security))
      if (key !== "Cache-Control") headers.set(key, value);
    return new Response(response.body, { status: response.status, headers });
  }
  if (path === "/runtime.json" && request.method === "GET")
    return json({
      backend: true,
      auth: "demo-key",
      demoOnly: true,
      sso: false,
      retentionDays: 30,
    });
  if (!env.CARE_DB) return json({ error: "backend_not_configured" }, 503);
  const db = env.CARE_DB;
  try {
    if (!["GET", "POST", "PUT"].includes(request.method))
      fail("method_not_allowed", 405);
    if (
      request.method !== "GET" &&
      (request.headers.get("Origin") !== origin ||
        request.headers.get("Sec-Fetch-Site") === "cross-site")
    )
      fail("origin_rejected", 403);
    const ip = request.headers.get("CF-Connecting-IP") || "local";
    if (path === "/api/demo-account" && request.method === "POST") {
      const input = await body(request);
      if (
        input.mockOnly !== true ||
        !["qingchuan", "harbor"].includes(input.hospital) ||
        !["nurse", "admin"].includes(input.persona)
      )
        fail("mock_consent_required", 400);
      await rate(db, "create", ip, 10, now);
      await db.batch([
        db
          .prepare("DELETE FROM demo_sessions WHERE expires<=? OR last_seen<=?")
          .bind(now, now - IDLE),
        db.prepare("DELETE FROM demo_users WHERE expires<=?").bind(now),
        db.prepare("DELETE FROM demo_rates WHERE expires<=?").bind(now),
      ]);
      const id = crypto.randomUUID(),
        username = `judge-${random().slice(0, 16)}`,
        password = random();
      const scope = { hospital: input.hospital, persona: input.persona };
      const created = await db
        .prepare(
          "INSERT INTO demo_users(id,username,key_hash,hospital,persona,created,expires,data) SELECT ?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM demo_users)<2000 RETURNING id",
        )
        .bind(
          id,
          username,
          await hash(password),
          scope.hospital,
          scope.persona,
          now,
          now + RETENTION,
          JSON.stringify(demoState(scope)),
        )
        .first();
      if (!created) fail("demo_capacity_reached", 503);
      // Issued once; never put in a URL, analytics, browser storage or server logs.
      return json(
        {
          username,
          password,
          expiresAt: new Date(now + RETENTION).toISOString(),
        },
        201,
      );
    }
    if (path === "/api/login" && request.method === "POST") {
      const input = await body(request);
      await rate(db, "login-ip", ip, 30, now);
      if (
        typeof input.username !== "string" ||
        !/^judge-[a-f0-9]{16}$/.test(input.username) ||
        typeof input.password !== "string" ||
        !/^[a-f0-9]{64}$/.test(input.password)
      )
        fail("invalid_credentials", 401);
      await rate(db, "login-user", input.username, 15, now);
      const user = await db
        .prepare(
          "SELECT id,username,hospital,persona FROM demo_users WHERE username=? AND key_hash=? AND expires>?",
        )
        .bind(input.username, await hash(input.password), now)
        .first();
      if (!user) fail("invalid_credentials", 401);
      return await signIn(db, user, now);
    }
    const s = await session(db, request, now);
    if (path === "/api/session" && request.method === "GET")
      return json(s ? { user: publicUser(s), csrf: s.csrf } : { user: null });
    if (path === "/api/logout" && request.method === "POST" && !s)
      return json({ ok: true }, 200, { "Set-Cookie": cookie() });
    if (!s) fail("sign_in_required", 401);
    if (
      request.method !== "GET" &&
      request.headers.get("X-CSRF-Token") !== s.csrf
    )
      fail("csrf_rejected", 403);
    if (path === "/api/logout" && request.method === "POST") {
      await db
        .prepare("DELETE FROM demo_sessions WHERE token_hash=?")
        .bind(s.token_hash)
        .run();
      return json({ ok: true }, 200, { "Set-Cookie": cookie() });
    }
    if (path === "/api/records" && request.method === "GET") {
      const row = await db
        .prepare("SELECT data,revision FROM demo_users WHERE id=?")
        .bind(s.id)
        .first();
      return json({ data: JSON.parse(row.data), revision: row.revision });
    }
    if (path === "/api/records" && request.method === "PUT") {
      const input = await body(request);
      if (
        !Number.isSafeInteger(input.expectedRevision) ||
        input.expectedRevision < 0
      )
        fail("invalid_revision", 400);
      if (!validDemoState(input.data, s)) fail("mock_data_only", 422);
      const row = await db
        .prepare(
          "UPDATE demo_users SET data=?,revision=revision+1 WHERE id=? AND revision=? RETURNING revision",
        )
        .bind(
          JSON.stringify(normalizeState(input.data)),
          s.id,
          input.expectedRevision,
        )
        .first();
      if (!row) fail("revision_conflict", 409);
      return json({ revision: row.revision });
    }
    fail("not_found", 404);
  } catch (e) {
    // Never include exception text, submitted records, credentials or SQL in logs/responses.
    return json(
      { error: e.status ? e.message : "service_unavailable" },
      e.status || 503,
    );
  }
}
export default { fetch: (request, env) => handle(request, env) };
