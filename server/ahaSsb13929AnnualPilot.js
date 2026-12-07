// Offline adapter for explicitly registered Statbank series.
// Populate from a trusted SSB JSON-stat2 response, not arbitrary client JSON.
// It does not parse prose or select a topic/table.
import {deriveReviewedAnnualComparison,sourceSnapshotDigest} from "./ahaReviewedAnnualComparison.js";

const TABLE_URL="https://www.ssb.no/statbank/table/13929/";
const AXES=["ContentsCode","Tid"];
const knownSeries=new Map([
  ["ForbElBolig","per husholdning"],
  ["ForbElPers","per person"],
]);
// SSB 13929 known definitions: boundaries of energy-balance coverage and
// inclusion of home charging. New or changed footnotes require review.
const admittedNoteDigests=new Set([
  "e74533f8f0b7499c9fc53fc20c9043d2ff926eaf55dad7beabebeab05d0760e6",
  "a568c9136b3ebca8e3a26d7bb28b6098d0caa4ce19eace0d7a414815b7c0bc33",
]);
const needsReview=(reason)=>({status:"needs_review",reason});
const isRecord=x=>x && typeof x==="object" && !Array.isArray(x);

function indexAxis(category,size) {
  const raw=category?.index;
  if (Array.isArray(raw)) {
    if (raw.length!==size || new Set(raw).size!==size || raw.some(id=>typeof id!=="string")) return null;
    return new Map(raw.map((id,index)=>[id,index]));
  }
  if (!isRecord(raw)) return null;
  const pairs=Object.entries(raw);
  if (pairs.length!==size || new Set(pairs.map(([,i])=>i)).size!==size ||
      pairs.some(([,i])=>!Number.isInteger(i)||i<0||i>=size)) return null;
  return new Map(pairs);
}

function collectNotes(dataset) {
  const all=[];
  const read=x=>{
    if (x===undefined) return true;
    if (!Array.isArray(x)||x.some(n=>typeof n!=="string"||!admittedNoteDigests.has(sourceSnapshotDigest(n)))) return false;
    all.push(...x);
    return true;
  };
  if(!read(dataset.note)) return null;
  for(const id of AXES){
    const dim=dataset.dimension[id];
    const categoryNotes=dim.category?.note;
    if(!read(dim.note)) return null;
    if(categoryNotes!==undefined&&(!isRecord(categoryNotes)||!Object.values(categoryNotes).every(read))) return null;
  }
  return [...new Set(all)];
}

export function compareSsb13929Annual(snapshot,{fromYear,toYear,seriesCode="ForbElBolig"}={}) {
  const denominator=knownSeries.get(seriesCode);
  if (!denominator) return needsReview("unexpected_series_scope");
  const label=`Forbruk av elektrisitet i boliger og fritidsboliger, ${denominator} (kWh)`;
  const scope={
    measure:"Gjennomsnittlig strømforbruk",unit:"kWh",denominator,
    group:"Norge",coverage:"boliger og fritidsboliger",series:`SSB 13929 ${seriesCode}`,
  };
  if (!Number.isInteger(fromYear)||!Number.isInteger(toYear)||fromYear>=toYear
      || fromYear<1900||toYear>2199) return needsReview("invalid_annual_period");
  if (typeof snapshot!=="string"||snapshot.length>200000) return needsReview("invalid_snapshot");
  let d;
  try { d=JSON.parse(snapshot); } catch { return needsReview("invalid_snapshot"); }
  if (!isRecord(d)||d.version!=="2.0"||d.class!=="dataset"||d.source!=="Statistisk sentralbyrå"
      || d.extension?.px?.tableid!=="13929"||d.extension?.px?.["official-statistics"]!==true
      || !Array.isArray(d.id)||d.id.length!==2||AXES.some(id=>!d.id.includes(id))
      || !Array.isArray(d.size)||d.size.length!==2||d.size.some(n=>!Number.isInteger(n)||n<1||n>300)
      || !isRecord(d.dimension)||Object.keys(d.dimension).length!==2||AXES.some(id=>!isRecord(d.dimension[id]))
      || d.role?.time?.length!==1||d.role.time[0]!=="Tid"
      || d.role?.metric?.length!==1||d.role.metric[0]!=="ContentsCode") return needsReview("unexpected_table_schema");
  const measures=d.dimension.ContentsCode, years=d.dimension.Tid;
  const metricIndex=indexAxis(measures.category,d.size[d.id.indexOf("ContentsCode")]);
  const yearIndex=indexAxis(years.category,d.size[d.id.indexOf("Tid")]);
  const size=d.size[0]*d.size[1];
  if (!metricIndex || !yearIndex || !Array.isArray(d.value)||d.value.length!==size
      || (d.status!==undefined && !Array.isArray(d.status) && !isRecord(d.status))) return needsReview("invalid_axis_or_values");
  if (!metricIndex.has(seriesCode)||measures.category.label?.[seriesCode]!==label
      || measures.category.unit?.[seriesCode]?.base!=="kWh"||measures.category.unit?.[seriesCode]?.decimals!==0
      || measures.extension?.measuringType?.[seriesCode]!=="Average"||years.label!=="år"
      || ![...yearIndex.keys()].every(y=>/^(?:19|20|21)\d{2}$/u.test(y)&&years.category.label?.[y]===y)) return needsReview("unexpected_series_scope");
  const notes=collectNotes(d);
  if(!notes) return needsReview("unreviewed_footnote");
  const positions=[fromYear,toYear].map(year=>{
    if (!yearIndex.has(String(year))) return null;
    const indices=d.id.map(id=>id==="Tid"?yearIndex.get(String(year)):metricIndex.get(seriesCode));
    return indices[0]*d.size[1]+indices[1];
  });
  if(positions.some(i=>i===null)) return needsReview("year_not_available");
  if(positions.some(i=>!Number.isSafeInteger(d.value[i])||d.value[i]<=0
      || (d.status?.[i]!==undefined && d.status[i]!==null && d.status[i]!==""))) return needsReview("missing_or_flagged_value");

  // Construct transparent normalized rows from the response, without copying
  // any value/year by hand. Their original cell positions stay in the result.
  const rows=[fromYear,toYear].map((year,i)=>{
    const value=d.value[positions[i]];
    const quote=`${label}. År ${year}: ${value} kWh.`;
    return {quote,value,year,index:positions[i]};
  });
  const summary=[...rows.map(r=>r.quote),...notes].join("\n");
  const digest=sourceSnapshotDigest(summary);
  const reviewed=rows.map(({quote,value,year})=>({
    source:"article",quote,digest,numberLiteral:String(value),numberOffset:quote.lastIndexOf(`: ${value} kWh.`)+2,
    year,value,scope,exact:true,period:"calendar_year"
  }));
  const computed=deriveReviewedAnnualComparison({article:summary},...reviewed);
  if(computed.status!=="derived") return computed;
  return {
    ...computed,
    evidence:computed.evidence.map((item,i)=>({...item,cellIndex:positions[i],kind:"normalized_statbank_cell"})),
    source:{url:TABLE_URL,seriesCode,tableId:"13929",updated:d.updated??null,snapshotDigest:sourceSnapshotDigest(snapshot),notes},
  };
}
