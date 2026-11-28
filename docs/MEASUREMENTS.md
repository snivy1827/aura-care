# Measurements and relationships

Implemented research prototype, 2026-11-28. Not a validated medical device, mental illness classifier or fitness-for-duty system.

## What runs now

| Tool            | Input                                                                      | Output                                                                                            | Analysis eligibility                                              |
| --------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Attention       | Real keyboard/touch/pointer response timestamps                            | Response median/mean, ≥355ms count, false starts, omissions                                       | Full 3 minutes, ≥20 valid responses, uninterrupted                |
| Camera pulse    | Explicitly enabled local camera, manually aligned forehead ROI, 60 seconds | Experimental pulse estimate, observed FPS, spectral concentration, periodicity and failure reason | Coverage/light/motion/periodicity checks pass; otherwise no BPM   |
| Interval import | Device-exported ECG RR or PPG pulse intervals in milliseconds              | Mean rate, RMSSD, sample SDNN, accepted/rejected count                                            | ≥5 minutes, ≥60 valid intervals, ≥50 adjacent pairs, ≤5% rejected |

Raw video is never recorded or uploaded. Raw interval arrays are processed in memory and are not persisted. Summaries/response times use the selected storage mode: guest memory, an encrypted local vault, or the separately self-hosted account backend after sign-in. Export/deletion are scoped; guest persona switches are a demonstration, while backend account ownership is enforced server-side. See [storage, accounts and encryption boundaries](ACCOUNT-SERVER.md).

### Attention protocol

The task references [Basner et al. (2011), PVT-B](https://www.med.upenn.edu/uep/assets/user-content/documents/Basner2011-ValidityandsensitivityofabriefPVT.pdf): 3 minutes, random 1–4 second intervals and a 355ms lapse reference. The app records responses from 100 to 10000ms, counts <100ms and responses before the signal as false starts, and implements a 10-second no-response timeout as an omission. Lapses count valid responses ≥355ms; omissions are shown separately. An unfinished trial at the time limit is not assigned a fabricated response. A 30-second practice is always excluded from baselines/relationships. Leaving the tab/window discards an unfinished test.

This is an implementation inspired by that protocol, **not the validated research instrument**. Timer/input/display latency, dropped frames and uncontrolled conditions remain limitations. Compare the same device/input method. The study threshold is not a disease or employee-eligibility threshold.

### Camera algorithm and quality

The preview and sampled ROI both use x=36–64%, y=20–32% of the video. Align the forehead manually; there is no face/identity/skin classifier. Frames are downsampled to 64×32. Mean green intensity forms the signal; per-pixel normalized RGB changes estimate movement.

Checks: ≥45 seconds usable coverage from the 60-second capture, 15–120 observed FPS, no frame gap >250ms, mean brightness 35–225/255 and mean frame movement ≤0.08. The algorithm resamples at 30Hz, linearly detrends and applies a Hann-window frequency search over 40–180bpm. A usable estimate needs ≥0.45 spectral concentration within ±3bpm, ≥0.55 normalized autocorrelation at its period, and half-window peak agreement within 6bpm. Edge peaks are rejected. These are prototype engineering thresholds, not clinically calibrated quality cutoffs.

No normal-range clamp or fallback BPM/HRV is used. Periodic lighting or motion can still mimic pulse, even with passing quality. Camera pulse is an **experimental estimate**; no accuracy claim is supported until comparison against synchronized ground truth across devices, lighting and skin tones. The camera does not produce beat intervals or HRV.

### Interval contract

**Measurements → Import interval JSON** accepts a local file ≤250KB; **Paste device-exported JSON** accepts the same schema. **Try synthetic intervals** runs the pipeline immediately with explicit synthetic provenance. The downloadable template is synthetic too.

```json
{
  "version": 1,
  "method": "ECG",
  "device": "Hospital device and protocol label",
  "measuredAt": "2026-11-28T09:00:00+08:00",
  "simulated": false,
  "intervalsMs": [800, 810, 805],
  "artifactIndices": []
}
```

The three intervals above illustrate the shape only; a valid file needs 60–10000 finite positive intervals. `measuredAt` is the recording end time; include the timezone. No future recordings >5 minutes ahead are accepted. `device` identifies the measurement protocol as well as the hardware. ECG is labelled HRV; PPG is labelled PRV. Provenance is supplied by the user, not independently verified. Mark synthetic or test exports `simulated: true`. Historical imports use the form's **measurement-time context**, not today's sleep/shift context.

Values outside 300–2000ms and supplied zero-based `artifactIndices` are rejected. The app does not identify normal sinus beats, ectopy or all artifacts; the exporter must supply an appropriately reviewed interval series. RMSSD uses only consecutive accepted pairs, without bridging rejected samples. SDNN uses sample standard deviation (`n-1`). Mean rate is `60000 / mean(accepted intervals)`; it is not the mean of instantaneous rate values.

Basic summaries require ≥60 accepted intervals, ≥60 seconds of original recording duration, ≤5% rejected and ≥50 accepted adjacent pairs. Shorter-than-five-minute summaries remain exploratory and cannot enter relationships or baselines. No LF/HF or disease scores are generated. Measurements should use consistent posture, rest, timing and recording length. [2026 HRV rigor/reproducibility guidance](https://journals.physiology.org/doi/full/10.1152/ajpheart.00041.2026) supports standardized steady recordings; prototype thresholds do not replace expert artifact review.

## Six relationship views

1. Self-reported sleep hours × measured median attention response.
2. Hours into the shift × measured median attention response.
3. Caffeine amount in the past 6h × measured resting pulse.
4. Sleep hours × ECG HRV RMSSD.
5. Sleep hours × PPG PRV RMSSD.
6. Camera pulse × attention response within 30 minutes, on the same local date and shift.

The first five use the context attached to each measurement. Context is self-report, clearly distinguished from sensors. Context data are optional; missing values do not become zero. Only resting and eligible records enter analysis. Devices are filtered separately; ECG/PPG are never pooled. Interval durations must be within 5 seconds of the latest eligible recording for that method. Daily latest eligible records prevent repeated tests on one day from inflating sample size. Pulse/attention pairing uses the nearest eligible pulse.

Pearson r is displayed only after **7 paired days** and variation in both variables. This minimum is a conservative UI guard, not a power calculation, significance test or validation. Small samples, selection, multiple comparisons, circadian phase, shifts, medication, illness, breathing and measurement errors can create misleading relationships. No causal, medical or work-performance inference is made.

Personal baseline: median of up to 14 prior eligible days, minimum 3, same device and shift; today, practice and synthetic records are excluded. Intervals additionally require the same ECG/PPG method and duration ±5 seconds. Differences are descriptive and have no abnormality classification.

The separate 14-day synthetic relationship example is intentionally patterned to demonstrate the chart. It is never saved into personal records. Imported synthetic records are labelled and excluded from personal analysis.

## Research datasets: honest status

| Source                                                                                                                                  | Relevant future work                                                                  | Status here                                                                                                |
| --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| [Hospital nurse multimodal dataset, Dryad](https://datadryad.org/dataset/doi:10.5061/dryad.5hqbzkh6f)                                   | Wearable physiological/activity signals and reported stress for studying work context | Reviewed as a candidate; not downloaded, trained on or benchmarked. Labels do not diagnose mental illness. |
| [UBFC-rPPG, dataset owner](https://sites.google.com/view/ybenezeth/ubfcrppg)                                                            | Synchronized camera and pulse-reference validation                                    | Candidate future pulse benchmark; no measured MAE or accuracy claim.                                       |
| [HRV reporting recommendations, Laborde et al.](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2017.00213/full) | Recording conditions, artifact handling and interpretive limits                       | Method reference, not product validation.                                                                  |

The only trained AI in this release is the separate resource-topic classifier trained on synthetic text. Signal calculations and Pearson correlations are deterministic algorithms, not a newly trained stress-diagnosis model. No public dataset is silently passed off as personal measurements.

## Next validation needed

Synchronized camera/reference pulse comparison with bias and error distributions, failed-reading rate and subgroup/device coverage; browser timing checks against external instrumentation; interval calculations against reviewed reference software; independent staff usability tasks; hospital-controlled identity, consent, retention, encryption and authorized adapters before any real pilot.
