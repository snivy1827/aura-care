export const VAULT_KEY = "aura-care-encrypted-v1";
type StorageLike = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
};
type LocksLike = {
  request: <T>(name: string, callback: () => T | Promise<T>) => Promise<T>;
};
export async function writeVault(
  storage: StorageLike,
  locks: LocksLike | undefined,
  expected: string | null,
  value: string,
) {
  if (!locks) throw new Error("vault_lock_unavailable");
  return locks.request("aura-care-vault-write-v1", () => {
    if (storage.getItem(VAULT_KEY) !== expected)
      throw new Error("vault_conflict");
    storage.setItem(VAULT_KEY, value);
  });
}
export async function deleteVault(
  storage: StorageLike,
  locks: LocksLike | undefined,
) {
  if (!locks) throw new Error("vault_lock_unavailable");
  return locks.request("aura-care-vault-write-v1", () =>
    storage.removeItem(VAULT_KEY),
  );
}
