// Synthetic post-verification state machine only. Never import into runtime.
// Labels are fixed test strings, not real proofs or cryptographic nullifiers.
const assert = require("node:assert/strict");
const rows = new Map();
const ids = new Map();
function transition(cmd) {
  // This function assumes independent verification in a future system.
  // No authentication or proof verification is performed here.
  const { proposal, marker, desired, expected, operation } = cmd;
  const key = JSON.stringify([proposal,marker]);
  const fingerprint = JSON.stringify([proposal,marker,desired,expected,operation]);
  if (ids.has(operation)) {
    return ids.get(operation) === fingerprint ? "retry" : "operation_conflict";
  }
  const prev = rows.get(key) || { active:false, revision:0 };
  if (prev.revision !== expected) return "stale";
  // A successful command consumes a revision even if its desired state matches.
  rows.set(key,{active:desired,revision:expected+1});
  ids.set(operation,fingerprint);
  return "applied";
}
const cmd=(proposal,marker,desired,expected,operation)=>({proposal,marker,desired,expected,operation});
const get=(p,m)=>rows.get(JSON.stringify([p,m])) || {active:false,revision:0};
const count=p=>[...rows].filter(([key,value])=>JSON.parse(key)[0]===p&&value.active).length;
const a=cmd("test-p1","marker-a",true,0,"op-a");
assert.equal(transition(a),"applied");
assert.equal(count("test-p1"),1);
assert.equal(transition(a),"retry");
assert.equal(count("test-p1"),1);
assert.equal(transition({...a,desired:false}),"operation_conflict");
assert.equal(transition(cmd("test-p1","marker-a",true,0,"op-b")),"stale");
assert.equal(transition(cmd("test-p1","marker-a",false,1,"op-c")),"applied");
assert.equal(count("test-p1"),0);
assert.equal(transition(a),"retry");
assert.deepEqual(get("test-p1","marker-a"),{active:false,revision:2});
assert.equal(transition(cmd("test-p1","marker-a",true,0,"op-d")),"stale");
assert.equal(transition(cmd("test-p1","marker-a",true,2,"op-e")),"applied");
assert.equal(count("test-p1"),1);
assert.equal(transition(cmd("test-p1","marker-b",true,0,"op-f")),"applied");
assert.equal(count("test-p1"),2);
assert.equal(transition(cmd("test-p2","marker-c",true,0,"op-g")),"applied");
assert.equal(count("test-p2"),1);
assert.equal(transition(cmd("test-p1","marker-a",false,3,"op-h")),"applied");
assert.equal(transition(cmd("test-p1","marker-a",true,3,"op-i")),"stale");
assert.equal(count("test-p1"),1);
assert.equal(count("test-p2"),1);
console.log("Synthetic post-verification state transitions: 21 assertions passed; no cryptographic proof or distributed concurrency tested.");
