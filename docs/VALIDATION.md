# Verification — 2026-11-28

Prototype verification only; not clinical, regulatory, independent product or security validation.

## Automated

`npm run check`: TypeScript plus **56 Node tests**. Existing coverage includes routing, abstention, safety-language counterexamples, scoped records, storage failures, dates, independent aggregate fixtures and directory/provider validation. New measurement coverage includes PVT statistics/eligibility; known-frequency optical fixtures at 48, 72, 120 and 165bpm without normal-range clipping; rejection of flat/noisy/dark/moving/short/unstable signals and frame gaps; RMSSD/sample SDNN; no adjacency bridging over artifacts; RR import provenance/timezone/schema checks; five-minute and comparable-duration rules; ECG/PPG separation; daily deduplication; paired timing; personal baseline exclusions; synthetic provenance; and migration of previous browser data.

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

No real staff study, hospital connector, clinical validation, encrypted health storage or authenticated roles. Same-browser users can read local data. Custom reflection has no diagnostic threshold. Model weaknesses include negation, unfamiliar wording and mixed needs. Keyword rules can miss emergencies. Aggregate fixtures are independent of entered records; suppression does not defend repeated-query inference. Host/Google Fonts may see ordinary connection metadata. Demo slots do not represent availability.
