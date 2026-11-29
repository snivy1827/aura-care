# AURA Care

**Care for the people who care.**

A configurable, bilingual hospital staff wellbeing starter combining measured attention, experimental camera pulse, ECG/wearable interval import, sleep/shift relationships and explainable support navigation. Hospitals can deploy it and connect their reviewed directories and device exports.

**Hospital-owned resources. A reusable staff doorway. · STEM2Connect 2026 · Healthcare**

[繁體中文](README.zh-TW.md) · [Judge's quick start](docs/JUDGES-QUICKSTART.md) · [Devpost fields](docs/DEVPOST-FIELDS.md) · [Demo script](docs/DEMO-SCRIPT.md) · [Methods & validation](docs/VALIDATION.md)

**[Watch the 4:59 demo](https://youtu.be/7vqS6H3uCAo)** · **[Try the public app](https://aura-care-judges.pages.dev/)** · [Video chapters & captions](docs/VIDEO.md)

[![AURA Care — Signals to Support: hospital staff wellbeing](docs/media/demo-thumbnail.png)](https://youtu.be/7vqS6H3uCAo)

The video shows the running public prototype with fictional people and synthetic records: isolated accounts, measurement summaries, contextual relationships, local AI resource navigation, hospital configuration and encrypted backup/restore. English narration and on-screen captions are included.

## Try it

Public account demo: **https://aura-care-judges.pages.dev/**

Open **Data & privacy → Create my demo account**. Copy the generated username/access key, then sign in. Each judge receives isolated synthetic records (14 check-ins and 56 measurement examples), retained for a 30-day account lifetime. Test save → encrypted backup → clear → restore → sign out/in. No email, personal password or ChatGPT access is needed. [Cloud deployment and exact limits](docs/CLOUD-DEMO.md).

The public account environment accepts built-in synthetic measurements and sample text only. Camera and real-device upload are disabled there. Full experimental measurement tools remain available in the source and the separate local-data [GitHub Pages build](https://snivy1827.github.io/aura-care/).

| Environment | What to test | Storage |
| --- | --- | --- |
| [Public judge account demo](https://aura-care-judges.pages.dev/) | Synthetic measurements, relationships, AI resource navigation, save/delete/backup/restore | Isolated Cloudflare account; synthetic records only |
| [Local-data measurement build](https://snivy1827.github.io/aura-care/) | Actual experimental attention task, optional camera pulse, ECG/PPG interval processing | Memory-only guest or opt-in encrypted local vault |

Switch English / Traditional Chinese in the header. The **Judge’s tour** includes measurements and relationships. For a short account walkthrough, use the [judge's quick start](docs/JUDGES-QUICKSTART.md).

### Explore the experimental measurement build

The local-data build needs no account, API key or ChatGPT access. The following steps describe that environment.

Start with **Measurements**: run a 30-second practice, or **Try synthetic intervals** to compute interval metrics without hardware. The full attention task takes 3 minutes; optional local camera pulse takes 60 seconds. Open **Relationships & records → Separate synthetic example** to explore six relationships without pretending the examples are personal measurements. A real personal coefficient requires at least 7 paired days.

1. Select Qingchuan Medical Center and Shift nurse. Open **Daily check-in → Night-shift example**, confirm the shown storage mode, then save. Guest mode retains data only until refresh/close.
2. Open **Find support**. Search `I cannot sleep after night shifts`. Inspect the topic, text clues, hospital source and access conditions.
3. Save a **simulated booking**. Return home, then switch hospitals to see different resources and separate records.
4. In **Hospital insights**, choose **Administration + Night shift** to demonstrate small-group suppression.
5. In **Data & privacy**, manage revisions, single/date-range deletion with one-page undo, encrypted scoped backups and previewed merge/replace restore. Enable an encrypted local vault to retain data across reloads. Legacy plaintext data is detected without automatic loading/deletion.

**Institutions, services, slots and initial history are fictional. Actual measurements and user imports have separate provenance labels. Video/raw intervals are not stored or uploaded. Guest mode is memory-only; explicit local persistence is encrypted. The public account backend stores synthetic summaries with platform-managed database encryption; the separate self-hosted Node backend adds application-encrypted records. This is an unvalidated research prototype, with no real appointment, referral or emergency monitoring.**

## Real account version

The deployed Cloudflare Pages/D1 demonstration uses random 256-bit access keys, protected cookie sessions, server-side account/hospital scoping, CSRF and revision checking. It stores only synthetic records; D1 provides managed encryption at rest. It is not a hospital identity system. The separate Node 24/SQLite backend supports operator-provisioned human passwords and application-encrypted record payloads. Run `npm run build`, `npm run account:init`, `npm run account:add -- staff-demo qingchuan nurse`, then `npm start`; provisioning prompts for a hidden password. Neither backend has hospital SSO configured. [Complete self-hosted guide](docs/ACCOUNT-SERVER.md).

## The problem and the product

A hospital employee may notice exhaustion or difficulty sleeping, yet not know which support service exists, how to access it, or whether it requires a manager's involvement. A generic wellbeing score does not answer those questions.

AURA Care connects **notice a signal → understand its context → reach support**: measurements and a short check-in, inspectable personal patterns, and the selected hospital's source-labelled support resources. A separate hospital view illustrates conversations about working conditions without reading personal diaries. These are product hypotheses, not validated impact claims.

## For hospital teams

The product is a starting point for hospitals rather than a single fixed service directory. Open **For hospitals** in the app to inspect the loaded configuration, download the directory template and see the deployment path.

1. Create your own copy and choose approved hosting.
2. Edit `public/directories/hospitals.json` with reviewed service names, access conditions, sources and update dates. The app fetches and validates this configuration at startup; it is not limited to the two demonstration hospital IDs.
3. Keep stable hospital IDs so locally saved records remain correctly scoped.
4. For real integration, implement `HospitalDirectoryProvider.load()` through a hospital-owned backend. The existing JSON provider demonstrates the contract. Real identity, access control, medical records and booking remain separate work.

The current demonstration uses synthetic JSON and does not connect to a real internal database. Never put database credentials, employee data or non-public documents in the public configuration. [Integration guide](docs/INTEGRATION.md).

## Working features

- Three-minute PVT-B-inspired attention task: actual response times, median/mean, ≥355ms responses, false starts and omissions; separate 30-second practice and interruption handling.
- Optional 60-second camera pulse estimation with lighting, motion, frame coverage, spectral concentration and periodicity checks. Insufficient signal produces **no pulse number**, with no fabricated HRV or normal-range clamp.
- ECG RR / PPG interval JSON file or paste import: mean rate, RMSSD, sample SDNN, artifact rejection. HRV and PRV stay separate. Relationships require ≥5-minute records with comparable durations.
- Six contextual relationships, scatterplot + data table, ≥7 paired-day Pearson rule, same-device/shift personal baselines and explicit separation of synthetic examples.
- Responsive English / Traditional Chinese interface and guided judge walkthrough.
- Five custom reflection items: mood, sleep, energy, room to recover and feeling supported.
- Memory-only guest mode, opt-in encrypted local vault, retained check-in revisions, fourteen days of synthetic history per persona, chart data table.
- Two fictional hospitals, two demo personas and ten source-labelled support services.
- A real **multinomial Naive Bayes** model trained on **120 synthetic bilingual examples**.
- Explainable text clues, uncertainty abstention and manual topic browsing.
- Explicit safety-language rules before ML and always-accessible immediate-support information.
- Simulated booking creation, duplicate prevention and removal.
- Independent hospital aggregate fixtures; UI suppresses count, average and dimensions for groups below five.
- One-minute breathing exercise; keyboard-friendly controls, focus-managed dialogs and reduced motion.
- Scoped encrypted/plaintext backups, previewed merge/replace restore, single/type/date deletion with undo, tests and GitHub Pages deployment workflow.

## AI, accurately described

The model learns class-specific token likelihoods from English words and Chinese characters/bigrams. It predicts one of five **resource topics**, then orders the chosen hospital's fixture directory. It does not call an LLM, generate clinical advice or infer a condition. Everything runs in the browser: no API key, model download or query upload.

The checked-in synthetic development benchmark has **26 correct routes, 4 abstentions and 0 incorrect non-abstained routes out of 30**. Evaluation sentences do not exactly duplicate training phrases, but the same developer authored both sets. This is not independent validation or a real-world accuracy estimate. [Details](docs/VALIDATION.md).

**AI disclosure:** OpenAI Codex assisted implementation, refinement, debugging, tests and documentation. The participant is responsible for reviewing and explaining the result. No OpenAI API is integrated into the application.

## Run

Node.js **24**, with npm:

```sh
git clone https://github.com/snivy1827/aura-care.git
cd aura-care
npm ci
npm run dev
```

Open Vite's printed address, usually `http://localhost:5173`.

```sh
npm run check    # TypeScript + core/model tests
npm run build   # Produces dist/
npm run preview # Preview the production build
```

The static guest/vault demo needs no environment secrets. External font requests were removed; system fonts are used. The optional account server requires a private server-side data key and setup described above. No offline installation is implemented; an initial load requires hosted assets.

## Independent deployment

The included Actions workflow verifies and builds the app before deploying `dist/` to **GitHub Pages**. Enable **Settings → Pages → GitHub Actions**. Pushes to `main` publish the checked version.

For Vercel/Netlify, use `npm run build`, output `dist/`. Vite defaults to `/`; `GITHUB_PAGES=true` changes the base to `/aura-care/`. Update the base if renaming the repo. **There is no Sites or ChatGPT hosting dependency.**

## Source map

Measurement algorithms, quality rules and provenance live in `src/care/measurements.ts`; the tools are in `MeasurementPage.tsx`, relationships in `RelationshipsPage.tsx`, and signal/interval/relationship tests in `tests/measurements.test.mjs`. [Measurement methods & data contracts](docs/MEASUREMENTS.md).

Hospital onboarding is in `src/care/IntegrationPage.tsx`; `src/care/directory.ts` defines and validates the provider contract. The editable configuration is `public/directories/hospitals.json`, with provider tests in `tests/directory.test.mjs`.

| File                  | Purpose                                                       |
| --------------------- | ------------------------------------------------------------- |
| `src/App.tsx`         | Navigation, hospital/persona selection, persistence, dialogs  |
| `src/care/pages.tsx`  | Employee, resource, aggregate, privacy and methods pages      |
| `src/care/ui.tsx`     | Modal, chart, breathing, safety information                   |
| `src/care/model.ts`   | Synthetic training set, classifier, explicit safety rules     |
| `src/care/data.ts`    | Localized fictional directory and reflection items            |
| `src/care/storage.ts` | Validation, scoped updates, local storage, aggregate fixtures |
| `tests/core.test.mjs` | Development benchmark and core behavior tests                 |

```text
Check-in / measurement → memory-only guest OR encrypted local vault
Public synthetic account → authenticated API → owner-bound D1 records (managed encryption)
Self-hosted Node account → authenticated API → application-encrypted records
Query → explicit safety rules → local ML topic → selected hospital resources
Simulated booking → selected storage mode; no real appointment
Hospital view → separate fixed synthetic aggregates → minimum-group display rule
```

## Boundaries

Custom reflection items are **not WHO-5 or a validated screening scale**; their average has no clinical cutoff. Guest role switches are not authorization. Vault encryption protects stored ciphertext, while unlocked data remains exposed to device/XSS compromise. The self-hosted server binds account ownership, but lacks hospital SSO/MFA and independent security validation. Hospital fixtures do not derive from entered records. Minimum-group suppression is not a production anonymity guarantee and does not defend differencing attacks.

Safety keywords can miss or misread language. No person monitors the app. No staff usability study, clinical validation, live hospital-system integration or real booking workflow has been completed. Do not use the prototype for clinical, employment or performance decisions. See the [hospital integration guide](docs/INTEGRATION.md).

## License and attribution

MIT. Copyright (c) 2026 RK-group-coder. The existing foundation is used with permission; original notices and Git history are retained. See [LICENSE](LICENSE).

Competition-specific existing-work disclosure is in [the submission draft](docs/SUBMISSION.md). Product documentation focuses on the portal and hospital integration path.

## References

- [Official competition rules](https://stem2connect-online-hackathon.devpost.com/rules)
- [WHO mental health at work guidelines](https://www.who.int/publications/i/item/9789240053052) — informs attention to working conditions; does not validate this app.
