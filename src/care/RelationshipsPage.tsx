import { useState } from "react";
import {
  Activity,
  ArrowUpRight,
  Database,
  GitCompareArrows,
} from "lucide-react";
import { txt, type Lang } from "./types";
import {
  baseline,
  contextPairs,
  eligible,
  metric,
  pairedPulseAttention,
  pearson,
  relationshipExamples,
  type Measurement,
  type Pair,
} from "./measurements";
import { Result } from "./MeasurementPage";
const deviceGroup = (m: Measurement) => m.device.replace(/ \/ camera$/, "");
const RELATIONS = [
  [
    "sleep-pvt",
    "睡眠 × 反應時間",
    "Sleep × reaction time",
    "睡眠（h）",
    "Sleep (h)",
    "反應中位數（ms）",
    "Median response (ms)",
  ],
  [
    "shift-pvt",
    "已工作時數 × 反應時間",
    "Hours into shift × reaction time",
    "已工作（h）",
    "Hours into shift",
    "反應中位數（ms）",
    "Median response (ms)",
  ],
  [
    "caffeine-pulse",
    "咖啡因 × 靜息脈搏",
    "Caffeine × resting pulse",
    "咖啡因（mg）",
    "Caffeine (mg)",
    "脈搏（bpm）",
    "Pulse (bpm)",
  ],
  [
    "sleep-ecg",
    "睡眠 × ECG HRV",
    "Sleep × ECG HRV",
    "睡眠（h）",
    "Sleep (h)",
    "RMSSD（ms）",
    "RMSSD (ms)",
  ],
  [
    "sleep-ppg",
    "睡眠 × PPG PRV",
    "Sleep × PPG PRV",
    "睡眠（h）",
    "Sleep (h)",
    "RMSSD（ms）",
    "RMSSD (ms)",
  ],
  [
    "pulse-pvt",
    "脈搏 × 反應時間",
    "Pulse × reaction time",
    "脈搏（bpm）",
    "Pulse (bpm)",
    "反應中位數（ms）",
    "Median response (ms)",
  ],
] as const;
export function RelationshipsPage({
  lang,
  records,
  hospital,
  persona,
  measure,
  support,
}: {
  lang: Lang;
  records: Measurement[];
  hospital: string;
  persona: string;
  measure: () => void;
  support: () => void;
}) {
  const [mode, setMode] = useState<"personal" | "example">("personal");
  const [relation, setRelation] = useState<string>("sleep-pvt"),
    [selectedDevice, setSelectedDevice] = useState(""),
    [shift, setShift] = useState("all");
  const personal = records.filter((m) => m.source !== "simulated");
  const all =
    mode === "personal" ? personal : relationshipExamples(hospital, persona);
  const devices = [...new Set(all.map(deviceGroup))];
  const device = devices.includes(selectedDevice)
    ? selectedDevice
    : (devices[0] ?? "");
  const filtered = all.filter(
    (m) =>
      deviceGroup(m) === device &&
      (shift === "all" || m.context.shift === shift),
  );
  const r = RELATIONS.find((r) => r[0] === relation) ?? RELATIONS[0];
  const pairs =
    relation === "sleep-pvt"
      ? contextPairs(filtered, "pvt", "sleepHours")
      : relation === "shift-pvt"
        ? contextPairs(filtered, "pvt", "shiftHours")
        : relation === "caffeine-pulse"
          ? contextPairs(filtered, "pulse", "caffeineMg")
          : relation === "sleep-ecg"
            ? contextPairs(filtered, "rr", "sleepHours", "ECG")
            : relation === "sleep-ppg"
              ? contextPairs(filtered, "rr", "sleepHours", "PPG")
              : pairedPulseAttention(filtered);
  const coefficient = pearson(pairs);
  const latest = [...filtered]
    .filter((m) => eligible(m) && m.context.activity === "resting")
    .sort((a, b) => Date.parse(a.measuredAt) - Date.parse(b.measuredAt))
    .at(-1);
  const reference =
    latest && mode === "personal" ? baseline(personal, latest) : null;
  const latestValue = latest ? metric(latest) : null;
  return (
    <>
      <section className="panel measurement-intro">
        <span className="tag muted">
          PERSONAL SIGNALS · EXPLAINABLE RELATIONSHIPS
        </span>
        <h2>
          {txt(
            lang,
            "把數據放回工作與生活情境。",
            "Put measurements in the context of your day.",
          )}
        </h2>
        <p>
          {txt(
            lang,
            "比對自己的跨日變化，了解可以帶去討論的線索。這裡不把心率高或反應慢解讀成焦慮、憂鬱或過勞。",
            "Compare your own changes across days and find patterns to discuss. A higher pulse or slower response is not interpreted as anxiety, depression or burnout.",
          )}
        </p>
        <div
          className="measurement-mode"
          role="group"
          aria-label={txt(lang, "資料來源", "Data source")}
        >
          <button
            aria-pressed={mode === "personal"}
            className={`button ${mode === "personal" ? "primary" : "secondary"}`}
            onClick={() => {
              setMode("personal");
              setSelectedDevice("");
            }}
          >
            {txt(lang, "我的實測與匯入", "My measured / imported data")}
          </button>
          <button
            aria-pressed={mode === "example"}
            className={`button ${mode === "example" ? "primary" : "secondary"}`}
            onClick={() => {
              setMode("example");
              setSelectedDevice("");
            }}
          >
            {txt(lang, "獨立模擬關聯展示", "Separate synthetic example")}
          </button>
        </div>
        {mode === "example" ? (
          <p className="measurement-warning" role="status">
            {txt(
              lang,
              "目前為刻意生成關係的 14 天模擬範例，不是本人資料、醫學研究結果或已訓練的疾病模型；不保存到實測紀錄。",
              "Showing 14 deliberately patterned synthetic days. These are not your data, research findings or a trained disease model, and are not saved as measurements.",
            )}
          </p>
        ) : (
          <p className="small-note">
            {txt(
              lang,
              `此角色共有 ${personal.length} 筆實測／匯入；${records.length - personal.length} 筆模擬匯入排除。匯入來源由使用者提供，未驗證裝置真實性。`,
              `This persona has ${personal.length} measured/imported records; ${records.length - personal.length} synthetic imports are excluded. Imported device provenance is user supplied and unverified.`,
            )}
          </p>
        )}
      </section>
      <section className="panel relationship-explorer">
        <div className="card-heading">
          <h2>
            <GitCompareArrows size={21} />
            {txt(lang, "關聯探索", "Relationship explorer")}
          </h2>
        </div>
        <div className="measurement-fields">
          <label>
            {txt(lang, "比較項目", "Relationship")}
            <select
              value={relation}
              onChange={(e) => setRelation(e.target.value)}
            >
              {RELATIONS.map((r) => (
                <option key={r[0]} value={r[0]}>
                  {txt(lang, r[1], r[2])}
                </option>
              ))}
            </select>
          </label>
          <label>
            {txt(lang, "裝置群組", "Device group")}
            <select
              value={device}
              onChange={(e) => setSelectedDevice(e.target.value)}
            >
              {!devices.length && (
                <option value="">
                  {txt(lang, "尚無實測裝置", "No measured devices")}
                </option>
              )}
              {devices.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
          <label>
            {txt(lang, "班別條件", "Shift filter")}
            <select value={shift} onChange={(e) => setShift(e.target.value)}>
              {[
                ["all", "全部班別", "All shifts"],
                ["day", "白班", "Day"],
                ["evening", "小夜", "Evening"],
                ["night", "大夜", "Night"],
                ["off", "休假", "Off duty"],
              ].map(([v, z, e]) => (
                <option key={v} value={v}>
                  {txt(lang, z, e)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="relationship-summary">
          <div>
            <span>{txt(lang, "有效配對天數", "Paired days")}</span>
            <strong>{pairs.length}</strong>
          </div>
          <div>
            <span>Pearson r</span>
            <strong>
              {coefficient === null ? "—" : coefficient.toFixed(2)}
            </strong>
          </div>
          <p>
            {coefficient === null
              ? txt(
                  lang,
                  "至少需 7 個有效配對日，且兩項皆有變化，才顯示相關係數。",
                  "At least 7 paired days with variation in both variables are needed to display a coefficient.",
                )
              : txt(
                  lang,
                  "僅為此篩選資料的描述性相關，不證明因果、疾病或普遍規律。",
                  "Descriptive correlation for this selection only; it does not establish causation, disease or a general rule.",
                )}
          </p>
        </div>
        <Scatter
          pairs={pairs}
          xLabel={txt(lang, r[3], r[4])}
          yLabel={txt(lang, r[5], r[6])}
          lang={lang}
        />
        <p className="small-note">
          {txt(
            lang,
            "規則：僅靜息、品質通過的完整測驗；各日取最後一筆合格紀錄。裝置與 ECG／PPG 分開；間期至少 5 分鐘且與最新紀錄長度相差不超過 5 秒。脈搏與反應需同班別、同日且相距 30 分鐘內。其餘配對使用該次情境。班別、藥物、疾病、姿勢、呼吸及時間都可能干擾；全班別混合請小心解讀。",
            "Rules: resting, quality-passed full tests; latest eligible record per day. Devices and ECG/PPG are separate. Intervals need ≥5 minutes, within 5 seconds of the latest duration. Pulse/attention pairs share shift/date within 30 minutes; other pairs use attached context. Shift, medication, illness, posture, breathing and time may confound results; interpret mixed shifts cautiously.",
          )}
        </p>
        {pairs.length > 0 && (
          <details>
            <summary>
              {txt(lang, "查看配對資料表", "View paired data table")}
            </summary>
            <div className="measurement-table-wrap">
              <table className="measurement-table">
                <thead>
                  <tr>
                    <th>{txt(lang, "日期", "Date")}</th>
                    <th>{txt(lang, r[3], r[4])}</th>
                    <th>{txt(lang, r[5], r[6])}</th>
                  </tr>
                </thead>
                <tbody>
                  {pairs.map((p) => (
                    <tr key={p.date}>
                      <td>{p.date}</td>
                      <td>{p.x.toFixed(1)}</td>
                      <td>{p.y.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        )}
      </section>
      <div className="measurement-grid">
        <section className="panel">
          <span className="icon-tile lavender">
            <Activity size={22} />
          </span>
          <h2>
            {txt(
              lang,
              mode === "example"
                ? "模擬最新紀錄（非個人基準）"
                : "最近一次與個人基準",
              mode === "example"
                ? "Latest synthetic example (not a personal baseline)"
                : "Latest reading & personal baseline",
            )}
          </h2>
          {latest ? (
            <>
              <Result result={latest.result} lang={lang} />
              <p>
                {new Date(latest.measuredAt).toLocaleString()} · {latest.device}
              </p>
              {reference && (
                <p>
                  {txt(
                    lang,
                    "先前同裝置、同班別基準中位數",
                    "Prior same-device / same-shift baseline median",
                  )}
                  :{" "}
                  <strong>
                    {reference.value === null
                      ? txt(
                          lang,
                          `累積中（${reference.n}/3 天）`,
                          `Collecting (${reference.n}/3 days)`,
                        )
                      : `${reference.value.toFixed(1)} ${latest.result.kind === "pulse" ? "bpm" : "ms"}`}
                  </strong>
                  {reference.value !== null && latestValue !== null && (
                    <>
                      {" "}
                      · Δ {latestValue - reference.value > 0 ? "+" : ""}
                      {(latestValue - reference.value).toFixed(1)}
                    </>
                  )}
                </p>
              )}
              <p className="small-note">
                {txt(
                  lang,
                  "基準最多取前 14 個合格日，至少 3 天；不含今天、練習或模擬。間期另要求相同 ECG／PPG 方法、至少 5 分鐘及量測長度 ±5 秒。差異不是異常判定。",
                  "Baseline uses up to 14 prior eligible days, at least 3, excluding today, practice and synthetic data. Intervals require the same ECG/PPG method, ≥5 minutes and duration ±5 seconds. A difference is not an abnormality decision.",
                )}
              </p>
            </>
          ) : (
            <p>
              {txt(
                lang,
                "尚無符合條件的實測。先完成一次完整測驗，或匯入真實裝置間期。",
                "No eligible measurements yet. Complete a full task or import device intervals.",
              )}
            </p>
          )}
          <button className="button primary" onClick={measure}>
            {txt(lang, "開始量測", "Take a measurement")}
            <ArrowUpRight size={16} />
          </button>
        </section>
        <section className="panel">
          <span className="icon-tile mint">
            <Database size={22} />
          </span>
          <h2>{txt(lang, "從線索到支持", "From a pattern to support")}</h2>
          <p>
            {txt(
              lang,
              "若自己觀察到睡眠與專注變化，可把資料匯出後交給信任的醫療專業人員討論，或主動找院內職業健康與員工支持資源。院方洞察仍只用獨立合成統計，不讀取這些個人量測。",
              "If you notice sleep or attention changes, export records for discussion with a trusted health professional or explore occupational health and staff support. Hospital insights still use separate synthetic aggregates and never read these personal measurements.",
            )}
          </p>
          <button className="button secondary" onClick={support}>
            {txt(lang, "尋找院內支持", "Find hospital support")}
          </button>
        </section>
      </div>
      <section className="panel">
        <h2>{txt(lang, "個人量測紀錄", "Personal measurement records")}</h2>
        <p>
          {txt(
            lang,
            "以下只列此醫院、此角色；練習、品質不足與模擬匯入均保留來源標籤，但不納入個人分析。",
            "Only this hospital/persona is shown. Practice, poor-quality and synthetic records retain their labels but are excluded from personal analysis.",
          )}
        </p>
        {records.length === 0 ? (
          <p>{txt(lang, "目前沒有紀錄。", "No records yet.")}</p>
        ) : (
          <div className="measurement-table-wrap">
            <table className="measurement-table">
              <thead>
                <tr>
                  <th>{txt(lang, "時間", "Time")}</th>
                  <th>{txt(lang, "項目", "Type")}</th>
                  <th>{txt(lang, "來源", "Source")}</th>
                  <th>{txt(lang, "狀態", "Status")}</th>
                  <th>{txt(lang, "數值", "Value")}</th>
                </tr>
              </thead>
              <tbody>
                {[...records]
                  .sort((a, b) => b.measuredAt.localeCompare(a.measuredAt))
                  .slice(0, 50)
                  .map((m) => (
                    <tr key={m.id}>
                      <td>{new Date(m.measuredAt).toLocaleString()}</td>
                      <td>
                        {m.result.kind === "rr"
                          ? m.result.method
                          : m.result.kind.toUpperCase()}
                      </td>
                      <td>
                        {m.source === "simulated"
                          ? txt(lang, "模擬", "Synthetic")
                          : m.source === "captured"
                            ? txt(lang, "本機實測", "Local")
                            : txt(lang, "匯入／未驗證", "Import / unverified")}
                      </td>
                      <td>
                        {m.source === "simulated"
                          ? txt(lang, "排除：模擬", "Excluded: synthetic")
                          : eligible(m)
                            ? txt(lang, "可用於分析", "Eligible")
                            : txt(
                                lang,
                                "排除：練習／品質／時長",
                                "Excluded: practice / quality / duration",
                              )}
                      </td>
                      <td>
                        {eligible(m) && metric(m) !== null
                          ? `${metric(m)!.toFixed(1)} ${m.result.kind === "pulse" ? "bpm" : "ms"}`
                          : "—"}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
            <p className="small-note">
              {txt(
                lang,
                "顯示最近 50 筆；匯出含全部紀錄。",
                "Showing latest 50; export includes all records.",
              )}
            </p>
          </div>
        )}
      </section>
    </>
  );
}
function Scatter({
  pairs,
  xLabel,
  yLabel,
  lang,
}: {
  pairs: Pair[];
  xLabel: string;
  yLabel: string;
  lang: Lang;
}) {
  if (!pairs.length)
    return (
      <div className="scatter-empty">
        {txt(
          lang,
          "目前沒有有效配對。可先切換「獨立模擬關聯展示」了解操作。",
          "No eligible pairs yet. Try the separate synthetic example to explore the interface.",
        )}
      </div>
    );
  const minX = Math.min(...pairs.map((p) => p.x)),
    maxX = Math.max(...pairs.map((p) => p.x)),
    minY = Math.min(...pairs.map((p) => p.y)),
    maxY = Math.max(...pairs.map((p) => p.y));
  const x = (v: number) =>
      70 + (maxX === minX ? 0.5 : (v - minX) / (maxX - minX)) * 470,
    y = (v: number) =>
      235 - (maxY === minY ? 0.5 : (v - minY) / (maxY - minY)) * 180;
  return (
    <svg
      className="relationship-chart"
      viewBox="0 0 600 295"
      role="img"
      aria-label={`${xLabel} / ${yLabel}: ${pairs.length} ${txt(lang, "配對日，數值另見下方資料表", "paired days; values available in the table below")}`}
    >
      <line x1="70" y1="235" x2="550" y2="235" stroke="#a5a3b3" />
      <line x1="70" y1="45" x2="70" y2="235" stroke="#a5a3b3" />
      <text x="310" y="285" textAnchor="middle">
        {xLabel}
      </text>
      <text x="70" y="25">
        {yLabel}
      </text>
      <text x="70" y="257" textAnchor="middle">
        {minX.toFixed(1)}
      </text>
      <text x="540" y="257" textAnchor="middle">
        {maxX.toFixed(1)}
      </text>
      <text x="60" y="238" textAnchor="end">
        {minY.toFixed(0)}
      </text>
      <text x="60" y="58" textAnchor="end">
        {maxY.toFixed(0)}
      </text>
      {pairs.map((p) => (
        <circle
          key={p.date}
          cx={x(p.x)}
          cy={y(p.y)}
          r="6"
          fill="#7660ad"
          opacity="0.8"
        >
          <title>
            {p.date}: {p.x.toFixed(1)}, {p.y.toFixed(1)}
          </title>
        </circle>
      ))}
    </svg>
  );
}
