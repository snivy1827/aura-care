import { txt, type Lang } from "./types";
import type { Mode } from "./useData";
export const modeLabel = (lang: Lang, mode: Mode) =>
  txt(
    lang,
    mode === "memory"
      ? "訪客：僅本次記憶體"
      : mode === "vault"
        ? "本機加密保存"
        : mode === "locked"
          ? "本機資料已鎖定"
          : "帳號後端保存",
    mode === "memory"
      ? "Guest: memory only"
      : mode === "vault"
        ? "Encrypted local vault"
        : mode === "locked"
          ? "Local vault locked"
          : "Account server storage",
  );
