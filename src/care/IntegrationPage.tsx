import {
  Building2,
  CheckCircle2,
  Code2,
  Database,
  Download,
  ShieldCheck,
} from "lucide-react";
import { tr, txt, type Hospital, type Lang } from "./types";

export function IntegrationPage({
  lang,
  hospitals,
  source,
}: {
  lang: Lang;
  hospitals: Hospital[];
  source: "loading" | "json" | "fallback";
}) {
  return (
    <>
      <section className="panel about-hero">
        <span className="tag muted">FOR HOSPITAL TEAMS</span>
        <h2>
          {txt(
            lang,
            "讓每一家醫院，接上自己的支持。",
            "Your hospital. Your resources. One staff doorway.",
          )}
        </h2>
        <p>
          {txt(
            lang,
            "AURA Care 是各醫院可自行部署與延伸的員工健康支持入口範本，結合注意力實測、脈搏、裝置間期與睡眠／班表關聯。替換院方資源清單，或依標準格式匯入裝置間期，即可開始驗證本院需求。",
            "AURA Care is a deployable staff wellbeing starter combining measured attention, pulse, device intervals and sleep/shift relationships. Replace the hospital directory or import device intervals through the standard contract to start testing your workflow.",
          )}
        </p>
        <a
          className="button primary"
          href="https://github.com/snivy1827/aura-care"
          target="_blank"
          rel="noreferrer"
        >
          <Code2 size={17} />
          {txt(lang, "取得開源範本", "Get the open-source starter")}
        </a>
      </section>
      <div className="alert info">
        <Database size={21} />
        <div>
          <strong>
            {txt(
              lang,
              "目前可運作：標準 JSON 清單載入與驗證",
              "Working now: validated JSON directory loading",
            )}
          </strong>
          <p>
            {txt(
              lang,
              "repo 已附可自行部署的帳號後端與個人資料隔離；公開展示未執行此後端。正式院內資料庫、SSO 與真實預約尚未串接，醫院與服務仍是模擬資料。",
              "The repo includes a self-hosted account backend with ownership isolation; it is not running on the public demo. Hospital databases, SSO and real bookings remain unconnected. Hospitals and services are synthetic.",
            )}
          </p>
        </div>
      </div>
      <div className="integration-steps">
        {[
          {
            icon: Building2,
            title: txt(lang, "部署本院的入口", "Deploy your hospital’s portal"),
            body: txt(
              lang,
              "從開源 repo 建立自己的版本，設定院名、語言與服務內容；可部署到院方核准的主機。",
              "Create your own copy, configure the hospital and service content, and deploy to hospital-approved hosting.",
            ),
          },
          {
            icon: Database,
            title: txt(lang, "對應院內資源資料", "Map your directory"),
            body: txt(
              lang,
              "先把經審核的 EAP、職業健康、諮商與衛教服務，轉成相同 JSON 結構。現版會載入並檢查這份設定。",
              "Map reviewed EAP, occupational health, counselling and education resources to the JSON contract. This version loads and validates that configuration.",
            ),
          },
          {
            icon: ShieldCheck,
            title: txt(lang, "接上受控後端 API", "Add an authorized backend"),
            body: txt(
              lang,
              "下一階段由院方後端讀取內部系統，回傳最小必要清單；個人健康紀錄、權限與預約需另行審核實作。",
              "Next, a hospital-owned backend can read internal systems and return the minimal approved directory. Health records, access controls and real bookings need separate review and implementation.",
            ),
          },
        ].map((card) => (
          <section className="panel privacy-card" key={card.title}>
            <span className="icon-tile lavender">
              <card.icon size={24} />
            </span>
            <h2>{card.title}</h2>
            <p>{card.body}</p>
          </section>
        ))}
      </div>
      <section className="panel configuration-panel">
        <div className="card-heading">
          <div>
            <h2>
              {txt(lang, "目前載入的醫院設定", "Loaded hospital configuration")}
            </h2>
            <p>
              {txt(
                lang,
                "這裡顯示的是可替換的模擬清單，不是已合作或已導入的醫院。",
                "These are replaceable synthetic directories, not partner hospitals or deployments.",
              )}
            </p>
          </div>
          <span className="tag muted">
            {source === "loading"
              ? txt(lang, "載入中", "LOADING")
              : source === "json"
                ? "JSON CONFIG"
                : txt(lang, "備援模擬清單", "FALLBACK FIXTURES")}
          </span>
        </div>
        <div className="directory-summary">
          {hospitals.map((h) => (
            <div key={h.id}>
              <CheckCircle2 size={18} />
              <strong>{tr(h.name, lang)}</strong>
              <span>
                {h.resources.length} {txt(lang, "項服務", "services")}
              </span>
            </div>
          ))}
        </div>
        <a
          className="button secondary"
          href={`${import.meta.env.BASE_URL}directories/hospitals.json`}
          download="aura-care-hospital-directory.json"
        >
          <Download size={16} />
          {txt(lang, "下載 JSON 清單範本", "Download JSON directory template")}
        </a>
        <p className="fine-print">
          {txt(
            lang,
            "開發者可修改 public/directories/hospitals.json。服務需包含雙語名稱、主題、使用條件、時段、來源與更新日期。不要把院內憑證、病歷或真實員工資料放入公開檔案。",
            "Developers can edit public/directories/hospitals.json. Services include bilingual names, topic, access conditions, hours, source and update date. Never place hospital credentials, medical records or real employee data in public files.",
          )}
        </p>
      </section>
      <section className="panel integration-architecture">
        <h2>{txt(lang, "未來串接方式", "Future integration path")}</h2>
        <div className="architecture-flow">
          <span>{txt(lang, "員工入口", "Staff portal")}</span>
          <b>→</b>
          <span>
            {txt(lang, "院方受控後端 API", "Hospital-owned backend API")}
          </span>
          <b>→</b>
          <span>
            {txt(lang, "院內資源資料", "Internal resource directory")}
          </span>
        </div>
        <p>
          {txt(
            lang,
            "入口介面可以共用，資料與權限由各醫院掌握。院內資料庫連線只放在後端，不能把資料庫帳密放到瀏覽器。",
            "Reuse the portal experience while each hospital controls its data and access. Database connections belong on the backend; credentials must never enter the browser.",
          )}
        </p>
      </section>
    </>
  );
}
