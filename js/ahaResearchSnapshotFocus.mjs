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


// Cross-topic links are exact memberships in this one validated snapshot.
// A shared question ID must also agree in wording and workflow state.
// Never equate similar wording, shared review sources or inferred concepts.
export function projectResearchNetwork(collections){
 const topics=collections.map((c,i)=>({index:i,concept:c.concept,documents:new Map(c.documents.map(d=>[d.id,d])),questions:new Map(c.questions.map(q=>[q.id,q]))}));
 const edges=[];
 for(let i=0;i<topics.length;i++)for(let j=i+1;j<topics.length;j++){
  const a=topics[i],b=topics[j];
  const sources=[...a.documents.values()].filter(d=>b.documents.get(d.id)?.url===d.url).map(d=>({id:d.id,title:d.title,url:d.url}));
  const questions=[...a.questions.values()].filter(q=>{const other=b.questions.get(q.id);return other?.question===q.question&&other.state===q.state;}).map(q=>({id:q.id,question:q.question,state:q.state}));
  if(sources.length||questions.length)edges.push({from:i,to:j,sources,questions});
 }
 return {topics:topics.map(({index,concept,documents,questions})=>({index,concept,sourceCount:documents.size,questionCount:questions.size})),edges,relation:"shared_snapshot_membership_only"};
}
export function researchNeighbors(network,topic){
 return network.edges.filter(e=>e.from===topic||e.to===topic).map(e=>({...e,index:e.from===topic?e.to:e.from})).sort((a,b)=>(b.sources.length+b.questions.length)-(a.sources.length+a.questions.length)||a.index-b.index);
}
