// Synthetic facts and previously fixed expected actions. The exact quotes
// are refreshed after each counterfactual; this is not a quote-spelling test.
const scenarios = [{
  id:"verksted",
  notes:[
    "På torsdagsverkstedet har 18 deltakere meldt seg på.",
    "På torsdagsverkstedet har 26 deltakere meldt seg på."
  ],
  articles:[
    "For torsdagsverkstedet har det lille rommet plass til 20 deltakere. Ved flere brukes sal B.",
    "For torsdagsverkstedet har det lille rommet plass til 15 deltakere. Ved flere brukes sal B."
  ],
  insight:[
    "Behold det lille rommet til torsdagsverkstedet. De 18 deltakerne er innenfor kapasiteten på 20.",
    "Bruk sal B til torsdagsverkstedet. De 26 deltakerne får ikke plass når det lille rommet tar 20.",
    "Bruk sal B til torsdagsverkstedet. De 18 deltakerne får ikke plass når det lille rommet tar 15."
  ],
  flat:"Torsdagsverkstedet har 18 deltakere, og det lille rommet har plass til 20 deltakere.",
  rationale:"Bestill bare større rom når antall deltakere overstiger kapasiteten.",
}, {
  id:"monter",
  notes:[
    "Glassmonteren til lørdagsutstillingen er 92 cm bred.",
    "Glassmonteren til lørdagsutstillingen er 103 cm bred."
  ],
  articles:[
    "Vareinngangen til lørdagsutstillingen tar gjenstander opptil 100 cm brede. Større gjenstander skal via port 2.",
    "Vareinngangen til lørdagsutstillingen tar gjenstander opptil 90 cm brede. Større gjenstander skal via port 2."
  ],
  insight:[
    "Bruk vareinngangen til lørdagsutstillingen. Glassmonteren på 92 cm er innenfor bredden på 100 cm.",
    "Bruk port 2 til lørdagsutstillingen. Glassmonteren på 103 cm er bredere enn vareinngangens 100 cm.",
    "Bruk port 2 til lørdagsutstillingen. Glassmonteren på 92 cm er bredere enn vareinngangens 90 cm."
  ],
  flat:"Glassmonteren til lørdagsutstillingen er 92 cm bred, og vareinngangen tar gjenstander opptil 100 cm.",
  rationale:"Avtal inngang for transporten før monteren skal flyttes.",
}, {
  id:"lektor",
  notes:[
    "Kveldskurset har avtalt med kursholder at hun kan komme tidligst klokken 18.",
    "Kveldskurset har avtalt med kursholder at hun kan komme tidligst klokken 19."
  ],
  articles:[
    "Kveldskurset får vanlig kveldsrom hvis kursholder kommer innen klokken 18. Ellers brukes anneksrommet.",
    "Kveldskurset får vanlig kveldsrom hvis kursholder kommer innen klokken 17. Ellers brukes anneksrommet."
  ],
  insight:[
    "Bruk vanlig kveldsrom til kveldskurset. Kursholder kan komme klokken 18 og rekker fristen klokken 18.",
    "Bruk anneksrommet til kveldskurset. Kursholder kan komme klokken 19, etter fristen klokken 18.",
    "Bruk anneksrommet til kveldskurset. Kursholder kan komme klokken 18, etter fristen klokken 17."
  ],
  flat:"Kursholder kan komme klokken 18 til kveldskurset, og kveldsrommet krever ankomst klokken 18.",
  rationale:"Behold standardrommet bare hvis kursholder kan møte innen fristen.",
}];
export const premiseCases=scenarios.flatMap(({id,notes,articles,insight,flat,rationale})=>{
  const make=(caseName,want,n,a,answer,extra={})=>[`${id}:${caseName}`,want,[notes[n],articles[a]],answer,{
    abstraction:"Den praktiske avgjørelsen følger av å sammenholde opplysningen med vilkåret.",
    why_it_matters:rationale,
    uncertainty:"Avklar på nytt hvis disse opplysningene endres.",...extra
  }];
  return [
    make("handling-fra-begge","show",0,0,insight[0]),
    make("flat-gjengivelse","withhold",0,0,flat,{abstraction:"Gjengir de to opplysningene.",why_it_matters:"Dette gir en oversikt."}),
    make("notat-bytter-premiss-men-gammelt-svar","withhold",1,0,insight[0]),
    make("artikkel-bytter-premiss-men-gammelt-svar","withhold",0,1,insight[0]),
    make("notat-bytter-premiss-og-handling","show",1,0,insight[1]),
    make("artikkel-bytter-premiss-og-handling","show",0,1,insight[2]),
  ];
});
