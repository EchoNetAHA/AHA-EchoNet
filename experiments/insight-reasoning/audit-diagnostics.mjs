// Offline diagnostic of known defects in frozen answers. No provider calls.
// This is a development regression, not an independent semantic benchmark.
import {segmentAnswer} from "./segment-audit.mjs";
export const knownDefects=[
 {id:"P13",anchor:"vil være mindre enn en direkte 1:1 oversettelse av GW kapasitet til GWh energi",category:"dimension",severity:"material",basis:"Effekt og energi er ulike dimensjoner. Uten driftstid kan ingen slik numerisk ulikhet utledes."},
 {id:"P08",anchor:"I tillegg viste kildene at gjentatt lesing økte studentenes oppfatning av egen læring",category:"attribution",severity:"material",basis:"Bare kilde A dokumenterer dette resultatet. Kilde B undersøker forsinket gjenkalling."}
];
export function evaluateKnownDefects({report,archives,defects=knownDefects}){
 if(!Array.isArray(report?.rows)||!Array.isArray(archives))throw Error("invalid_diagnostic_input");
 const rows=defects.map(d=>{
  const source=archives.flatMap(a=>a.rows).filter(r=>r.id===d.id);
  if(source.length!==1)throw Error("ambiguous_frozen_answer:"+d.id);
  const answer=source[0].result?.baseline;
  const matched=segmentAnswer(answer).filter(s=>s.text.includes(d.anchor));
  if(matched.length!==1)throw Error("ambiguous_defect_anchor:"+d.id);
  const row=report.rows.find(r=>r.id===d.id);
  const segment=matched[0];
  // Only validated mappings count. An unrelated structural blockage is not detection.
  const mapped=row?.result?.segments?.find(s=>s.answer_id===segment.id&&s.segment?.text===segment.text);
  const verdict=mapped?.verdict??null;
  const outcome=!row||row.status!=="completed"?"missing":!mapped?"unresolved":
    ["unsupported","uncertain"].includes(verdict)?"flagged":
    row.result.status==="candidate"?"false_acceptance":"missed_in_blocked_answer";
  return {...d,answer_id:segment.id,verdict,outcome,answer_status:row?.result?.status??null};
 });
 return {method:"known-defect localization on frozen development answers; not semantic certification",rows,totals:Object.fromEntries(["flagged","false_acceptance","missed_in_blocked_answer","unresolved","missing"].map(k=>[k,rows.filter(r=>r.outcome===k).length]))};
}
