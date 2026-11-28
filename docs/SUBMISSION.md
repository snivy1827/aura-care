# Devpost draft

**Name:** AURA Care

**Tagline:** Care for the people who care: private check-ins and local AI navigation to hospital-specific support.

**Track:** Healthcare

**Repository:** https://github.com/snivy1827/aura-care

**Demo:** https://snivy1827.github.io/aura-care/

**Video:** Add your actual public/unlisted YouTube or Vimeo link. This is a draft, not a submitted entry.

## Inspiration

Hospital employees care for others, yet finding support for themselves can be difficult. A service may exist while its name, hours, referral process or confidentiality boundaries remain unclear. As an original member of a NASA Space Apps team, I wanted to bring our health-interface exploration into an everyday hospital context.

My hypothesis is that a brief moment of reflection should lead to a practical, understandable support option, without turning feelings into a performance score. I have not yet validated this hypothesis through staff interviews or a real deployment.

## What it does

AURA Care connects five short reflection items to personal trends and a hospital-specific directory. Employees describe a need in their own words, inspect a relevant service's source and access conditions, save a simulated booking, and control their browser records.

Two fictional hospitals demonstrate different services. A separate hospital view uses independent synthetic aggregates, suppressing groups below five. It never reads the personal entries typed in the employee view. All data and services are fictional; no medical service, notification or appointment takes place.

## How I built it

I retained our team's React/TypeScript/Vite foundation and redesigned the active application. A small multinomial Naive Bayes classifier trained on 120 synthetic Chinese/English examples learns token likelihoods for five resource topics. It then retrieves from the chosen hospital's fixture directory and shows text clues and sources.

The model runs entirely in the browser, without API keys or external inference. It does not generate medical advice. Uncertain inputs keep all options open; explicit safety-language rules run before ML. Those rules are limited and are not a crisis detection service. Records use localStorage; GitHub Pages hosts the standard static application independently of ChatGPT.

## Challenges

The original astronaut interface had simulated histories and heuristic signals. Reusing those as evidence of mental illness would be misleading. I replaced the active voice/rPPG stress path with clearly labelled custom self-reflection and narrowed AI to finding support resources.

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

Solo adaptation by an original member of RK-group-coder's NASA AURA-Space team, with permission. Source: https://github.com/snivy1827/nasa-space; baseline `272da2782f3bcc85a8c6d84da3751438c69ab0c2`; MIT.

Existing: React/TypeScript/Vite foundation, astronaut health dashboard exploration and original history. New: employee workflow/UI, custom reflection, fictional hospital directories, local records/bookings, bilingual classification model, aggregate/privacy demo, data controls, tests, documentation and deployment. Original active astronaut/voice/rPPG workflows are replaced. Original copyright is retained. Do not list the original team as current participants in this solo entry.

## Before submitting

- Actual demo video on YouTube/Vimeo, ≤6 minutes.
- Public site and repo work while signed out.
- Healthcare selected; only actual participant listed.
- Review claims against actual experience and contributions.
- Confirm the entry is submitted, not merely saved, by **2026-11-30 12:59 Asia/Taipei**.

[Official rules](https://stem2connect-online-hackathon.devpost.com/rules), checked 2026-11-28.
