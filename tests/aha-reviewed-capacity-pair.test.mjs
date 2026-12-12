import assert from "node:assert/strict";
import {test} from "node:test";
import * as pilot from "../server/ahaProseCapacityPilot.js";
import {sourceSnapshotDigest} from "../server/ahaReviewedAnnualComparison.js";
import {proseCapacityCases} from "../scripts/aha-prose-capacity-fixtures.mjs";

const [,n,a]=proseCapacityCases[0];
const [,more]=proseCapacityCases.find(([id])=>id==="behovet øker");
const [,,less]=proseCapacityCases.find(([id])=>id==="grensen er lavere");
const join=(...s)=>s.join("\n\n");
const mark=(text,quote,verdict="no_effect")=>({quote,digest:sourceSnapshotDigest(text),verdict});
const review=(sources,noteQuote,articleQuote)=>({
  note:mark(sources.note,noteQuote),article:mark(sources.article,articleQuote),
});
const run=(sources,reviews)=>pilot.evaluateReviewedCapacityPair?.(sources,reviews);

test("recover eight reviewed long pairs without losing the selected evidence",()=>{
  const cases=[
    [join("Inngangen er på baksiden.",n),a,n,a,true],
    [n,join(a,"Garderoben ligger i første etasje."),n,a,true],
    [join(n,"Dørene åpner ti minutter før."),join("Kaffe serveres i foajeen.",a),n,a,true],
    [n,join("Kart over bygget er ved hovedinngangen.",less),n,less,false],
    [join("Utstyr hentes fra lageret.",more),a,more,a,false],
    [join(n,"Tradisjonelt åpnes kvelden med en sang."),join(less,"Lydanlegget står klart."),n,less,false],
    [join("Invitasjonen kom på mandag.",n,"Kurset starter med en presentasjon."),a,n,a,true],
    [more,join("Nøkkelen ligger i resepsjonen.",a,"Plakaten er lagt på bordet."),more,a,false],
  ];
  for(const [note,article,nq,aq,fits] of cases) {
    const sources={note,article};
    assert.equal(pilot.evaluateProseCapacityPair(sources).status,"needs_review");
    const r=run(sources,review(sources,nq,aq));
    assert.equal(r?.status,"derived");
    assert.equal(r.fits,fits);
    assert.deepEqual(r.evidence.map(e=>[e.source,e.quote,e.offset,e.digest]),[
      ["note",nq,note.indexOf(nq),sourceSnapshotDigest(note)],
      ["article",aq,article.indexOf(aq),sourceSnapshotDigest(article)]
    ]);
  }
});

test("refuse ten manually identified restrictions and uncertainties",()=>{
  const cases=[
    ["article",join(a,"Dette gjelder bare ansatte."),"qualifies"],
    ["article",join("Følgende tall gjelder bare når ekstraraden kan åpnes.",a),"qualifies"],
    ["article",join(a,"Tallet ble senere rettet til 15."),"qualifies"],
    ["article",join(a,"Kapasiteten var oppgitt for forrige uke, ikke denne kvelden."),"qualifies"],
    ["article",join(a,"På grunn av sceneoppsettet er bakerste rad sperret."),"qualifies"],
    ["note",join(n,"Her er ikke ledsagerne regnet med."),"qualifies"],
    ["article",join("Tallene nedenfor er bare et regneeksempel.",a),"qualifies"],
    ["article",join(a,less),"unclear"],
    ["note",join(n,"Verkstedet er senere avlyst."),"qualifies"],
    ["note",join("Dette gjelder bare personer på venteliste.",n),"qualifies"],
  ];
  for(const [side,text,verdict] of cases){
    const sources={note:n,article:a,[side]:text};
    const marks=review(sources,n,a);
    marks[side].verdict=verdict;
    const r=run(sources,marks);
    assert.equal(r?.status,"needs_review");
    assert.equal(r.reason,"context_not_cleared");
    assert.ok(!r.evidence);
  }
});

test("both judgments are mandatory and expire when any source changes, even beyond the quote",()=>{
  const sources={note:n,article:join(a,"Garderoben ligger i første etasje.")};
  const marks=review(sources,n,a);
  assert.equal(run(sources,{note:marks.note})?.status,"needs_review");
  for(const role of ["note","article"]){
    const changed={...sources,[role]:join(sources[role],"Ny opplysning: Dette gjelder bare ansatte.")};
    const r=run(changed,marks);
    assert.equal(r?.status,"needs_review");
    assert.equal(r.reason,"stale_source_review");
    assert.deepEqual(r.unresolved,[role]);
    assert.ok(!r.evidence);
  }
});

test("a partial or repeated quote is not a unique whole paragraph",()=>{
  for (const article of [join("Et avsnitt.",a+" Dette gjelder bare ansatte."),join(a,a)]) {
    const sources={note:n,article};
    assert.equal(run(sources,review(sources,n,a))?.reason,"invalid_reviewed_excerpt");
  }
  const wrongRoom=a.replace("sal A","sal B");
  const pair={note:n,article:wrongRoom};
  assert.equal(run(pair,review(pair,n,wrongRoom))?.reason,"different_event_or_room");
});
