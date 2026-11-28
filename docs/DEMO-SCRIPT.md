# Video plan — target 5:40, maximum 6:00

English interface, readable desktop size. Use synthetic context/intervals, with provenance labels visible. Prepare a recording of the actual 3-minute task if showing its completion: disclose any time compression. Camera access is voluntary; do not film a person's face or private readings without their consent. This plan is not a claim that a human validation study took place.

## 0:00–0:30 — The problem

**Show:** Home → Measurements.

> Hospital staff need more than another wellness questionnaire. A nurse after a night shift may want to understand changes in attention and recovery, then find the right hospital support. AURA Care connects measurement, personal patterns and the hospital's own resources.

## 0:30–1:25 — Actual attention responses

**Show:** Fictional sleep/shift context → 30-second practice → respond → result with the practice label. Point to the full 3-minute option.

> This is actual browser response timing. The full task takes three minutes, inspired by PVT-B. It records response times, false starts, omissions and responses at or above the research reference of 355 milliseconds.
>
> The short practice is explicitly excluded from analysis. Device latency matters, and this browser implementation is not the validated research instrument. It does not decide whether someone is fit for work.

## 1:25–2:15 — Physiological signals and honest quality

**Show:** Camera controls and quality explanation → Try synthetic intervals → synthetic result label.

> The optional camera tool collects a local forehead signal for sixty seconds. It checks coverage, light, motion and periodicity. Insufficient signal gives no pulse number. Video is not recorded or uploaded, and camera pulse does not fabricate HRV.
>
> Hospitals can map a device export to this JSON interval contract. Here I am deliberately using synthetic intervals. The same pipeline calculates mean rate, RMSSD, SDNN and artifact rejection. ECG HRV and PPG pulse variability stay separate. Short recordings do not enter relationship analysis.

## 2:15–3:15 — Connect measurements to context

**Show:** Relationships & records → personal empty/insufficient state → Separate synthetic example → sleep/attention scatterplot → paired table → ECG HRV option.

> Personal data starts empty. A correlation only appears after seven paired days; repeated trials on one day do not inflate the count. This separate fourteen-day example is synthetic and intentionally patterned to explain the interface.
>
> Six comparisons cover sleep, hours into the shift, caffeine, ECG HRV, PPG PRV, and nearby pulse/attention readings. Devices and methods stay separate; activity and duration rules exclude incomparable records. These are descriptive relationships, not evidence that sleep caused a result or that someone has a mental illness.

## 3:15–4:10 — Turn a question into support

**Show:** Find support → `I cannot sleep after night shifts` → source/access conditions → simulated booking → switch hospitals.

> Measurements alone do not tell a caregiver where to go next. A small on-device model routes a stated need to reviewed resources from the selected hospital. It shows source and access conditions, without inventing therapy.
>
> This is multinomial Naive Bayes trained on 120 synthetic bilingual examples. It is the product's trained AI; signal processing and correlations are deterministic. Uncertain queries keep all topics open. Booking is simulated, with no real referral.

## 4:10–4:50 — Data control and hospital ownership

**Show:** Data & privacy → Hospital insights → For hospitals.

> Guest mode starts in page memory. I can choose encrypted local retention, inspect old check-in versions, preview scoped deletion and restore a backup. The optional account server is included for self-hosting and is not running on this public Pages site. Guest records are never silently uploaded on sign-in. The hospital view uses independent synthetic aggregates, never personal measurements; small-group suppression is not production anonymity.
>
> A hospital can deploy its own copy, replace the validated resource directory and map device exports. Live databases, rosters, sleep feeds, SSO and real booking systems are not connected. Those require a hospital-controlled backend and proper governance.

## 4:50–5:40 — Evidence, learning and next step

**Show:** Methods links / repository tests → return Home.

> Automated tests check timing summaries, low-quality signal rejection, pulse fixtures outside typical resting ranges, interval artifacts, synthetic exclusion and relationship eligibility. The source includes reproducible deployment and an honest validation record. Algorithm tests are not clinical validation.
>
> The main lesson was that a plausible number is not necessarily a measurement. I would next compare camera signals against synchronized reference devices and test the workflow with staff. Public nurse-wearable and camera-reference datasets are documented as future candidates; this release has not been trained or benchmarked on them.
>
> OpenAI Codex assisted the implementation; I am responsible for understanding and presenting it. AURA Care gives hospitals a practical starting point: measure, understand and reach support.

## 錄製提醒

- 全長約 5:20–5:50，超過時優先縮短術語說明，保留操作與資料標籤。
- 影片主角用單一夜班情境；不要逐頁朗讀功能。
- 完整 3 分鐘測驗若剪輯縮時，註記「實測過程縮時」；不要把 30 秒練習稱為正式檢測。
- 不編造訪談、真人資料、疾病準確率、外部資料庫訓練或醫院合作。
- 授權與最低必要既有程式揭露放在提交文件。
- 上傳 YouTube／Vimeo 公開或不公開連結，再填入 Devpost。此腳本不表示已錄影或提交。
