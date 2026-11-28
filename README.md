# AURA Care

**Care for the people who care.**

A bilingual hospital employee wellbeing prototype connecting private self-reflection to hospital-specific support, with explainable on-device AI.

**STEM2Connect AI Hackathon 2026 · Healthcare · Solo adaptation of our team's NASA AURA-Space project.**

[繁體中文](README.zh-TW.md) · [Submission draft](docs/SUBMISSION.md) · [Demo script](docs/DEMO-SCRIPT.md) · [Methods & validation](docs/VALIDATION.md)

## Try it

Public demo: **https://snivy1827.github.io/aura-care/**

No account, API key or ChatGPT access required. Switch English / Traditional Chinese in the header. The **Judge’s tour** explains four demonstration steps.

1. Select Qingchuan Medical Center and Shift nurse. Open **Daily check-in → Night-shift example**, confirm browser-local storage, then save.
2. Open **Find support**. Search `I cannot sleep after night shifts`. Inspect the topic, text clues, hospital source and access conditions.
3. Save a **simulated booking**. Return home, then switch hospitals to see different resources and separate records.
4. In **Hospital insights**, choose **Administration + Night shift** to demonstrate small-group suppression.
5. Export, clear or reload examples in **Data & privacy**.

**All institutions, services, slots and initial records are fictional. No real appointment, referral or emergency monitoring takes place. Use fictional inputs only.**

## The problem and the product

A hospital employee may notice exhaustion or difficulty sleeping, yet not know which support service exists, how to access it, or whether it requires a manager's involvement. A generic wellbeing score does not answer those questions.

AURA Care connects **notice → choose → reach support**: a short check-in, a readable personal pattern, and the selected hospital's source-labelled support resources. A separate hospital view illustrates conversations about working conditions without reading personal diaries. These are product hypotheses, not validated impact claims.

## Working features

- Responsive English / Traditional Chinese interface and guided judge walkthrough.
- Five custom reflection items: mood, sleep, energy, room to recover and feeling supported.
- Local persistence, same-day updates, fourteen days of synthetic history per persona, chart data table.
- Two fictional hospitals, two demo personas and ten source-labelled support services.
- A real **multinomial Naive Bayes** model trained on **120 synthetic bilingual examples**.
- Explainable text clues, uncertainty abstention and manual topic browsing.
- Explicit safety-language rules before ML and always-accessible immediate-support information.
- Simulated booking creation, duplicate prevention and removal.
- Independent hospital aggregate fixtures; UI suppresses count, average and dimensions for groups below five.
- One-minute breathing exercise; keyboard-friendly controls, focus-managed dialogs and reduced motion.
- JSON export, clear/reset controls, tests and GitHub Pages deployment workflow.

## AI, accurately described

The model learns class-specific token likelihoods from English words and Chinese characters/bigrams. It predicts one of five **resource topics**, then orders the chosen hospital's fixture directory. It does not call an LLM, generate clinical advice or infer a condition. Everything runs in the browser: no API key, model download or query upload.

The checked-in synthetic development benchmark has **26 correct routes, 4 abstentions and 0 incorrect non-abstained routes out of 30**. Evaluation sentences do not exactly duplicate training phrases, but the same developer authored both sets. This is not independent validation or a real-world accuracy estimate. [Details](docs/VALIDATION.md).

**AI disclosure:** OpenAI Codex assisted implementation, refinement, debugging, tests and documentation. The participant is responsible for reviewing and explaining the result. No OpenAI API is integrated into the application.

## Run

Node.js **24 recommended**, 22.12+ supported, with npm:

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

No environment file or secrets required. Google Fonts has system fallbacks. No offline installation is implemented; an initial load requires hosted assets.

## Independent deployment

The included Actions workflow verifies and builds the app before deploying `dist/` to **GitHub Pages**. Enable **Settings → Pages → GitHub Actions**. Pushes to `main` publish the checked version.

For Vercel/Netlify, use `npm run build`, output `dist/`. Vite defaults to `/`; `GITHUB_PAGES=true` changes the base to `/aura-care/`. Update the base if renaming the repo. **There is no Sites or ChatGPT hosting dependency.**

## Source map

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
Check-in → browser localStorage, scoped by hospital/persona
Query → explicit safety rules → local ML topic → selected hospital resources
Simulated booking → browser localStorage
Hospital view → separate fixed synthetic aggregates → minimum-group display rule
```

## Boundaries

Custom reflection items are **not WHO-5 or a validated screening scale**; their average has no clinical cutoff. Role switches are **not authentication or authorization**. Anyone with this browser can inspect local data; this app does not encrypt it. Hospital fixtures do not derive from entered records. Minimum-group suppression is not a production anonymity guarantee and does not defend differencing attacks.

Safety keywords can miss or misread language. No person monitors the app. No staff usability study, clinical validation, hospital integration or real booking workflow has been completed. Do not use the prototype for clinical, employment or performance decisions. See [future integration design](docs/INTEGRATION.md).

## Existing work and license

Original: [RK-group-coder / NASA AURA-Space](https://github.com/snivy1827/nasa-space), baseline `272da2782f3bcc85a8c6d84da3751438c69ab0c2`, MIT. The solo participant is an original team member and has confirmed permission to adapt the team work.

This edition retains the React/TypeScript/Vite foundation, original Git history and copyright. The active astronaut, radiation/bone and unvalidated voice/rPPG stress workflows have been replaced. Original implementation remains in parent history and the source repository.

New here: employee UI, custom reflection, two fictional directories, local record/booking model, bilingual classifier, aggregate/privacy demo, data controls, tests, documentation and deployment. Credit the original team and disclose existing work on Devpost. MIT terms and original notices are retained.

## References

- [Official competition rules](https://stem2connect-online-hackathon.devpost.com/rules)
- [WHO mental health at work guidelines](https://www.who.int/publications/i/item/9789240053052) — informs attention to working conditions; does not validate this app.
