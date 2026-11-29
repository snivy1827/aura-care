# AURA Care｜照顧照顧者

各醫院可自行部署的員工健康支持入口。核心結合注意力實測、鏡頭脈搏、心電／穿戴間期匯入、睡眠／班表關聯與 AI 院內資源導航，並可替換院方資料清單。

**[觀看 4:59 展示影片](https://youtu.be/7vqS6H3uCAo)** · [影片章節與字幕](docs/VIDEO.md) · [English](README.md)

[![AURA Care — 從數據走到本院支持](docs/media/demo-thumbnail.png)](https://youtu.be/7vqS6H3uCAo)

影片為實際公開網站操作：獨立模擬帳號、量測摘要、數據關聯、AI 找資源、院方設定及加密備份還原。人物、醫院與健康紀錄皆為虛構，附英文旁白與畫面字幕。

公開帳號展示：**https://aura-care-judges.pages.dev/** 。不需要電子郵件、自己的密碼或 ChatGPT。

進入「管理資料與登入」→「建立我的展示帳號」，先複製產生的帳號／登入金鑰，再登入。每位評審各有 14 筆模擬自評與 56 筆模擬量測，帳號 30 天後到期。可以測試保存、加密備份、清除、還原，以及登出後重新登入。[公開後端與限制](docs/CLOUD-DEMO.md)。

公開帳號環境只接受內建模擬量測與範例文字，不開啟鏡頭、不匯入真實裝置資料。完整實驗量測工具保留在原始碼與獨立的[本機資料版](https://snivy1827.github.io/aura-care/)；下列實測功能說明指該版本。

| 版本 | 可測試內容 | 保存方式 |
| --- | --- | --- |
| [公開評審帳號版](https://aura-care-judges.pages.dev/) | 模擬量測、數據關聯、AI 導航、保存／刪除／備份／還原 | 獨立 Cloudflare 帳號，只接受模擬資料 |
| [本機資料量測版](https://snivy1827.github.io/aura-care/) | 實驗性注意力、鏡頭脈搏與 ECG/PPG 間期處理 | 訪客記憶體或選擇啟用本機密語加密 |

[評審快速操作](docs/JUDGES-QUICKSTART.md) · [Devpost 逐欄文案](docs/DEVPOST-FIELDS.md) · [方法與驗證](docs/VALIDATION.md) · [English](README.md)

## 操作

先進「實際數據檢測」：30 秒練習測反應，正式版 3 分鐘；自願開啟鏡頭可測 60 秒脈搏；「直接試跑模擬間期」可免硬體展示 RMSSD、SDNN 與品質檢查。亦可用檔案或貼上 JSON 匯入裝置間期。

「數據關聯與紀錄」提供六組比較：睡眠／已工作時數與反應、咖啡因與脈搏、睡眠與 ECG HRV／PPG PRV、同時段脈搏與反應。獨立模擬展示不算本人資料。個人相關係數至少累積 7 個配對日才顯示；間期關聯需至少 5 分鐘且長度可比較。

1. 晴川醫療中心、輪班護理師：觀察模擬歷史。
2. 一分鐘自評→填入夜班示範→確認本機保存→保存。
3. 尋找支持，搜尋「夜班後睡不著」，查看分類、參考字詞與來源。
4. 建立模擬預約，回首頁查看；切換醫院會看到不同清單。
5. 院方洞察選「行政支援＋夜班」，顯示小群組隱藏。
6. 資料與隱私可查看舊版、逐筆／期間刪除、復原、加密備份及預覽還原。訪客預設僅保留本次頁面；啟用密語加密保存後才能跨重新整理保留。右上角切換英文，亦支援手機。

醫院、時段、服務、初始紀錄均為虛構。實測、匯入及模擬各自標示；影片與原始間期不保存、不上傳。訪客／本機加密模式不會默默上傳紀錄；公開帳號版將模擬摘要保存至後端，資料庫加密由平台管理。沒有真人通報或真實預約。研究原型尚未臨床驗證，共用展示裝置請勿輸入私人健康細節。

## 醫院如何開始

開啟網站的「醫院導入」，下載 JSON 清單範本。建立自己的 repo 與部署後，修改 `public/directories/hospitals.json` 即可設定院名、服務、時段、使用條件、來源與更新日期；程式會載入並驗證資料，也支援新增醫院 ID。

現版有 JSON 清單載入、裝置間期匯入、已部署的 Cloudflare Pages／D1 模擬帳號後端，以及另附的 Node／SQLite 自架帳密後端。兩者均由後端依帳號隔離資料並檢查版本；公開帳號使用隨機登入金鑰及 D1 代管靜態加密，自架版另有密碼雜湊與應用層紀錄加密。GitHub Pages 仍使用訪客／本機加密模式。院內 SSO、正式資料庫與真實預約尚未串接。不要把資料庫憑證或非公開資料放在前端設定。

帳號版請用 Node 24 執行 `npm run build`、`npm run account:init`、`npm run account:add -- staff-demo qingchuan nurse`（互動輸入隱藏密碼），再 `npm start`。沒有預設帳密。詳見[帳號後端與資料管理](docs/ACCOUNT-SERVER.md)。

## 技術

React／TypeScript／Vite；訪客記憶體、本機加密保存與可選 Node／SQLite 帳號後端；120 筆合成中英文例句訓練的 Naive Bayes 資源分類模型。30 筆開發例句有 26 筆正確、4 筆不確定，不是獨立驗證。

五題為自訂反思，不是經驗證篩檢。訪客角色選單不是真正登入；帳號版由後端綁定身分。加密不能防止解鎖期間的惡意腳本或裝置被控制，院方統計仍為獨立合成資料，不宣稱正式匿名化保證。

## 執行

安裝含 npm 的 Node.js 24：

```sh
git clone https://github.com/snivy1827/aura-care.git
cd aura-care
npm ci
npm run dev
```

`npm run check` 驗證型別與測試，`npm run build` 產生 `dist/`，可部署到 GitHub Pages、Vercel 或 Netlify，無 Sites 依賴。

[英文參賽文案](docs/SUBMISSION.md) · [展示腳本](docs/DEMO-SCRIPT.md) · [競賽分析](docs/COMPETITION-STRATEGY.zh-TW.md) · [驗證紀錄](docs/VALIDATION.md) · [串接設計](docs/INTEGRATION.md)

MIT，保留 RK-group-coder 原版權與 Git 歷史，詳見 LICENSE。OpenAI Codex 協助程式、文件與測試，產品未呼叫 OpenAI API。參賽用的最低必要既有程式揭露另列於提交草稿。
