import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, sep, extname } from "node:path";
import { validState } from "../src/care/storage.ts";
import { normalizeState, KINDS, belongs } from "../src/care/lifecycle.ts";
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};
export function createApp({ store, origin, distDir, now = () => Date.now() }) {
  const expected = new URL(origin);
  if (
    expected.origin !== origin ||
    (expected.protocol !== "https:" &&
      !["127.0.0.1", "localhost", "[::1]"].includes(expected.hostname))
  )
    throw new Error("Use an exact HTTPS origin, except loopback development");
  const secure = expected.protocol === "https:",
    cookieName = secure ? "__Host-aura" : "aura-local",
    root = resolve(distDir),
    attempts = new Map();
  let activeLogins = 0;
  const cookie = (token, clear = false) =>
    `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Strict${secure ? "; Secure" : ""}${clear ? "; Max-Age=0" : ""}`;
  const token = (req) => {
    const parts = (req.headers.cookie ?? "").split(";").map((x) => x.trim());
    return (
      parts
        .find((x) => x.startsWith(`${cookieName}=`))
        ?.slice(cookieName.length + 1) ?? ""
    );
  };
  function limited(key) {
    const time = now();
    for (const [k, v] of attempts) if (v.until <= time) attempts.delete(k);
    const a = attempts.get(key) ?? { n: 0, until: time + 10 * 60000 };
    a.n++;
    attempts.set(key, a);
    return a.n > 10;
  }
  async function body(req) {
    if (!req.headers["content-type"]?.startsWith("application/json"))
      throw Object.assign(new Error(), { status: 415 });
    let size = 0;
    const chunks = [];
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 5 * 1024 * 1024)
        throw Object.assign(new Error(), { status: 413 });
      chunks.push(chunk);
    }
    try {
      return JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch {
      throw Object.assign(new Error(), { status: 400 });
    }
  }
  const server = createServer(async (req, res) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader(
      "Permissions-Policy",
      "camera=(self), microphone=(), geolocation=()",
    );
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; script-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'; font-src 'self'; img-src 'self' data:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
    );
    if (secure) res.setHeader("Strict-Transport-Security", "max-age=31536000");
    const send = (status, value) => {
      res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify(value));
    };
    try {
      if (req.headers.host !== expected.host)
        return send(400, { error: "invalid_host" });
      const url = new URL(req.url, origin);
      let path = decodeURIComponent(url.pathname);
      if (path.startsWith("/aura-care/"))
        path = path.slice("/aura-care".length);
      if (path === "/runtime.json" && req.method === "GET")
        return send(200, { backend: true, auth: "password", sso: false });
      if (path.startsWith("/api/")) {
        if (!["GET", "POST", "PUT"].includes(req.method))
          return send(405, { error: "method_not_allowed" });
        if (req.method !== "GET" && req.headers.origin !== origin)
          return send(403, { error: "origin_rejected" });
        if (path === "/api/login" && req.method === "POST") {
          if (limited(`ip:${req.socket.remoteAddress}`))
            return send(429, { error: "rate_limited" });
          const b = await body(req);
          if (
            !b ||
            typeof b.username !== "string" ||
            typeof b.password !== "string" ||
            b.username.length > 64 ||
            b.password.length > 512
          )
            return send(400, { error: "invalid_credentials" });
          if (
            limited(`account:${b.username.toLowerCase()}`) ||
            activeLogins >= 2
          )
            return send(429, { error: "rate_limited" });
          let user;
          activeLogins++;
          try {
            user = await store.authenticate(
              b.username.toLowerCase(),
              b.password,
            );
          } finally {
            activeLogins--;
          }
          if (!user) return send(401, { error: "invalid_credentials" });
          const s = store.createSession(user);
          res.setHeader("Set-Cookie", cookie(s.token));
          return send(200, { user, csrf: s.csrf });
        }
        const s = store.session(token(req));
        if (path === "/api/session" && req.method === "GET")
          return send(200, s ?? { user: null });
        if (path === "/api/logout" && req.method === "POST" && !s) {
          res.setHeader("Set-Cookie", cookie("", true));
          return send(200, { ok: true });
        }
        if (!s) return send(401, { error: "sign_in_required" });
        if (req.method !== "GET" && req.headers["x-csrf-token"] !== s.csrf)
          return send(403, { error: "csrf_rejected" });
        if (path === "/api/logout" && req.method === "POST") {
          store.logout(token(req));
          res.setHeader("Set-Cookie", cookie("", true));
          return send(200, { ok: true });
        }
        if (path === "/api/password" && req.method === "POST") {
          const b = await body(req);
          if (
            !b ||
            typeof b.current !== "string" ||
            b.current.length > 512 ||
            limited(`password:${s.user.id}`)
          )
            return send(429, { error: "rate_limited" });
          if (!(await store.changePassword(s.user, b.current, b.next)))
            return send(400, { error: "password_rejected" });
          res.setHeader("Set-Cookie", cookie("", true));
          return send(200, { ok: true });
        }
        if (path === "/api/records" && req.method === "GET")
          return send(200, store.read(s.user));
        if (path === "/api/records" && req.method === "PUT") {
          const b = await body(req);
          if (
            !b ||
            !Number.isSafeInteger(b.expectedRevision) ||
            b.expectedRevision < 0 ||
            !validState(b.data)
          )
            return send(400, { error: "invalid_records" });
          const data = normalizeState(b.data);
          if (KINDS.some((k) => data[k].some((r) => !belongs(r, s.user))))
            return send(403, { error: "scope_rejected" });
          const revision = store.write(s.user, data, b.expectedRevision);
          return revision === null
            ? send(409, { error: "revision_conflict" })
            : send(200, { revision });
        }
        return send(404, { error: "not_found" });
      }
      if (!["GET", "HEAD"].includes(req.method))
        return send(405, { error: "method_not_allowed" });
      if (path === "/" || path === "") path = "/index.html";
      const target = resolve(root, `.${path}`);
      if (
        !target.startsWith(root + sep) ||
        path.includes("\0") ||
        path.split("/").some((p) => p.startsWith("."))
      )
        return send(404, { error: "not_found" });
      let file;
      try {
        file = await readFile(target);
      } catch {
        return send(404, { error: "not_found" });
      }
      res.writeHead(200, {
        "Content-Type": MIME[extname(target)] ?? "application/octet-stream",
        "Cache-Control": path.startsWith("/assets/")
          ? "public, max-age=31536000, immutable"
          : "no-store",
      });
      res.end(req.method === "HEAD" ? undefined : file);
    } catch (error) {
      if (!res.headersSent)
        send(error.status ?? 500, {
          error: error.status ? "invalid_request" : "server_error",
        });
      else res.end();
    }
  });
  server.requestTimeout = 15000;
  server.headersTimeout = 10000;
  server.keepAliveTimeout = 5000;
  return server;
}
