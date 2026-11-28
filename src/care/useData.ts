import { useCallback, useEffect, useRef, useState } from "react";
import type { SavedState } from "./types";
import { emptyState, seedState, STORAGE_KEY, validState } from "./storage";
import {
  decrypt,
  encrypt,
  seal,
  normalizeState,
  belongs,
  KINDS,
  type Envelope,
} from "./lifecycle";
import { VAULT_KEY, writeVault, deleteVault } from "./vaultStorage";
import { validDemoState } from "./demo";
import { readApiResponse } from "./apiResponse";
export type User = {
  id: string;
  username: string;
  hospital: string;
  persona: string;
};
export type Mode = "memory" | "vault" | "locked" | "account";
export type Update = (s: SavedState) => SavedState;
const exists = (key: string) => {
  try {
    return localStorage.getItem(key) !== null;
  } catch {
    return false;
  }
};
export function useData() {
  const [state, setState] = useState<SavedState>(() =>
    exists(VAULT_KEY) ? emptyState() : seedState(),
  );
  const [mode, setMode] = useState<Mode>(() =>
    exists(VAULT_KEY) ? "locked" : "memory",
  );
  const [loading, setLoading] = useState(true),
    [backend, setBackend] = useState(false),
    [user, setUser] = useState<User | null>(null),
    [saving, setSaving] = useState(false),
    [dirty, setDirty] = useState(false),
    [error, setError] = useState("");
  const [hasVault, setHasVault] = useState(() => exists(VAULT_KEY)),
    [legacy, setLegacy] = useState(() => exists(STORAGE_KEY));
  const current = useRef(state),
    modeRef = useRef(mode),
    userRef = useRef<User | null>(null),
    revision = useRef(0),
    csrf = useRef("");
  const key = useRef<CryptoKey | null>(null),
    salt = useRef(""),
    volatileVault = useRef<Envelope | null>(null),
    epoch = useRef(0),
    blocked = useRef(false),
    pending = useRef(0),
    queue = useRef<Promise<unknown>>(Promise.resolve());
  const [generation, setGeneration] = useState(0);
  const [demoOnly, setDemoOnly] = useState(false);
  const vaultExpected = useRef<string | null>(null);
  const replace = useCallback((s: SavedState) => {
    current.current = s;
    setState(s);
  }, []);
  const changeMode = (m: Mode) => {
    modeRef.current = m;
    setMode(m);
  };
  const api = async (path: string, method = "GET", body?: unknown) => {
    const response = await fetch(`${import.meta.env.BASE_URL}api/${path}`, {
      method,
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(csrf.current ? { "X-CSRF-Token": csrf.current } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(12000),
    });
    return readApiResponse(response);
  };
  const installAccount = async (session: { user: User; csrf: string }) => {
    csrf.current = session.csrf;
    const result = await api("records");
    if (
      !validState(result.data) ||
      !Number.isSafeInteger(result.revision) ||
      KINDS.some((k) =>
        (result.data[k] ?? []).some((r) => !belongs(r, session.user)),
      )
    )
      throw new Error("invalid_account_data");
    epoch.current++;
    userRef.current = session.user;
    setUser(session.user);
    key.current = null;
    changeMode("account");
    revision.current = result.revision;
    blocked.current = false;
    setDirty(false);
    setError("");
    replace(normalizeState(result.data));
    setGeneration((g) => g + 1);
  };
  useEffect(() => {
    let active = true;
    const controller = new AbortController(),
      timer = setTimeout(() => controller.abort(), 5000);
    (async () => {
      try {
        const response = await fetch(
          `${import.meta.env.BASE_URL}runtime.json`,
          { cache: "no-store", signal: controller.signal },
        );
        const runtime = await response.json();
        if (!active || runtime.backend !== true) return;
        setBackend(true);
        setDemoOnly(runtime.demoOnly === true);
        const session = await api("session");
        if (active && session.user) await installAccount(session);
      } catch {
        if (active) setError("backend_unavailable");
      } finally {
        clearTimeout(timer);
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timer);
    };
    // One boot discovery only; subsequent transitions are explicit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const save = async (update: Update): Promise<boolean> => {
    if (modeRef.current === "locked" || loading) return false;
    let next: SavedState;
    try {
      next = update(current.current);
      if (!validState(next)) throw new Error();
      if (
        demoOnly &&
        modeRef.current === "account" &&
        userRef.current &&
        !validDemoState(next, userRef.current)
      ) {
        setError("mock_data_only");
        return false;
      }
    } catch {
      setError("invalid_records");
      return false;
    }
    replace(next);
    const atEpoch = epoch.current,
      atMode = modeRef.current,
      account = userRef.current;
    if (atMode === "memory") {
      setError("");
      return true;
    }
    pending.current++;
    setSaving(true);
    setDirty(true);
    const job = queue.current.then(async () => {
      if (atEpoch !== epoch.current) return false;
      try {
        if (atMode === "vault") {
          if (!key.current) throw new Error("vault_locked");
          const envelope = await seal(
            { format: "aura-care-local-vault", version: 1, data: next },
            key.current,
            salt.current,
          );
          const raw = JSON.stringify(envelope);
          await writeVault(
            localStorage,
            navigator.locks,
            vaultExpected.current,
            raw,
          );
          vaultExpected.current = raw;
          volatileVault.current = null;
        } else if (account) {
          if (blocked.current) throw new Error("revision_conflict");
          const result = await api("records", "PUT", {
            expectedRevision: revision.current,
            data: next,
          });
          if (
            !Number.isSafeInteger(result.revision) ||
            result.revision !== revision.current + 1
          )
            throw new Error("invalid_api_response");
          revision.current = result.revision;
        }
        if (atEpoch === epoch.current) {
          setError("");
          if (pending.current === 1) setDirty(false);
        }
        return true;
      } catch (e) {
        const reason = e instanceof Error ? e.message : "save_failed";
        if (atEpoch === epoch.current) {
          setError(reason);
          if (reason === "revision_conflict") blocked.current = true;
        }
        return false;
      } finally {
        pending.current--;
        if (atEpoch === epoch.current) setSaving(pending.current > 0);
      }
    });
    queue.current = job;
    return job;
  };
  const enableVault = async (password: string) => {
    if (modeRef.current !== "memory") throw new Error("use_guest_first");
    await queue.current;
    if (hasVault) throw new Error("existing_vault");
    const result = await encrypt(
      { format: "aura-care-local-vault", version: 1, data: current.current },
      password,
    );
    // Derivation is asynchronous: include any entries added while it was running.
    let snapshot: SavedState, raw: string;
    do {
      snapshot = current.current;
      raw = JSON.stringify(
        await seal(
          { format: "aura-care-local-vault", version: 1, data: snapshot },
          result.key,
          result.envelope.salt,
        ),
      );
    } while (snapshot !== current.current);
    try {
      await writeVault(localStorage, navigator.locks, null, raw);
    } catch (e) {
      setHasVault(exists(VAULT_KEY));
      throw e;
    }
    vaultExpected.current = raw;
    key.current = result.key;
    salt.current = result.envelope.salt;
    setHasVault(true);
    changeMode("vault");
    setDirty(false);
    setError("");
  };
  const unlock = async (password: string) => {
    if (modeRef.current === "account") throw new Error("sign_out_first");
    await queue.current;
    const storedRaw = localStorage.getItem(VAULT_KEY),
      recovering = !!volatileVault.current;
    const envelope = volatileVault.current ?? JSON.parse(storedRaw ?? "null");
    const result = await decrypt(envelope, password),
      v = result.value;
    if (
      v?.format !== "aura-care-local-vault" ||
      v.version !== 1 ||
      !validState(v.data)
    )
      throw new Error("invalid_vault");
    if (!recovering && localStorage.getItem(VAULT_KEY) !== storedRaw)
      throw new Error("vault_conflict");
    const conflicted = recovering && storedRaw !== vaultExpected.current;
    epoch.current++;
    key.current = result.key;
    salt.current = envelope.salt;
    changeMode(conflicted ? "memory" : "vault");
    userRef.current = null;
    setUser(null);
    setError(conflicted ? "vault_conflict" : "");
    setDirty(false);
    replace(normalizeState(v.data));
    setGeneration((g) => g + 1);
    if (!recovering) vaultExpected.current = storedRaw;
    if (conflicted) {
      key.current = null;
      volatileVault.current = null;
    } else if (volatileVault.current) await save((s) => s);
  };
  const lock = async () => {
    await queue.current;
    if (modeRef.current !== "vault") return;
    if (key.current) {
      volatileVault.current = await seal(
        { format: "aura-care-local-vault", version: 1, data: current.current },
        key.current,
        salt.current,
      );
      try {
        const raw = JSON.stringify(volatileVault.current);
        await writeVault(
          localStorage,
          navigator.locks,
          vaultExpected.current,
          raw,
        );
        vaultExpected.current = raw;
        volatileVault.current = null;
      } catch (e) {
        setError(e instanceof Error ? e.message : "save_failed");
      }
    }
    epoch.current++;
    key.current = null;
    replace(emptyState());
    changeMode("locked");
    setGeneration((g) => g + 1);
  };
  const guest = async () => {
    await queue.current;
    if (modeRef.current === "account") throw new Error("sign_out_first");
    epoch.current++;
    key.current = null;
    replace(seedState());
    changeMode("memory");
    setDirty(false);
    setError("");
    setGeneration((g) => g + 1);
  };
  const removeVault = async () => {
    await queue.current;
    await deleteVault(localStorage, navigator.locks);
    volatileVault.current = null;
    key.current = null;
    setHasVault(false);
    if (modeRef.current === "vault" || modeRef.current === "locked") {
      epoch.current++;
      replace(emptyState());
      changeMode("memory");
      setDirty(false);
      setError("");
      setGeneration((g) => g + 1);
    }
  };
  const loadLegacy = async () => {
    if (modeRef.current === "account") throw new Error("sign_out_first");
    await queue.current;
    const legacyState = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (!validState(legacyState)) throw new Error("invalid_legacy");
    epoch.current++;
    key.current = null;
    replace(normalizeState(legacyState));
    changeMode("memory");
    setGeneration((g) => g + 1);
    setError("");
    setDirty(false);
  };
  const removeLegacy = () => {
    localStorage.removeItem(STORAGE_KEY);
    setLegacy(false);
  };
  const login = async (username: string, password: string) => {
    await queue.current;
    const session = await api("login", "POST", { username, password });
    await installAccount(session);
  };
  const createDemoAccount = async (hospital: string, persona: string) => {
    if (!demoOnly || modeRef.current === "account")
      throw new Error("demo_only");
    return (await api("demo-account", "POST", {
      hospital,
      persona,
      mockOnly: true,
    })) as { username: string; password: string; expiresAt: string };
  };
  const logout = async () => {
    await queue.current;
    await api("logout", "POST", {});
    epoch.current++;
    csrf.current = "";
    userRef.current = null;
    setUser(null);
    key.current = null;
    replace(emptyState());
    changeMode("memory");
    blocked.current = false;
    setDirty(false);
    setError("");
    setGeneration((g) => g + 1);
  };
  const reloadAccount = async () => {
    await queue.current;
    const session = await api("session");
    if (!session.user) throw new Error("sign_in_required");
    await installAccount(session);
  };
  const changePassword = async (currentPassword: string, next: string) => {
    await queue.current;
    await api("password", "POST", { current: currentPassword, next });
    epoch.current++;
    csrf.current = "";
    userRef.current = null;
    setUser(null);
    replace(emptyState());
    changeMode("memory");
    setDirty(false);
    setGeneration((g) => g + 1);
  };
  const lockRef = useRef(lock);
  const logoutRef = useRef(logout),
    expiring = useRef(false);
  useEffect(() => {
    lockRef.current = lock;
    logoutRef.current = logout;
  });
  useEffect(() => {
    let last = Date.now();
    const activity = () => {
        last = Date.now();
      },
      visibility = () => {
        if (document.hidden && modeRef.current === "vault")
          void lockRef.current();
      };
    const timer = setInterval(() => {
      if (modeRef.current === "vault" && Date.now() - last > 5 * 60000)
        void lockRef.current();
      if (
        modeRef.current === "account" &&
        Date.now() - last > 15 * 60000 &&
        !expiring.current
      ) {
        expiring.current = true;
        void logoutRef
          .current()
          .catch(() => {
            epoch.current++;
            csrf.current = "";
            userRef.current = null;
            setUser(null);
            replace(emptyState());
            changeMode("memory");
            setDirty(false);
            setError("logout_unconfirmed");
            setGeneration((g) => g + 1);
          })
          .finally(() => {
            expiring.current = false;
          });
      }
    }, 15000);
    window.addEventListener("pointerdown", activity);
    window.addEventListener("keydown", activity);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      clearInterval(timer);
      window.removeEventListener("pointerdown", activity);
      window.removeEventListener("keydown", activity);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [replace]);
  return {
    state,
    mode,
    loading,
    backend,
    demoOnly,
    createDemoAccount,
    user,
    saving,
    dirty,
    error,
    legacy,
    hasVault,
    generation,
    save,
    enableVault,
    unlock,
    lock,
    guest,
    removeVault,
    loadLegacy,
    removeLegacy,
    login,
    logout,
    reloadAccount,
    changePassword,
    retry: () => save((s) => s),
  };
}
export type DataController = ReturnType<typeof useData>;
