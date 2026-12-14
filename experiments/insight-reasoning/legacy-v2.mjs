// Compare the actual V2 handler from a separately checked-out, pinned revision.
// No changes to V2, no network route, no persistent writes.
import {execFileSync} from "node:child_process";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {validateCase} from "./core.mjs";
export const V2_REVISION="a2c7fd5f325d06b07d08d054c852b5a65191da9b";

export async function loadV2(worktree){
 const root=resolve(worktree);
 const git=(...args)=>execFileSync("git",["-C",root,...args],{encoding:"utf8"}).trim();
 if(git("rev-parse","HEAD")!==V2_REVISION || git("status","--porcelain")) throw new Error("V2_worktree_not_exact_clean_revision");
 const module=await import(pathToFileURL(resolve(root,"server/ahaInsightSynthesisEndpointV2.js")).href);
 if(typeof module.createInsightSynthesisHandlerV2!=="function") throw new Error("V2_handler_unavailable");
 return module.createInsightSynthesisHandlerV2;
}

export function v2Input(input){
 const {sources,question}=validateCase(input);
 // Supply exact, non-interpreted excerpts as required context, not a new semantic model.
 // Fixed source text still governs V2. A question is supplied as contextual guidance.
 const source_claims=sources.flatMap(s=>{
  const chunks=s.text.match(/[^.!?\n]+[.!?]?/gu)||[];
  return chunks.map(x=>x.trim()).filter(x=>x.length>=12&&x.length<=800).slice(0,8).map(text=>({text}));
 });
 if(!source_claims.length)throw new Error("V2_no_exact_context");
 return {format:"aha_insight_synthesis_output_v2",
  source_pair:{note:sources[0].text,article:sources[1].text},
  semantic_context:{entities:[],concepts:[],source_claims,relations:[]},
  context:{question,cost_control:{schema:"aha_insight_synthesis_cost_control_v1",mode:"live_smoke",budget_id:"research-v2",synthesis_validation_attempt_limit:2}}};
}

export async function runV2({factory,client,model,input}){
 if(typeof factory!=="function"||!client?.responses?.create)throw new Error("V2_missing_adapter");
 let calls=0;
 const start=Date.now();
 const wrapped={responses:{create:async request=>{
  if(calls>=2)throw new Error("V2_budget_exceeded");
  calls++;
  return client.responses.create({...request,store:false});
 }}};
 const handler=factory({openai:wrapped,model,hasOpenAIKey:true});
 const reply={statusCode:200,status(code){this.statusCode=code;return this;},json(body){this.body=body;}};
 await handler({body:v2Input(input)},reply);
 const r=reply.body;
 const metrics={calls,elapsed_ms:Date.now()-start,revision:V2_REVISION};
 if(reply.statusCode!==200||!r?.synthesis||!Array.isArray(r.synthesis.candidates))return {status:"error",...metrics};
 if(r.policy?.persistent_write!==false||r.policy?.canonical_write!==false)throw new Error("V2_write_boundary");
 if(r.validation_status==="blocked")return {status:"blocked",...metrics};
 if(r.validation_status!=="passed")return {status:"error",...metrics};
 if(!r.synthesis.candidates.length)return {status:"abstained",...metrics};
 if(r.synthesis.candidates.length!==1)throw new Error("V2_invalid_candidate_count");
 const c=r.synthesis.candidates[0];
 const refs=r.evidence_sources?.[0];
 if(typeof c.insight!=="string"||!Array.isArray(c.evidence)||!Array.isArray(refs)||refs.length!==c.evidence.length||
 refs.some(x=>!["note","article"].includes(x)))throw new Error("V2_invalid_evidence");
 return {status:"candidate",text:[c.insight,c.abstraction,c.uncertainty,c.why_it_matters,
  ...c.evidence.map((e,i)=>(refs[i]==="note"?"A":"B")+": "+e.quote)].filter(Boolean).join("\n\n"),...metrics};
}
