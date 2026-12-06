// Synthetic Semaphore SDK experiment; NOT AHA runtime or a deployed ballot verifier.
import assert from "node:assert/strict";
import { Identity, Group, generateProof, verifyProof } from "@semaphore-protocol/core";

const participants = Array.from({ length: 8 }, () => new Identity());
const group = new Group(participants.map(p => p.commitment));
const otherGroup = new Group(participants.slice(1).map(p => p.commitment));
const [a,b] = participants;
const scopeA = 11001n, scopeB = 11002n;
const supportMessage = 1n, withdrawMessage = 2n;
let passed = 0;
async function check(name, fn) { await fn(); passed++; console.log("PASS " + name); }
// Both cryptographic verification and explicit application context are required.
// This fixed test wrapper is NOT a production authorization or encoding protocol.
async function verifyExpected(proof, expectedGroup, scope, message) {
  if (String(proof.merkleTreeRoot) !== String(expectedGroup.root) ||
      String(proof.scope) !== String(scope) || String(proof.message) !== String(message)) return false;
  try { return await verifyProof(proof); } catch { return false; }
}
async function rejected(proof) {
  try { return !(await verifyProof(proof)); } catch { return true; }
}
async function run() {
  const p1 = await generateProof(a, group, supportMessage, scopeA);
  const p2 = await generateProof(a, group, withdrawMessage, scopeA);
  const p3 = await generateProof(a, group, supportMessage, scopeB);
  const p4 = await generateProof(b, group, supportMessage, scopeA);
  await check("valid member proof", async () => assert.equal(await verifyExpected(p1,group,scopeA,supportMessage),true));
  await check("same identity and scope retain nullifier across actions", async () => {
    assert.equal(await verifyExpected(p2,group,scopeA,withdrawMessage),true);
    assert.equal(p1.nullifier,p2.nullifier);
  });
  await check("different scope has different nullifier", async () => {
    assert.equal(await verifyExpected(p3,group,scopeB,supportMessage),true);
    assert.notEqual(p1.nullifier,p3.nullifier);
  });
  await check("different member has different nullifier", async () => {
    assert.equal(await verifyExpected(p4,group,scopeA,supportMessage),true);
    assert.notEqual(p1.nullifier,p4.nullifier);
  });
  await check("unregistered member cannot produce accepted proof", async () => {
    let accepted=false;
    try { accepted=await verifyExpected(await generateProof(new Identity(),group,supportMessage,scopeA),group,scopeA,supportMessage); }
    catch {}
    assert.equal(accepted,false);
  });
  await check("wrong proposal scope rejected", async () => assert.equal(await verifyExpected(p1,group,scopeB,supportMessage),false));
  await check("wrong action message rejected", async () => assert.equal(await verifyExpected(p1,group,scopeA,withdrawMessage),false));
  await check("unapproved group root rejected", async () => assert.equal(await verifyExpected(p1,otherGroup,scopeA,supportMessage),false));
  await check("tampered scope invalidates cryptographic proof", async () => assert.equal(await rejected({...p1,scope:String(scopeB)}),true));
  await check("tampered message invalidates cryptographic proof", async () => assert.equal(await rejected({...p1,message:String(withdrawMessage)}),true));
  await check("tampered nullifier invalidates cryptographic proof", async () => assert.equal(await rejected({...p1,nullifier:p4.nullifier}),true));
  await check("tampered root invalidates cryptographic proof", async () => assert.equal(await rejected({...p1,merkleTreeRoot:String(otherGroup.root)}),true));
  assert.equal(passed,12);
  console.log("Semaphore synthetic proof checks: 12/12");
}
try { await run(); process.exit(0); } catch (error) {
  // Synthetic only. Do not print proof payloads or identity material.
  console.error("Semaphore experiment failed: "+(error?.name || "Error"));
  process.exit(1);
}
