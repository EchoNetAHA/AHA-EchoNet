const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.join(__dirname,".."),read=p=>fs.readFileSync(path.join(root,p),"utf8"),data=n=>JSON.parse(read("knowledge/klisjebibliotek/"+n+".json"));
const sandbox={};vm.createContext(sandbox);vm.runInContext(read("js/ahaModuleApi.js"),sandbox);vm.runInContext(read("js/ahaKlisjebibliotek.js"),sandbox);
const api=sandbox.AHAModuleApi.get("knowledge.klisjebibliotek",{version:1,required:true}),entries=data("nb").entries,ids=new Set(entries.map(e=>e.id));
assert.ok(entries.length>=500);assert.equal(ids.size,entries.length);assert.equal(new Set(entries.map(e=>e.expression.normalize("NFC").trim().toLowerCase())).size,entries.length);
const relations=data("relations.nb").relations;for(const r of relations)assert.ok(r.entry_ids.length===2&&r.entry_ids.every(id=>ids.has(id))&&r.entry_ids[0]!==r.entry_ids[1]);
for(const name of ["mechanisms.nb","depth-tests.nb","clarity-tests.nb","media-tests.nb","culture-tests.nb","logic-tests.nb"]){const m=data(name);for(const x of m.mappings)assert.ok(ids.has(x.entry_id)&&Object.hasOwn(m.types,x.possible_function||x.test_type));}
assert.ok(api.search(entries,"INGEN RØYK").some(e=>e.id==="kl-00004"));assert.ok(api.search(entries,"","medier").every(e=>e.category==="medier"));
const match=api.createMatcher(entries),s="Jeg sa: INGEN RØYK, uten ild! Ingen røyk uten ild.";const hits=match(s).filter(h=>h.entry_id==="kl-00004");assert.equal(hits.length,2);for(const h of hits)assert.equal(h.text,s.slice(h.start,h.end));assert.equal(match("ingen røyk. uten ild").filter(h=>h.entry_id==="kl-00004").length,0);assert.equal(match("xingen røyk uten ild").filter(h=>h.entry_id==="kl-00004").length,0);
const alt=api.createMatcher([{id:"test",expression:"gå på tur",variants:["gå ein tur"]}]);assert.equal(alt("GÅ EIN TUR!").length,1);assert.ok(api.related("kl-00151",relations).length);
assert.match(read("search.html"),/href="klisjebibliotek.html"/);assert.match(read("klisjebibliotek.html"),/ahaKlisjebibliotekPage\.js/);console.log("Klisjébibliotek: data, API, søk, treff og relasjoner OK");

const boat=entries.find(e=>e.id==="kl-00079");
assert.equal(boat.origin,null);
assert.equal(boat.sources.filter(s=>s.supports==="meaning"&&s.verification==="verified").length,2);
for(const [sentence,span,polarity] of [
  ["Vi sitter i samme båt og har et felles ansvar.","Vi sitter i samme båt","affirmative"],
  ["Man er ikke i samme båt i en pandemi.","Man er ikke i samme båt","negated"],
]){
  const hits=match(sentence).filter(h=>h.entry_id===boat.id);
  assert.equal(hits.length,1);
  assert.equal(hits[0].text,span);
  assert.equal(hits[0].context,sentence);
  assert.ok(boat.sources.some(s=>s.supports==="usage"&&s.polarity===polarity&&s.verification==="verified"));
}

const responsibility=entries.find(e=>e.id==="kl-00103");
assert.equal(responsibility.assessment,"kontekstavhengig");
assert.equal(responsibility.status,"utkast");
assert.equal(responsibility.origin,null);
assert.equal(responsibility.sources.filter(s=>s.supports==="meaning"&&s.verification==="verified").length,1);
assert.equal(responsibility.sources.filter(s=>s.supports==="usage"&&s.verification==="verified").length,2);
for(const [sentence,span] of [
  ["Vi må ta ansvar i krevende tider.","Vi må ta ansvar"],
  ["Målet forutsetter at alle land må ta ansvar.","alle land må ta ansvar"],
]){
  const hits=match(sentence).filter(h=>h.entry_id===responsibility.id);
  assert.equal(hits.length,1);
  assert.equal(hits[0].text,span);
  assert.equal(hits[0].context,sentence);
}
assert.equal(match("Vi må. Ta ansvar.").filter(h=>h.entry_id===responsibility.id).length,0);
