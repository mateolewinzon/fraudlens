import test from "node:test";
import assert from "node:assert/strict";
import {
  NO_QUICK_FILTERS, OUTCOME_LABELS, addToFeed, applyQuickFilters, arrivalId, countByDecision, explainDecision, formatClock,
  nextArrival, rebaseTimeline,
} from "../src/lib/demo/live.ts";
import { DEMO_TRANSACTIONS, INCOMING_TEMPLATES } from "../src/lib/demo/data.ts";
import { EXAMPLE_CONFIG, levelOf } from "../src/lib/demo/rules.ts";

const NOW = new Date("2026-12-09T15:00:00Z");
const ids = list => list.map(item => item.id);

test("live arrivals cycle the preview templates with the example config", () => {
  const first = nextArrival(0, NOW);
  assert.equal(first.id, "TX-V001");
  assert.equal(first.merchant, INCOMING_TEMPLATES[0].merchant);
  assert.equal(first.datetime, NOW.toISOString());
  assert.deepEqual(first.config, EXAMPLE_CONFIG);
  assert.equal(nextArrival(INCOMING_TEMPLATES.length, NOW).merchant, first.merchant);
  assert.equal(arrivalId(41), "TX-V042");
});

test("one cycle of arrivals shows approvals, reviews and blocks", () => {
  const cycle = INCOMING_TEMPLATES.map((_, index) => nextArrival(index, NOW));
  assert.deepEqual(new Set(cycle.map(item => item.decision)), new Set(["APPROVE", "REVIEW", "BLOCK"]));
  assert.ok(cycle.some(item => item.status === "RULE_APPROVED"), "includes an approval by the minimum-amount rule");
});

test("the feed keeps the newest first, without duplicates and capped", () => {
  const a = nextArrival(0, NOW);
  const b = nextArrival(1, NOW);
  assert.deepEqual(ids(addToFeed([a], b)), ["TX-V002", "TX-V001"]);
  assert.deepEqual(ids(addToFeed([b, a], a)), ["TX-V001", "TX-V002"]);
  assert.equal(addToFeed(DEMO_TRANSACTIONS, a, 5).length, 5);
});

test("rebasing the seed timeline moves dates only and keeps the gaps", () => {
  const rebased = rebaseTimeline(DEMO_TRANSACTIONS, NOW);
  assert.equal(rebased.length, DEMO_TRANSACTIONS.length);
  assert.equal(Math.max(...rebased.map(item => Date.parse(item.datetime))), NOW.getTime() - 60_000);
  const gap = list => Date.parse(list[0].datetime) - Date.parse(list.at(-1).datetime);
  assert.equal(gap(rebased), gap(DEMO_TRANSACTIONS));
  rebased.forEach((item, index) => {
    const original = DEMO_TRANSACTIONS[index];
    assert.equal(item.analyzedAt, item.datetime);
    assert.deepEqual({ ...item, datetime: original.datetime, analyzedAt: original.analyzedAt }, original);
  });
  assert.deepEqual(rebaseTimeline([], NOW), []);
});

test("counts transactions by decision", () => {
  const counts = countByDecision(DEMO_TRANSACTIONS);
  assert.equal(counts.APPROVE + counts.REVIEW + counts.BLOCK, DEMO_TRANSACTIONS.length);
  assert.equal(counts.BLOCK, DEMO_TRANSACTIONS.filter(item => item.decision === "BLOCK").length);
  assert.deepEqual(countByDecision([]), { APPROVE: 0, REVIEW: 0, BLOCK: 0 });
});

test("quick filters narrow by risk level and decision", () => {
  assert.deepEqual(ids(applyQuickFilters(DEMO_TRANSACTIONS, NO_QUICK_FILTERS)), ids(DEMO_TRANSACTIONS));
  const blocked = applyQuickFilters(DEMO_TRANSACTIONS, { ...NO_QUICK_FILTERS, decision: "BLOCK" });
  assert.ok(blocked.length > 0 && blocked.every(item => item.decision === "BLOCK"));
  const high = applyQuickFilters(DEMO_TRANSACTIONS, { ...NO_QUICK_FILTERS, level: "HIGH" });
  assert.ok(high.length > 0 && high.every(item => levelOf(item) === "HIGH"));
  assert.deepEqual(applyQuickFilters(DEMO_TRANSACTIONS, { level: "LOW", decision: "BLOCK" }), []);
});

test("explains each decision with its score and the thresholds in force", () => {
  const byDecision = decision => DEMO_TRANSACTIONS.find(item => item.decision === decision && item.status === "ANALYZED");
  const blocked = byDecision("BLOCK");
  assert.equal(explainDecision(blocked), `Se bloqueó porque el puntaje de riesgo (${blocked.score}) alcanzó el umbral de bloqueo (85).`);
  assert.match(explainDecision(byDecision("REVIEW")), /^Se envió a revisión .*umbral de revisión \(60\).*bloqueo \(85\)/);
  assert.match(explainDecision(byDecision("APPROVE")), /^Se aprobó porque .*menor al umbral de revisión \(60\)/);
  const byRule = DEMO_TRANSACTIONS.find(item => item.status === "RULE_APPROVED");
  assert.equal(explainDecision(byRule), "Se aprobó sin ejecutar el modelo: el monto es menor al mínimo configurado (ARS 10.000).");
});

test("outcome labels and clock format", () => {
  assert.deepEqual(OUTCOME_LABELS, { APPROVE: "Aprobada", REVIEW: "En revisión", BLOCK: "Bloqueada" });
  assert.match(formatClock(NOW.toISOString()), /^\d{2}:\d{2}$/);
  assert.equal(formatClock("not a date"), "--:--");
});
