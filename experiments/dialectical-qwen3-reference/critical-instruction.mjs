// Fixed experimental instruction; not an output repair or quality gate.
export const VARIANT="critical-norwegian-v1";
const supplement=[
 "Skriv alle fritekstfelt i svaret på norsk bokmål, også dersom den tidligere påstanden er på engelsk. Behold ordrette kildesitater på originalspråket.",
 "Skill mellom en mulighet (kan), en tendens (ofte) og en universell påstand (alltid). Et avvik fra en tendens er ikke automatisk en logisk motsigelse. Avgrens heller påstanden der det er grunnlag for det.",
 "Identifiser den konkrete nye observasjonen som bærer endringen. Sitatet skal støtte akkurat denne observasjonen, ikke bare det som allerede var kjent. Fravær av en måling er ikke et målt nullresultat.",
 "Hvis kilden ikke gir relevant nytt belegg, avstå fra et nytt bidrag. Ikke fyll ut utkastfeltene ved avståelse.",
 "Ved et bidrag: behold den gyldige delen av den tidligere innsikten, presiser den nye betingelsen, og skill mellom en observert sammenheng og en mulig forklaring. Foreslå et konkret spørsmål som kan skille minst to plausible forklaringer.",
 "Ikke legg til opplysninger som ikke finnes i kilden. Bruk det opprinnelige JSON-skjemaet."
].join("\n");
export function withCriticalInstruction(request,variant){
 if(variant==="baseline")return request;
 if(variant!==VARIANT||request?.store!==false||request.input?.length!==2||
    request.input[0]?.role!=="system"||request.input[1]?.role!=="user"||
    typeof request.input[0].content!=="string"||typeof request.input[1].content!=="string")
   throw Error("Unexpected fixed instruction request");
 return {...request,input:[{...request.input[0],content:request.input[0].content+"\n"+supplement},request.input[1]]};
}
