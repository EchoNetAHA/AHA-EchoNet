// Project the existing validated research snapshot; no inferred associations.
export function projectResearchFocus(collection,{sourceId="",questionId=""}={}){
 const documents=collection.documents,questions=collection.questions;
 const source=documents.find(d=>d.id===sourceId);
 const matching=source?questions.filter(q=>q.memberSourceIds.includes(source.id)):questions;
 const question=matching.find(q=>q.id===questionId)??matching[0]??null;
 const parents=question?documents.filter(d=>question.memberSourceIds.includes(d.id)):[];
 const trail=question?[...question.trail].sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id)):[];
 // A historical assessment source need not be an approved parent source.
 // Keep it a workflow event rather than manufacture an evidence link.
 return {source:source??null,matching,question,parents,trail};
}
