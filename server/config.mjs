import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname, sep } from "node:path";
import { randomBytes } from "node:crypto";
export function config({ initialize = false } = {}) {
  const dataDir = resolve(process.env.AURA_DATA_DIR ?? ".aura-data"),
    keyPath = resolve(process.env.AURA_KEY_FILE ?? `${dataDir}/data-key`);
  const port = Number(process.env.PORT ?? 8788),
    host = process.env.AURA_HOST ?? "127.0.0.1",
    origin = process.env.AURA_ORIGIN ?? `http://127.0.0.1:${port}`;
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error("Invalid PORT");
  if (
    new URL(origin).protocol === "https:" &&
    (!process.env.AURA_KEY_FILE || keyPath.startsWith(dataDir + sep))
  )
    throw new Error(
      "HTTPS deployments require AURA_KEY_FILE outside AURA_DATA_DIR",
    );
  if (
    !["127.0.0.1", "localhost", "::1"].includes(host) &&
    new URL(origin).protocol !== "https:"
  )
    throw new Error("Non-loopback binding requires an HTTPS public origin");
  if (initialize) {
    mkdirSync(dataDir, { recursive: true, mode: 0o700 });
    if (!existsSync(keyPath)) {
      mkdirSync(dirname(keyPath), { recursive: true, mode: 0o700 });
      writeFileSync(keyPath, randomBytes(32), { mode: 0o600, flag: "wx" });
    }
  }
  const key = readFileSync(keyPath);
  if (key.length !== 32) throw new Error("Invalid key file");
  return {
    dbPath: resolve(dataDir, "aura.sqlite"),
    key,
    port,
    host,
    origin,
    distDir: resolve("dist"),
  };
}
