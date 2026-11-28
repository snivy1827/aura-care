# Verification — 2026-11-28

Prototype verification only; not clinical, regulatory, independent product or security validation.

## Automated

`npm run check`: TypeScript plus **86 Node tests**, including nested account API tests. Coverage includes routing, abstention, safety language, scoped records, storage failures, dates, independent aggregates, directory validation, PVT statistics/eligibility, optical frequency/noise fixtures, interval metrics/artifacts, import schema, ECG/PPG and duration separation, relationship eligibility, baselines and migration. Lifecycle/account coverage checks revisions, scoped/type/range deletion, merge/replace/undo, owner/scope validation, encrypted backup round trips, wrong passphrases, ciphertext tampering, fresh nonces, field minimization, unauthenticated access, forged hosts/origins/CSRF, same-hospital and cross-hospital ownership, encrypted Node database payloads, hashed sessions/passwords, stale revision rejection, password changes/operator resets, session expiry and rate limits. Cloud tests add isolated synthetic account issuance, high-entropy key verifiers, fixture-only writes, account expiry and persistent rate limits. API response tests ensure HTML fallbacks and malformed JSON cannot report save success.

All waveform/interval tests use synthetic mathematical fixtures. Passing them demonstrates expected calculations on those inputs, **not real camera accuracy, clinical validity or independent reference-software agreement**. TypeScript, oxlint (zero warnings) and the Pages production build also passed.

Local production build and TypeScript checks passed with Node 24.22.3 and the available pnpm runtime. GitHub Actions verifies the npm installation/check/build path; inspect the Actions run for the exact commit and remote outcome.

## Model development benchmark

120 synthetic training examples, 24 per topic, Chinese and English. Multinomial Naive Bayes; smoothing 0.6; English words and Chinese character/bigram features. Uncertainty settings are heuristic, not calibrated probabilities.

30 development queries, six per topic, without exact training duplicates. Both sets were authored by the same developer. They are not representative real inputs or independent validation.

| Outcome                                   | Count |
| ----------------------------------------- | ----: |
| Correct topic                             |    26 |
| Abstained / general                       |     4 |
| Incorrect non-abstained route in this set |     0 |
| Total                                     |    30 |

Exact routing: 86.7% on this synthetic development set. Retained abstentions:

- I need advice about shift work and insomnia
- Can I adjust my work hours when returning to work
- My supervisor bullies and excludes me
- How can I report workplace harassment

These cases were not tuned away after this benchmark. No clinical accuracy, sensitivity, emergency coverage or general language-understanding conclusion follows.

## Browser checks

- Chinese example→acknowledgment→save: 2.2/5, preserved after reload.
- Sleep query→topic/text clues/source→simulated booking.
- Hospital switch changes the directory.
- Administration + night shift hides small-group statistics.
- English interface and explicit safety-language prompt.
- 1440×1000 desktop and 390×844 mobile: navigation and check-in, no horizontal document overflow.
- No browser console errors during checked flows.
- Hospital onboarding renders in both languages under the production Pages base; `JSON CONFIG` confirms the versioned directory was loaded, and the template link points to that deployed configuration path.

## Measurement browser verification

- The 30-second practice completed with 8 automated responses, saved after reload, and was excluded from baselines/correlations.
- The full 180-second task completed with 53 automated keyboard responses and persisted as eligible; no clinical interpretation was generated. Its 320.3ms median is a **QA automation artifact**, not a person's reading or timing-accuracy benchmark.
- Cancellation produced no saved result. Measurement context and other measurement controls were disabled during the task.
- Synthetic interval trial produced ECG HRV summaries with a visible synthetic label. Pasted synthetic PPG JSON returned RMSSD 20.0ms and stayed outside personal analysis; malformed JSON displayed a validation error.
- Personal relationship view correctly stayed insufficient; the separate 14-day example produced charts and accessible paired tables. Its coefficients are generated demonstrations, not research findings.
- Hospital switching showed no other-hospital measurement records. Returning restored the original scoped records.
- New measurement/relationship pages and mobile navigation were checked at 390×844 without horizontal document overflow. Console contained no errors/warnings in checked flows.
- Camera permission was **not granted** and no human video or live pulse was captured during QA. Camera acquisition, sensor accuracy and behavior across physical devices still need manual testing. File-chooser/download round-trip automation timed out in the embedded browser; the working JSON paste/direct synthetic path was verified instead. Do not claim the download or file-chooser round trip was browser-verified.

## Known limits

No real staff study, hospital connector, clinical validation, hospital SSO/MFA or independent security review. GitHub Pages runs guest/vault modes; Cloudflare Pages/D1 now runs isolated synthetic judge accounts. The separate Node password backend requires self-hosting. Unlocked data remains exposed to XSS/device compromise; operators can read Cloudflare synthetic data and control Node record-encryption keys. Guest persona switches are not authorization. Custom reflection has no diagnostic threshold. Model/keyword weaknesses and aggregate differencing risks remain. External fonts were removed, while the host still sees ordinary connection metadata. Demo slots are not real availability. See [cloud demo evidence](CLOUD-DEMO.md) and [self-hosted boundaries](ACCOUNT-SERVER.md).

## Public HTTPS deployment verification

The Cloudflare Pages/D1 account demo was deployed and tested at https://aura-care-judges.pages.dev/ on 2026-11-28. `scripts/smoke-cloud.mjs` passed issuance/login, secure cookie flags, 14 seeded check-ins + 56 synthetic measurements, saving, revision 409, encrypted backup/decryption, clear, restore, logout invalidation, persistence after re-login, same-hospital account isolation, cross-hospital write rejection and rejection of captured measurements. Restored account: 15 check-ins, 56 measurements, revision 3. No real person or health dataset was used; credentials stayed in test memory.

On 2026-11-29 (Asia/Taipei), the user's existing Chrome completed public account creation, generated-key form fill, sign-in, built-in fictional night-shift check-in save, full-page reload with today's saved check-in retained, and confirmed sign-out. The password-saving prompt was dismissed and the browser was left signed out. This browser test does not claim a complete downloaded-file picker restore or a real-time session endurance study. The live API tests exercise backup/restoration and persistence separately.

A later recording session on the same date used OBS Studio's isolated browser source against the public HTTPS app. It completed separate account creation/sign-in; saving all four built-in synthetic measurement types; the personal insufficient-data state and separate synthetic scatterplots/paired table; the sleep-support query and simulated booking; hospital directory configuration and small-group suppression; a fictional check-in save; single-booking deletion with preview and undo; and a passphrase-encrypted JSON download. The downloaded file was selected through the native file picker, decrypted in the app, previewed in merge and replace modes, and restored with replace. Reload account data then read the restored server records. This completes a downloaded-file round trip in the OBS embedded browser; the earlier embedded-browser automation limitation above remains an accurate account of that earlier test. No camera/microphone capture, real employee data, clinical outcome or security certification is implied. Raw credential-display footage stays local and was excluded from editing uploads.

## Data lifecycle and account browser verification

Additional vault-write tests cover stale ciphertext rejection, simultaneous cooperating writers, unsupported-lock failure and prevention of stale resurrection after deletion. The browser's guarded vault delete/undo/lock path also completed with no storage alert or console warning. This is not an independent adversarial security audit.

- A new loopback account deployment began in memory-only guest mode. Single-record deletion showed a one-record scope preview; delete reduced 14 synthetic check-ins to 13, undo restored 14.
- Real sign-in loaded an empty account without uploading the 14 guest entries. The UI locked hospital/persona selectors to server identity.
- A fictional check-in saved through the API, an edit retained one revision, and reload retained the account/current/revision. Signing out and signing in to another account at the same hospital showed zero check-ins/revisions.
- Pasted scoped backup showed a 0→1 preview and restored only after confirmation. An encrypted local vault retained it across reload; locking hid records, the wrong passphrase failed, and the correct passphrase restored the entry.
- Browser console showed no errors/warnings in these checked flows. No real employee account or health data was used. Timer expiry is covered on the server through a controlled clock; this is not a real-time 15-minute browser endurance test. Cryptographic backup export/decrypt is tested directly; file chooser/download round-trip limitations remain as noted above.
- The Last 7 days preset populated the actual date filter: preview selected 6 synthetic entries, deletion changed 14→8, and undo restored 14. The new account/data management layout was inspected at 390×844 without horizontal document overflow.
