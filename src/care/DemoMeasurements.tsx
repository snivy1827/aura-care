import { useState } from "react";
import { relationshipExamples, type Measurement } from "./measurements";
import { txt, type Lang } from "./types";

export function DemoMeasurements({
  lang,
  hospital,
  persona,
  save,
  relationship,
}: {
  lang: Lang;
  hospital: string;
  persona: string;
  save: (m: Measurement) => void;
  relationship: () => void;
}) {
  const examples = relationshipExamples(hospital, persona).slice(0, 4);
  const [latest, setLatest] = useState<Measurement | null>(null);
  return (
    <>
      <section className="panel measurement-intro">
        <span className="tag muted">SYNTHETIC DATA ONLY</span>
        <h2>
          {txt(
            lang,
            "模擬輪班員工：從數據到支持",
            "Fictional shift worker: signals to support",
          )}
        </h2>
        <p>
          {txt(
            lang,
            "這個公開帳號環境只保存內建模擬數據，不開啟鏡頭、不接收真實裝置檔案。下方四種紀錄沿用專案的計算與品質規則；完整實際量測工具仍包含在開源版本，供獨立環境評估。",
            "Public accounts store built-in synthetic data only, without camera capture or real device uploads. The four record types use the project's calculation and quality rules. Full measurement tools remain in the open-source version for evaluation in a separate environment.",
          )}
        </p>
        <p className="small-note">
          {txt(
            lang,
            "資料標示為模擬，不會混入個人實測的基準或關聯分析。請在關聯頁切換「模擬示範」查看完整案例。",
            "Synthetic records are excluded from personal measured baselines and relationships. Use the separate synthetic examples on the relationships page.",
          )}
        </p>
      </section>
      <section className="panel">
        <h2>{txt(lang, "新增一筆模擬量測", "Save a synthetic measurement")}</h2>
        <div className="data-buttons">
          {examples.map((m, index) => (
            <button
              className="button secondary"
              key={index}
              onClick={() => {
                const next = {
                  ...m,
                  id: crypto.randomUUID(),
                  measuredAt: new Date().toISOString(),
                };
                setLatest(next);
                save(next);
              }}
            >
              {
                [
                  txt(lang, "模擬 PVT 反應測試", "Synthetic PVT"),
                  txt(lang, "模擬靜息脈搏", "Synthetic resting pulse"),
                  "Synthetic ECG HRV",
                  "Synthetic PPG PRV",
                ][index]
              }
            </button>
          ))}
        </div>
        {latest && (
          <div role="status">
            <h3>
              {txt(
                lang,
                "已產生模擬摘要，保存結果請看上方同步狀態",
                "Synthetic summary generated; check save status above",
              )}
            </h3>
            <dl>
              <dt>{txt(lang, "來源", "Source")}</dt>
              <dd>SYNTHETIC</dd>
              {latest.result.kind === "pvt" ? (
                <>
                  <dt>{txt(lang, "反應中位數", "Median response")}</dt>
                  <dd>{latest.result.medianMs} ms</dd>
                  <dt>{txt(lang, "反應延遲次數", "Lapses")}</dt>
                  <dd>{latest.result.lapses}</dd>
                </>
              ) : latest.result.kind === "pulse" ? (
                <>
                  <dt>{txt(lang, "脈搏", "Pulse")}</dt>
                  <dd>{latest.result.bpm} bpm</dd>
                </>
              ) : (
                <>
                  <dt>{txt(lang, "平均心率", "Mean heart rate")}</dt>
                  <dd>{latest.result.meanBpm.toFixed(1)} bpm</dd>
                  <dt>RMSSD</dt>
                  <dd>{latest.result.rmssdMs?.toFixed(1)} ms</dd>
                  <dt>SDNN</dt>
                  <dd>{latest.result.sdnnMs.toFixed(1)} ms</dd>
                </>
              )}
            </dl>
          </div>
        )}
        <button className="button primary" onClick={relationship}>
          {txt(
            lang,
            "查看睡眠、工時與量測的關聯示範",
            "Explore sleep, shift and signal examples",
          )}
        </button>
      </section>
    </>
  );
}
