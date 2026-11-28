import { useState } from "react";
import { LockKeyhole, LogIn, ShieldCheck } from "lucide-react";
import { txt, type Lang } from "./types";
import type { DataController } from "./useData";
import { Modal } from "./ui";
import { modeLabel } from "./dataLabels";
export function AccountPanel({
  data: d,
  lang,
}: {
  data: DataController;
  lang: Lang;
}) {
  const [password, setPassword] = useState(""),
    [repeat, setRepeat] = useState(""),
    [username, setUsername] = useState(""),
    [loginPassword, setLoginPassword] = useState(""),
    [ack, setAck] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const [confirm, setConfirm] = useState<
      "vault" | "legacy" | "logout" | "reload" | null
    >(null),
    [oldPassword, setOldPassword] = useState(""),
    [newPassword, setNewPassword] = useState("");
  const run = async (
    action: () => Promise<unknown> | unknown,
    success: string,
  ) => {
    setBusy(true);
    setMessage("");
    try {
      await action();
      setPassword("");
      setRepeat("");
      setLoginPassword("");
      setOldPassword("");
      setNewPassword("");
      setAck(false);
      setMessage(success);
      setConfirm(null);
    } catch (e) {
      const reason = e instanceof Error ? e.message : "";
      setMessage(
        reason === "vault_lock_unavailable"
          ? txt(
              lang,
              "此瀏覽器不支援安全的分頁寫入鎖，未更動加密檔。請改用新版瀏覽器，或使用加密備份。",
              "This browser lacks safe cross-tab write locks. The vault was not changed. Use a newer browser or an encrypted backup.",
            )
          : reason === "vault_conflict"
            ? txt(
                lang,
                "另一分頁已更新加密檔，未覆寫；請先備份本次內容，再重新載入。",
                "Another tab updated the vault. It was not overwritten; back up this session and reload.",
              )
            : txt(
                lang,
                "操作未完成。請檢查密語／帳密、連線及模式；密語錯誤或備份毀損都無法解鎖。資料未被自動覆寫。",
                "Operation failed. Check passphrase/credentials, connection and mode. A wrong passphrase or damaged vault cannot unlock; data was not automatically overwritten.",
              ),
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="panel account-panel">
      <div className="card-heading">
        <h2>
          <ShieldCheck size={22} />
          {txt(lang, "保存方式與登入", "Storage & sign-in")}
        </h2>
        <span className="tag muted">{modeLabel(lang, d.mode)}</span>
      </div>
      <p>
        {txt(
          lang,
          "訪客預設只保留本次頁面記憶體，重新整理或關閉頁面會遺失。加密保存需用你自己的密語解鎖；忘記密語無法代為找回。解鎖期間，瀏覽器惡意程式或共用電腦仍有風險。",
          "Guest records stay in this page's memory and are lost on refresh/close. An encrypted vault needs your passphrase; a forgotten passphrase cannot be recovered. Malware or a shared computer remains a risk while unlocked.",
        )}
      </p>
      {d.mode !== "account" && (
        <>
          <form
            className="account-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (d.hasVault)
                void run(
                  () => d.unlock(password),
                  txt(lang, "已解鎖加密資料。", "Encrypted records unlocked."),
                );
              else if (password === repeat)
                void run(
                  () => d.enableVault(password),
                  txt(
                    lang,
                    "已啟用加密保存。舊版明文副本如仍存在，可在下方另行移除。",
                    "Encrypted storage enabled. Any legacy plaintext copy can be removed separately below.",
                  ),
                );
            }}
          >
            {d.mode !== "vault" && (
              <>
                <label>
                  {txt(
                    lang,
                    d.hasVault ? "本機密語" : "設定本機密語（至少 12 字元）",
                    d.hasVault
                      ? "Local passphrase"
                      : "Local passphrase (12+ characters)",
                  )}
                  <input
                    type="password"
                    autoComplete="off"
                    minLength={12}
                    maxLength={256}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </label>
                {!d.hasVault && (
                  <label>
                    {txt(lang, "再次輸入密語", "Repeat passphrase")}
                    <input
                      type="password"
                      autoComplete="off"
                      minLength={12}
                      maxLength={256}
                      required
                      value={repeat}
                      onChange={(e) => setRepeat(e.target.value)}
                    />
                  </label>
                )}
                {d.hasVault && d.mode === "memory" && (
                  <label className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={ack}
                      onChange={(e) => setAck(e.target.checked)}
                      required
                    />
                    {txt(
                      lang,
                      "我已備份需要的訪客紀錄；解鎖後會載入原有加密資料，本次紀錄不會自動合併。",
                      "I backed up needed guest records. Unlocking loads the vault without automatically merging this session.",
                    )}
                  </label>
                )}
                <button
                  className="button primary"
                  disabled={
                    busy ||
                    d.loading ||
                    d.saving ||
                    (!d.hasVault && password !== repeat)
                  }
                >
                  <LockKeyhole size={16} />
                  {txt(
                    lang,
                    d.hasVault ? "解鎖本機資料" : "啟用加密保存",
                    d.hasVault
                      ? "Unlock local vault"
                      : "Enable encrypted storage",
                  )}
                </button>
              </>
            )}
          </form>
          {d.mode === "vault" && (
            <div className="data-buttons">
              <button
                className="button secondary"
                disabled={busy || d.saving}
                onClick={() =>
                  void run(
                    d.lock,
                    txt(
                      lang,
                      "已鎖定，解密金鑰已從應用記憶體移除。",
                      "Locked; decryption key removed from app memory.",
                    ),
                  )
                }
              >
                {txt(lang, "立即鎖定", "Lock now")}
              </button>
              <span className="small-note">
                {txt(
                  lang,
                  "離開分頁或閒置五分鐘自動鎖定。",
                  "Locks when leaving the tab or after five minutes idle.",
                )}
              </span>
            </div>
          )}
          {d.mode === "locked" && (
            <button
              className="text-button"
              disabled={busy}
              onClick={() =>
                void run(
                  d.guest,
                  txt(
                    lang,
                    "已開啟訪客模式，原加密檔保留。",
                    "Guest mode opened; existing vault retained.",
                  ),
                )
              }
            >
              {txt(
                lang,
                "使用訪客模式（保留加密檔）",
                "Use guest mode (keep vault)",
              )}
            </button>
          )}
          {d.hasVault && (
            <button
              className="text-button danger-text"
              disabled={busy || d.saving}
              onClick={() => setConfirm("vault")}
            >
              {txt(
                lang,
                "移除此裝置的加密保存檔",
                "Remove this device's encrypted vault",
              )}
            </button>
          )}
          {d.legacy && (
            <div className="legacy-notice">
              <strong>
                {txt(
                  lang,
                  "偵測到舊版明文紀錄，尚未自動載入。",
                  "Legacy plaintext records detected; not automatically loaded.",
                )}
              </strong>
              <p>
                {txt(
                  lang,
                  "可先載入本次記憶體、製作加密備份，再明確移除舊副本。",
                  "Load into memory, make an encrypted backup, then explicitly remove the old copy.",
                )}
              </p>
              <div className="data-buttons">
                <button
                  className="button secondary"
                  disabled={busy || d.saving || d.mode === "vault"}
                  onClick={() =>
                    void run(
                      d.loadLegacy,
                      txt(
                        lang,
                        "舊資料已載入本次記憶體，原副本保留。",
                        "Legacy data loaded into memory; original retained.",
                      ),
                    )
                  }
                >
                  {txt(
                    lang,
                    "載入舊紀錄到訪客模式",
                    "Load legacy records into guest mode",
                  )}
                </button>
                <button
                  className="button secondary"
                  disabled={busy}
                  onClick={() => setConfirm("legacy")}
                >
                  {txt(
                    lang,
                    "移除舊版明文副本",
                    "Remove legacy plaintext copy",
                  )}
                </button>
              </div>
            </div>
          )}
        </>
      )}
      <hr />
      {d.backend ? (
        d.mode === "account" ? (
          <>
            <h3>
              {txt(lang, "已登入", "Signed in")}: {d.user?.username}
            </h3>
            <p>
              {txt(
                lang,
                "資料依後端驗證的帳號與醫院隔離；訪客／本機資料不會自動上傳。閒置十五分鐘會登出並清除此頁記憶體，保存失敗時請立即備份。這是可自行部署的帳密後端，院內 SSO 尚未設定。",
                "Data is scoped by the server-verified account/hospital, without automatic guest/local upload. Fifteen minutes idle signs out and clears page memory; back up failed saves promptly. This self-hosted password backend does not yet have hospital SSO.",
              )}
            </p>
            <div className="data-buttons">
              <button
                className="button secondary"
                disabled={busy || d.saving}
                onClick={() => setConfirm("logout")}
              >
                {txt(
                  lang,
                  "登出並清除此頁記憶體",
                  "Sign out & clear page memory",
                )}
              </button>
              <button
                className="button secondary"
                disabled={busy || d.saving}
                onClick={() => setConfirm("reload")}
              >
                {txt(lang, "重新載入帳號資料", "Reload account data")}
              </button>
              {d.error && (
                <button
                  className="button secondary"
                  disabled={busy || d.saving}
                  onClick={() =>
                    void run(
                      d.retry,
                      txt(
                        lang,
                        "已送出重試，請查看同步狀態。",
                        "Retry sent; check sync status.",
                      ),
                    )
                  }
                >
                  {txt(
                    lang,
                    "重試保存（含版本檢查）",
                    "Retry save (with version check)",
                  )}
                </button>
              )}
            </div>
            <details>
              <summary>
                {txt(lang, "變更帳號密碼", "Change account password")}
              </summary>
              <form
                className="account-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  void run(
                    () => d.changePassword(oldPassword, newPassword),
                    txt(
                      lang,
                      "密碼已更新，所有登入工作階段已撤銷，請重新登入。",
                      "Password updated; all sessions revoked. Sign in again.",
                    ),
                  );
                }}
              >
                <label>
                  {txt(lang, "目前密碼", "Current password")}
                  <input
                    required
                    type="password"
                    autoComplete="current-password"
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                  />
                </label>
                <label>
                  {txt(
                    lang,
                    "新密碼（至少 15 字元）",
                    "New password (15+ characters)",
                  )}
                  <input
                    required
                    type="password"
                    minLength={15}
                    maxLength={128}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </label>
                <button
                  className="button secondary"
                  disabled={busy || d.saving || d.dirty}
                >
                  {txt(lang, "更新密碼並登出", "Update password & sign out")}
                </button>
              </form>
            </details>
          </>
        ) : (
          <form
            className="account-form"
            onSubmit={(e) => {
              e.preventDefault();
              void run(
                () => d.login(username, loginPassword),
                txt(
                  lang,
                  "已登入並載入帳號資料，未上傳訪客紀錄。",
                  "Signed in; account records loaded without uploading guest data.",
                ),
              );
            }}
          >
            <h3>
              {txt(
                lang,
                "登入院方部署的帳號服務",
                "Sign in to the deployed account service",
              )}
            </h3>
            <p>
              {txt(
                lang,
                "帳號由部署管理者建立；密碼不存瀏覽器。這個後端未串接院內 SSO，正式試辦仍需院方審查。",
                "Accounts are provisioned by the deployment operator; passwords are not stored in the browser. Hospital SSO and formal pilot approval remain separate work.",
              )}
            </p>
            <label>
              {txt(lang, "帳號", "Username")}
              <input
                autoComplete="username"
                required
                maxLength={64}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </label>
            <label>
              {txt(lang, "密碼", "Password")}
              <input
                autoComplete="current-password"
                type="password"
                required
                maxLength={128}
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
              />
            </label>
            <label className="checkbox-row">
              <input
                type="checkbox"
                required
                checked={ack}
                onChange={(e) => setAck(e.target.checked)}
              />
              {txt(
                lang,
                "我已備份需要的本次紀錄。登入會載入帳號資料，不會自動合併或上傳訪客／本機資料。",
                "I backed up needed session records. Sign-in loads account data without automatically merging/uploading guest or local records.",
              )}
            </label>
            <button
              className="button primary"
              disabled={busy || d.saving || d.loading}
            >
              <LogIn size={16} />
              {txt(lang, "登入", "Sign in")}
            </button>
          </form>
        )
      ) : (
        <div className="account-unavailable">
          <h3>
            {txt(
              lang,
              "公開展示目前沒有帳號伺服器",
              "This public demo has no account server",
            )}
          </h3>
          <p>
            {txt(
              lang,
              "可使用訪客與本機加密保存。repo 內另附可運作的帳號後端、資料隔離與部署指引；院方自行架設後，此處才會出現真正登入表單。",
              "Use guest mode or an encrypted local vault. The repo includes a working account backend, data isolation and deployment guide; its real sign-in form appears when self-hosted.",
            )}
          </p>
          <a
            href="https://github.com/snivy1827/aura-care/blob/main/docs/ACCOUNT-SERVER.md"
            target="_blank"
            rel="noreferrer"
          >
            {txt(
              lang,
              "查看帳號後端部署說明",
              "Account server deployment guide",
            )}
          </a>
        </div>
      )}
      {message && (
        <p role="status" className="operation-message">
          {message}
        </p>
      )}
      {confirm && (
        <Modal
          title={txt(lang, "確認資料操作", "Confirm data action")}
          close={() => setConfirm(null)}
        >
          <p>
            {txt(
              lang,
              confirm === "vault"
                ? "將刪除此裝置的加密保存檔，並清除已解鎖的本機記憶體。已下載備份與伺服器資料不會刪除，請先確認備份。"
                : confirm === "legacy"
                  ? "將移除此網站舊版 localStorage 明文副本；其他下載檔不受影響，請先備份。"
                  : confirm === "logout"
                    ? "將登出並清除此頁資料與復原副本。若有未同步的變更，請先匯出。伺服器紀錄保留。"
                    : "將以伺服器版本取代本次記憶體資料；未同步變更會遺失，請先匯出。",
              confirm === "vault"
                ? "Deletes this device's encrypted vault and unlocked local memory. Downloaded backups and server records remain; back up first."
                : confirm === "legacy"
                  ? "Removes this site's legacy plaintext localStorage copy; downloaded files remain. Back up first."
                  : confirm === "logout"
                    ? "Signs out and clears page data/undo copies. Export unsynced changes first. Server records remain."
                    : "Replaces page memory with the server version. Export unsynced changes first.",
            )}
          </p>
          <div className="modal-actions">
            <button
              className="button secondary"
              onClick={() => setConfirm(null)}
            >
              {txt(lang, "取消", "Cancel")}
            </button>
            <button
              className="button danger"
              disabled={busy || d.saving}
              onClick={() =>
                void run(
                  confirm === "vault"
                    ? d.removeVault
                    : confirm === "legacy"
                      ? d.removeLegacy
                      : confirm === "logout"
                        ? d.logout
                        : d.reloadAccount,
                  txt(lang, "操作已完成。", "Operation complete."),
                )
              }
            >
              {txt(lang, "確認執行", "Confirm")}
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
