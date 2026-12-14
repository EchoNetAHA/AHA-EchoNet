// Frozen public development case. Exact English excerpts, not paraphrases.
export const heatCase={
 id:"T01",
 question:"How should a city connect vegetation-based cooling and heat protection for older adults, and what cannot be concluded from these excerpts?",
 documents:[
 {id:"a",revision:"2026-12-14-v1",url:"https://www.epa.gov/heatislands/benefits-trees-and-vegetation",title:"Benefits of Trees and Vegetation",text:"Trees and vegetation (e.g., bushes, shrubs, tall grasses) lower surface and air temperatures by providing shade and cooling through evapotranspiration.",concepts:["heat","temperature"],project:"urban heat",approved_for_local_analysis:true,public_research_approved:true},
 {id:"b",revision:"2026-12-14-v1",url:"https://www.cdc.gov/heat-health/risk-factors/heat-and-older-adults-aged-65.html",title:"Heat and Older Adults (Aged 65+)",text:"People aged 65 years or older are more prone to heat-related health problems.",concepts:["heat","health"],project:"urban heat",approved_for_local_analysis:true,public_research_approved:true}
 ],
 // These are separate editor-authored reference mappings, not approval
 // of any model-generated mapping. No measured local effect is asserted.
 reference:[
 {source_id:"A",quote:"Trees and vegetation (e.g., bushes, shrubs, tall grasses) lower surface and air temperatures by providing shade and cooling through evapotranspiration.",statement:"Vegetation can lower surface and air temperatures through shading and evapotranspiration.",reason:"The excerpt directly describes both cooling mechanisms.",strength:"causal",scope:{population:"trees and vegetation",setting:"urban heat mitigation",outcome:"surface and air temperature",period:"general mechanism, no dated estimate asserted",condition:"shade and evapotranspiration"},confirmed:true},
 {source_id:"B",quote:"People aged 65 years or older are more prone to heat-related health problems.",statement:"People aged 65 years or older are more susceptible to heat-related health problems.",reason:"The excerpt directly identifies the age group and relative susceptibility.",strength:"association",scope:{population:"people aged 65 years or older",setting:"heat exposure",outcome:"heat-related health problems",period:"general risk statement, no dated estimate asserted",condition:"heat exposure"},confirmed:true}
 ]
};
