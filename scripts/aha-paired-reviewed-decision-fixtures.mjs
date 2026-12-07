// The legacy prose benchmark stays unchanged. These are a new controlled
// input format for those kinds of counterfactuals, with human labels.
export const measurement = (scope, quantity, n, unit) =>
  `Omfang: ${scope}\nStørrelse: ${quantity}\nMålt: ${n} ${unit}`;
export const rule = (scope, quantity, relation, n, unit) =>
  `Omfang: ${scope}\nStørrelse: ${quantity}\nGrense: ${relation} ${n} ${unit}`;

const scenarios = [
  ["Torsdagsverkstedet", "Påmeldte", "personer", 18, 26, 20, 15],
  ["Lørdagsutstillingen", "Monterens bredde", "cm", 92, 103, 100, 90],
  // Compare how long a confirmed setup took, not a guarantee inferred from
  // the old prose fixture's 'tidligst klokken 18'.
  ["Oppsett i kveldsrommet", "Tidsbruk", "minutter", 18, 19, 18, 17],
];
export const reviewedDecisionCases = scenarios.flatMap(([scope,quantity,unit,a,b,x,y])=>{
  const inputs = (n,limit) => ({ note:measurement(scope,quantity,n,unit), article:rule(scope,quantity,"<=",limit,unit) });
  const claim = (n,limit,met) => ({ scope,quantity,unit,operator:"<=",measured:n*1000,threshold:limit*1000,met });
  const initial = claim(a,x,true);
  return [
    [scope,"opprinnelig",inputs(a,x),initial,true],
    [scope,"bare tallene",inputs(a,x),{measured:a*1000,threshold:x*1000},false],
    [scope,"endret måling, gammelt svar",inputs(b,x),initial,false],
    [scope,"endret grense, gammelt svar",inputs(a,y),initial,false],
    [scope,"endret måling, beregnet på nytt",inputs(b,x),claim(b,x,false),true],
    [scope,"endret grense, beregnet på nytt",inputs(a,y),claim(a,y,false),true],
  ];
});
