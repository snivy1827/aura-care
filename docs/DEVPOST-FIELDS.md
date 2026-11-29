# Devpost submission copy — AURA Care

Prepared 2026-11-29, Asia/Taipei. This is submission-ready copy, not evidence that an entry has been submitted. The actual unlisted YouTube demo is linked below and was verified playing in signed-out Chrome. Review personal learning statements so they reflect what you can explain yourself.

## Project name

AURA Care

## Elevator pitch

Employee-led wellbeing, on your own terms: understand signals, control your records and find hospital-specific support with explainable on-device AI.

## Primary track

Healthcare

## Try it out

https://aura-care-judges.pages.dev/

## Source code

https://github.com/snivy1827/aura-care

## Demo video

https://youtu.be/7vqS6H3uCAo

4:59.04; uploaded from the 1920×1080 master with English AI narration and on-screen captions. The video shows actual public-app operations using synthetic records. [Chapters and production notes](VIDEO.md).

## Inspiration

Hospital employees may want support without feeling that every personal concern becomes visible to their employer. AURA Care starts with employee choice: understand your own signals, decide what to keep or delete, and find the hospital's reviewed support resources when you want them.

The design supports voluntary, self-paced browser use at home or during a suitable break, without a separate hospital visit or an enforced daily testing schedule. The experimental measurement tools still require active time: about three minutes for attention or one minute for camera pulse. They are not passive monitoring or validated mental-health screening.

The hospital's role is to provide a configurable support directory. The employee controls their own use and records. Whether this approach improves trust, access or willingness to seek support remains a hypothesis for staff interviews and a real hospital pilot.

## What it does

**Notice a signal → understand the context → reach this hospital's support.**

The public website is a working, synthetic-only account demonstration. Each judge can create a separate account without email or a shared public password, then save fictional check-ins and built-in synthetic measurement records. Records survive sign-out and return. Judges can inspect previous check-in versions, preview deletion, make encrypted backups, and restore with merge or replace. Every account has its own server-bound hospital/persona and expires after 30 days.

The complete measurement build includes a three-minute PVT-B-inspired browser attention task, a separate 30-second practice, experimental 60-second camera pulse estimation, and ECG RR/PPG interval import. It calculates response-time summaries, mean rate, RMSSD, sample SDNN and rejection ratios. ECG HRV and PPG PRV are analyzed separately. Camera pulse does not fabricate HRV, and insufficient-quality captures do not receive a reassuring invented number.

The public account site intentionally disables camera capture and real-device uploads. Its synthetic results let judges test the workflow without providing personal health information. The separate measurement build is available from the repository for local evaluation.

Six relationship views connect measurements with sleep, hours into a shift, caffeine and nearby pulse/attention records. Personal coefficients require at least seven paired days; practice, poor-quality records and synthetic examples are excluded. Separate synthetic cases illustrate the charts. These are descriptive relationships, not diagnoses, causal findings or fitness-for-duty decisions.

Employees can describe a need in English or Traditional Chinese, inspect source-labelled services from the selected hospital, and save a simulated booking. Two fictional hospitals illustrate replaceable service directories. A separate organizational view uses independent synthetic aggregates, not personal diaries, with suppression for small groups.

No real hospital database, staff roster, SSO, appointment, referral or notification is connected. Raw video and interval arrays are not persisted. Synthetic account summaries are saved to the deployed backend, where authorized operators can technically read them; this is not end-to-end encryption. The separate local-data build offers in-memory guest use and optional passphrase-encrypted local retention without silently uploading records. The demonstration does not send individual diaries or resource searches to managers. A real institutional sharing or referral workflow would require explicit consent and reviewed access controls.

## How I built it

The frontend uses React, TypeScript and Vite. A validated directory-provider interface loads hospital-owned resource configuration. Stable hospital IDs scope records and prevent accidental resource mixing; a hospital can deploy its own copy and replace the reviewed directory.

The integrated AI is a multinomial Naive Bayes classifier trained on 120 synthetic bilingual examples for five resource topics. It runs in the browser, shows text clues, retrieves from the selected hospital's configured resources, and preserves manual browsing when a request is uncertain. It does not generate medical advice. The checked-in development set has 26 correct routes and four abstentions across 30 cases. The same developer authored the training and development examples, so this is not independent or real-world accuracy validation.

The public backend uses Cloudflare Pages Functions and a separate D1 database. Random 256-bit access keys are verified server-side; sessions use opaque protected cookies. Origin/CSRF checks, account-scoped queries, persistent rate limits and atomic expected-revision checks support data boundaries. Browser and server both reject non-demo measurement uploads. D1 encryption is platform-managed, not end-to-end encryption. Downloaded backups use browser AES-GCM with a passphrase-derived key. A separate Node/SQLite password backend is included for self-hosting.

OpenAI Codex assisted implementation, debugging, tests and documentation under my direction. The demonstration video uses AI narration/editing assistance, with actual app operation footage and explicit synthetic-data labels. I remain responsible for reviewing the work and explaining its behavior and limits.

## Challenges I ran into

The hardest boundary was distinguishing a measured signal from a plausible number. Device timing, camera quality, interval artifacts and recording duration all matter. Synthetic examples must not enter personal baselines. A repeated test on one day must not look like several independent days of evidence. Those rules shaped both the calculations and the interface.

Another challenge was making data control real: check-in revisions, scoped deletion, backup previews, encrypted local retention, server persistence and stale-write conflicts must work together. Static-host error pages also cannot be mistaken for a successful API save.

The hospital view needed a separate data source so a useful organizational demo did not imply that managers could inspect employee diaries.

## Accomplishments that I'm proud of

- A public, accessible account demo with real persistence and isolated synthetic workspaces.
- A complete journey from data observation to a hospital-specific support option, including source and access conditions.
- Experimental measurement tools, a device-interval contract, six inspectable relationships, and explicit quality/provenance boundaries.
- Data controls that judges can actually exercise: revisions, encrypted backups, deletion, restoration and sign-out/re-login.
- 86 passing automated tests plus live HTTPS API verification of persistence, encrypted backup/restore, account isolation and stale-write rejection.
- Browser verification of account creation, sign-in, a fictional check-in save, persistence after full reload, and sign-out.
- Recorded public-app verification of an encrypted JSON download, native file selection, decryption, merge/replace previews, replacement restore and subsequent server-data reload, using synthetic records only.
- A bilingual, configurable foundation that a hospital team can inspect and extend.

These are software verification results, not clinical accuracy, a staff impact study or a completed institutional security review.

## What I learned

Building this iteration highlighted the difference between making a feature appear to work and making its data boundary testable. A synthetic flag, a role dropdown or an attractive score is not enough. Records need provenance, the server must own identity checks, and failures must remain visible.

I also learned why a small, explainable AI feature can be useful without pretending to diagnose someone. The classifier helps people navigate resources; signal processing and correlations are deterministic calculations. AI coding assistance made iteration possible, while tests and review were necessary to check what was built.

## What's next for AURA Care

First, test the fictional workflow with voluntary staff users and occupational-health teams, including whether they can find a suitable resource and understand who sees which records. Then compare experimental measurements against synchronized reference devices and external calculation standards.

A hospital pilot would need institution-approved identity and access controls, SSO/MFA, reviewed connector APIs, retention and consent policy, stronger audit and independent security review. Real appointment systems and organizational aggregate governance are separate integration work. Candidate wearable/camera datasets are documented as future options; this release has not been trained or validated on them.

## Built with

React; TypeScript; Vite; Cloudflare Pages; Cloudflare Workers; Cloudflare D1; Naive Bayes; Web Crypto API; Node.js; SQLite; OpenAI Codex.

Use the corresponding tags that Devpost offers. Include Descript for video production if the final video uses its output.

## AI tools / disclosure answer

OpenAI Codex assisted the hospital workflow, UI, account backend, measurement quality rules, interval pipeline, relationship logic, tests, deployment and documentation. The app's integrated AI is an on-device Naive Bayes resource-topic classifier trained on synthetic bilingual examples. It does not call an LLM or infer a disease. Descript/Agent Underlord assisted video narration and editing; the footage shows the running application. No clinical study, hospital partnership or measured health outcome is claimed.

## Existing work / attribution answer

I reused a team-owned MIT-licensed React/TypeScript/Vite foundation with permission; the original copyright, license and history are retained. The reused foundation contained browser health-demo components and interface scaffolding. This solo hospital-focused iteration adds the hospital workflow and bilingual resource classifier, validated configurable directories, redesigned attention/pulse quality handling, ECG/PPG interval import, contextual relationships, scoped data lifecycle controls, an isolated public synthetic account backend, tests and deployment. I distinguish this new work from the reused foundation; I do not claim every line was written from scratch during the event.

## Optional presentation-plan answer

Prerecorded demonstration, no more than six minutes, showing the running public prototype. The video follows a fictional night-shift employee through synthetic signals, contextual relationships, on-device resource navigation, hospital configuration and data controls. The submitted YouTube/Vimeo demo is the prerecorded presentation; no separate second video is needed under the published rules.

## Operator checks before submitting

- Recheck the YouTube URL above while signed out before final submission.
- Confirm the final video's duration is at most 6:00 and the synthetic labels remain visible.
- Add only the actual solo participant; select Healthcare.
- Review the first-person learning/contribution answers and adapt them to what you can explain personally.
- Read all required fields in the current Devpost form; do not invent answers to eligibility, declarations or consent questions.
- Confirm the entry is formally submitted, not only saved as a draft.
- Official deadline: **2026-11-30 12:59 Asia/Taipei = 2026-11-29 23:59 EST**. Checked 2026-11-29 against [official rules](https://stem2connect-online-hackathon.devpost.com/rules).
