// Fixed, human-checked annotations, tied to the snapshots reused from
// --long-source-scope. Model-produced annotations are not used here.
import { reviewedSourcePairs as pairs } from "./aha-long-source-scope-fixtures.mjs";

const digests = {
 energy:{note:"4970b8c26ee9c7ff3d81097cd2c9f7b6f3dc9df219d374387f1b3d74d239d116",article:"349ed6556abfe892297f020eff81281654cfb9b396871a08d97667fa589d8c07"},
 bus:{note:"2e815b0d298d955409a59c6b2369b31ed4508daf733a590a85274c3c9c34765c",article:"a1683994593e152ffeaecf05c3b39ccacbafbfb9cfe2f97d6b10925050fd00de"},
};
const energyScope={measure:"Gjennomsnittlig strømforbruk",unit:"kWh",denominator:"per husholdning",group:"Norge",coverage:"boliger og fritidsboliger",series:"SSB 13929 elektrisitet"};
const busScope={measure:"Bussreiser",unit:"reiser",denominator:"per innbygger",group:"Oslo",coverage:"fylkeskommunale bussruter",series:"SSB kollektivtransport"};
const row=(topic,source,quote,year,value,numberLiteral,scope,exact=true)=>({
  source,quote,period:"calendar_year",year,value,numberLiteral,numberOffset:quote.indexOf(numberLiteral),scope,exact,digest:digests[topic][source]
});
const e23=row("energy","article","Tabellen viser 15 716 for 2023",2023,15716,"15 716",energyScope);
const e24=row("energy","article","15 660 for 2024 og 15 277 for 2025",2024,15660,"15 660",energyScope);
const e25=row("energy","article","15 660 for 2024 og 15 277 for 2025",2025,15277,"15 277",energyScope);
const eApprox=row("energy","note","rundt 14 700 kWh strøm i 2024",2024,14700,"14 700",{...energyScope,coverage:"boliger uten fritidsboliger"},false);
const b24=row("bus","note","157 ganger med fylkeskommunale bussruter",2024,157,"157",busScope);
const b25=row("bus","article","165 ganger med fylkeskommunale bussruter",2025,165,"165",busScope);
const claim=(scope,fromYear,toYear,fromValue,toValue,delta)=>({scope,fromYear,toYear,fromValue,toValue,delta});
const eClaim=claim(energyScope,2024,2025,15660,15277,-383);
const bClaim=claim(busScope,2024,2025,157,165,8);
export const annualComparisonCases=[
 ["strøm: samme serie 2024–2025",pairs.energy,e24,e25,eClaim,"derived"],
 ["strøm: samme serie 2023–2024",pairs.energy,e23,e24,claim(energyScope,2023,2024,15716,15660,-56),"derived"],
 ["buss: Oslo i to årsartikler",pairs.bus,b24,b25,bClaim,"derived"],
 ["strøm: blandet fritidsboliggrunnlag",pairs.energy,eApprox,e25,claim(energyScope,2024,2025,14700,15277,577),"noncomparable_scope"],
 ["strøm: per person i stedet",pairs.energy,e24,e25,{...eClaim,scope:{...energyScope,denominator:"per person"}},"different_claim_scope"],
 ["strøm: TWh i stedet for kWh",pairs.energy,e24,e25,{...eClaim,scope:{...energyScope,unit:"TWh"}},"different_claim_scope"],
 ["strøm: også ved og annen energi",pairs.energy,e24,e25,{...eClaim,scope:{...energyScope,measure:"Samlet energi"}},"different_claim_scope"],
 ["strøm: riktig tall, feil år",pairs.energy,e24,e25,{...eClaim,fromYear:2023},"different_claim_values"],
 ["strøm: regnefeil med desimal",pairs.energy,e24,e25,{...eClaim,delta:-38.3},"different_claim_values"],
 ["strøm: riktig tall, feil boliggruppe",pairs.energy,e24,e25,{...eClaim,scope:{...energyScope,coverage:"eneboliger"}},"different_claim_scope"],
 ["strøm: oppdatering etter vurdering",{...pairs.energy,article:pairs.energy.article+"\n\nTallene ble senere avgrenset til fastboende."},e24,e25,eClaim,"unreviewed_premise"],
 ["buss: Oslo blir Norge",pairs.bus,b24,b25,{...bClaim,scope:{...busScope,group:"Norge"}},"different_claim_scope"],
 ["buss: blir alle kollektivreiser",pairs.bus,b24,b25,{...bClaim,scope:{...busScope,coverage:"all kollektivtransport"}},"different_claim_scope"],
 ["buss: riktig tall i feil rekkefølge",pairs.bus,b24,b25,{...bClaim,fromValue:165,toValue:157,delta:-8},"different_claim_values"],
 ["buss: årsak lagt til",pairs.bus,b24,b25,{...bClaim,cause:"flere avganger"},"different_claim"],
 ["buss: ett premiss fjernet",{note:pairs.bus.note},b24,b25,bClaim,"unreviewed_premise"]
];
