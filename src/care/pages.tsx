import { useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  Download,
  Heart,
  HeartHandshake,
  Leaf,
  LockKeyhole,
  MessageCircle,
  Moon,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Users,
  Wind,
} from "lucide-react";
import { DIMENSIONS, TOPICS } from "./data";
import { classify, hasSafetyLanguage, TRAINING, type Routing } from "./model";
import { cohortSummary, localDate, MIN_COHORT, score } from "./storage";
import {
  tr,
  txt,
  type CheckIn,
  type Hospital,
  type Lang,
  type Resource,
  type SavedState,
  type Topic,
} from "./types";
import { SafetyContent, TrendChart } from "./ui";
export type Page =
  | "home"
  | "checkin"
  | "measurements"
  | "relationships"
  | "resources"
  | "insights"
  | "privacy"
  | "about"
  | "integration";

export function HomePage({
  lang,
  records,
  navigate,
  breathing,
  sleep,
  findSupport,
  bookings,
  removeBooking,
  hospital,
}: {
  lang: Lang;
  records: CheckIn[];
  navigate: (p: Page) => void;
  breathing: () => void;
  sleep: () => void;
  findSupport: (topic: Topic) => void;
  bookings: SavedState["bookings"];
  removeBooking: (id: string) => void;
  hospital: Hospital;
}) {
  const last = records.at(-1),
    today = records.find((r) => r.date === localDate());
  const lowest = today ? today.values.indexOf(Math.min(...today.values)) : -1;
  const nextTopic: Topic =
    lowest === 1
      ? "sleep"
      : lowest === 2 || lowest === 3
        ? "workload"
        : "emotions";
  return (
    <>
      <div className="home-top-grid">
        <section className="hero-card">
          <div className="hero-copy">
            <span className="tag light">
              <Leaf size={13} />
              {txt(lang, "留一點空間給自己", "A MOMENT FOR YOURSELF")}
            </span>
            <h2>
              {today
                ? txt(
                    lang,
                    "謝謝你，\n今天有照顧自己。",
                    "You made space\nfor yourself today.",
                  )
                : txt(
                    lang,
                    "照顧世界之前，\n先照顧一下自己。",
                    "You care for others.\nLet’s care for you, too.",
                  )}
            </h2>
            <p>
              {today
                ? txt(
                    lang,
                    "紀錄不需要完美。\n願意留意自己，就是很好的開始。",
                    "It doesn’t have to be perfect.\nNoticing is a meaningful beginning.",
                  )
                : txt(
                    lang,
                    "五個簡單問題，記下此刻的你。\n一分鐘就好，這段時間屬於你。",
                    "Five gentle questions to notice how you feel.\nOne minute. This moment belongs to you.",
                  )}
            </p>
            <button
              className="button white"
              onClick={() => navigate("checkin")}
            >
              <Heart size={17} />
              {today
                ? txt(lang, "查看／更新今天的自評", "Review today’s check-in")
                : txt(lang, "開始今天的自評", "Start today’s check-in")}
            </button>
            <span className="hero-meta">
              <LockKeyhole size={13} />
              {txt(lang, "不會傳送至伺服器", "No server upload")}
            </span>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="art-orbit orbit-one" />
            <div className="art-orbit orbit-two" />
            <div className="art-orbit orbit-three" />
            <div className="art-petal petal-a" />
            <div className="art-petal petal-b" />
            <div className="art-petal petal-c" />
            <div className="art-center">
              <Heart size={45} strokeWidth={1.5} />
            </div>
            <span className="art-star star-a">✦</span>
            <span className="art-star star-b">✦</span>
            <span className="art-caption">
              a little room
              <br />
              to breathe.
            </span>
          </div>
        </section>
        <section className="panel today-panel">
          <div className="card-heading">
            <h2>{txt(lang, "此刻的你", "Your latest check-in")}</h2>
            <span className="icon-tile mint">
              <Sun size={18} />
            </span>
          </div>
          {last ? (
            <>
              <div className="wellbeing-value">
                <strong>{score(last.values).toFixed(1)}</strong>
                <span>/ 5</span>
                <span className="tag muted">
                  {last.simulated
                    ? txt(lang, "模擬紀錄", "Synthetic record")
                    : txt(lang, "展示輸入", "Demo input")}
                </span>
              </div>
              <p className="wellbeing-caption">
                {txt(lang, "主觀自評平均", "Self-report average")} ·{" "}
                {last.date.slice(5).replace("-", "/")}
              </p>
              <div className="mini-domains">
                {DIMENSIONS.map((d, i) => (
                  <div key={d.key}>
                    <span>{tr(d.label, lang)}</span>
                    <span
                      className="mini-bars"
                      aria-label={`${last.values[i]}/5`}
                    >
                      {[1, 2, 3, 4, 5].map((v) => (
                        <i
                          key={v}
                          className={v <= last.values[i] ? "filled" : ""}
                        />
                      ))}
                    </span>
                  </div>
                ))}
              </div>
              <p className="fine-print">
                {txt(
                  lang,
                  "這是感受紀錄，不是心理疾病篩檢。",
                  "A record of how you feel, not a mental health screening.",
                )}
              </p>
            </>
          ) : (
            <div className="small-empty">
              <Heart size={30} />
              <p>
                {txt(
                  lang,
                  "還沒有紀錄。從今天開始就好。",
                  "No records yet. Today is a good place to start.",
                )}
              </p>
            </div>
          )}
        </section>
      </div>
      {today &&
        lowest >= 0 &&
        today.values[lowest] <= 2 &&
        !today.immediateSupport &&
        !hasSafetyLanguage(today.note) && (
          <section
            className="next-step"
            aria-label={txt(
              lang,
              "自評後的下一步",
              "A next step after your check-in",
            )}
          >
            <span className="icon-tile mint">
              <Leaf size={22} />
            </span>
            <div>
              <strong>
                {txt(
                  lang,
                  `今天的「${tr(DIMENSIONS[lowest].label, lang)}」需要一些空間。`,
                  `A little room for ${tr(DIMENSIONS[lowest].label, lang).toLowerCase()} today.`,
                )}
              </strong>
              <p>
                {txt(
                  lang,
                  "這是依你剛才的回答提供的資源選項，不是診斷。下一步由你決定。",
                  "A resource option based on your own answer, not a diagnosis. You choose the next step.",
                )}
              </p>
            </div>
            <button
              className="button secondary"
              onClick={() => findSupport(nextTopic)}
            >
              {txt(
                lang,
                `看看${tr(TOPICS[nextTopic], lang)}支持`,
                `Explore ${tr(TOPICS[nextTopic], lang).toLowerCase()}`,
              )}
            </button>
          </section>
        )}
      <div className="section-heading">
        <h2>{txt(lang, "為自己，做一件小事", "A small step for yourself")}</h2>
        <span>{txt(lang, "依照你的步調就好", "AT YOUR OWN PACE")}</span>
      </div>
      <div className="quick-grid">
        {[
          {
            icon: MessageCircle,
            color: "lavender",
            zh: "想找個人聊聊",
            en: "Someone to talk to",
            subZh: "找到院內保密支持資源",
            subEn: "Find confidential hospital support",
            action: () => navigate("resources"),
          },
          {
            icon: Wind,
            color: "mint",
            zh: "給自己一分鐘",
            en: "A moment to breathe",
            subZh: "一段不必趕進度的時間",
            subEn: "One minute with nowhere to rush",
            action: breathing,
          },
          {
            icon: Moon,
            color: "peach",
            zh: "好好休息一下",
            en: "Make room for rest",
            subZh: "探索輪班與睡眠支持",
            subEn: "Explore sleep and shift support",
            action: sleep,
          },
        ].map((q) => (
          <button className="quick-card" key={q.en} onClick={q.action}>
            <span className={`icon-tile ${q.color}`}>
              <q.icon size={23} />
            </span>
            <span>
              <strong>{txt(lang, q.zh, q.en)}</strong>
              <small>{txt(lang, q.subZh, q.subEn)}</small>
            </span>
            <ChevronRight size={18} />
          </button>
        ))}
      </div>
      <div className="home-bottom-grid">
        <section className="panel trend-panel">
          <div className="card-heading">
            <div>
              <h2>{txt(lang, "最近的自己", "Your recent rhythm")}</h2>
              <p>
                {txt(
                  lang,
                  "最近 14 筆 · 留意變化，不急著下結論",
                  "Last 14 entries · Notice patterns without jumping to conclusions",
                )}
              </p>
            </div>
            <span className="legend">
              <i />
              {txt(lang, "自評平均", "Self-report average")}
            </span>
          </div>
          <TrendChart records={records} lang={lang} />
        </section>
        <section className="panel support-panel">
          <span className="tag muted">
            {txt(lang, "支持，一直都在", "SUPPORT IS WITHIN REACH")}
          </span>
          <div className="support-illustration" aria-hidden="true">
            <HeartHandshake size={59} strokeWidth={1.25} />
            <span />
            <i />
          </div>
          <h2>
            {txt(
              lang,
              "不必等到撐不住，\n才值得被支持。",
              "You deserve support,\neven before it feels too much.",
            )}
          </h2>
          <p>
            {txt(
              lang,
              "從一次詢問開始，由你決定下一步。",
              "Start with a question. You decide what comes next.",
            )}
          </p>
          <button
            className="button secondary"
            onClick={() => navigate("resources")}
          >
            {txt(lang, "看看有哪些支持", "Explore support")}
            <ChevronRight size={16} />
          </button>
        </section>
      </div>
      {bookings.length > 0 && (
        <section className="panel booking-list">
          <div className="card-heading">
            <h2>{txt(lang, "我的模擬預約", "My simulated bookings")}</h2>
            <span className="tag muted">DEMO ONLY</span>
          </div>
          {bookings.map((b) => {
            const r = hospital.resources.find((r) => r.id === b.resource);
            return (
              <div className="booking-row" key={b.id}>
                <CalendarDays size={19} />
                <div>
                  <strong>{r ? tr(r.title, lang) : b.resource}</strong>
                  <p>
                    {r && tr(r.nextSlot, lang)} ·{" "}
                    {txt(lang, "未送出真實預約", "No real appointment made")}
                  </p>
                </div>
                <button
                  className="text-button"
                  onClick={() => removeBooking(b.id)}
                >
                  {txt(lang, "移除", "Remove")}
                </button>
              </div>
            );
          })}
        </section>
      )}
    </>
  );
}

export function CheckInPage({
  lang,
  today,
  save,
  privacy,
}: {
  lang: Lang;
  today: CheckIn | undefined;
  save: (values: number[], note: string, immediate: boolean) => void;
  privacy: () => void;
}) {
  const [answers, setAnswers] = useState<(number | null)[]>(
      today?.values ?? [null, null, null, null, null],
    ),
    [note, setNote] = useState(today?.note ?? ""),
    [consent, setConsent] = useState(false),
    [immediate, setImmediate] = useState(today?.immediateSupport ?? false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (answers.some((v) => v === null) || !consent) return;
    save(answers as number[], note.trim(), immediate);
  };
  return (
    <div className="form-layout">
      <form className="panel checkin-form" onSubmit={submit}>
        <div className="card-heading">
          <div>
            <span className="tag muted">
              {txt(
                lang,
                "自我覺察 · 非診斷量表",
                "SELF-REFLECTION · NOT A CLINICAL SCALE",
              )}
            </span>
            <h2>
              {txt(lang, "現在的你，感覺如何？", "How are things, right now?")}
            </h2>
          </div>
          <span className="completion-count">
            {answers.filter((v) => v !== null).length}/5
          </span>
        </div>
        <div className="form-progress" aria-hidden="true">
          <i
            style={{
              width: `${answers.filter((v) => v !== null).length * 20}%`,
            }}
          />
        </div>
        {DIMENSIONS.map((d, i) => (
          <fieldset className="question" key={d.key}>
            <legend>
              <span className="question-number">0{i + 1}</span>
              {tr(d.question, lang)}
            </legend>
            <div className="scale-options">
              {[1, 2, 3, 4, 5].map((v) => (
                <label
                  className={`scale-option ${answers[i] === v ? "chosen" : ""}`}
                  key={v}
                >
                  <input
                    type="radio"
                    name={d.key}
                    value={v}
                    checked={answers[i] === v}
                    onChange={() =>
                      setAnswers((a) => a.map((old, j) => (i === j ? v : old)))
                    }
                    required
                  />
                  <span>{v}</span>
                </label>
              ))}
            </div>
            <div className="scale-labels">
              <span>{tr(d.low, lang)}</span>
              <span>{tr(d.high, lang)}</span>
            </div>
          </fieldset>
        ))}
        <label className="field-label" htmlFor="checkin-note">
          {txt(lang, "想留下什麼嗎？", "Anything you want to note?")}
          <span>
            {txt(lang, "選填 · 請用虛構資料", "Optional · fictional data only")}
          </span>
        </label>
        <textarea
          id="checkin-note"
          value={note}
          maxLength={500}
          onChange={(e) => setNote(e.target.value)}
          placeholder={txt(
            lang,
            "例如：今天連續值班，想替自己保留一段休息時間。",
            "For example: A long shift today. I want to make room for a proper break.",
          )}
        />
        <div className="character-count">{note.length}/500</div>
        <label className="checkbox-row safety-check">
          <input
            type="checkbox"
            checked={immediate}
            onChange={(e) => setImmediate(e.target.checked)}
          />
          <span>
            {txt(
              lang,
              "我現在有立即安全疑慮，需要優先找人協助。",
              "I have an immediate safety concern and need help first.",
            )}
          </span>
        </label>
        {immediate && <SafetyContent lang={lang} />}
        <label className="checkbox-row consent-row">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            required
          />
          <span>
            {txt(
              lang,
              "我了解這是展示原型，輸入只保存在此瀏覽器，沒有真正的帳號或權限保護；我只使用虛構資料。",
              "I understand this is a demo with browser-local storage and no real account or access controls. I am using fictional information only.",
            )}
          </span>
        </label>
        <div className="form-actions">
          <button
            className="text-button"
            type="button"
            onClick={() => {
              setAnswers([2, 1, 2, 2, 4]);
              setNote(
                txt(
                  lang,
                  "示範：連續夜班後睡不安穩，想找輪班休息的支持。",
                  "Demo: I cannot sleep after consecutive night shifts and would like recovery support.",
                ),
              );
              setConsent(false);
            }}
          >
            {txt(lang, "填入夜班示範", "Night-shift example")}
          </button>
          <button className="button primary" type="submit">
            <CheckCircle2 size={17} />
            {txt(
              lang,
              today ? "更新今天的自評" : "保存今天的自評",
              today ? "Update today’s check-in" : "Save today’s check-in",
            )}
          </button>
        </div>
      </form>
      <aside className="form-aside">
        <div className="panel gentle-note">
          <span className="icon-tile lavender">
            <Leaf size={24} />
          </span>
          <h3>
            {txt(lang, "不用急著變好。", "No need to rush feeling better.")}
          </h3>
          <p>
            {txt(
              lang,
              "這不是考試，也不是診斷。它只是幫你停一下，知道自己今天在哪裡。",
              "This is not a test or a diagnosis. It is a pause to notice where you are today.",
            )}
          </p>
          <hr />
          <strong>{txt(lang, "誰可以看見？", "Who can see this?")}</strong>
          <p>
            {txt(
              lang,
              "此原型不會上傳回答。同一瀏覽器的其他使用者仍可能看到本機資料，請勿輸入真實健康資訊。",
              "This prototype does not upload your answers. Other people using this browser may still access local data. Do not enter real health information.",
            )}
          </p>
          <button className="text-button" type="button" onClick={privacy}>
            {txt(lang, "了解資料保存", "Understand storage")}
          </button>
        </div>
      </aside>
    </div>
  );
}

export function ResourcesPage({
  lang,
  hospital,
  book,
  initialTopic = "all",
}: {
  lang: Lang;
  hospital: Hospital;
  book: (r: Resource) => void;
  initialTopic?: Topic | "all";
}) {
  const [query, setQuery] = useState(""),
    [routing, setRouting] = useState<Routing | null>(null),
    [safety, setSafety] = useState(false),
    [topic, setTopic] = useState<Topic | "all">(initialTopic);
  const search = (value = query) => {
    if (!value.trim()) {
      setRouting(null);
      setSafety(false);
      return;
    }
    const urgent = hasSafetyLanguage(value);
    setSafety(urgent);
    setRouting(urgent ? null : classify(value));
    setTopic("all");
  };
  const list = safety
    ? []
    : hospital.resources
        .filter((r) => topic === "all" || r.topic === topic)
        .sort(
          (a, b) =>
            Number(b.topic === routing?.topic) -
            Number(a.topic === routing?.topic),
        );
  return (
    <>
      <section className="navigator-panel">
        <div className="navigator-title">
          <span className="icon-tile lavender">
            <Sparkles size={23} />
          </span>
          <div>
            <h2>
              {txt(
                lang,
                "用你的話，找到支持",
                "Your words. A helpful next step.",
              )}
            </h2>
            <p>
              {txt(
                lang,
                "本機機器學習分類＋院內來源檢索 · 不傳送文字、不判斷疾病",
                "Local ML routing + hospital sources · No text upload, no diagnosis",
              )}
            </p>
          </div>
          <span className="tag model-tag">LOCAL AI</span>
        </div>
        <form
          className="search-form"
          onSubmit={(e) => {
            e.preventDefault();
            search();
          }}
        >
          <label className="sr-only" htmlFor="resource-query">
            {txt(lang, "說說你需要的支持", "Describe the support you need")}
          </label>
          <Search size={20} />
          <input
            id="resource-query"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            maxLength={500}
            placeholder={txt(
              lang,
              "例如：最近夜班後一直睡不著…",
              "For example: I cannot sleep after night shifts…",
            )}
          />
          <button className="button primary" type="submit">
            {txt(lang, "找支持", "Find support")}
          </button>
        </form>
        <div className="suggestions">
          <span>{txt(lang, "試著說：", "TRY:")}</span>
          {(lang === "zh"
            ? ["夜班後睡不著", "工作量太大沒時間休息", "想找心理師聊聊"]
            : [
                "I cannot sleep after night shifts",
                "Too much overtime and no breaks",
                "I would like to talk to a counsellor",
              ]
          ).map((q) => (
            <button
              key={q}
              onClick={() => {
                setQuery(q);
                search(q);
              }}
            >
              {q}
            </button>
          ))}
        </div>
        {routing && (
          <div className="routing-result" role="status">
            <CheckCircle2 size={19} />
            <div>
              <strong>
                {routing.uncertain
                  ? txt(
                      lang,
                      "目前不確定你的需求，先看看所有選項。",
                      "I’m not sure which topic fits. Let’s keep all options open.",
                    )
                  : txt(
                      lang,
                      `先從「${tr(TOPICS[routing.topic], lang)}」開始看看。`,
                      `A place to start: ${tr(TOPICS[routing.topic], lang)}.`,
                    )}
              </strong>
              <p>
                {routing.uncertain
                  ? txt(
                      lang,
                      "你可以選擇下方主題，或補充更具體的需要。",
                      "Choose a topic below or add a little more detail.",
                    )
                  : txt(
                      lang,
                      `參考字詞：${routing.evidence.join("、")}。這是資源主題分類，並非心理評估。`,
                      `Text clues: ${routing.evidence.join(", ")}. This classifies resource topics, not mental health.`,
                    )}
              </p>
            </div>
          </div>
        )}
        {safety && (
          <div role="alert">
            <SafetyContent lang={lang} />
          </div>
        )}
      </section>
      <div className="resource-toolbar">
        <div>
          <h2>
            {tr(hospital.short, lang)}
            {txt(lang, "的支持資源", " support directory")}
          </h2>
          <p>
            {txt(
              lang,
              "所有服務、時段與機構均為虛構示範。",
              "All services, slots and institutions are fictional examples.",
            )}
          </p>
        </div>
        <span className="source-count">
          <Building2 size={15} />
          {list.length} {txt(lang, "項資源", "resources")}
        </span>
      </div>
      <div
        className="topic-filters"
        aria-label={txt(lang, "資源主題", "Resource topics")}
      >
        <button
          className={topic === "all" ? "selected" : ""}
          onClick={() => setTopic("all")}
        >
          {txt(lang, "全部", "All")}
        </button>
        {Object.entries(TOPICS)
          .filter(([k]) => k !== "general")
          .map(([k, label]) => (
            <button
              key={k}
              className={topic === k ? "selected" : ""}
              onClick={() => setTopic(k as Topic)}
            >
              {tr(label, lang)}
            </button>
          ))}
      </div>
      <div className="resource-grid">
        {list.map((r) => (
          <article
            className={`panel resource-card ${routing?.topic === r.topic ? "recommended" : ""}`}
            key={r.id}
          >
            <div className="resource-topline">
              <span className="tag muted">{tr(TOPICS[r.topic], lang)}</span>
              {routing?.topic === r.topic && (
                <span className="recommended-label">
                  <Sparkles size={13} />
                  {txt(lang, "與需求相關", "Relevant to your query")}
                </span>
              )}
            </div>
            <h3>{tr(r.title, lang)}</h3>
            <p className="resource-description">{tr(r.description, lang)}</p>
            <div className="resource-facts">
              <div>
                <Users size={16} />
                <span>{tr(r.format, lang)}</span>
              </div>
              <div>
                <CalendarDays size={16} />
                <span>{tr(r.hours, lang)}</span>
              </div>
              <div>
                <ShieldCheck size={16} />
                <span>{tr(r.access, lang)}</span>
              </div>
            </div>
            <div className="resource-source">
              <BookOpen size={14} />
              <div>
                {tr(r.source, lang)}
                <small>
                  {txt(lang, "資料更新", "Updated")} {r.updated}
                </small>
              </div>
            </div>
            <button className="button secondary" onClick={() => book(r)}>
              {txt(lang, "查看服務與模擬預約", "Details & simulated booking")}
              <ChevronRight size={15} />
            </button>
          </article>
        ))}
      </div>
      <div className="method-note">
        <CircleHelp size={17} />
        <p>
          {txt(
            lang,
            "模型只分類支持主題，再從目前醫院的模擬服務清單找選項。使用合成中英文例句訓練的 Naive Bayes 分類器，不生成療法或醫療建議。",
            "The model classifies support topics and retrieves services from this hospital’s synthetic directory. It uses Naive Bayes trained on synthetic bilingual examples, without generating treatments or medical advice.",
          )}
        </p>
      </div>
    </>
  );
}

export function InsightsPage({
  lang,
  hospital,
}: {
  lang: Lang;
  hospital: Hospital;
}) {
  const [department, setDepartment] = useState("all"),
    [shift, setShift] = useState("all"),
    c = cohortSummary(hospital.id, department, shift);
  if (!["qingchuan", "harbor"].includes(hospital.id))
    return (
      <section className="panel suppression">
        <h2>
          {txt(
            lang,
            "此醫院尚未設定統計資料。",
            "No aggregate data configured for this hospital.",
          )}
        </h2>
        <p>
          {txt(
            lang,
            "目前只有兩家範例醫院提供獨立合成統計。新增資源清單不會自動產生員工統計。",
            "Only the two sample hospitals have synthetic aggregate fixtures. Adding a directory does not generate employee statistics.",
          )}
        </p>
      </section>
    );
  return (
    <>
      <div className="alert info">
        <ShieldCheck size={21} />
        <div>
          <strong>
            {txt(
              lang,
              "院方示範視角 · 獨立的模擬統計",
              "Hospital demo view · separate synthetic aggregates",
            )}
          </strong>
          <p>
            {txt(
              lang,
              "此處不讀取個人自評。角色切換只是展示，並非正式登入或權限控制。",
              "This view never reads personal check-ins. Role switching is a demonstration, not authentication or access control.",
            )}
          </p>
        </div>
      </div>
      <section className="panel insight-filters">
        <div>
          <label htmlFor="department-select">
            {txt(lang, "部門", "Department")}
          </label>
          <select
            id="department-select"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          >
            <option value="all">{txt(lang, "全院", "All departments")}</option>
            <option value="nursing">{txt(lang, "護理部", "Nursing")}</option>
            <option value="admin">
              {txt(lang, "行政支援", "Administration")}
            </option>
          </select>
        </div>
        <div>
          <label htmlFor="shift-select">{txt(lang, "班別", "Shift")}</label>
          <select
            id="shift-select"
            value={shift}
            onChange={(e) => setShift(e.target.value)}
          >
            <option value="all">{txt(lang, "全部班別", "All shifts")}</option>
            <option value="night">{txt(lang, "夜班", "Night shift")}</option>
            <option value="day">{txt(lang, "日班", "Day shift")}</option>
          </select>
        </div>
        <span className="tag muted">
          {txt(lang, "固定合成資料", "SYNTHETIC FIXTURES")}
        </span>
      </section>
      {c.suppressed ? (
        <section className="panel suppression" role="status">
          <span className="icon-tile lavender">
            <LockKeyhole size={32} />
          </span>
          <h2>
            {txt(
              lang,
              "這個群組太小，我們選擇不顯示。",
              "This group is too small to display.",
            )}
          </h2>
          <p>
            {txt(
              lang,
              `少於 ${MIN_COHORT} 人的群組，隱藏人數、平均與分項統計。請擴大篩選條件。`,
              `Groups with fewer than ${MIN_COHORT} people hide their count, average and domain statistics. Broaden your filters.`,
            )}
          </p>
          <p className="fine-print">
            {txt(
              lang,
              "這是原型規則。正式系統仍需防範重複查詢與差分推知。",
              "This is a prototype rule. Production also needs protection against repeated-query and differencing attacks.",
            )}
          </p>
        </section>
      ) : (
        <>
          <div className="insight-kpis">
            <section className="panel">
              <span>{txt(lang, "模擬參與人數", "Synthetic participants")}</span>
              <strong>
                {c.n}
                <small>{txt(lang, "人", "people")}</small>
              </strong>
              <p>
                {txt(
                  lang,
                  "不顯示姓名與個人明細",
                  "No names or individual records",
                )}
              </p>
            </section>
            <section className="panel">
              <span>{txt(lang, "主觀自評平均", "Self-report average")}</span>
              <strong>
                {c.mean}
                <small>/5</small>
              </strong>
              <p>
                {txt(
                  lang,
                  "示範指標，沒有臨床切點",
                  "Demo indicator; no clinical cutoff",
                )}
              </p>
            </section>
            <section className="panel">
              <span>
                {txt(lang, "值得討論的工作條件", "A condition to explore")}
              </span>
              <strong className="text-kpi">
                {txt(lang, "休息空間", "Room to recover")}
              </strong>
              <p>
                {txt(
                  lang,
                  "開啟討論，不判定因果",
                  "A conversation starter, not causation",
                )}
              </p>
            </section>
          </div>
          <div className="insight-content">
            <section className="panel">
              <div className="card-heading">
                <h2>
                  {txt(
                    lang,
                    "哪些地方需要更多空間？",
                    "Where could more support help?",
                  )}
                </h2>
                <span className="tag muted">DEMO</span>
              </div>
              <div className="domain-chart">
                {DIMENSIONS.map((d, i) => (
                  <div key={d.key}>
                    <span>{tr(d.label, lang)}</span>
                    <div>
                      <i style={{ width: `${(c.domains[i] / 5) * 100}%` }} />
                    </div>
                    <strong>{c.domains[i].toFixed(1)}</strong>
                  </div>
                ))}
              </div>
              <p className="fine-print">
                {txt(
                  lang,
                  "固定合成示例，不代表任何真實醫院或員工。",
                  "Fixed synthetic examples, not real hospital or staff data.",
                )}
              </p>
            </section>
            <section className="panel action-note">
              <span className="icon-tile mint">
                <Leaf size={25} />
              </span>
              <h2>
                {txt(
                  lang,
                  "把焦點放在可以改善的環境。",
                  "Focus on conditions we can improve.",
                )}
              </h2>
              <p>
                {txt(
                  lang,
                  "與員工一起討論保護休息、工作分配、輪班安排，以及支持服務是否真的容易使用。",
                  "Discuss protected breaks, workload allocation, shift arrangements and access to support with staff.",
                )}
              </p>
              <a
                href="https://www.who.int/publications/i/item/9789240053052"
                target="_blank"
                rel="noreferrer"
              >
                {txt(
                  lang,
                  "WHO 職場心理健康指引",
                  "WHO mental health at work guidelines",
                )}
                <ArrowUpRight size={15} />
              </a>
            </section>
          </div>
        </>
      )}
    </>
  );
}

export function PrivacyPage({
  lang,
  state,
  reload,
  remove,
  message,
}: {
  lang: Lang;
  state: SavedState;
  reload: () => void;
  remove: () => void;
  message: (s: string) => void;
}) {
  const cards = [
    {
      icon: LockKeyhole,
      title: txt(lang, "保存在你的瀏覽器", "Stored in your browser"),
      body: txt(
        lang,
        "自評、備註、量測摘要與模擬預約使用 localStorage。影片與原始心搏間期不保存；沒有伺服器同步，換裝置或清除瀏覽器資料後不會保留。",
        "Check-ins, notes, measurement summaries and simulated bookings use localStorage. Video and raw intervals are not saved. There is no server sync; changing devices or clearing browser data removes access.",
      ),
    },
    {
      icon: ShieldCheck,
      title: txt(lang, "不傳送給模型服務", "No model-service upload"),
      body: txt(
        lang,
        "分類模型在裝置執行。此應用不會把回答或搜尋文字送給第三方 AI API。公開主機仍可能保存一般連線紀錄。",
        "The model runs on-device. This app does not send answers or search text to third-party AI APIs. The public host may still keep ordinary connection logs.",
      ),
    },
    {
      icon: Users,
      title: txt(lang, "展示角色不等於權限保護", "Demo roles are not security"),
      body: txt(
        lang,
        "同一瀏覽器可切換所有示範角色，亦可讀取本機資料。這不是加密健康資料庫，請只用虛構內容。",
        "Anyone using this browser can switch demo roles or inspect local data. This is not an encrypted health database. Use fictional content only.",
      ),
    },
    {
      icon: Building2,
      title: txt(
        lang,
        "院方統計與個人輸入分開",
        "Hospital fixtures are separate",
      ),
      body: txt(
        lang,
        "院方洞察使用獨立固定的合成統計。少於五人的群組隱藏統計，但不宣稱正式匿名保證。",
        "Hospital insights use fixed synthetic aggregates, not your check-ins. Small groups are suppressed, without claiming production anonymity guarantees.",
      ),
    },
  ];
  const download = () => {
    const blob = new Blob(
        [
          JSON.stringify(
            {
              ...state,
              exportedAt: new Date().toISOString(),
              notice:
                "Fictional hospitals. Synthetic fixtures, locally measured and user-imported records are labelled separately. Not diagnosis. This export may contain personal measurements; review before sharing.",
            },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
      url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = `aura-care-demo-${localDate()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    message(
      txt(lang, "已匯出此瀏覽器的展示資料。", "Browser demo data exported."),
    );
  };
  return (
    <>
      <div className="privacy-grid">
        {cards.map((c) => (
          <section className="panel privacy-card" key={c.title}>
            <span className="icon-tile lavender">
              <c.icon size={23} />
            </span>
            <h2>{c.title}</h2>
            <p>{c.body}</p>
          </section>
        ))}
      </div>
      <section className="panel data-controls">
        <h2>{txt(lang, "資料控制", "Data controls")}</h2>
        <p>
          {txt(
            lang,
            `此瀏覽器有 ${state.checkins.length} 筆自評、${state.measurements.length} 筆量測紀錄、${state.bookings.length} 筆模擬預約，包含所有示範醫院與角色。匯出可能包含個人實測資料，分享前請檢查。`,
            `This browser contains ${state.checkins.length} check-ins, ${state.measurements.length} measurements and ${state.bookings.length} simulated bookings across all demo hospitals/personas. Review personal measurements before sharing an export.`,
          )}
        </p>
        <div className="data-buttons">
          <button className="button secondary" onClick={download}>
            <Download size={16} />
            {txt(lang, "匯出資料", "Export data")}
          </button>
          <button className="button secondary" onClick={reload}>
            <RotateCcw size={16} />
            {txt(lang, "重載示範資料", "Reload examples")}
          </button>
          <button className="button danger" onClick={remove}>
            <Trash2 size={16} />
            {txt(lang, "清除所有紀錄", "Delete all records")}
          </button>
        </div>
      </section>
    </>
  );
}

export function AboutPage({ lang, tour }: { lang: Lang; tour: () => void }) {
  return (
    <>
      <section className="panel about-hero">
        <span className="tag muted">HEALTHCARE · STEM2CONNECT 2026</span>
        <h2>
          {txt(
            lang,
            "各院可自行部署的員工健康支持入口。",
            "A starting point for every hospital’s staff support portal.",
          )}
        </h2>
        <p>
          {txt(
            lang,
            "AURA Care 結合注意力實測、鏡頭脈搏、心電／穿戴間期匯入與睡眠班表關聯，再連到院內支持。各醫院可替換資源清單並自行部署。兩家虛構醫院展示資料界面；不是已上線的院內監測系統。",
            "AURA Care combines measured attention, camera pulse, ECG/wearable interval import and sleep/shift relationships with hospital support navigation. Hospitals can replace the directory and deploy their own version. Two fictional hospitals demonstrate the interface; this is not an operational hospital monitoring service.",
          )}
        </p>
        <button className="button primary" onClick={tour}>
          {txt(lang, "開始評審導覽", "Start judge’s tour")}
        </button>
      </section>
      <div className="about-grid">
        <section className="panel">
          <h2>{txt(lang, "AI 的角色", "The role of AI")}</h2>
          <p>
            {txt(
              lang,
              `以 ${Object.values(TRAINING).flat().length} 筆合成中英文例句訓練的多項式 Naive Bayes 分類器，辨識五種支持主題，並從目前醫院的服務清單提供選項。`,
              `A multinomial Naive Bayes classifier trained on ${Object.values(TRAINING).flat().length} synthetic bilingual examples routes text into five support topics, retrieving services only from the selected hospital’s directory.`,
            )}
          </p>
          <ul>
            <li>
              {txt(
                lang,
                "不確定時不硬猜，也能手動選主題。",
                "Uncertain queries keep all topics open; manual choice stays available.",
              )}
            </li>
            <li>
              {txt(
                lang,
                "安全關鍵字規則先行，但會漏判與誤判，不能取代人工安全評估。",
                "Safety keyword rules run first, but can miss or misread needs and cannot replace human assessment.",
              )}
            </li>
            <li>
              {txt(
                lang,
                "不診斷、不推估疾病機率、不生成治療或藥物建議。",
                "No diagnoses, disease probabilities, treatment or medication generation.",
              )}
            </li>
          </ul>
        </section>
        <section className="panel">
          <h2>{txt(lang, "自評方法與限制", "Self-report method & limits")}</h2>
          <p>
            {txt(
              lang,
              "五項自訂反思題目：心情、睡眠、精力、休息空間、支持感；每項 1–5，顯示算術平均。這不是 WHO-5 或其他經驗證量表，沒有臨床切點。",
              "Five custom reflection items cover mood, sleep, energy, room to recover and support. Each uses a 1–5 scale; we show the arithmetic average. This is not WHO-5 or another validated scale and has no clinical cutoffs.",
            )}
          </p>
          <p>
            {txt(
              lang,
              "尚未做員工試用、臨床驗證或院內串接。效果與需求仍待訪談和實測。",
              "No staff usability study, clinical validation or hospital integration has been conducted. Impact and needs remain hypotheses for evaluation.",
            )}
          </p>
          <a
            href="https://www.who.int/publications/i/item/9789240053052"
            target="_blank"
            rel="noreferrer"
          >
            {txt(
              lang,
              "參考：WHO 職場心理健康指引",
              "Reference: WHO mental health at work guidelines",
            )}
            <ArrowUpRight size={14} />
          </a>
        </section>
        <section className="panel">
          <h2>
            {txt(
              lang,
              "給醫院的導入起點",
              "A starting point for hospital teams",
            )}
          </h2>
          <p>
            {txt(
              lang,
              "共用入口流程，替換各院服務清單。標準化資料欄位包含名稱、主題、使用條件、來源與更新日期，讓院方能從小規模清單開始。",
              "Reuse the portal workflow and replace the hospital’s directory. Standard fields cover service names, topics, access conditions, sources and update dates, allowing teams to start with a small reviewed list.",
            )}
          </p>
          <p>
            {txt(
              lang,
              "現版可載入並驗證 JSON 資源設定；正式後端 API、登入與權限需由各院另外完成。OpenAI Codex 協助程式、文件與測試。",
              "This version loads and validates JSON resource configuration. Real backend APIs, identity and authorization require hospital-specific implementation. OpenAI Codex assisted coding, documentation and tests.",
            )}
          </p>
          <a
            href="https://github.com/snivy1827/aura-care/blob/main/docs/INTEGRATION.md"
            target="_blank"
            rel="noreferrer"
          >
            {txt(lang, "查看導入文件", "Read the integration guide")}
            <ArrowUpRight size={14} />
          </a>
        </section>
        <section className="panel">
          <h2>{txt(lang, "走向真實使用", "Towards real use")}</h2>
          <ul>
            <li>
              {txt(
                lang,
                "與員工和職業健康團隊訪談，驗證需求。",
                "Interview staff and occupational health teams to validate needs.",
              )}
            </li>
            <li>
              {txt(
                lang,
                "獨立情境測試模型，改善模糊需求與多語支援。",
                "Evaluate independent scenarios, ambiguous needs and multilingual support.",
              )}
            </li>
            <li>
              {txt(
                lang,
                "導入登入、後端權限、加密、稽核與同意管理。",
                "Add real authentication, backend authorization, encryption, audit and consent.",
              )}
            </li>
            <li>
              {txt(
                lang,
                "經院方審核後，以最小必要 API 串接院內資源。",
                "Integrate approved directories through minimal hospital APIs.",
              )}
            </li>
          </ul>
        </section>
      </div>
    </>
  );
}
