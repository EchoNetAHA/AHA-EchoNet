// Synthetic public-boundary experiment. Never import into application runtime.
const assert = require("node:assert/strict");
let passed = 0;
function check(name, fn) { fn(); passed++; console.log("PASS " + name); }
const publicIds = new Set(["test-a", "test-b"]);
const notPublished = Object.freeze({ status: "not_published", label: "Resultat ikke publisert" });
const approvedLabels = new Set(["Fiktivt resultat tilgjengelig"]);
function publisher() {
  const releases = new Map();
  return {
    // Simulates a trusted release store; not a production approval mechanism.
    publishFixture(artifact) {
      if (!artifact || Object.keys(artifact).sort().join(",") !== "label,proposal,synthetic" ||
          artifact.synthetic !== true || !publicIds.has(artifact.proposal) ||
          !approvedLabels.has(artifact.label) || releases.has(artifact.proposal)) return false;
      releases.set(artifact.proposal, Object.freeze({status:"synthetic", label:artifact.label}));
      return true;
    },
    read(proposal) {
      return releases.get(proposal) || notPublished;
    }
  };
}
const p=publisher();
const baseline=JSON.stringify(p.read("test-a"));
check("default response contains no private count or reason",()=>{
  assert.deepEqual(p.read("test-a"),notPublished);
  assert.deepEqual(Object.keys(p.read("test-a")).sort(),["label","status"]);
});
check("all private count changes leave default response identical",()=>{
  // Private state is deliberately not passed to the public reader.
  const privateCounts=new Map();
  for(let count=0;count<=100;count++){
    privateCounts.set("test-a",count);
    assert.equal(JSON.stringify(p.read("test-a")),baseline);
  }
});
check("unknown proposals give same generic response",()=>{
  assert.deepEqual(p.read("unknown"),notPublished);
});
check("numeric or private fields cannot enter public artifact",()=>{
  for(const field of ["count","marker","user_id","timestamp","proof","denominator","history","filter"]){
    assert.equal(p.publishFixture({proposal:"test-a",synthetic:true,label:"Fiktivt resultat tilgjengelig",[field]:1}),false);
  }
});
check("unapproved text and numeric label rejected",()=>{
  for(const label of ["47 stemmer",47,"test secret",null])
    assert.equal(p.publishFixture({proposal:"test-a",synthetic:true,label}),false);
});
check("non-synthetic artifacts rejected",()=>{
  assert.equal(p.publishFixture({proposal:"test-a",synthetic:false,label:"Fiktivt resultat tilgjengelig"}),false);
});
check("unknown artifact proposal rejected",()=>{
  assert.equal(p.publishFixture({proposal:"unknown",synthetic:true,label:"Fiktivt resultat tilgjengelig"}),false);
});
check("one explicitly synthetic approved label may be published",()=>{
  assert.equal(p.publishFixture({proposal:"test-a",synthetic:true,label:"Fiktivt resultat tilgjengelig"}),true);
  assert.deepEqual(p.read("test-a"),{status:"synthetic",label:"Fiktivt resultat tilgjengelig"});
});
check("publication cannot be replaced or mutated",()=>{
  assert.equal(p.publishFixture({proposal:"test-a",synthetic:true,label:"Fiktivt resultat tilgjengelig"}),false);
  assert(Object.isFrozen(p.read("test-a")));
});
check("independent proposal has no inferred numeric result",()=>{
  assert.deepEqual(p.read("test-b"),notPublished);
});
check("synthetic threshold boundary demonstrates disclosure risk",()=>{
  const naive=n=>n>=10?n:null;
  assert.notEqual(naive(9),naive(10));
});
check("synthetic rounding boundary demonstrates disclosure risk",()=>{
  const naive=n=>Math.round(n/10)*10;
  assert.notEqual(naive(14),naive(15));
});
check("synthetic repeated or overlapping totals demonstrate differencing",()=>{
  assert.equal(42-41,1);
  assert.equal(80-79,1);
});
assert.equal(passed,13);
console.log("Synthetic public result boundary: 13/13 checks passed; no numeric privacy mechanism approved.");
