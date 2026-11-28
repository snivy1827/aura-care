import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  parseDirectory,
  jsonDirectoryProvider,
} from "../src/care/directory.ts";
import {
  emptyState,
  validState,
  upsertCheckIn,
  currentRecords,
} from "../src/care/storage.ts";
const fixture = JSON.parse(
  fs.readFileSync(
    new URL("../public/directories/hospitals.json", import.meta.url),
    "utf8",
  ),
);
const copy = () => structuredClone(fixture);
test("public configuration loads both hospitals and their resources", () => {
  const list = parseDirectory(copy());
  assert.equal(list.length, 2);
  assert.equal(
    list.reduce((n, h) => n + h.resources.length, 0),
    10,
  );
});
test("a hospital can add its own stable ID and scoped records", () => {
  const doc = copy();
  doc.hospitals[0].id = "custom-hospital";
  const h = parseDirectory(doc)[0];
  const entry = {
    id: "demo",
    hospital: h.id,
    persona: "nurse",
    date: "2026-11-28",
    values: [3, 3, 3, 3, 3],
    note: "",
    immediateSupport: false,
  };
  const state = upsertCheckIn(emptyState(), entry);
  assert.equal(validState(state), true);
  assert.equal(currentRecords(state, h.id, "nurse").length, 1);
  assert.equal(currentRecords(state, "qingchuan", "nurse").length, 0);
});
const invalidCases = [
  [
    "empty configuration",
    (d) => {
      d.hospitals = [];
    },
  ],
  [
    "unsupported version",
    (d) => {
      d.version = 2;
    },
  ],
  [
    "duplicate hospital IDs",
    (d) => {
      d.hospitals[1].id = d.hospitals[0].id;
    },
  ],
  [
    "duplicate resource IDs",
    (d) => {
      d.hospitals[1].resources[0].id = d.hospitals[0].resources[0].id;
    },
  ],
  [
    "missing bilingual name",
    (d) => {
      d.hospitals[0].name.en = "";
    },
  ],
  [
    "unsupported resource topic",
    (d) => {
      d.hospitals[0].resources[0].topic = "diagnosis";
    },
  ],
  [
    "impossible calendar date",
    (d) => {
      d.hospitals[0].resources[0].updated = "2026-02-30";
    },
  ],
  [
    "missing source",
    (d) => {
      delete d.hospitals[0].resources[0].source;
    },
  ],
];
for (const [label, mutate] of invalidCases)
  test(`rejects ${label}`, () => {
    const doc = copy();
    mutate(doc);
    assert.throws(() => parseDirectory(doc));
  });
test("JSON provider validates returned directory data", async () => {
  const provider = jsonDirectoryProvider(
    "/demo.json",
    async () =>
      new Response(JSON.stringify(fixture), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
  );
  assert.equal((await provider.load()).length, 2);
});
test("JSON provider reports HTTP failures instead of inventing data", async () => {
  const provider = jsonDirectoryProvider(
    "/missing.json",
    async () => new Response("", { status: 404 }),
  );
  await assert.rejects(() => provider.load(), /404/);
});
test("JSON provider rejects malformed response bodies", async () => {
  const provider = jsonDirectoryProvider(
    "/bad.json",
    async () => new Response("{not json}", { status: 200 }),
  );
  await assert.rejects(() => provider.load());
});
