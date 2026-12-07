import assert from "node:assert/strict";
import {test} from "node:test";
import {evaluateProseCapacityPair as evaluate} from "../server/ahaProseCapacityPilot.js";

// Separate controls, not shared with the benchmark's fixture set.
const n = "For Årsmøtet 29. februar 2028 trenger vi 8 sitteplasser i møterom 2.";
const a = "Møterom 2 har 8 sitteplasser til Årsmøtet 2028-02-29.";
test("leap day, two notations, original citations and inclusion at the boundary",()=>{
  const got=evaluate({note:"  "+n+"\n",article:a});
  assert.equal(got.status,"derived");
  assert.equal(got.fits,true);
  assert.deepEqual(got.event,{name:"Årsmøtet",date:"2028-02-29"});
  assert.deepEqual(got.evidence,[{source:"note",quote:n},{source:"article",quote:a}]);
});
test("same room and number of seats is not enough on a different date",()=>{
  const got=evaluate({note:n,article:a.replace("2028-02-29","2028-02-28")});
  assert.deepEqual(got,{status:"needs_review",reason:"different_event_or_room",unresolved:["note","article"]});
});
test("impossible parsed date does not roll over into March",()=>{
  assert.equal(evaluate({note:n.replace("2028","2027"),article:a.replace("2028","2027")}).status,"needs_review");
});
test("a correct quote with an ambiguous correction in the source does not yield a decision",()=>{
  const got=evaluate({note:n,article:a+"\n\nI etterkant kom det fram at dette var feil."});
  assert.deepEqual(got,{status:"needs_review",reason:"unresolved_prose",unresolved:["article"]});
});
test("date, room and capacity are not guesses about what to do next",()=>{
  const got=evaluate({note:n,article:a.replace("8 sitteplasser","7 sitteplasser")});
  assert.equal(got.fits,false);
  assert.match(got.explanation,/8 trengs, 7 tilgjengelig/);
  assert.doesNotMatch(got.explanation,/bør|anbefaler|bestill/i);
});
test("two paraphrases and neutral neighboring context remain outside scope",()=>{
  for (const [note,article] of [
    ["Behovet på Årsmøtet 29. februar 2028 er åtte sitteplasser i møterom 2.",a],
    [n, "Sitteplasskapasiteten i møterom 2 til Årsmøtet 2028-02-29 er 8."],
    [n, a+" Neste sak blir sendt ut på mandag."],
  ]) assert.equal(evaluate({note,article}).status,"needs_review");
});
