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
  assert.match(got.explanation,/8 trengs, 7 i oppgitt kapasitet/);
  assert.doesNotMatch(got.explanation,/bør|anbefaler|bestill/i);
});
test("two former misses now resolve with exact original sources",()=>{
  const note = "Behovet på Årsmøtet 29. februar 2028 er åtte sitteplasser i møterom 2.";
  const article = "Sitteplasskapasiteten i møterom 2 til Årsmøtet 2028-02-29 er 8.";
  for (const [left,right] of [[note,a],[n,article],[note,article]]) {
    const got=evaluate({note:left,article:right});
    assert.equal(got.fits,true);
    assert.equal(got.needed,8);
    assert.equal(got.available,8);
    assert.deepEqual(got.evidence,[{source:"note",quote:left},{source:"article",quote:right}]);
  }
});
test("do not guess values outside the grammar or ignore unseen neighboring prose",()=>{
  for (const article of [
    a+" Neste sak blir sendt ut på mandag.",
    a.replace("8 sitteplasser","8–9 sitteplasser"),
    a.replace("8 sitteplasser","om lag åtte sitteplasser"),
    a.replace("8 sitteplasser","minst åtte sitteplasser"),
    a.replace("8 sitteplasser","reserverte sitteplasser"),
  ]) assert.equal(evaluate({note:n,article}).status,"needs_review");
});
test("the parser does not equate a similar event, date or name with an exact match",()=>{
  const note = "Det trengs sekstisju sitteplasser i auditorium 12 til Vårmøtet 31. mars 2029.";
  const article = "Det er sekstiåtte sitteplasser i auditorium 12 til Vårmøtet 2029-03-31.";
  const got=evaluate({note,article});
  assert.equal(got.fits,true);
  assert.equal(got.needed,67);
  assert.equal(got.available,68);
  for (const altered of [article.replace("31","30"),article.replace("Vårmøtet","Vårmøtet Øst"),article.replace("auditorium 12","auditorium 21")]){
    assert.equal(evaluate({note,article:altered}).status,"needs_review");
  }
});
