import { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  Activity,
  GitCompareArrows,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Heart,
  HeartHandshake,
  Home,
  LockKeyhole,
  Menu,
  Play,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { HOSPITALS, PERSONAS } from "./care/data";
import { jsonDirectoryProvider } from "./care/directory";
import { IntegrationPage } from "./care/IntegrationPage";
import { MeasurementPage } from "./care/MeasurementPage";
import { RelationshipsPage } from "./care/RelationshipsPage";
import { DataPage } from "./care/DataPage";
import { useData } from "./care/useData";
import { modeLabel } from "./care/dataLabels";
import { hasSafetyLanguage } from "./care/model";
import { currentRecords, localDate, upsertCheckIn } from "./care/storage";
import {
  tr,
  txt,
  type Lang,
  type Hospital,
  type Resource,
  type Topic,
} from "./care/types";
import {
  AboutPage,
  CheckInPage,
  HomePage,
  InsightsPage,
  ResourcesPage,
  type Page,
} from "./care/pages";
import { Breathing, Modal, SafetyContent } from "./care/ui";
import "./App.css";
const NAV = [
  { id: "home", icon: Home, zh: "我的日常", en: "My day" },
  {
    id: "measurements",
    icon: Activity,
    zh: "實際數據檢測",
    en: "Measurements",
  },
  {
    id: "relationships",
    icon: GitCompareArrows,
    zh: "數據關聯與紀錄",
    en: "Relationships & records",
  },
  { id: "checkin", icon: Heart, zh: "一分鐘自評", en: "Daily check-in" },
  { id: "resources", icon: Sparkles, zh: "尋找支持", en: "Find support" },
  { id: "insights", icon: Users, zh: "院方洞察", en: "Hospital insights" },
  { id: "privacy", icon: ShieldCheck, zh: "資料與隱私", en: "Data & privacy" },
  { id: "integration", icon: Building2, zh: "醫院導入", en: "For hospitals" },
] as const;
type ModalKind = "safety" | "breathing" | "tour" | null;
export default function App() {
  const [displayDate, setDisplayDate] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(
      () =>
        setDisplayDate((previous) => {
          const now = new Date();
          return localDate(previous) === localDate(now) ? previous : now;
        }),
      60000,
    );
    return () => clearInterval(timer);
  }, []);
  const [lang, setLang] = useState<Lang>(() => {
    try {
      const s = localStorage.getItem("aura-care-language");
      if (s === "zh" || s === "en") return s;
    } catch {}
    return navigator.language.startsWith("zh") ? "zh" : "en";
  });
  const [requestedPage, setPage] = useState<Page>("home"),
    [guestHospitalId, setHospitalId] = useState("qingchuan"),
    [guestPersonaId, setPersonaId] = useState("nurse");
  const [hospitals, setHospitals] = useState<Hospital[]>(HOSPITALS);
  const [directorySource, setDirectorySource] = useState<
    "loading" | "json" | "fallback"
  >("loading");
  useEffect(() => {
    const controller = new AbortController();
    const provider = jsonDirectoryProvider(
      `${import.meta.env.BASE_URL}directories/hospitals.json`,
    );
    provider
      .load(controller.signal)
      .then((list) => {
        if (controller.signal.aborted) return;
        setHospitals(list);
        setHospitalId((current) =>
          list.some((h) => h.id === current) ? current : list[0].id,
        );
        setDirectorySource("json");
      })
      .catch(() => {
        if (!controller.signal.aborted) setDirectorySource("fallback");
      });
    return () => controller.abort();
  }, []);
  const data = useData();
  const page = data.mode === "locked" ? "privacy" : requestedPage;
  const hospitalId = data.user?.hospital ?? guestHospitalId,
    personaId = data.user?.persona ?? guestPersonaId;
  const state = data.state,
    persist = data.save,
    canUse = !data.loading && data.mode !== "locked";
  const [menuOpen, setMenuOpen] = useState(false),
    [modal, setModal] = useState<ModalKind>(null),
    [tourStep, setTourStep] = useState(0),
    [toast, setToast] = useState(""),
    [booking, setBooking] = useState<Resource | null>(null),
    [resourceTopic, setResourceTopic] = useState<Topic | "all">("all");
  const close = useCallback(() => {
    setModal(null);
    setBooking(null);
  }, []);
  const hospital = hospitals.find((h) => h.id === hospitalId) ?? hospitals[0],
    persona = PERSONAS.find((p) => p.id === personaId)!,
    records = currentRecords(state, hospitalId, personaId),
    today = records.find((r) => r.date === localDate()),
    bookings = state.bookings.filter(
      (b) => b.hospital === hospitalId && b.persona === personaId,
    );
  const navigate = (p: Page) => {
    setPage(p);
    setMenuOpen(false);
    if (p !== "resources") setResourceTopic("all");
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  const savedMessage = txt(
    lang,
    data.mode === "memory"
      ? "已記錄於本次頁面；重新整理或關閉會遺失。"
      : data.mode === "vault"
        ? "已加密保存到此裝置。"
        : "已保存到你的帳號後端。",
    data.mode === "memory"
      ? "Recorded in this page only; refresh/close will lose it."
      : data.mode === "vault"
        ? "Encrypted and saved on this device."
        : "Saved to your account server.",
  );
  const unsavedMessage = txt(
    lang,
    "更動仍在本次記憶體，保存尚未成功。請先備份，重新整理可能遺失。",
    "Changes remain in page memory but were not saved successfully. Back up before refreshing.",
  );
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 5000);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    try {
      localStorage.setItem("aura-care-language", lang);
    } catch {}
    document.documentElement.lang = lang === "zh" ? "zh-Hant" : "en";
    document.title = txt(
      lang,
      "AURA Care｜醫院員工健康支持入口",
      "AURA Care | Hospital staff support portal starter",
    );
  }, [lang]);
  const startTour = () => {
    setTourStep(0);
    setModal("tour");
  };
  const tour = [
    {
      title: txt(lang, "先看實測能力", "Start with measurements"),
      body: txt(
        lang,
        "在實際數據檢測做 30 秒練習，或直接試跑模擬間期。正式注意力測驗 3 分鐘；鏡頭脈搏需自願開啟鏡頭 60 秒。",
        "Try the 30-second practice or synthetic interval import in Measurements. The full attention task takes 3 minutes; optional camera pulse takes 60 seconds.",
      ),
      page: "measurements" as Page,
    },
    {
      title: txt(lang, "理解資料之間的關係", "Understand relationships"),
      body: txt(
        lang,
        "在數據關聯與紀錄切換「獨立模擬關聯展示」，看睡眠、班表、脈搏與注意力的六組比較。個人實測不足時不顯示相關係數。",
        "Open the separate synthetic example in Relationships & records. Explore six comparisons across sleep, shift context, pulse and attention. Personal coefficients remain hidden until enough paired days exist.",
      ),
      page: "relationships" as Page,
    },
    {
      title: txt(lang, "一個夜班後的早晨", "A morning after a night shift"),
      body: txt(
        lang,
        "你是晴川的輪班護理師。先看看十四天模擬紀錄，留意睡眠與休息空間。",
        "You are a Qingchuan shift nurse. Explore fourteen days of synthetic records, focusing on sleep and recovery.",
      ),
      page: "home" as Page,
    },
    {
      title: txt(lang, "讓自己的感受被看見", "A minute to notice yourself"),
      body: txt(
        lang,
        "使用「填入夜班示範」，勾選本機保存說明，親自保存今天的自評。",
        "Use “Night-shift example”, confirm local storage and save today’s check-in yourself.",
      ),
      page: "checkin" as Page,
    },
    {
      title: txt(lang, "從感受走到支持", "From a feeling to a next step"),
      body: txt(
        lang,
        "搜尋「夜班後睡不著」，查看分類與來源，建立模擬預約。切換醫院，資源也會改變。",
        "Search “I cannot sleep after night shifts”, inspect routing and sources, and create a simulated booking. Switch hospitals for a different directory.",
      ),
      page: "resources" as Page,
    },
    {
      title: txt(
        lang,
        "看見問題，保留個人空間",
        "Patterns without personal diaries",
      ),
      body: txt(
        lang,
        "在院方洞察選「行政支援＋夜班」，不足五人的統計會隱藏。這是示範規則，不是正式匿名化保證。",
        "In Hospital insights, choose Administration + Night shift. Small-group statistics are suppressed: a demo rule, not production anonymity.",
      ),
      page: "insights" as Page,
    },
  ];
  const heading: Record<Page, [string, string, string, string]> = {
    measurements: [
      "用實際量測，補足感受。",
      "Measure beyond how you feel.",
      "注意力、鏡頭脈搏與裝置間期；來源、方法與品質都看得見。",
      "Attention, camera pulse and device intervals, with visible provenance and quality.",
    ],
    relationships: [
      "看見自己的數據關係。",
      "Explore your own patterns.",
      "把實測與睡眠、班表情境一起看；資料不足就不下結論。",
      "Relate measurements to sleep and shift context, with explicit data sufficiency.",
    ],
    home: [
      "今天，也留一點溫柔給自己。",
      "A little care, just for you.",
      "不是每一天都要滿分。先從知道自己現在的狀態開始。",
      "Not every day needs to be your best. Start by noticing where you are.",
    ],
    checkin: [
      "花一分鐘，聽聽自己的聲音。",
      "A minute to check in with yourself.",
      "依照此刻的感受作答。沒有標準答案，也不會用於績效評量。",
      "Answer for how you feel right now. No right answers, no performance assessment.",
    ],
    resources: [
      "你不需要一個人想辦法。",
      "You don’t have to figure it out alone.",
      "用自己的話說說需要，找到這家醫院可以提供的下一步。",
      "Tell us what you need in your own words and explore this hospital’s next steps.",
    ],
    insights: [
      "改善環境，從理解開始。",
      "Better workplaces start with understanding.",
      "看見工作條件的訊號，而不查看個人自評。",
      "Explore workplace patterns without reading personal check-ins.",
    ],
    privacy: [
      "你的資料，你來決定。",
      "Your data. Your decision.",
      "確認保存模式與影響範圍；展示環境請使用虛構資料。",
      "Check storage mode and scope; use fictional data in the demonstration.",
    ],
    about: [
      "讓支持，更靠近照顧者。",
      "Bringing support closer to caregivers.",
      "各醫院可自行部署、替換院內資源的員工健康支持入口範本。",
      "A deployable starter for hospitals to connect their own staff support resources.",
    ],
    integration: [
      "從本院的資源，建立支持入口。",
      "Build your hospital’s doorway to support.",
      "共用入口流程，資料與導入由各醫院掌握。",
      "Reuse the portal workflow. Each hospital controls its own data and rollout.",
    ],
  };
  return (
    <>
      <a className="skip-link" href="#main">
        {txt(lang, "跳至主要內容", "Skip to content")}
      </a>
      <div className="demo-strip">
        <span>
          <span className="demo-pill">DEMO</span>
          {txt(
            lang,
            "虛構醫院 · 模擬與實測分開 · 可選擇保存方式 · 無真實預約",
            "Fictional hospitals · Synthetic & measured data separated · Choose your storage mode · No real bookings",
          )}
        </span>
        <button onClick={() => navigate("about")}>
          {txt(lang, "了解原型", "About this prototype")}
          <CircleHelp size={14} />
        </button>
      </div>
      <aside
        className={`sidebar ${menuOpen ? "open" : ""}`}
        aria-label={txt(lang, "主選單", "Main navigation")}
      >
        <a
          className="brand"
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            navigate("home");
          }}
        >
          <span className="brand-symbol">
            <HeartHandshake size={25} />
          </span>
          <span>
            AURA<span className="brand-care">care</span>
            <small>CARE FOR THE CAREGIVERS</small>
          </span>
        </a>
        <div className="workspace-label">
          {txt(lang, "我的支持空間", "YOUR SUPPORT SPACE")}
        </div>
        <nav>
          {NAV.map((n) => (
            <button
              className={`nav-item ${page === n.id ? "active" : ""}`}
              aria-current={page === n.id ? "page" : undefined}
              key={n.id}
              onClick={() => navigate(n.id)}
            >
              <n.icon size={19} />
              <span>{txt(lang, n.zh, n.en)}</span>
              {page === n.id && <span className="nav-marker" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="privacy-note">
            <span className="privacy-icon">
              <LockKeyhole size={19} />
            </span>
            <strong>
              {txt(lang, "你的感受，由你掌握", "Your feelings. Your space.")}
            </strong>
            <p>
              {txt(
                lang,
                "個人自評不會傳送給主管。",
                "Personal check-ins are not sent to managers.",
              )}
            </p>
            <button onClick={() => navigate("privacy")}>
              {txt(lang, "看看資料怎麼保存", "See how your data is stored")}
              <ChevronRight size={14} />
            </button>
          </div>
          <button className="about-link" onClick={() => navigate("about")}>
            <BookOpen size={16} />
            {txt(lang, "作品與方法", "Project & methods")}
          </button>
          <div className="sidebar-footer">
            <span className="tiny-orb" />
            STEM2Connect 2026
          </div>
        </div>
      </aside>
      {menuOpen && (
        <button
          className="menu-backdrop"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <div className="app-shell">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="icon-button mobile-menu"
              aria-label="Menu / 選單"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <Menu size={22} />
            </button>
            <Building2 size={18} />
            <label className="sr-only" htmlFor="hospital-select">
              {txt(lang, "選擇模擬醫院", "Select fictional hospital")}
            </label>
            <div className="select-wrap">
              <select
                id="hospital-select"
                disabled={data.mode === "account" || data.saving}
                value={hospitalId}
                onChange={(e) => {
                  setHospitalId(e.target.value);
                  setBooking(null);
                  setResourceTopic("all");
                }}
              >
                {hospitals.map((h) => (
                  <option key={h.id} value={h.id}>
                    {tr(h.name, lang)}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} />
            </div>
          </div>
          <div className="topbar-right">
            <button
              className="tour-button"
              aria-label={txt(lang, "評審導覽", "Judge’s tour")}
              onClick={startTour}
            >
              <Play size={14} />
              <span>{txt(lang, "評審導覽", "Judge’s tour")}</span>
            </button>
            <button
              className="language-button"
              onClick={() => setLang(lang === "zh" ? "en" : "zh")}
              aria-label={txt(lang, "Switch to English", "切換繁體中文")}
            >
              {lang === "zh" ? "EN" : "繁中"}
            </button>
            <div className="profile">
              <span className="avatar">{persona.initial}</span>
              <label className="sr-only" htmlFor="persona-select">
                {txt(lang, "示範角色", "Demo persona")}
              </label>
              <select
                id="persona-select"
                disabled={data.mode === "account" || data.saving}
                value={personaId}
                onChange={(e) => setPersonaId(e.target.value)}
              >
                {PERSONAS.map((p) => (
                  <option value={p.id} key={p.id}>
                    {tr(p.name, lang)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </header>
        <main id="main" tabIndex={-1}>
          <div className="storage-status" role="status">
            <span>
              <LockKeyhole size={16} />
              {data.loading
                ? txt(lang, "正在確認保存模式…", "Checking storage mode…")
                : modeLabel(lang, data.mode)}
              {data.saving
                ? txt(lang, " · 保存中…", " · Saving…")
                : data.dirty
                  ? txt(lang, " · 有未保存變更", " · Unsaved changes")
                  : ""}
            </span>
            <button className="text-button" onClick={() => navigate("privacy")}>
              {txt(lang, "管理資料與登入", "Manage data & sign-in")}
            </button>
          </div>
          {data.mode === "locked" && page !== "privacy" && (
            <div className="alert info">
              {txt(
                lang,
                "本機資料已鎖定。請到資料與隱私解鎖，或選擇訪客模式。",
                "Local records are locked. Open Data & privacy to unlock or use guest mode.",
              )}
            </div>
          )}
          {data.demoOnly && (
            <div className="legacy-notice" role="note">
              <strong>
                {txt(
                  lang,
                  "公開評審環境 · 全部使用模擬資料",
                  "Public judge environment · synthetic data only",
                )}
              </strong>
              <p>
                {txt(
                  lang,
                  "每個展示帳號獨立保存 30 天。可測試登入 → 新增紀錄 → 備份 → 清除 → 還原 → 登出再登入。未連接真實醫院資料。",
                  "Each demo account has isolated records for 30 days. Try sign-in → save → back up → clear → restore → sign out and return. No real hospital data is connected.",
                )}
              </p>
              <button
                className="button secondary"
                onClick={() => navigate("privacy")}
              >
                {txt(
                  lang,
                  data.mode === "account"
                    ? "管理我的展示資料"
                    : "建立／登入評審帳號",
                  data.mode === "account"
                    ? "Manage my demo records"
                    : "Create / sign in to a judge account",
                )}
              </button>
            </div>
          )}
          {data.error && (
            <div className="alert error" role="alert">
              {txt(
                lang,
                data.error === "mock_data_only"
                  ? "公開帳號只接受內建模擬量測與範例文字，這次內容未送出。實際量測請使用獨立本機環境。"
                  : data.error === "vault_conflict"
                    ? "本機加密檔已被另一分頁修改，未覆寫該檔。請匯出本次紀錄，再鎖定／重新載入最新版本。"
                    : data.error === "revision_conflict"
                      ? "伺服器資料版本已改變。已停止覆寫；請先備份本次內容，再重新載入帳號資料。"
                      : data.dirty
                        ? "保存失敗，本次記憶體仍有變更。請先備份並檢查連線／登入。"
                        : "無法確認帳號服務或資料狀態；請查看資料與登入。",
                data.error === "mock_data_only"
                  ? "Public accounts accept built-in synthetic measurements and sample text only. This content was not sent. Use a separate local environment for actual measurements."
                  : data.error === "vault_conflict"
                    ? "Another tab changed the vault; it was not overwritten. Export this session, then lock/reload the latest version."
                    : data.error === "revision_conflict"
                      ? "Server data changed. Overwriting stopped. Back up this session before reloading account data."
                      : data.dirty
                        ? "Save failed; changes remain in memory. Back up and check connection/sign-in."
                        : "Could not confirm account/data status; check Data & sign-in.",
              )}
            </div>
          )}
          {directorySource === "fallback" && (
            <div className="alert error" role="alert">
              {txt(
                lang,
                "醫院資源設定載入失敗，目前使用內建模擬清單；請確認設定檔。",
                "Directory configuration could not load. Built-in synthetic fixtures are shown; check the configuration file.",
              )}
            </div>
          )}
          {page === "home" && canUse && (
            <div className="platform-banner">
              <Building2 size={19} />
              <div>
                <strong>
                  {txt(
                    lang,
                    "各院可自行部署的員工健康支持入口",
                    "A deployable staff support portal for every hospital",
                  )}
                </strong>
                <span>
                  {txt(
                    lang,
                    "替換院內資源清單，從這個範本開始。",
                    "Connect your own directory. Start with this open-source template.",
                  )}
                </span>
              </div>
              <button
                className="text-button"
                onClick={() => navigate("integration")}
              >
                {txt(lang, "醫院如何使用", "How hospitals can use it")}
                <ChevronRight size={15} />
              </button>
            </div>
          )}
          <div className="page-intro">
            <div>
              <div className="eyebrow">
                <span />
                {txt(lang, "給照顧別人的你", "FOR THE PEOPLE WHO CARE")}
              </div>
              <h1>{txt(lang, heading[page][0], heading[page][1])}</h1>
              <p>{txt(lang, heading[page][2], heading[page][3])}</p>
            </div>
            {page === "home" && (
              <div className="date-chip">
                <CalendarDays size={17} />
                {new Intl.DateTimeFormat(lang === "zh" ? "zh-TW" : "en-US", {
                  month: "short",
                  day: "numeric",
                  weekday: "short",
                }).format(displayDate)}
              </div>
            )}
          </div>
          {page === "home" && canUse && (
            <>
              <section className="measurement-home panel">
                <span className="icon-tile mint">
                  <Activity size={24} />
                </span>
                <div>
                  <h2>
                    {txt(
                      lang,
                      "不只問感受，也追蹤實測變化。",
                      "Beyond a check-in: track measured changes.",
                    )}
                  </h2>
                  <p>
                    {txt(
                      lang,
                      "3 分鐘注意力、60 秒鏡頭脈搏、穿戴／心電 HRV 匯入，與睡眠及班表一起看。",
                      "3-minute attention, 60-second camera pulse and wearable/ECG intervals, related to sleep and shift context.",
                    )}
                  </p>
                </div>
                <button
                  className="button primary"
                  onClick={() => navigate("measurements")}
                >
                  {txt(lang, "開始實測", "Measure now")}
                </button>
                <button
                  className="button secondary"
                  onClick={() => navigate("relationships")}
                >
                  {txt(lang, "查看關聯", "Explore patterns")}
                </button>
              </section>
              <HomePage
                findSupport={(topic) => {
                  setResourceTopic(topic);
                  navigate("resources");
                }}
                lang={lang}
                hospital={hospital}
                storageDescription={modeLabel(lang, data.mode)}
                records={records}
                navigate={navigate}
                breathing={() => setModal("breathing")}
                sleep={() => {
                  setResourceTopic("sleep");
                  navigate("resources");
                }}
                bookings={bookings}
                removeBooking={async (id) => {
                  const saved = await persist((s) => ({
                    ...s,
                    bookings: s.bookings.filter((b) => b.id !== id),
                  }));
                  setToast(
                    saved
                      ? txt(
                          lang,
                          "已移除模擬預約。",
                          "Simulated booking removed.",
                        )
                      : unsavedMessage,
                  );
                }}
              />
            </>
          )}
          {page === "measurements" && canUse && (
            <MeasurementPage
              key={`${data.generation}-${hospitalId}-${personaId}`}
              lang={lang}
              hospital={hospitalId}
              persona={personaId}
              demoOnly={data.demoOnly}
              relationship={() => navigate("relationships")}
              save={async (m) => {
                const saved = await persist((s) => ({
                  ...s,
                  measurements: [...s.measurements, m],
                }));
                setToast(saved ? savedMessage : unsavedMessage);
              }}
            />
          )}
          {page === "relationships" && canUse && (
            <RelationshipsPage
              key={`${data.generation}-${hospitalId}-${personaId}`}
              lang={lang}
              hospital={hospitalId}
              persona={personaId}
              records={state.measurements.filter(
                (m) => m.hospital === hospitalId && m.persona === personaId,
              )}
              measure={() => navigate("measurements")}
              support={() => navigate("resources")}
            />
          )}
          {page === "checkin" && canUse && (
            <CheckInPage
              key={`${data.generation}-${hospitalId}-${personaId}`}
              lang={lang}
              demoOnly={data.demoOnly}
              storageDescription={modeLabel(lang, data.mode)}
              today={today}
              privacy={() => navigate("privacy")}
              save={async (values, note, immediate) => {
                if (immediate || hasSafetyLanguage(note)) setModal("safety");
                const saved = await persist((s) =>
                  upsertCheckIn(s, {
                    id: crypto.randomUUID(),
                    hospital: hospitalId,
                    persona: personaId,
                    date: localDate(),
                    values,
                    note,
                    immediateSupport: immediate,
                    recordedAt: new Date().toISOString(),
                    ...(data.demoOnly ? { simulated: true } : {}),
                  }),
                );
                navigate("home");
                setToast(saved ? savedMessage : unsavedMessage);
              }}
            />
          )}
          {page === "resources" && canUse && (
            <ResourcesPage
              key={`${data.generation}-${hospitalId}`}
              lang={lang}
              hospital={hospital}
              book={setBooking}
              initialTopic={resourceTopic}
            />
          )}
          {page === "insights" && (
            <InsightsPage lang={lang} hospital={hospital} />
          )}
          {page === "privacy" && (
            <DataPage
              key={`${data.generation}-${hospitalId}-${personaId}`}
              lang={lang}
              data={data}
              scope={{ hospital: hospitalId, persona: personaId }}
              label={`${tr(hospital.name, lang)} / ${tr(persona.name, lang)}`}
            />
          )}
          {page === "about" && <AboutPage lang={lang} tour={startTour} />}
          {page === "integration" && (
            <IntegrationPage
              lang={lang}
              hospitals={hospitals}
              source={directorySource}
            />
          )}
          <footer className="main-footer">
            <span>
              <span className="footer-heart">♡</span>AURA Care ·{" "}
              {txt(lang, "照顧照顧者", "Care for the people who care")}
            </span>
            <button onClick={() => setModal("safety")}>
              {txt(lang, "需要立即支持？", "Need immediate support?")}
            </button>
            <span>
              {txt(
                lang,
                "參賽原型 · 非醫療服務",
                "Competition prototype · Not medical care",
              )}
            </span>
          </footer>
        </main>
      </div>
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={18} />
          {toast}
          <button
            className="icon-button"
            aria-label="Dismiss / 關閉"
            onClick={() => setToast("")}
          >
            <X size={15} />
          </button>
        </div>
      )}
      {modal === "breathing" && (
        <Modal
          title={txt(lang, "給自己一分鐘", "A minute for yourself")}
          close={close}
        >
          <Breathing lang={lang} />
        </Modal>
      )}
      {modal === "safety" && (
        <Modal
          title={txt(lang, "先讓自己有人陪伴", "Put immediate support first")}
          close={close}
        >
          <SafetyContent lang={lang} />
        </Modal>
      )}
      {modal === "tour" && (
        <Modal title={txt(lang, "評審導覽", "Judge’s tour")} close={close}>
          <div className="tour-progress">
            {tour.map((_, i) => (
              <span key={i} className={i === tourStep ? "active" : ""} />
            ))}
          </div>
          <span className="eyebrow">
            {tourStep + 1} / {tour.length}
          </span>
          <h3 className="tour-title">{tour[tourStep].title}</h3>
          <p>{tour[tourStep].body}</p>
          <div className="modal-actions">
            {tourStep > 0 && (
              <button
                className="button secondary"
                onClick={() => setTourStep((s) => s - 1)}
              >
                {txt(lang, "上一步", "Back")}
              </button>
            )}
            <button
              className="button secondary"
              onClick={() => {
                navigate(tour[tourStep].page);
                close();
              }}
            >
              {txt(lang, "前往操作", "Try this step")}
            </button>
            <button
              className="button primary"
              onClick={() =>
                tourStep === 3 ? close() : setTourStep((s) => s + 1)
              }
            >
              {txt(
                lang,
                tourStep === 3 ? "完成" : "下一步",
                tourStep === 3 ? "Done" : "Next",
              )}
            </button>
          </div>
        </Modal>
      )}
      {booking && (
        <Modal title={tr(booking.title, lang)} close={close}>
          <span className="tag muted">
            {txt(
              lang,
              "模擬預約 · 不會聯絡任何人",
              "SIMULATED BOOKING · NO CONTACT MADE",
            )}
          </span>
          <p>{tr(booking.description, lang)}</p>
          <div className="booking-slot">
            <CalendarDays size={22} />
            <div>
              <strong>{tr(booking.nextSlot, lang)}</strong>
              <p>{tr(booking.format, lang)}</p>
            </div>
          </div>
          <p>{tr(booking.access, lang)}</p>
          <p className="fine-print">
            {tr(booking.source, lang)} · {booking.updated}
          </p>
          <p className="alert info">
            {txt(
              lang,
              "只建立模擬預約紀錄，依上方模式保存；不送出正式預約，也未安排醫療服務。",
              "Creates a simulated booking in the storage mode shown above; no real appointment or medical service is arranged.",
            )}
          </p>
          <div className="modal-actions">
            <button className="button secondary" onClick={close}>
              {txt(lang, "返回", "Back")}
            </button>
            <button
              className="button primary"
              disabled={bookings.some((b) => b.resource === booking.id)}
              onClick={async () => {
                if (bookings.some((b) => b.resource === booking.id)) return;
                const saved = await persist((s) => ({
                  ...s,
                  bookings: [
                    ...s.bookings,
                    {
                      id: crypto.randomUUID(),
                      hospital: hospitalId,
                      persona: personaId,
                      resource: booking.id,
                      created: new Date().toISOString(),
                    },
                  ],
                }));
                setToast(
                  saved
                    ? txt(
                        lang,
                        "已建立模擬預約紀錄，沒有安排醫療服務。",
                        "Simulated booking recorded; no medical service scheduled.",
                      )
                    : unsavedMessage,
                );
                close();
              }}
            >
              <Check size={17} />
              {bookings.some((b) => b.resource === booking.id)
                ? txt(lang, "已有模擬預約", "Already saved")
                : txt(lang, "建立模擬預約", "Save simulated booking")}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
