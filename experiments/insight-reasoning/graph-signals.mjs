// Read-only adapter for actual legacy knowledge graph diagnostics.
// Operates only on explicitly approved nodes in the supplied local snapshot.
// A graph gap is an investigation signal, not proof of missing knowledge.
const allowed=n=>n?.approved_for_local_analysis===true&&n.private!==true&&n.sensitive!==true&&n.private_psychology!==true&&n.deleted!==true&&!n.deleted_at&&!n.deletedAt&&n.archived!==true&&!["archived","deleted","rejected"].includes(n.status);
const text=x=>typeof x==="string"?x.slice(0,200):"";
const arr=x=>Array.isArray(x)?x:[];
const nonempty=x=>typeof x==="string"&&x.trim().length>0;
const list=x=>arr(x).filter(nonempty).slice(0,30).map(text);
export function discoverGraphSignals({graph,api,limit=12,excludeSignalIds=[]}={}){
 if(!api?.detectKnowledgeGaps||!api?.suggestMissingLinks)throw Error("missing_graph_api");
 if(!graph||!Array.isArray(graph.nodes)||!Array.isArray(graph.edges)||graph.nodes.length>64||graph.edges.length>512||!Number.isInteger(limit)||limit<1||limit>24)throw Error("invalid_graph_budget");
 if(!Array.isArray(excludeSignalIds)||excludeSignalIds.length>4096||excludeSignalIds.some(id=>!nonempty(id)))throw Error("invalid_graph_exclusion_budget");
 const excluded=new Set(excludeSignalIds);
 const nodes=[],ids=new Set(),revisions=new Map();
 for(const n of graph.nodes){
  if(!allowed(n))continue;
  if(!nonempty(n.id)||!nonempty(n.revision)||ids.has(n.id))throw Error("invalid_graph_node");
  ids.add(n.id);revisions.set(n.id,n.revision);
  // Only fields needed by the legacy pure graph functions are supplied.
  nodes.push({id:n.id,nodeType:text(n.nodeType),label:text(n.label),project:text(n.project),concepts:list(n.concepts),tags:list(n.tags),entities:list(n.entities),sourceType:text(n.sourceType),source:text(n.source),sourceId:text(n.sourceId),meta:{curationItemId:text(n.meta?.curationItemId)}});
 }
 nodes.sort((a,b)=>a.id.localeCompare(b.id));
 const edges=graph.edges.filter(e=>e&&ids.has(e.from)&&ids.has(e.to)&&e.from!==e.to).map(e=>({from:e.from,to:e.to}));
 const snapshot={nodes,edges};
 const gaps=arr(api.detectKnowledgeGaps(snapshot)?.gaps);
 const links=arr(api.suggestMissingLinks(snapshot)?.suggestedLinks);
 const signals=[],seen=new Set();
 function add(type,kind,refs,priority){
  if(!nonempty(kind)||!Array.isArray(refs)||!refs.length||refs.some(id=>!ids.has(id)))return;
  const node_refs=[...new Set(refs)].sort().map(id=>({id,revision:revisions.get(id)}));
  const id=JSON.stringify(["graph_signal_v1",type,kind,...node_refs.map(r=>[r.id,r.revision])]);
  if(seen.has(id))return;
  seen.add(id);signals.push({id,type,kind,node_refs,priority,status:"needs_investigation",truth_status:"not_evaluated"});
 }
 for(const g of gaps)add("knowledge_gap",g.gapType,g.relatedNodeIds,g.severity==="high"?3:g.severity==="medium"?2:1);
 for(const l of links)add("possible_link",l.relationType,[l.from,l.to],1);
 signals.sort((a,b)=>b.priority-a.priority||a.id.localeCompare(b.id));
 const fresh=signals.filter(s=>!excluded.has(s.id));
 return {schema:"aha_tankekraft_graph_signals_v1",signals:fresh.slice(0,limit),deferred:Math.max(0,fresh.length-limit),known_signal_count:signals.length-fresh.length,observed_signal_ids:signals.map(s=>s.id),approved_nodes:nodes.length,approved_edges:edges.length,policy:{local_only:true,candidate_only:true,model_calls:0,canonical_write:false,graph_write:false,persistent_write:false}};
}
