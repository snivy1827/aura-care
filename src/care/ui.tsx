import { useEffect, useRef, useState, type ReactNode } from "react";
import { Activity, HeartHandshake, Wind, X } from "lucide-react";
import { score } from "./storage";
import { txt, type CheckIn, type Lang } from "./types";

export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const items = () =>
      [
        ...(ref.current?.querySelectorAll<HTMLElement>(
          'button, a[href], input, select, textarea, [tabindex="0"]',
        ) ?? []),
      ].filter((e) => !e.hasAttribute("disabled"));
    items()[0]?.focus();
    const listener = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "Tab") {
        const list = items(),
          first = list[0],
          last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", listener);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", listener);
      previous?.focus();
    };
  }, [close]);
  return (
    <div
      className="modal-scrim"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        ref={ref}
      >
        <div className="modal-heading">
          <h2 id="modal-title">{title}</h2>
          <button
            className="icon-button"
            onClick={close}
            aria-label="Close / 關閉"
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
export function SafetyContent({ lang }: { lang: Lang }) {
  return (
    <div className="safety-content">
      <span className="icon-tile peach">
        <HeartHandshake size={25} />
      </span>
      <h3>
        {txt(
          lang,
          "如果你現在不安全，先找真人協助。",
          "If you are not safe right now, reach a person first.",
        )}
      </h3>
      <p>
        {txt(
          lang,
          "若有立即危險，請聯絡所在地緊急服務，或請身邊可信任的人陪伴你，協助前往就近的急診。",
          "If there is immediate danger, contact your local emergency services or ask someone you trust to stay with you and help you reach a nearby emergency department.",
        )}
      </p>
      <p>
        {txt(
          lang,
          "若暫無立即危險，也可以直接向職業健康或心理專業人員尋求支持。此原型沒有真人監看、通報或派遣功能，不要等待網站回應。",
          "You can also contact occupational health or a mental health professional. This prototype has no live monitoring, reporting or emergency dispatch. Do not wait for this site to respond.",
        )}
      </p>
    </div>
  );
}
export function Breathing({ lang }: { lang: Lang }) {
  const [seconds, setSeconds] = useState(0),
    [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(
      () =>
        setSeconds((s) => {
          if (s >= 59) {
            setRunning(false);
            return 60;
          }
          return s + 1;
        }),
      1000,
    );
    return () => clearInterval(timer);
  }, [running]);
  const inhale = seconds % 10 < 4;
  return (
    <div className="breathing">
      <p>
        {txt(
          lang,
          "給自己一小段安靜的時間。自然呼吸就好，不需要勉強配合。",
          "A small pause, just for you. Breathe naturally; there is no need to force the pace.",
        )}
      </p>
      <div
        className={`breath-orbit ${running ? (inhale ? "inhale" : "exhale") : ""}`}
      >
        <div>
          <Wind size={32} />
          <strong>
            {seconds === 60
              ? txt(lang, "謝謝你照顧自己", "A pause well taken")
              : running
                ? txt(
                    lang,
                    inhale ? "輕輕吸氣" : "慢慢吐氣",
                    inhale ? "Breathe in" : "Breathe out",
                  )
                : txt(lang, "準備好了嗎", "A moment to pause")}
          </strong>
        </div>
      </div>
      <p>
        {seconds} / 60 {txt(lang, "秒", "seconds")}
      </p>
      <button
        className="button primary"
        onClick={() => {
          if (seconds === 60) setSeconds(0);
          setRunning((r) => !r);
        }}
      >
        {running
          ? txt(lang, "暫停", "Pause")
          : txt(
              lang,
              seconds === 60 ? "再一次" : "開始／繼續",
              "Start / resume",
            )}
      </button>
      <p className="fine-print">
        {txt(
          lang,
          "若感到暈眩或不舒服，請停止並恢復自然呼吸。這是放鬆練習，不是治療。",
          "Stop if you feel dizzy or uncomfortable and return to natural breathing. This is a relaxation exercise, not treatment.",
        )}
      </p>
    </div>
  );
}
export function TrendChart({
  records,
  lang,
}: {
  records: CheckIn[];
  lang: Lang;
}) {
  const recent = records.slice(-14);
  if (!recent.length)
    return (
      <div className="empty-chart">
        <Activity size={30} />
        <h3>
          {txt(lang, "從第一筆紀錄開始", "Your story starts with one check-in")}
        </h3>
        <p>
          {txt(
            lang,
            "完成自評後，這裡會呈現你自己的變化。",
            "Complete a check-in to start seeing your own patterns.",
          )}
        </p>
      </div>
    );
  const points = recent.map((r, i) => ({
    x: 24 + (recent.length === 1 ? 200 : (i / (recent.length - 1)) * 576),
    y: 180 - ((score(r.values) - 1) / 4) * 144,
    r,
  }));
  const path = points.map((p, i) => `${i ? "L" : "M"} ${p.x} ${p.y}`).join(" ");
  return (
    <figure className="trend-figure">
      <svg
        viewBox="0 0 630 220"
        role="img"
        aria-label={txt(
          lang,
          "最近十四筆主觀自評趨勢，範圍一至五",
          "Last fourteen subjective check-ins, on a one-to-five scale",
        )}
      >
        <defs>
          <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#8c7ae6" stopOpacity=".23" />
            <stop offset="1" stopColor="#8c7ae6" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[1, 2, 3, 4, 5].map((v) => (
          <g key={v}>
            <line
              x1="24"
              x2="600"
              y1={180 - (v - 1) * 36}
              y2={180 - (v - 1) * 36}
              stroke="#e8e5ef"
              strokeDasharray="4 5"
            />
            <text x="613" y={185 - (v - 1) * 36} className="chart-label">
              {v}
            </text>
          </g>
        ))}
        <path
          d={`${path} L ${points.at(-1)!.x} 190 L ${points[0].x} 190 Z`}
          fill="url(#trend-fill)"
        />
        <path
          d={path}
          stroke="#8e75bf"
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap="round"
          fill="none"
        />
        {points.map((p) => (
          <circle
            key={p.r.id}
            cx={p.x}
            cy={p.y}
            r="4"
            fill="#fff"
            stroke="#8e75bf"
            strokeWidth="2"
          >
            <title>
              {p.r.date}: {score(p.r.values)}/5
            </title>
          </circle>
        ))}
        {[points[0], ...(points.length > 1 ? [points.at(-1)!] : [])].map(
          (p, i) => (
            <text
              key={i}
              x={p.x}
              y="216"
              textAnchor={i ? "end" : "start"}
              className="chart-label"
            >
              {p.r.date.slice(5).replace("-", "/")}
            </text>
          ),
        )}
      </svg>
      <figcaption>
        {txt(
          lang,
          "五項自評平均（1–5），不代表疾病或診斷。",
          "Average of five self-report items (1–5), not a diagnosis.",
        )}
      </figcaption>
      <details className="data-details">
        <summary>{txt(lang, "查看圖表資料", "View chart data")}</summary>
        <table>
          <thead>
            <tr>
              <th>{txt(lang, "日期", "Date")}</th>
              <th>{txt(lang, "平均", "Average")}</th>
              <th>{txt(lang, "來源", "Source")}</th>
            </tr>
          </thead>
          <tbody>
            {recent.map((r) => (
              <tr key={r.id}>
                <td>{r.date}</td>
                <td>{score(r.values)}/5</td>
                <td>
                  {r.simulated
                    ? txt(lang, "模擬", "Synthetic")
                    : txt(lang, "展示輸入", "Demo input")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
