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
import { hasSafetyLanguage } from "./care/model";
import {
  currentRecords,
  emptyState,
  loadState,
  localDate,
  saveState,
  seedState,
  STORAGE_KEY,
  upsertCheckIn,
} from "./care/storage";
import {
  tr,
  txt,
  type Lang,
  type Hospital,
  type Resource,
  type SavedState,
  type Topic,
} from "./care/types";
import {
  AboutPage,
  CheckInPage,
  HomePage,
  InsightsPage,
  PrivacyPage,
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
type ModalKind = "safety" | "breathing" | "reset" | "delete" | "tour" | null;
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
  const [page, setPage] = useState<Page>("home"),
    [hospitalId, setHospitalId] = useState("qingchuan"),
    [personaId, setPersonaId] = useState("nurse");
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
  const [state, setState] = useState<SavedState>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) ? loadState() : seedState();
    } catch {
      return seedState();
    }
  });
  const [storageError, setStorageError] = useState(false),
    [menuOpen, setMenuOpen] = useState(false),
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
  const persist = (s: SavedState) => {
    setState(s);
    const saved = saveState(s);
    setStorageError(!saved);
    return saved;
  };
  const unsavedMessage = txt(
    lang,
    "更動只保留在本次畫面，未寫入瀏覽器；重新整理可能遺失變更或恢復舊紀錄。",
    "Changes exist only in this session. Refreshing may lose changes or restore older records.",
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
      "這是本機展示原型，請只輸入虛構資料。",
      "This is a local demo prototype. Please use fictional information only.",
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
            "虛構醫院 · 模擬與實測分開 · 個人紀錄留在此瀏覽器 · 無真實預約",
            "Fictional hospitals · Synthetic & measured data separated · Browser-local records · No real bookings",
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
          {storageError && (
            <div className="alert error" role="alert">
              {txt(
                lang,
                "瀏覽器無法保存資料。請先匯出，重新整理可能遺失。",
                "Browser storage is unavailable. Export your data before refreshing.",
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
          {page === "home" && (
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
          {page === "home" && (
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
                records={records}
                navigate={navigate}
                breathing={() => setModal("breathing")}
                sleep={() => {
                  setResourceTopic("sleep");
                  navigate("resources");
                }}
                bookings={bookings}
                removeBooking={(id) => {
                  const saved = persist({
                    ...state,
                    bookings: state.bookings.filter((b) => b.id !== id),
                  });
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
          {page === "measurements" && (
            <MeasurementPage
              key={`${hospitalId}-${personaId}`}
              lang={lang}
              hospital={hospitalId}
              persona={personaId}
              relationship={() => navigate("relationships")}
              save={(m) => {
                const saved = persist({
                  ...state,
                  measurements: [...state.measurements, m],
                });
                setToast(
                  saved
                    ? txt(
                        lang,
                        "量測摘要已保存到此瀏覽器。",
                        "Measurement summary saved in this browser.",
                      )
                    : unsavedMessage,
                );
              }}
            />
          )}
          {page === "relationships" && (
            <RelationshipsPage
              key={`${hospitalId}-${personaId}`}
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
          {page === "checkin" && (
            <CheckInPage
              key={`${hospitalId}-${personaId}`}
              lang={lang}
              today={today}
              privacy={() => navigate("privacy")}
              save={(values, note, immediate) => {
                const saved = persist(
                  upsertCheckIn(state, {
                    id: crypto.randomUUID(),
                    hospital: hospitalId,
                    persona: personaId,
                    date: localDate(),
                    values,
                    note,
                    immediateSupport: immediate,
                  }),
                );
                navigate("home");
                setToast(
                  saved
                    ? txt(
                        lang,
                        "今天的自評已保存到此瀏覽器。",
                        "Your check-in is saved in this browser.",
                      )
                    : unsavedMessage,
                );
                if (immediate || hasSafetyLanguage(note)) setModal("safety");
              }}
            />
          )}
          {page === "resources" && (
            <ResourcesPage
              key={hospitalId}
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
            <PrivacyPage
              lang={lang}
              state={state}
              reload={() => setModal("reset")}
              remove={() => setModal("delete")}
              message={setToast}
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
      {(modal === "reset" || modal === "delete") && (
        <Modal
          title={txt(
            lang,
            modal === "reset" ? "重新載入示範資料？" : "清除所有紀錄？",
            modal === "reset"
              ? "Reload the synthetic examples?"
              : "Delete all records?",
          )}
          close={close}
        >
          <p>
            {txt(
              lang,
              "將取代此瀏覽器所有示範醫院、角色的自評、備註、實測／匯入紀錄與模擬預約。想保留請先匯出。",
              "This replaces check-ins, notes, measured/imported records and simulated bookings for all demo hospitals and personas in this browser. Export first to keep them.",
            )}
          </p>
          <div className="modal-actions">
            <button className="button secondary" onClick={close}>
              {txt(lang, "取消", "Cancel")}
            </button>
            <button
              className={`button ${modal === "delete" ? "danger" : "primary"}`}
              onClick={() => {
                const saved = persist(
                  modal === "reset" ? seedState() : emptyState(),
                );
                setToast(
                  saved
                    ? txt(
                        lang,
                        modal === "reset"
                          ? "已載入模擬紀錄。"
                          : "所有紀錄已清除。",
                        modal === "reset"
                          ? "Synthetic examples loaded."
                          : "All records deleted.",
                      )
                    : unsavedMessage,
                );
                close();
              }}
            >
              {txt(
                lang,
                modal === "reset" ? "確認重載" : "確認清除",
                modal === "reset" ? "Reload examples" : "Delete records",
              )}
            </button>
          </div>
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
              "僅建立本機展示紀錄，不會送資料到醫院，也未安排醫療服務。",
              "This creates a local demo record. No hospital receives data and no medical service is scheduled.",
            )}
          </p>
          <div className="modal-actions">
            <button className="button secondary" onClick={close}>
              {txt(lang, "返回", "Back")}
            </button>
            <button
              className="button primary"
              disabled={bookings.some((b) => b.resource === booking.id)}
              onClick={() => {
                if (bookings.some((b) => b.resource === booking.id)) return;
                const saved = persist({
                  ...state,
                  bookings: [
                    ...state.bookings,
                    {
                      id: crypto.randomUUID(),
                      hospital: hospitalId,
                      persona: personaId,
                      resource: booking.id,
                      created: new Date().toISOString(),
                    },
                  ],
                });
                setToast(
                  saved
                    ? txt(
                        lang,
                        "已建立模擬預約，沒有送出資料。",
                        "Simulated booking saved. No data was sent.",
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
