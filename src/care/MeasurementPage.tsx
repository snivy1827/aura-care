import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Activity, Camera, Download, Timer, Upload } from "lucide-react";
import { txt, type Lang } from "./types";
import { DemoMeasurements } from "./DemoMeasurements";
import {
  analyzeRR,
  DEFAULT_CONTEXT,
  estimatePulse,
  parseRR,
  pvtSummary,
  sampleRR,
  type Context,
  type Measurement,
  type PulseSample,
} from "./measurements";

type Props = {
  lang: Lang;
  hospital: string;
  persona: string;
  save: (m: Measurement) => void;
  relationship: () => void;
  demoOnly?: boolean;
};
export function MeasurementPage({
  lang,
  hospital,
  persona,
  save,
  relationship,
  demoOnly = false,
}: Props) {
  const [context, setContext] = useState<Context>({ ...DEFAULT_CONTEXT });
  const [device, setDevice] = useState("Browser / keyboard");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Measurement | null>(null);
  const [error, setError] = useState("");
  const [pasted, setPasted] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLElement>(null);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  useEffect(() => {
    if (result)
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [result]);
  const complete = (
    r: Measurement["result"],
    source: Measurement["source"] = "captured",
    at = new Date().toISOString(),
    deviceName = device,
  ) => {
    if (!active.current) return;
    const m: Measurement = {
      id: crypto.randomUUID(),
      hospital,
      persona,
      measuredAt: at,
      device: deviceName,
      source,
      context: { ...context },
      result: r,
    };
    setResult(m);
    save(m);
  };
  const importFile = async (f: File) => {
    setError("");
    if (f.size > 250000) {
      setError(txt(lang, "檔案上限 250 KB。", "File limit: 250 KB."));
      return;
    }
    setBusy(true);
    try {
      const doc = parseRR(JSON.parse(await f.text()));
      if (!active.current) return;
      if (Date.parse(doc.measuredAt) > Date.now() + 300000)
        throw new Error("Future date");
      complete(
        analyzeRR(doc),
        doc.simulated ? "simulated" : "imported",
        new Date(doc.measuredAt).toISOString(),
        doc.device,
      );
    } catch {
      if (!active.current) return;
      setError(
        txt(
          lang,
          "格式不符：請使用下方 JSON 範本；至少 60 個以毫秒為單位的間期，含來源、時間、方法與模擬註記。",
          "Invalid file. Use the JSON template with at least 60 intervals in milliseconds, device, time, method and simulated flag.",
        ),
      );
    } finally {
      if (active.current) setBusy(false);
    }
  };
  const pasteImport = () => {
    setError("");
    try {
      if (pasted.length > 250000) throw new Error("Too large");
      const doc = parseRR(JSON.parse(pasted));
      if (Date.parse(doc.measuredAt) > Date.now() + 300000)
        throw new Error("Future date");
      complete(
        analyzeRR(doc),
        doc.simulated ? "simulated" : "imported",
        new Date(doc.measuredAt).toISOString(),
        doc.device,
      );
      setPasted("");
    } catch {
      setError(
        txt(
          lang,
          "JSON 格式不符，請參照模擬範本。來源、時間、ECG／PPG 方法與 simulated 註記皆為必填。",
          "Invalid JSON. Follow the template: source, timestamp, ECG/PPG method and simulated flag are required.",
        ),
      );
    }
  };
  const download = () => {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(sampleRR(), null, 2)], {
        type: "application/json",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "aura-rr-SYNTHETIC-example.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  if (demoOnly)
    return (
      <DemoMeasurements
        lang={lang}
        hospital={hospital}
        persona={persona}
        save={save}
        relationship={relationship}
      />
    );
  return (
    <>
      <section className="measurement-intro panel">
        <span className="tag muted">MEASURE → UNDERSTAND → SUPPORT</span>
        <h2>
          {txt(
            lang,
            "讓感受之外，也有可以追蹤的數據。",
            "Add measurable signals to how you feel.",
          )}
        </h2>
        <p>
          {txt(
            lang,
            "這裡產生的是實際操作／感測紀錄；初始沒有任何個人實測值。各項分開呈現，不合成心理疾病分數。影片不儲存、不上傳。",
            "These tools record actual responses or sensor signals. No personal readings are prefilled. Results stay separate, without a mental-illness score. Video is never stored or uploaded.",
          )}
        </p>
        <p className="small-note">
          {txt(
            lang,
            "研究原型：瀏覽器與裝置尚未經臨床驗證。請勿將個人量測用於排班適任、績效或醫療判斷。共用電腦請使用下方模擬匯入展示。",
            "Research prototype: browser/device measurements are not clinically validated. Do not use them for fitness-for-duty, performance or clinical decisions. On shared computers, use the synthetic import example.",
          )}
        </p>
      </section>
      <section className="panel measurement-context">
        <h2>{txt(lang, "本次情境", "Session context")}</h2>
        <p>
          {txt(
            lang,
            "選填；這些是自行填報的情境，不是感測器讀值。匯入歷史間期時，請填量測當時的情境。每次結果都會保留這份情境供關聯分析。",
            "Optional self-reported context, not sensor readings. For historical imports, enter context at the time of measurement. Each result keeps this context for relationship analysis.",
          )}
        </p>
        <fieldset disabled={busy} className="measurement-fields">
          {(
            [
              [
                "sleepHours",
                "過去 24 小時睡眠（小時）",
                "Sleep in past 24h (hours)",
                24,
                0.5,
              ],
              [
                "shiftHours",
                "本班已工作（小時）",
                "Hours into current shift",
                48,
                0.5,
              ],
              [
                "caffeineMg",
                "過去 6 小時咖啡因（mg）",
                "Caffeine in past 6h (mg)",
                2000,
                10,
              ],
            ] as const
          ).map(([key, zh, en, max, step]) => (
            <label key={key}>
              {txt(lang, zh, en)}
              <input
                type="number"
                min="0"
                max={max}
                step={step}
                placeholder={txt(lang, "未填", "Not provided")}
                value={context[key] ?? ""}
                onChange={(e) =>
                  setContext({
                    ...context,
                    [key]:
                      e.target.value === ""
                        ? null
                        : Math.min(max, Math.max(0, Number(e.target.value))),
                  })
                }
              />
            </label>
          ))}
          <label>
            {txt(lang, "班別", "Shift")}
            <select
              value={context.shift}
              onChange={(e) =>
                setContext({
                  ...context,
                  shift: e.target.value as Context["shift"],
                })
              }
            >
              {[
                ["day", "白班", "Day"],
                ["evening", "小夜", "Evening"],
                ["night", "大夜", "Night"],
                ["off", "休假", "Off duty"],
              ].map(([v, z, e]) => (
                <option value={v} key={v}>
                  {txt(lang, z, e)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {txt(lang, "活動情境", "Activity")}
            <select
              value={context.activity}
              onChange={(e) =>
                setContext({
                  ...context,
                  activity: e.target.value as Context["activity"],
                })
              }
            >
              <option value="resting">
                {txt(lang, "靜坐／休息", "Seated / resting")}
              </option>
              <option value="recent-exercise">
                {txt(lang, "剛走動或運動", "Recent activity / exercise")}
              </option>
            </select>
          </label>
          <label>
            {txt(lang, "裝置與輸入方式標籤", "Device & input label")}
            <input
              maxLength={80}
              value={device}
              onChange={(e) => setDevice(e.target.value || "Browser")}
            />
            <small>
              {txt(
                lang,
                "同裝置、同輸入方式再比較；改用手機時請改標籤。",
                "Compare with the same device/input; change this label when switching devices.",
              )}
            </small>
          </label>
        </fieldset>
      </section>
      <div className="measurement-grid">
        <PVT
          lang={lang}
          disabled={busy}
          busy={setBusy}
          complete={(r) => complete(r)}
        />
        <Pulse
          lang={lang}
          disabled={busy}
          busy={setBusy}
          complete={(r) =>
            complete(
              r,
              "captured",
              new Date().toISOString(),
              `${device} / camera`,
            )
          }
        />
      </div>
      <section className="panel rr-import">
        <span className="icon-tile mint">
          <Activity size={23} />
        </span>
        <h2>
          {txt(lang, "穿戴／心電間期匯入", "Wearable / ECG interval import")}
        </h2>
        <p>
          {txt(
            lang,
            "匯入院內裝置匯出的 RR 或脈搏間期，計算平均心率、RMSSD、SDNN 與排除比例。ECG 標為 HRV，PPG 標為 PRV；兩者分開分析。至少 5 分鐘靜坐紀錄才納入關聯；60 秒至未滿 5 分鐘只呈現探索摘要。少於 60 個有效間期、少於 60 秒或排除超過 5% 時，連摘要也標示品質不足。",
            "Import RR or pulse intervals to calculate mean heart rate, RMSSD, SDNN and rejection rate. ECG is HRV, PPG is PRV, analyzed separately. Relationships require at least 5 minutes seated; 60s to under 5 minutes gives exploratory summaries only. Fewer than 60 valid intervals, under 60s or over 5% rejected is labelled insufficient even for summaries.",
          )}
        </p>
        <p className="small-note">
          {txt(
            lang,
            "原始間期只在記憶體計算；依所選模式保存摘要，不保存間期陣列。300–2000 ms 範圍檢查與院方 artifactIndices 註記只是基本品質規則，不是心律不整偵測。不可由鏡頭平均心率反推 HRV。",
            "Raw intervals are processed in memory; only summaries are saved in your selected storage mode. The 300–2000 ms range and supplied artifactIndices are basic checks, not arrhythmia detection. Webcam average pulse cannot generate HRV.",
          )}
        </p>
        <div className="data-buttons">
          <button
            className="button primary"
            disabled={busy}
            onClick={() => file.current?.click()}
          >
            <Upload size={16} />
            {txt(lang, "匯入間期 JSON", "Import interval JSON")}
          </button>
          <button className="button secondary" onClick={download}>
            <Download size={16} />
            {txt(lang, "下載模擬範本", "Download synthetic template")}
          </button>
          <button
            className="button secondary"
            disabled={busy}
            onClick={() => {
              const doc = sampleRR();
              complete(analyzeRR(doc), "simulated", doc.measuredAt, doc.device);
            }}
          >
            {txt(lang, "直接試跑模擬間期", "Try synthetic intervals")}
          </button>
        </div>
        <details className="rr-paste">
          <summary>
            {txt(lang, "貼上院方匯出 JSON", "Paste device-exported JSON")}
          </summary>
          <label>
            {txt(
              lang,
              "間期 JSON（最大 250 KB）",
              "Interval JSON (max 250 KB)",
            )}
            <textarea
              disabled={busy}
              rows={7}
              maxLength={250000}
              value={pasted}
              onChange={(e) => setPasted(e.target.value)}
              placeholder={
                '{"version":1,"method":"ECG","device":"...","measuredAt":"2026-11-28T09:00:00Z","simulated":false,"intervalsMs":[...]}'
              }
            />
          </label>
          <button
            className="button secondary"
            disabled={busy || !pasted.trim()}
            onClick={pasteImport}
          >
            {txt(lang, "解析並匯入", "Validate & import")}
          </button>
        </details>
        <input
          ref={file}
          hidden
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void importFile(f);
            e.target.value = "";
          }}
        />
        {error && (
          <p className="measurement-error" role="alert">
            {error}
          </p>
        )}
      </section>
      {result && (
        <section
          ref={resultRef}
          className="panel result-card"
          aria-live="polite"
        >
          <h2>
            {txt(lang, "本次結果", "Session result")}{" "}
            <span className="tag muted">
              {result.source === "simulated"
                ? txt(lang, "模擬範例", "SYNTHETIC")
                : result.source === "imported"
                  ? txt(
                      lang,
                      "使用者匯入，未驗證來源",
                      "User import · unverified",
                    )
                  : txt(lang, "本機實測", "Measured locally")}
            </span>
          </h2>
          <Result lang={lang} result={result.result} />
          <p>
            {new Date(result.measuredAt).toLocaleString()} · {result.device}
          </p>
          <button className="button secondary" onClick={relationship}>
            {txt(lang, "查看紀錄與關聯", "View records & relationships")}
          </button>
        </section>
      )}
      <section className="panel measurement-methods">
        <h2>{txt(lang, "方法與依據", "Methods & evidence")}</h2>
        <p>
          {txt(
            lang,
            "注意力測驗參考 3 分鐘 PVT-B 的 1–4 秒隨機等待與 355 ms 遲緩反應界線；本瀏覽器實作仍需獨立驗證。脈搏採 ROI 綠色通道、重採樣、去趨勢、頻譜與週期一致性品質檢查，僅為實驗估計。所有品質門檻皆可查閱程式。",
            "The attention task references the 3-minute PVT-B, with 1–4 second waits and a 355 ms lapse reference; this browser implementation needs independent validation. Experimental pulse estimation uses a green-channel ROI, resampling, detrending, spectral and periodicity checks. All quality thresholds are inspectable in the code.",
          )}
        </p>
        <a
          href="https://www.med.upenn.edu/uep/assets/user-content/documents/Basner2011-ValidityandsensitivityofabriefPVT.pdf"
          target="_blank"
          rel="noreferrer"
        >
          Basner et al. (2011): PVT-B
        </a>{" "}
        ·{" "}
        <a
          href="https://sites.google.com/view/ybenezeth/ubfcrppg"
          target="_blank"
          rel="noreferrer"
        >
          UBFC-rPPG{" "}
          {txt(
            lang,
            "未來驗證資料，尚未跑基準測試",
            "future validation data; not yet benchmarked",
          )}
        </a>
        {" · "}
        <a
          href="https://journals.physiology.org/doi/full/10.1152/ajpheart.00041.2026"
          target="_blank"
          rel="noreferrer"
        >
          HRV rigor & reproducibility (2026)
        </a>
      </section>
    </>
  );
}

function PVT({
  lang,
  disabled,
  busy,
  complete,
}: {
  lang: Lang;
  disabled: boolean;
  busy: (v: boolean) => void;
  complete: (r: ReturnType<typeof pvtSummary>) => void;
}) {
  const [running, setRunning] = useState(false),
    [stimulus, setStimulus] = useState(false),
    [remaining, setRemaining] = useState(0),
    [message, setMessage] = useState("");
  const run = useRef<{
    start: number;
    end: number;
    onset: number | null;
    next: number;
    responses: number[];
    falseStarts: number;
    omissions: number;
    practice: boolean;
    duration: number;
  } | null>(null);
  const frame = useRef(0),
    latest = useRef({ busy, complete, lang });
  useEffect(() => {
    latest.current = { busy, complete, lang };
  });
  const stop = (reason?: string) => {
    const r = run.current;
    run.current = null;
    cancelAnimationFrame(frame.current);
    setRunning(false);
    setStimulus(false);
    latest.current.busy(false);
    if (reason) {
      setMessage(reason);
      return;
    }
    if (r) {
      latest.current.complete(
        pvtSummary(
          r.responses,
          r.falseStarts,
          r.omissions,
          r.duration,
          r.practice,
        ),
      );
      setMessage(
        txt(
          latest.current.lang,
          "已完成；請查看下方結果。",
          "Complete. See the result below.",
        ),
      );
    }
  };
  const stopRef = useRef(stop);
  useEffect(() => {
    stopRef.current = stop;
  });
  useEffect(() => {
    const abort = () => {
      if (run.current)
        stopRef.current(
          txt(
            latest.current.lang,
            "測驗中斷：離開視窗或分頁後不保存結果，請重新測量。",
            "Interrupted: leaving the window/tab discards the result. Please restart.",
          ),
        );
    };
    const visible = () => {
      if (document.hidden) abort();
    };
    window.addEventListener("blur", abort);
    document.addEventListener("visibilitychange", visible);
    return () => {
      cancelAnimationFrame(frame.current);
      run.current = null;
      window.removeEventListener("blur", abort);
      document.removeEventListener("visibilitychange", visible);
      latest.current.busy(false);
    };
  }, []);
  const respond = () => {
    const r = run.current;
    if (!r) return;
    const now = performance.now();
    if (now >= r.end) {
      stopRef.current();
      return;
    }
    if (r.onset === null) {
      r.falseStarts++;
      setMessage(
        txt(lang, "太早了，請等亮起。", "Too early. Wait for the signal."),
      );
      return;
    }
    const rt = now - r.onset;
    if (rt < 100) r.falseStarts++;
    else r.responses.push(Math.round(rt * 10) / 10);
    r.onset = null;
    r.next = now + 1000 + Math.random() * 3000;
    setStimulus(false);
    setMessage(`${Math.round(rt)} ms`);
  };
  const respondRef = useRef(respond);
  useEffect(() => {
    respondRef.current = respond;
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (run.current && e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) respondRef.current();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const start = (practice: boolean) => {
    const now = performance.now(),
      duration = practice ? 30 : 180;
    run.current = {
      start: now,
      end: now + duration * 1000,
      onset: null,
      next: now + 1000 + Math.random() * 3000,
      responses: [],
      falseStarts: 0,
      omissions: 0,
      practice,
      duration,
    };
    setRunning(true);
    busy(true);
    setRemaining(duration);
    setMessage("");
    const tick = () => {
      const r = run.current;
      if (!r) return;
      const t = performance.now();
      setRemaining(Math.ceil((r.end - t) / 1000));
      if (t >= r.end) {
        stopRef.current();
        return;
      }
      if (r.onset !== null && t - r.onset >= 10000) {
        r.omissions++;
        r.onset = null;
        r.next = t + 1000 + Math.random() * 3000;
        setStimulus(false);
        setMessage(
          txt(
            latest.current.lang,
            "10 秒未回應，開始下一次。",
            "No response within 10 seconds; next trial.",
          ),
        );
      }
      if (r.onset === null && t >= r.next) {
        flushSync(() => setStimulus(true));
        r.onset = performance.now();
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };
  return (
    <section className="panel measurement-tool">
      <span className="icon-tile lavender">
        <Timer size={23} />
      </span>
      <h2>{txt(lang, "反應與持續注意力", "Reaction & sustained attention")}</h2>
      <p>
        {txt(
          lang,
          "看到色塊亮起時立刻點擊，或按空白鍵。每次隨機等待 1–4 秒；小於 100 ms 記為搶按，10 秒未回應記為漏答。",
          "Tap or press Space as soon as the panel lights up. Random 1–4 second waits; under 100 ms counts as a false start, no response within 10 seconds as an omission.",
        )}
      </p>
      <div className="data-buttons">
        <button
          className="button primary"
          disabled={disabled}
          onClick={() => start(false)}
        >
          {txt(lang, "開始 3 分鐘測驗", "Start 3-minute task")}
        </button>
        <button
          className="button secondary"
          disabled={disabled}
          onClick={() => start(true)}
        >
          {txt(lang, "30 秒練習", "30-second practice")}
        </button>
      </div>
      <button
        type="button"
        className={`pvt-arena ${stimulus ? "ready" : ""}`}
        disabled={!running}
        onPointerDown={(e) => {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          e.preventDefault();
          respond();
        }}
        aria-label={txt(
          lang,
          "反應測驗區，亮起時點擊",
          "Reaction task area: tap when lit",
        )}
      >
        <strong>
          {running
            ? stimulus
              ? txt(lang, "現在！", "NOW!")
              : txt(lang, "請等待…", "Wait…")
            : txt(lang, "準備好再開始", "Start when ready")}
        </strong>
        <span>
          {running
            ? `${remaining}s`
            : txt(lang, "滑鼠、觸控或空白鍵", "Mouse, touch or Space")}
        </span>
      </button>
      <p className="task-feedback" role="status">
        {message}
      </p>
      {running && (
        <button
          className="text-button"
          onClick={() =>
            stop(txt(lang, "已取消，未保存。", "Cancelled; nothing saved."))
          }
        >
          {txt(lang, "取消測驗", "Cancel task")}
        </button>
      )}
      <p className="small-note">
        {txt(
          lang,
          "輸入延遲與螢幕更新率會影響毫秒數。同裝置比較；練習、少於 20 個有效回應或中斷的測驗不納入關聯。355 ms 是研究參考界線，不代表疾病或工作適任。",
          "Input latency and display refresh affect timing. Compare the same device. Practice, fewer than 20 valid responses or interrupted tasks are excluded. 355 ms is a research reference, not a disease or duty threshold.",
        )}
      </p>
    </section>
  );
}

function Pulse({
  lang,
  disabled,
  busy,
  complete,
}: {
  lang: Lang;
  disabled: boolean;
  busy: (v: boolean) => void;
  complete: (r: ReturnType<typeof estimatePulse>) => void;
}) {
  const video = useRef<HTMLVideoElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    stream = useRef<MediaStream | null>(null),
    frame = useRef(0),
    generation = useRef(0);
  const [stage, setStage] = useState<
      "idle" | "requesting" | "preview" | "recording"
    >("idle"),
    [seconds, setSeconds] = useState(0),
    [message, setMessage] = useState("");
  const latest = useRef({ busy, complete, lang });
  useEffect(() => {
    latest.current = { busy, complete, lang };
  });
  const cleanup = () => {
    generation.current++;
    cancelAnimationFrame(frame.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
  };
  const cancel = () => {
    cleanup();
    setStage("idle");
    busy(false);
  };
  const cancelRef = useRef(cancel);
  useEffect(() => {
    cancelRef.current = cancel;
  });
  useEffect(() => {
    const hidden = () => {
      if (document.hidden && stream.current) {
        cancelRef.current();
        setMessage(
          txt(
            latest.current.lang,
            "離開分頁已停止鏡頭，未保存。",
            "Camera stopped after leaving the tab; nothing saved.",
          ),
        );
      }
    };
    document.addEventListener("visibilitychange", hidden);
    return () => {
      cleanup();
      latest.current.busy(false);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, []);
  const request = async () => {
    setMessage("");
    setStage("requesting");
    busy(true);
    const token = ++generation.current;
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("Unsupported");
      const s = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 30 },
        },
        audio: false,
      });
      if (token !== generation.current) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = s;
      if (video.current) {
        video.current.srcObject = s;
        await video.current.play();
      }
      if (token === generation.current) setStage("preview");
    } catch {
      if (token === generation.current) {
        cleanup();
        setStage("idle");
        busy(false);
        setMessage(
          txt(
            lang,
            "無法使用鏡頭：請檢查權限、HTTPS 與裝置。沒有產生心率數字。",
            "Camera unavailable. Check permission, HTTPS and device. No pulse value was generated.",
          ),
        );
      }
    }
  };
  const record = () => {
    const v = video.current,
      c = canvas.current;
    if (!v || !c) return;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    setStage("recording");
    const samples: PulseSample[] = [],
      start = performance.now();
    let lastVideo = -1,
      previous: Uint8ClampedArray | null = null;
    const tick = () => {
      const now = performance.now();
      setSeconds(Math.min(60, Math.floor((now - start) / 1000)));
      if (v.readyState >= 2 && v.currentTime !== lastVideo) {
        lastVideo = v.currentTime;
        // Same normalized ROI as the preview overlay. No face recognition or identity inference.
        ctx.drawImage(
          v,
          v.videoWidth * 0.36,
          v.videoHeight * 0.2,
          v.videoWidth * 0.28,
          v.videoHeight * 0.12,
          0,
          0,
          64,
          32,
        );
        const data = ctx.getImageData(0, 0, 64, 32).data;
        let g = 0,
          brightness = 0,
          movement = 0;
        for (let i = 0; i < data.length; i += 4) {
          g += data[i + 1];
          brightness += (data[i] + data[i + 1] + data[i + 2]) / 3;
          if (previous)
            movement +=
              (Math.abs(data[i] - previous[i]) +
                Math.abs(data[i + 1] - previous[i + 1]) +
                Math.abs(data[i + 2] - previous[i + 2])) /
              (3 * 255);
        }
        const n = data.length / 4;
        samples.push({
          t: now,
          g: g / n,
          brightness: brightness / n,
          motion: previous ? movement / n : 0,
        });
        previous = new Uint8ClampedArray(data);
      }
      if (now - start >= 60000) {
        const r = estimatePulse(samples);
        cleanup();
        setStage("idle");
        latest.current.busy(false);
        latest.current.complete(r);
        setMessage(
          txt(
            latest.current.lang,
            "量測結束，鏡頭已關閉。",
            "Capture complete; camera stopped.",
          ),
        );
        return;
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };
  return (
    <section className="panel measurement-tool">
      <span className="icon-tile mint">
        <Camera size={23} />
      </span>
      <h2>
        {txt(lang, "鏡頭脈搏與訊號品質", "Camera pulse & signal quality")}
      </h2>
      <p>
        {txt(
          lang,
          "先靜坐休息、保持均勻光線，讓額頭位於框內。開始後維持不動 60 秒。這是脈搏估計，不偵測情緒、不計算 HRV。",
          "Rest seated with steady lighting and align your forehead with the box. Hold still for 60 seconds. This estimates pulse; it does not detect emotion or calculate HRV.",
        )}
      </p>
      <div className="camera-preview">
        <video ref={video} muted playsInline autoPlay />
        <div className="camera-roi" aria-hidden="true" />
        {stage === "idle" && (
          <span>{txt(lang, "鏡頭尚未啟用", "Camera is off")}</span>
        )}
        {stage === "recording" && <strong>{seconds} / 60s</strong>}
      </div>
      <canvas ref={canvas} width={64} height={32} hidden />
      <div className="data-buttons">
        {stage === "idle" ? (
          <button
            className="button primary"
            disabled={disabled}
            onClick={() => void request()}
          >
            {txt(lang, "同意並開啟本機鏡頭", "Allow local camera preview")}
          </button>
        ) : stage === "preview" ? (
          <button className="button primary" onClick={record}>
            {txt(lang, "對準後量測 60 秒", "Aligned: measure for 60s")}
          </button>
        ) : (
          <span role="status">
            {stage === "requesting"
              ? txt(lang, "等待鏡頭授權…", "Waiting for camera permission…")
              : txt(
                  lang,
                  "量測中，請保持不動。",
                  "Measuring; please hold still.",
                )}
          </span>
        )}
        {stage !== "idle" && (
          <button className="button secondary" onClick={cancel}>
            {txt(lang, "停止並關閉鏡頭", "Stop & close camera")}
          </button>
        )}
      </div>
      <p role="status" className="task-feedback">
        {message}
      </p>
      <p className="small-note">
        {txt(
          lang,
          "不辨識臉部或膚色；請自行對準額頭。光線、動作、壓縮與膚色均可能造成偏差。品質通過只表示有穩定週期，不代表已驗證為真實心搏；建議與合格裝置對照。",
          "No face/skin identification: align your forehead manually. Lighting, motion, compression and skin tone may bias results. Passing quality checks indicates periodicity, not validated heartbeats. Compare with a validated device.",
        )}
      </p>
    </section>
  );
}

export function Result({
  result: r,
  lang,
}: {
  result: Measurement["result"];
  lang: Lang;
}) {
  if (r.kind === "pvt")
    return (
      <>
        <div className="metric-row">
          <Metric
            label={txt(lang, "反應中位數", "Median response")}
            value={r.medianMs === null ? "—" : `${r.medianMs.toFixed(0)} ms`}
          />
          <Metric
            label={txt(lang, "≥355 ms 回應", "Responses ≥355 ms")}
            value={`${r.lapses} / ${r.responses.length}`}
          />
          <Metric
            label={txt(lang, "搶按／漏答", "False starts / omissions")}
            value={`${r.falseStarts} / ${r.omissions}`}
          />
        </div>
        <p>
          {txt(lang, "平均反應", "Mean response")}:{" "}
          {r.meanMs === null ? "—" : `${r.meanMs.toFixed(0)} ms`}
        </p>
        <p>
          {r.practice
            ? txt(
                lang,
                "30 秒練習，排除個人基準與關聯分析。",
                "30-second practice: excluded from baselines and correlations.",
              )
            : r.responses.length < 20
              ? txt(
                  lang,
                  "有效回應少於 20 次，不納入關聯分析。",
                  "Fewer than 20 valid responses: excluded from analysis.",
                )
              : txt(
                  lang,
                  "3 分鐘瀏覽器注意力測驗；不是臨床檢查。",
                  "3-minute browser attention task; not a clinical test.",
                )}
        </p>
      </>
    );
  if (r.kind === "pulse")
    return (
      <>
        <div className="metric-row">
          <Metric
            label={txt(lang, "脈搏估計", "Estimated pulse")}
            value={
              r.bpm === null
                ? txt(lang, "無法判讀", "Insufficient")
                : `${r.bpm} bpm`
            }
          />
          <Metric
            label={txt(lang, "實際影格率", "Observed frame rate")}
            value={`${r.fps.toFixed(1)} fps`}
          />
          <Metric
            label={txt(lang, "週期一致性", "Periodicity")}
            value={r.periodicity.toFixed(2)}
          />
        </div>
        <p>
          {txt(lang, "訊號檢查", "Signal check")}: {pulseReason(r.reason, lang)}{" "}
          · {txt(lang, "頻譜集中度", "Spectral concentration")}{" "}
          {r.snr.toFixed(2)} · {r.durationSeconds.toFixed(1)}s
        </p>
      </>
    );
  return (
    <>
      <div className="metric-row">
        <Metric
          label={r.method === "ECG" ? "HRV RMSSD" : "PRV RMSSD"}
          value={
            r.quality === "usable" && r.rmssdMs !== null
              ? `${r.rmssdMs.toFixed(1)} ms`
              : txt(lang, "品質不足", "Insufficient")
          }
        />
        <Metric
          label="SDNN"
          value={r.quality === "usable" ? `${r.sdnnMs.toFixed(1)} ms` : "—"}
        />
        <Metric
          label={txt(lang, "平均心率", "Mean heart rate")}
          value={r.quality === "usable" ? `${r.meanBpm.toFixed(1)} bpm` : "—"}
        />
      </div>
      <p>
        {r.method} · {r.accepted}/{r.total}{" "}
        {txt(lang, "有效間期", "valid intervals")} ·{" "}
        {txt(lang, "排除", "rejected")}{" "}
        {r.total ? ((r.rejected / r.total) * 100).toFixed(1) : 0}% ·{" "}
        {r.durationSeconds.toFixed(1)}s
      </p>
      {r.quality === "usable" && r.durationSeconds < 300 && (
        <p className="small-note">
          {txt(
            lang,
            "未滿五分鐘：僅探索摘要，不納入關聯與個人基準。",
            "Under five minutes: exploratory summary only, excluded from relationships and personal baselines.",
          )}
        </p>
      )}
    </>
  );
}
function pulseReason(reason: string, lang: Lang) {
  const labels: Record<string, [string, string]> = {
    ok: [
      "可見穩定週期，仍需裝置驗證",
      "Stable periodic signal; device validation still needed",
    ],
    coverage: [
      "影格或時長不足，請在前景分頁重測",
      "Insufficient frames/duration; retry in the foreground",
    ],
    lighting: [
      "光線過暗或過亮，請調整後重測",
      "Too dark or bright; adjust lighting and retry",
    ],
    motion: [
      "動作偏多，請對準並保持不動",
      "Too much motion; align and hold still",
    ],
    flat: [
      "未取得足夠光學變化，請重新對準額頭",
      "No useful optical variation; realign forehead",
    ],
    periodicity: [
      "週期不穩定，請檢查光線與動作後重測",
      "Unstable periodicity; check lighting/motion and retry",
    ],
    synthetic: ["模擬範例", "Synthetic example"],
  };
  const label = labels[reason];
  return label
    ? txt(lang, ...label)
    : txt(lang, "無法判讀，請重測", "Insufficient signal; retry");
}
function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="measurement-metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
