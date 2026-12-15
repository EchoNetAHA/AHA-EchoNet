import test from "node:test";
import assert from "node:assert/strict";
import {compareStratifiedCounts,reviewStratifiedGroups,stratificationCandidate} from "../server/ahaStratificationReview.js";
import {pairedSourceConflict} from "../server/ahaPairedSourceConflict.js";
const group=(name,rows)=>"Gruppe «"+name+"» i undersøkelse ST-2025-01. Utfallet er «bedring». Stratifisering etter «alder». Strata er gjensidig utelukkende og dekker hele gruppen. Samlet hadde "+rows.reduce((s,r)=>s+r[1],0)+" av "+rows.reduce((s,r)=>s+r[2],0)+" utfallet. "+rows.map(([name,x,n])=>"I «"+name+"» hadde "+x+" av "+n+" utfallet.").join(" ");
const object=rows=>({total:{events:rows.reduce((s,r)=>s+r[1],0),n:rows.reduce((s,r)=>s+r[2],0)},strata:rows.map(([name,events,n])=>({name,events,n}))});
function exercise(check){
 const ar=[["yngre",9,10],["eldre",20,100]],br=[["yngre",80,100],["eldre",1,10]];
 const a=group("A",ar),b=group("B",br);
 for(const [note,article] of [[a,b],[b,a]]){
  const r=reviewStratifiedGroups({note,article}),candidate=stratificationCandidate({note,article});
  check(r?.reversal,true,"Simpson");check(r?.aggregateDirection,-1,"aggregate");check(r?.rows.every(x=>x.direction===1),true,"strata");
  check(r?.compositionDiffers,true,"weights");check(Math.abs(r.standardizedPoints-10)<1e-9,true,"common weights");
  check(candidate?.type,"tension","candidate");check(candidate?.causal_status,"not_causal","no causal upgrade");
  for(const g of r.groups)for(const e of [g.header,g.outcome.evidence,g.stratification.evidence,g.partition,g.total.evidence,...g.strata.map(x=>x.evidence)])
   check((e.source==="note"?note:article).slice(e.start,e.end),e.quote,"exact evidence");
 }
 for(const bad of [b.replace("ST-2025-01","ST-2025-02"),b.replace("«alder»","«inntekt»"),b.replace("«bedring»","«forverring»"),
   b.replace("81 av 110","82 av 110"),b.replace("81 av 110","81 av 111"),b.replace("«eldre»","«yngre»"),
   b.replace("«eldre»","«andre»"),b.replace("gjensidig utelukkende","overlappende"),b.replace("dekker hele gruppen","dekker deler av gruppen"),
   b.replace("80 av 100","101 av 100"),b+" Rettelse: Utvalget er feil."])
   check(reviewStratifiedGroups({note:a,article:bad}),null,"invalid comparison");
 // Independent rational arithmetic oracle for all small tables.
 const rows=[];for(let n=1;n<=3;n++)for(let x=0;x<=n;x++)rows.push([x,n]);
 for(const a1 of rows)for(const a2 of rows)for(const b1 of rows)for(const b2 of rows){
  const A=object([["S1",...a1],["S2",...a2]]),B=object([["S1",...b1],["S2",...b2]]);
  const r=compareStratifiedCounts(A,B);
  const s1=Math.sign(a1[0]*b1[1]-b1[0]*a1[1]),s2=Math.sign(a2[0]*b2[1]-b2[0]*a2[1]);
  const aggregate=Math.sign(A.total.events*B.total.n-B.total.events*A.total.n);
  check(r.reversal,aggregate!==0&&s1===-aggregate&&s2===-aggregate,"strict reversal oracle");
  check(r.compositionDiffers,a1[1]*B.total.n!==b1[1]*A.total.n,"weight oracle");
  check(Math.abs(r.standardizedPoints+compareStratifiedCounts(B,A).standardizedPoints)<1e-9,true,"swap symmetry");
 }
}

test("stratification detects strict reversals and preserves counts and provenance",()=>exercise((got,expected,label)=>assert.equal(got,expected,label)));
test("stratification is integrated into paired synthesis",()=>{const a=group("A",[["yngre",9,10],["eldre",20,100]]);const b=group("B",[["yngre",80,100],["eldre",1,10]]);assert.deepEqual(pairedSourceConflict({note:a,article:b}),stratificationCandidate({note:a,article:b}));});
