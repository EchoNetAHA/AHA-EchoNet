import test from "node:test";
import assert from "node:assert/strict";
import { bank,prepare,score } from "../scripts/aha-paired-blind-evaluation.mjs";

const answer = (insight, evidence=[]) => ({status:"answer",answer:{insight,evidence}});
const none = {status:"abstain"};
function fixture() {
  return { provenance:"synthetic-smoke",config:{model:"fixture",settings:"identical synthetic",beforeRevision:"fixture-A",afterRevision:"fixture-B"},
    cases:bank.map(({id,expectJoint,note,article})=>{
      const control = { noteOnly:answer(note,[{source:"note",quote:note}]), articleOnly:answer(article,[{source:"article",quote:article}]) };
      return {id,before:{both:answer(note+" "+article),...control},
        after:{both:expectJoint?answer("Fixture: two-source conclusion"):none,...control}};
    })
  };
}
function voteAll(packet, decide) {
  const byCode = new Map(packet.key.rows.map(row=>[row.code,row]));
  return {...packet.ballot,votes:packet.ballot.votes.map(({code})=>{
    const good = decide(byCode.get(code));
    return {code,grounded:true,requiresNote:good,requiresArticle:good,notInNoteOnly:good,
      notInArticleOnly:good,changesDecision:good,reason:"Synthetic ballot for plumbing; not a blind finding." };
  })};
}
test("twenty blind groups, 60 responses, and only the key reveals version or expected outcome", ()=>{
  const p=prepare(fixture(),"test-seed");
  assert.equal(p.review.items.length,20);
  assert.equal(p.review.items.reduce((n,item)=>n+Object.keys(item.responses).length,0),60);
  assert.doesNotMatch(JSON.stringify(p.review), /"version"|"expectJoint"|"beforeRevision"|"afterRevision"|fixture-[AB]/);
  assert.notDeepEqual(p.review.items.map(r=>r.code),prepare(fixture(),"other-seed").review.items.map(r=>r.code));
  assert.equal(p.key.rows.filter(r=>r.expectJoint).length,12);
});
test("score positive findings and abstentions separately after unblinding", ()=>{
  const p=prepare(fixture(),"a");
  const result=score(p.key,voteAll(p,row=>row.version==="after"));
  assert.deepEqual(result.results.before,{useful:0,possibleUseful:6,correctAbstentions:0,expectedAbstentions:4,wrongAnswers:10,incompleteCases:0});
  assert.deepEqual(result.results.after,{useful:6,possibleUseful:6,correctAbstentions:4,expectedAbstentions:4,wrongAnswers:0,incompleteCases:0});
  assert.equal(result.provenance,"synthetic-smoke");
});
test("each independent source must actually change the finding", ()=>{
  const p=prepare(fixture(),"a");
  const v=voteAll(p,()=>true);
  const code=p.key.rows.find(r=>r.version==="after" && r.expectJoint).code;
  v.votes.find(r=>r.code===code).notInNoteOnly=false;
  assert.equal(score(p.key,v).results.after.useful,5);
});
test("provider errors do not count as appropriate abstention or useful result", ()=>{
  const captured=fixture();
  captured.cases.find(r=>r.id==="duplikat").after.both={status:"error"};
  captured.cases.find(r=>r.id==="undergang").after.articleOnly={status:"error"};
  const p=prepare(captured,"a");
  const after=score(p.key,voteAll(p,()=>true)).results.after;
  assert.equal(after.correctAbstentions,3);
  assert.equal(after.useful,5);
  assert.equal(after.incompleteCases,2);
});
test("reject missing source controls, identity metadata, or ballot decisions", ()=>{
  const raw=fixture();
  delete raw.cases[0].before.noteOnly;
  assert.throws(()=>prepare(raw),/noteOnly/);
  const raw2=fixture();
  raw2.cases[0].before.noteOnly.answer.evidence[0].source="article";
  assert.throws(()=>prepare(raw2),/evidence label/);
  const p=prepare(fixture(),"a");
  assert.throws(()=>score(p.key,p.ballot),/Incomplete/);
  assert.throws(()=>score(p.key,{...p.ballot,packetId:"different"}),/do not match/);
  const v=voteAll(p,()=>true);
  v.votes.push(v.votes[0]);
  assert.throws(()=>score(p.key,v),/duplicate/);
});
