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

const idiom=entries.find(e=>e.expression==='Å gå på limpinnen');assert.ok(idiom);const idiomHits=match('Å gå på limpinnen. Han gikk på limpinnen.').filter(h=>h.entry_id===idiom.id);assert.equal(idiomHits.length,2);assert.equal(idiomHits[0].text,'Å gå på limpinnen');assert.equal(idiomHits[1].text,'gikk på limpinnen');
const forms=new Map();for(const e of entries)for(const form of [e.expression,...e.variants]){const key=form.normalize('NFC').trim().toLowerCase();assert.ok(!forms.has(key)||forms.get(key)===e.id);forms.set(key,e.id);}

assert.ok(entries.length>=1000,"V2 minimum catalogue coverage");
const retired=data("v2-retired-ids").entries;
for(const r of retired){
  assert.ok(!ids.has(r.retired_id),"retired ID must not be reused");
  assert.ok(ids.has(r.canonical_id));
  assert.ok(entries.find(e=>e.id===r.canonical_id).variants.includes(r.entry.expression));
}
const tokenOwners=new Map();
for(const e of entries)for(const form of [e.expression,...e.variants]){
  const key=Array.from(form.normalize("NFC").toLocaleLowerCase("nb-NO").matchAll(/[\p{L}\p{N}\p{M}]+/gu),m=>m[0]).join(" ");
  assert.ok(!tokenOwners.has(key)||tokenOwners.get(key)===e.id,"Token collision: "+form);
  tokenOwners.set(key,e.id);
  assert.ok(match(form).some(h=>h.entry_id===e.id),"Unmatched registered form: "+form);
}
assert.equal(match("Alt var bedre før").filter(h=>h.entry_id==="kl-00129").length,1);
assert.equal(match("Å kaste barnet ut med badevannet").filter(h=>h.entry_id==="kl-00063").length,1);
assert.equal(match("Ser ikke skogen for bare trær").filter(h=>h.entry_id==="kl-00242").length,1);
assert.equal(match("Alle monner drar").filter(h=>h.entry_id==="kl-00917").length,1);

// Regression cases from Paradisavisas media pilot; all remain contextual candidates.
for(const [phrase,id] of [["sperre opp øynene","kl-01004"],["i skrivende stund","kl-01005"],["tar kaka","kl-01006"],["klør seg i hodet","kl-01007"],["vakt internasjonal oppsikt","kl-00374"],["All PR er god PR","kl-01008"]]){
  assert.ok(match(phrase).some(h=>h.entry_id===id),"Missing media-pilot form: "+phrase);
}
