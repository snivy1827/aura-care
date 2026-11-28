# Devpost draft

**Name:** AURA Care

**Tagline:** A deployable staff wellbeing portal starter: each hospital’s resources, one supportive doorway.

**Track:** Healthcare

**Repository:** https://github.com/snivy1827/aura-care

**Demo:** https://snivy1827.github.io/aura-care/

**Video:** Add your actual public/unlisted YouTube or Vimeo link. This is a draft, not a submitted entry.

## Inspiration

Hospital employees care for others, yet finding support for themselves can be difficult. A service may exist while its name, hours, referral process or confidentiality boundaries remain unclear. Hospitals need a reusable doorway they can connect to their own reviewed resources, rather than another fixed external wellness directory.

My hypothesis is that a brief moment of reflection should lead to a practical, understandable support option, without turning feelings into a performance score. I have not yet validated this hypothesis through staff interviews or a real deployment.

## What it does

AURA Care is a configurable portal starter for hospital teams. Staff check-ins, personal trends and AI resource navigation demonstrate its first workflow. Hospitals can deploy their own copy, replace a versioned JSON directory, and later connect a hospital-owned backend through the directory provider interface. Real internal databases are not connected in this prototype.

Employees describe a need in their own words, inspect a relevant service's source and access conditions, save a simulated booking, and control their browser records.

Two fictional hospitals demonstrate different services. A separate hospital view uses independent synthetic aggregates, suppressing groups below five. It never reads the personal entries typed in the employee view. All data and services are fictional; no medical service, notification or appointment takes place.

## How I built it

The portal uses React, TypeScript and Vite, a validated JSON directory provider and hospital-scoped records. A small multinomial Naive Bayes classifier trained on 120 synthetic Chinese/English examples learns token likelihoods for five resource topics. It retrieves from the chosen hospital's configured directory and shows text clues and sources.

The model runs entirely in the browser, without API keys or external inference. It does not generate medical advice. Uncertain inputs keep all options open; explicit safety-language rules run before ML. Those rules are limited and are not a crisis detection service. Records use localStorage; GitHub Pages hosts the standard static application independently of ChatGPT.

## Challenges

The main challenge was making the portal reusable across hospitals without mixing service directories or implying a database connection that does not exist. A versioned configuration, stable hospital IDs and schema validation make that boundary explicit. I kept self-reflection separate from clinical assessment and limited AI to finding support resources.

I also separated hospital aggregate fixtures from employee entries so that demonstrating organizational insight did not imply managers could read personal diaries. Production privacy engineering remains future work.

## Accomplishments

A working check-in-to-support flow; an inspectable local model; source-labelled services instead of invented therapy; bilingual responsive interactions; persistence, bookings and data controls; meaningful tests and reproducible deployment.

## What I learned

I learned to distinguish a measured signal, simulated data, self-report and clinical claim; to understand a simple classifier's training and uncertainty; and to test same-day persistence and hospital/persona scoping. AI coding assistance does not remove my responsibility to review and explain the result.

## What's next

Interview staff and occupational health teams, evaluate independently authored scenarios and usability tasks, and test whether the directory reduces service-finding friction. A real pilot needs reviewed services, genuine authentication/authorization, consent, encryption, auditing, professional governance and a safe human support pathway.

## AI disclosure

OpenAI Codex assisted refinement, implementation, debugging, tests and documentation. The integrated product AI is the local Naive Bayes resource-topic classifier. It is not an LLM, therapist or diagnostic model. The application does not call OpenAI's API.

## Existing work disclosure

Reused foundation: an existing MIT-licensed React/TypeScript/Vite codebase by RK-group-coder, used with permission. Original copyright and license are retained. New work for this submission includes the hospital portal workflow, employee self-reflection, configurable directories and provider validation, scoped records/bookings, bilingual resource classifier, aggregate/privacy demonstration, data controls, tests and deployment. This is a solo submission.

## Before submitting

- Actual demo video on YouTube/Vimeo, ≤6 minutes.
- Public site and repo work while signed out.
- Healthcare selected; only actual participant listed.
- Review claims against actual experience and contributions.
- Confirm the entry is submitted, not merely saved, by **2026-11-30 12:59 Asia/Taipei**.

[Official rules](https://stem2connect-online-hackathon.devpost.com/rules), checked 2026-11-28.
