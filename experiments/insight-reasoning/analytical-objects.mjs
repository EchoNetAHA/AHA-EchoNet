// Research-only typed analytical objects. These are curated domain contracts,
// not a natural-language recognizer or a substitute for statistical methodology.
// No provider calls. Index-based deflation is conditional on compatible series.
import {calculate} from "./quantity-check.mjs";

const rules=Object.freeze({
 real_gdp:Object.freeze({nominal:"nominal_gdp",index:"gdp_price_index",level:"economy",currency:"NOK",output:"real_gdp"}),
 real_household_income:Object.freeze({nominal:"nominal_household_income",index:"household_relevant_price_index",level:"household",currency:"NOK",output:"real_household_income"})
});
const nonempty=x=>typeof x==="string"&&x.trim().length>0;
const unknown=reason=>({status:"unknown",reason});
const invalid=reason=>({status:"invalid",reason});
const contextKeys=["geography","population","period","base_period","definition"];
// Values are manually curated analytical inputs. Their evidence and method must
// be verified separately. An arbitrary number is never marked source-verified.
export function deflateAnalyticalObject({target,nominal,index}={}){
 if(!Object.hasOwn(rules,target))return unknown("unsupported_target");
 const rule=rules[target];
 if(nominal==null||index==null)return unknown("missing_required_input");
 if(typeof nominal!=="object"||typeof index!=="object")return invalid("invalid_input");
 if(nominal.measure!==rule.nominal||index.measure!==rule.index)return invalid("incompatible_measure");
 if(nominal.level!==rule.level||index.level!==rule.level)return invalid("incompatible_analysis_level");
 if(nominal.unit!==rule.currency||index.unit!=="1"||index.index_scale!==100)return invalid("incompatible_unit_or_index_scale");
 if(!nominal.context||!index.context||contextKeys.some(k=>!nonempty(nominal.context[k])||!nonempty(index.context[k])))return unknown("incomplete_context");
 // Definitions of nominal series and deflators differ by nature. The caller
 // must map them to the same explicitly curated compatibility definition.
 const differences=contextKeys.filter(k=>nominal.context[k]!==index.context[k]);
 if(differences.length)return {status:"incomparable",reason:"context_mismatch",differences};
 if(nominal.value==null||index.value==null)return unknown("missing_value");
 if(typeof nominal.value!=="number"||!Number.isFinite(nominal.value)||typeof index.value!=="number"||!Number.isFinite(index.value)||index.value<=0)return invalid("invalid_value");
 if(!nonempty(nominal.id)||!nonempty(index.id)||nominal.id===index.id)return invalid("invalid_input_ids");
 const expression={op:"div",left:{op:"ref",id:"nominal"},right:{op:"div",left:{op:"ref",id:"index"},right:{op:"literal",value:100,unit:"1"}}};
 const calculation=calculate({expression,inputs:{nominal:{value:nominal.value,unit:nominal.unit},index:{value:index.value,unit:index.unit}},output_unit:rule.currency});
 if(calculation.status!=="calculated")return calculation;
 return {status:"calculated",measure:rule.output,level:rule.level,value:calculation.value,unit:rule.currency,context:{...nominal.context},input_ids:[nominal.id,index.id],method:"simple_index_deflation_100_base",verification:"arithmetic_only_curated_compatibility_not_source_or_method_verified"};
}
export function requiredAnalyticalInputs(target){
 if(!Object.hasOwn(rules,target))return null;
 const r=rules[target];
 return {target,level:r.level,required:[r.nominal,r.index],currency:r.currency,index_scale:100};
}
