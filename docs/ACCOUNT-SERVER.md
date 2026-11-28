# Self-hosted account server and data lifecycle

For the **already deployed synthetic judge accounts**, use [the Cloudflare demo](https://aura-care-judges.pages.dev/) and [CLOUD-DEMO.md](CLOUD-DEMO.md). This document describes the separate Node/SQLite password server; its password hashing and application-encryption details do not describe the Cloudflare demo's random-key authentication and D1-managed encryption.

This repository now includes a **working password-authenticated backend**, not a frontend-only sign-in mock. The public GitHub Pages site remains an independent static demo with guest mode and an encrypted local vault. It does not host this account server. Hospital SSO, medical systems and staff identities have **not** been connected. Use fictional data until institutional review and deployment approval.

## Run the account version

Use **Node.js 24** with npm. No external auth account, API key or paid service is required for local operation.

```sh
npm ci
npm run build
npm run account:init
npm run account:add -- staff-demo qingchuan nurse
npm start
```

Run `account:add` in an interactive terminal. It asks for a new 15–128 character password twice without echoing it; do not put passwords on command lines or in the repo. There are **no default credentials, public registration or seeded accounts**. The account server defaults to `http://127.0.0.1:8788`, listening on loopback only. Open that URL and go to **Data & privacy** to sign in. The header hospital/persona becomes server-bound; guest data is not uploaded or merged automatically.

`nurse` and `admin` are demonstration **employee personas**, not security roles. `admin` means an administrative colleague and grants no administrator access. Every account can read/write only its own records. Account provisioning remains an operator CLI action.

The GitHub Pages build uses `GITHUB_PAGES=true` for `/aura-care/`. For a standard self-hosted installation, build with that variable unset. The server also recognizes the `/aura-care/` prefix for local inspection, but a production installation should use one canonical root/origin.

## Configuration

| Environment     | Default                                     | Purpose                                                      |
| --------------- | ------------------------------------------- | ------------------------------------------------------------ |
| `PORT`          | `8788`                                      | Internal HTTP listener port                                  |
| `AURA_HOST`     | `127.0.0.1`                                 | Bind address; keep loopback behind a same-host reverse proxy |
| `AURA_ORIGIN`   | `http://127.0.0.1:8788`                     | Exact browser-facing origin, without trailing slash/path     |
| `AURA_DATA_DIR` | `.aura-data`                                | Private SQLite directory, outside `dist/`                    |
| `AURA_KEY_FILE` | `.aura-data/data-key` for local development | Binary 32-byte record-encryption key                         |

For HTTPS installations, `AURA_KEY_FILE` must be explicitly configured **outside** `AURA_DATA_DIR`; startup rejects a key inside that directory. Non-loopback binding requires an HTTPS public origin. A hospital deployment needs a trusted TLS reverse proxy preserving the configured Host header; the app does not terminate TLS itself or trust arbitrary forwarded headers. Keep its internal port private. Host and mutating-request Origin checks must match the canonical origin.

Initialize with the intended data/key environment configured. `account:init` creates a random key only when one does not exist. It never replaces an existing key. Default co-location of the development key/database is for local fictional demonstrations: copying that entire directory copies both, defeating that separation. In production use a hospital-managed secret volume, service identity and access policy. POSIX file modes alone are not a Windows ACL policy; configure restrictive OS permissions. Record encryption does not conceal data from an operator who controls both server and key.

Never commit data files, secret keys, credentials or exports. `.aura-data/`, SQLite files and generated backups are ignored, but `.gitignore` cannot protect an arbitrary external key path. `dist/` contains only public assets. Static file serving cannot access the private database/key directory.

## Accounts and credential recovery

```sh
# Existing account: resets password without changing account ID or record ownership.
# Also revokes all of its sessions. Password is entered interactively, hidden.
node server/manage.mjs reset-password staff-demo
```

A signed-in user can change their password through the UI by supplying the current password. A successful change revokes all sessions and signs out. There is no email recovery or MFA in this release. Operators must verify identity under hospital policy before resetting an account; possession of the CLI/filesystem is administrative power, not an in-app authorization mechanism.

## Implemented security boundaries

- **Identity and ownership:** random account IDs; server-side ownership checks on every records read/write; hospital/persona assigned by the operator, not a client dropdown. Query parameters cannot select a different owner.
- **Passwords:** salted scrypt (`N=32768, r=8, p=3`); no plaintext password persistence. Unknown usernames use the same expensive operation. Login/password attempts are rate limited; no public account creation.
- **Sessions:** 256-bit opaque random tokens, hashes stored server-side; HttpOnly + SameSite=Strict cookies, Secure + `__Host-` on HTTPS. Fifteen-minute server idle limit, eight-hour absolute limit, at most five sessions per account. Logout revokes the session. The UI also signs out/clears memory after fifteen minutes idle; export failed saves promptly because unsaved page memory is cleared.
- **CSRF/origin:** same-origin API only, strict Origin and CSRF token checks for writes. Cookie authentication is not exposed through localStorage. No permissive CORS.
- **Health content:** AES-256-GCM record payloads with random nonces and owner-bound associated data. Account metadata, revisions and redacted audit metadata are not all encrypted. Encryption is not end-to-end: the authorized server can decrypt records.
- **Concurrent changes:** revision-checked writes reject stale updates with HTTP 409. The client stops overwriting after a conflict and retains its unsynced copy in memory for export. It does not silently merge another tab's changes.
- **Input minimization:** schema/body limits; only declared summary/context fields persist. Raw video/interval arrays and arbitrary extra fields are not accepted into normalized records.
- **Browser hardening:** production CSP, no external font request, no third-party analytics; no-store on account responses; referrer restriction, anti-framing/security headers and limited device permissions on the account server. The static Pages build can set CSP/referrer through document metadata, but cannot supply all the server's HTTP headers.
- **Audit:** account/session/record event types, actor ID and time, without recording health answers or passwords. This is a basic operational log, not a tamper-proof/compliance-certified audit system.

This is a small single-process prototype, not a completed hospital security program. Independently review code/dependencies, MFA/SSO, credential lifecycle, operator access, key rotation, disaster recovery, service monitoring, abuse/load limits and incident response before real use. The in-memory limiter is not a distributed protection mechanism. SQLite APIs in Node 24 still require version-aware operational review.

## Three storage modes

1. **Guest:** page memory only. Refresh/close discards it; the interface says so. Initial synthetic examples are separate from personal measurements.
2. **Encrypted local vault:** explicit 12–256 character passphrase, PBKDF2-SHA256 600000 iterations, AES-GCM. Only ciphertext/salt/nonce persist; the derived key stays non-extractable in app memory. Reload, leaving the tab or five minutes idle locks it. A forgotten passphrase cannot be recovered. Unlocked data remains vulnerable to XSS, malicious extensions or device compromise. Do not call this a substitute for hospital accounts.
3. **Account:** the self-hosted server saves encrypted record payloads to its private SQLite database. The public Pages deployment advertises `backend:false`, so it never displays a fake account-login form.

Old plaintext localStorage is detected but **not automatically loaded, uploaded, migrated or deleted**. The user can load it into guest memory, make an encrypted backup or vault, then explicitly remove the old plaintext copy. Creating a vault does not silently delete another copy.

Vault writes use the browser's Web Locks API plus ciphertext-version checks. Another tab's newer file is not silently overwritten, including by a stale writer after deletion. Browsers without Web Locks refuse vault writes; encrypted export remains available. On a write conflict, export the current memory copy before reloading. If locking cannot save, an encrypted recovery copy may survive in that page's memory; decrypting a conflicted copy opens it in memory-only mode so it can be exported without replacing the other tab's file. Closing/reloading loses that unsaved recovery copy. These are cooperative app locks, not protection from malicious code with origin access.

## History, deletion and backups

- Same-day check-in edits retain changed old versions; charts use the current entry only. A revision can be copied back into the current day record, preserving the displaced version.
- Single-record, date-range/type and current-scope deletion show a preview/confirmation. Deleting a current check-in also removes its same-day historical versions. Other hospitals/personas are unaffected.
- One undo snapshot exists only in this page's memory. Navigation, locking or sign-out removes it. It is not a server trash service or indefinite recovery promise.
- Default backup export is passphrase-encrypted and scoped to the selected hospital/persona. Plaintext export needs explicit acknowledgment. Account exports carry owner metadata; mismatched owners are rejected during account restore.
- Restore supports encrypted/plaintext v2 and legacy exports. It validates before preview and offers merge/replace. Merge is idempotent, keeps current same-day entries and archives distinct incoming revisions. Replace affects only the selected scope. Nothing is automatically uploaded during sign-in.
- Deleting live records does not delete downloaded files, operator backups, database journals or legally retained records. Agree retention/deletion/restore procedures before a pilot; do not promise forensic erasure. Protect backups and encryption keys separately, and verify restoration. Losing the server key loses encrypted records.

## Hospital integration path

The directory and interval-export contracts already work. The new account backend demonstrates identity-bound storage and a boundary where a hospital can later add approved adapters. A real SSO adapter needs the hospital's identity provider, verified identity/tenant mapping and account lifecycle. No OIDC/SAML configuration or medical/roster connector is included or active. Do not simply trust an employee ID or token posted by the frontend.

Hospital managers do not receive individual records through this app. The existing hospital insights screen still uses **independent synthetic fixtures**. Real aggregates need a separate reviewed pipeline that addresses small groups, repeated queries, reidentification and authorized access. No employer monitoring, individual performance or fitness decisions are implemented.

Relevant primary references: [OWASP password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), [session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), [authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html), [Taiwan Personal Data Protection Act](https://law.moj.gov.tw/LawClass/LawAll.aspx?PCode=I0050021). These inform the design; implementation is not a claim of certification or legal compliance.
