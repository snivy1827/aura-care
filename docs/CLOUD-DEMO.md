# Public synthetic account deployment

Public URL: **https://aura-care-judges.pages.dev/**. Deployed and API-tested on 2026-11-28. This is an ordinary public website owned by the repository operator, independent of ChatGPT/Sites.

## Judge walkthrough

1. Open **Data & privacy** (管理資料與登入). Choose a fictional hospital/persona, acknowledge synthetic content, and create your own account.
2. Copy the generated username and 64-character access key. The key is shown once in page memory, with no email or personal password. Use **Fill sign-in form below**, acknowledge that guest data is not uploaded, and sign in.
3. Your account starts with 14 fictional check-ins and 56 synthetic measurement examples. Add a night-shift check-in or a built-in synthetic measurement. Confirm the saved status.
4. Make an encrypted scoped backup using a 12+ character backup passphrase. Keep both the file and passphrase. The backup passphrase and account access key are different things.
5. Preview deletion, clear some records, and restore the backup using preview + merge/replace. One-page undo is also available.
6. Sign out and sign in using the same account/key. Server records return. Another account, including one at the same hospital, has its own records.

No shared public password. No email or password-reset service. A lost key cannot be recovered; create another synthetic account. Account-bound backups are intended for their original account. Accounts expire 30 days after creation; expiry blocks access and expired rows are purged on later account creation. Provider backups and downloaded files have separate lifecycles, so expiry is not a claim that every copy is erased at precisely day 30.

## Deployed architecture and boundaries

- Cloudflare Pages advanced-mode `_worker.js` + a new D1 database named `aura-care-judges-db`, bound as `CARE_DB`. No existing office/monitor database is used.
- Same-origin frontend/API. Default canonical origin is `https://aura-care-judges.pages.dev`; other hosts/preview URLs fail API origin checks unless deliberately configured as separate environments.
- Random 256-bit access keys; SHA-256 verifiers stored server-side. These are machine-generated high-entropy secrets, not user-chosen passwords. The separate Node password server still uses scrypt.
- Opaque sessions stored as hashes; Secure, HttpOnly, SameSite=Strict, `__Host-` cookies; CSRF and Origin checks on writes; account-scoped SQL; atomic expected-revision checks. A stale writer gets 409 instead of overwriting another tab.
- Session idle expiry is 15 minutes since server activity, with an eight-hour absolute lifetime. The UI also signs out after 15 minutes idle. Failed saves remain explicit; do not rely on an idle open page as a backup.
- Browser and server both validate synthetic-only uploads. Captured/imported measurements are rejected. Measurement result/context pairs must match built-in fixtures, not merely claim `source: simulated`. Free-text check-in notes are limited to the built-in examples. This is a controlled demo, not a guarantee that a malicious person cannot encode private information in permitted fields.
- Camera/microphone are disabled in this deployment. No raw video or interval arrays are persisted. Resource search/classification stays in-browser. The app does not log submitted credentials or record payloads; Cloudflare still receives ordinary connection metadata.
- D1-managed encryption at rest and encrypted transit are platform protections, **not application-level/end-to-end encryption**. Project administrators can inspect synthetic database contents. Downloaded encrypted backups use the existing browser AES-GCM/PBKDF2 flow. [D1 data security](https://developers.cloudflare.com/d1/reference/data-security/).
- Persistent database rate limits: 10 creations/IP/10-minute window; 30 login attempts/IP/window; 15 attempts/username/window. Capacity is capped at 2,000 unexpired accounts, 300 records of each kind/account and 256 KiB/request. This limits the demo; it is not a full anti-abuse system.
- Free hosting quotas are shared across the Cloudflare account. No paid upgrade was enabled. A quota/service failure can interrupt the demo. Invalid/HTML API fallbacks are rejected and cannot count as a successful save.
- No hospital SSO/MFA, real staff/roster/database integration, clinical validation or independent security assessment. Do not use this public environment for real employee health data.

## Rebuild and deploy

```sh
npm ci
npm run check
npm run build:cloud
```

`cloud-dist/` contains only the public frontend, bundled `_worker.js`, `_routes.json` and static security headers. No `.aura-data/`, private database, backup or secret is packaged. Zip the **contents** of `cloud-dist`, then use the existing Cloudflare project → Create deployment → Production → upload ZIP → Save and Deploy. The database binding persists between deployments. Dashboard Direct Upload supports a compiled `_worker.js`, not an uncompiled `functions/` directory. [Cloudflare documentation](https://developers.cloudflare.com/pages/get-started/direct-upload/).

For a fresh deployment: create a separate D1 database, apply `cloud/schema.sql`, bind it as `CARE_DB`, and configure `PUBLIC_ORIGIN` if using a different canonical URL. Apply these settings before deploying. The schema uses separate `demo_*` tables; do not point it at an unrelated production database.

GitHub Actions still publishes the independent GitHub Pages measurement build. **Pushing GitHub does not automatically update this Direct Upload Cloudflare deployment.** Rebuild/re-upload it after source changes. An authenticated operator may alternatively use `wrangler pages deploy cloud-dist --project-name aura-care-judges`; no Cloudflare API token is committed to the repo or browser.

## Verification evidence

`node scripts/smoke-cloud.mjs` creates disposable synthetic accounts and keeps credentials/tokens in memory. It passed against the public HTTPS origin: secure cookies; initial 14 check-ins + 56 measurements; save; stale-revision 409; encrypted backup/decryption; clear; restore; logout invalidation; re-login persistence; same-hospital account isolation; foreign-hospital write rejection; captured-measurement rejection. A changed check-in returned after re-login with 15 check-ins, 56 measurements and revision 3.

On 2026-11-29 (Asia/Taipei), the user's existing Chrome also completed account creation, generated-key form fill, sign-in, a built-in fictional night-shift check-in save, a full browser reload with the saved day's check-in retained, and confirmed sign-out. The browser password-saving prompt was dismissed. The demo was left signed out on its public account page. Full browser file-picker download/restore and a real-time 15-minute endurance test are not claimed; backup crypto and restore were exercised by automated API integration checks. Run the smoke script deliberately: it creates test accounts and consumes the above rate limits.
