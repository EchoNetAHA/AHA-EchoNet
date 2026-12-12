import {sourceSnapshotDigest} from "./ahaReviewedAnnualComparison.js";

export const isRecord=x=>x && typeof x==="object" && !Array.isArray(x);

export function indexAxis(category,size) {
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

export function collectNotes(dataset,axes,admittedNoteDigests) {
  const all=[];
  const read=x=>{
    if (x===undefined) return true;
    if (!Array.isArray(x)||x.some(n=>typeof n!=="string"||!admittedNoteDigests.has(sourceSnapshotDigest(n)))) return false;
    all.push(...x);
    return true;
  };
  if(!read(dataset.note)) return null;
  for(const id of axes){
    const dim=dataset.dimension[id];
    const categoryNotes=dim.category?.note;
    if(!read(dim.note)) return null;
    if(categoryNotes!==undefined&&(!isRecord(categoryNotes)||!Object.values(categoryNotes).every(read))) return null;
  }
  return [...new Set(all)];
}
