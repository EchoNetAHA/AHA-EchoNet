const test=require("node:test"),assert=require("node:assert/strict"),api=(()=>{const fs=require("node:fs"),vm=require("node:vm"),mod={exports:{}};vm.runInThisContext("(function(module){\n"+fs.readFileSync(require.resolve("../js/ahaBerikelsesverksted.js"),"utf8")+"\n})",{filename:require.resolve("../js/ahaBerikelsesverksted.js")})(mod);return mod.exports;})();
const words=api.normalizeEntries("sprak",{entries:[{id:"a",headword:"smalhans",meaning:"knappe midler",status:"kildekontrollert"},{id:"b",headword:"knapphet",meaning:"smalhans",status:"kandidat"}]});
test("exact label ranks above definition",()=>assert.deepEqual(api.search(words,"SMALHANS").map(e=>e.id),["a","b"]));
test("empty query",()=>assert.deepEqual(api.search(words,""),[]));
test("atlas poles",()=>assert.equal(api.normalizeEntries("dikotomi",{articles:[{id:"a",poles:["Gave","Vederlag"]}]} )[0].label,"Gave – Vederlag"));
test("cliche variants",()=>assert.equal(api.search(api.normalizeEntries("klisje",{entries:[{id:"k",expression:"På sparebluss",variants:["sparebluss"]}]}),"sparebluss")[0].id,"k"));
test("own proposals separate from register",()=>{const j=api.journal([{...words[0],reason:"passer"}],"egen idé\n","kontekst",[{key:"sprak",path:"register.json",entries:words,sha256:"abc"}]);assert.equal(j.selected[0].id,"a");assert.equal(j.selected[0].reason,"passer");assert.deepEqual(j.ownSuggestions,["egen idé"]);assert.equal(j.sources[0].sha256,"abc");});
test("invalid register",()=>assert.throws(()=>api.normalizeEntries("sprak",{})));
test("limit",()=>assert.equal(api.search(words,"smalhans",1).length,1));

test("context terms exclude common function words",()=>{const terms=api.contextTerms("Det er en gave og en gave, men knapphet.");assert.equal(terms[0],"gave");assert.ok(!terms.includes("det"));assert.ok(terms.includes("knapphet"));});
test("context terms bounded and empty safe",()=>{assert.deepEqual(api.contextTerms(""),[]);assert.ok(api.contextTerms(Array.from({length:40},(_,i)=>"ord"+String.fromCharCode(97+i%26)+"x").join(" ")).length<=12);});
const fixture=[{key:"sprak",method:"M05",label:"Språk",path:"local.json",sha256:"a".repeat(64),entries:words},{key:"klisje",method:"M07",label:"Klisje",path:"other.json",entries:[]}];
test("context retrieval only uses chosen methods",()=>{const groups=api.contextSearch(fixture,["M05"],"Smalhans");assert.equal(groups.length,1);assert.equal(groups[0].library,"sprak");assert.equal(groups[0].hits[0].id,"a");assert.equal(groups[0].sha256,"a".repeat(64));});
test("explicit keywords override context",()=>{assert.equal(api.contextSearch(fixture,["M05"],"Smalhans","knapphet")[0].hits[0].id,"b");});
test("no enabled methods or no query yields no groups",()=>{assert.deepEqual(api.contextSearch(fixture,[],"smalhans"),[]);assert.deepEqual(api.contextSearch(fixture,["M05"],"det er en"),[]);});
