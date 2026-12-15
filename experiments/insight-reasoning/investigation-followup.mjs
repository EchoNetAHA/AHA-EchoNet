// Convert a checked investigation draft into a proposed research task.
// Revalidate current sources and curated basis; do not interpret a proposal
// or its follow-up question as evidence. No persistence, network or models.
import {checkInvestigationDraft} from "./investigation-catalog.mjs";
const nonempty=x=>typeof x==="string"&&x.trim().length>0;
export function prepareFollowup({proposal,...context}={}){
 const checked=checkInvestigationDraft({...context,proposal});
 if(checked.status!=="proposal")return {status:"blocked",reason:checked.reason??checked.status,model_calls:0};
 const conclusion=checked.result.conclusion;
 const fields=["claim","bridge","limitation","next_check"];
 if(!fields.every(k=>nonempty(conclusion[k]))||!nonempty(checked.alternative))return {status:"blocked",reason:"incomplete_followup",model_calls:0};
 const refs=context.opened_sources.map(({record_id,revision,url})=>({record_id,revision,url}));
 return {status:"proposed_research",parent_task_id:context.task_id,source_refs:refs,question:conclusion.next_check,hypothesis_to_test:conclusion.claim,known_limitation:conclusion.limitation,alternative_to_test:checked.alternative,basis_ids:[...conclusion.depends_on],evidence_status:"not_collected",semantic_conclusion:"not_verified",requires_editorial_review:true,model_calls:0,canonical_write:false};
}
