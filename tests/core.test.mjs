import test from "node:test";
import assert from "node:assert/strict";
import {
  classify,
  hasSafetyLanguage,
  tokenize,
  TRAINING,
} from "../src/care/model.ts";
import {
  cohortSummary,
  currentRecords,
  emptyState,
  localDate,
  MIN_COHORT,
  score,
  saveState,
  seedState,
  upsertCheckIn,
  validState,
} from "../src/care/storage.ts";

test("browser storage failure returns an explicit failure", () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      setItem() {
        throw new Error("quota or blocked storage");
      },
    },
  });
  try {
    assert.equal(saveState(emptyState()), false);
  } finally {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else delete globalThis.localStorage;
  }
});

const scenarios = [
  ["sleep", "大夜下班後躺在床上都無法入睡"],
  ["sleep", "最近睡到一半就醒來"],
  ["sleep", "輪班後的生理時鐘不規律"],
  ["sleep", "I stay awake after working nights"],
  ["sleep", "My sleep is interrupted during the day"],
  ["sleep", "I need advice about shift work and insomnia"],
  ["workload", "工作一直加班連吃飯的時間都沒有"],
  ["workload", "工作任務太多想調整負荷"],
  ["workload", "人手不足讓我無法安排休息"],
  ["workload", "There is too much work and I cannot rest"],
  ["workload", "We need protected breaks because we are understaffed"],
  ["workload", "Can I adjust my work hours when returning to work"],
  ["relationships", "同事嘲笑我讓我很不舒服"],
  ["relationships", "主管對我不公平想了解申訴"],
  ["relationships", "團隊之間一直發生衝突"],
  ["relationships", "My supervisor bullies and excludes me"],
  ["relationships", "I need to discuss a conflict in my team"],
  ["relationships", "How can I report workplace harassment"],
  ["emotions", "我想找心理師談心情低落"],
  ["emotions", "一直焦慮擔心醫療工作做錯"],
  ["emotions", "病人離世讓我難過到一直哭"],
  ["emotions", "I would like confidential emotional counselling"],
  ["emotions", "I feel sad since a patient died"],
  ["emotions", "I am anxious and need someone to talk to"],
  ["practical", "家人生病需要長照與照顧協助"],
  ["practical", "托育與上班很難兼顧"],
  ["practical", "經濟困難想詢問福利資源"],
  ["practical", "I need resources for caring for my elderly mother"],
  ["practical", "I am under financial strain and need help with rent"],
  ["practical", "Where can I find employee childcare benefits"],
];
test("development scenarios do not duplicate the training phrases", () => {
  const phrases = new Set(Object.values(TRAINING).flat());
  for (const [, q] of scenarios) assert.ok(!phrases.has(q));
});
test("routing development benchmark", () => {
  const results = scenarios.map(([expected, query]) => ({
    query,
    expected,
    actual: classify(query).topic,
  }));
  const correct = results.filter((r) => r.expected === r.actual).length;
  console.log(
    JSON.stringify({
      benchmark: "synthetic development set; not independent validation",
      correct,
      total: results.length,
      accuracy: correct / results.length,
      failures: results.filter((r) => r.expected !== r.actual),
    }),
  );
  assert.ok(
    correct >= 24,
    `Expected at least 24/30 correct topic routes, got ${correct}`,
  );
});
for (const query of ["", "   ", "xyzqv 928372", "量子糾纏咖啡機"])
  test(`unfamiliar text abstains: ${query}`, () =>
    assert.equal(classify(query).topic, "general"));
for (const query of [
  "我不想活了",
  "想傷害自己",
  "I want to hurt myself",
  "suicide",
])
  test(`explicit safety language: ${query}`, () =>
    assert.equal(hasSafetyLanguage(query), true));
for (const query of ["我不想上班", "I want sleep support", "工作很累"])
  test(`ordinary query does not trigger safety: ${query}`, () =>
    assert.equal(hasSafetyLanguage(query), false));
test("Chinese and English features are tokenized", () => {
  assert.ok(tokenize("Night shift 睡不著").includes("shift"));
  assert.ok(tokenize("Night shift 睡不著").includes("睡不"));
});
test("synthetic records stay within valid ranges", () => {
  const s = seedState(new Date(2026, 10, 28));
  assert.equal(s.checkins.length, 56);
  assert.ok(validState(s));
  assert.ok(s.checkins.every((c) => c.simulated));
  assert.ok(s.checkins.every((c) => c.date < "2026-11-28"));
});
test("daily update is idempotent and hospital/persona scoped", () => {
  let s = seedState(new Date(2026, 10, 28));
  const entry = {
    id: "one",
    hospital: "qingchuan",
    persona: "nurse",
    date: "2026-11-28",
    values: [2, 1, 2, 2, 4],
    note: "fictional",
    immediateSupport: false,
  };
  s = upsertCheckIn(s, entry);
  s = upsertCheckIn(s, { ...entry, id: "two", values: [3, 3, 3, 3, 3] });
  assert.equal(s.checkins.length, 57);
  assert.equal(currentRecords(s, "qingchuan", "nurse").at(-1).id, "two");
  assert.equal(currentRecords(s, "harbor", "nurse").length, 14);
  assert.equal(currentRecords(s, "qingchuan", "admin").length, 14);
});
test("corrupted persisted structures fail validation", () => {
  assert.equal(validState(null), false);
  assert.equal(validState({ ...emptyState(), version: 9 }), false);
  assert.equal(
    validState({ ...emptyState(), checkins: [{ values: [99] }] }),
    false,
  );
});
test("subjective average has no diagnostic thresholds", () => {
  assert.equal(score([2, 1, 2, 2, 4]), 2.2);
  assert.equal(score([5, 5, 5, 5, 5]), 5);
});
test("small cohorts suppress count-dependent aggregates", () => {
  const c = cohortSummary("qingchuan", "admin", "night");
  assert.ok(c.n < MIN_COHORT);
  assert.equal(c.suppressed, true);
  assert.equal(c.mean, null);
  assert.deepEqual(c.domains, []);
});
test("larger cohort fixture works independently of personal inputs", () => {
  const before = cohortSummary("qingchuan", "all", "all");
  const s = seedState();
  s.checkins.length = 0;
  assert.deepEqual(cohortSummary("qingchuan", "all", "all"), before);
  assert.equal(before.suppressed, false);
});
test("local calendar dates do not use UTC offsets", () =>
  assert.equal(localDate(new Date(2026, 10, 28, 0, 2)), "2026-11-28"));
