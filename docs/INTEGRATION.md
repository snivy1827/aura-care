# Hospital portal integration guide

## Working in this version

The app fetches `public/directories/hospitals.json` at startup, validates the document and loads its hospital/service list into the portal. The shipped file contains two fictional hospitals. Hospital IDs are configurable; adding another valid ID does not require changing the employee workflow or local record validator.

If the configuration request or validation fails, the app explicitly warns and shows built-in synthetic fixtures. It never claims a successful live hospital connection.

The **For hospitals** page shows the loaded hospitals and provides a downloadable JSON example.

## Start with your own deployment

1. Copy/fork this repository and run `npm ci`.
2. Edit `public/directories/hospitals.json`. Preserve stable IDs when updating an existing deployment so records stay scoped correctly.
3. Run `npm run check` and `npm run build`; publish `dist/` on approved hosting. Adjust Vite's Pages base if the repo name changes.
4. Test hospital switching, directory content, invalid configuration handling and the employee workflow using fictional data.

Everything under `public/` is public. Do not place credentials, real health records, private intranet documents or employee details in this file.

## Directory contract

Root: `{ "version": 1, "hospitals": [...] }`.

Each hospital requires a unique stable `id`, bilingual `name` and `short`, hex `accent`, and a nonempty `resources` array. Each resource requires a globally unique `id`, a supported `topic`, bilingual `title`, `description`, `format`, `hours`, `access`, `nextSlot`, `source`, and a real `YYYY-MM-DD` `updated` date.

Supported topics: `sleep`, `workload`, `relationships`, `emotions`, `practical`, `general`. IDs use lowercase ASCII letters/digits/hyphens, start with a letter, and contain at most 64 characters. Both `zh` and `en` text fields are required. See the downloadable configuration for a complete example.

`src/care/directory.ts` exports `parseDirectory()` and the `HospitalDirectoryProvider` interface:

```ts
interface HospitalDirectoryProvider {
  load(signal?: AbortSignal): Promise<Hospital[]>;
}
```

The included `jsonDirectoryProvider(url)` implements this interface and validates the response. A future hospital adapter can implement the same interface through a hospital-owned backend. Authentication, authorization and database access must be designed for that deployment; changing a frontend URL alone does not provide them.

New hospitals have no synthetic personal history or aggregate statistics by default. Loading their service directory does not invent employee health data.

## Working device-export integration

In addition to directory loading, the **Measurements** page imports ECG RR or PPG interval JSON via a local file or paste. It computes metrics with explicit method, device, timestamp, synthetic flag and artifact indices. This is a working device-export contract, not a live hospital database connection. See [measurements and exact schema](MEASUREMENTS.md). Map approved exports into that format on the hospital side; do not place individual intervals in public configuration. Context currently comes from the employee form, not a live roster or sleep-device feed.

## Future backend integration — not implemented

**Working account storage is now included:** the optional Node/SQLite backend validates credentials, scopes every records operation to the server-verified account/hospital, encrypts record payloads and checks revisions. A separate [public Cloudflare Pages/D1 deployment](CLOUD-DEMO.md) now supports isolated synthetic judge accounts with random access keys, secure sessions and revision checking; it uses D1-managed encryption rather than the Node server's application encryption. GitHub Pages remains the static measurement build. [Self-hosted boundaries](ACCOUNT-SERVER.md). Hospital identity/clinical/roster integrations remain future work.

Start with reviewed support directories, not employee medical records. The current public JSON demonstrates the portal's data boundary; no hospital database, SSO or real appointment service is connected.

```text
Employee browser → authenticated app backend → read-only approved hospital API
                                            → booking service after explicit choice
```

Do not put database credentials or administrator secrets into frontend `VITE_*` variables. A hospital dropdown is not a security boundary. Enforce hospital and role authorization server-side.

Before a real pilot: staff/occupational-health interviews; hospital SSO and least privilege; consent/retention/deletion policies; encryption/audit/incident handling; a reviewed human safety pathway; independent multilingual evaluation; protection against aggregate differencing; genuine booking receipt/confirmation/failure states; institutional security/privacy and applicable legal review.

Pilot metrics can include service-finding success, time to find a resource, comprehension of confidentiality and confusion. App engagement alone does not demonstrate improved mental health.
