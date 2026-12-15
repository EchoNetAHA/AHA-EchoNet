// Research-only relation gate. A curated relation is not an inferred fact.
// No transitive inference, no model calls, no writes, no natural-language parser.
import {buildPremiseRegister,checkAttribution} from "./premise-register.mjs";
const nonempty=x=>typeof x==="string"&&x.trim().length>0;
const kinds=new Set(["equivalent","component_of","measured_by","associated_with","causes","distinct_from"]);
const symmetric=new Set(["equivalent","associated_with","distinct_from"]);
const operations=new Set(["substitution","aggregation","measurement","association","causal"]);
const dimensions=["level","quantity_kind","unit"];
const fail=reason=>{throw Error(reason);};
const validated=new WeakSet();
export function buildConceptRelations({concepts,relations,sources,premises,assessments}={}){
 if(!Array.isArray(concepts)||!concepts.length||concepts.length>200||!Array.isArray(relations)||relations.length>1000)fail("invalid_concept_graph");
 const pr=buildPremiseRegister({sources,premises,assessments});
 const nodes=Object.create(null),edges=[],keys=new Set();
 for(const c of concepts){
  if(!c||!nonempty(c.id)||Object.hasOwn(nodes,c.id)||!nonempty(c.definition)||!dimensions.every(k=>nonempty(c[k])))fail("invalid_concept");
  nodes[c.id]=Object.freeze({id:c.id,definition:c.definition,...Object.fromEntries(dimensions.map(k=>[k,c[k]]))});
 }
 for(const e of relations){
  if(!e||!Object.hasOwn(nodes,e.from)||!Object.hasOwn(nodes,e.to)||e.from===e.to||!kinds.has(e.kind)||!Object.hasOwn(pr.premises,e.premise_id))fail("invalid_relation");
  const pair=symmetric.has(e.kind)?[e.from,e.to].sort():[e.from,e.to];
  const key=JSON.stringify([...pair,e.kind,e.premise_id]);
  if(keys.has(key))fail("duplicate_relation");keys.add(key);
  if(e.kind==="equivalent"&&dimensions.some(k=>nodes[e.from][k]!==nodes[e.to][k]))fail("incompatible_equivalent_concepts");
  edges.push(Object.freeze({from:e.from,to:e.to,kind:e.kind,premise_id:e.premise_id}));
 }
 const graph=Object.freeze({concepts:Object.freeze(nodes),relations:Object.freeze(edges),premise_register:pr,provenance:"curated_concepts_and_relation_mappings"});
 validated.add(graph);return graph;
}
const required={substitution:"equivalent",aggregation:"component_of",measurement:"measured_by",association:"associated_with",causal:"causes"};
export function assessConceptTransfer({graph,from,to,operation,source_ids,scope}={}){
 if(!validated.has(graph)||!Object.hasOwn(graph.concepts,from)||!Object.hasOwn(graph.concepts,to)||from===to||!operations.has(operation))return {status:"invalid",reason:"invalid_transfer_request"};
 const matching=graph.relations.filter(e=>(e.from===from&&e.to===to)||(symmetric.has(e.kind)&&e.from===to&&e.to===from));
 const inspect=e=>({relation:e,check:checkAttribution({register:graph.premise_register,premise_id:e.premise_id,source_ids,scope,strength:e.kind==="causes"?"causal":e.kind==="associated_with"?"association":"definition"})});
 const checks=matching.map(inspect);
 const base={from,to,operation,checks,semantic_conclusion:"not_verified"};
 const has=(kind,status)=>checks.some(c=>c.relation.kind===kind&&c.check.status===status);
 // Even a supported definition cannot authorize a conflicting substitution.
 if(operation==="substitution"&&has("distinct_from","supported"))return {...base,status:"blocked",reason:"distinct_concepts"};
 const kind=required[operation],candidates=checks.filter(c=>c.relation.kind===kind);
 if(!candidates.length)return {...base,status:"unknown",reason:"no_direct_required_relation"};
 if(candidates.some(c=>["contradicted","unsupported","invalid"].includes(c.check.status)))return {...base,status:"blocked",reason:"relation_attribution_rejected"};
 if(candidates.some(c=>c.check.status!=="supported"))return {...base,status:"unknown",reason:"relation_attribution_unresolved"};
 // A component link cannot justify summing, an indicator cannot substitute
 // for its construct, and causal claims still need a case-specific review.
 return {...base,status:"needs_semantic_review",reason:"curated_relation_supported_not_conclusion",required_relation:kind};
}
