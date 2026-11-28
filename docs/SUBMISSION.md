# Devpost draft

**Name:** AURA Care

**Tagline:** Measure attention, connect sleep and shift patterns, and reach your hospital’s support.

**Track:** Healthcare

**Repository:** https://github.com/snivy1827/aura-care

**Demo:** https://snivy1827.github.io/aura-care/

**Video:** Add your actual public/unlisted YouTube or Vimeo link. This is a draft, not a submitted entry.

## Inspiration

Hospital employees care for others, yet finding support for themselves can be difficult. A service may exist while its name, hours, referral process or confidentiality boundaries remain unclear. Hospitals need a reusable doorway they can connect to their own reviewed resources, rather than another fixed external wellness directory.

My hypothesis is that a brief moment of reflection should lead to a practical, understandable support option, without turning feelings into a performance score. I have not yet validated this hypothesis through staff interviews or a real deployment.

## What it does

AURA Care is a configurable portal for hospital staff: **measure → understand patterns → reach support**. A 3-minute attention task records actual response timing; an optional 60-second camera tool estimates pulse with visible signal-quality checks. ECG/wearable interval JSON import calculates RMSSD, SDNN and mean rate, keeping ECG HRV and PPG PRV separate. These are research measurements, not diagnoses.

Six relationship views link measurements with sleep, hours into the shift, caffeine or nearby pulse/attention recordings. Personal coefficients require at least seven paired days. Practice, insufficient-quality captures and synthetic data are excluded; a separate synthetic example makes the UI easy to demonstrate without claiming personal findings. Same-device and same-shift baselines show descriptive changes.

Hospitals can deploy their own copy, replace a validated JSON resource directory and map device exports to the interval contract. Real internal databases, sleep feeds and rosters are not connected. Sleep/shift context is currently self-reported, clearly labelled separately from measured signals.

Employees describe a need in their own words, inspect a relevant service's source and access conditions, save a simulated booking, and control their browser records.

Two fictional hospitals demonstrate different services. A separate hospital view uses independent synthetic aggregates, suppressing groups below five. It never reads personal entries or measurements. Institutions, services and initial history are fictional; actual responses and imports have explicit provenance. No medical service, notification or appointment takes place. Video/raw intervals are not saved or uploaded; summaries stay in browser storage.

## How I built it

The portal uses React, TypeScript and Vite, a validated JSON directory provider and hospital-scoped records. A small multinomial Naive Bayes classifier trained on 120 synthetic Chinese/English examples learns token likelihoods for five resource topics. It retrieves from the chosen hospital's configured directory and shows text clues and sources.

The model runs entirely in the browser, without API keys or external inference. It does not generate medical advice. Uncertain inputs keep all options open; explicit safety-language rules run before ML. Those rules are limited and are not a crisis detection service. Records use localStorage; GitHub Pages hosts the standard static application independently of ChatGPT.

## Challenges

The main challenge was separating a measured signal from a clinical claim. Camera noise must not become a plausible pulse number, camera average pulse must not fabricate HRV, and synthetic examples must not contaminate personal baselines. Interval artifacts cannot be bridged during RMSSD calculations, and recordings need comparable durations. Tests check those boundaries. Versioned directories and stable hospital IDs also prevent accidental resource mixing.

I also separated hospital aggregate fixtures from employee entries so that demonstrating organizational insight did not imply managers could read personal diaries. Production privacy engineering remains future work.

## Accomplishments

Actual timed attention tasks, quality-gated experimental camera pulse, a working device-export interval pipeline, six inspectable relationships and separate synthetic examples; plus a complete support-navigation flow, bilingual interactions, data controls, meaningful tests and reproducible deployment.

## What I learned

I learned to distinguish a measured signal, simulated data, self-report and clinical claim; to understand a simple classifier's training and uncertainty; and to test same-day persistence and hospital/persona scoping. AI coding assistance does not remove my responsibility to review and explain the result.

## What's next

Benchmark camera pulse against synchronized ground truth across devices/skin tones, check timing and interval calculations against external references, and interview staff/occupational health teams. Candidate nurse wearable and UBFC-rPPG datasets are documented; they have not been used to train or validate this release. A real pilot also needs reviewed services, genuine authentication/authorization, consent, encryption, auditing and professional governance.

## AI disclosure

OpenAI Codex assisted refinement, implementation, debugging, tests and documentation. The integrated product AI is the local Naive Bayes resource-topic classifier. Measurement signal processing and correlations are deterministic calculations, not a trained disease model. The application does not call OpenAI's API.

## Existing work disclosure

Reused foundation: an existing MIT-licensed React/TypeScript/Vite codebase by RK-group-coder, used with permission. Original copyright and license are retained. New work includes the hospital workflow, redesigned attention and camera measurement logic/quality rules, interval import, contextual relationships and baselines, employee reflection, configurable directories, scoped records/bookings, bilingual resource classifier, aggregate/privacy demonstration, tests and deployment. This is a solo submission.

## Before submitting

- Actual demo video on YouTube/Vimeo, ≤6 minutes.
- Public site and repo work while signed out.
- Healthcare selected; only actual participant listed.
- Review claims against actual experience and contributions.
- Confirm the entry is submitted, not merely saved, by **2026-11-30 12:59 Asia/Taipei**.

[Official rules](https://stem2connect-online-hackathon.devpost.com/rules), checked 2026-11-28.
