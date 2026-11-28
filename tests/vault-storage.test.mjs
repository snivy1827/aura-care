import test from "node:test";
import assert from "node:assert/strict";
import {
  VAULT_KEY,
  writeVault,
  deleteVault,
} from "../src/care/vaultStorage.ts";
function fixture() {
  const values = new Map(),
    storage = {
      getItem: (k) => values.get(k) ?? null,
      setItem: (k, v) => values.set(k, v),
      removeItem: (k) => values.delete(k),
    };
  let tail = Promise.resolve();
  const locks = {
    request: (_name, fn) => {
      const task = tail.then(fn);
      tail = task.catch(() => {});
      return task;
    },
  };
  return { storage, locks };
}
test("a stale vault writer and second creation cannot overwrite existing ciphertext", async () => {
  const { storage, locks } = fixture();
  await writeVault(storage, locks, null, "first");
  await assert.rejects(
    () => writeVault(storage, locks, null, "second"),
    /vault_conflict/,
  );
  assert.equal(storage.getItem(VAULT_KEY), "first");
  await writeVault(storage, locks, "first", "newer");
  await assert.rejects(
    () => writeVault(storage, locks, "first", "stale"),
    /vault_conflict/,
  );
  assert.equal(storage.getItem(VAULT_KEY), "newer");
});
test("coordinated concurrent vault writers have one winner and one conflict", async () => {
  const { storage, locks } = fixture();
  await writeVault(storage, locks, null, "initial");
  const results = await Promise.allSettled([
    writeVault(storage, locks, "initial", "writer-a"),
    writeVault(storage, locks, "initial", "writer-b"),
  ]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(results.filter((r) => r.status === "rejected").length, 1);
  assert.equal(storage.getItem(VAULT_KEY), "writer-a");
});
test("unsupported locks fail closed and deletion cannot be undone by a stale writer", async () => {
  const { storage, locks } = fixture();
  await assert.rejects(
    () => writeVault(storage, undefined, null, "unsafe"),
    /vault_lock_unavailable/,
  );
  assert.equal(storage.getItem(VAULT_KEY), null);
  await writeVault(storage, locks, null, "existing");
  await deleteVault(storage, locks);
  await assert.rejects(
    () => writeVault(storage, locks, "existing", "resurrected"),
    /vault_conflict/,
  );
  assert.equal(storage.getItem(VAULT_KEY), null);
});
