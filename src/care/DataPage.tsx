import { useRef, useState } from "react";
import {
  ArchiveRestore,
  Download,
  History,
  LockKeyhole,
  Trash2,
  Undo2,
  Upload,
} from "lucide-react";
import { txt, type Lang, type SavedState } from "./types";
import { localDate, seedState, upsertCheckIn } from "./storage";
import {
  counts,
  createBackup,
  decrypt,
  encrypt,
  isEnvelope,
  KINDS,
  parseBackup,
  recordDate,
  removeRecords,
  restoreBackup,
  scopedState,
  type Backup,
  type Deletion,
  type RecordKind,
  type Scope,
} from "./lifecycle";
import type { DataController } from "./useData";
import { AccountPanel } from "./AccountPanel";
import { Modal } from "./ui";
const kindLabel = (k: RecordKind, lang: Lang) =>
  txt(
    lang,
    k === "checkins"
      ? "目前自評"
      : k === "checkinHistory"
        ? "自評舊版本"
        : k === "measurements"
          ? "量測"
          : "模擬預約",
    k === "checkins"
      ? "Current check-in"
      : k === "checkinHistory"
        ? "Check-in revision"
        : k === "measurements"
          ? "Measurement"
          : "Simulated booking",
  );
export function DataPage({
  data: d,
  lang,
  scope,
  label,
}: {
  data: DataController;
  lang: Lang;
  scope: Scope;
  label: string;
}) {
  const [from, setFrom] = useState(""),
    [to, setTo] = useState(""),
    [kind, setKind] = useState<RecordKind | "all">("all"),
    [page, setPage] = useState(0);
  const [pendingDelete, setPendingDelete] = useState<Deletion | null>(null),
    [undo, setUndo] = useState<SavedState | null>(null),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const [backupPassword, setBackupPassword] = useState(""),
    [backupRepeat, setBackupRepeat] = useState(""),
    [plaintextAck, setPlaintextAck] = useState(false),
    [restoreText, setRestoreText] = useState(""),
    [restorePassword, setRestorePassword] = useState("");
  const [preview, setPreview] = useState<Backup | null>(null),
    [restoreMode, setRestoreMode] = useState<"merge" | "replace">("merge");
  const [reset, setReset] = useState(false),
    file = useRef<HTMLInputElement>(null);
  const selected = scopedState(d.state, scope),
    n = counts(selected),
    disabled = busy || d.saving || d.loading || d.mode === "locked";
  const rows = KINDS.flatMap((k) =>
    selected[k].map((r) => ({ kind: k, record: r, date: recordDate(k, r) })),
  )
    .filter(
      (r) =>
        (kind === "all" || r.kind === kind) &&
        (!from || r.date >= from) &&
        (!to || r.date <= to),
    )
    .sort(
      (a, b) => b.date.localeCompare(a.date) || a.kind.localeCompare(b.kind),
    );
  const effectivePage = Math.min(
    page,
    Math.max(0, Math.ceil(rows.length / 20) - 1),
  );
  const saySaved = (ok: boolean) =>
    setMessage(
      ok
        ? txt(
            lang,
            "已更新資料；請留意上方保存模式與同步狀態。",
            "Records updated; check the storage mode and sync status above.",
          )
        : txt(
            lang,
            "變更仍在本次記憶體，尚未保存成功。請先備份，避免重新整理。",
            "Changes remain in page memory but were not saved successfully. Back up before refreshing.",
          ),
    );
  const download = (value: unknown, suffix: string) => {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `aura-care-${scope.hospital}-${scope.persona}-${localDate()}-${suffix}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const encryptedExport = async () => {
    setBusy(true);
    try {
      const result = await encrypt(
        createBackup(d.state, scope, d.user?.id),
        backupPassword,
      );
      download(result.envelope, "encrypted-backup");
      setBackupPassword("");
      setBackupRepeat("");
      setMessage(
        txt(
          lang,
          "已建立加密備份。請妥善保管密語；下載檔不會隨網站清除而刪除。",
          "Encrypted backup created. Keep the passphrase; downloaded files are not deleted by clearing the website.",
        ),
      );
    } catch {
      setMessage(
        txt(
          lang,
          "備份未完成。請使用至少 12 字元密語，並檢查瀏覽器下載設定。",
          "Backup failed. Use a 12+ character passphrase and check browser downloads.",
        ),
      );
    } finally {
      setBusy(false);
    }
  };
  const inspect = async (text = restoreText) => {
    setBusy(true);
    setPreview(null);
    try {
      if (new TextEncoder().encode(text).length > 8000000) throw new Error();
      let value = JSON.parse(text);
      if (isEnvelope(value))
        value = (await decrypt(value, restorePassword)).value;
      setPreview(parseBackup(value, scope, d.user?.id));
      setRestorePassword("");
      setRestoreText("");
      setMessage("");
    } catch {
      setMessage(
        txt(
          lang,
          "無法讀取備份：請檢查格式、密語、檔案完整性、醫院／角色及帳號歸屬。未更動現有資料。",
          "Cannot read backup: check format, passphrase, file integrity, hospital/persona and account ownership. Existing records are unchanged.",
        ),
      );
    } finally {
      setBusy(false);
    }
  };
  let proposed: SavedState | null = null;
  try {
    if (preview) proposed = restoreBackup(d.state, preview, restoreMode);
  } catch {
    /* Display an unavailable preview instead of mutating or crashing. */
  }
  const deleteAfter = pendingDelete
    ? removeRecords(d.state, scope, pendingDelete)
    : null;
  const deleted = deleteAfter
    ? n.total - counts(scopedState(deleteAfter, scope)).total
    : 0;
  return (
    <>
      <AccountPanel data={d} lang={lang} />
      <section className="panel data-overview">
        <h2>{txt(lang, "這份資料屬於誰？", "Whose records are these?")}</h2>
        <strong>
          {label}
          {d.user ? ` · ${d.user.username}` : ""}
        </strong>
        <p>
          {txt(
            lang,
            "以下匯出、還原與刪除只作用於目前醫院／角色。訪客的角色切換是展示功能，並無帳號權限隔離；真正登入由後端綁定身分。",
            "Export, restore and deletion below affect only the current hospital/persona. Guest role switching is a demo with no account security; signed-in identity is bound by the server.",
          )}
        </p>
        <div className="data-counts">
          <span>
            {n.checkins} {txt(lang, "筆目前自評", "current check-ins")}
          </span>
          <span>
            {n.history} {txt(lang, "筆舊版本", "revisions")}
          </span>
          <span>
            {n.measurements} {txt(lang, "筆量測", "measurements")}
          </span>
          <span>
            {n.bookings} {txt(lang, "筆模擬預約", "simulated bookings")}
          </span>
        </div>
      </section>
      {d.mode !== "locked" && (
        <>
          <section className="panel record-manager">
            <div className="card-heading">
              <h2>
                <History size={21} />
                {txt(lang, "歷史紀錄與刪除", "History & deletion")}
              </h2>
              {undo && (
                <button
                  className="button secondary"
                  disabled={disabled}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      const snapshot = undo;
                      const ok = await d.save((s) =>
                        restoreBackup(
                          s,
                          createBackup(snapshot, scope),
                          "replace",
                        ),
                      );
                      setUndo(null);
                      saySaved(ok);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  <Undo2 size={16} />
                  {txt(
                    lang,
                    "復原上次刪除／還原",
                    "Undo last deletion / restore",
                  )}
                </button>
              )}
            </div>
            <p>
              {txt(
                lang,
                "同一天更新自評會保留舊版本，趨勢只使用目前版本。刪除目前自評也會刪除該日舊版本，避免舊內容殘留。一次復原副本只存在本頁記憶體，離開本頁、鎖定或登出即清除。",
                "Updating today's check-in retains revisions; trends use only current entries. Deleting a current check-in also removes that day's revisions. One undo copy stays in this page's memory only and is cleared on navigation, lock or sign-out.",
              )}
            </p>
            <div className="measurement-fields">
              <label>
                {txt(lang, "紀錄類型", "Record type")}
                <select
                  value={kind}
                  onChange={(e) => {
                    setKind(e.target.value as typeof kind);
                    setPage(0);
                  }}
                >
                  <option value="all">
                    {txt(lang, "全部類型", "All types")}
                  </option>
                  {KINDS.map((k) => (
                    <option key={k} value={k}>
                      {kindLabel(k, lang)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {txt(lang, "起始日期", "From date")}
                <input
                  type="date"
                  value={from}
                  onChange={(e) => {
                    setFrom(e.target.value);
                    setPage(0);
                  }}
                />
              </label>
              <label>
                {txt(lang, "結束日期", "To date")}
                <input
                  type="date"
                  value={to}
                  onChange={(e) => {
                    setTo(e.target.value);
                    setPage(0);
                  }}
                />
              </label>
            </div>
            <div className="data-buttons">
              {[7, 30].map((days) => (
                <button
                  key={days}
                  className="button secondary"
                  disabled={disabled}
                  onClick={() => {
                    const start = new Date();
                    start.setDate(start.getDate() - (days - 1));
                    setFrom(localDate(start));
                    setTo(localDate());
                    setPage(0);
                  }}
                >
                  {txt(lang, `最近 ${days} 天`, `Last ${days} days`)}
                </button>
              ))}
              <button
                className="button secondary"
                disabled={disabled || !from || !to || from > to || !rows.length}
                onClick={() =>
                  setPendingDelete({
                    from,
                    to,
                    ...(kind !== "all" ? { kind } : {}),
                  })
                }
              >
                <Trash2 size={16} />
                {txt(lang, "預覽期間刪除", "Preview date-range deletion")}
              </button>
              <button
                className="button danger"
                disabled={disabled || !n.total}
                onClick={() => setPendingDelete({})}
              >
                {txt(
                  lang,
                  "清除此角色全部紀錄",
                  "Clear all records in this scope",
                )}
              </button>
            </div>
            {from && to && from > to && (
              <p role="alert">
                {txt(
                  lang,
                  "起始日期不可晚於結束日期。",
                  "From date must not be later than To date.",
                )}
              </p>
            )}
            {!rows.length ? (
              <p>
                {txt(lang, "此範圍沒有紀錄。", "No records in this selection.")}
              </p>
            ) : (
              <div className="measurement-table-wrap">
                <table className="measurement-table">
                  <thead>
                    <tr>
                      <th>{txt(lang, "日期", "Date")}</th>
                      <th>{txt(lang, "類型／來源", "Type / source")}</th>
                      <th>{txt(lang, "內容", "Details")}</th>
                      <th>{txt(lang, "操作", "Actions")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows
                      .slice(effectivePage * 20, effectivePage * 20 + 20)
                      .map(({ kind: k, record: r, date }) => (
                        <tr key={`${k}-${r.id}`}>
                          <td>{date}</td>
                          <td>
                            {kindLabel(k, lang)}
                            {k === "measurements"
                              ? ` · ${"source" in r ? r.source : ""}`
                              : "simulated" in r && r.simulated
                                ? ` · ${txt(lang, "模擬", "Synthetic")}`
                                : ""}
                          </td>
                          <td>
                            {"values" in r ? (
                              <details>
                                <summary>{r.values.join(" / ")}</summary>
                                <p>
                                  {r.note || txt(lang, "無備註", "No note")}
                                </p>
                                {r.recordedAt && (
                                  <small>
                                    {new Date(r.recordedAt).toLocaleString()}
                                  </small>
                                )}
                              </details>
                            ) : "result" in r ? (
                              `${r.result.kind.toUpperCase()} · ${r.device}`
                            ) : "resource" in r ? (
                              r.resource
                            ) : (
                              ""
                            )}
                          </td>
                          <td>
                            <button
                              className="text-button danger-text"
                              disabled={disabled}
                              onClick={() =>
                                setPendingDelete({ kind: k, id: r.id })
                              }
                            >
                              {txt(lang, "刪除", "Delete")}
                            </button>
                            {k === "checkinHistory" && "values" in r && (
                              <button
                                className="text-button"
                                disabled={disabled}
                                onClick={async () => {
                                  setBusy(true);
                                  try {
                                    setUndo(selected);
                                    saySaved(
                                      await d.save((s) =>
                                        upsertCheckIn(s, {
                                          ...r,
                                          id: crypto.randomUUID(),
                                          recordedAt: new Date().toISOString(),
                                        }),
                                      ),
                                    );
                                  } finally {
                                    setBusy(false);
                                  }
                                }}
                              >
                                {txt(
                                  lang,
                                  "以此版更新當日自評",
                                  "Use this revision for that day",
                                )}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
                <div className="record-pagination">
                  <button
                    className="button secondary"
                    disabled={effectivePage === 0}
                    onClick={() => setPage(effectivePage - 1)}
                  >
                    {txt(lang, "上一頁", "Previous")}
                  </button>
                  <span>
                    {effectivePage + 1} / {Math.ceil(rows.length / 20)} ·{" "}
                    {rows.length} {txt(lang, "筆", "records")}
                  </span>
                  <button
                    className="button secondary"
                    disabled={(effectivePage + 1) * 20 >= rows.length}
                    onClick={() => setPage(effectivePage + 1)}
                  >
                    {txt(lang, "下一頁", "Next")}
                  </button>
                </div>
              </div>
            )}
          </section>
          <div className="measurement-grid">
            <section className="panel backup-panel">
              <h2>
                <LockKeyhole size={21} />
                {txt(lang, "備份與保留", "Backup & retention")}
              </h2>
              <p>
                {txt(
                  lang,
                  "預設匯出密語加密備份，只含目前角色的自評、舊版本、量測與模擬預約。匯出不會刪除現有紀錄；清除網站也不會刪除下載檔。",
                  "Passphrase-encrypted backups contain only this scope's current check-ins, revisions, measurements and simulated bookings. Export retains current records; clearing the website does not delete downloaded files.",
                )}
              </p>
              <form
                className="account-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  void encryptedExport();
                }}
              >
                <label>
                  {txt(
                    lang,
                    "備份密語（至少 12 字元）",
                    "Backup passphrase (12+ characters)",
                  )}
                  <input
                    type="password"
                    autoComplete="off"
                    required
                    minLength={12}
                    maxLength={256}
                    value={backupPassword}
                    onChange={(e) => setBackupPassword(e.target.value)}
                  />
                </label>
                <label>
                  {txt(lang, "再次輸入備份密語", "Repeat backup passphrase")}
                  <input
                    type="password"
                    autoComplete="off"
                    required
                    minLength={12}
                    maxLength={256}
                    value={backupRepeat}
                    onChange={(e) => setBackupRepeat(e.target.value)}
                  />
                </label>
                <button
                  className="button primary"
                  disabled={disabled || backupPassword !== backupRepeat}
                >
                  <Download size={16} />
                  {txt(lang, "下載加密備份", "Download encrypted backup")}
                </button>
              </form>
              <details>
                <summary>
                  {txt(
                    lang,
                    "需要可閱讀的明文 JSON？",
                    "Need readable plaintext JSON?",
                  )}
                </summary>
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={plaintextAck}
                    onChange={(e) => setPlaintextAck(e.target.checked)}
                  />
                  {txt(
                    lang,
                    "我了解此檔未加密，可能含健康資料，會自行保管。",
                    "I understand this file is unencrypted, may contain health data, and must be protected.",
                  )}
                </label>
                <button
                  className="button secondary"
                  disabled={disabled || !plaintextAck}
                  onClick={() => {
                    download(
                      createBackup(d.state, scope, d.user?.id),
                      "PLAINTEXT-backup",
                    );
                    setPlaintextAck(false);
                    setMessage(
                      txt(
                        lang,
                        "已匯出明文備份，請勿任意分享。",
                        "Plaintext backup exported; do not share indiscriminately.",
                      ),
                    );
                  }}
                >
                  {txt(lang, "下載明文備份", "Download plaintext backup")}
                </button>
              </details>
              <details>
                <summary>
                  {txt(lang, "展示資料重載", "Reload demonstration data")}
                </summary>
                <p>
                  {txt(
                    lang,
                    "僅替換此角色資料，不影響其他角色；可用一次復原。",
                    "Replaces only this scope, leaving others unchanged. One undo is available.",
                  )}
                </p>
                <button
                  className="button secondary"
                  disabled={disabled || d.mode === "account"}
                  onClick={() => setReset(true)}
                >
                  {txt(
                    lang,
                    "重載此角色的模擬資料",
                    "Reload this scope's synthetic examples",
                  )}
                </button>
              </details>
            </section>
            <section className="panel backup-panel">
              <h2>
                <ArchiveRestore size={21} />
                {txt(lang, "還原舊資料", "Restore previous records")}
              </h2>
              <p>
                {txt(
                  lang,
                  "支援新版加密／明文備份與舊版匯出。先解析預覽，再選合併或取代；合併保留目前同日自評，備份中的不同版本列入歷史。",
                  "Supports encrypted/plaintext backups and legacy exports. Preview before merging or replacing. Merge keeps current same-day check-ins and adds different backup versions to history.",
                )}
              </p>
              <label className="standalone-label">
                {txt(
                  lang,
                  "還原密語（加密檔需要）",
                  "Restore passphrase (encrypted files)",
                )}
                <input
                  type="password"
                  autoComplete="off"
                  maxLength={256}
                  value={restorePassword}
                  onChange={(e) => setRestorePassword(e.target.value)}
                />
              </label>
              <button
                className="button secondary"
                disabled={disabled}
                onClick={() => file.current?.click()}
              >
                <Upload size={16} />
                {txt(lang, "選擇備份並預覽", "Choose backup & preview")}
              </button>
              <input
                type="file"
                ref={file}
                hidden
                accept=".json,application/json"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  if (f.size > 8000000) {
                    setMessage(
                      txt(lang, "備份檔上限 8 MB。", "Backup limit: 8 MB."),
                    );
                    return;
                  }
                  await inspect(await f.text());
                }}
              />
              <details className="rr-paste">
                <summary>
                  {txt(lang, "貼上備份 JSON", "Paste backup JSON")}
                </summary>
                <label>
                  {txt(lang, "備份內容", "Backup contents")}
                  <textarea
                    rows={6}
                    maxLength={8000000}
                    value={restoreText}
                    onChange={(e) => setRestoreText(e.target.value)}
                  />
                </label>
                <button
                  className="button secondary"
                  disabled={disabled || !restoreText.trim()}
                  onClick={() => void inspect()}
                >
                  {txt(lang, "解析並預覽還原", "Validate & preview restore")}
                </button>
              </details>
              {preview && (
                <div className="restore-preview">
                  <h3>
                    {txt(
                      lang,
                      "還原預覽（尚未套用）",
                      "Restore preview (not applied)",
                    )}
                  </h3>
                  <p>
                    {preview.scope.hospital} / {preview.scope.persona} ·{" "}
                    {counts(preview.data).total}{" "}
                    {txt(lang, "筆備份紀錄", "backup records")}
                  </p>
                  <label className="standalone-label">
                    {txt(lang, "還原方式", "Restore mode")}
                    <select
                      value={restoreMode}
                      onChange={(e) =>
                        setRestoreMode(e.target.value as typeof restoreMode)
                      }
                    >
                      <option value="merge">
                        {txt(
                          lang,
                          "合併，保留目前資料",
                          "Merge, preserve current records",
                        )}
                      </option>
                      <option value="replace">
                        {txt(
                          lang,
                          "取代此角色全部資料",
                          "Replace all records in this scope",
                        )}
                      </option>
                    </select>
                  </label>
                  <p>
                    {txt(
                      lang,
                      `此角色 ${n.total} → ${proposed ? counts(scopedState(proposed, scope)).total : 0} 筆；其他角色不變。`,
                      `This scope: ${n.total} → ${proposed ? counts(scopedState(proposed, scope)).total : 0} records; other scopes unchanged.`,
                    )}
                  </p>
                  {!proposed && (
                    <p role="alert">
                      {txt(
                        lang,
                        "合併後超出紀錄上限或資料不相容，請選擇取代或先減少資料。",
                        "Merged records exceed limits or are incompatible. Choose replace or reduce records first.",
                      )}
                    </p>
                  )}
                  <div className="data-buttons">
                    <button
                      className="button primary"
                      disabled={disabled || !proposed}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          setUndo(selected);
                          saySaved(
                            await d.save((s) =>
                              restoreBackup(s, preview, restoreMode),
                            ),
                          );
                          setPreview(null);
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      {txt(lang, "確認套用還原", "Confirm restore")}
                    </button>
                    <button
                      className="button secondary"
                      onClick={() => setPreview(null)}
                    >
                      {txt(lang, "取消還原", "Cancel restore")}
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        </>
      )}
      <section className="panel privacy-boundaries">
        <h2>{txt(lang, "資料保護界線", "Data protection boundaries")}</h2>
        <p>
          {txt(
            lang,
            "影片與原始間期不保存、不上傳。訪客與本機加密模式不傳送健康紀錄；登入帳號後才會經同站 API 保存摘要。院方洞察仍是獨立模擬統計，不讀取個人紀錄。備份、管理者備份及依法需保存的紀錄需分別處理，刪除此頁資料不代表所有副本都已清除。",
            "Video and raw intervals are neither stored nor uploaded. Guest/vault modes do not send health records; signed-in accounts save summaries through the same-origin API. Hospital insights remain independent synthetic aggregates. Downloaded/operator backups and legally retained records need separate handling; deleting page records does not erase every copy.",
          )}
        </p>
        <p>
          {txt(
            lang,
            "本機加密採 AES-GCM，密語衍生金鑰不寫入瀏覽器儲存；解鎖期間仍需防範惡意腳本與裝置被控制。帳號後端與加密功能仍需院方資安及法遵審查，尚不代表可直接正式收集員工健康資料。",
            "Local encryption uses AES-GCM; passphrase-derived keys are not persisted in browser storage. Unlocked sessions remain exposed to malicious scripts/device compromise. The account backend and encryption still need institutional security/legal review before collecting real staff health data.",
          )}
        </p>
      </section>
      {message && (
        <p className="operation-message" role="status">
          {message}
        </p>
      )}
      {pendingDelete && (
        <Modal
          title={txt(lang, "確認刪除範圍", "Confirm deletion scope")}
          close={() => setPendingDelete(null)}
        >
          <p>
            {label} ·{" "}
            {txt(
              lang,
              `將移除 ${deleted} 筆紀錄。其他醫院／角色不受影響。刪除自評包含該日舊版本。`,
              `Removes ${deleted} records. Other hospitals/personas are unaffected. Deleting a current check-in includes that day's revisions.`,
            )}
          </p>
          <p>
            {txt(
              lang,
              "可在本頁復原一次；下載備份不會一起刪除。",
              "One undo is available on this page. Downloaded backups are not deleted.",
            )}
          </p>
          <div className="modal-actions">
            <button
              className="button secondary"
              onClick={() => setPendingDelete(null)}
            >
              {txt(lang, "取消", "Cancel")}
            </button>
            <button
              className="button danger"
              disabled={disabled || deleted === 0}
              onClick={async () => {
                setBusy(true);
                try {
                  setUndo(selected);
                  saySaved(
                    await d.save((s) => removeRecords(s, scope, pendingDelete)),
                  );
                  setPendingDelete(null);
                } finally {
                  setBusy(false);
                }
              }}
            >
              {txt(lang, "確認刪除紀錄", "Confirm deletion")}
            </button>
          </div>
        </Modal>
      )}
      {reset && (
        <Modal
          title={txt(
            lang,
            "重載此角色模擬資料？",
            "Reload this scope's examples?",
          )}
          close={() => setReset(false)}
        >
          <p>
            {txt(
              lang,
              "會取代此角色的所有紀錄，包含實測與舊版。請先備份需要的資料。",
              "Replaces every record in this scope, including measurements and revisions. Back up needed records first.",
            )}
          </p>
          <div className="modal-actions">
            <button
              className="button secondary"
              onClick={() => setReset(false)}
            >
              {txt(lang, "取消", "Cancel")}
            </button>
            <button
              className="button primary"
              disabled={disabled}
              onClick={async () => {
                setBusy(true);
                try {
                  setUndo(selected);
                  saySaved(
                    await d.save((s) =>
                      restoreBackup(
                        s,
                        createBackup(seedState(), scope),
                        "replace",
                      ),
                    ),
                  );
                  setReset(false);
                } finally {
                  setBusy(false);
                }
              }}
            >
              {txt(lang, "確認重載範例", "Confirm reload")}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
