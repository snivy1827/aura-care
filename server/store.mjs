import { DatabaseSync } from "node:sqlite";
import {
  randomBytes,
  randomUUID,
  createHash,
  createCipheriv,
  createDecipheriv,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { emptyState } from "../src/care/storage.ts";
const scrypt = promisify(scryptCallback);
const PARAMS = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
export const digest = (value) =>
  createHash("sha256").update(value).digest("hex");
export async function passwordHash(
  password,
  salt = randomBytes(16).toString("hex"),
) {
  const hash = await scrypt(password, salt, 64, PARAMS);
  return { salt, hash: Buffer.from(hash).toString("hex") };
}
export const validPassword = (p) =>
  typeof p === "string" && [...p].length >= 15 && [...p].length <= 128;
export function openStore({ dbPath, key, now = () => Date.now() }) {
  if (!Buffer.isBuffer(key) || key.length !== 32)
    throw new Error("A 32-byte data key is required");
  const db = new DatabaseSync(dbPath, { timeout: 5000 });
  db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, hospital TEXT NOT NULL, persona TEXT NOT NULL, salt TEXT NOT NULL, password_hash TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS records(user_id TEXT PRIMARY KEY REFERENCES users(id), revision INTEGER NOT NULL, envelope TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),csrf TEXT NOT NULL,created INTEGER NOT NULL,last_seen INTEGER NOT NULL,expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,event TEXT NOT NULL,actor TEXT,at INTEGER NOT NULL);
  `);
  const audit = (event, actor = null) =>
    db
      .prepare("INSERT INTO audit(event,actor,at) VALUES(?,?,?)")
      .run(event, actor, now());
  const publicUser = (u) => ({
    id: u.id,
    username: u.username,
    hospital: u.hospital,
    persona: u.persona,
  });
  const encrypt = (value, owner) => {
    const iv = randomBytes(12),
      cipher = createCipheriv("aes-256-gcm", key, iv);
    cipher.setAAD(Buffer.from(owner));
    const data = Buffer.concat([
      cipher.update(JSON.stringify(value), "utf8"),
      cipher.final(),
    ]);
    return JSON.stringify({
      iv: iv.toString("base64"),
      tag: cipher.getAuthTag().toString("base64"),
      data: data.toString("base64"),
    });
  };
  const decrypt = (envelope, owner) => {
    const e = JSON.parse(envelope),
      decipher = createDecipheriv(
        "aes-256-gcm",
        key,
        Buffer.from(e.iv, "base64"),
      );
    decipher.setAAD(Buffer.from(owner));
    decipher.setAuthTag(Buffer.from(e.tag, "base64"));
    return JSON.parse(
      Buffer.concat([
        decipher.update(Buffer.from(e.data, "base64")),
        decipher.final(),
      ]).toString("utf8"),
    );
  };
  // Unknown usernames perform the same expensive password operation.
  const dummy = {
    salt: randomBytes(16).toString("hex"),
    password_hash: randomBytes(64).toString("hex"),
  };
  async function checkPassword(user, password) {
    const found = user ?? dummy;
    const candidate = await passwordHash(password, found.salt);
    const matches = timingSafeEqual(
      Buffer.from(candidate.hash, "hex"),
      Buffer.from(found.password_hash, "hex"),
    );
    return !!user && matches;
  }
  return {
    db,
    async addUser(username, password, hospital, persona) {
      if (
        !/^[a-z0-9][a-z0-9._-]{2,63}$/.test(username) ||
        !validPassword(password) ||
        !/^[a-z][a-z0-9-]{0,63}$/.test(hospital) ||
        !["nurse", "admin"].includes(persona)
      )
        throw new Error(
          "Invalid user settings or password (15–128 characters)",
        );
      const { salt, hash } = await passwordHash(password),
        id = randomUUID();
      db.prepare("INSERT INTO users VALUES(?,?,?,?,?,?)").run(
        id,
        username,
        hospital,
        persona,
        salt,
        hash,
      );
      audit("account_created", id);
      return { id, username, hospital, persona };
    },
    async authenticate(username, password) {
      const u = db
        .prepare("SELECT * FROM users WHERE username=?")
        .get(username);
      if (!(await checkPassword(u, password))) {
        audit("login_failed");
        return null;
      }
      audit("login_succeeded", u.id);
      return publicUser(u);
    },
    createSession(user) {
      const token = randomBytes(32).toString("base64url"),
        csrf = randomBytes(32).toString("base64url"),
        time = now();
      db.prepare("DELETE FROM sessions WHERE expires<=? OR last_seen<=?").run(
        time,
        time - 15 * 60000,
      );
      // At most five active sessions per account.
      const existing = db
        .prepare(
          "SELECT token_hash FROM sessions WHERE user_id=? ORDER BY created DESC",
        )
        .all(user.id);
      for (const row of existing.slice(4))
        db.prepare("DELETE FROM sessions WHERE token_hash=?").run(
          row.token_hash,
        );
      db.prepare("INSERT INTO sessions VALUES(?,?,?,?,?,?)").run(
        digest(token),
        user.id,
        csrf,
        time,
        time,
        time + 8 * 3600000,
      );
      return { token, csrf };
    },
    session(token) {
      if (typeof token !== "string" || !token || token.length > 200)
        return null;
      const row = db
        .prepare(
          "SELECT sessions.*,users.username,users.hospital,users.persona FROM sessions JOIN users ON users.id=sessions.user_id WHERE token_hash=?",
        )
        .get(digest(token));
      if (!row) return null;
      if (row.expires <= now() || row.last_seen <= now() - 15 * 60000) {
        db.prepare("DELETE FROM sessions WHERE token_hash=?").run(
          row.token_hash,
        );
        return null;
      }
      db.prepare("UPDATE sessions SET last_seen=? WHERE token_hash=?").run(
        now(),
        row.token_hash,
      );
      return {
        user: {
          id: row.user_id,
          username: row.username,
          hospital: row.hospital,
          persona: row.persona,
        },
        csrf: row.csrf,
      };
    },
    logout(token) {
      const session = this.session(token);
      db.prepare("DELETE FROM sessions WHERE token_hash=?").run(digest(token));
      if (session) audit("logout", session.user.id);
    },
    read(user) {
      const row = db
        .prepare("SELECT revision,envelope FROM records WHERE user_id=?")
        .get(user.id);
      audit("records_read", user.id);
      return row
        ? { revision: row.revision, data: decrypt(row.envelope, user.id) }
        : { revision: 0, data: emptyState() };
    },
    write(user, data, expectedRevision) {
      db.exec("BEGIN IMMEDIATE");
      try {
        const row = db
            .prepare("SELECT revision FROM records WHERE user_id=?")
            .get(user.id),
          revision = row?.revision ?? 0;
        if (revision !== expectedRevision) {
          db.exec("ROLLBACK");
          return null;
        }
        db.prepare(
          "INSERT INTO records VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET revision=excluded.revision,envelope=excluded.envelope",
        ).run(user.id, revision + 1, encrypt(data, user.id));
        audit("records_updated", user.id);
        db.exec("COMMIT");
        return revision + 1;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
    async changePassword(user, current, next) {
      if (!validPassword(next)) return false;
      const u = db.prepare("SELECT * FROM users WHERE id=?").get(user.id);
      if (!(await checkPassword(u, current))) return false;
      const { salt, hash } = await passwordHash(next);
      db.prepare("UPDATE users SET salt=?,password_hash=? WHERE id=?").run(
        salt,
        hash,
        user.id,
      );
      db.prepare("DELETE FROM sessions WHERE user_id=?").run(user.id);
      audit("password_changed", user.id);
      return true;
    },
    async resetPassword(username, next) {
      if (!validPassword(next)) return false;
      const user = db
        .prepare("SELECT id FROM users WHERE username=?")
        .get(username);
      if (!user) return false;
      const { salt, hash } = await passwordHash(next);
      db.prepare("UPDATE users SET salt=?,password_hash=? WHERE id=?").run(
        salt,
        hash,
        user.id,
      );
      db.prepare("DELETE FROM sessions WHERE user_id=?").run(user.id);
      audit("password_reset_by_operator", user.id);
      return true;
    },
    close() {
      db.close();
    },
  };
}
