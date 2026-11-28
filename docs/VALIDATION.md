# Verification — 2026-11-28

Prototype verification only; not clinical, regulatory, independent product or security validation.

## Automated

`npm run check`: TypeScript plus 35 Node tests. Coverage: development-set separation, routing, abstention, explicit safety-language counterexamples, bilingual tokenization, synthetic record validity, same-day updates, hospital/persona scoping, corrupt structures, transparent averages, aggregate suppression, independence from personal inputs, local dates, explicit reporting of browser storage failures, directory schema validation, custom hospital IDs, duplicate IDs, invalid dates, missing sources and failed/malformed JSON requests.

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

## Known limits

No real staff study, hospital connector, clinical validation, encrypted health storage or authenticated roles. Same-browser users can read local data. Custom reflection has no diagnostic threshold. Model weaknesses include negation, unfamiliar wording and mixed needs. Keyword rules can miss emergencies. Aggregate fixtures are independent of entered records; suppression does not defend repeated-query inference. Host/Google Fonts may see ordinary connection metadata. Demo slots do not represent availability.
