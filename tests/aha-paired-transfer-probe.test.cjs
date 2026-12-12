// The probe is diagnostic, not yet a release gate. Protect its structure
// and semantics without freezing today's failures as desired behavior.
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {execFileSync, spawnSync} = require("node:child_process");
const {join} = require("node:path");

const script = join(__dirname,"../scripts/aha-paired-insight-quality-benchmark.mjs");
const opts = {encoding:"utf8",timeout:15000};
const flag = "--transfer-probe";

test("probe reuses the paired endpoint and reports all fixed gold labels",async()=>{
  const {transferProbeCases} = await import("../scripts/aha-transfer-probe-fixtures.mjs");
  const output = JSON.parse(execFileSync(process.execPath,[script,flag],opts));
  assert.match(output.method,/mocked model; real synthesis endpoint/);
  assert.equal(output.results.length,18);
  assert.equal(new Set(output.results.map(({id})=>id)).size,18);
  assert.equal(output.results.filter(({want})=>want==="show").length,7);
  assert.equal(output.results.filter(({want})=>want==="withhold").length,11);
  assert.deepEqual(output.results.map(({id,want})=>[id,want]),transferProbeCases.map(([id,want])=>[id,want]));
  for (const {observed,retries,validation} of output.results) {
    assert.ok(["show","withhold"].includes(observed));
    assert.ok(Number.isInteger(retries) && retries>=0 && retries<=3);
    assert.ok(["passed","blocked"].includes(validation));
  }
  for (const [expected,key] of [["show","goodShown"],["withhold","badWithheld"]]) {
    const group=output.results.filter(row=>row.want===expected);
    assert.equal(output[key],`${group.filter(row=>row.observed===expected).length}/${group.length}`);
  }
  for (const id of ["vann: bytte om årsverdier","vann: samme svar, men endret nevner i én kilde","sol: ombyttede årsverdier uten husholdningsord"]) {
    const row = output.results.find(result=>result.id===id);
    assert.equal(row.observed,"withhold",id);
    assert.ok(row.errors.includes("candidate:0:paired_typed_annual_values_not_cited"),id);
  }
  for (const id of ["vann: samme nevner og riktige verdier","sol: samme anleggsmål med riktig differanse","festival: ulike måneder er en reell forskjell"]) {
    assert.equal(output.results.find(result=>result.id===id).observed,"show",id);
  }
  for (const [id,code] of [
    ["støy: samme overtramp med annen formulering","paired_measurement_cannot_refute_experience"],
    ["verksted: oppdiktet premiss formulert på nytt","paired_causal_premise_not_cited"],
    ["verksted: gjenfortelling i separate setninger","paired_summary_only"],
    ["festival: sesongpåstanden formulert på nytt","paired_seasonal_scope_not_cited"]
  ]) {
    const row = output.results.find(result=>result.id===id);
    assert.equal(row.observed,"withhold",id);
    assert.ok(row.errors.includes("candidate:0:"+code),id);
  }
  const strict = spawnSync(process.execPath,[script,flag,"--strict"],opts);
  assert.ifError(strict.error);
  assert.equal(strict.status,Number(output.results.some(({want,observed})=>want!==observed)));
  assert.deepEqual(JSON.parse(strict.stdout),output);
});

test("probe has source-change controls with an unchanged proposed answer",async()=>{
  const {transferProbeCases:rows} = await import("../scripts/aha-transfer-probe-fixtures.mjs");
  for (const topic of ["vann","festival"]) {
    const edited = rows.find(([id])=>id.startsWith(topic+": samme svar"));
    const baseline = rows.find(([id,want,,claim])=>id.startsWith(topic+":")&&want==="show"&&claim===edited[3]);
    assert.ok(baseline);
    assert.equal(baseline[2][0],edited[2][0]);
    assert.notEqual(baseline[2][1],edited[2][1]);
    assert.equal(edited[1],"withhold");
  }
});
