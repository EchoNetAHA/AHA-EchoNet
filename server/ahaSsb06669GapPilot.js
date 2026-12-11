// Offline, fixed regional comparison. ReiserInnb counts boardings, not unique people.
import {sourceSnapshotDigest} from "./ahaReviewedAnnualComparison.js";
import {isRecord,indexAxis,collectNotes} from "./ahaStatbankCells.js";

const tableId="06669", seriesCode="ReiserInnb";
const url="https://www.ssb.no/statbank/table/06669/";
const axes=["Region","ContentsCode","Tid"];
const regions=[["03","Oslo","Oslo - Oslove"],["56","Finnmark","Finnmark - Finnmárku - Finmarkku"]];
const admittedNotes=new Set([
  "4170aed60be741ca0e0c83e99500f0c6ebe0f67b55a54e1544cedfdae9e7fcde",
  "558a6d3023132ef3b143ca9fb7b87bb936d22164621e42c86e889e08f54d2b2f",
  "3ce052919cbc4088c2a5114a9268fa1b8838d772ecffd537fb159e84275146e4",
  "7192cf9e290a1250d9d3caba1f89964ac642361eb199d5950b103a6420ef9a7d",
  "ec674063a7437dcf584f1567c4f356c3b011cb65c90f7ec1dc34c000b64aed81",
]);
const review=reason=>({status:"needs_review",reason});

// Rank only when both regions grew and the displayed rates distinguish them.
function growthContrast(fromOslo, fromFinnmark, toOslo, toFinnmark) {
  const oslo = {name:"Oslo", start:fromOslo, gain:toOslo-fromOslo};
  const finnmark = {name:"Finnmark", start:fromFinnmark, gain:toFinnmark-fromFinnmark};
  if (!oslo.start || !finnmark.start || oslo.gain <= 0 || finnmark.gain <= 0 ||
      oslo.gain === finnmark.gain) return "";

  const [larger, smaller] = oslo.gain > finnmark.gain ? [oslo, finnmark] : [finnmark, oslo];
  const percent = new Intl.NumberFormat("nb-NO", {maximumFractionDigits:1});
  const largerRate = larger.gain / larger.start;
  const smallerRate = smaller.gain / smaller.start;
  if (smallerRate <= largerRate) return "";
  const high = percent.format(smallerRate * 100);
  const low = percent.format(largerRate * 100);
  if (high === low || low === "0") return "";

  return `${larger.name} hadde størst økning i antall påstigninger per innbygger (${larger.gain} mot ${smaller.gain}). ` +
    `${smaller.name} hadde størst prosentvis vekst (${high} % mot ${low} %), regnet fra et lavere utgangspunkt. `;
}

export function compareSsb06669Gap(snapshot,{fromYear,toYear}={}) {
  if (fromYear!==2024 || toYear!==2025) return review("year_not_available");
  if (typeof snapshot!=="string" || snapshot.length>200000) return review("invalid_snapshot");
  let d;
  try { d=JSON.parse(snapshot); } catch { return review("invalid_snapshot"); }
  if (!isRecord(d)||d.version!=="2.0"||d.class!=="dataset"||d.source!=="Statistisk sentralbyrå"
      || d.extension?.px?.tableid!==tableId||d.extension?.px?.["official-statistics"]!==true
      || !Array.isArray(d.id)||d.id.length!==axes.length||axes.some(k=>!d.id.includes(k))
      || !Array.isArray(d.size)||d.size.length!==axes.length||d.size.some(n=>!Number.isInteger(n)||n<1||n>100)
      || !isRecord(d.dimension)||Object.keys(d.dimension).length!==axes.length||axes.some(k=>!isRecord(d.dimension[k]))
      || !Object.entries({geo:"Region",metric:"ContentsCode",time:"Tid"})
        .every(([role,axis])=>Array.isArray(d.role?.[role])&&d.role[role].length===1&&d.role[role][0]===axis))
    return review("unexpected_table_schema");
  const index=new Map(d.id.map((key,i)=>[key,indexAxis(d.dimension[key].category,d.size[i])]));
  if ([...index.values()].some(m=>!m)||!Array.isArray(d.value)||d.value.length!==d.size.reduce((a,b)=>a*b,1)
      || (d.status!==undefined&&!Array.isArray(d.status)&&!isRecord(d.status))) return review("invalid_axis_or_values");
  const {Region,ContentsCode,Tid}=d.dimension;
  if (Region.label!=="region"||Tid.label!=="år"||!index.get("ContentsCode").has(seriesCode)
      || ContentsCode.category.label?.[seriesCode]!=="Reiser per innbygger (påstigning)"
      || ContentsCode.category.unit?.[seriesCode]?.base!=="påstigninger"
      || ContentsCode.category.unit?.[seriesCode]?.decimals!==0
      || ContentsCode.extension?.measuringType?.[seriesCode]!=="Average"
      || regions.some(([code,,label])=>!index.get("Region").has(code)||Region.category.label?.[code]!==label))
    return review("unexpected_series_scope");
  const notes=collectNotes(d,axes,admittedNotes);
  if (!notes) return review("unreviewed_footnote");
  const years=[fromYear,toYear];
  if (years.some(y=>!index.get("Tid").has(String(y))||Tid.category.label?.[y]!==String(y))) return review("year_not_available");
  const evidence=[];
  for (const year of years) for (const [regionCode,region] of regions) {
    const coordinates={Region:regionCode,ContentsCode:seriesCode,Tid:String(year)};
    const cellIndex=d.id.reduce((offset,key,i)=>offset*d.size[i]+index.get(key).get(coordinates[key]),0);
    const value=d.value[cellIndex], flag=d.status?.[cellIndex];
    if (!Number.isSafeInteger(value)||value<0||(flag!==undefined&&flag!==null&&flag!==""))
      return review("missing_or_flagged_value");
    evidence.push({kind:"normalized_statbank_cell",year,region,regionCode,seriesCode,cellIndex,value});
  }
  const [fromOslo,fromFinnmark,toOslo,toFinnmark]=evidence.map(e=>e.value);
  const fromGap=fromOslo-fromFinnmark,toGap=toOslo-toFinnmark,delta=toGap-fromGap;
  if (!Number.isSafeInteger(delta)) return review("invalid_axis_or_values");
  const comparison={fromYear,toYear,fromGap,toGap,delta,unit:"påstigninger per innbygger",coverage:"fylkeskommunale bussruter",direction:"Oslo minus Finnmark"};
  return {status:"derived",comparison,evidence,
    source:{url,tableId,seriesCode,updated:d.updated??null,snapshotDigest:sourceSnapshotDigest(snapshot),notes},
    explanation:`Forskjellen i påstigninger per innbygger på fylkeskommunale bussruter (Oslo minus Finnmark) var ${fromGap} i ${fromYear} og ${toGap} i ${toYear}. Endring: ${delta>0?"+":""}${delta}. ${growthContrast(fromOslo,fromFinnmark,toOslo,toFinnmark)}Påstigninger er ikke antall unike passasjerer.`};
}
