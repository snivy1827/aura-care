# AURA Care — judge's quick start

**Live synthetic account demo:** https://aura-care-judges.pages.dev/

**Watch the working-app demonstration (4:59):** https://youtu.be/7vqS6H3uCAo

**Story:** a fictional nurse wants to understand changed sleep after night shifts and find this hospital's support.

## Try the complete workflow

1. Select **English**, **Qingchuan Medical Center** and **Shift nurse**. Open **Data & privacy**. Acknowledge synthetic-only use and choose **Create my demo account**. Keep the generated username and access key privately before signing in; the key is shown only once.
2. The account starts with 14 fictional check-ins and 56 synthetic measurement examples. In **Daily check-in**, use the night-shift example and save. Reload to verify server persistence.
3. Open **Measurements** and save a built-in synthetic attention/pulse/interval example. Its synthetic provenance remains visible. The public account site disables camera capture and real-device imports.
4. In **Relationships & records**, inspect the personal insufficient-data state, then select the **separate synthetic example**. Explore sleep/attention and the paired-data table. Synthetic records do not count toward personal measured coefficients; those need at least seven paired days.
5. In **Find support**, search `I cannot sleep after night shifts`. Inspect the model's topic/text clues, hospital-specific service source and access conditions. Save a simulated booking. No appointment or notification is sent.
6. In **Data & privacy**, export a passphrase-encrypted backup, preview a scoped deletion, then preview and restore that backup. Use the same account and hospital/persona. Keep the backup passphrase separate from the account access key. Sign out and sign back in to confirm restored records persist.
7. Open **For hospitals** to inspect the validated directory contract and template. The second fictional hospital demonstrates another directory. **Hospital insights** uses independent synthetic aggregates; Administration + Night shift demonstrates small-group suppression.

## What is working, and what is future work?

| Working software | Future validation / integration |
| --- | --- |
| Isolated public accounts, server persistence, check-in versions and backup/restore | Hospital identity, SSO/MFA and institutional security review |
| Local bilingual resource-topic classifier and configurable directories | Staff usability/impact study and reviewed live hospital connector |
| Synthetic relationship demonstration and eligibility rules | Real longitudinal measurements and external validation |
| Source/local build: timed attention, experimental camera pulse and ECG/PPG interval processing | Reference-device comparison and clinical appropriateness |

For the actual experimental tools, use the separate [local-data build](https://snivy1827.github.io/aura-care/) or run the source. Measurements are unvalidated research features. The public account demo deliberately accepts only built-in synthetic data.

The public database has platform-managed encryption, not end-to-end encryption. Account lifetime is 30 days. Do not enter real employee information. [Exact deployment boundaries](CLOUD-DEMO.md) · [Methods and evidence](VALIDATION.md) · [Source](https://github.com/snivy1827/aura-care).
