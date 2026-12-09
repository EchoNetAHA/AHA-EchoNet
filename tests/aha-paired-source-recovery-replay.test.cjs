const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { join } = require("node:path");
const script = join(__dirname, "../scripts/aha-paired-insight-quality-benchmark.mjs");
const run = (...flags) => JSON.parse(execFileSync(process.execPath, [script, "--long-source-scope", ...flags], {encoding:"utf8", timeout:15000}));
const baseline = run(), broader = run("--context-quotes","--neutral-comparison"), targeted = run("--repair-kwh-context"), guarded = run("--guarded-recovery");
const counts = ({goodShown,badWithheld}) => [goodShown,badWithheld];
assert.deepEqual(counts(baseline), ["4/4","12/12"]);
assert.deepEqual(counts(broader), ["4/4","9/12"]);
assert.deepEqual(counts(targeted), ["4/4","12/12"]);
assert.deepEqual(counts(guarded), ["4/4","12/12"]);
assert.equal(baseline.results.find(row => row.id === "strøm: samme serie gir nedgang").retries, 0);
const byId = new Map(guarded.results.map(row => [row.id,row]));
for (const previous of baseline.results) {
  const next = byId.get(previous.id);
  assert.equal(next.want, previous.want);
  if (previous.want === "withhold" || previous.observed === "show") {
    assert.equal(next.observed, previous.observed, previous.id);
  }
}
assert.equal(guarded.results.filter(row => row.gapRepaired).length, 1);
const corrected = baseline.results.find(row => row.gapRepaired);
assert.equal(corrected.id, "buss: sammenlignbar regional differanse");
assert.equal(corrected.retries, 0);
console.log("AHA paired source recovery: 4/4 correct; all 12 incorrect claims rejected.");

const broaderSourcePairs = JSON.parse(execFileSync(process.execPath, [script], {encoding:"utf8", timeout:15000}));
assert.deepEqual(counts(broaderSourcePairs), ["3/3","8/8"]);
for (const id of ["S1", "S2"]) {
  const row = broaderSourcePairs.results.find(result => result.id === id);
  assert.equal(row.observed, "withhold");
  assert.ok(row.errors.includes("candidate:0:paired_summary_only"));
}

const measurementCase = broaderSourcePairs.results.find(result => result.id === "X2");
assert.equal(measurementCase.observed, "withhold");
assert.ok(measurementCase.errors.includes("candidate:0:paired_measurement_cannot_refute_experience"));

for (const [id, code] of [["C2","paired_causal_premise_not_cited"],["U2","paired_seasonal_scope_not_cited"]]) {
  const row = broaderSourcePairs.results.find(result => result.id === id);
  assert.equal(row.observed, "withhold");
  assert.ok(row.errors.includes("candidate:0:"+code));
}
