const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const sandbox={URL};vm.createContext(sandbox);vm.runInContext(read("js/ahaModuleApi.js"),sandbox);vm.runInContext(read("js/ahaSprakbibliotek.js"),sandbox);
const api=sandbox.AHAModuleApi.get("knowledge.sprakbibliotek",{version:1,required:true});
const data=JSON.parse(read("knowledge/sprakbibliotek/intake.nb.json")),cliches=JSON.parse(read("knowledge/klisjebibliotek/nb.json"));
const entries=api.validate(data),ids=new Set(cliches.entries.map(e=>e.id));
assert.ok(entries.length>=1120);assert.ok(entries.every(e=>e.related_cliche_ids.every(id=>ids.has(id))));
assert.ok(api.stats(entries).checked>=7);assert.ok(api.search(entries,{query:"a capella"}).some(e=>e.headword==="a cappella"));
assert.ok(api.search(entries,{query:"TRYBEL",status:"kildekontrollert"}).some(e=>e.headword==="trybel"));
assert.equal(api.search(entries,{query:"zzzzzzzzzz"}).length,0);
assert.ok(api.search(entries,{initial:"Ø"}).length>0);assert.ok(api.search(entries,{initial:"Ø"}).every(e=>api.letter(e.headword)==="Ø"));
assert.ok(api.search(entries,{batch:"lesenotater_3"}).every(e=>e.batches.includes("lesenotater_3")));
assert.ok(api.search(entries,{flag:"uavklart_form"}).some(e=>e.headword==="kaldvølne"));
assert.throws(()=>api.validate({...data,entries:[entries[0],entries[0]]}));
assert.throws(()=>api.validate({...data,entries:[{...entries[0],sources:[]}]}));
assert.equal(api.safeSource("javascript:alert(1)"),null);assert.equal(api.safeSource("https://x:y@example.com"),null);
assert.equal(api.safeSource("https://snl.no/tautologi"),"https://snl.no/tautologi");
assert.match(read("search.html"),/href="sprakbibliotek.html"/);
assert.match(read("klisjebibliotek.html"),/href="sprakbibliotek.html"/);
console.log("Språkbibliotek: data, status, alfabet, søk og lenker OK");

assert.equal(api.stats(entries).checked,2548);
assert.ok(api.stats(entries).classified>250);
assert.equal(api.stats(entries).etymologies,1751);
assert.ok(api.search(entries,{domain:"kunst_og_musikk",wordClass:"substantiv"}).some(e=>e.headword==="serenade"));
assert.ok(api.search(entries,{wordClass:"adverb",query:"malapropos"}).some(e=>e.headword==="malapropos"));
assert.ok(api.search(entries,{domain:"personkarakteristikk",status:"kildekontrollert"}).some(e=>e.headword==="fusentast"));
assert.ok(api.search(entries,{domain:"unknown"}).length===0);
assert.throws(()=>api.validate({...data,entries:[{...entries[0],lexical:{...entries[0].lexical,domains:["invented"]}}]}));

assert.equal(entries.length,2672);
assert.ok(!entries.some(e=>e.id==="sp-00467"));
assert.equal(data.collections.items.length,16);
assert.equal(api.search(entries,{query:"halstarrig"})[0].id,"sp-00361");
assert.equal(api.search(entries,{query:"halsstarrig"})[0].id,"sp-00361");
assert.ok(api.search(entries,{collection:data.collections.items.find(c=>c.id==="farger")}).some(e=>e.headword==="korngul"));
assert.ok(api.search(entries,{collection:data.collections.items.find(c=>c.id==="adjektiv_adverb")}).some(e=>e.headword==="stålblå"));
assert.ok(api.search(entries,{collection:data.collections.items.find(c=>c.id==="arkitektur")}).some(e=>e.headword==="strebebue"));
assert.ok(api.search(entries,{batch:"notat_5"}).some(e=>e.headword==="mesanin"));
assert.ok(api.search(entries,{query:"kromoforbi"})[0].review_flags.includes("uavklart_form"));
assert.ok(data.collections.items.every(c=>entries.some(e=>api.inCollection(e,c))));

assert.equal(data.meaning_groups.length,214);
assert.equal(data.meaning_groups.flatMap(g=>g.members).length,988);
const byWord=w=>entries.find(e=>e.headword===w);
assert.equal(api.meaningGroups(data,byWord("fusentast").id)[0].id,"bedrag");
assert.equal(api.meaningGroups(data,byWord("fusentast").id)[0].members.find(m=>m.entry_id===byWord("fusentast").id).relation_to_anchor,"kontrast");
assert.equal(api.meaningGroups(data,byWord("korngul").id)[0].id,"fargenyanser_v14");
assert.equal(api.meaningGroups(data,byWord("snurt").id)[0].id,"personbeskrivelser_v41");
assert.equal(api.meaningGroups(data,byWord("halsstarrig").id)[0].anchor_id,"sp-00361");
assert.ok(data.meaning_groups.every(g=>g.members.every(m=>entries.find(e=>e.id===m.entry_id).status==="kildekontrollert")));
const broken=mut=>{const copy=JSON.parse(JSON.stringify(data));mut(copy.meaning_groups);return copy;};
assert.throws(()=>api.validate(broken(g=>g[0].members[0].entry_id="sp-99999")));
assert.throws(()=>api.validate(broken(g=>g[0].members.push(g[0].members[0]))));
assert.throws(()=>api.validate(broken(g=>g[0].members[0].relation_to_anchor="identisk")));
assert.throws(()=>api.validate(broken(g=>g[0].anchor_id=g[0].members[1].entry_id)));
assert.throws(()=>api.validate(broken(g=>g.push(g[0]))));
assert.equal(api.meaningGroups({},byWord("halsstarrig").id).length,0);

assert.equal(api.search(entries,{query:"molefunken"})[0].id,"sp-00630");
assert.equal(api.search(entries,{query:"molefonken"})[0].id,"sp-00630");
assert.equal(api.meaningGroups(data,byWord("mistrøstig").id)[0].id,"tristhet");
assert.equal(api.meaningGroups(data,byWord("indignert").id)[0].id,"sinne");
assert.equal(api.meaningGroups(data,byWord("selsom").id)[0].id,"merkelighet");
assert.equal(api.meaningGroups(data,byWord("efemer").id)[0].id,"varighet");
assert.equal(data.meaning_groups.flatMap(g=>g.members).filter(m=>m.example_basis==="redaksjonelt_eksempel").length,968);
assert.throws(()=>api.validate(broken(g=>g.find(x=>x.id==="tristhet").members[0].example="")));
assert.throws(()=>api.validate(broken(g=>g.find(x=>x.id==="tristhet").members[0].example_basis="sitat")));
assert.ok(data.meaning_groups.every(g=>g.members.every(m=>entries.find(e=>e.id===m.entry_id).status==="kildekontrollert")));

assert.equal(api.search(entries,{query:"makeløst"})[0].id,"sp-00601");
assert.equal(api.search(entries,{query:"makeløs"})[0].id,"sp-00601");
assert.equal(byWord("makeløs").headword,"makeløs");
assert.equal(api.meaningGroups(data,byWord("henrykt").id)[0].id,"glede");
assert.equal(api.meaningGroups(data,byWord("eterisk").id)[0].id,"skjønnhet");
assert.equal(api.meaningGroups(data,byWord("formidabel").id)[0].id,"ros");
assert.equal(api.meaningGroups(data,byWord("bravur").id)[0].id,"eleganse");
assert.ok(byWord("bravur").lexical.word_classes.includes("substantiv"));
assert.ok(!byWord("bravur").lexical.word_classes.includes("adjektiv"));
assert.ok(data.meaning_groups.find(g=>g.id==="ros").members.find(m=>m.entry_id===byWord("formidabel").id).relation_to_anchor==="beslektet");
assert.ok(data.meaning_groups.slice(8,12).every(g=>g.members.every(m=>m.example&&m.example_basis==="redaksjonelt_eksempel")));
assert.ok(byWord("fortryllende").sources[0].url.endsWith("/fortrylle"));

assert.equal(api.stats(entries).checked,2548);
assert.equal(api.meaningGroups(data,byWord("epigram").id)[0].id,"kortformer");
assert.equal(api.meaningGroups(data,byWord("metonymi").id)[0].id,"sprakfigurer");
assert.equal(api.meaningGroups(data,byWord("travesti").id)[0].id,"sjangre");
assert.equal(api.meaningGroups(data,byWord("demagogi").id)[0].id,"ordstrid");
assert.equal(api.meaningGroups(data,byWord("diminutiv").id)[0].id,"sprakanalyse");
assert.ok(byWord("forfekte").lexical.word_classes.includes("verb"));
assert.ok(byWord("burlesk").lexical.word_classes.includes("adjektiv"));
assert.ok(data.meaning_groups.slice(12,17).every(g=>g.members.every(m=>m.example&&m.example_basis==="redaksjonelt_eksempel")));
assert.equal(data.meaning_groups.slice(12,17).flatMap(g=>g.members).length,21);
assert.ok(byWord("aforisme").sources[0].url.endsWith("/aforismer"));
assert.ok(api.search(entries,{domain:"språk_og_litteratur",query:"metonymi",status:"kildekontrollert"}).some(e=>e.id===byWord("metonymi").id));

// V8: filosofiske begreper
assert.equal(data.meaning_groups.slice(17,22).length,5);
assert.equal(data.meaning_groups.slice(17,22).flatMap(g=>g.members).length,17);
assert.equal(byWord("ontologi").status,"kildekontrollert");assert.ok(byWord("ontologi").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("ontologisk").status,"kildekontrollert");assert.ok(byWord("ontologisk").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("kartesiansk").status,"kildekontrollert");assert.ok(byWord("kartesiansk").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("transcendent").status,"kildekontrollert");assert.ok(byWord("transcendent").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("transcendere").status,"kildekontrollert");assert.ok(byWord("transcendere").lexical.word_classes.includes("verb"));
assert.equal(byWord("kvietisme").status,"kildekontrollert");assert.ok(byWord("kvietisme").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("hybris").status,"kildekontrollert");assert.ok(byWord("hybris").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("hovmod").status,"kildekontrollert");assert.ok(byWord("hovmod").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("altruisme").status,"kildekontrollert");assert.ok(byWord("altruisme").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("misantropi").status,"kildekontrollert");assert.ok(byWord("misantropi").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("antropomorfisme").status,"kildekontrollert");assert.ok(byWord("antropomorfisme").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("projeksjon").status,"kildekontrollert");assert.ok(byWord("projeksjon").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("alter ego").status,"kildekontrollert");assert.ok(byWord("alter ego").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("katarsis").status,"kildekontrollert");assert.ok(byWord("katarsis").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("sofisme").status,"kildekontrollert");assert.ok(byWord("sofisme").lexical.word_classes.includes("substantiv"));
assert.equal(api.meaningGroups(data,byWord("ontologi").id)[0].id,"vaeren");
assert.equal(api.meaningGroups(data,byWord("transcendent").id)[0].id,"overskridelse");
assert.equal(api.meaningGroups(data,byWord("hybris").id)[0].id,"etiske_holdninger");
assert.equal(api.meaningGroups(data,byWord("antropomorfisme").id)[0].id,"selv_og_fremstilling");
assert.equal(api.meaningGroups(data,byWord("sofisme").id)[0].id,"argumentets_holdbarhet");
assert.equal(api.meaningGroups(data,byWord("polemikk").id).length,2);
assert.ok(api.search(entries,{domain:"filosofi_og_psykologi",wordClass:"adjektiv",query:"transcendent",status:"kildekontrollert"}).some(e=>e.id===byWord("transcendent").id));
assert.ok(data.meaning_groups.slice(17,22).every(g=>g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V9: karakteristikker og brukstoner
assert.equal(data.meaning_groups.slice(22,27).length,5);
assert.equal(data.meaning_groups.slice(22,27).flatMap(g=>g.members).length,21);
assert.equal(byWord("grinebiter").status,"kildekontrollert");assert.ok(byWord("grinebiter").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("surpomp").status,"kildekontrollert");assert.ok(byWord("surpomp").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("surmule").status,"kildekontrollert");assert.ok(byWord("surmule").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("sutrekopp").status,"kildekontrollert");assert.ok(byWord("sutrekopp").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("hissigpropp").status,"kildekontrollert");assert.ok(byWord("hissigpropp").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("stabeis").status,"kildekontrollert");assert.ok(byWord("stabeis").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("vriompeis").status,"kildekontrollert");assert.ok(byWord("vriompeis").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("bråkebøtte").status,"kildekontrollert");assert.ok(byWord("bråkebøtte").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("grobian").status,"kildekontrollert");assert.ok(byWord("grobian").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("tølper").status,"kildekontrollert");assert.ok(byWord("tølper").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("lømmel").status,"kildekontrollert");assert.ok(byWord("lømmel").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("lathans").status,"kildekontrollert");assert.ok(byWord("lathans").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("dovenpels").status,"kildekontrollert");assert.ok(byWord("dovenpels").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("latsabb").status,"kildekontrollert");assert.ok(byWord("latsabb").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("somlepave").status,"kildekontrollert");assert.ok(byWord("somlepave").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("kjeltring").status,"kildekontrollert");assert.ok(byWord("kjeltring").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("skurk").status,"kildekontrollert");assert.ok(byWord("skurk").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("slyngel").status,"kildekontrollert");assert.ok(byWord("slyngel").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("løgnhals").status,"kildekontrollert");assert.ok(byWord("løgnhals").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("bløffmaker").status,"kildekontrollert");assert.ok(byWord("bløffmaker").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("lurifaks").status,"kildekontrollert");assert.ok(byWord("lurifaks").lexical.word_classes.includes("substantiv"));
assert.equal(api.meaningGroups(data,byWord("grinebiter").id)[0].id,"grettenhet");
assert.equal(api.meaningGroups(data,byWord("hissigpropp").id)[0].id,"motstand_og_brak");
assert.equal(api.meaningGroups(data,byWord("grobian").id)[0].id,"uoppdragenhet");
assert.equal(api.meaningGroups(data,byWord("lathans").id)[0].id,"latskap_og_somling");
assert.equal(api.meaningGroups(data,byWord("kjeltring").id)[0].id,"svik_og_skoyerstreker");
assert.ok(byWord("surmule").sources[0].url.endsWith("/surmule_1"));
assert.equal(data.meaning_groups.find(g=>g.id==="latskap_og_somling").members.find(m=>m.entry_id===byWord("somlepave").id).relation_to_anchor,"nyanse");
assert.ok(data.meaning_groups.slice(22,27).every(g=>g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V10: karakterenes mangfold
assert.equal(data.meaning_groups.slice(27,32).length,5);
assert.equal(data.meaning_groups.slice(27,32).flatMap(g=>g.members).length,22);
assert.equal(byWord("flanør").status,"kildekontrollert");assert.ok(byWord("flanør").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("levemann").status,"kildekontrollert");assert.ok(byWord("levemann").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("svirebror").status,"kildekontrollert");assert.ok(byWord("svirebror").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("spradebasse").status,"kildekontrollert");assert.ok(byWord("spradebasse").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("bajas").status,"kildekontrollert");assert.ok(byWord("bajas").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("rabagast").status,"kildekontrollert");assert.ok(byWord("rabagast").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("rabulist").status,"kildekontrollert");assert.ok(byWord("rabulist").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("bøllefrø").status,"kildekontrollert");assert.ok(byWord("bøllefrø").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("laban").status,"kildekontrollert");assert.ok(byWord("laban").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("rakker").status,"kildekontrollert");assert.ok(byWord("rakker").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("hardhaus").status,"kildekontrollert");assert.ok(byWord("hardhaus").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("kujon").status,"kildekontrollert");assert.ok(byWord("kujon").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("svekling").status,"kildekontrollert");assert.ok(byWord("svekling").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("tøffelhelt").status,"kildekontrollert");assert.ok(byWord("tøffelhelt").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("mammadalt").status,"kildekontrollert");assert.ok(byWord("mammadalt").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("prygelknabe").status,"kildekontrollert");assert.ok(byWord("prygelknabe").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("ringrev").status,"kildekontrollert");assert.ok(byWord("ringrev").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("dilettant").status,"kildekontrollert");assert.ok(byWord("dilettant").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("undermåler").status,"kildekontrollert");assert.ok(byWord("undermåler").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("klossmajor").status,"kildekontrollert");assert.ok(byWord("klossmajor").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("sosekopp").status,"kildekontrollert");assert.ok(byWord("sosekopp").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("viktigper").status,"kildekontrollert");assert.ok(byWord("viktigper").lexical.word_classes.includes("substantiv"));
assert.equal(api.meaningGroups(data,byWord("flanør").id)[0].id,"livsnytere");
assert.equal(api.meaningGroups(data,byWord("bajas").id)[0].id,"uro_og_oppror");
assert.equal(api.meaningGroups(data,byWord("hardhaus").id)[0].id,"mot_og_robusthet");
assert.equal(api.meaningGroups(data,byWord("tøffelhelt").id)[0].id,"avhengighet_og_utsatthet");
assert.equal(api.meaningGroups(data,byWord("ringrev").id)[0].id,"erfaring_og_kompetanse");
assert.equal(byWord("ringrev").sources[0].url,"https://ordbokene.no/bm/48633");
assert.ok(["ringrev","rabagast","prygelknabe"].every(w=>byWord(w).lexical.etymology&&byWord(w).lexical.etymology_sources[0].supports==="etymology"));
assert.ok(data.meaning_groups.slice(27,32).every(g=>g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V11: sjeldne personkarakteristikker, homonymer og ordhistorie
assert.equal(data.meaning_groups.slice(32,37).length,5);
assert.equal(data.meaning_groups.slice(32,37).flatMap(g=>g.members).length,21);
assert.equal(byWord("dustemikkel").status,"kildekontrollert");assert.ok(byWord("dustemikkel").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("dåsemikkel").status,"kildekontrollert");assert.ok(byWord("dåsemikkel").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("noldus").status,"kildekontrollert");assert.ok(byWord("noldus").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("dumrian").status,"kildekontrollert");assert.ok(byWord("dumrian").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("pappskalle").status,"kildekontrollert");assert.ok(byWord("pappskalle").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("tomsing").status,"kildekontrollert");assert.ok(byWord("tomsing").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("slubbert").status,"kildekontrollert");assert.ok(byWord("slubbert").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("slabbedask").status,"kildekontrollert");assert.ok(byWord("slabbedask").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("slamp").status,"kildekontrollert");assert.ok(byWord("slamp").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("fillefrans").status,"kildekontrollert");assert.ok(byWord("fillefrans").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("lasaron").status,"kildekontrollert");assert.ok(byWord("lasaron").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("krapyl").status,"kildekontrollert");assert.ok(byWord("krapyl").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("kanalje").status,"kildekontrollert");assert.ok(byWord("kanalje").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("tusseladd").status,"kildekontrollert");assert.ok(byWord("tusseladd").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("snørrvalp").status,"kildekontrollert");assert.ok(byWord("snørrvalp").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("bondefanger").status,"kildekontrollert");assert.ok(byWord("bondefanger").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("juksemaker").status,"kildekontrollert");assert.ok(byWord("juksemaker").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("gjerrigknark").status,"kildekontrollert");assert.ok(byWord("gjerrigknark").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("plageånd").status,"kildekontrollert");assert.ok(byWord("plageånd").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("nysgjerrigper").status,"kildekontrollert");assert.ok(byWord("nysgjerrigper").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("drukkenbolt").status,"kildekontrollert");assert.ok(byWord("drukkenbolt").lexical.word_classes.includes("substantiv"));
assert.equal(api.meaningGroups(data,byWord("dustemikkel").id)[0].id,"tosker");
assert.equal(api.meaningGroups(data,byWord("slubbert").id)[0].id,"fillete_og_sleivete");
assert.equal(api.meaningGroups(data,byWord("krapyl").id)[0].id,"skjellsord_og_tiltale");
assert.equal(api.meaningGroups(data,byWord("bondefanger").id)[0].id,"uredelighet_og_penger");
assert.equal(api.meaningGroups(data,byWord("plageånd").id)[0].id,"plage_og_vaner");
assert.ok(byWord("fillefrans").sources[0].url.endsWith("/fillefrans_2"));
assert.ok(byWord("noldus").sources[0].url.endsWith("/noldus_1"));
assert.equal(byWord("flettstaur").status,"kandidat");
assert.ok(["dumrian","kanalje","slabbedask","lasaron","fillefrans","krapyl"].every(w=>byWord(w).lexical.etymology_sources[0].supports==="etymology"));
assert.ok(data.meaning_groups.slice(32,37).every(g=>g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V12: litterære adjektiver, betydningsnyanser og etymologi
assert.equal(data.meaning_groups.slice(37,43).length,6);
assert.equal(data.meaning_groups.slice(37,43).flatMap(g=>g.members).length,21);
assert.equal(byWord("forfjamset").status,"kildekontrollert");assert.ok(byWord("forfjamset").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("forfjamset").lexical.classification_status,"ordklasse_kildekontrollert");
assert.equal(byWord("betuttet").status,"kildekontrollert");assert.ok(byWord("betuttet").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("betuttet").lexical.classification_status,"ordklasse_kildekontrollert");
assert.equal(byWord("perpleks").status,"kildekontrollert");assert.ok(byWord("perpleks").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("perpleks").lexical.classification_status,"ordklasse_kildekontrollert");
assert.equal(byWord("forlegen").status,"kildekontrollert");assert.ok(byWord("forlegen").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("forlegen").lexical.classification_status,"ordklasse_kildekontrollert");
assert.equal(byWord("bornert").status,"kildekontrollert");assert.ok(byWord("bornert").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("bornert").lexical.classification_status,"ordklasse_kildekontrollert");
assert.equal(byWord("fordringsfull").status,"kildekontrollert");assert.ok(byWord("fordringsfull").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("fordringsfull").lexical.classification_status,"ordklasse_kildekontrollert");
assert.equal(byWord("servil").status,"kildekontrollert");assert.ok(byWord("servil").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("servil").lexical.classification_status,"ordklasse_kildekontrollert");
assert.equal(byWord("troskyldig").status,"kildekontrollert");assert.ok(byWord("troskyldig").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("troskyldig").lexical.classification_status,"ordklasse_kildekontrollert");
assert.equal(byWord("tendensiøs").status,"kildekontrollert");assert.ok(byWord("tendensiøs").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("tendensiøs").lexical.classification_status,"ordklasse_kildekontrollert");
assert.equal(byWord("uhildet").status,"kildekontrollert");assert.ok(byWord("uhildet").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("uhildet").lexical.classification_status,"ordklasse_kildekontrollert");
assert.equal(byWord("polemisk").status,"kildekontrollert");assert.ok(byWord("polemisk").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("polemisk").lexical.classification_status,"ordklasse_kildekontrollert");
assert.equal(byWord("inkoherent").status,"kildekontrollert");assert.ok(byWord("inkoherent").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("inkoherent").lexical.classification_status,"ordklasse_kildekontrollert");
assert.equal(byWord("prosaisk").status,"kildekontrollert");assert.ok(byWord("prosaisk").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("prosaisk").lexical.classification_status,"ordklasse_kildekontrollert");
assert.equal(byWord("didaktisk").status,"kildekontrollert");assert.ok(byWord("didaktisk").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("didaktisk").lexical.classification_status,"ordklasse_kildekontrollert");
assert.equal(byWord("poetologisk").status,"kildekontrollert");assert.ok(byWord("poetologisk").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("poetologisk").lexical.classification_status,"ordklasse_kildekontrollert");
assert.equal(byWord("uutsigelig").status,"kildekontrollert");assert.ok(byWord("uutsigelig").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("uutsigelig").lexical.classification_status,"ordklasse_kildekontrollert");
assert.equal(byWord("malmfull").status,"kildekontrollert");assert.ok(byWord("malmfull").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("malmfull").lexical.classification_status,"ordklasse_kildekontrollert");
assert.equal(byWord("andektig").status,"kildekontrollert");assert.ok(byWord("andektig").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("andektig").lexical.classification_status,"ordklasse_kildekontrollert");
assert.equal(byWord("stillfaren").status,"kildekontrollert");assert.ok(byWord("stillfaren").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("stillfaren").lexical.classification_status,"ordklasse_kildekontrollert");
assert.equal(byWord("munter").status,"kildekontrollert");assert.ok(byWord("munter").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("munter").lexical.classification_status,"ordklasse_kildekontrollert");
assert.equal(byWord("oppspilt").status,"kildekontrollert");assert.ok(byWord("oppspilt").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("oppspilt").lexical.classification_status,"ordklasse_kildekontrollert");
assert.equal(api.meaningGroups(data,byWord("forfjamset").id)[0].id,"forvirring");
assert.equal(api.meaningGroups(data,byWord("bornert").id)[0].id,"holdning_og_krav");
assert.equal(api.meaningGroups(data,byWord("tendensiøs").id)[0].id,"argumenterende_stil");
assert.equal(api.meaningGroups(data,byWord("prosaisk").id)[0].id,"litteraer_funksjon");
assert.equal(api.meaningGroups(data,byWord("uutsigelig").id)[0].id,"klang_og_uttrykk");
assert.equal(api.meaningGroups(data,byWord("stillfaren").id)[0].id,"fremtoning_og_aktivering");
assert.ok(["betuttet","perpleks","forlegen","bornert","servil","polemisk","didaktisk"].every(w=>byWord(w).lexical.etymology_sources[0].supports==="etymology"));
assert.equal(byWord("guttural").status,"kildekontrollert");
assert.ok(["somnolent","soporøs","stuporøs"].every(w=>byWord(w).status==="kildekontrollert"));
assert.ok(data.meaning_groups.slice(37,43).every(g=>g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V13: handlinger og bevegelser
assert.equal(data.meaning_groups.slice(43,48).length,5);
assert.equal(data.meaning_groups.slice(43,48).flatMap(g=>g.members).length,25);
assert.equal(byWord("spankulere").status,"kildekontrollert");assert.ok(byWord("spankulere").lexical.word_classes.includes("verb"));
assert.equal(byWord("buksere").status,"kildekontrollert");assert.ok(byWord("buksere").lexical.word_classes.includes("verb"));
assert.equal(byWord("eksersere").status,"kildekontrollert");assert.ok(byWord("eksersere").lexical.word_classes.includes("verb"));
assert.equal(byWord("gestikulere").status,"kildekontrollert");assert.ok(byWord("gestikulere").lexical.word_classes.includes("verb"));
assert.equal(byWord("lepje").status,"kildekontrollert");assert.ok(byWord("lepje").lexical.word_classes.includes("verb"));
assert.equal(byWord("agere").status,"kildekontrollert");assert.ok(byWord("agere").lexical.word_classes.includes("verb"));
assert.equal(byWord("gestalte").status,"kildekontrollert");assert.ok(byWord("gestalte").lexical.word_classes.includes("verb"));
assert.equal(byWord("inkarnere").status,"kildekontrollert");assert.ok(byWord("inkarnere").lexical.word_classes.includes("verb"));
assert.equal(byWord("forstille seg").status,"kildekontrollert");assert.ok(byWord("forstille seg").lexical.word_classes.includes("verb"));
assert.equal(byWord("dølge").status,"kildekontrollert");assert.ok(byWord("dølge").lexical.word_classes.includes("verb"));
assert.equal(byWord("forkludre").status,"kildekontrollert");assert.ok(byWord("forkludre").lexical.word_classes.includes("verb"));
assert.equal(byWord("forkvakle").status,"kildekontrollert");assert.ok(byWord("forkvakle").lexical.word_classes.includes("verb"));
assert.equal(byWord("stekke").status,"kildekontrollert");assert.ok(byWord("stekke").lexical.word_classes.includes("verb"));
assert.equal(byWord("besudle").status,"kildekontrollert");assert.ok(byWord("besudle").lexical.word_classes.includes("verb"));
assert.equal(byWord("lutre").status,"kildekontrollert");assert.ok(byWord("lutre").lexical.word_classes.includes("verb"));
assert.equal(byWord("akkedere").status,"kildekontrollert");assert.ok(byWord("akkedere").lexical.word_classes.includes("verb"));
assert.equal(byWord("målbære").status,"kildekontrollert");assert.ok(byWord("målbære").lexical.word_classes.includes("verb"));
assert.equal(byWord("misbillige").status,"kildekontrollert");assert.ok(byWord("misbillige").lexical.word_classes.includes("verb"));
assert.equal(byWord("raljere").status,"kildekontrollert");assert.ok(byWord("raljere").lexical.word_classes.includes("verb"));
assert.equal(byWord("uteske").status,"kildekontrollert");assert.ok(byWord("uteske").lexical.word_classes.includes("verb"));
assert.equal(byWord("usurpere").status,"kildekontrollert");assert.ok(byWord("usurpere").lexical.word_classes.includes("verb"));
assert.equal(byWord("prisgi").status,"kildekontrollert");assert.ok(byWord("prisgi").lexical.word_classes.includes("verb"));
assert.equal(byWord("fraternisere").status,"kildekontrollert");assert.ok(byWord("fraternisere").lexical.word_classes.includes("verb"));
assert.equal(byWord("erlegge").status,"kildekontrollert");assert.ok(byWord("erlegge").lexical.word_classes.includes("verb"));
assert.equal(byWord("traktere").status,"kildekontrollert");assert.ok(byWord("traktere").lexical.word_classes.includes("verb"));
assert.ok(data.meaning_groups.find(g=>g.id==="bevegelse"));
assert.ok(data.meaning_groups.find(g=>g.id==="rolle_og_skinn"));
assert.ok(data.meaning_groups.find(g=>g.id==="skade_og_renselse"));
assert.ok(data.meaning_groups.find(g=>g.id==="ordhandlinger"));
assert.ok(data.meaning_groups.find(g=>g.id==="makt_og_samhandling"));
assert.ok(["eksersere","gestikulere","agere","gestalte","inkarnere","dølge","lutre","raljere","uteske","usurpere","prisgi","fraternisere","traktere"].every(w=>byWord(w).lexical.etymology_sources[0].supports==="etymology"));
assert.ok(byWord("forstille seg").sources[0].url.endsWith("/forstille"));
assert.equal(byWord("shanghaie").status,"kildekontrollert");
assert.ok(data.meaning_groups.slice(43,48).every(g=>g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V14: stemninger og sanseinntrykk
assert.equal(data.meaning_groups.slice(48,54).length,6);
assert.equal(data.meaning_groups.slice(48,54).flatMap(g=>g.members).length,25);
assert.equal(byWord("elegisk").status,"kildekontrollert");assert.ok(byWord("elegisk").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("eufori").status,"kildekontrollert");assert.ok(byWord("eufori").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("lise").status,"kildekontrollert");assert.ok(byWord("lise").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("ruelse").status,"kildekontrollert");assert.ok(byWord("ruelse").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("fælen").status,"kildekontrollert");assert.ok(byWord("fælen").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("gretten").status,"kildekontrollert");assert.ok(byWord("gretten").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("innett").status,"kildekontrollert");assert.ok(byWord("innett").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("gremmes").status,"kildekontrollert");assert.ok(byWord("gremmes").lexical.word_classes.includes("verb"));
assert.equal(byWord("vemmelig").status,"kildekontrollert");assert.ok(byWord("vemmelig").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("korngul").status,"kildekontrollert");assert.ok(byWord("korngul").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("okergul").status,"kildekontrollert");assert.ok(byWord("okergul").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("gyllenbrun").status,"kildekontrollert");assert.ok(byWord("gyllenbrun").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("stålblå").status,"kildekontrollert");assert.ok(byWord("stålblå").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("lasurstein").status,"kildekontrollert");assert.ok(byWord("lasurstein").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("hildring").status,"kildekontrollert");assert.ok(byWord("hildring").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("himmelbryn").status,"kildekontrollert");assert.ok(byWord("himmelbryn").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("glenne").status,"kildekontrollert");assert.ok(byWord("glenne").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("smul").status,"kildekontrollert");assert.ok(byWord("smul").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("patina").status,"kildekontrollert");assert.ok(byWord("patina").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("fasett").status,"kildekontrollert");assert.ok(byWord("fasett").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("mangefasettert").status,"kildekontrollert");assert.ok(byWord("mangefasettert").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("amorf").status,"kildekontrollert");assert.ok(byWord("amorf").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("arie").status,"kildekontrollert");assert.ok(byWord("arie").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("serenade").status,"kildekontrollert");assert.ok(byWord("serenade").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("svanesang").status,"kildekontrollert");assert.ok(byWord("svanesang").lexical.word_classes.includes("substantiv"));
assert.ok(["elegisk","eufori","lise","ruelse","fælen","gretten","innett","gremmes","patina","fasett","amorf","arie","serenade","svanesang"].every(w=>byWord(w).lexical.etymology_sources[0].supports==="etymology"));
assert.equal(byWord("snurt").status,"kildekontrollert");assert.equal(byWord("fata morgana").status,"kildekontrollert");
assert.ok(data.meaning_groups.slice(48,54).every(g=>g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V15: tanker og erkjennelse
assert.equal(data.meaning_groups.slice(54,59).length,5);
assert.equal(data.meaning_groups.slice(54,59).flatMap(g=>g.members).length,25);
assert.equal(byWord("plausibel").status,"kildekontrollert");assert.ok(byWord("plausibel").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("tilforlatelig").status,"kildekontrollert");assert.ok(byWord("tilforlatelig").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("uomtvistelig").status,"kildekontrollert");assert.ok(byWord("uomtvistelig").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("vitterlig").status,"kildekontrollert");assert.ok(byWord("vitterlig").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("klokkertro").status,"kildekontrollert");assert.ok(byWord("klokkertro").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("kullsviertro").status,"kildekontrollert");assert.ok(byWord("kullsviertro").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("kognitiv dissonans").status,"kildekontrollert");assert.ok(byWord("kognitiv dissonans").lexical.word_classes.includes("uttrykk"));
assert.equal(byWord("besnærende").status,"kildekontrollert");assert.ok(byWord("besnærende").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("forblending").status,"kildekontrollert");assert.ok(byWord("forblending").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("galimatias").status,"kildekontrollert");assert.ok(byWord("galimatias").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("visvas").status,"kildekontrollert");assert.ok(byWord("visvas").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("vrøvl").status,"kildekontrollert");assert.ok(byWord("vrøvl").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("vås").status,"kildekontrollert");assert.ok(byWord("vås").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("sludder").status,"kildekontrollert");assert.ok(byWord("sludder").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("snikksnakk").status,"kildekontrollert");assert.ok(byWord("snikksnakk").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("tøv").status,"kildekontrollert");assert.ok(byWord("tøv").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("vidd").status,"kildekontrollert");assert.ok(byWord("vidd").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("fyndig").status,"kildekontrollert");assert.ok(byWord("fyndig").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("finurlig").status,"kildekontrollert");assert.ok(byWord("finurlig").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("snedig").status,"kildekontrollert");assert.ok(byWord("snedig").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("fiffig").status,"kildekontrollert");assert.ok(byWord("fiffig").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("interpretasjon").status,"kildekontrollert");assert.ok(byWord("interpretasjon").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("dechiffrere").status,"kildekontrollert");assert.ok(byWord("dechiffrere").lexical.word_classes.includes("verb"));
assert.equal(byWord("eklektiker").status,"kildekontrollert");assert.ok(byWord("eklektiker").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("overlegning").status,"kildekontrollert");assert.ok(byWord("overlegning").lexical.word_classes.includes("substantiv"));
assert.ok(["plausibel","tilforlatelig","vitterlig","klokkertro","galimatias","visvas","vrøvl","snikksnakk","vidd","fiffig","interpretasjon","dechiffrere","eklektiker"].every(w=>byWord(w).lexical.etymology_sources[0].supports==="etymology"));
assert.equal(byWord("kognitiv dissonans").sources[0].url,"https://snl.no/kognitiv_dissonans");
assert.equal(byWord("hildet").status,"kildekontrollert");
assert.ok(data.meaning_groups.slice(54,59).every(g=>g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V16: menneskelige relasjoner
assert.equal(data.meaning_groups.slice(59,64).length,5);
assert.equal(data.meaning_groups.slice(59,64).flatMap(g=>g.members).length,25);
assert.equal(byWord("beleven").status,"kildekontrollert");assert.ok(byWord("beleven").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("jovial").status,"kildekontrollert");assert.ok(byWord("jovial").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("godlynt").status,"kildekontrollert");assert.ok(byWord("godlynt").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("forbindtlig").status,"kildekontrollert");assert.ok(byWord("forbindtlig").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("passiar").status,"kildekontrollert");assert.ok(byWord("passiar").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("kutyme").status,"kildekontrollert");assert.ok(byWord("kutyme").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("dekorum").status,"kildekontrollert");assert.ok(byWord("dekorum").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("bluferdig").status,"kildekontrollert");assert.ok(byWord("bluferdig").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("flause").status,"kildekontrollert");assert.ok(byWord("flause").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("nesevis").status,"kildekontrollert");assert.ok(byWord("nesevis").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("kurtisere").status,"kildekontrollert");assert.ok(byWord("kurtisere").lexical.word_classes.includes("verb"));
assert.equal(byWord("koketteri").status,"kildekontrollert");assert.ok(byWord("koketteri").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("liaison").status,"kildekontrollert");assert.ok(byWord("liaison").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("kavalér").status,"kildekontrollert");assert.ok(byWord("kavalér").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("hopehav").status,"kildekontrollert");assert.ok(byWord("hopehav").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("koteri").status,"kildekontrollert");assert.ok(byWord("koteri").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("munnhuggeri").status,"kildekontrollert");assert.ok(byWord("munnhuggeri").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("klammeri").status,"kildekontrollert");assert.ok(byWord("klammeri").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("håndgemeng").status,"kildekontrollert");assert.ok(byWord("håndgemeng").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("krakilsk").status,"kildekontrollert");assert.ok(byWord("krakilsk").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("perfiditet").status,"kildekontrollert");assert.ok(byWord("perfiditet").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("skinnhellig").status,"kildekontrollert");assert.ok(byWord("skinnhellig").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("innful").status,"kildekontrollert");assert.ok(byWord("innful").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("sjofel").status,"kildekontrollert");assert.ok(byWord("sjofel").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("nederdrektig").status,"kildekontrollert");assert.ok(byWord("nederdrektig").lexical.word_classes.includes("adjektiv"));
assert.ok(["beleven","jovial","godlynt","forbindtlig","passiar","kutyme","dekorum","flause","nesevis","kurtisere","koketteri","liaison","kavalér","hopehav","koteri","klammeri","håndgemeng","krakilsk","skinnhellig","sjofel","nederdrektig"].every(w=>byWord(w).lexical.etymology_sources[0].supports==="etymology"));
assert.equal(byWord("kavalér").sources[0].url,"https://naob.no/ordbok/kavaler");
assert.equal(byWord("forbindlighet").status,"kildekontrollert");
assert.ok(data.meaning_groups.slice(59,64).every(g=>g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V17: samfunn, makt og ideologi
assert.equal(data.meaning_groups.slice(64,70).length,6);
assert.equal(data.meaning_groups.slice(64,70).flatMap(g=>g.members).length,25);
assert.equal(byWord("demagog").status,"kildekontrollert");assert.ok(byWord("demagog").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("oppvigler").status,"kildekontrollert");assert.ok(byWord("oppvigler").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("håndlanger").status,"kildekontrollert");assert.ok(byWord("håndlanger").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("emissær").status,"kildekontrollert");assert.ok(byWord("emissær").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("vasall").status,"kildekontrollert");assert.ok(byWord("vasall").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("kjetter").status,"kildekontrollert");assert.ok(byWord("kjetter").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("kjetteri").status,"kildekontrollert");assert.ok(byWord("kjetteri").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("avlat").status,"kildekontrollert");assert.ok(byWord("avlat").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("autodafé").status,"kildekontrollert");assert.ok(byWord("autodafé").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("pogrom").status,"kildekontrollert");assert.ok(byWord("pogrom").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("parveny").status,"kildekontrollert");assert.ok(byWord("parveny").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("notabel").status,"kildekontrollert");assert.ok(byWord("notabel").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("notabilitet").status,"kildekontrollert");assert.ok(byWord("notabilitet").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("filister").status,"kildekontrollert");assert.ok(byWord("filister").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("konsesjon").status,"kildekontrollert");assert.ok(byWord("konsesjon").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("mulkt").status,"kildekontrollert");assert.ok(byWord("mulkt").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("injurie").status,"kildekontrollert");assert.ok(byWord("injurie").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("pauperisme").status,"kildekontrollert");assert.ok(byWord("pauperisme").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("almisse").status,"kildekontrollert");assert.ok(byWord("almisse").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("fallitt").status,"kildekontrollert");assert.ok(byWord("fallitt").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("bankerott").status,"kildekontrollert");assert.ok(byWord("bankerott").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("utopi").status,"kildekontrollert");assert.ok(byWord("utopi").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("dystopi").status,"kildekontrollert");assert.ok(byWord("dystopi").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("assimilasjon").status,"kildekontrollert");assert.ok(byWord("assimilasjon").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("misogyni").status,"kildekontrollert");assert.ok(byWord("misogyni").lexical.word_classes.includes("substantiv"));
assert.ok(["demagog","oppvigler","håndlanger","kjetter","autodafé","pogrom","notabilitet","mulkt","almisse","utopi","dystopi","assimilasjon","misogyni"].every(w=>byWord(w).lexical.etymology_sources[0].supports==="etymology"));
assert.equal(api.meaningGroups(data,byWord("dystopi").id)[0].members.find(m=>m.entry_id===byWord("dystopi").id).relation_to_anchor,"kontrast");
assert.equal(byWord("bankerott").sources[0].url,"https://naob.no/ordbok/bankerott_1");
assert.ok(data.meaning_groups.slice(64,70).every(g=>g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V18: kunstens språk
assert.equal(data.meaning_groups.slice(70,75).length,5);
assert.equal(data.meaning_groups.slice(70,75).flatMap(g=>g.members).length,25);
assert.equal(byWord("relieff").status,"kildekontrollert");assert.ok(byWord("relieff").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("basrelieff").status,"kildekontrollert");assert.ok(byWord("basrelieff").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("hautrelieff").status,"kildekontrollert");assert.ok(byWord("hautrelieff").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("torso").status,"kildekontrollert");assert.ok(byWord("torso").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("ornament").status,"kildekontrollert");assert.ok(byWord("ornament").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("siselere").status,"kildekontrollert");assert.ok(byWord("siselere").lexical.word_classes.includes("verb"));
assert.equal(byWord("patinere").status,"kildekontrollert");assert.ok(byWord("patinere").lexical.word_classes.includes("verb"));
assert.equal(byWord("sjablong").status,"kildekontrollert");assert.ok(byWord("sjablong").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("vignett").status,"kildekontrollert");assert.ok(byWord("vignett").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("gobelin").status,"kildekontrollert");assert.ok(byWord("gobelin").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("batikk").status,"kildekontrollert");assert.ok(byWord("batikk").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("damask").status,"kildekontrollert");assert.ok(byWord("damask").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("staffasje").status,"kildekontrollert");assert.ok(byWord("staffasje").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("kontrafeier").status,"kildekontrollert");assert.ok(byWord("kontrafeier").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("panorama").status,"kildekontrollert");assert.ok(byWord("panorama").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("nimbus").status,"kildekontrollert");assert.ok(byWord("nimbus").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("trompe l'oeil").status,"kildekontrollert");assert.ok(byWord("trompe l'oeil").lexical.word_classes.includes("uttrykk"));
assert.equal(byWord("jugend").status,"kildekontrollert");assert.ok(byWord("jugend").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("muse").status,"kildekontrollert");assert.ok(byWord("muse").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("tablå").status,"kildekontrollert");assert.ok(byWord("tablå").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("tableau vivant").status,"kildekontrollert");assert.ok(byWord("tableau vivant").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("pavane").status,"kildekontrollert");assert.ok(byWord("pavane").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("vaudeville").status,"kildekontrollert");assert.ok(byWord("vaudeville").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("bravurnummer").status,"kildekontrollert");assert.ok(byWord("bravurnummer").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("kakofoni").status,"kildekontrollert");assert.ok(byWord("kakofoni").lexical.word_classes.includes("substantiv"));
assert.ok(["relieff","basrelieff","hautrelieff","torso","ornament","siselere","patinere","sjablong","vignett","gobelin","batikk","damask","staffasje","kontrafeier","nimbus","trompe l'oeil","jugend","muse","tablå","tableau vivant","pavane","kakofoni"].every(w=>byWord(w).lexical.etymology_sources[0].supports==="etymology"));
assert.equal(byWord("muse").sources[0].url,"https://naob.no/ordbok/muse_1");
assert.equal(byWord("tablå").lexical.word_classes[0],"substantiv");
assert.equal(byWord("illusjonsmaling").status,"kildekontrollert");assert.equal(byWord("da capo").status,"kildekontrollert");
assert.ok(data.meaning_groups.slice(70,75).every(g=>g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V19: arkitektur og byggeskikk
assert.equal(data.meaning_groups.slice(75,80).length,5);
assert.equal(data.meaning_groups.slice(75,80).flatMap(g=>g.members).length,25);
assert.equal(byWord("alkove").status,"kildekontrollert");assert.ok(byWord("alkove").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("entresol").status,"kildekontrollert");assert.ok(byWord("entresol").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("gemakk").status,"kildekontrollert");assert.ok(byWord("gemakk").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("trappehus").status,"kildekontrollert");assert.ok(byWord("trappehus").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("gjestgiveri").status,"kildekontrollert");assert.ok(byWord("gjestgiveri").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("patio").status,"kildekontrollert");assert.ok(byWord("patio").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("borggård").status,"kildekontrollert");assert.ok(byWord("borggård").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("peristyl").status,"kildekontrollert");assert.ok(byWord("peristyl").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("kolonnade").status,"kildekontrollert");assert.ok(byWord("kolonnade").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("søylegang").status,"kildekontrollert");assert.ok(byWord("søylegang").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("pergola").status,"kildekontrollert");assert.ok(byWord("pergola").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("balustrade").status,"kildekontrollert");assert.ok(byWord("balustrade").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("gavl").status,"kildekontrollert");assert.ok(byWord("gavl").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("møne").status,"kildekontrollert");assert.ok(byWord("møne").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("gesims").status,"kildekontrollert");assert.ok(byWord("gesims").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("vindski").status,"kildekontrollert");assert.ok(byWord("vindski").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("shingel").status,"kildekontrollert");assert.ok(byWord("shingel").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("adobe").status,"kildekontrollert");assert.ok(byWord("adobe").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("baldakin").status,"kildekontrollert");assert.ok(byWord("baldakin").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("armatur").status,"kildekontrollert");assert.ok(byWord("armatur").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("kamin").status,"kildekontrollert");assert.ok(byWord("kamin").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("kanapé").status,"kildekontrollert");assert.ok(byWord("kanapé").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("sjalusi").status,"kildekontrollert");assert.ok(byWord("sjalusi").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("rullesjalusi").status,"kildekontrollert");assert.ok(byWord("rullesjalusi").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("sjalusipult").status,"kildekontrollert");assert.ok(byWord("sjalusipult").lexical.word_classes.includes("substantiv"));
assert.ok(["alkove","entresol","gemakk","patio","peristyl","kolonnade","pergola","balustrade","gavl","møne","gesims","shingel","adobe","baldakin","armatur","kamin","kanapé","sjalusi"].every(w=>byWord(w).lexical.etymology_sources[0].supports==="etymology"));
assert.equal(byWord("sjalusi").sources[0].url,"https://naob.no/ordbok/sjalusi_2");
assert.equal(byWord("møne").sources[0].url,"https://ordbokene.no/bm/39841");
assert.equal(byWord("vindski").sources[0].url,"https://ordbokene.no/bm/68458");
assert.ok(data.meaning_groups.slice(75,80).every(g=>g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V20: natur og landskap
assert.equal(data.meaning_groups.slice(80,85).length,5);
assert.equal(data.meaning_groups.slice(80,85).flatMap(g=>g.members).length,25);
assert.equal(byWord("topografi").status,"kildekontrollert");assert.ok(byWord("topografi").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("landtunge").status,"kildekontrollert");assert.ok(byWord("landtunge").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("morene").status,"kildekontrollert");assert.ok(byWord("morene").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("morenerygg").status,"kildekontrollert");assert.ok(byWord("morenerygg").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("skar").status,"kildekontrollert");assert.ok(byWord("skar").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("ur").status,"kildekontrollert");assert.ok(byWord("ur").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("vang").status,"kildekontrollert");assert.ok(byWord("vang").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("kaskade").status,"kildekontrollert");assert.ok(byWord("kaskade").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("malstrøm").status,"kildekontrollert");assert.ok(byWord("malstrøm").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("springvann").status,"kildekontrollert");assert.ok(byWord("springvann").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("lummert").status,"kildekontrollert");assert.ok(byWord("lummert").lexical.word_classes.includes("adjektiv"));
assert.equal(byWord("senit").status,"kildekontrollert");assert.ok(byWord("senit").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("nadir").status,"kildekontrollert");assert.ok(byWord("nadir").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("rundskue").status,"kildekontrollert");assert.ok(byWord("rundskue").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("fata morgana").status,"kildekontrollert");assert.ok(byWord("fata morgana").lexical.word_classes.includes("uttrykk"));
assert.equal(byWord("hind").status,"kildekontrollert");assert.ok(byWord("hind").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("krøtter").status,"kildekontrollert");assert.ok(byWord("krøtter").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("angorakatt").status,"kildekontrollert");assert.ok(byWord("angorakatt").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("boa").status,"kildekontrollert");assert.ok(byWord("boa").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("bles").status,"kildekontrollert");assert.ok(byWord("bles").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("krekling").status,"kildekontrollert");assert.ok(byWord("krekling").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("ibenholt").status,"kildekontrollert");assert.ok(byWord("ibenholt").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("kapoktre").status,"kildekontrollert");assert.ok(byWord("kapoktre").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("paddehatt").status,"kildekontrollert");assert.ok(byWord("paddehatt").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("vindfall").status,"kildekontrollert");assert.ok(byWord("vindfall").lexical.word_classes.includes("substantiv"));
assert.ok(["morene","skar","ur","vang","kaskade","malstrøm","lummert","senit","nadir","fata morgana","hind","krøtter","boa","bles","krekling","ibenholt","paddehatt"].every(w=>byWord(w).lexical.etymology_sources[0].supports==="etymology"));
assert.equal(byWord("ur").sources[0].url,"https://naob.no/ordbok/ur_3");
assert.equal(byWord("skar").sources[0].url,"https://naob.no/ordbok/skar_1");
assert.equal(byWord("springvann").sources[0].url,"https://naob.no/ordbok/springvann_1");
assert.equal(byWord("fata morgana").sources[0].url,"https://snl.no/fatamorgana");
assert.ok(data.meaning_groups.slice(80,85).every(g=>g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V21: fremmedord og låneord
assert.equal(data.meaning_groups.slice(85,91).length,6);
assert.equal(data.meaning_groups.slice(85,91).flatMap(g=>g.members).length,25);
assert.equal(byWord("ad notam").status,"kildekontrollert");assert.ok(byWord("ad notam").lexical.word_classes.includes("adverb"));assert.equal(byWord("ad notam").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("sic").status,"kildekontrollert");assert.ok(byWord("sic").lexical.word_classes.includes("adverb"));assert.equal(byWord("sic").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("apropos").status,"kildekontrollert");assert.ok(byWord("apropos").lexical.word_classes.includes("substantiv"));assert.equal(byWord("apropos").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("touché").status,"kildekontrollert");assert.ok(byWord("touché").lexical.word_classes.includes("interjeksjon"));assert.equal(byWord("touché").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("de facto").status,"kildekontrollert");assert.ok(byWord("de facto").lexical.word_classes.includes("adverb"));assert.equal(byWord("de facto").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("frappere").status,"kildekontrollert");assert.ok(byWord("frappere").lexical.word_classes.includes("verb"));assert.equal(byWord("frappere").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("omsonst").status,"kildekontrollert");assert.ok(byWord("omsonst").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("omsonst").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("ad undas").status,"kildekontrollert");assert.ok(byWord("ad undas").lexical.word_classes.includes("adverb"));assert.equal(byWord("ad undas").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("con amore").status,"kildekontrollert");assert.ok(byWord("con amore").lexical.word_classes.includes("adverb"));assert.equal(byWord("con amore").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("degenerere").status,"kildekontrollert");assert.ok(byWord("degenerere").lexical.word_classes.includes("verb"));assert.equal(byWord("degenerere").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("kompromittere").status,"kildekontrollert");assert.ok(byWord("kompromittere").lexical.word_classes.includes("verb"));assert.equal(byWord("kompromittere").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("feinschmecker").status,"kildekontrollert");assert.ok(byWord("feinschmecker").lexical.word_classes.includes("substantiv"));assert.equal(byWord("feinschmecker").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("monden").status,"kildekontrollert");assert.ok(byWord("monden").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("monden").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("frivol").status,"kildekontrollert");assert.ok(byWord("frivol").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("frivol").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("frivolitet").status,"kildekontrollert");assert.ok(byWord("frivolitet").lexical.word_classes.includes("substantiv"));assert.equal(byWord("frivolitet").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("obskøn").status,"kildekontrollert");assert.ok(byWord("obskøn").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("obskøn").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("sporadisk").status,"kildekontrollert");assert.ok(byWord("sporadisk").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("sporadisk").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("frekventere").status,"kildekontrollert");assert.ok(byWord("frekventere").lexical.word_classes.includes("verb"));assert.equal(byWord("frekventere").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("alternere").status,"kildekontrollert");assert.ok(byWord("alternere").lexical.word_classes.includes("verb"));assert.equal(byWord("alternere").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("suksessiv").status,"kildekontrollert");assert.ok(byWord("suksessiv").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("suksessiv").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("rudimentær").status,"kildekontrollert");assert.ok(byWord("rudimentær").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("rudimentær").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("infantil").status,"kildekontrollert");assert.ok(byWord("infantil").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("infantil").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("inert").status,"kildekontrollert");assert.ok(byWord("inert").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("inert").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("pekuniær").status,"kildekontrollert");assert.ok(byWord("pekuniær").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("pekuniær").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("poste restante").status,"kildekontrollert");assert.ok(byWord("poste restante").lexical.word_classes.includes("adverb"));assert.equal(byWord("poste restante").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("apropos").sources[0].url,"https://naob.no/ordbok/apropos_1");
assert.equal(byWord("kurant").status,"kildekontrollert");
assert.ok(["modus vivendi","summa summarum"].every(w=>byWord(w).status==="kildekontrollert"));
assert.ok(data.meaning_groups.slice(85,91).every(g=>g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V22: historiske ord og begreper
assert.equal(data.meaning_groups.slice(91,97).length,6);
assert.equal(data.meaning_groups.slice(91,97).flatMap(g=>g.members).length,25);
assert.equal(byWord("annal").status,"kildekontrollert");assert.ok(byWord("annal").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("forlene").status,"kildekontrollert");assert.ok(byWord("forlene").lexical.word_classes.includes("verb"));
assert.equal(byWord("vicomte").status,"kildekontrollert");assert.ok(byWord("vicomte").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("gemalen").status,"kildekontrollert");assert.ok(byWord("gemalen").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("konstabel").status,"kildekontrollert");assert.ok(byWord("konstabel").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("kvartermester").status,"kildekontrollert");assert.ok(byWord("kvartermester").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("fylking").status,"kildekontrollert");assert.ok(byWord("fylking").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("batalje").status,"kildekontrollert");assert.ok(byWord("batalje").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("faneflukt").status,"kildekontrollert");assert.ok(byWord("faneflukt").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("harnisk").status,"kildekontrollert");assert.ok(byWord("harnisk").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("bandolær").status,"kildekontrollert");assert.ok(byWord("bandolær").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("utfallsport").status,"kildekontrollert");assert.ok(byWord("utfallsport").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("karjol").status,"kildekontrollert");assert.ok(byWord("karjol").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("jekteskipper").status,"kildekontrollert");assert.ok(byWord("jekteskipper").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("drosjebil").status,"kildekontrollert");assert.ok(byWord("drosjebil").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("kolonial").status,"kildekontrollert");assert.ok(byWord("kolonial").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("manufakturforretning").status,"kildekontrollert");assert.ok(byWord("manufakturforretning").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("hestehandel").status,"kildekontrollert");assert.ok(byWord("hestehandel").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("disponent").status,"kildekontrollert");assert.ok(byWord("disponent").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("gasje").status,"kildekontrollert");assert.ok(byWord("gasje").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("husholderske").status,"kildekontrollert");assert.ok(byWord("husholderske").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("bestyrerinne").status,"kildekontrollert");assert.ok(byWord("bestyrerinne").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("hustru").status,"kildekontrollert");assert.ok(byWord("hustru").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("matrone").status,"kildekontrollert");assert.ok(byWord("matrone").lexical.word_classes.includes("substantiv"));
assert.equal(byWord("fruentimmer").status,"kildekontrollert");assert.ok(byWord("fruentimmer").lexical.word_classes.includes("substantiv"));
assert.ok(["annal","forlene","vicomte","gemalen","konstabel","kvartermester","fylking","batalje","faneflukt","harnisk","bandolær","karjol","kolonial","disponent","gasje","husholderske","bestyrerinne","hustru","matrone","fruentimmer"].every(w=>byWord(w).lexical.etymology_sources[0].supports==="etymology"));
assert.equal(byWord("kolonial").sources[0].url,"https://naob.no/ordbok/kolonial_1");
assert.equal(byWord("gemalen").sources[0].url,"https://naob.no/ordbok/gemal");
assert.equal(byWord("autovogn").status,"kildekontrollert");assert.equal(byWord("herrekvipering").status,"kildekontrollert");
assert.ok(data.meaning_groups.slice(91,97).every(g=>g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V23: litterært og poetisk språk
assert.equal(data.meaning_groups.slice(97,102).length,5);
assert.equal(data.meaning_groups.slice(97,102).flatMap(g=>g.members).length,25);
assert.equal(byWord("aften").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("aften").lexical.word_classes),["substantiv"]);assert.equal(byWord("aften").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("efemerisk").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("efemerisk").lexical.word_classes),["adjektiv"]);assert.equal(byWord("efemerisk").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("endelikt").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("endelikt").lexical.word_classes),["substantiv"]);assert.equal(byWord("endelikt").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("reminisens").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("reminisens").lexical.word_classes),["substantiv"]);assert.equal(byWord("reminisens").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("uvegerlig").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("uvegerlig").lexical.word_classes),["adjektiv","adverb"]);assert.equal(byWord("uvegerlig").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("enstonig").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("enstonig").lexical.word_classes),["adjektiv"]);assert.equal(byWord("enstonig").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("brusten").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("brusten").lexical.word_classes),["adjektiv"]);assert.equal(byWord("brusten").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("kakofonisk").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("kakofonisk").lexical.word_classes),["adjektiv"]);assert.equal(byWord("kakofonisk").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("monolog").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("monolog").lexical.word_classes),["substantiv"]);assert.equal(byWord("monolog").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("reiterasjon").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("reiterasjon").lexical.word_classes),["substantiv"]);assert.equal(byWord("reiterasjon").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("fortærende").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("fortærende").lexical.word_classes),["adjektiv"]);assert.equal(byWord("fortærende").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("smekte").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("smekte").lexical.word_classes),["verb"]);assert.equal(byWord("smekte").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("kummerlig").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("kummerlig").lexical.word_classes),["adjektiv"]);assert.equal(byWord("kummerlig").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("nennsom").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("nennsom").lexical.word_classes),["adjektiv"]);assert.equal(byWord("nennsom").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("luguber").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("luguber").lexical.word_classes),["adjektiv"]);assert.equal(byWord("luguber").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("elyseisk").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("elyseisk").lexical.word_classes),["adjektiv"]);assert.equal(byWord("elyseisk").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("sagnomsust").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("sagnomsust").lexical.word_classes),["adjektiv"]);assert.equal(byWord("sagnomsust").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("vidunderlig").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("vidunderlig").lexical.word_classes),["adjektiv"]);assert.equal(byWord("vidunderlig").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("omen").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("omen").lexical.word_classes),["substantiv"]);assert.equal(byWord("omen").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("faun").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("faun").lexical.word_classes),["substantiv"]);assert.equal(byWord("faun").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("furie").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("furie").lexical.word_classes),["substantiv"]);assert.equal(byWord("furie").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("dog").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("dog").lexical.word_classes),["adverb"]);assert.equal(byWord("dog").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("aldeles").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("aldeles").lexical.word_classes),["adverb"]);assert.equal(byWord("aldeles").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("ymte").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("ymte").lexical.word_classes),["verb"]);assert.equal(byWord("ymte").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("uanselig").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("uanselig").lexical.word_classes),["adjektiv"]);assert.equal(byWord("uanselig").lexical.etymology_sources[0].supports,"etymology");
assert.ok(["fjetret","fyrrig","guttural"].every(w=>byWord(w).status==="kildekontrollert"));
assert.equal(byWord("nyss").status,"kildekontrollert");
assert.ok(data.meaning_groups.slice(97,102).every(g=>g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V24: supplerende betydningsnyanser
assert.equal(data.meaning_groups.slice(102,107).length,5);
assert.equal(data.meaning_groups.slice(102,107).flatMap(g=>g.members).length,25);
assert.equal(byWord("adstadig").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("adstadig").lexical.word_classes),["adjektiv"]);assert.equal(byWord("adstadig").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("sedat").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("sedat").lexical.word_classes),["adjektiv"]);assert.equal(byWord("sedat").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("bramfri").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("bramfri").lexical.word_classes),["adjektiv"]);assert.equal(byWord("bramfri").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("duknakket").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("duknakket").lexical.word_classes),["adjektiv"]);assert.equal(byWord("duknakket").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("fremmelig").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("fremmelig").lexical.word_classes),["adjektiv"]);assert.equal(byWord("fremmelig").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("durkdreven").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("durkdreven").lexical.word_classes),["adjektiv"]);assert.equal(byWord("durkdreven").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("nidkjær").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("nidkjær").lexical.word_classes),["adjektiv"]);assert.equal(byWord("nidkjær").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("nitid").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("nitid").lexical.word_classes),["adjektiv"]);assert.equal(byWord("nitid").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("lemfeldig").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("lemfeldig").lexical.word_classes),["adjektiv"]);assert.equal(byWord("lemfeldig").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("sendrektig").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("sendrektig").lexical.word_classes),["adjektiv"]);assert.equal(byWord("sendrektig").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("forrykt").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("forrykt").lexical.word_classes),["adjektiv"]);assert.equal(byWord("forrykt").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("forsmedelig").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("forsmedelig").lexical.word_classes),["adjektiv"]);assert.equal(byWord("forsmedelig").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("formastelig").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("formastelig").lexical.word_classes),["adjektiv"]);assert.equal(byWord("formastelig").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("forvorpen").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("forvorpen").lexical.word_classes),["adjektiv"]);assert.equal(byWord("forvorpen").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("ublu").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("ublu").lexical.word_classes),["adjektiv"]);assert.equal(byWord("ublu").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("ufordragelig").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("ufordragelig").lexical.word_classes),["adjektiv","adverb"]);assert.equal(byWord("ufordragelig").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("fåfengt").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("fåfengt").lexical.word_classes),["adjektiv"]);assert.equal(byWord("fåfengt").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("fånyttes").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("fånyttes").lexical.word_classes),["adjektiv"]);assert.equal(byWord("fånyttes").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("ørkesløs").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("ørkesløs").lexical.word_classes),["adjektiv"]);assert.equal(byWord("ørkesløs").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("ueffen").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("ueffen").lexical.word_classes),["adjektiv"]);assert.equal(byWord("ueffen").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("bardus").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("bardus").lexical.word_classes),["adverb"]);assert.equal(byWord("bardus").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("fluksens").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("fluksens").lexical.word_classes),["adverb"]);assert.equal(byWord("fluksens").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("sporenstreks").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("sporenstreks").lexical.word_classes),["adverb"]);assert.equal(byWord("sporenstreks").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("kvie seg").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("kvie seg").lexical.word_classes),["verb"]);assert.equal(byWord("kvie seg").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("overlegge").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("overlegge").lexical.word_classes),["verb"]);assert.equal(byWord("overlegge").lexical.etymology_sources[0].supports,"etymology");
assert.equal(byWord("kvie seg").sources[0].url,"https://naob.no/ordbok/kvie");
assert.match(byWord("lemfeldig").meaning,/skånsom.*skjødesløs/);
assert.match(byWord("ueffen").meaning,/oddetall.*ikke ueffen/);
assert.ok(data.meaning_groups.slice(102,107).every(g=>g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V25: handling, protest og påvirkning
assert.equal(data.meaning_groups.slice(107,112).length,5);
assert.equal(data.meaning_groups.slice(107,112).flatMap(g=>g.members).length,25);
assert.equal(byWord("briske seg").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("briske seg").lexical.word_classes),["verb"]);assert.equal(byWord("briske seg").sources[0].url,"https://naob.no/ordbok/briske");assert.equal(byWord("briske seg").lexical.etymology_sources.length,1);
assert.equal(byWord("bramme").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("bramme").lexical.word_classes),["verb"]);assert.equal(byWord("bramme").sources[0].url,"https://naob.no/ordbok/bramme");assert.equal(byWord("bramme").lexical.etymology_sources.length,1);
assert.equal(byWord("forstille").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("forstille").lexical.word_classes),["verb"]);assert.equal(byWord("forstille").sources[0].url,"https://naob.no/ordbok/forstille");assert.equal(byWord("forstille").lexical.etymology_sources.length,1);
assert.equal(byWord("blamere").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("blamere").lexical.word_classes),["verb"]);assert.equal(byWord("blamere").sources[0].url,"https://naob.no/ordbok/blamere");assert.equal(byWord("blamere").lexical.etymology_sources.length,1);
assert.equal(byWord("å lefle").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("å lefle").lexical.word_classes),["verb"]);assert.equal(byWord("å lefle").sources[0].url,"https://naob.no/ordbok/lefle");assert.equal(byWord("å lefle").lexical.etymology_sources.length,1);
assert.equal(byWord("å kny").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("å kny").lexical.word_classes),["verb"]);assert.equal(byWord("å kny").sources[0].url,"https://naob.no/ordbok/kny_1");assert.equal(byWord("å kny").lexical.etymology_sources.length,1);
assert.equal(byWord("å mukke").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("å mukke").lexical.word_classes),["verb"]);assert.equal(byWord("å mukke").sources[0].url,"https://naob.no/ordbok/mukke");assert.equal(byWord("å mukke").lexical.etymology_sources.length,1);
assert.equal(byWord("å kimse").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("å kimse").lexical.word_classes),["verb"]);assert.equal(byWord("å kimse").sources[0].url,"https://naob.no/ordbok/kimse");assert.equal(byWord("å kimse").lexical.etymology_sources.length,1);
assert.equal(byWord("munnbruk").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("munnbruk").lexical.word_classes),["substantiv"]);assert.equal(byWord("munnbruk").sources[0].url,"https://naob.no/ordbok/munnbruk");assert.equal(byWord("munnbruk").lexical.etymology_sources.length,0);
assert.equal(byWord("utbasunere").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("utbasunere").lexical.word_classes),["verb"]);assert.equal(byWord("utbasunere").sources[0].url,"https://naob.no/ordbok/utbasunere");assert.equal(byWord("utbasunere").lexical.etymology_sources.length,0);
assert.equal(byWord("terge").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("terge").lexical.word_classes),["verb"]);assert.equal(byWord("terge").sources[0].url,"https://naob.no/ordbok/terge");assert.equal(byWord("terge").lexical.etymology_sources.length,1);
assert.equal(byWord("yppe").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("yppe").lexical.word_classes),["verb"]);assert.equal(byWord("yppe").sources[0].url,"https://naob.no/ordbok/yppe");assert.equal(byWord("yppe").lexical.etymology_sources.length,1);
assert.equal(byWord("kjeppjage").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("kjeppjage").lexical.word_classes),["verb"]);assert.equal(byWord("kjeppjage").sources[0].url,"https://naob.no/ordbok/kjeppjage");assert.equal(byWord("kjeppjage").lexical.etymology_sources.length,0);
assert.equal(byWord("karnøfle").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("karnøfle").lexical.word_classes),["verb"]);assert.equal(byWord("karnøfle").sources[0].url,"https://naob.no/ordbok/karn%C3%B8fle");assert.equal(byWord("karnøfle").lexical.etymology_sources.length,1);
assert.equal(byWord("kverke").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("kverke").lexical.word_classes),["verb"]);assert.equal(byWord("kverke").sources[0].url,"https://naob.no/ordbok/kverke");assert.equal(byWord("kverke").lexical.etymology_sources.length,1);
assert.equal(byWord("å knuffe").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("å knuffe").lexical.word_classes),["verb"]);assert.equal(byWord("å knuffe").sources[0].url,"https://naob.no/ordbok/knuffe");assert.equal(byWord("å knuffe").lexical.etymology_sources.length,1);
assert.equal(byWord("å puffe").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("å puffe").lexical.word_classes),["verb"]);assert.equal(byWord("å puffe").sources[0].url,"https://naob.no/ordbok/puffe");assert.equal(byWord("å puffe").lexical.etymology_sources.length,1);
assert.equal(byWord("skutte seg").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("skutte seg").lexical.word_classes),["verb"]);assert.equal(byWord("skutte seg").sources[0].url,"https://naob.no/ordbok/skutte");assert.equal(byWord("skutte seg").lexical.etymology_sources.length,1);
assert.equal(byWord("å meske seg").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("å meske seg").lexical.word_classes),["verb"]);assert.equal(byWord("å meske seg").sources[0].url,"https://naob.no/ordbok/meske");assert.equal(byWord("å meske seg").lexical.etymology_sources.length,1);
assert.equal(byWord("pønske").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("pønske").lexical.word_classes),["verb"]);assert.equal(byWord("pønske").sources[0].url,"https://naob.no/ordbok/p%C3%B8nske");assert.equal(byWord("pønske").lexical.etymology_sources.length,1);
assert.equal(byWord("overlagt").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("overlagt").lexical.word_classes),["adjektiv"]);assert.equal(byWord("overlagt").sources[0].url,"https://naob.no/ordbok/overlagt");assert.equal(byWord("overlagt").lexical.etymology_sources.length,1);
assert.equal(byWord("beflitte").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("beflitte").lexical.word_classes),["verb"]);assert.equal(byWord("beflitte").sources[0].url,"https://naob.no/ordbok/beflitte");assert.equal(byWord("beflitte").lexical.etymology_sources.length,1);
assert.equal(byWord("garvet").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("garvet").lexical.word_classes),["adjektiv"]);assert.equal(byWord("garvet").sources[0].url,"https://naob.no/ordbok/garvet");assert.equal(byWord("garvet").lexical.etymology_sources.length,1);
assert.equal(byWord("narre").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("narre").lexical.word_classes),["verb"]);assert.equal(byWord("narre").sources[0].url,"https://naob.no/ordbok/narre");assert.equal(byWord("narre").lexical.etymology_sources.length,1);
assert.equal(byWord("forgjøre").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("forgjøre").lexical.word_classes),["verb"]);assert.equal(byWord("forgjøre").sources[0].url,"https://naob.no/ordbok/forgj%C3%B8re");assert.equal(byWord("forgjøre").lexical.etymology_sources.length,1);

// V26: eldre og sjeldne personbetegnelser
assert.equal(data.meaning_groups.slice(112,117).length,5);
assert.equal(data.meaning_groups.slice(112,117).flatMap(g=>g.members).length,25);
assert.equal(byWord("kløpper").status,"kildekontrollert");assert.ok(byWord("kløpper").lexical.word_classes.includes("substantiv"));assert.equal(byWord("kløpper").sources[0].url,"https://naob.no/ordbok/kl%C3%B8pper");assert.equal(byWord("kløpper").lexical.etymology_sources.length,1);
assert.equal(byWord("sjøulk").status,"kildekontrollert");assert.ok(byWord("sjøulk").lexical.word_classes.includes("substantiv"));assert.equal(byWord("sjøulk").sources[0].url,"https://naob.no/ordbok/sj%C3%B8ulk");assert.equal(byWord("sjøulk").lexical.etymology_sources.length,1);
assert.equal(byWord("beriderske").status,"kildekontrollert");assert.ok(byWord("beriderske").lexical.word_classes.includes("substantiv"));assert.equal(byWord("beriderske").sources[0].url,"https://naob.no/ordbok/beriderske");assert.equal(byWord("beriderske").lexical.etymology_sources.length,1);
assert.equal(byWord("frisksporter").status,"kildekontrollert");assert.ok(byWord("frisksporter").lexical.word_classes.includes("substantiv"));assert.equal(byWord("frisksporter").sources[0].url,"https://naob.no/ordbok/frisksporter");assert.equal(byWord("frisksporter").lexical.etymology_sources.length,1);
assert.equal(byWord("rivjern").status,"kildekontrollert");assert.ok(byWord("rivjern").lexical.word_classes.includes("substantiv"));assert.equal(byWord("rivjern").sources[0].url,"https://naob.no/ordbok/rivjern");assert.equal(byWord("rivjern").lexical.etymology_sources.length,1);
assert.equal(byWord("spilloppmaker").status,"kildekontrollert");assert.ok(byWord("spilloppmaker").lexical.word_classes.includes("substantiv"));assert.equal(byWord("spilloppmaker").sources[0].url,"https://naob.no/ordbok/spilloppmaker");assert.equal(byWord("spilloppmaker").lexical.etymology_sources.length,1);
assert.equal(byWord("krabat").status,"kildekontrollert");assert.ok(byWord("krabat").lexical.word_classes.includes("substantiv"));assert.equal(byWord("krabat").sources[0].url,"https://naob.no/ordbok/krabat");assert.equal(byWord("krabat").lexical.etymology_sources.length,1);
assert.equal(byWord("spirrevipp").status,"kildekontrollert");assert.ok(byWord("spirrevipp").lexical.word_classes.includes("substantiv"));assert.equal(byWord("spirrevipp").sources[0].url,"https://naob.no/ordbok/spirrevipp");assert.equal(byWord("spirrevipp").lexical.etymology_sources.length,1);
assert.equal(byWord("skalk").status,"kildekontrollert");assert.ok(byWord("skalk").lexical.word_classes.includes("substantiv"));assert.equal(byWord("skalk").sources[0].url,"https://naob.no/ordbok/skalk_1");assert.equal(byWord("skalk").lexical.etymology_sources.length,1);
assert.equal(byWord("narr").status,"kildekontrollert");assert.ok(byWord("narr").lexical.word_classes.includes("substantiv"));assert.equal(byWord("narr").sources[0].url,"https://naob.no/ordbok/narr");assert.equal(byWord("narr").lexical.etymology_sources.length,1);
assert.equal(byWord("hespetre").status,"kildekontrollert");assert.ok(byWord("hespetre").lexical.word_classes.includes("substantiv"));assert.equal(byWord("hespetre").sources[0].url,"https://naob.no/ordbok/hespetre");assert.equal(byWord("hespetre").lexical.etymology_sources.length,1);
assert.equal(byWord("rekel").status,"kildekontrollert");assert.ok(byWord("rekel").lexical.word_classes.includes("substantiv"));assert.equal(byWord("rekel").sources[0].url,"https://naob.no/ordbok/rekel");assert.equal(byWord("rekel").lexical.etymology_sources.length,1);
assert.equal(byWord("sullik").status,"kildekontrollert");assert.ok(byWord("sullik").lexical.word_classes.includes("substantiv"));assert.equal(byWord("sullik").sources[0].url,"https://naob.no/ordbok/sullik");assert.equal(byWord("sullik").lexical.etymology_sources.length,1);
assert.equal(byWord("tufs").status,"kildekontrollert");assert.ok(byWord("tufs").lexical.word_classes.includes("substantiv"));assert.equal(byWord("tufs").sources[0].url,"https://naob.no/ordbok/tufs_1");assert.equal(byWord("tufs").lexical.etymology_sources.length,1);
assert.equal(byWord("snushane").status,"kildekontrollert");assert.ok(byWord("snushane").lexical.word_classes.includes("substantiv"));assert.equal(byWord("snushane").sources[0].url,"https://naob.no/ordbok/snushane");assert.equal(byWord("snushane").lexical.etymology_sources.length,1);
assert.equal(byWord("hustyrann").status,"kildekontrollert");assert.ok(byWord("hustyrann").lexical.word_classes.includes("substantiv"));assert.equal(byWord("hustyrann").sources[0].url,"https://naob.no/ordbok/hustyrann");assert.equal(byWord("hustyrann").lexical.etymology_sources.length,0);
assert.equal(byWord("svinepels").status,"kildekontrollert");assert.ok(byWord("svinepels").lexical.word_classes.includes("substantiv"));assert.equal(byWord("svinepels").sources[0].url,"https://naob.no/ordbok/svinepels");assert.equal(byWord("svinepels").lexical.etymology_sources.length,1);
assert.equal(byWord("banditt").status,"kildekontrollert");assert.ok(byWord("banditt").lexical.word_classes.includes("substantiv"));assert.equal(byWord("banditt").sources[0].url,"https://naob.no/ordbok/banditt");assert.equal(byWord("banditt").lexical.etymology_sources.length,1);
assert.equal(byWord("vandal").status,"kildekontrollert");assert.ok(byWord("vandal").lexical.word_classes.includes("substantiv"));assert.equal(byWord("vandal").sources[0].url,"https://naob.no/ordbok/vandal");assert.equal(byWord("vandal").lexical.etymology_sources.length,1);
assert.equal(byWord("utyske").status,"kildekontrollert");assert.ok(byWord("utyske").lexical.word_classes.includes("substantiv"));assert.equal(byWord("utyske").sources[0].url,"https://naob.no/ordbok/utyske");assert.equal(byWord("utyske").lexical.etymology_sources.length,1);
assert.equal(byWord("gjenboer").status,"kildekontrollert");assert.ok(byWord("gjenboer").lexical.word_classes.includes("substantiv"));assert.equal(byWord("gjenboer").sources[0].url,"https://naob.no/ordbok/gjenboer");assert.equal(byWord("gjenboer").lexical.etymology_sources.length,1);
assert.equal(byWord("peppersvenn").status,"kildekontrollert");assert.ok(byWord("peppersvenn").lexical.word_classes.includes("substantiv"));assert.equal(byWord("peppersvenn").sources[0].url,"https://naob.no/ordbok/peppersvenn");assert.equal(byWord("peppersvenn").lexical.etymology_sources.length,1);
assert.equal(byWord("evnukk").status,"kildekontrollert");assert.ok(byWord("evnukk").lexical.word_classes.includes("substantiv"));assert.equal(byWord("evnukk").sources[0].url,"https://naob.no/ordbok/evnukk");assert.equal(byWord("evnukk").lexical.etymology_sources.length,1);
assert.equal(byWord("sylfide").status,"kildekontrollert");assert.ok(byWord("sylfide").lexical.word_classes.includes("substantiv"));assert.equal(byWord("sylfide").sources[0].url,"https://naob.no/ordbok/sylfide");assert.equal(byWord("sylfide").lexical.etymology_sources.length,1);
assert.equal(byWord("kyklop").status,"kildekontrollert");assert.ok(byWord("kyklop").lexical.word_classes.includes("substantiv"));assert.equal(byWord("kyklop").sources[0].url,"https://naob.no/ordbok/kyklop");assert.equal(byWord("kyklop").lexical.etymology_sources.length,1);
assert.match(byWord("rivjern").meaning,/overført/);
assert.match(byWord("hespetre").meaning,/nedsettende/);
assert.ok(data.meaning_groups.slice(112,117).every(g=>g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V27: talemåter, munnhell og språklige uttrykk
assert.equal(data.meaning_groups.slice(117,122).length,5);
assert.equal(data.meaning_groups.slice(117,122).flatMap(g=>g.members).length,25);
assert.equal(byWord("besyv").status,"kildekontrollert");assert.ok(byWord("besyv").lexical.word_classes.includes("substantiv"));assert.equal(byWord("besyv").sources[0].url,"https://naob.no/ordbok/besyv");assert.equal(byWord("besyv").lexical.etymology_sources.length,1);
assert.equal(byWord("gi sitt besyv med").status,"kildekontrollert");assert.ok(byWord("gi sitt besyv med").lexical.word_classes.includes("uttrykk"));assert.equal(byWord("gi sitt besyv med").sources[0].url,"https://naob.no/ordbok/besyv");assert.equal(byWord("gi sitt besyv med").lexical.etymology_sources.length,1);
assert.equal(byWord("hele kodiljen").status,"kildekontrollert");assert.ok(byWord("hele kodiljen").lexical.word_classes.includes("uttrykk"));assert.equal(byWord("hele kodiljen").sources[0].url,"https://naob.no/ordbok/kodilje");assert.equal(byWord("hele kodiljen").lexical.etymology_sources.length,0);
assert.equal(byWord("gå i bresjen").status,"kildekontrollert");assert.ok(byWord("gå i bresjen").lexical.word_classes.includes("uttrykk"));assert.equal(byWord("gå i bresjen").sources[0].url,"https://naob.no/ordbok/bresje");assert.equal(byWord("gå i bresjen").lexical.etymology_sources.length,0);
assert.equal(byWord("etter alle solemerker").status,"kildekontrollert");assert.ok(byWord("etter alle solemerker").lexical.word_classes.includes("uttrykk"));assert.equal(byWord("etter alle solemerker").sources[0].url,"https://naob.no/ordbok/solemerke");assert.equal(byWord("etter alle solemerker").lexical.etymology_sources.length,0);
assert.equal(byWord("gå på limpinnen").status,"kildekontrollert");assert.ok(byWord("gå på limpinnen").lexical.word_classes.includes("uttrykk"));assert.equal(byWord("gå på limpinnen").sources[0].url,"https://naob.no/ordbok/limpinne");assert.equal(byWord("gå på limpinnen").lexical.etymology_sources.length,0);
assert.equal(byWord("få på pukkelen").status,"kildekontrollert");assert.ok(byWord("få på pukkelen").lexical.word_classes.includes("uttrykk"));assert.equal(byWord("få på pukkelen").sources[0].url,"https://naob.no/ordbok/pukkel");assert.equal(byWord("få på pukkelen").lexical.etymology_sources.length,0);
assert.equal(byWord("få sin bekomst").status,"kildekontrollert");assert.ok(byWord("få sin bekomst").lexical.word_classes.includes("uttrykk"));assert.equal(byWord("få sin bekomst").sources[0].url,"https://naob.no/ordbok/bekomst");assert.equal(byWord("få sin bekomst").lexical.etymology_sources.length,0);
assert.equal(byWord("kaste barnet ut med badevannet").status,"kildekontrollert");assert.ok(byWord("kaste barnet ut med badevannet").lexical.word_classes.includes("uttrykk"));assert.equal(byWord("kaste barnet ut med badevannet").sources[0].url,"https://naob.no/ordbok/badevann");assert.equal(byWord("kaste barnet ut med badevannet").lexical.etymology_sources.length,0);
assert.equal(byWord("svelge en kamel").status,"kildekontrollert");assert.ok(byWord("svelge en kamel").lexical.word_classes.includes("uttrykk"));assert.equal(byWord("svelge en kamel").sources[0].url,"https://naob.no/ordbok/kamel");assert.equal(byWord("svelge en kamel").lexical.etymology_sources.length,0);
assert.equal(byWord("hurlumhei").status,"kildekontrollert");assert.ok(byWord("hurlumhei").lexical.word_classes.includes("substantiv"));assert.equal(byWord("hurlumhei").sources[0].url,"https://naob.no/ordbok/hurlumhei");assert.equal(byWord("hurlumhei").lexical.etymology_sources.length,1);
assert.equal(byWord("rabalder").status,"kildekontrollert");assert.ok(byWord("rabalder").lexical.word_classes.includes("substantiv"));assert.equal(byWord("rabalder").sources[0].url,"https://naob.no/ordbok/rabalder");assert.equal(byWord("rabalder").lexical.etymology_sources.length,1);
assert.equal(byWord("spetakkel").status,"kildekontrollert");assert.ok(byWord("spetakkel").lexical.word_classes.includes("substantiv"));assert.equal(byWord("spetakkel").sources[0].url,"https://naob.no/ordbok/spetakkel");assert.equal(byWord("spetakkel").lexical.etymology_sources.length,1);
assert.equal(byWord("huskestue").status,"kildekontrollert");assert.ok(byWord("huskestue").lexical.word_classes.includes("substantiv"));assert.equal(byWord("huskestue").sources[0].url,"https://naob.no/ordbok/huskestue");assert.equal(byWord("huskestue").lexical.etymology_sources.length,1);
assert.equal(byWord("ståhei").status,"kildekontrollert");assert.ok(byWord("ståhei").lexical.word_classes.includes("substantiv"));assert.equal(byWord("ståhei").sources[0].url,"https://naob.no/ordbok/st%C3%A5hei");assert.equal(byWord("ståhei").lexical.etymology_sources.length,1);
assert.equal(byWord("virvar").status,"kildekontrollert");assert.ok(byWord("virvar").lexical.word_classes.includes("substantiv"));assert.equal(byWord("virvar").sources[0].url,"https://naob.no/ordbok/virvar");assert.equal(byWord("virvar").lexical.etymology_sources.length,1);
assert.equal(byWord("krimskrams").status,"kildekontrollert");assert.ok(byWord("krimskrams").lexical.word_classes.includes("substantiv"));assert.equal(byWord("krimskrams").sources[0].url,"https://naob.no/ordbok/krimskrams");assert.equal(byWord("krimskrams").lexical.etymology_sources.length,1);
assert.equal(byWord("ruskomsnusk").status,"kildekontrollert");assert.ok(byWord("ruskomsnusk").lexical.word_classes.includes("substantiv"));assert.equal(byWord("ruskomsnusk").sources[0].url,"https://naob.no/ordbok/ruskomsnusk");assert.equal(byWord("ruskomsnusk").lexical.etymology_sources.length,1);
assert.equal(byWord("tant og fjas").status,"kildekontrollert");assert.ok(byWord("tant og fjas").lexical.word_classes.includes("uttrykk"));assert.equal(byWord("tant og fjas").sources[0].url,"https://naob.no/ordbok/tant");assert.equal(byWord("tant og fjas").lexical.etymology_sources.length,0);
assert.equal(byWord("humbug").status,"kildekontrollert");assert.ok(byWord("humbug").lexical.word_classes.includes("substantiv"));assert.equal(byWord("humbug").sources[0].url,"https://naob.no/ordbok/humbug");assert.equal(byWord("humbug").lexical.etymology_sources.length,1);
assert.equal(byWord("koke suppe på spiker").status,"kildekontrollert");assert.ok(byWord("koke suppe på spiker").lexical.word_classes.includes("uttrykk"));assert.equal(byWord("koke suppe på spiker").sources[0].url,"https://naob.no/ordbok/spiker");assert.equal(byWord("koke suppe på spiker").lexical.etymology_sources.length,0);
assert.equal(byWord("hemsko").status,"kildekontrollert");assert.ok(byWord("hemsko").lexical.word_classes.includes("substantiv"));assert.equal(byWord("hemsko").sources[0].url,"https://naob.no/ordbok/hemsko");assert.equal(byWord("hemsko").lexical.etymology_sources.length,1);
assert.equal(byWord("smalhans").status,"kildekontrollert");assert.ok(byWord("smalhans").lexical.word_classes.includes("substantiv"));assert.equal(byWord("smalhans").sources[0].url,"https://naob.no/ordbok/smalhans");assert.equal(byWord("smalhans").lexical.etymology_sources.length,1);
assert.equal(byWord("få fnatt").status,"kildekontrollert");assert.ok(byWord("få fnatt").lexical.word_classes.includes("uttrykk"));assert.equal(byWord("få fnatt").sources[0].url,"https://naob.no/ordbok/fnatt");assert.equal(byWord("få fnatt").lexical.etymology_sources.length,0);
assert.equal(byWord("helle malurt i begeret").status,"kildekontrollert");assert.ok(byWord("helle malurt i begeret").lexical.word_classes.includes("uttrykk"));assert.equal(byWord("helle malurt i begeret").sources[0].url,"https://naob.no/ordbok/malurt");assert.equal(byWord("helle malurt i begeret").lexical.etymology_sources.length,0);
assert.notEqual(byWord("besyv").id,byWord("gi sitt besyv med").id);
assert.match(byWord("besyv").meaning,/kortspillet/);
assert.equal(byWord("gå på limpinnen").lexical.etymology,null);
assert.ok(data.meaning_groups.slice(117,122).every(g=>g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V28: folkelige uttrykk og gamle utrop
assert.equal(data.meaning_groups.slice(122,127).length,5);
assert.equal(data.meaning_groups.slice(122,127).flatMap(g=>g.members).length,25);
assert.equal(byWord("guri land").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("guri land").lexical.word_classes),["uttrykk"]);assert.equal(byWord("guri land").sources[0].url,"https://naob.no/ordbok/guri");assert.equal(byWord("guri land").lexical.etymology_sources.length,0);
assert.equal(byWord("guri malla").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("guri malla").lexical.word_classes),["uttrykk"]);assert.equal(byWord("guri malla").sources[0].url,"https://naob.no/ordbok/guri");assert.equal(byWord("guri malla").lexical.etymology_sources.length,1);
assert.equal(byWord("helledussen").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("helledussen").lexical.word_classes),["interjeksjon"]);assert.equal(byWord("helledussen").sources[0].url,"https://naob.no/ordbok/helledussen");assert.equal(byWord("helledussen").lexical.etymology_sources.length,1);
assert.equal(byWord("herre jemini").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("herre jemini").lexical.word_classes),["uttrykk"]);assert.equal(byWord("herre jemini").sources[0].url,"https://naob.no/ordbok/jemini");assert.equal(byWord("herre jemini").lexical.etymology_sources.length,1);
assert.equal(byWord("du store alpakka").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("du store alpakka").lexical.word_classes),["uttrykk"]);assert.equal(byWord("du store alpakka").sources[0].url,"https://naob.no/ordbok/alpakka_2");assert.equal(byWord("du store alpakka").lexical.etymology_sources.length,0);
assert.equal(byWord("du store min").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("du store min").lexical.word_classes),["uttrykk"]);assert.equal(byWord("du store min").sources[0].url,"https://naob.no/ordbok/mitt");assert.equal(byWord("du store min").lexical.etymology_sources.length,0);
assert.equal(byWord("pinadø").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("pinadø").lexical.word_classes),["interjeksjon","adverb"]);assert.equal(byWord("pinadø").sources[0].url,"https://naob.no/ordbok/pinad%C3%B8");assert.equal(byWord("pinadø").lexical.etymology_sources.length,1);
assert.equal(byWord("hva behager").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("hva behager").lexical.word_classes),["uttrykk"]);assert.equal(byWord("hva behager").sources[0].url,"https://naob.no/ordbok/behage");assert.equal(byWord("hva behager").lexical.etymology_sources.length,0);
assert.equal(byWord("bevare meg vel").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("bevare meg vel").lexical.word_classes),["uttrykk"]);assert.equal(byWord("bevare meg vel").sources[0].url,"https://naob.no/ordbok/bevare");assert.equal(byWord("bevare meg vel").lexical.etymology_sources.length,1);
assert.equal(byWord("jommen sa jeg smør").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("jommen sa jeg smør").lexical.word_classes),["uttrykk"]);assert.equal(byWord("jommen sa jeg smør").sources[0].url,"https://naob.no/ordbok/sm%C3%B8r");assert.equal(byWord("jommen sa jeg smør").lexical.etymology_sources.length,0);
assert.equal(byWord("mon tro").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("mon tro").lexical.word_classes),["uttrykk"]);assert.equal(byWord("mon tro").sources[0].url,"https://naob.no/ordbok/mon");assert.equal(byWord("mon tro").lexical.etymology_sources.length,0);
assert.equal(byWord("glugg i hjel").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("glugg i hjel").lexical.word_classes),["uttrykk"]);assert.equal(byWord("glugg i hjel").sources[0].url,"https://naob.no/ordbok/glugg");assert.equal(byWord("glugg i hjel").lexical.etymology_sources.length,0);
assert.equal(byWord("hui og hast").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("hui og hast").lexical.word_classes),["uttrykk"]);assert.equal(byWord("hui og hast").sources[0].url,"https://naob.no/ordbok/hui_3");assert.equal(byWord("hui og hast").lexical.etymology_sources.length,0);
assert.equal(byWord("pø om pø").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("pø om pø").lexical.word_classes),["adverb"]);assert.equal(byWord("pø om pø").sources[0].url,"https://naob.no/ordbok/p%C3%B8_om_p%C3%B8");assert.equal(byWord("pø om pø").lexical.etymology_sources.length,1);
assert.equal(byWord("smått om senn").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("smått om senn").lexical.word_classes),["uttrykk"]);assert.equal(byWord("smått om senn").sources[0].url,"https://naob.no/ordbok/senn");assert.equal(byWord("smått om senn").lexical.etymology_sources.length,0);
assert.equal(byWord("hipp som happ").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("hipp som happ").lexical.word_classes),["uttrykk"]);assert.equal(byWord("hipp som happ").sources[0].url,"https://ordbokene.no/bm/102735");assert.equal(byWord("hipp som happ").lexical.etymology_sources.length,0);
assert.equal(byWord("histen og pisten").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("histen og pisten").lexical.word_classes),["uttrykk"]);assert.equal(byWord("histen og pisten").sources[0].url,"https://naob.no/ordbok/histen");assert.equal(byWord("histen og pisten").lexical.etymology_sources.length,0);
assert.equal(byWord("rubbel og bit").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("rubbel og bit").lexical.word_classes),["uttrykk"]);assert.equal(byWord("rubbel og bit").sources[0].url,"https://naob.no/ordbok/rubbel");assert.equal(byWord("rubbel og bit").lexical.etymology_sources.length,0);
assert.equal(byWord("fryd og gammen").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("fryd og gammen").lexical.word_classes),["uttrykk"]);assert.equal(byWord("fryd og gammen").sources[0].url,"https://naob.no/ordbok/gammen");assert.equal(byWord("fryd og gammen").lexical.etymology_sources.length,0);
assert.equal(byWord("ablegøyer").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("ablegøyer").lexical.word_classes),["substantiv"]);assert.equal(byWord("ablegøyer").sources[0].url,"https://naob.no/ordbok/ableg%C3%B8ye");assert.equal(byWord("ablegøyer").lexical.etymology_sources.length,1);
assert.equal(byWord("baluba").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("baluba").lexical.word_classes),["substantiv"]);assert.equal(byWord("baluba").sources[0].url,"https://naob.no/ordbok/baluba");assert.equal(byWord("baluba").lexical.etymology_sources.length,1);
assert.equal(byWord("haraball").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("haraball").lexical.word_classes),["substantiv"]);assert.equal(byWord("haraball").sources[0].url,"https://naob.no/ordbok/haraball");assert.equal(byWord("haraball").lexical.etymology_sources.length,1);
assert.equal(byWord("lurveleven").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("lurveleven").lexical.word_classes),["substantiv"]);assert.equal(byWord("lurveleven").sources[0].url,"https://naob.no/ordbok/lurveleven");assert.equal(byWord("lurveleven").lexical.etymology_sources.length,1);
assert.equal(byWord("dikkedarer").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("dikkedarer").lexical.word_classes),["substantiv"]);assert.equal(byWord("dikkedarer").sources[0].url,"https://naob.no/ordbok/dikkedarer");assert.equal(byWord("dikkedarer").lexical.etymology_sources.length,1);
assert.equal(byWord("flisespikkeri").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("flisespikkeri").lexical.word_classes),["substantiv"]);assert.equal(byWord("flisespikkeri").sources[0].url,"https://naob.no/ordbok/flisespikkeri");assert.equal(byWord("flisespikkeri").lexical.etymology_sources.length,1);
assert.notEqual(byWord("guri land").id,byWord("guri malla").id);
assert.equal(byWord("du store alpakka").lexical.etymology,null);
assert.match(byWord("pø om pø").lexical.etymology,/peu à peu/);
assert.ok(data.meaning_groups.slice(122,127).every(g=>g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V29: gamle hverdagsord, gjenstander og kulturhistorie
assert.equal(data.meaning_groups.slice(127,132).length,5);
assert.equal(data.meaning_groups.slice(127,132).flatMap(g=>g.members).length,25);
assert.equal(byWord("habitt").status,"kildekontrollert");assert.ok(byWord("habitt").lexical.word_classes.includes("substantiv"));assert.equal(byWord("habitt").sources[0].url,"https://naob.no/ordbok/habitt");assert.equal(byWord("habitt").lexical.etymology_sources.length,1);
assert.equal(byWord("benklær").status,"kildekontrollert");assert.ok(byWord("benklær").lexical.word_classes.includes("substantiv"));assert.equal(byWord("benklær").sources[0].url,"https://naob.no/ordbok/benkl%C3%A6r");assert.equal(byWord("benklær").lexical.etymology_sources.length,1);
assert.equal(byWord("monokkel").status,"kildekontrollert");assert.ok(byWord("monokkel").lexical.word_classes.includes("substantiv"));assert.equal(byWord("monokkel").sources[0].url,"https://naob.no/ordbok/monokkel");assert.equal(byWord("monokkel").lexical.etymology_sources.length,1);
assert.equal(byWord("plysj").status,"kildekontrollert");assert.ok(byWord("plysj").lexical.word_classes.includes("substantiv"));assert.equal(byWord("plysj").sources[0].url,"https://naob.no/ordbok/plysj");assert.equal(byWord("plysj").lexical.etymology_sources.length,1);
assert.equal(byWord("pullover").status,"kildekontrollert");assert.ok(byWord("pullover").lexical.word_classes.includes("substantiv"));assert.equal(byWord("pullover").sources[0].url,"https://naob.no/ordbok/pullover");assert.equal(byWord("pullover").lexical.etymology_sources.length,1);
assert.equal(byWord("kalott").status,"kildekontrollert");assert.ok(byWord("kalott").lexical.word_classes.includes("substantiv"));assert.equal(byWord("kalott").sources[0].url,"https://naob.no/ordbok/kalott");assert.equal(byWord("kalott").lexical.etymology_sources.length,1);
assert.equal(byWord("støvelskaft").status,"kildekontrollert");assert.ok(byWord("støvelskaft").lexical.word_classes.includes("substantiv"));assert.equal(byWord("støvelskaft").sources[0].url,"https://naob.no/ordbok/st%C3%B8velskaft");assert.equal(byWord("støvelskaft").lexical.etymology_sources.length,0);
assert.equal(byWord("kuvert").status,"kildekontrollert");assert.ok(byWord("kuvert").lexical.word_classes.includes("substantiv"));assert.equal(byWord("kuvert").sources[0].url,"https://naob.no/ordbok/kuvert");assert.equal(byWord("kuvert").lexical.etymology_sources.length,1);
assert.equal(byWord("damaskduk").status,"kildekontrollert");assert.ok(byWord("damaskduk").lexical.word_classes.includes("substantiv"));assert.equal(byWord("damaskduk").sources[0].url,"https://naob.no/ordbok/damaskduk");assert.equal(byWord("damaskduk").lexical.etymology_sources.length,0);
assert.equal(byWord("anretning").status,"kildekontrollert");assert.ok(byWord("anretning").lexical.word_classes.includes("substantiv"));assert.equal(byWord("anretning").sources[0].url,"https://naob.no/ordbok/anretning");assert.equal(byWord("anretning").lexical.etymology_sources.length,1);
assert.equal(byWord("traktement").status,"kildekontrollert");assert.ok(byWord("traktement").lexical.word_classes.includes("substantiv"));assert.equal(byWord("traktement").sources[0].url,"https://naob.no/ordbok/traktement");assert.equal(byWord("traktement").lexical.etymology_sources.length,1);
assert.equal(byWord("lekkerbisken").status,"kildekontrollert");assert.ok(byWord("lekkerbisken").lexical.word_classes.includes("substantiv"));assert.equal(byWord("lekkerbisken").sources[0].url,"https://naob.no/ordbok/lekkerbisken");assert.equal(byWord("lekkerbisken").lexical.etymology_sources.length,1);
assert.equal(byWord("formiddagsmat").status,"kildekontrollert");assert.ok(byWord("formiddagsmat").lexical.word_classes.includes("substantiv"));assert.equal(byWord("formiddagsmat").sources[0].url,"https://naob.no/ordbok/formiddagsmat");assert.equal(byWord("formiddagsmat").lexical.etymology_sources.length,0);
assert.equal(byWord("pjolter").status,"kildekontrollert");assert.ok(byWord("pjolter").lexical.word_classes.includes("substantiv"));assert.equal(byWord("pjolter").sources[0].url,"https://naob.no/ordbok/pjolter");assert.equal(byWord("pjolter").lexical.etymology_sources.length,1);
assert.equal(byWord("garveri").status,"kildekontrollert");assert.ok(byWord("garveri").lexical.word_classes.includes("substantiv"));assert.equal(byWord("garveri").sources[0].url,"https://naob.no/ordbok/garveri");assert.equal(byWord("garveri").lexical.etymology_sources.length,1);
assert.equal(byWord("flottør").status,"kildekontrollert");assert.ok(byWord("flottør").lexical.word_classes.includes("substantiv"));assert.equal(byWord("flottør").sources[0].url,"https://naob.no/ordbok/flott%C3%B8r");assert.equal(byWord("flottør").lexical.etymology_sources.length,1);
assert.equal(byWord("spiltau").status,"kildekontrollert");assert.ok(byWord("spiltau").lexical.word_classes.includes("substantiv"));assert.equal(byWord("spiltau").sources[0].url,"https://naob.no/ordbok/spiltau");assert.equal(byWord("spiltau").lexical.etymology_sources.length,1);
assert.equal(byWord("kjøredoning").status,"kildekontrollert");assert.ok(byWord("kjøredoning").lexical.word_classes.includes("substantiv"));assert.equal(byWord("kjøredoning").sources[0].url,"https://naob.no/ordbok/kj%C3%B8redoning");assert.equal(byWord("kjøredoning").lexical.etymology_sources.length,1);
assert.equal(byWord("jerrykanne").status,"kildekontrollert");assert.ok(byWord("jerrykanne").lexical.word_classes.includes("substantiv"));assert.equal(byWord("jerrykanne").sources[0].url,"https://naob.no/ordbok/jerrykanne");assert.equal(byWord("jerrykanne").lexical.etymology_sources.length,1);
assert.equal(byWord("divan").status,"kildekontrollert");assert.ok(byWord("divan").lexical.word_classes.includes("substantiv"));assert.equal(byWord("divan").sources[0].url,"https://naob.no/ordbok/divan");assert.equal(byWord("divan").lexical.etymology_sources.length,1);
assert.equal(byWord("portemoné").status,"kildekontrollert");assert.ok(byWord("portemoné").lexical.word_classes.includes("substantiv"));assert.equal(byWord("portemoné").sources[0].url,"https://naob.no/ordbok/portemon%C3%A9");assert.equal(byWord("portemoné").lexical.etymology_sources.length,1);
assert.equal(byWord("eseløre").status,"kildekontrollert");assert.ok(byWord("eseløre").lexical.word_classes.includes("substantiv"));assert.equal(byWord("eseløre").sources[0].url,"https://naob.no/ordbok/esel%C3%B8re");assert.equal(byWord("eseløre").lexical.etymology_sources.length,0);
assert.equal(byWord("tidtrøyte").status,"kildekontrollert");assert.ok(byWord("tidtrøyte").lexical.word_classes.includes("substantiv"));assert.equal(byWord("tidtrøyte").sources[0].url,"https://naob.no/ordbok/tidtr%C3%B8yte");assert.equal(byWord("tidtrøyte").lexical.etymology_sources.length,1);
assert.equal(byWord("dusin").status,"kildekontrollert");assert.ok(byWord("dusin").lexical.word_classes.includes("substantiv"));assert.equal(byWord("dusin").sources[0].url,"https://naob.no/ordbok/dusin");assert.equal(byWord("dusin").lexical.etymology_sources.length,1);
assert.equal(byWord("snes").status,"kildekontrollert");assert.ok(byWord("snes").lexical.word_classes.includes("substantiv"));assert.equal(byWord("snes").sources[0].url,"https://naob.no/ordbok/snes");assert.equal(byWord("snes").lexical.etymology_sources.length,1);
assert.match(byWord("snes").meaning,/Tjue/);
assert.match(byWord("dusin").meaning,/Tolv/);
assert.match(byWord("anretning").meaning,/rom/);
assert.ok(data.meaning_groups.slice(127,132).every(g=>g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V30: beskrivende adjektiver og betydningsnyanser
assert.equal(data.meaning_groups.slice(132,137).length,5);
assert.equal(data.meaning_groups.slice(132,137).flatMap(g=>g.members).length,25);
assert.equal(byWord("gusten").status,"kildekontrollert");assert.ok(byWord("gusten").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("gusten").sources[0].url,"https://naob.no/ordbok/gusten");assert.equal(byWord("gusten").lexical.etymology_sources.length,1);
assert.equal(byWord("guffent").status,"kildekontrollert");assert.ok(byWord("guffent").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("guffent").sources[0].url,"https://naob.no/ordbok/guffen");assert.equal(byWord("guffent").lexical.etymology_sources.length,0);
assert.equal(byWord("nifs").status,"kildekontrollert");assert.ok(byWord("nifs").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("nifs").sources[0].url,"https://naob.no/ordbok/nifs");assert.equal(byWord("nifs").lexical.etymology_sources.length,1);
assert.equal(byWord("lumsk").status,"kildekontrollert");assert.ok(byWord("lumsk").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("lumsk").sources[0].url,"https://naob.no/ordbok/lumsk");assert.equal(byWord("lumsk").lexical.etymology_sources.length,1);
assert.equal(byWord("ufyselig").status,"kildekontrollert");assert.ok(byWord("ufyselig").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("ufyselig").sources[0].url,"https://naob.no/ordbok/ufyselig");assert.equal(byWord("ufyselig").lexical.etymology_sources.length,1);
assert.equal(byWord("loslitt").status,"kildekontrollert");assert.ok(byWord("loslitt").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("loslitt").sources[0].url,"https://naob.no/ordbok/loslitt");assert.equal(byWord("loslitt").lexical.etymology_sources.length,1);
assert.equal(byWord("sjaber").status,"kildekontrollert");assert.ok(byWord("sjaber").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("sjaber").sources[0].url,"https://naob.no/ordbok/sjaber");assert.equal(byWord("sjaber").lexical.etymology_sources.length,1);
assert.equal(byWord("sjaskete").status,"kildekontrollert");assert.ok(byWord("sjaskete").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("sjaskete").sources[0].url,"https://naob.no/ordbok/sjaskete");assert.equal(byWord("sjaskete").lexical.etymology_sources.length,1);
assert.equal(byWord("sjuskete").status,"kildekontrollert");assert.ok(byWord("sjuskete").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("sjuskete").sources[0].url,"https://naob.no/ordbok/sjuskete");assert.equal(byWord("sjuskete").lexical.etymology_sources.length,1);
assert.equal(byWord("ufjelg").status,"kildekontrollert");assert.ok(byWord("ufjelg").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("ufjelg").sources[0].url,"https://naob.no/ordbok/ufjelg");assert.equal(byWord("ufjelg").lexical.etymology_sources.length,1);
assert.equal(byWord("ufiks").status,"kildekontrollert");assert.ok(byWord("ufiks").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("ufiks").sources[0].url,"https://naob.no/ordbok/ufiks");assert.equal(byWord("ufiks").lexical.etymology_sources.length,1);
assert.equal(byWord("skral").status,"kildekontrollert");assert.ok(byWord("skral").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("skral").sources[0].url,"https://naob.no/ordbok/skral");assert.equal(byWord("skral").lexical.etymology_sources.length,1);
assert.equal(byWord("korpulent").status,"kildekontrollert");assert.ok(byWord("korpulent").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("korpulent").sources[0].url,"https://naob.no/ordbok/korpulent");assert.equal(byWord("korpulent").lexical.etymology_sources.length,1);
assert.equal(byWord("røslig").status,"kildekontrollert");assert.ok(byWord("røslig").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("røslig").sources[0].url,"https://naob.no/ordbok/r%C3%B8slig");assert.equal(byWord("røslig").lexical.etymology_sources.length,1);
assert.equal(byWord("ullen").status,"kildekontrollert");assert.ok(byWord("ullen").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("ullen").sources[0].url,"https://naob.no/ordbok/ullen");assert.equal(byWord("ullen").lexical.etymology_sources.length,1);
assert.equal(byWord("tarvelig").status,"kildekontrollert");assert.ok(byWord("tarvelig").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("tarvelig").sources[0].url,"https://naob.no/ordbok/tarvelig");assert.equal(byWord("tarvelig").lexical.etymology_sources.length,1);
assert.equal(byWord("kolerisk").status,"kildekontrollert");assert.ok(byWord("kolerisk").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("kolerisk").sources[0].url,"https://naob.no/ordbok/kolerisk");assert.equal(byWord("kolerisk").lexical.etymology_sources.length,1);
assert.equal(byWord("eksaltert").status,"kildekontrollert");assert.ok(byWord("eksaltert").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("eksaltert").sources[0].url,"https://naob.no/ordbok/eksaltert");assert.equal(byWord("eksaltert").lexical.etymology_sources.length,1);
assert.equal(byWord("vimsete").status,"kildekontrollert");assert.ok(byWord("vimsete").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("vimsete").sources[0].url,"https://naob.no/ordbok/vimsete");assert.equal(byWord("vimsete").lexical.etymology_sources.length,1);
assert.equal(byWord("småskåren").status,"kildekontrollert");assert.ok(byWord("småskåren").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("småskåren").sources[0].url,"https://naob.no/ordbok/sm%C3%A5sk%C3%A5ren");assert.equal(byWord("småskåren").lexical.etymology_sources.length,1);
assert.equal(byWord("snusfornuftig").status,"kildekontrollert");assert.ok(byWord("snusfornuftig").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("snusfornuftig").sources[0].url,"https://naob.no/ordbok/snusfornuftig");assert.equal(byWord("snusfornuftig").lexical.etymology_sources.length,1);
assert.equal(byWord("ærgjerrig").status,"kildekontrollert");assert.ok(byWord("ærgjerrig").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("ærgjerrig").sources[0].url,"https://naob.no/ordbok/%C3%A6rgjerrig");assert.equal(byWord("ærgjerrig").lexical.etymology_sources.length,1);
assert.equal(byWord("livsbejaende").status,"kildekontrollert");assert.ok(byWord("livsbejaende").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("livsbejaende").sources[0].url,"https://naob.no/ordbok/livsbejaende");assert.equal(byWord("livsbejaende").lexical.etymology_sources.length,1);
assert.equal(byWord("klanderverdig").status,"kildekontrollert");assert.ok(byWord("klanderverdig").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("klanderverdig").sources[0].url,"https://naob.no/ordbok/klanderverdig");assert.equal(byWord("klanderverdig").lexical.etymology_sources.length,1);
assert.equal(byWord("ubetalelig").status,"kildekontrollert");assert.ok(byWord("ubetalelig").lexical.word_classes.includes("adjektiv"));assert.equal(byWord("ubetalelig").sources[0].url,"https://naob.no/ordbok/ubetalelig");assert.equal(byWord("ubetalelig").lexical.etymology_sources.length,1);
assert.match(byWord("tarvelig").meaning,/nødvendige/);
assert.match(byWord("guffent").meaning,/Intetkjønnsformen/);
assert.match(byWord("ullen").meaning,/uklare/);
assert.ok(data.meaning_groups.slice(132,137).every(g=>g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V31: filosofiske, vitenskapelige og samfunnsfaglige begreper
assert.equal(data.meaning_groups.slice(137,142).length,5);
assert.equal(data.meaning_groups.slice(137,142).flatMap(g=>g.members).length,25);
assert.equal(byWord("amor fati").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("amor fati").lexical.word_classes),["uttrykk"]);assert.equal(byWord("amor fati").sources[0].url,"https://snl.no/amor_fati");assert.equal(byWord("amor fati").lexical.etymology_sources.length,1);
assert.equal(byWord("animal laborans").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("animal laborans").lexical.word_classes),["uttrykk"]);assert.equal(byWord("animal laborans").sources[0].url,"https://snl.no/Hannah_Arendt");assert.equal(byWord("animal laborans").lexical.etymology_sources.length,0);
assert.equal(byWord("homo faber").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("homo faber").lexical.word_classes),["uttrykk"]);assert.equal(byWord("homo faber").sources[0].url,"https://snl.no/homo_faber");assert.equal(byWord("homo faber").lexical.etymology_sources.length,1);
assert.equal(byWord("cogito, ergo sum").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("cogito, ergo sum").lexical.word_classes),["uttrykk"]);assert.equal(byWord("cogito, ergo sum").sources[0].url,"https://snl.no/Cogito%2C_ergo_sum");assert.equal(byWord("cogito, ergo sum").lexical.etymology_sources.length,1);
assert.equal(byWord("fenomenal").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("fenomenal").lexical.word_classes),["adjektiv"]);assert.equal(byWord("fenomenal").sources[0].url,"https://naob.no/ordbok/fenomenal");assert.equal(byWord("fenomenal").lexical.etymology_sources.length,1);
assert.equal(byWord("deiktisk").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("deiktisk").lexical.word_classes),["adjektiv"]);assert.equal(byWord("deiktisk").sources[0].url,"https://naob.no/ordbok/deiktisk");assert.equal(byWord("deiktisk").lexical.etymology_sources.length,1);
assert.equal(byWord("idiomatisk uttrykk").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("idiomatisk uttrykk").lexical.word_classes),["uttrykk"]);assert.equal(byWord("idiomatisk uttrykk").sources[0].url,"https://naob.no/ordbok/idiomatisk");assert.equal(byWord("idiomatisk uttrykk").lexical.etymology_sources.length,0);
assert.equal(byWord("didaktikk").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("didaktikk").lexical.word_classes),["substantiv"]);assert.equal(byWord("didaktikk").sources[0].url,"https://naob.no/ordbok/didaktikk");assert.equal(byWord("didaktikk").lexical.etymology_sources.length,1);
assert.equal(byWord("stråmann").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("stråmann").lexical.word_classes),["substantiv"]);assert.equal(byWord("stråmann").sources[0].url,"https://naob.no/ordbok/str%C3%A5mann");assert.equal(byWord("stråmann").lexical.etymology_sources.length,0);
assert.equal(byWord("summa summarum").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("summa summarum").lexical.word_classes),["uttrykk"]);assert.equal(byWord("summa summarum").sources[0].url,"https://snl.no/summa_summarum");assert.equal(byWord("summa summarum").lexical.etymology_sources.length,1);
assert.equal(byWord("aritmetikk").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("aritmetikk").lexical.word_classes),["substantiv"]);assert.equal(byWord("aritmetikk").sources[0].url,"https://naob.no/ordbok/aritmetikk");assert.equal(byWord("aritmetikk").lexical.etymology_sources.length,1);
assert.equal(byWord("kartesisk").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("kartesisk").lexical.word_classes),["adjektiv"]);assert.equal(byWord("kartesisk").sources[0].url,"https://naob.no/ordbok/kartesisk");assert.equal(byWord("kartesisk").lexical.etymology_sources.length,0);
assert.equal(byWord("tangential").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("tangential").lexical.word_classes),["adjektiv"]);assert.equal(byWord("tangential").sources[0].url,"https://naob.no/ordbok/tangential");assert.equal(byWord("tangential").lexical.etymology_sources.length,1);
assert.equal(byWord("synapse").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("synapse").lexical.word_classes),["substantiv"]);assert.equal(byWord("synapse").sources[0].url,"https://naob.no/ordbok/synapse");assert.equal(byWord("synapse").lexical.etymology_sources.length,1);
assert.equal(byWord("metallurg").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("metallurg").lexical.word_classes),["substantiv"]);assert.equal(byWord("metallurg").sources[0].url,"https://naob.no/ordbok/metallurg");assert.equal(byWord("metallurg").lexical.etymology_sources.length,1);
assert.equal(byWord("aktivum").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("aktivum").lexical.word_classes),["substantiv"]);assert.equal(byWord("aktivum").sources[0].url,"https://naob.no/ordbok/aktivum");assert.equal(byWord("aktivum").lexical.etymology_sources.length,1);
assert.equal(byWord("solvent").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("solvent").lexical.word_classes),["adjektiv"]);assert.equal(byWord("solvent").sources[0].url,"https://snl.no/solvent");assert.equal(byWord("solvent").lexical.etymology_sources.length,0);
assert.equal(byWord("soliditet").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("soliditet").lexical.word_classes),["substantiv"]);assert.equal(byWord("soliditet").sources[0].url,"https://naob.no/ordbok/soliditet");assert.equal(byWord("soliditet").lexical.etymology_sources.length,1);
assert.equal(byWord("bonitet").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("bonitet").lexical.word_classes),["substantiv"]);assert.equal(byWord("bonitet").sources[0].url,"https://naob.no/ordbok/bonitet");assert.equal(byWord("bonitet").lexical.etymology_sources.length,1);
assert.equal(byWord("forholdsmessig").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("forholdsmessig").lexical.word_classes),["adjektiv","adverb"]);assert.equal(byWord("forholdsmessig").sources[0].url,"https://naob.no/ordbok/forholdsmessig");assert.equal(byWord("forholdsmessig").lexical.etymology_sources.length,1);
assert.equal(byWord("modus vivendi").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("modus vivendi").lexical.word_classes),["uttrykk"]);assert.equal(byWord("modus vivendi").sources[0].url,"https://snl.no/modus_vivendi");assert.equal(byWord("modus vivendi").lexical.etymology_sources.length,1);
assert.equal(byWord("inappellabel").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("inappellabel").lexical.word_classes),["adjektiv"]);assert.equal(byWord("inappellabel").sources[0].url,"https://naob.no/ordbok/inappellabel");assert.equal(byWord("inappellabel").lexical.etymology_sources.length,1);
assert.equal(byWord("limbo").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("limbo").lexical.word_classes),["substantiv"]);assert.equal(byWord("limbo").sources[0].url,"https://snl.no/limbo");assert.equal(byWord("limbo").lexical.etymology_sources.length,1);
assert.equal(byWord("mammon").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("mammon").lexical.word_classes),["substantiv"]);assert.equal(byWord("mammon").sources[0].url,"https://naob.no/ordbok/mammon");assert.equal(byWord("mammon").lexical.etymology_sources.length,1);
assert.equal(byWord("via dolorosa").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("via dolorosa").lexical.word_classes),["substantiv"]);assert.equal(byWord("via dolorosa").sources[0].url,"https://naob.no/ordbok/via_dolorosa");assert.equal(byWord("via dolorosa").lexical.etymology_sources.length,1);
assert.match(byWord("animal laborans").meaning,/Arendt/);
assert.match(byWord("limbo").meaning,/aldri del av offisiell lære/);
assert.ok(data.meaning_groups.slice(137,142).every(g=>g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V32: kropp, helse og bevissthet
assert.equal(data.meaning_groups.slice(142,147).length,5);
assert.equal(data.meaning_groups.slice(142,147).flatMap(g=>g.members).length,25);
assert.equal(byWord("fantomsmerter").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("fantomsmerter").lexical.word_classes),["substantiv"]);assert.equal(byWord("fantomsmerter").sources[0].url,"https://naob.no/ordbok/fantomsmerte");assert.equal(byWord("fantomsmerter").lexical.etymology_sources.length,1);
assert.equal(byWord("høyfeber").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("høyfeber").lexical.word_classes),["substantiv"]);assert.equal(byWord("høyfeber").sources[0].url,"https://naob.no/ordbok/h%C3%B8yfeber");assert.equal(byWord("høyfeber").lexical.etymology_sources.length,1);
assert.equal(byWord("høysnue").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("høysnue").lexical.word_classes),["substantiv"]);assert.equal(byWord("høysnue").sources[0].url,"https://naob.no/ordbok/h%C3%B8ysnue");assert.equal(byWord("høysnue").lexical.etymology_sources.length,1);
assert.equal(byWord("profylaktisk").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("profylaktisk").lexical.word_classes),["adjektiv"]);assert.equal(byWord("profylaktisk").sources[0].url,"https://naob.no/ordbok/profylaktisk");assert.equal(byWord("profylaktisk").lexical.etymology_sources.length,1);
assert.equal(byWord("veneriske sykdommer").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("veneriske sykdommer").lexical.word_classes),["uttrykk"]);assert.equal(byWord("veneriske sykdommer").sources[0].url,"https://sml.snl.no/veneriske_sykdommer");assert.equal(byWord("veneriske sykdommer").lexical.etymology_sources.length,0);
assert.equal(byWord("somnolent").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("somnolent").lexical.word_classes),["adjektiv"]);assert.equal(byWord("somnolent").sources[0].url,"https://sml.snl.no/bevissthetsforstyrrelse");assert.equal(byWord("somnolent").lexical.etymology_sources.length,0);
assert.equal(byWord("soporøs").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("soporøs").lexical.word_classes),["adjektiv"]);assert.equal(byWord("soporøs").sources[0].url,"https://sml.snl.no/bevissthetsforstyrrelse");assert.equal(byWord("soporøs").lexical.etymology_sources.length,0);
assert.equal(byWord("stuporøs").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("stuporøs").lexical.word_classes),["adjektiv"]);assert.equal(byWord("stuporøs").sources[0].url,"https://sml.snl.no/bevissthetsforstyrrelse");assert.equal(byWord("stuporøs").lexical.etymology_sources.length,0);
assert.equal(byWord("komatøs").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("komatøs").lexical.word_classes),["adjektiv"]);assert.equal(byWord("komatøs").sources[0].url,"https://naob.no/ordbok/komat%C3%B8s");assert.equal(byWord("komatøs").lexical.etymology_sources.length,1);
assert.equal(byWord("raptus").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("raptus").lexical.word_classes),["substantiv"]);assert.equal(byWord("raptus").sources[0].url,"https://naob.no/ordbok/raptus");assert.equal(byWord("raptus").lexical.etymology_sources.length,1);
assert.equal(byWord("tæring").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("tæring").lexical.word_classes),["substantiv"]);assert.equal(byWord("tæring").sources[0].url,"https://naob.no/ordbok/t%C3%A6ring");assert.equal(byWord("tæring").lexical.etymology_sources.length,1);
assert.equal(byWord("vitalitet").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("vitalitet").lexical.word_classes),["substantiv"]);assert.equal(byWord("vitalitet").sources[0].url,"https://naob.no/ordbok/vitalitet");assert.equal(byWord("vitalitet").lexical.etymology_sources.length,1);
assert.equal(byWord("skavanker").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("skavanker").lexical.word_classes),["substantiv"]);assert.equal(byWord("skavanker").sources[0].url,"https://naob.no/ordbok/skavank");assert.equal(byWord("skavanker").lexical.etymology_sources.length,1);
assert.equal(byWord("pjusk").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("pjusk").lexical.word_classes),["adjektiv"]);assert.equal(byWord("pjusk").sources[0].url,"https://naob.no/ordbok/pjusk_2");assert.equal(byWord("pjusk").lexical.etymology_sources.length,1);
assert.equal(byWord("kry").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("kry").lexical.word_classes),["adjektiv"]);assert.equal(byWord("kry").sources[0].url,"https://naob.no/ordbok/kry_2");assert.equal(byWord("kry").lexical.etymology_sources.length,1);
assert.equal(byWord("korporlig").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("korporlig").lexical.word_classes),["adjektiv"]);assert.equal(byWord("korporlig").sources[0].url,"https://naob.no/ordbok/korporlig");assert.equal(byWord("korporlig").lexical.etymology_sources.length,1);
assert.equal(byWord("nødtørft").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("nødtørft").lexical.word_classes),["substantiv"]);assert.equal(byWord("nødtørft").sources[0].url,"https://naob.no/ordbok/n%C3%B8dt%C3%B8rft");assert.equal(byWord("nødtørft").lexical.etymology_sources.length,1);
assert.equal(byWord("krepere").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("krepere").lexical.word_classes),["verb"]);assert.equal(byWord("krepere").sources[0].url,"https://naob.no/ordbok/krepere");assert.equal(byWord("krepere").lexical.etymology_sources.length,1);
assert.equal(byWord("nesegrus").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("nesegrus").lexical.word_classes),["adverb"]);assert.equal(byWord("nesegrus").sources[0].url,"https://naob.no/ordbok/nesegrus");assert.equal(byWord("nesegrus").lexical.etymology_sources.length,1);
assert.equal(byWord("pladask").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("pladask").lexical.word_classes),["interjeksjon","adverb"]);assert.equal(byWord("pladask").sources[0].url,"https://naob.no/ordbok/pladask");assert.equal(byWord("pladask").lexical.etymology_sources.length,1);
assert.equal(byWord("nesestyver").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("nesestyver").lexical.word_classes),["substantiv"]);assert.equal(byWord("nesestyver").sources[0].url,"https://naob.no/ordbok/nesestyver");assert.equal(byWord("nesestyver").lexical.etymology_sources.length,0);
assert.equal(byWord("ørefik").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("ørefik").lexical.word_classes),["substantiv"]);assert.equal(byWord("ørefik").sources[0].url,"https://naob.no/ordbok/%C3%B8refik");assert.equal(byWord("ørefik").lexical.etymology_sources.length,1);
assert.equal(byWord("basketak").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("basketak").lexical.word_classes),["substantiv"]);assert.equal(byWord("basketak").sources[0].url,"https://naob.no/ordbok/basketak");assert.equal(byWord("basketak").lexical.etymology_sources.length,1);
assert.equal(byWord("gåsegang").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("gåsegang").lexical.word_classes),["substantiv"]);assert.equal(byWord("gåsegang").sources[0].url,"https://naob.no/ordbok/g%C3%A5segang");assert.equal(byWord("gåsegang").lexical.etymology_sources.length,0);
assert.equal(byWord("tafatt").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("tafatt").lexical.word_classes),["adjektiv"]);assert.equal(byWord("tafatt").sources[0].url,"https://naob.no/ordbok/tafatt_1");assert.equal(byWord("tafatt").lexical.etymology_sources.length,1);
assert.match(byWord("stuporøs").meaning,/psykiske årsaker/);
assert.match(byWord("tæring").meaning,/tuberkulose/);
assert.ok(data.meaning_groups.slice(142,147).every(g=>g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V33 – historiske talemåter og litterære uttrykk
assert.equal(byWord("der ligger hunden begravet").status,"kildekontrollert");assert.equal(byWord("der ligger hunden begravet").sources[0].url,"https://naob.no/ordbok/hund");assert.equal(byWord("der ligger hunden begravet").lexical.etymology_sources.length,0);
assert.equal(byWord("ha svin på skogen").status,"kildekontrollert");assert.equal(byWord("ha svin på skogen").sources[0].url,"https://naob.no/ordbok/svin");assert.equal(byWord("ha svin på skogen").lexical.etymology_sources.length,0);
assert.equal(byWord("ulv i fåreklær").status,"kildekontrollert");assert.equal(byWord("ulv i fåreklær").sources[0].url,"https://naob.no/ordbok/f%C3%A5rekl%C3%A6r");assert.equal(byWord("ulv i fåreklær").lexical.etymology_sources.length,0);
assert.equal(byWord("kreti og pleti").status,"kildekontrollert");assert.equal(byWord("kreti og pleti").sources[0].url,"https://naob.no/ordbok/kreti");assert.equal(byWord("kreti og pleti").lexical.etymology_sources.length,1);
assert.equal(byWord("skille klinten fra hveten").status,"kildekontrollert");assert.equal(byWord("skille klinten fra hveten").sources[0].url,"https://naob.no/ordbok/hvete");assert.equal(byWord("skille klinten fra hveten").lexical.etymology_sources.length,0);
assert.equal(byWord("bite i gresset").status,"kildekontrollert");assert.equal(byWord("bite i gresset").sources[0].url,"https://naob.no/ordbok/bite_4");assert.equal(byWord("bite i gresset").lexical.etymology_sources.length,1);
assert.equal(byWord("gå i hundene").status,"kildekontrollert");assert.equal(byWord("gå i hundene").sources[0].url,"https://naob.no/ordbok/hund");assert.equal(byWord("gå i hundene").lexical.etymology_sources.length,1);
assert.equal(byWord("fra asken til ilden").status,"kildekontrollert");assert.equal(byWord("fra asken til ilden").sources[0].url,"https://naob.no/ordbok/aske");assert.equal(byWord("fra asken til ilden").lexical.etymology_sources.length,0);
assert.equal(byWord("i grevens tid").status,"kildekontrollert");assert.equal(byWord("i grevens tid").sources[0].url,"https://naob.no/ordbok/grever");assert.equal(byWord("i grevens tid").lexical.etymology_sources.length,1);
assert.equal(byWord("falle mellom to stoler").status,"kildekontrollert");assert.equal(byWord("falle mellom to stoler").sources[0].url,"https://naob.no/ordbok/stol");assert.equal(byWord("falle mellom to stoler").lexical.etymology_sources.length,0);
assert.equal(byWord("bære nag").status,"kildekontrollert");assert.equal(byWord("bære nag").sources[0].url,"https://naob.no/ordbok/nag");assert.equal(byWord("bære nag").lexical.etymology_sources.length,0);
assert.equal(byWord("det glatte lag").status,"kildekontrollert");assert.equal(byWord("det glatte lag").sources[0].url,"https://naob.no/ordbok/lag_1");assert.equal(byWord("det glatte lag").lexical.etymology_sources.length,1);
assert.equal(byWord("få sitt pass påskrevet").status,"kildekontrollert");assert.equal(byWord("få sitt pass påskrevet").sources[0].url,"https://naob.no/ordbok/pass_3");assert.equal(byWord("få sitt pass påskrevet").lexical.etymology_sources.length,0);
assert.equal(byWord("rette baker for smed").status,"kildekontrollert");assert.equal(byWord("rette baker for smed").sources[0].url,"https://naob.no/ordbok/rette_1");assert.equal(byWord("rette baker for smed").lexical.etymology_sources.length,1);
assert.equal(byWord("krype til korset").status,"kildekontrollert");assert.equal(byWord("krype til korset").sources[0].url,"https://naob.no/ordbok/kors");assert.equal(byWord("krype til korset").lexical.etymology_sources.length,1);
assert.equal(byWord("diskutere pavens skjegg").status,"kildekontrollert");assert.equal(byWord("diskutere pavens skjegg").sources[0].url,"https://naob.no/ordbok/pave_2");assert.equal(byWord("diskutere pavens skjegg").lexical.etymology_sources.length,0);
assert.equal(byWord("gå over bekken etter vann").status,"kildekontrollert");assert.equal(byWord("gå over bekken etter vann").sources[0].url,"https://naob.no/ordbok/bekker");assert.equal(byWord("gå over bekken etter vann").lexical.etymology_sources.length,0);
assert.equal(byWord("legge hodet i bløt").status,"kildekontrollert");assert.equal(byWord("legge hodet i bløt").sources[0].url,"https://naob.no/ordbok/bl%C3%B8t_2");assert.equal(byWord("legge hodet i bløt").lexical.etymology_sources.length,0);
assert.equal(byWord("male fanden på veggen").status,"kildekontrollert");assert.equal(byWord("male fanden på veggen").sources[0].url,"https://naob.no/ordbok/fanden");assert.equal(byWord("male fanden på veggen").lexical.etymology_sources.length,1);
assert.equal(byWord("kaste perler for svin").status,"kildekontrollert");assert.equal(byWord("kaste perler for svin").sources[0].url,"https://naob.no/ordbok/perle_2");assert.equal(byWord("kaste perler for svin").lexical.etymology_sources.length,1);
assert.equal(byWord("brask og bram").status,"kildekontrollert");assert.equal(byWord("brask og bram").sources[0].url,"https://naob.no/ordbok/brask_2");assert.equal(byWord("brask og bram").lexical.etymology_sources.length,0);
assert.equal(byWord("en fjær i hatten").status,"kildekontrollert");assert.equal(byWord("en fjær i hatten").sources[0].url,"https://naob.no/ordbok/fj%C3%A6r_2");assert.equal(byWord("en fjær i hatten").lexical.etymology_sources.length,0);
assert.equal(byWord("full som en alke").status,"kildekontrollert");assert.equal(byWord("full som en alke").sources[0].url,"https://naob.no/ordbok/alke");assert.equal(byWord("full som en alke").lexical.etymology_sources.length,1);
assert.equal(byWord("få blod på tann").status,"kildekontrollert");assert.equal(byWord("få blod på tann").sources[0].url,"https://naob.no/ordbok/blod");assert.equal(byWord("få blod på tann").lexical.etymology_sources.length,1);
assert.equal(byWord("last og brast").status,"kildekontrollert");assert.equal(byWord("last og brast").sources[0].url,"https://naob.no/ordbok/last_2");assert.equal(byWord("last og brast").lexical.etymology_sources.length,1);
assert.ok(data.meaning_groups.slice(147,152).every(g=>g.members.length===5&&g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));
assert.match(byWord("i grevens tid").lexical.etymology,/ikke entydig/);
assert.match(byWord("rette baker for smed").lexical.etymology,/Wessel/);

// V34 – milepæl 750, eldre litterære ord
assert.equal(byWord("bese").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("bese").lexical.word_classes),["verb"]);assert.equal(byWord("bese").sources[0].url,"https://naob.no/ordbok/bese");assert.equal(byWord("bese").lexical.etymology_sources.length,1);
assert.equal(byWord("eksaltere").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("eksaltere").lexical.word_classes),["verb"]);assert.equal(byWord("eksaltere").sources[0].url,"https://naob.no/ordbok/eksaltere");assert.equal(byWord("eksaltere").lexical.etymology_sources.length,1);
assert.equal(byWord("hilde").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("hilde").lexical.word_classes),["verb"]);assert.equal(byWord("hilde").sources[0].url,"https://naob.no/ordbok/hilde");assert.equal(byWord("hilde").lexical.etymology_sources.length,1);
assert.equal(byWord("kulse").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("kulse").lexical.word_classes),["verb"]);assert.equal(byWord("kulse").sources[0].url,"https://naob.no/ordbok/kulse");assert.equal(byWord("kulse").lexical.etymology_sources.length,1);
assert.equal(byWord("vederfares").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("vederfares").lexical.word_classes),["verb"]);assert.equal(byWord("vederfares").sources[0].url,"https://naob.no/ordbok/vederfares");assert.equal(byWord("vederfares").lexical.etymology_sources.length,1);
assert.equal(byWord("ubehøvlet").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("ubehøvlet").lexical.word_classes),["adjektiv"]);assert.equal(byWord("ubehøvlet").sources[0].url,"https://naob.no/ordbok/ubeh%C3%B8vlet");assert.equal(byWord("ubehøvlet").lexical.etymology_sources.length,1);
assert.equal(byWord("oppesen").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("oppesen").lexical.word_classes),["adjektiv"]);assert.equal(byWord("oppesen").sources[0].url,"https://naob.no/ordbok/oppesen");assert.equal(byWord("oppesen").lexical.etymology_sources.length,1);
assert.equal(byWord("gemen").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("gemen").lexical.word_classes),["adjektiv"]);assert.equal(byWord("gemen").sources[0].url,"https://naob.no/ordbok/gemen_1");assert.equal(byWord("gemen").lexical.etymology_sources.length,1);
assert.equal(byWord("lumpent").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("lumpent").lexical.word_classes),["adjektiv"]);assert.equal(byWord("lumpent").sources[0].url,"https://naob.no/ordbok/lumpen");assert.equal(byWord("lumpent").lexical.etymology_sources.length,1);
assert.equal(byWord("tøylesløs").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("tøylesløs").lexical.word_classes),["adjektiv"]);assert.equal(byWord("tøylesløs").sources[0].url,"https://naob.no/ordbok/t%C3%B8ylesl%C3%B8s");assert.equal(byWord("tøylesløs").lexical.etymology_sources.length,1);
assert.equal(byWord("alderstegent").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("alderstegent").lexical.word_classes),["adjektiv"]);assert.equal(byWord("alderstegent").sources[0].url,"https://naob.no/ordbok/alderstegen");assert.equal(byWord("alderstegent").lexical.etymology_sources.length,1);
assert.equal(byWord("fortredelig").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("fortredelig").lexical.word_classes),["adjektiv"]);assert.equal(byWord("fortredelig").sources[0].url,"https://naob.no/ordbok/fortredelig");assert.equal(byWord("fortredelig").lexical.etymology_sources.length,1);
assert.equal(byWord("forbasket").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("forbasket").lexical.word_classes),["adjektiv"]);assert.equal(byWord("forbasket").sources[0].url,"https://naob.no/ordbok/forbasket");assert.equal(byWord("forbasket").lexical.etymology_sources.length,1);
assert.equal(byWord("durabelig").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("durabelig").lexical.word_classes),["adjektiv"]);assert.equal(byWord("durabelig").sources[0].url,"https://naob.no/ordbok/durabelig");assert.equal(byWord("durabelig").lexical.etymology_sources.length,1);
assert.equal(byWord("ubefestet").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("ubefestet").lexical.word_classes),["adjektiv"]);assert.equal(byWord("ubefestet").sources[0].url,"https://naob.no/ordbok/ubefestet");assert.equal(byWord("ubefestet").lexical.etymology_sources.length,1);
assert.equal(byWord("ramsalt").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("ramsalt").lexical.word_classes),["adjektiv"]);assert.equal(byWord("ramsalt").sources[0].url,"https://naob.no/ordbok/ramsalt");assert.equal(byWord("ramsalt").lexical.etymology_sources.length,1);
assert.equal(byWord("ubesudlet").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("ubesudlet").lexical.word_classes),["adjektiv"]);assert.equal(byWord("ubesudlet").sources[0].url,"https://naob.no/ordbok/ubesudlet");assert.equal(byWord("ubesudlet").lexical.etymology_sources.length,1);
assert.equal(byWord("ugjenkallelig").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("ugjenkallelig").lexical.word_classes),["adjektiv"]);assert.equal(byWord("ugjenkallelig").sources[0].url,"https://naob.no/ordbok/ugjenkallelig");assert.equal(byWord("ugjenkallelig").lexical.etymology_sources.length,1);
assert.equal(byWord("utspjåket").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("utspjåket").lexical.word_classes),["adjektiv"]);assert.equal(byWord("utspjåket").sources[0].url,"https://naob.no/ordbok/utspj%C3%A5ket");assert.equal(byWord("utspjåket").lexical.etymology_sources.length,1);
assert.equal(byWord("vederstyggelig").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("vederstyggelig").lexical.word_classes),["adjektiv"]);assert.equal(byWord("vederstyggelig").sources[0].url,"https://naob.no/ordbok/vederstyggelig");assert.equal(byWord("vederstyggelig").lexical.etymology_sources.length,1);
assert.equal(byWord("renkespill").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("renkespill").lexical.word_classes),["substantiv"]);assert.equal(byWord("renkespill").sources[0].url,"https://naob.no/ordbok/renkespill");assert.equal(byWord("renkespill").lexical.etymology_sources.length,1);
assert.equal(byWord("slendrian").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("slendrian").lexical.word_classes),["substantiv"]);assert.equal(byWord("slendrian").sources[0].url,"https://naob.no/ordbok/slendrian");assert.equal(byWord("slendrian").lexical.etymology_sources.length,1);
assert.equal(byWord("reprimande").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("reprimande").lexical.word_classes),["substantiv"]);assert.equal(byWord("reprimande").sources[0].url,"https://naob.no/ordbok/reprimande");assert.equal(byWord("reprimande").lexical.etymology_sources.length,1);
assert.equal(byWord("virak").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("virak").lexical.word_classes),["substantiv"]);assert.equal(byWord("virak").sources[0].url,"https://naob.no/ordbok/virak");assert.equal(byWord("virak").lexical.etymology_sources.length,1);
assert.equal(byWord("tumulter").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("tumulter").lexical.word_classes),["substantiv"]);assert.equal(byWord("tumulter").sources[0].url,"https://naob.no/ordbok/tumult");assert.equal(byWord("tumulter").lexical.etymology_sources.length,1);
assert.match(byWord("oppesen").lexical.etymology,/Usikkert/);
assert.match(byWord("virak").meaning,/røkelse/);
assert.ok(!byWord("kulse").review_flags.includes("uavklart_form"));
assert.ok(data.meaning_groups.slice(152,157).every(g=>g.members.length===5&&g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V35 – substantiver, kulturhistorie og personbetegnelser
assert.equal(byWord("nikkedukke").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("nikkedukke").lexical.word_classes),["substantiv"]);assert.equal(byWord("nikkedukke").sources[0].url,"https://naob.no/ordbok/nikkedukke");assert.equal(byWord("nikkedukke").lexical.etymology_sources.length,0);
assert.equal(byWord("suppegjøk").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("suppegjøk").lexical.word_classes),["substantiv"]);assert.equal(byWord("suppegjøk").sources[0].url,"https://naob.no/ordbok/suppegj%C3%B8k");assert.equal(byWord("suppegjøk").lexical.etymology_sources.length,1);
assert.equal(byWord("kronidiot").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("kronidiot").lexical.word_classes),["substantiv"]);assert.equal(byWord("kronidiot").sources[0].url,"https://naob.no/ordbok/kronidiot");assert.equal(byWord("kronidiot").lexical.etymology_sources.length,1);
assert.equal(byWord("kjøtthue").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("kjøtthue").lexical.word_classes),["substantiv"]);assert.equal(byWord("kjøtthue").sources[0].url,"https://naob.no/ordbok/kj%C3%B8tthode");assert.equal(byWord("kjøtthue").lexical.etymology_sources.length,1);
assert.equal(byWord("beinrangel").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("beinrangel").lexical.word_classes),["substantiv"]);assert.equal(byWord("beinrangel").sources[0].url,"https://naob.no/ordbok/benrangel");assert.equal(byWord("beinrangel").lexical.etymology_sources.length,1);
assert.equal(byWord("knekt").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("knekt").lexical.word_classes),["substantiv"]);assert.equal(byWord("knekt").sources[0].url,"https://naob.no/ordbok/knekt");assert.equal(byWord("knekt").lexical.etymology_sources.length,1);
assert.equal(byWord("kasjott").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("kasjott").lexical.word_classes),["substantiv"]);assert.equal(byWord("kasjott").sources[0].url,"https://naob.no/ordbok/kachot");assert.equal(byWord("kasjott").lexical.etymology_sources.length,1);
assert.equal(byWord("geledd").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("geledd").lexical.word_classes),["substantiv"]);assert.equal(byWord("geledd").sources[0].url,"https://naob.no/ordbok/geledd");assert.equal(byWord("geledd").lexical.etymology_sources.length,1);
assert.equal(byWord("spanskrør").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("spanskrør").lexical.word_classes),["substantiv"]);assert.equal(byWord("spanskrør").sources[0].url,"https://naob.no/ordbok/spanskr%C3%B8r");assert.equal(byWord("spanskrør").lexical.etymology_sources.length,1);
assert.equal(byWord("lusing").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("lusing").lexical.word_classes),["substantiv"]);assert.equal(byWord("lusing").sources[0].url,"https://naob.no/ordbok/lusing");assert.equal(byWord("lusing").lexical.etymology_sources.length,1);
assert.equal(byWord("muskedunder").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("muskedunder").lexical.word_classes),["substantiv"]);assert.equal(byWord("muskedunder").sources[0].url,"https://naob.no/ordbok/muskedunder");assert.equal(byWord("muskedunder").lexical.etymology_sources.length,1);
assert.equal(byWord("florett").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("florett").lexical.word_classes),["substantiv"]);assert.equal(byWord("florett").sources[0].url,"https://naob.no/ordbok/florett_2");assert.equal(byWord("florett").lexical.etymology_sources.length,1);
assert.equal(byWord("konfetti").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("konfetti").lexical.word_classes),["substantiv"]);assert.equal(byWord("konfetti").sources[0].url,"https://naob.no/ordbok/konfetti");assert.equal(byWord("konfetti").lexical.etymology_sources.length,1);
assert.equal(byWord("serpentiner").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("serpentiner").lexical.word_classes),["substantiv"]);assert.equal(byWord("serpentiner").sources[0].url,"https://naob.no/ordbok/serpentin_1");assert.equal(byWord("serpentiner").lexical.etymology_sources.length,1);
assert.equal(byWord("vardøgger").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("vardøgger").lexical.word_classes),["substantiv"]);assert.equal(byWord("vardøgger").sources[0].url,"https://naob.no/ordbok/vard%C3%B8ger");assert.equal(byWord("vardøgger").lexical.etymology_sources.length,1);
assert.equal(byWord("furore").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("furore").lexical.word_classes),["substantiv"]);assert.equal(byWord("furore").sources[0].url,"https://naob.no/ordbok/furore");assert.equal(byWord("furore").lexical.etymology_sources.length,1);
assert.equal(byWord("brudulje").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("brudulje").lexical.word_classes),["substantiv"]);assert.equal(byWord("brudulje").sources[0].url,"https://naob.no/ordbok/brudulje");assert.equal(byWord("brudulje").lexical.etymology_sources.length,1);
assert.equal(byWord("eskapader").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("eskapader").lexical.word_classes),["substantiv"]);assert.equal(byWord("eskapader").sources[0].url,"https://naob.no/ordbok/Eskapade");assert.equal(byWord("eskapader").lexical.etymology_sources.length,1);
assert.equal(byWord("fantestreker").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("fantestreker").lexical.word_classes),["substantiv"]);assert.equal(byWord("fantestreker").sources[0].url,"https://naob.no/ordbok/fantestrek");assert.equal(byWord("fantestreker").lexical.etymology_sources.length,1);
assert.equal(byWord("ramaskrik").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("ramaskrik").lexical.word_classes),["substantiv"]);assert.equal(byWord("ramaskrik").sources[0].url,"https://naob.no/ordbok/ramaskrik");assert.equal(byWord("ramaskrik").lexical.etymology_sources.length,1);
assert.equal(byWord("gringo").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("gringo").lexical.word_classes),["substantiv"]);assert.equal(byWord("gringo").sources[0].url,"https://naob.no/ordbok/gringo");assert.equal(byWord("gringo").lexical.etymology_sources.length,1);
assert.equal(byWord("cockney").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("cockney").lexical.word_classes),["substantiv"]);assert.equal(byWord("cockney").sources[0].url,"https://naob.no/ordbok/cockney_1");assert.equal(byWord("cockney").lexical.etymology_sources.length,1);
assert.equal(byWord("økenavn").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("økenavn").lexical.word_classes),["substantiv"]);assert.equal(byWord("økenavn").sources[0].url,"https://naob.no/ordbok/auki");assert.equal(byWord("økenavn").lexical.etymology_sources.length,1);
assert.equal(byWord("kronasjer").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("kronasjer").lexical.word_classes),["substantiv"]);assert.equal(byWord("kronasjer").sources[0].url,"https://naob.no/ordbok/kronasje");assert.equal(byWord("kronasjer").lexical.etymology_sources.length,1);
assert.equal(byWord("jobspost").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("jobspost").lexical.word_classes),["substantiv"]);assert.equal(byWord("jobspost").sources[0].url,"https://naob.no/ordbok/jobspost");assert.equal(byWord("jobspost").lexical.etymology_sources.length,1);
assert.ok(byWord("gringo").review_flags.includes("historisk_eller_sensitiv_bruk"));
assert.ok(byWord("vardøgger").review_flags.includes("normalisering_må_kontrolleres"));
assert.ok(!byWord("serpentiner").review_flags.includes("uavklart_form"));
assert.ok(data.meaning_groups.slice(157,162).every(g=>g.members.length===5&&g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V36 – låneord og eldre uttrykksformer
assert.equal(byWord("sogar").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("sogar").lexical.word_classes),["adverb"]);assert.equal(byWord("sogar").sources[0].url,"https://naob.no/ordbok/sogar");assert.equal(byWord("sogar").lexical.etymology_sources.length,1);
assert.equal(byWord("miskmask").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("miskmask").lexical.word_classes),["substantiv"]);assert.equal(byWord("miskmask").sources[0].url,"https://naob.no/ordbok/miskmask");assert.equal(byWord("miskmask").lexical.etymology_sources.length,1);
assert.equal(byWord("gefundenes fressen").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("gefundenes fressen").lexical.word_classes),["substantiv"]);assert.equal(byWord("gefundenes fressen").sources[0].url,"https://naob.no/ordbok/gefundenes_fressen");assert.equal(byWord("gefundenes fressen").lexical.etymology_sources.length,1);
assert.equal(byWord("maroder").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("maroder").lexical.word_classes),["adjektiv"]);assert.equal(byWord("maroder").sources[0].url,"https://naob.no/ordbok/maroder");assert.equal(byWord("maroder").lexical.etymology_sources.length,1);
assert.equal(byWord("slaraffenliv").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("slaraffenliv").lexical.word_classes),["substantiv"]);assert.equal(byWord("slaraffenliv").sources[0].url,"https://naob.no/ordbok/slaraffenliv");assert.equal(byWord("slaraffenliv").lexical.etymology_sources.length,1);
assert.equal(byWord("pardong").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("pardong").lexical.word_classes),["substantiv"]);assert.equal(byWord("pardong").sources[0].url,"https://naob.no/ordbok/pardong");assert.equal(byWord("pardong").lexical.etymology_sources.length,1);
assert.equal(byWord("køpenickade").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("køpenickade").lexical.word_classes),["substantiv"]);assert.equal(byWord("køpenickade").sources[0].url,"https://naob.no/ordbok/k%C3%B8penickiade");assert.equal(byWord("køpenickade").lexical.etymology_sources.length,1);
assert.equal(byWord("bondefanget").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("bondefanget").lexical.word_classes),["verb"]);assert.equal(byWord("bondefanget").sources[0].url,"https://naob.no/ordbok/bondefange");assert.equal(byWord("bondefanget").lexical.etymology_sources.length,1);
assert.equal(byWord("læstadianer").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("læstadianer").lexical.word_classes),["substantiv"]);assert.equal(byWord("læstadianer").sources[0].url,"https://naob.no/ordbok/l%C3%A6stadianer");assert.equal(byWord("læstadianer").lexical.etymology_sources.length,1);
assert.equal(byWord("favørpris").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("favørpris").lexical.word_classes),["substantiv"]);assert.equal(byWord("favørpris").sources[0].url,"https://naob.no/ordbok/fav%C3%B8rpris");assert.equal(byWord("favørpris").lexical.etymology_sources.length,1);
assert.equal(byWord("kokette").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("kokette").lexical.word_classes),["substantiv"]);assert.equal(byWord("kokette").sources[0].url,"https://naob.no/ordbok/kokette");assert.equal(byWord("kokette").lexical.etymology_sources.length,1);
assert.equal(byWord("promiskuøs").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("promiskuøs").lexical.word_classes),["adjektiv"]);assert.equal(byWord("promiskuøs").sources[0].url,"https://naob.no/ordbok/promisku%C3%B8s");assert.equal(byWord("promiskuøs").lexical.etymology_sources.length,1);
assert.equal(byWord("fjong").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("fjong").lexical.word_classes),["adjektiv"]);assert.equal(byWord("fjong").sources[0].url,"https://naob.no/ordbok/fjong_2");assert.equal(byWord("fjong").lexical.etymology_sources.length,1);
assert.equal(byWord("jippo").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("jippo").lexical.word_classes),["substantiv"]);assert.equal(byWord("jippo").sources[0].url,"https://naob.no/ordbok/jippo");assert.equal(byWord("jippo").lexical.etymology_sources.length,1);
assert.equal(byWord("vaskeekte").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("vaskeekte").lexical.word_classes),["adjektiv"]);assert.equal(byWord("vaskeekte").sources[0].url,"https://naob.no/ordbok/vaskeekte");assert.equal(byWord("vaskeekte").lexical.etymology_sources.length,1);
assert.equal(byWord("biennal").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("biennal").lexical.word_classes),["adjektiv"]);assert.equal(byWord("biennal").sources[0].url,"https://naob.no/ordbok/biennal");assert.equal(byWord("biennal").lexical.etymology_sources.length,1);
assert.equal(byWord("presserende").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("presserende").lexical.word_classes),["adjektiv"]);assert.equal(byWord("presserende").sources[0].url,"https://naob.no/ordbok/presserende");assert.equal(byWord("presserende").lexical.etymology_sources.length,1);
assert.equal(byWord("etterhånden").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("etterhånden").lexical.word_classes),["adverb"]);assert.equal(byWord("etterhånden").sources[0].url,"https://naob.no/ordbok/etterh%C3%A5nden");assert.equal(byWord("etterhånden").lexical.etymology_sources.length,1);
assert.equal(byWord("flust").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("flust").lexical.word_classes),["adverb"]);assert.equal(byWord("flust").sources[0].url,"https://naob.no/ordbok/flust");assert.equal(byWord("flust").lexical.etymology_sources.length,1);
assert.equal(byWord("liddelig").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("liddelig").lexical.word_classes),["adverb"]);assert.equal(byWord("liddelig").sources[0].url,"https://naob.no/ordbok/liddelig");assert.equal(byWord("liddelig").lexical.etymology_sources.length,1);
assert.equal(byWord("alskens").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("alskens").lexical.word_classes),["adjektiv"]);assert.equal(byWord("alskens").sources[0].url,"https://naob.no/ordbok/alskens");assert.equal(byWord("alskens").lexical.etymology_sources.length,1);
assert.equal(byWord("ymse").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("ymse").lexical.word_classes),["adjektiv"]);assert.equal(byWord("ymse").sources[0].url,"https://naob.no/ordbok/ymse");assert.equal(byWord("ymse").lexical.etymology_sources.length,1);
assert.equal(byWord("akterutseilt").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("akterutseilt").lexical.word_classes),["adjektiv"]);assert.equal(byWord("akterutseilt").sources[0].url,"https://naob.no/ordbok/akterutseilt");assert.equal(byWord("akterutseilt").lexical.etymology_sources.length,1);
assert.equal(byWord("krumspring").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("krumspring").lexical.word_classes),["substantiv"]);assert.equal(byWord("krumspring").sources[0].url,"https://naob.no/ordbok/krumspring");assert.equal(byWord("krumspring").lexical.etymology_sources.length,1);
assert.equal(byWord("ilddåp").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("ilddåp").lexical.word_classes),["substantiv"]);assert.equal(byWord("ilddåp").sources[0].url,"https://naob.no/ordbok/ildd%C3%A5p");assert.equal(byWord("ilddåp").lexical.etymology_sources.length,0);
assert.ok(byWord("køpenickade").review_flags.includes("normalisering_må_kontrolleres"));
assert.ok(byWord("promiskuøs").review_flags.includes("historisk_eller_sensitiv_bruk"));
assert.ok(data.meaning_groups.slice(162,167).every(g=>g.members.length===5&&g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V37 – eldre verb, dialektord og litterære former
assert.equal(byWord("styve").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("styve").lexical.word_classes),["verb"]);assert.equal(byWord("styve").sources[0].url,"https://naob.no/ordbok/styve");assert.equal(byWord("styve").lexical.etymology_sources.length,1);
assert.equal(byWord("forsalte").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("forsalte").lexical.word_classes),["verb"]);assert.equal(byWord("forsalte").sources[0].url,"https://naob.no/ordbok/forsalte");assert.equal(byWord("forsalte").lexical.etymology_sources.length,1);
assert.equal(byWord("vingestekke").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("vingestekke").lexical.word_classes),["verb"]);assert.equal(byWord("vingestekke").sources[0].url,"https://naob.no/ordbok/vingestekke");assert.equal(byWord("vingestekke").lexical.etymology_sources.length,1);
assert.equal(byWord("tilbakedanne").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("tilbakedanne").lexical.word_classes),["verb"]);assert.equal(byWord("tilbakedanne").sources[0].url,"https://naob.no/ordbok/tilbakedanne");assert.equal(byWord("tilbakedanne").lexical.etymology_sources.length,1);
assert.equal(byWord("trevl").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("trevl").lexical.word_classes),["substantiv"]);assert.equal(byWord("trevl").sources[0].url,"https://naob.no/ordbok/trevl");assert.equal(byWord("trevl").lexical.etymology_sources.length,1);
assert.equal(byWord("gapskratte").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("gapskratte").lexical.word_classes),["verb"]);assert.equal(byWord("gapskratte").sources[0].url,"https://naob.no/ordbok/gapskratte");assert.equal(byWord("gapskratte").lexical.etymology_sources.length,1);
assert.equal(byWord("hytte med neven").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("hytte med neven").lexical.word_classes),["uttrykk"]);assert.equal(byWord("hytte med neven").sources[0].url,"https://naob.no/ordbok/hytte_2");assert.equal(byWord("hytte med neven").lexical.etymology_sources.length,0);
assert.equal(byWord("hamle opp med").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("hamle opp med").lexical.word_classes),["uttrykk"]);assert.equal(byWord("hamle opp med").sources[0].url,"https://naob.no/ordbok/hamle_3");assert.equal(byWord("hamle opp med").lexical.etymology_sources.length,1);
assert.equal(byWord("tylle i seg").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("tylle i seg").lexical.word_classes),["uttrykk"]);assert.equal(byWord("tylle i seg").sources[0].url,"https://naob.no/ordbok/tylle");assert.equal(byWord("tylle i seg").lexical.etymology_sources.length,0);
assert.equal(byWord("ture fram").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("ture fram").lexical.word_classes),["uttrykk"]);assert.equal(byWord("ture fram").sources[0].url,"https://naob.no/ordbok/ture_2");assert.equal(byWord("ture fram").lexical.etymology_sources.length,0);
assert.equal(byWord("snasen").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("snasen").lexical.word_classes),["adjektiv"]);assert.equal(byWord("snasen").sources[0].url,"https://naob.no/ordbok/snasen");assert.equal(byWord("snasen").lexical.etymology_sources.length,1);
assert.equal(byWord("evneveik").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("evneveik").lexical.word_classes),["adjektiv"]);assert.equal(byWord("evneveik").sources[0].url,"https://naob.no/ordbok/evneveik");assert.equal(byWord("evneveik").lexical.etymology_sources.length,1);
assert.equal(byWord("nymotens").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("nymotens").lexical.word_classes),["adjektiv"]);assert.equal(byWord("nymotens").sources[0].url,"https://naob.no/ordbok/nymotens");assert.equal(byWord("nymotens").lexical.etymology_sources.length,1);
assert.equal(byWord("stilltiende").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("stilltiende").lexical.word_classes),["adjektiv"]);assert.equal(byWord("stilltiende").sources[0].url,"https://naob.no/ordbok/stilltiende");assert.equal(byWord("stilltiende").lexical.etymology_sources.length,1);
assert.equal(byWord("uglesett").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("uglesett").lexical.word_classes),["adjektiv"]);assert.equal(byWord("uglesett").sources[0].url,"https://naob.no/ordbok/uglesett");assert.equal(byWord("uglesett").lexical.etymology_sources.length,1);
assert.equal(byWord("nyss").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("nyss").lexical.word_classes),["adverb"]);assert.equal(byWord("nyss").sources[0].url,"https://naob.no/ordbok/nyss_1");assert.equal(byWord("nyss").lexical.etymology_sources.length,1);
assert.equal(byWord("forleden dag").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("forleden dag").lexical.word_classes),["uttrykk"]);assert.equal(byWord("forleden dag").sources[0].url,"https://naob.no/ordbok/forleden");assert.equal(byWord("forleden dag").lexical.etymology_sources.length,0);
assert.equal(byWord("eitrende").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("eitrende").lexical.word_classes),["adverb"]);assert.equal(byWord("eitrende").sources[0].url,"https://naob.no/ordbok/eitrende");assert.equal(byWord("eitrende").lexical.etymology_sources.length,1);
assert.equal(byWord("ubeskrevet blad").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("ubeskrevet blad").lexical.word_classes),["uttrykk"]);assert.equal(byWord("ubeskrevet blad").sources[0].url,"https://naob.no/ordbok/ubeskrevet");assert.equal(byWord("ubeskrevet blad").lexical.etymology_sources.length,0);
assert.equal(byWord("gjetord").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("gjetord").lexical.word_classes),["substantiv"]);assert.equal(byWord("gjetord").sources[0].url,"https://naob.no/ordbok/gjetord");assert.equal(byWord("gjetord").lexical.etymology_sources.length,1);
assert.equal(byWord("skoggerlatter").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("skoggerlatter").lexical.word_classes),["substantiv"]);assert.equal(byWord("skoggerlatter").sources[0].url,"https://naob.no/ordbok/skoggerlatter");assert.equal(byWord("skoggerlatter").lexical.etymology_sources.length,1);
assert.equal(byWord("skrammel").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("skrammel").lexical.word_classes),["substantiv"]);assert.equal(byWord("skrammel").sources[0].url,"https://naob.no/ordbok/skrammel");assert.equal(byWord("skrammel").lexical.etymology_sources.length,1);
assert.equal(byWord("skjenn").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("skjenn").lexical.word_classes),["substantiv"]);assert.equal(byWord("skjenn").sources[0].url,"https://naob.no/ordbok/skjenn");assert.equal(byWord("skjenn").lexical.etymology_sources.length,1);
assert.equal(byWord("uhumskheter").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("uhumskheter").lexical.word_classes),["substantiv"]);assert.equal(byWord("uhumskheter").sources[0].url,"https://naob.no/ordbok/uhumskhet");assert.equal(byWord("uhumskheter").lexical.etymology_sources.length,1);
assert.equal(byWord("uting").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("uting").lexical.word_classes),["substantiv"]);assert.equal(byWord("uting").sources[0].url,"https://naob.no/ordbok/uting_1");assert.equal(byWord("uting").lexical.etymology_sources.length,1);
assert.ok(byWord("evneveik").review_flags.includes("historisk_eller_sensitiv_bruk"));
assert.match(byWord("uglesett").lexical.etymology,/usikkert/);
assert.ok(!byWord("styve").review_flags.includes("normalisering_må_kontrolleres"));
assert.ok(data.meaning_groups.slice(167,172).every(g=>g.members.length===5&&g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V38 – historiske munnhell og folkelige vendinger
assert.equal(byWord("ugler i mosen").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("ugler i mosen").lexical.word_classes),["uttrykk"]);assert.equal(byWord("ugler i mosen").sources[0].url,"https://naob.no/ordbok/ugler");assert.equal(byWord("ugler i mosen").lexical.etymology_sources.length,1);
assert.equal(byWord("kjøpe katta i sekken").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("kjøpe katta i sekken").lexical.word_classes),["uttrykk"]);assert.equal(byWord("kjøpe katta i sekken").sources[0].url,"https://naob.no/ordbok/sekk");assert.equal(byWord("kjøpe katta i sekken").lexical.etymology_sources.length,0);
assert.equal(byWord("kjenne lusa på gangen").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("kjenne lusa på gangen").lexical.word_classes),["uttrykk"]);assert.equal(byWord("kjenne lusa på gangen").sources[0].url,"https://naob.no/ordbok/lus");assert.equal(byWord("kjenne lusa på gangen").lexical.etymology_sources.length,0);
assert.equal(byWord("på limpinnen").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("på limpinnen").lexical.word_classes),["uttrykk"]);assert.equal(byWord("på limpinnen").sources[0].url,"https://naob.no/ordbok/limpinne");assert.equal(byWord("på limpinnen").lexical.etymology_sources.length,0);
assert.equal(byWord("ta med en klype salt").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("ta med en klype salt").lexical.word_classes),["uttrykk"]);assert.equal(byWord("ta med en klype salt").sources[0].url,"https://naob.no/ordbok/salt_2");assert.equal(byWord("ta med en klype salt").lexical.etymology_sources.length,0);
assert.equal(byWord("skjegget i postkassen").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("skjegget i postkassen").lexical.word_classes),["uttrykk"]);assert.equal(byWord("skjegget i postkassen").sources[0].url,"https://naob.no/ordbok/postkasse");assert.equal(byWord("skjegget i postkassen").lexical.etymology_sources.length,0);
assert.equal(byWord("stå med ryggen mot veggen").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("stå med ryggen mot veggen").lexical.word_classes),["uttrykk"]);assert.equal(byWord("stå med ryggen mot veggen").sources[0].url,"https://naob.no/ordbok/rygg");assert.equal(byWord("stå med ryggen mot veggen").lexical.etymology_sources.length,0);
assert.equal(byWord("spille fallitt").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("spille fallitt").lexical.word_classes),["uttrykk"]);assert.equal(byWord("spille fallitt").sources[0].url,"https://naob.no/ordbok/fallitt_1");assert.equal(byWord("spille fallitt").lexical.etymology_sources.length,0);
assert.equal(byWord("klare brasene").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("klare brasene").lexical.word_classes),["uttrykk"]);assert.equal(byWord("klare brasene").sources[0].url,"https://naob.no/ordbok/bras_2");assert.equal(byWord("klare brasene").lexical.etymology_sources.length,0);
assert.equal(byWord("tort og svie").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("tort og svie").lexical.word_classes),["uttrykk"]);assert.equal(byWord("tort og svie").sources[0].url,"https://naob.no/ordbok/tort");assert.equal(byWord("tort og svie").lexical.etymology_sources.length,0);
assert.equal(byWord("telle på knappene").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("telle på knappene").lexical.word_classes),["uttrykk"]);assert.equal(byWord("telle på knappene").sources[0].url,"https://naob.no/ordbok/knappen");assert.equal(byWord("telle på knappene").lexical.etymology_sources.length,1);
assert.equal(byWord("tungen på vektskålen").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("tungen på vektskålen").lexical.word_classes),["uttrykk"]);assert.equal(byWord("tungen på vektskålen").sources[0].url,"https://naob.no/ordbok/tunge_1");assert.equal(byWord("tungen på vektskålen").lexical.etymology_sources.length,1);
assert.equal(byWord("slinger i valsen").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("slinger i valsen").lexical.word_classes),["uttrykk"]);assert.equal(byWord("slinger i valsen").sources[0].url,"https://naob.no/ordbok/slinger");assert.equal(byWord("slinger i valsen").lexical.etymology_sources.length,1);
assert.equal(byWord("på vidvanke").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("på vidvanke").lexical.word_classes),["uttrykk"]);assert.equal(byWord("på vidvanke").sources[0].url,"https://naob.no/ordbok/vidvanke");assert.equal(byWord("på vidvanke").lexical.etymology_sources.length,0);
assert.equal(byWord("være på viddene").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("være på viddene").lexical.word_classes),["uttrykk"]);assert.equal(byWord("være på viddene").sources[0].url,"https://naob.no/ordbok/vidde");assert.equal(byWord("være på viddene").lexical.etymology_sources.length,0);
assert.equal(byWord("rosinen i pølsa").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("rosinen i pølsa").lexical.word_classes),["uttrykk"]);assert.equal(byWord("rosinen i pølsa").sources[0].url,"https://naob.no/ordbok/rosin");assert.equal(byWord("rosinen i pølsa").lexical.etymology_sources.length,1);
assert.equal(byWord("storm i et vannglass").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("storm i et vannglass").lexical.word_classes),["uttrykk"]);assert.equal(byWord("storm i et vannglass").sources[0].url,"https://naob.no/ordbok/storm");assert.equal(byWord("storm i et vannglass").lexical.etymology_sources.length,0);
assert.equal(byWord("slå på stortromma").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("slå på stortromma").lexical.word_classes),["uttrykk"]);assert.equal(byWord("slå på stortromma").sources[0].url,"https://naob.no/ordbok/stortromme");assert.equal(byWord("slå på stortromma").lexical.etymology_sources.length,0);
assert.equal(byWord("spise kirsebær med de store").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("spise kirsebær med de store").lexical.word_classes),["uttrykk"]);assert.equal(byWord("spise kirsebær med de store").sources[0].url,"https://naob.no/ordbok/kirseb%C3%A6r");assert.equal(byWord("spise kirsebær med de store").lexical.etymology_sources.length,0);
assert.equal(byWord("stum som en østers").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("stum som en østers").lexical.word_classes),["uttrykk"]);assert.equal(byWord("stum som en østers").sources[0].url,"https://naob.no/ordbok/%C3%B8sters");assert.equal(byWord("stum som en østers").lexical.etymology_sources.length,0);
assert.equal(byWord("på pletten").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("på pletten").lexical.word_classes),["uttrykk"]);assert.equal(byWord("på pletten").sources[0].url,"https://naob.no/ordbok/plett_1");assert.equal(byWord("på pletten").lexical.etymology_sources.length,0);
assert.equal(byWord("være i vater").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("være i vater").lexical.word_classes),["uttrykk"]);assert.equal(byWord("være i vater").sources[0].url,"https://naob.no/ordbok/vater");assert.equal(byWord("være i vater").lexical.etymology_sources.length,1);
assert.equal(byWord("ta på kornet").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("ta på kornet").lexical.word_classes),["uttrykk"]);assert.equal(byWord("ta på kornet").sources[0].url,"https://naob.no/ordbok/korn");assert.equal(byWord("ta på kornet").lexical.etymology_sources.length,0);
assert.equal(byWord("lutter øre").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("lutter øre").lexical.word_classes),["uttrykk"]);assert.equal(byWord("lutter øre").sources[0].url,"https://naob.no/ordbok/lutter");assert.equal(byWord("lutter øre").lexical.etymology_sources.length,0);
assert.equal(byWord("saken er biff").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("saken er biff").lexical.word_classes),["uttrykk"]);assert.equal(byWord("saken er biff").sources[0].url,"https://naob.no/ordbok/biff_2");assert.equal(byWord("saken er biff").lexical.etymology_sources.length,0);
assert.match(byWord("ugler i mosen").lexical.etymology,/ulve i mosen/);
assert.match(byWord("tungen på vektskålen").lexical.etymology,/usikkert/);
assert.match(byWord("rosinen i pølsa").lexical.etymology,/blodpølsen/);
assert.ok(!byWord("saken er biff").review_flags.includes("normalisering_må_kontrolleres"));
assert.ok(data.meaning_groups.slice(172,177).every(g=>g.members.length===5&&g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V39 – utrop, forsterkende ord og folkelig språk
assert.equal(byWord("jøye meg").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("jøye meg").lexical.word_classes),["uttrykk"]);assert.equal(byWord("jøye meg").sources[0].url,"https://naob.no/ordbok/j%C3%B8ye_1");assert.equal(byWord("jøye meg").lexical.etymology_sources.length,0);
assert.equal(byWord("milde moses").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("milde moses").lexical.word_classes),["uttrykk"]);assert.equal(byWord("milde moses").sources[0].url,"https://naob.no/ordbok/mild");assert.equal(byWord("milde moses").lexical.etymology_sources.length,0);
assert.equal(byWord("søren klype").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("søren klype").lexical.word_classes),["uttrykk"]);assert.equal(byWord("søren klype").sources[0].url,"https://naob.no/ordbok/s%C3%B8ren");assert.equal(byWord("søren klype").lexical.etymology_sources.length,0);
assert.equal(byWord("herre min hatt!").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("herre min hatt!").lexical.word_classes),["uttrykk"]);assert.equal(byWord("herre min hatt!").sources[0].url,"https://naob.no/ordbok/hatt");assert.equal(byWord("herre min hatt!").lexical.etymology_sources.length,0);
assert.equal(byWord("gud bedre").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("gud bedre").lexical.word_classes),["uttrykk"]);assert.equal(byWord("gud bedre").sources[0].url,"https://naob.no/ordbok/bedre_2");assert.equal(byWord("gud bedre").lexical.etymology_sources.length,0);
assert.equal(byWord("minsanten").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("minsanten").lexical.word_classes),["uttrykk"]);assert.equal(byWord("minsanten").sources[0].url,"https://naob.no/ordbok/santen");assert.equal(byWord("minsanten").lexical.etymology_sources.length,1);
assert.equal(byWord("sannelig min hatt").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("sannelig min hatt").lexical.word_classes),["uttrykk"]);assert.equal(byWord("sannelig min hatt").sources[0].url,"https://naob.no/ordbok/hatt");assert.equal(byWord("sannelig min hatt").lexical.etymology_sources.length,0);
assert.equal(byWord("om forladelse").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("om forladelse").lexical.word_classes),["uttrykk"]);assert.equal(byWord("om forladelse").sources[0].url,"https://naob.no/ordbok/forlatelse");assert.equal(byWord("om forladelse").lexical.etymology_sources.length,0);
assert.equal(byWord("fynd og klem").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("fynd og klem").lexical.word_classes),["uttrykk"]);assert.equal(byWord("fynd og klem").sources[0].url,"https://naob.no/ordbok/fynd");assert.equal(byWord("fynd og klem").lexical.etymology_sources.length,0);
assert.equal(byWord("alle tiders").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("alle tiders").lexical.word_classes),["uttrykk"]);assert.equal(byWord("alle tiders").sources[0].url,"https://naob.no/ordbok/tid");assert.equal(byWord("alle tiders").lexical.etymology_sources.length,0);
assert.equal(byWord("heidundrande").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("heidundrande").lexical.word_classes),["adjektiv"]);assert.equal(byWord("heidundrande").sources[0].url,"https://naob.no/ordbok/heidundrende");assert.equal(byWord("heidundrande").lexical.etymology_sources.length,1);
assert.equal(byWord("festlig").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("festlig").lexical.word_classes),["adjektiv"]);assert.equal(byWord("festlig").sources[0].url,"https://naob.no/ordbok/festlig");assert.equal(byWord("festlig").lexical.etymology_sources.length,1);
assert.equal(byWord("storartet").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("storartet").lexical.word_classes),["adjektiv"]);assert.equal(byWord("storartet").sources[0].url,"https://naob.no/ordbok/storartet");assert.equal(byWord("storartet").lexical.etymology_sources.length,1);
assert.equal(byWord("jubalong").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("jubalong").lexical.word_classes),["substantiv"]);assert.equal(byWord("jubalong").sources[0].url,"https://naob.no/ordbok/jubalong");assert.equal(byWord("jubalong").lexical.etymology_sources.length,1);
assert.equal(byWord("stas").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("stas").lexical.word_classes),["substantiv"]);assert.equal(byWord("stas").sources[0].url,"https://naob.no/ordbok/stas");assert.equal(byWord("stas").lexical.etymology_sources.length,1);
assert.equal(byWord("døll").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("døll").lexical.word_classes),["adjektiv"]);assert.equal(byWord("døll").sources[0].url,"https://naob.no/ordbok/D%C3%B6ll");assert.equal(byWord("døll").lexical.etymology_sources.length,1);
assert.equal(byWord("lusent").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("lusent").lexical.word_classes),["adjektiv"]);assert.equal(byWord("lusent").sources[0].url,"https://naob.no/ordbok/lusen");assert.equal(byWord("lusent").lexical.etymology_sources.length,1);
assert.equal(byWord("makkverk").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("makkverk").lexical.word_classes),["substantiv"]);assert.equal(byWord("makkverk").sources[0].url,"https://naob.no/ordbok/makkverk");assert.equal(byWord("makkverk").lexical.etymology_sources.length,1);
assert.equal(byWord("pølsevev").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("pølsevev").lexical.word_classes),["substantiv"]);assert.equal(byWord("pølsevev").sources[0].url,"https://naob.no/ordbok/p%C3%B8lsevev");assert.equal(byWord("pølsevev").lexical.etymology_sources.length,1);
assert.equal(byWord("tullball").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("tullball").lexical.word_classes),["substantiv"]);assert.equal(byWord("tullball").sources[0].url,"https://naob.no/ordbok/tullball_2");assert.equal(byWord("tullball").lexical.etymology_sources.length,1);
assert.equal(byWord("griseflaks").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("griseflaks").lexical.word_classes),["substantiv"]);assert.equal(byWord("griseflaks").sources[0].url,"https://naob.no/ordbok/griseflaks");assert.equal(byWord("griseflaks").lexical.etymology_sources.length,1);
assert.equal(byWord("bram").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("bram").lexical.word_classes),["substantiv"]);assert.equal(byWord("bram").sources[0].url,"https://naob.no/ordbok/bram_1");assert.equal(byWord("bram").lexical.etymology_sources.length,1);
assert.equal(byWord("ildprøve").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("ildprøve").lexical.word_classes),["substantiv"]);assert.equal(byWord("ildprøve").sources[0].url,"https://naob.no/ordbok/ildpr%C3%B8ve");assert.equal(byWord("ildprøve").lexical.etymology_sources.length,0);
assert.equal(byWord("ildvann").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("ildvann").lexical.word_classes),["substantiv"]);assert.equal(byWord("ildvann").sources[0].url,"https://naob.no/ordbok/ildvann");assert.equal(byWord("ildvann").lexical.etymology_sources.length,1);
assert.equal(byWord("få så hatten passer").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("få så hatten passer").lexical.word_classes),["uttrykk"]);assert.equal(byWord("få så hatten passer").sources[0].url,"https://naob.no/ordbok/hatt");assert.equal(byWord("få så hatten passer").lexical.etymology_sources.length,0);
assert.match(byWord("jubalong").lexical.etymology,/ikke sikkert/);
assert.match(byWord("stas").lexical.etymology,/ikke entydig/);
assert.equal(byWord("jøye meg").lexical.etymology,null);
assert.ok(data.meaning_groups.slice(177,182).every(g=>g.members.length===5&&g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V40 – historiske, bibelske og litterære referanser
assert.equal(byWord("rubicon").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("rubicon").lexical.word_classes),["substantiv"]);assert.equal(byWord("rubicon").sources[0].url,"https://snl.no/Rubicon");assert.equal(byWord("rubicon").lexical.etymology_sources.length,0);
assert.equal(byWord("gå over rubicon").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("gå over rubicon").lexical.word_classes),["uttrykk"]);assert.equal(byWord("gå over rubicon").sources[0].url,"https://snl.no/Rubicon");assert.equal(byWord("gå over rubicon").lexical.etymology_sources.length,1);
assert.equal(byWord("loddet er kastet (jacta est alea)").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("loddet er kastet (jacta est alea)").lexical.word_classes),["uttrykk"]);assert.equal(byWord("loddet er kastet (jacta est alea)").sources[0].url,"https://naob.no/ordbok/lodd_3");assert.equal(byWord("loddet er kastet (jacta est alea)").lexical.etymology_sources.length,2);
assert.equal(byWord("tigerstaden").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("tigerstaden").lexical.word_classes),["substantiv"]);assert.equal(byWord("tigerstaden").sources[0].url,"https://snl.no/tigerstaden");assert.equal(byWord("tigerstaden").lexical.etymology_sources.length,1);
assert.equal(byWord("børs og katedral").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("børs og katedral").lexical.word_classes),["uttrykk"]);assert.equal(byWord("børs og katedral").sources[0].url,"https://naob.no/ordbok/b%C3%B8rs");assert.equal(byWord("børs og katedral").lexical.etymology_sources.length,0);
assert.equal(byWord("tretti sølvpenger").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("tretti sølvpenger").lexical.word_classes),["uttrykk"]);assert.equal(byWord("tretti sølvpenger").sources[0].url,"https://naob.no/ordbok/s%C3%B8lvpenge");assert.equal(byWord("tretti sølvpenger").lexical.etymology_sources.length,1);
assert.equal(byWord("nissen følger med på lasset").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("nissen følger med på lasset").lexical.word_classes),["uttrykk"]);assert.equal(byWord("nissen følger med på lasset").sources[0].url,"https://naob.no/ordbok/nissen");assert.equal(byWord("nissen følger med på lasset").lexical.etymology_sources.length,1);
assert.equal(byWord("ungdomskilden").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("ungdomskilden").lexical.word_classes),["substantiv"]);assert.equal(byWord("ungdomskilden").sources[0].url,"https://naob.no/ordbok/ungdomskilde");assert.equal(byWord("ungdomskilden").lexical.etymology_sources.length,1);
assert.equal(byWord("guds fred").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("guds fred").lexical.word_classes),["uttrykk"]);assert.equal(byWord("guds fred").sources[0].url,"https://naob.no/ordbok/fred");assert.equal(byWord("guds fred").lexical.etymology_sources.length,0);
assert.equal(byWord("nå står ikke verden til påske").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("nå står ikke verden til påske").lexical.word_classes),["uttrykk"]);assert.equal(byWord("nå står ikke verden til påske").sources[0].url,"https://naob.no/ordbok/p%C3%A5ske");assert.equal(byWord("nå står ikke verden til påske").lexical.etymology_sources.length,0);
assert.equal(byWord("veien til helvete er brolagt med de beste hensikter").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("veien til helvete er brolagt med de beste hensikter").lexical.word_classes),["uttrykk"]);assert.equal(byWord("veien til helvete er brolagt med de beste hensikter").sources[0].url,"https://naob.no/ordbok/brolegge");assert.equal(byWord("veien til helvete er brolagt med de beste hensikter").lexical.etymology_sources.length,0);
assert.equal(byWord("ild i tørt gress").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("ild i tørt gress").lexical.word_classes),["uttrykk"]);assert.equal(byWord("ild i tørt gress").sources[0].url,"https://naob.no/ordbok/ild");assert.equal(byWord("ild i tørt gress").lexical.etymology_sources.length,0);
assert.equal(byWord("fot i hose").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("fot i hose").lexical.word_classes),["uttrykk"]);assert.equal(byWord("fot i hose").sources[0].url,"https://naob.no/ordbok/fot");assert.equal(byWord("fot i hose").lexical.etymology_sources.length,1);
assert.equal(byWord("dette går over alle støvelskaft").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("dette går over alle støvelskaft").lexical.word_classes),["uttrykk"]);assert.equal(byWord("dette går over alle støvelskaft").sources[0].url,"https://naob.no/ordbok/st%C3%B8velskaft");assert.equal(byWord("dette går over alle støvelskaft").lexical.etymology_sources.length,0);
assert.equal(byWord("i forgangne tider").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("i forgangne tider").lexical.word_classes),["uttrykk"]);assert.equal(byWord("i forgangne tider").sources[0].url,"https://naob.no/ordbok/forgangen");assert.equal(byWord("i forgangne tider").lexical.etymology_sources.length,0);
assert.equal(byWord("honningfelle").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("honningfelle").lexical.word_classes),["substantiv"]);assert.equal(byWord("honningfelle").sources[0].url,"https://naob.no/ordbok/honningfelle");assert.equal(byWord("honningfelle").lexical.etymology_sources.length,1);
assert.equal(byWord("lærepenge").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("lærepenge").lexical.word_classes),["substantiv"]);assert.equal(byWord("lærepenge").sources[0].url,"https://naob.no/ordbok/l%C3%A6repenge");assert.equal(byWord("lærepenge").lexical.etymology_sources.length,1);
assert.equal(byWord("plankekjøring").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("plankekjøring").lexical.word_classes),["substantiv"]);assert.equal(byWord("plankekjøring").sources[0].url,"https://naob.no/ordbok/plankekj%C3%B8ring");assert.equal(byWord("plankekjøring").lexical.etymology_sources.length,0);
assert.equal(byWord("skipbrudd").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("skipbrudd").lexical.word_classes),["substantiv"]);assert.equal(byWord("skipbrudd").sources[0].url,"https://naob.no/ordbok/skipbrudd");assert.equal(byWord("skipbrudd").lexical.etymology_sources.length,1);
assert.equal(byWord("påhitt").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("påhitt").lexical.word_classes),["substantiv"]);assert.equal(byWord("påhitt").sources[0].url,"https://naob.no/ordbok/p%C3%A5hitt");assert.equal(byWord("påhitt").lexical.etymology_sources.length,1);
assert.equal(byWord("nesegrev").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("nesegrev").lexical.word_classes),["substantiv"]);assert.equal(byWord("nesegrev").sources[0].url,"https://naob.no/ordbok/nesegrev");assert.equal(byWord("nesegrev").lexical.etymology_sources.length,1);
assert.equal(byWord("ørnenese").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("ørnenese").lexical.word_classes),["substantiv"]);assert.equal(byWord("ørnenese").sources[0].url,"https://naob.no/ordbok/%C3%B8rnenese");assert.equal(byWord("ørnenese").lexical.etymology_sources.length,0);
assert.equal(byWord("kilevink").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("kilevink").lexical.word_classes),["substantiv"]);assert.equal(byWord("kilevink").sources[0].url,"https://naob.no/ordbok/kilevink");assert.equal(byWord("kilevink").lexical.etymology_sources.length,1);
assert.equal(byWord("trådkors").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("trådkors").lexical.word_classes),["substantiv"]);assert.equal(byWord("trådkors").sources[0].url,"https://naob.no/ordbok/tr%C3%A5dkors");assert.equal(byWord("trådkors").lexical.etymology_sources.length,0);
assert.equal(byWord("da capo").status,"kildekontrollert");assert.deepEqual(Array.from(byWord("da capo").lexical.word_classes),["uttrykk"]);assert.equal(byWord("da capo").sources[0].url,"https://snl.no/da_capo");assert.equal(byWord("da capo").lexical.etymology_sources.length,0);
assert.match(byWord("gå over rubicon").lexical.etymology,/49 f.Kr./);
assert.match(byWord("kilevink").lexical.etymology,/usikkert/);
assert.ok(data.meaning_groups.slice(182,187).every(g=>g.members.length===5&&g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V41 delpakke – kildekontrollerte beskrivelser
assert.equal(byWord("forkvaklet").status,"kildekontrollert");assert.equal(byWord("forkvaklet").sources[0].url,"https://naob.no/ordbok/forkvakle");assert.equal(byWord("forkvaklet").lexical.etymology_sources.length,1);
assert.equal(byWord("gem").status,"kildekontrollert");assert.equal(byWord("gem").sources[0].url,"https://naob.no/ordbok/gem");assert.equal(byWord("gem").lexical.etymology_sources.length,1);
assert.equal(byWord("tussete").status,"kildekontrollert");assert.equal(byWord("tussete").sources[0].url,"https://naob.no/ordbok/tussete");assert.equal(byWord("tussete").lexical.etymology_sources.length,1);
assert.equal(byWord("olm").status,"kildekontrollert");assert.equal(byWord("olm").sources[0].url,"https://naob.no/ordbok/olm_2");assert.equal(byWord("olm").lexical.etymology_sources.length,1);
assert.equal(byWord("hildet").status,"kildekontrollert");assert.equal(byWord("hildet").sources[0].url,"https://naob.no/ordbok/hilde");assert.equal(byWord("hildet").lexical.etymology_sources.length,1);
assert.equal(byWord("gevanter").status,"kildekontrollert");assert.equal(byWord("gevanter").sources[0].url,"https://naob.no/ordbok/gevant");assert.equal(byWord("gevanter").lexical.etymology_sources.length,1);
assert.equal(byWord("guttural").status,"kildekontrollert");assert.equal(byWord("guttural").sources[0].url,"https://naob.no/ordbok/guttur");assert.equal(byWord("guttural").lexical.etymology_sources.length,1);
assert.equal(byWord("lanke").status,"kildekontrollert");assert.equal(byWord("lanke").sources[0].url,"https://naob.no/ordbok/lanke_1");assert.equal(byWord("lanke").lexical.etymology_sources.length,1);
assert.equal(byWord("harselering").status,"kildekontrollert");assert.equal(byWord("harselering").sources[0].url,"https://naob.no/ordbok/harselere");assert.equal(byWord("harselering").lexical.etymology_sources.length,0);
assert.equal(byWord("hesblesende").status,"kildekontrollert");assert.equal(byWord("hesblesende").sources[0].url,"https://naob.no/ordbok/heseblesende");assert.equal(byWord("hesblesende").lexical.etymology_sources.length,1);
assert.ok(data.meaning_groups.slice(187,189).every(g=>g.members.length===5&&g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V41 – siste 15 oppføringer
assert.equal(byWord("fjetret").status,"kildekontrollert");assert.equal(byWord("fjetret").sources[0].url,"https://ordbokene.no/nob/bm/15088");assert.equal(byWord("fjetret").lexical.etymology_sources.length,1);
assert.equal(byWord("grom").status,"kildekontrollert");assert.equal(byWord("grom").sources[0].url,"https://ordbokene.no/bm/grom");assert.equal(byWord("grom").lexical.etymology_sources.length,1);
assert.equal(byWord("snurt").status,"kildekontrollert");assert.equal(byWord("snurt").sources[0].url,"https://ordbokene.no/nno/bm/snurt");assert.equal(byWord("snurt").lexical.etymology_sources.length,1);
assert.equal(byWord("fysakk").status,"kildekontrollert");assert.equal(byWord("fysakk").sources[0].url,"https://naob.no/ordbok/fysak");assert.equal(byWord("fysakk").lexical.etymology_sources.length,1);
assert.equal(byWord("lapset").status,"kildekontrollert");assert.equal(byWord("lapset").sources[0].url,"https://naob.no/ordbok/lapsing");assert.equal(byWord("lapset").lexical.etymology_sources.length,1);
assert.equal(byWord("slarv").status,"kildekontrollert");assert.equal(byWord("slarv").sources[0].url,"https://naob.no/ordbok/slarv_1");assert.equal(byWord("slarv").lexical.etymology_sources.length,1);
assert.equal(byWord("rangel").status,"kildekontrollert");assert.equal(byWord("rangel").sources[0].url,"https://naob.no/ordbok/rangel_1");assert.equal(byWord("rangel").lexical.etymology_sources.length,1);
assert.equal(byWord("pryl").status,"kildekontrollert");assert.equal(byWord("pryl").sources[0].url,"https://ordbokene.no/nob/bm/pryl");assert.equal(byWord("pryl").lexical.etymology_sources.length,1);
assert.equal(byWord("hui").status,"kildekontrollert");assert.equal(byWord("hui").sources[0].url,"https://naob.no/ordbok/hui_2");assert.equal(byWord("hui").lexical.etymology_sources.length,1);
assert.equal(byWord("lidderlig").status,"kildekontrollert");assert.equal(byWord("lidderlig").sources[0].url,"https://ordbokene.no/bm/35088");assert.equal(byWord("lidderlig").lexical.etymology_sources.length,1);
assert.equal(byWord("kurant").status,"kildekontrollert");assert.equal(byWord("kurant").sources[0].url,"https://ordbokene.no/bm/32833");assert.equal(byWord("kurant").lexical.etymology_sources.length,1);
assert.equal(byWord("ottoman").status,"kildekontrollert");assert.equal(byWord("ottoman").sources[0].url,"https://ordbokene.no/bm/ottoman");assert.equal(byWord("ottoman").lexical.etymology_sources.length,1);
assert.equal(byWord("muffins").status,"kildekontrollert");assert.equal(byWord("muffins").sources[0].url,"https://ordbokene.no/bm/muffins");assert.equal(byWord("muffins").lexical.etymology_sources.length,1);
assert.equal(byWord("shiatsu").status,"kildekontrollert");assert.equal(byWord("shiatsu").sources[0].url,"https://sml.snl.no/shiatsu");assert.equal(byWord("shiatsu").lexical.etymology_sources.length,0);
assert.equal(byWord("hermafroditt").status,"kildekontrollert");assert.equal(byWord("hermafroditt").sources[0].url,"https://snl.no/hermafrodittisme_-_biologi");assert.equal(byWord("hermafroditt").lexical.etymology_sources.length,0);
assert.ok(data.meaning_groups.slice(189,192).every(g=>g.members.length===5&&g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V42 – første delpakke
assert.equal(byWord("oppløpen").status,"kildekontrollert");assert.equal(byWord("oppløpen").sources[0].url,"https://naob.no/ordbok/oppl%C3%B8pen");assert.equal(byWord("oppløpen").lexical.etymology_sources.length,1);
assert.equal(byWord("ulenkelig").status,"kildekontrollert");assert.equal(byWord("ulenkelig").sources[0].url,"https://naob.no/ordbok/ulenkelig");assert.equal(byWord("ulenkelig").lexical.etymology_sources.length,1);
assert.equal(byWord("snyteskaft").status,"kildekontrollert");assert.equal(byWord("snyteskaft").sources[0].url,"https://naob.no/ordbok/snyteskaft");assert.equal(byWord("snyteskaft").lexical.etymology_sources.length,1);
assert.equal(byWord("såpekoker").status,"kildekontrollert");assert.equal(byWord("såpekoker").sources[0].url,"https://naob.no/ordbok/s%C3%A5pekoker");assert.equal(byWord("såpekoker").lexical.etymology_sources.length,1);
assert.equal(byWord("viderverdighet").status,"kildekontrollert");assert.equal(byWord("viderverdighet").sources[0].url,"https://naob.no/ordbok/viderverdighet");assert.equal(byWord("viderverdighet").lexical.etymology_sources.length,1);
assert.equal(byWord("forbindlighet").status,"kildekontrollert");assert.equal(byWord("forbindlighet").sources[0].url,"https://naob.no/ordbok/forbindtlighet");assert.equal(byWord("forbindlighet").lexical.etymology_sources.length,1);
assert.equal(byWord("spanderbukser").status,"kildekontrollert");assert.equal(byWord("spanderbukser").sources[0].url,"https://naob.no/ordbok/spanderbukser");assert.equal(byWord("spanderbukser").lexical.etymology_sources.length,1);
assert.equal(byWord("raka fant").status,"kildekontrollert");assert.equal(byWord("raka fant").sources[0].url,"https://naob.no/ordbok/raka");assert.equal(byWord("raka fant").lexical.etymology_sources.length,0);
assert.equal(byWord("polsk riksdag").status,"kildekontrollert");assert.equal(byWord("polsk riksdag").sources[0].url,"https://naob.no/ordbok/polsk_1");assert.equal(byWord("polsk riksdag").lexical.etymology_sources.length,1);
assert.equal(byWord("ripe i lakken").status,"kildekontrollert");assert.equal(byWord("ripe i lakken").sources[0].url,"https://naob.no/ordbok/ripen");assert.equal(byWord("ripe i lakken").lexical.etymology_sources.length,0);
assert.ok(data.meaning_groups.slice(192,194).every(g=>g.members.length===5&&g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));
assert.ok(!byWord("ulenkelig").review_flags.includes("uavklart_form"));

// V42 – 15 faste vendinger
assert.equal(byWord("ha bange anelser").status,"kildekontrollert");assert.equal(byWord("ha bange anelser").sources[0].url,"https://ordbokene.no/bm/107489");assert.equal(byWord("ha bange anelser").lexical.etymology_sources.length,0);
assert.equal(byWord("ha noe på hjertet").status,"kildekontrollert");assert.equal(byWord("ha noe på hjertet").sources[0].url,"https://naob.no/ordbok/hjerte_1");assert.equal(byWord("ha noe på hjertet").lexical.etymology_sources.length,0);
assert.equal(byWord("i fyr og flamme").status,"kildekontrollert");assert.equal(byWord("i fyr og flamme").sources[0].url,"https://ordbokene.no/nob/bm/113635");assert.equal(byWord("i fyr og flamme").lexical.etymology_sources.length,0);
assert.equal(byWord("pust i bakken").status,"kildekontrollert");assert.equal(byWord("pust i bakken").sources[0].url,"https://naob.no/ordbok/pust_2");assert.equal(byWord("pust i bakken").lexical.etymology_sources.length,0);
assert.equal(byWord("i full mundur").status,"kildekontrollert");assert.equal(byWord("i full mundur").sources[0].url,"https://naob.no/ordbok/mundur");assert.equal(byWord("i full mundur").lexical.etymology_sources.length,0);
assert.equal(byWord("gå skeis").status,"kildekontrollert");assert.equal(byWord("gå skeis").sources[0].url,"https://ordbokene.no/bm/52678");assert.equal(byWord("gå skeis").lexical.etymology_sources.length,0);
assert.equal(byWord("stå sin prøve").status,"kildekontrollert");assert.equal(byWord("stå sin prøve").sources[0].url,"https://naob.no/ordbok/pr%C3%B8ve_2");assert.equal(byWord("stå sin prøve").lexical.etymology_sources.length,0);
assert.equal(byWord("legge stein til byrden").status,"kildekontrollert");assert.equal(byWord("legge stein til byrden").sources[0].url,"https://naob.no/ordbok/byrde");assert.equal(byWord("legge stein til byrden").lexical.etymology_sources.length,0);
assert.equal(byWord("skyte spurv med kanoner").status,"kildekontrollert");assert.equal(byWord("skyte spurv med kanoner").sources[0].url,"https://ordbokene.no/nno/bm/103216");assert.equal(byWord("skyte spurv med kanoner").lexical.etymology_sources.length,0);
assert.equal(byWord("ta innersvingen på noen").status,"kildekontrollert");assert.equal(byWord("ta innersvingen på noen").sources[0].url,"https://naob.no/ordbok/innersving");assert.equal(byWord("ta innersvingen på noen").lexical.etymology_sources.length,0);
assert.equal(byWord("peke nese").status,"kildekontrollert");assert.equal(byWord("peke nese").sources[0].url,"https://naob.no/ordbok/nese_1");assert.equal(byWord("peke nese").lexical.etymology_sources.length,0);
assert.equal(byWord("ryke i tottene").status,"kildekontrollert");assert.equal(byWord("ryke i tottene").sources[0].url,"https://naob.no/ordbok/ryke");assert.equal(byWord("ryke i tottene").lexical.etymology_sources.length,0);
assert.equal(byWord("over en lav sko").status,"kildekontrollert");assert.equal(byWord("over en lav sko").sources[0].url,"https://naob.no/ordbok/sko_1");assert.equal(byWord("over en lav sko").lexical.etymology_sources.length,1);
assert.equal(byWord("kan mer enn sitt fadervår").status,"kildekontrollert");assert.equal(byWord("kan mer enn sitt fadervår").sources[0].url,"https://naob.no/ordbok/faderv%C3%A5r");assert.equal(byWord("kan mer enn sitt fadervår").lexical.etymology_sources.length,1);
assert.equal(byWord("tørr bak ørene").status,"kildekontrollert");assert.equal(byWord("tørr bak ørene").sources[0].url,"https://naob.no/ordbok/t%C3%B8rr");assert.equal(byWord("tørr bak ørene").lexical.etymology_sources.length,1);
assert.ok(data.meaning_groups.slice(194,197).every(g=>g.members.length===5&&g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V43 – dokumentert delpakke
assert.equal(byWord("drive gjøn").status,"kildekontrollert");assert.equal(byWord("drive gjøn").sources[0].url,"https://naob.no/ordbok/gj%C3%B8n");assert.equal(byWord("drive gjøn").lexical.etymology_sources.length,0);
assert.equal(byWord("i utrengsmål").status,"kildekontrollert");assert.equal(byWord("i utrengsmål").sources[0].url,"https://naob.no/ordbok/utrengsm%C3%A5l");assert.equal(byWord("i utrengsmål").lexical.etymology_sources.length,1);
assert.equal(byWord("å ta affære").status,"kildekontrollert");assert.equal(byWord("å ta affære").sources[0].url,"https://naob.no/ordbok/aff%C3%A6re");assert.equal(byWord("å ta affære").lexical.etymology_sources.length,0);
assert.equal(byWord("la humla suse").status,"kildekontrollert");assert.equal(byWord("la humla suse").sources[0].url,"https://naob.no/ordbok/humle_2");assert.equal(byWord("la humla suse").lexical.etymology_sources.length,1);
assert.equal(byWord("mat for mons").status,"kildekontrollert");assert.equal(byWord("mat for mons").sources[0].url,"https://naob.no/ordbok/mons_1");assert.equal(byWord("mat for mons").lexical.etymology_sources.length,1);
assert.equal(byWord("smaker av fugl").status,"kildekontrollert");assert.equal(byWord("smaker av fugl").sources[0].url,"https://naob.no/ordbok/fugl");assert.equal(byWord("smaker av fugl").lexical.etymology_sources.length,0);
assert.equal(byWord("å falle pladask").status,"kildekontrollert");assert.equal(byWord("å falle pladask").sources[0].url,"https://naob.no/ordbok/pladask");assert.equal(byWord("å falle pladask").lexical.etymology_sources.length,0);
assert.equal(byWord("garving").status,"kildekontrollert");assert.equal(byWord("garving").sources[0].url,"https://snl.no/garving");assert.equal(byWord("garving").lexical.etymology_sources.length,1);
assert.ok(data.meaning_groups.slice(197,200).every(g=>g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V43 – 17 individuelt dokumenterte tillegg
assert.equal(byWord("henge i stroppen").status,"kildekontrollert");assert.equal(byWord("henge i stroppen").sources[0].url,"https://naob.no/ordbok/stropper");assert.equal(byWord("henge i stroppen").lexical.etymology_sources.length,0);
assert.equal(byWord("å legge seg i selen").status,"kildekontrollert");assert.equal(byWord("å legge seg i selen").sources[0].url,"https://naob.no/ordbok/sele_1");assert.equal(byWord("å legge seg i selen").lexical.etymology_sources.length,0);
assert.equal(byWord("hissig på grøten").status,"kildekontrollert");assert.equal(byWord("hissig på grøten").sources[0].url,"https://naob.no/ordbok/gr%C3%B8ter");assert.equal(byWord("hissig på grøten").lexical.etymology_sources.length,1);
assert.equal(byWord("lage vei i vellinga").status,"kildekontrollert");assert.equal(byWord("lage vei i vellinga").sources[0].url,"https://naob.no/ordbok/vei");assert.equal(byWord("lage vei i vellinga").lexical.etymology_sources.length,0);
assert.equal(byWord("være framoverlent").status,"kildekontrollert");assert.equal(byWord("være framoverlent").sources[0].url,"https://naob.no/ordbok/framoverlent");assert.equal(byWord("være framoverlent").lexical.etymology_sources.length,0);
assert.equal(byWord("gå i frø").status,"kildekontrollert");assert.equal(byWord("gå i frø").sources[0].url,"https://naob.no/ordbok/fr%C3%B8_1");assert.equal(byWord("gå i frø").lexical.etymology_sources.length,0);
assert.equal(byWord("verken fugl eller fisk").status,"kildekontrollert");assert.equal(byWord("verken fugl eller fisk").sources[0].url,"https://naob.no/ordbok/fisk_1");assert.equal(byWord("verken fugl eller fisk").lexical.etymology_sources.length,0);
assert.equal(byWord("være på gyngende grunn").status,"kildekontrollert");assert.equal(byWord("være på gyngende grunn").sources[0].url,"https://naob.no/ordbok/engster");assert.equal(byWord("være på gyngende grunn").lexical.etymology_sources.length,0);
assert.equal(byWord("tretten på dusinet").status,"kildekontrollert");assert.equal(byWord("tretten på dusinet").sources[0].url,"https://naob.no/ordbok/dusin");assert.equal(byWord("tretten på dusinet").lexical.etymology_sources.length,0);
assert.equal(byWord("supperåd").status,"kildekontrollert");assert.equal(byWord("supperåd").sources[0].url,"https://naob.no/ordbok/supper%C3%A5d");assert.equal(byWord("supperåd").lexical.etymology_sources.length,1);
assert.equal(byWord("snydens full").status,"kildekontrollert");assert.equal(byWord("snydens full").sources[0].url,"https://naob.no/ordbok/snydens");assert.equal(byWord("snydens full").lexical.etymology_sources.length,0);
assert.equal(byWord("påseilet").status,"kildekontrollert");assert.equal(byWord("påseilet").sources[0].url,"https://naob.no/ordbok/p%C3%A5seilet");assert.equal(byWord("påseilet").lexical.etymology_sources.length,1);
assert.equal(byWord("fyrrig").status,"kildekontrollert");assert.equal(byWord("fyrrig").sources[0].url,"https://naob.no/ordbok/fyrig");assert.equal(byWord("fyrrig").lexical.etymology_sources.length,1);
assert.equal(byWord("halstarrighet").status,"kildekontrollert");assert.equal(byWord("halstarrighet").sources[0].url,"https://naob.no/ordbok/halsstarrighet");assert.equal(byWord("halstarrighet").lexical.etymology_sources.length,1);
assert.equal(byWord("uantagelig").status,"kildekontrollert");assert.equal(byWord("uantagelig").sources[0].url,"https://naob.no/ordbok/uantagelig");assert.equal(byWord("uantagelig").lexical.etymology_sources.length,0);
assert.equal(byWord("krisis").status,"kildekontrollert");assert.equal(byWord("krisis").sources[0].url,"https://naob.no/ordbok/krisis");assert.equal(byWord("krisis").lexical.etymology_sources.length,1);
assert.equal(byWord("sjarmøretappe").status,"kildekontrollert");assert.equal(byWord("sjarmøretappe").sources[0].url,"https://naob.no/ordbok/sjarm%C3%B8retappe");assert.equal(byWord("sjarmøretappe").lexical.etymology_sources.length,1);
assert.ok(data.meaning_groups.slice(200,205).every(g=>g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));

// V44 – tilgjengelige NAOB-artikler
assert.equal(byWord("trøskne").status,"kildekontrollert");assert.equal(byWord("trøskne").sources[0].url,"https://naob.no/ordbok/tr%C3%B8sken");assert.equal(byWord("trøskne").lexical.etymology_sources.length,1);
assert.equal(byWord("øreskje").status,"kildekontrollert");assert.equal(byWord("øreskje").sources[0].url,"https://naob.no/ordbok/%C3%B8reskje");assert.equal(byWord("øreskje").lexical.etymology_sources.length,0);
assert.equal(byWord("åletrang").status,"kildekontrollert");assert.equal(byWord("åletrang").sources[0].url,"https://naob.no/ordbok/%C3%A5letrang");assert.equal(byWord("åletrang").lexical.etymology_sources.length,1);
assert.equal(byWord("tøs").status,"kildekontrollert");assert.equal(byWord("tøs").sources[0].url,"https://naob.no/ordbok/t%C3%B8s");assert.equal(byWord("tøs").lexical.etymology_sources.length,1);
assert.equal(byWord("påpakning").status,"kildekontrollert");assert.equal(byWord("påpakning").sources[0].url,"https://naob.no/ordbok/p%C3%A5pakning");assert.equal(byWord("påpakning").lexical.etymology_sources.length,1);
assert.equal(byWord("mare").status,"kildekontrollert");assert.equal(byWord("mare").sources[0].url,"https://naob.no/ordbok/mare_2");assert.equal(byWord("mare").lexical.etymology_sources.length,1);
assert.equal(byWord("ørten").status,"kildekontrollert");assert.equal(byWord("ørten").sources[0].url,"https://naob.no/ordbok/%C3%B8rten");assert.equal(byWord("ørten").lexical.etymology_sources.length,1);
assert.ok(data.meaning_groups.slice(205,207).every(g=>g.members.every(m=>m.example_basis==="redaksjonelt_eksempel"&&m.example)));
assert.equal(byWord("ørten").lexical.word_classes.length,0);
assert.match(byWord("ørten").meaning,/determinativ/);

// V45 – milepæl 1000
assert.equal(byWord("knehøne").status,"kildekontrollert");assert.equal(byWord("knehøne").sources[0].url,"https://naob.no/ordbok/kneh%C3%B8ne");assert.equal(Boolean(byWord("knehøne").lexical.etymology),false);
assert.equal(byWord("mehe").status,"kildekontrollert");assert.equal(byWord("mehe").sources[0].url,"https://naob.no/ordbok/mehe");assert.equal(Boolean(byWord("mehe").lexical.etymology),true);
assert.equal(byWord("kulten").status,"kildekontrollert");assert.equal(byWord("kulten").sources[0].url,"https://naob.no/ordbok/kulten_1");assert.equal(Boolean(byWord("kulten").lexical.etymology),true);
assert.equal(byWord("slant").status,"kildekontrollert");assert.equal(byWord("slant").sources[0].url,"https://naob.no/ordbok/slant_2");assert.equal(Boolean(byWord("slant").lexical.etymology),true);
assert.equal(byWord("flokse").status,"kildekontrollert");assert.equal(byWord("flokse").sources[0].url,"https://naob.no/ordbok/flokse_1");assert.equal(Boolean(byWord("flokse").lexical.etymology),true);
assert.equal(byWord("berm").status,"kildekontrollert");assert.equal(byWord("berm").sources[0].url,"https://ordbokene.no/nob/nn/5502");assert.equal(Boolean(byWord("berm").lexical.etymology),true);
assert.equal(byWord("shanghaie").status,"kildekontrollert");assert.equal(byWord("shanghaie").sources[0].url,"https://ordbokene.no/nno/bm/51843");assert.equal(Boolean(byWord("shanghaie").lexical.etymology),true);
assert.equal(byWord("krugerrand").status,"kildekontrollert");assert.equal(byWord("krugerrand").sources[0].url,"https://www.gullbanken.no/kjope-gullmynter/krugerrand/");assert.equal(Boolean(byWord("krugerrand").lexical.etymology),true);
assert.equal(byWord("skritt for skritt").status,"kildekontrollert");assert.equal(byWord("skritt for skritt").sources[0].url,"https://ordbokene.no/nno/bm/105055");assert.equal(Boolean(byWord("skritt for skritt").lexical.etymology),false);
assert.equal(byWord("råde bot på").status,"kildekontrollert");assert.equal(byWord("råde bot på").sources[0].url,"https://ordbokene.no/bm/7143");assert.equal(Boolean(byWord("råde bot på").lexical.etymology),false);
assert.equal(byWord("ille til mote").status,"kildekontrollert");assert.equal(byWord("ille til mote").sources[0].url,"https://ordbokene.no/nno/bm/ILLE");assert.equal(Boolean(byWord("ille til mote").lexical.etymology),false);
assert.equal(byWord("i fleisen").status,"kildekontrollert");assert.equal(byWord("i fleisen").sources[0].url,"https://naob.no/ordbok/fleis");assert.equal(Boolean(byWord("i fleisen").lexical.etymology),false);
assert.equal(byWord("som hakka møkk").status,"kildekontrollert");assert.equal(byWord("som hakka møkk").sources[0].url,"https://naob.no/ordbok/m%C3%B8kk_1");assert.equal(Boolean(byWord("som hakka møkk").lexical.etymology),true);
assert.equal(byWord("pomp og prakt").status,"kildekontrollert");assert.equal(byWord("pomp og prakt").sources[0].url,"https://ordbokene.no/bm/POMP");assert.equal(Boolean(byWord("pomp og prakt").lexical.etymology),false);
assert.equal(byWord("titt og ofte").status,"kildekontrollert");assert.equal(byWord("titt og ofte").sources[0].url,"https://ordbokene.no/nno/bm/titt");assert.equal(Boolean(byWord("titt og ofte").lexical.etymology),false);
assert.equal(byWord("herrekvipering").status,"kildekontrollert");assert.equal(byWord("herrekvipering").sources[0].url,"https://naob.no/ordbok/herreekvipering");assert.equal(Boolean(byWord("herrekvipering").lexical.etymology),false);
assert.equal(byWord("ta rev i seilene").status,"kildekontrollert");assert.equal(byWord("ta rev i seilene").sources[0].url,"https://ordbokene.no/bm/48434");assert.equal(Boolean(byWord("ta rev i seilene").lexical.etymology),false);
assert.equal(byWord("kake").status,"kildekontrollert");assert.equal(byWord("kake").sources[0].url,"https://naob.no/ordbok/kake_3");assert.equal(Boolean(byWord("kake").lexical.etymology),true);

// V46 – dokumenterte vendinger og historiske former
assert.equal(byWord("hvermansen").status,"kildekontrollert");assert.equal(byWord("hvermansen").sources[0].url,"https://naob.no/ordbok/hvermannsen");assert.equal(Boolean(byWord("hvermansen").lexical.etymology),true);
assert.equal(byWord("innforlivet").status,"kildekontrollert");assert.equal(byWord("innforlivet").sources[0].url,"https://ordbokene.no/nob/bm/26433");assert.equal(Boolean(byWord("innforlivet").lexical.etymology),true);
assert.equal(byWord("skrive seg bak øret").status,"kildekontrollert");assert.equal(byWord("skrive seg bak øret").sources[0].url,"https://naob.no/ordbok/skrive");assert.equal(Boolean(byWord("skrive seg bak øret").lexical.etymology),true);
assert.equal(byWord("snu på flisa").status,"kildekontrollert");assert.equal(byWord("snu på flisa").sources[0].url,"https://naob.no/ordbok/flis_1");assert.equal(Boolean(byWord("snu på flisa").lexical.etymology),false);
assert.equal(byWord("klar av").status,"kildekontrollert");assert.equal(byWord("klar av").sources[0].url,"https://naob.no/ordbok/klar");assert.equal(Boolean(byWord("klar av").lexical.etymology),false);
assert.equal(byWord("stå laglig til for hogg").status,"kildekontrollert");assert.equal(byWord("stå laglig til for hogg").sources[0].url,"https://naob.no/ordbok/hugg");assert.equal(Boolean(byWord("stå laglig til for hogg").lexical.etymology),true);
assert.equal(byWord("ha svar på rede hånd").status,"kildekontrollert");assert.equal(byWord("ha svar på rede hånd").sources[0].url,"https://naob.no/ordbok/h%C3%A5nd");assert.equal(Boolean(byWord("ha svar på rede hånd").lexical.etymology),false);
assert.equal(byWord("lett som fot i hose").status,"kildekontrollert");assert.equal(byWord("lett som fot i hose").sources[0].url,"https://naob.no/ordbok/fot");assert.equal(Boolean(byWord("lett som fot i hose").lexical.etymology),true);
assert.equal(byWord("gi en god dag i").status,"kildekontrollert");assert.equal(byWord("gi en god dag i").sources[0].url,"https://naob.no/ordbok/god");assert.equal(Boolean(byWord("gi en god dag i").lexical.etymology),true);
assert.equal(byWord("troende til").status,"kildekontrollert");assert.equal(byWord("troende til").sources[0].url,"https://naob.no/ordbok/troendes");assert.equal(Boolean(byWord("troende til").lexical.etymology),false);
assert.equal(byWord("skrive seg fra").status,"kildekontrollert");assert.equal(byWord("skrive seg fra").sources[0].url,"https://naob.no/ordbok/skrive");assert.equal(Boolean(byWord("skrive seg fra").lexical.etymology),true);
assert.equal(byWord("øse seg opp").status,"kildekontrollert");assert.equal(byWord("øse seg opp").sources[0].url,"https://naob.no/ordbok/%C3%B8se_3");assert.equal(Boolean(byWord("øse seg opp").lexical.etymology),false);

// V47 – dokumenterte faste uttrykk
assert.equal(byWord("dette går over støvelskaftene").status,"kildekontrollert");assert.equal(byWord("dette går over støvelskaftene").sources[0].url,"https://naob.no/ordbok/st%C3%B8velskaft");
assert.equal(byWord("være i sine følelsers vold").status,"kildekontrollert");assert.equal(byWord("være i sine følelsers vold").sources[0].url,"https://naob.no/ordbok/vold");
assert.equal(byWord("ikke ha sine meningers mot").status,"kildekontrollert");assert.equal(byWord("ikke ha sine meningers mot").sources[0].url,"https://naob.no/ordbok/meningen");
assert.equal(byWord("å tjene til livets opphold").status,"kildekontrollert");assert.equal(byWord("å tjene til livets opphold").sources[0].url,"https://naob.no/ordbok/tjene");
assert.equal(byWord("gå i fistel").status,"kildekontrollert");assert.equal(byWord("gå i fistel").sources[0].url,"https://ordbokene.no/nob/bm/14987");
assert.equal(byWord("hvor david kjøpte ølet").status,"kildekontrollert");assert.equal(byWord("hvor david kjøpte ølet").sources[0].url,"https://naob.no/ordbok/%C3%B8l_2");
assert.equal(byWord("å la seg pille på nesen").status,"kildekontrollert");assert.equal(byWord("å la seg pille på nesen").sources[0].url,"https://naob.no/ordbok/pelle");

// V48 – faste uttrykk, direkte og nærvarianter
assert.equal(byWord("hoppe i det").status,"kildekontrollert");assert.equal(byWord("hoppe i det").sources[0].url,"https://naob.no/ordbok/hoppe_1");
assert.equal(byWord("sus i serken").status,"kildekontrollert");assert.equal(byWord("sus i serken").sources[0].url,"https://naob.no/ordbok/serk");
assert.equal(byWord("den gemene hop").status,"kildekontrollert");assert.equal(byWord("den gemene hop").sources[0].url,"https://ordbokene.no/bm/102850");
assert.equal(byWord("det er både sant og visst").status,"kildekontrollert");assert.equal(byWord("det er både sant og visst").sources[0].url,"https://naob.no/ordbok/viss");
assert.equal(byWord("ikke være tapt bak en vogn").status,"kildekontrollert");assert.equal(byWord("ikke være tapt bak en vogn").sources[0].url,"https://ordbokene.no/bm/106358");
assert.equal(byWord("vill i nikkersen").status,"kildekontrollert");assert.equal(byWord("vill i nikkersen").sources[0].url,"https://naob.no/ordbok/nikkers");
assert.equal(byWord("med vondt skal vondt fordrives").status,"kildekontrollert");assert.equal(byWord("med vondt skal vondt fordrives").sources[0].url,"https://naob.no/ordbok/ond");
assert.equal(byWord("ta ondet med rota").status,"kildekontrollert");assert.equal(byWord("ta ondet med rota").sources[0].url,"https://naob.no/ordbok/rot_2");
assert.equal(byWord("sette en kile inn i").status,"kildekontrollert");assert.equal(byWord("sette en kile inn i").sources[0].url,"https://naob.no/ordbok/kile_1");

// V49 – litterære uttrykk, ordtak og bibelord
assert.equal(byWord("befippelsen").status,"kildekontrollert");assert.equal(byWord("befippelsen").sources[0].url,"https://naob.no/ordbok/befippelse");
assert.equal(byWord("spilt møye").status,"kildekontrollert");assert.equal(byWord("spilt møye").sources[0].url,"https://naob.no/ordbok/spille_2");
assert.equal(byWord("snart fått er snart gått").status,"kildekontrollert");assert.equal(byWord("snart fått er snart gått").sources[0].url,"https://naob.no/ordbok/fikk");
assert.equal(byWord("stille i relieff").status,"kildekontrollert");assert.equal(byWord("stille i relieff").sources[0].url,"https://naob.no/ordbok/relieff");
assert.equal(byWord("gikk en kule varmt").status,"kildekontrollert");assert.equal(byWord("gikk en kule varmt").sources[0].url,"https://ordbokene.no/bm/32610");
assert.equal(byWord("det er ikke fullt før det renner over").status,"kildekontrollert");assert.equal(byWord("det er ikke fullt før det renner over").sources[0].url,"https://naob.no/ordbok/renne_4");
assert.equal(byWord("notere seg bak øret").status,"kildekontrollert");assert.equal(byWord("notere seg bak øret").sources[0].url,"https://ordbokene.no/nob/bm/129323");
assert.equal(byWord("den som er tro i smått, er også tro i stort").status,"kildekontrollert");assert.equal(byWord("den som er tro i smått, er også tro i stort").sources[0].url,"https://bibel.no/nettbibelen/les/nb-2011?book=LUK&chapter=16");

// V50 – norske og engelske vendinger
assert.equal(byWord("å ikke se ut i måneskinn").status,"kildekontrollert");assert.equal(byWord("å ikke se ut i måneskinn").sources[0].url,"https://naob.no/ordbok/m%C3%A5neskinn");
assert.equal(byWord("nesten skyter ingen mann av hesten").status,"kildekontrollert");assert.equal(byWord("nesten skyter ingen mann av hesten").sources[0].url,"https://naob.no/ordbok/nesten");
assert.equal(byWord("forgifte brønnen").status,"kildekontrollert");assert.equal(byWord("forgifte brønnen").sources[0].url,"https://agendamagasin.no/debatt/clemets-kamp/");
assert.equal(byWord("herre i eget hus").status,"kildekontrollert");assert.equal(byWord("herre i eget hus").sources[0].url,"https://www.psykologtidsskriftet.no/artikkel/2008as02ae-Herre-i-eget-hus");
assert.equal(byWord("a pie in the sky").status,"kildekontrollert");assert.equal(byWord("a pie in the sky").sources[0].url,"https://www.collinsdictionary.com/dictionary/english/pie-in-the-sky");
assert.equal(byWord("only a whisker away").status,"kildekontrollert");assert.equal(byWord("only a whisker away").sources[0].url,"https://www.collinsdictionary.com/dictionary/english/whisker");

// V51 – franske oppslagsord og historisk språkbruk
assert.equal(byWord("å anstå seg").status,"kildekontrollert");assert.equal(byWord("å anstå seg").sources[0].url,"https://naob.no/ordbok/anst%C3%A5");
assert.equal(byWord("subtiliser").status,"kildekontrollert");assert.equal(byWord("subtiliser").sources[0].url,"https://www.dictionnaire-academie.fr/article/A9S3214");
assert.equal(byWord("subtilité").status,"kildekontrollert");assert.equal(byWord("subtilité").sources[0].url,"https://www.dictionnaire-academie.fr/article/A9S3215");
assert.equal(byWord("ikke rett navla").status,"kildekontrollert");assert.equal(byWord("ikke rett navla").sources[0].url,"https://ordbokene.no/bm/104069");
assert.equal(byWord("sodomi").status,"kildekontrollert");assert.equal(byWord("sodomi").sources[0].url,"https://naob.no/ordbok/sodomi");
assert.equal(byWord("nå gir jeg meg ende over").status,"kildekontrollert");assert.equal(byWord("nå gir jeg meg ende over").sources[0].url,"https://ordbokene.no/bm/12589");

// V52 – bøyd form og historisk sensitivt ord
assert.equal(byWord("grimet").status,"kildekontrollert");assert.equal(byWord("grimet").sources[0].url,"https://naob.no/ordbok/grime_2");
assert.equal(byWord("tater").status,"kildekontrollert");assert.equal(byWord("tater").sources[0].url,"https://naob.no/ordbok/tater");
assert.ok(byWord("tater").review_flags.includes("historisk_eller_sensitiv_bruk"));

// V53 – utrop, tysk motto og kildeformer
assert.equal(byWord("splitte mine bramseil").status,"kildekontrollert");assert.equal(byWord("splitte mine bramseil").sources[0].url,"https://naob.no/ordbok/bramseil");
assert.equal(byWord("saft suse").status,"kildekontrollert");assert.equal(byWord("saft suse").sources[0].url,"https://naob.no/ordbok/saft");
assert.equal(byWord("muss es sein? es muss sein! es muss sein!").status,"kildekontrollert");assert.equal(byWord("muss es sein? es muss sein! es muss sein!").sources[0].url,"https://www.beethoven.de/en/media/view/5328396112363520");
assert.equal(byWord("ugagn(skråke)").status,"kildekontrollert");assert.equal(byWord("ugagn(skråke)").sources[0].url,"https://naob.no/ordbok/ugagn");
assert.equal(byWord("vaklevorent hus").status,"kildekontrollert");assert.equal(byWord("vaklevorent hus").sources[0].url,"https://naob.no/ordbok/vaklevoren");

// V54 – tiltale og faste vendinger
assert.equal(byWord("jeg skal vise deg hvor david kjøpte ølet!").status,"kildekontrollert");assert.equal(byWord("jeg skal vise deg hvor david kjøpte ølet!").sources[0].url,"https://naob.no/ordbok/%C3%B8l_2");
assert.equal(byWord("løpe fra ansvaret").status,"kildekontrollert");assert.equal(byWord("løpe fra ansvaret").sources[0].url,"https://ordbokene.no/bm/34484");
assert.equal(byWord("holde deg på den smale sti").status,"kildekontrollert");assert.equal(byWord("holde deg på den smale sti").sources[0].url,"https://ordbokene.no/bm/smal");
assert.equal(byWord("min gode mann").status,"kildekontrollert");assert.equal(byWord("min gode mann").sources[0].url,"https://naob.no/ordbok/min_4");
assert.equal(byWord("hæla i taket og tenna i tapeten").status,"kildekontrollert");assert.equal(byWord("hæla i taket og tenna i tapeten").sources[0].url,"https://www.dagbladet.no/nyheter/pa-fest-med-bon-jovi/65672076");

// V55 – originalformer og kildeformer
assert.equal(byWord("olja lyn").status,"kildekontrollert");assert.equal(byWord("olja lyn").sources[0].url,"https://naob.no/ordbok/lynet");
assert.equal(byWord("hold snavla, hold tåta").status,"kildekontrollert");assert.equal(byWord("hold snavla, hold tåta").sources[0].url,"https://naob.no/ordbok/snavl");
assert.equal(byWord("rose deg i høye ordelag").status,"kildekontrollert");assert.equal(byWord("rose deg i høye ordelag").sources[0].url,"https://naob.no/ordbok/tone_1");
assert.equal(byWord("skøyer(streker)").status,"kildekontrollert");assert.equal(byWord("skøyer(streker)").sources[0].url,"https://ordbokene.no/bm/sk%C3%B8yer");

// V56 – homonymer og dokumenterte vendinger
assert.equal(byWord("pling i bollen").status,"kildekontrollert");assert.equal(byWord("pling i bollen").sources[0].url,"https://naob.no/ordbok/pling_2");
assert.equal(byWord("lød").status,"kildekontrollert");assert.equal(byWord("lød").sources[0].url,"https://naob.no/ordbok/l%C3%B8d");
assert.equal(byWord("hans varemerke").status,"kildekontrollert");assert.equal(byWord("hans varemerke").sources[0].url,"https://naob.no/ordbok/varemerke");
assert.equal(byWord("går på klosettet").status,"kildekontrollert");assert.equal(byWord("går på klosettet").sources[0].url,"https://naob.no/ordbok/klosett");
assert.equal(byWord("vi må løfte i flokk").status,"kildekontrollert");assert.equal(byWord("vi må løfte i flokk").sources[0].url,"https://nasjonalforeningen.no/om-oss/nasjonalforeningen-for-folkehelsens-historie/");
assert.ok(byWord("lød").sources.length>=3);

// V57 – historiske former og direkte bruksbelegg
assert.equal(byWord("kopparret").status,"kildekontrollert");assert.equal(byWord("kopparret").sources[0].url,"https://ordbokene.no/nob/bm/100539");
assert.equal(byWord("brokadevest").status,"kildekontrollert");assert.equal(byWord("brokadevest").sources[0].url,"https://ordbokene.no/nob/nn/121310");
assert.equal(byWord("utrere").status,"kildekontrollert");assert.equal(byWord("utrere").sources[0].url,"https://naob.no/ordbok/outrere");
assert.equal(byWord("hogg innpå").status,"kildekontrollert");assert.equal(byWord("hogg innpå").sources[0].url,"https://matogreiser.no/?p=7114");
assert.ok(byWord("utrere").sources.length>=2);

// V58 – ordkombinasjon og grunnform
assert.equal(byWord("aldeles fabelaktig").status,"kildekontrollert");assert.equal(byWord("aldeles fabelaktig").sources[0].url,"https://naob.no/ordbok/aldeles");
assert.equal(byWord("ut på ferd").status,"kildekontrollert");assert.equal(byWord("ut på ferd").sources[0].url,"https://naob.no/ordbok/ferd");
assert.equal(byWord("å gid a meg").status,"kildekontrollert");assert.equal(byWord("å gid a meg").sources[0].url,"https://snl.no/gid");

// V59 – fagord, gresk grunnform og normaliserte oppslagsformer
assert.equal(byWord("adobebygning").status,"kildekontrollert");assert.equal(byWord("adobebygning").sources[0].url,"https://snl.no/adobe");
assert.equal(byWord("gesjeft(ig)").status,"kildekontrollert");assert.equal(byWord("gesjeft(ig)").sources[0].url,"https://naob.no/ordbok/geskjefter");
assert.equal(byWord("illusjonsmaling").status,"kildekontrollert");assert.equal(byWord("illusjonsmaling").sources[0].url,"https://snl.no/Enebakk_kirke");
assert.equal(byWord("krinein").status,"kildekontrollert");assert.equal(byWord("krinein").sources[0].url,"https://snl.no/kriterium");

// V60 – poetisk grunnform, adverb og historisk dansk
assert.equal(byWord("bevende (hjerte)").status,"kildekontrollert");assert.equal(byWord("bevende (hjerte)").sources[0].url,"https://naob.no/ordbok/bevet");
assert.equal(byWord("så saktens").status,"kildekontrollert");assert.equal(byWord("så saktens").sources[0].url,"https://naob.no/ordbok/saktens");
assert.equal(byWord("tvetunge").status,"kildekontrollert");assert.equal(byWord("tvetunge").sources[0].url,"https://www.ordnet.dk/ods/ordbog/Tvetunge");

// V61 – bøyningsform, botanisk fagord og dokumenterte nærformer
assert.equal(byWord("apoteket").status,"kildekontrollert");assert.equal(byWord("apoteket").sources[0].url,"https://naob.no/ordbok/apoteket");
assert.equal(byWord("efemerer").status,"kildekontrollert");assert.equal(byWord("efemerer").sources[0].url,"https://www.mn.uio.no/ibv/tjenester/kunnskap/plantefys/leksikon/t/torkestress.html");
assert.equal(byWord("fjomp(enisse)").status,"kildekontrollert");assert.equal(byWord("fjomp(enisse)").sources[0].url,"https://naob.no/ordbok/fjomp");
assert.equal(byWord("omforlades").status,"kildekontrollert");assert.equal(byWord("omforlades").sources[0].url,"https://naob.no/ordbok/forlatelse");
assert.equal(byWord("peppersmø").status,"kildekontrollert");assert.equal(byWord("peppersmø").sources[0].url,"https://ordbokene.no/bm/pepperm%C3%B8");

// V62 – dokumentert konstruksjon, historisk tiltale og fri ordkombinasjon
assert.equal(byWord("komme bums på meg").status,"kildekontrollert");assert.equal(byWord("komme bums på meg").sources[0].url,"https://naob.no/ordbok/bums_2");
assert.equal(byWord("edle herre").status,"kildekontrollert");assert.equal(byWord("edle herre").sources[0].url,"https://speiding.no/speiderprogram/speiderbasen/aktiviteter/den-hvite-ridderen");
assert.equal(byWord("utilhyllet beundrer").status,"kildekontrollert");assert.equal(byWord("utilhyllet beundrer").sources[0].url,"https://ordbokene.no/nno/bm/65404");

// V63 – ni dokumenterte oppføringer
assert.equal(byWord("bøtteknott").status,"kildekontrollert");assert.equal(byWord("bøtteknott").sources[0].url,"https://naob.no/ordbok/b%C3%B8tteknott");
assert.equal(byWord("noksagt").status,"kildekontrollert");assert.equal(byWord("noksagt").sources[0].url,"https://naob.no/ordbok/noksagt");
assert.equal(byWord("brillefin").status,"kildekontrollert");assert.equal(byWord("brillefin").sources[0].url,"https://ordbokene.no/nob/bm/7532");
assert.equal(byWord("skrabbelars").status,"kildekontrollert");assert.equal(byWord("skrabbelars").sources[0].url,"https://naob.no/ordbok/skrabbelars");
assert.equal(byWord("skrabbis").status,"kildekontrollert");assert.equal(byWord("skrabbis").sources[0].url,"https://naob.no/ordbok/skrabbis");
assert.equal(byWord("blodtåka").status,"kildekontrollert");assert.equal(byWord("blodtåka").sources[0].url,"https://www.journalisten.no/tv-2-sport-avsloring-fra-2019-far-konsekvenser-selskap-etterforskes-for-svindel/620224");
assert.equal(byWord("fader rullan").status,"kildekontrollert");assert.equal(byWord("fader rullan").sources[0].url,"https://www.dagsavisen.no/nyheter/om-forlatelse/7936764");
assert.equal(byWord("skittenromantisk").status,"kildekontrollert");assert.equal(byWord("skittenromantisk").sources[0].url,"https://leffeslab.com/bokdebutant-kathinka-steenstrup/");
assert.equal(byWord("død og grønne erter").status,"kildekontrollert");assert.equal(byWord("død og grønne erter").sources[0].url,"https://lokalhistoriewiki.no/wiki/Kjeldearkiv%3AOppvekst_p%C3%A5_Sinsen_-_Familien%2C_voksne_og_voksenliv_%28Erik_Skaudal%29");

// V64 – dokumenterte talemåter og kontekstbelegg
assert.equal(byWord("gamle bardun").status,"kildekontrollert");assert.equal(byWord("gamle bardun").sources[0].url,"https://naob.no/ordbok/bardun");
assert.equal(byWord("i all verdens land og rike").status,"kildekontrollert");assert.equal(byWord("i all verdens land og rike").sources[0].url,"https://naob.no/ordbok/rike");
assert.equal(byWord("nå skal de fattige få wienerbrød").status,"kildekontrollert");assert.equal(byWord("nå skal de fattige få wienerbrød").sources[0].url,"https://naob.no/ordbok/wienerbr%C3%B8d");
assert.equal(byWord("nisseluementalitet").status,"kildekontrollert");assert.equal(byWord("nisseluementalitet").sources[0].url,"https://www.dagsavisen.no/kultur/stutum-i-den-norske-folkesjelen/7228441");
assert.equal(byWord("sett at vi sier det sånn").status,"kildekontrollert");assert.equal(byWord("sett at vi sier det sånn").sources[0].url,"https://naob.no/ordbok/grankonglene");
assert.equal(byWord("før var jeg i tvil, nå er jeg ikke så sikker lenger").status,"kildekontrollert");assert.equal(byWord("før var jeg i tvil, nå er jeg ikke så sikker lenger").sources[0].url,"https://groups.google.com/g/no.kultur.humor/c/hMQ4Da1Ww00");

// V65 – ordbokbelegg, dialekt, historisk drakt og humor
assert.equal(byWord("apeloff").status,"kildekontrollert");assert.equal(byWord("apeloff").sources[0].url,"https://naob.no/ordbok/apeloff");
assert.equal(byWord("brillejesus").status,"kildekontrollert");assert.equal(byWord("brillejesus").sources[0].url,"https://naob.no/ordbok/brillejesus");
assert.equal(byWord("bøtteballetten").status,"kildekontrollert");assert.equal(byWord("bøtteballetten").sources[0].url,"https://naob.no/ordbok/b%C3%B8tteballett");
assert.equal(byWord("gutten i røyken").status,"kildekontrollert");assert.equal(byWord("gutten i røyken").sources[0].url,"https://naob.no/ordbok/r%C3%B8yk");
assert.equal(byWord("dreden").status,"kildekontrollert");assert.equal(byWord("dreden").sources[0].url,"https://www.vennesla.kommune.no/_f/p1/i346bf021-9e00-4696-acf8-98b7d16d3d4f/venneslamalet_til_web_ordliste-1.pdf#page=39");
assert.equal(byWord("samarie").status,"kildekontrollert");assert.equal(byWord("samarie").sources[0].url,"https://snl.no/samarie");
assert.equal(byWord("valutaslanger, kinnhester og knehøner").status,"kildekontrollert");assert.equal(byWord("valutaslanger, kinnhester og knehøner").sources[0].url,"https://730.no/brodrene-dal-og-vikingsverdets-forbannelse/");
assert.ok(byWord("brillejesus").review_flags.includes("historisk_eller_sensitiv_bruk"));
assert.ok(!byWord("dreden").review_flags.includes("uavklart_form"));
assert.ok(!byWord("samarie").review_flags.includes("uavklart_form"));
assert.ok(!byWord("valutaslanger, kinnhester og knehøner").review_flags.includes("uavklart_form"));

// V66 – direkte bruksbelegg og redaksjonell sammensetningsforklaring
assert.equal(byWord("ilddrake").status,"kildekontrollert");
assert.equal(byWord("ilddrake").sources[0].url,"https://www.norsesaga.no/thorstein-baeligjarmagns-ta778tt.html");
assert.equal(byWord("dem om det").status,"kildekontrollert");
assert.equal(byWord("dem om det").sources[0].url,"https://e24.no/norsk-oekonomi/i/93Pz6w/guttastemming");
assert.equal(byWord("fusalpjakke").status,"kildekontrollert");
assert.equal(byWord("fusalpjakke").sources[0].url,"https://fusalp.com/en-au/pages/alpine-memoirs-1");
assert.equal(byWord("malisè").status,"kildekontrollert");
assert.equal(byWord("kromoforbi").status,"kildekontrollert");

// V67 – historisk nærform og direkte kontekstbelegg
assert.equal(byWord("knott i ost").status,"kildekontrollert");
assert.equal(byWord("knott i ost").sources[0].url,"https://klassekampen.no/artikkel/2004-06-26/for-a-si-det-sann");
assert.equal(byWord("ynglingedager").status,"kildekontrollert");
assert.equal(byWord("ynglingedager").sources[0].url,"https://www.ordnet.dk/ods/ordbog/Rosen");
assert.equal(byWord("sigrumpa").status,"kildekontrollert");
assert.equal(byWord("stivsinnet blindhet").status,"kildekontrollert");

// V68 – dokumentert dialektkrysshenvisning og usikre nærformer
assert.equal(byWord("ølgubbe").status,"kildekontrollert");
assert.equal(byWord("ølgubbe").sources[0].url,"https://abcdocz.com/doc/2806846/last-ned-ordlista----verdal-historielag");
assert.equal(byWord("klondrian").status,"kildekontrollert");
assert.equal(byWord("lassiss").status,"kandidat");

// V69 – redaksjonelle billedforklaringer; usikker originalform beholdt
assert.equal(byWord("blå som lapis").status,"kildekontrollert");
assert.equal(byWord("blå som lapis").sources[0].url,"https://snl.no/lapis_lazuli");
assert.ok(byWord("blå som lapis").review_flags.includes("uavklart_form"));
assert.equal(byWord("giacometti-tynn").status,"kildekontrollert");
assert.equal(byWord("giacometti-tynn").sources[0].url,"https://snl.no/Alberto_Giacometti");
assert.ok(byWord("giacometti-tynn").review_flags.includes("uavklart_form"));
assert.equal(byWord("teglsteinspatio").status,"kildekontrollert");
assert.equal(byWord("teglsteinspatio").sources[0].url,"https://naob.no/ordbok/patio");
assert.ok(byWord("teglsteinspatio").review_flags.includes("uavklart_form"));
assert.equal(byWord("misantropologi").status,"kildekontrollert");
assert.equal(byWord("tanngard av perlemor").status,"kandidat");

// V70 – direkte bruksbelegg med usikker nærform
assert.equal(byWord("klondrian").status,"kildekontrollert");
assert.equal(byWord("klondrian").sources[0].url,"https://forum.kvinneguiden.no/topic/571757-morsomme-og-gamle-banneord/");
// V103: exact spelling attested; normalisation remains uncertain.
assert.ok(byWord("klondrian").review_flags.includes("normalisering_må_kontrolleres"));
assert.equal(byWord("sigrumpa").status,"kildekontrollert");
assert.equal(byWord("sigrumpa").sources[0].url,"https://flightsim.no/topic/4340-c5-galaxy-eller-c17-p%C3%A5-gardermoen/");
// V103: exact spelling attested; normalisation remains uncertain.
assert.ok(byWord("sigrumpa").review_flags.includes("normalisering_må_kontrolleres"));

// V71 – sitatbelegg og grunnord, med tydelige forbehold
assert.equal(byWord("stivsinnet blindhet").status,"kildekontrollert");
assert.equal(byWord("stivsinnet blindhet").sources[0].url,"https://livet.se/ord/rubrik/livets_utmaningar/9812_f%C3%B6r%C3%A4ndring_och_utveckling");
// V104: exact Norwegian translation attested, but its provenance remains uncertain.
assert.ok(!byWord("stivsinnet blindhet").review_flags.includes("uavklart_form"));
assert.equal(byWord("din sprett").status,"kildekontrollert");
assert.equal(byWord("din sprett").sources[0].url,"https://ordbokene.no/bm/56352");
assert.ok(byWord("din sprett").review_flags.includes("uavklart_form"));
assert.equal(byWord("ha et geip rund kjeften").status,"kildekontrollert");
assert.equal(byWord("ha et geip rund kjeften").sources[0].url,"https://naob.no/ordbok/jep");
assert.ok(byWord("ha et geip rund kjeften").review_flags.includes("uavklart_form"));
assert.equal(byWord("malisè").status,"kildekontrollert");
assert.equal(byWord("autovogn").status,"kildekontrollert");

// V72 – tekstbelegg, faglig nærform og eksplisitt usikkerhet
assert.equal(byWord("kromoforbi").sources[0].url,"https://img1.custompublish.com/getfile.php/4408415.1621.pltpmnitm7zwka/Okka-farger-fargeveileder-01-2018.pdf?return=www.eigersund.kommune.no#page=9");
assert.equal(byWord("kromoforbi").sources[1].url,"https://khio.no/en/events/703");
assert.ok(byWord("kromoforbi").review_flags.includes("uavklart_form"));
assert.equal(byWord("kromoforbi").lexical.domains.includes("medisin"),false);
assert.equal(byWord("misantropologi").status,"kildekontrollert");

// V73 – kontekstavgrenset tiltaleform, ikke generell ordbokbetydning
assert.equal(byWord("gamle kalosj").status,"kildekontrollert");
assert.equal(byWord("gamle kalosj").id,"sp-00303");
assert.equal(byWord("gamle kalosj").sources[0].url,"https://www.yumpu.com/no/document/view/17905240/kulturelle-fotspor-2011-biografier-oscar-lms/12");
assert.equal(byWord("gamle kalosj").sources[1].url,"https://www.comics.org/issue/1097741/?display=grid");
assert.match(byWord("gamle kalosj").meaning,/søkeindeksen/);
assert.equal(byWord("nei nå gir jeg meg over til kattemusikken").status,"kandidat");

// V74 – uformelt kontekstbelegg og eksplisitt merket nærform
assert.equal(byWord("få på pungen").status,"kildekontrollert");
assert.equal(byWord("få på pungen").sources[0].url,"https://forum.kvinneguiden.no/topic/1233365-helge-ingstad-havariet/page/3/");
assert.equal(byWord("få på pungen").sources[1].url,"https://www.diskusjon.no/topic/787317-glemte-ord-og-uttrykk/page/11/");
assert.equal(byWord("sitter som skudd i ost").status,"kildekontrollert");
assert.equal(byWord("sitter som skudd i ost").sources[0].url,"https://naob.no/ordbok/skudd");
assert.equal(byWord("sitter som skudd i ost").sources[1].url,"https://steigan.no/2016/05/klassekampen-og-samvirkelagskafeen/");
assert.ok(byWord("sitter som skudd i ost").review_flags.includes("uavklart_form"));
assert.match(byWord("sitter som skudd i ost").meaning,/ikke direkte belagt/);

// V75 – sannsynlige notatfeil; bare normalformenes betydning er dokumentert
assert.equal(byWord("malisè").status,"kildekontrollert");
assert.ok(byWord("malisè").review_flags.includes("uavklart_form"));
assert.equal(byWord("malisè").sources[0].url,"https://naob.no/ordbok/malise");
assert.match(byWord("malisè").meaning,/normalformen/);
assert.equal(byWord("der ligger huneren begravet").status,"kildekontrollert");
assert.ok(byWord("der ligger huneren begravet").review_flags.includes("uavklart_form"));
assert.equal(byWord("der ligger huneren begravet").sources[0].url,"https://ordbokene.no/bm/109290");
assert.match(byWord("der ligger huneren begravet").meaning,/normalformen/);
assert.notEqual(byWord("der ligger huneren begravet").id,byWord("der ligger hunden begravet").id);

// V76 – fri ordkombinasjon med dokumentert betydningsgrunnlag
assert.equal(byWord("hasidisk mundur").status,"kildekontrollert");
assert.ok(byWord("hasidisk mundur").review_flags.includes("uavklart_form"));
assert.equal(byWord("hasidisk mundur").sources[0].url,"https://ordbokene.no/bm/39476");
assert.equal(byWord("hasidisk mundur").sources[1].url,"https://snl.no/ortodoks_j%C3%B8dedom");
assert.match(byWord("hasidisk mundur").meaning,/ikke direkte belagt/);

// V77 – synonymbelegg med uttrykkelig avgrensning
// V111: exact form attested; historical use and note referent remain uncertain.
assert.ok(!byWord("autovogn").review_flags.includes("uavklart_form"));
assert.equal(byWord("autovogn").sources[0].url,"https://kryssord.no/kryssordbok/bil");
assert.match(byWord("autovogn").meaning,/historisk bruk/);
assert.equal(byWord("forvisserlig").status,"kandidat");

// V78 – historisk engelsk betydning, ikke norsk attestasjon
assert.equal(byWord("jerry").status,"kildekontrollert");
assert.ok(byWord("jerry").review_flags.includes("uavklart_form"));
assert.ok(byWord("jerry").review_flags.includes("historisk_eller_sensitiv_bruk"));
assert.match(byWord("jerry").meaning,/ikke belegg for et selvstendig norsk oppslagsord/);
assert.equal(byWord("misantropologi").status,"kildekontrollert");

// V79 – holde non, dokumentert grunnform og bevart notatform
assert.equal(byWord("holdt non").status,"kildekontrollert");
assert.ok(byWord("holdt non").review_flags.includes("uavklart_form"));
assert.equal(byWord("holdt non").sources[0].url,"https://ordbokene.no/bm,nn/non");
assert.match(byWord("holdt non").meaning,/halde non/);
assert.equal(byWord("tautonisk").status,"kandidat");

// V80: restrevisjonen skal følge kandidatregisteret uten å telle som betydningsbelegg.
{
 const review=JSON.parse(read('knowledge/sprakbibliotek/restreview.nb.json'));
 const remaining=data.entries.filter(e=>e.status==='kandidat');
 assert.equal(review.schema_version,1);
 assert.equal(new Set(review.entries.map(e=>e.id)).size,review.entries.length);
 assert.deepEqual(review.entries.map(e=>e.id).sort(),remaining.map(e=>e.id).sort());
 const allowed=new Set(['mulig_nærform','form_uten_betydning','kontekst_mangler','avgrenset_betydning']);
 for(const row of review.entries){
  const entry=remaining.find(e=>e.id===row.id);
  assert.equal(row.headword,entry.headword);
  assert.deepEqual(row.original_forms,entry.original_forms);
  assert.deepEqual(row.batches,entry.batches);
  assert.equal(row.decision,'behold_kandidat');
  assert.ok(allowed.has(row.review_status));
  assert.ok(row.reason.trim().length>10);
  assert.ok(row.evidence_urls.every(url=>api.safeSource(url)));
 }
}

// V81 – faglig begrepsbelegg, ikke direkte norsk formattestasjon
assert.equal(byWord("profan auraopplevelse").status,"kildekontrollert");
assert.ok(byWord("profan auraopplevelse").review_flags.includes("uavklart_form"));
assert.match(byWord("profan auraopplevelse").meaning,/Dorthe Jørgensen/);
assert.match(byWord("profan auraopplevelse").meaning,/ikke direkte belagt/);
assert.equal(byWord("rommelsk strategi").status,"kandidat");

// V82 – dokumentert fransk adjektiv, norsk notatform uavklart
assert.equal(byWord("prenosjonelle").status,"kildekontrollert");
assert.ok(byWord("prenosjonelle").review_flags.includes("uavklart_form"));
assert.match(byWord("prenosjonelle").meaning,/ikke er direkte belagt/);
assert.equal(byWord("kaldvølne").status,"kandidat");

// V83 – dokumentert dialektal nærform uten automatisk godkjenning
{
 const review=JSON.parse(read('knowledge/sprakbibliotek/restreview.nb.json'));
 const k=review.entries.find(e=>e.id==='sp-00472');
 assert.equal(byWord('kaldvølne').status,'kandidat');
 assert.equal(k.decision,'behold_kandidat');
 assert.ok(k.evidence_urls.includes('https://nesbyen.info/haraldsetn'));
 assert.match(k.reason,/ikke eksakt notatform/);
}

// V84 – nye formbelegg gir ikke automatisk godkjent betydning
{
 const review=JSON.parse(read('knowledge/sprakbibliotek/restreview.nb.json'));
 for(const [word,url] of [['forvisserlig','https://slaegtsbibliotek.dk/907626.pdf#page=85']]){
  assert.equal(byWord(word).status,'kandidat');
  const row=review.entries.find(e=>e.headword===word);
  assert.equal(row.decision,'behold_kandidat');
  assert.ok(row.evidence_urls.includes(url));
 }
}

// V85 – kontekst- og leddbelegg gir ikke automatisk godkjent helfrase
{
 const review=JSON.parse(read('knowledge/sprakbibliotek/restreview.nb.json'));
 for(const [id,word,url] of [["sp-00372","hedensk lykke","https://pederanker.com/wp-content/uploads/2012/03/anker-arne-nc3a6ss-sett-utenfra-2002.pdf#page=78"],["sp-01084","være flaskefôr","https://uu.diva-portal.org/smash/get/diva2%3A1842081/FULLTEXT01.pdf#page=140"]]){
  const row=review.entries.find(e=>e.id===id);
  assert.equal(byWord(word).status,'kandidat');
  assert.equal(row.decision,'behold_kandidat');
  assert.ok(row.evidence_urls.includes(url));
 }
}

// V86 – faglige nyord med avgrenset fremmedspråklig belegg
assert.equal(byWord('misantropologi').status,'kildekontrollert');
assert.ok(byWord('misantropologi').review_flags.includes('uavklart_form'));
assert.match(byWord('misantropologi').meaning,/ikke belegg for en etablert vitenskapelig disiplin/);
assert.ok(byWord('misantropologi').sources.some(s=>s.url==='https://www.kunsthalnord.dk/UserFiles/Kataloger/2015-10-31_Asbjorn_Skou.pdf#page=10'));

// V87 – ledd- og handelstreff er ikke helfrasebelegg
{
 const review=JSON.parse(read('knowledge/sprakbibliotek/restreview.nb.json'));
 for(const [id,urls] of [["sp-00653",["https://naob.no/ordbok/gi_1","https://naob.no/ordbok/kattemusikk"]],["sp-00169",["https://naob.no/ordbok/egge_2","https://ordbokene.no/nno/bm,nn/egse%7Cegge"]],["sp-01060",["https://fyndiq.no/hjemmet/bygg/verkty/tenger-og-avbitere/?page=119&q=&sort=no_shipping_time_max"]]]){
  const row=review.entries.find(e=>e.id===id);
  assert.equal(byWord(row.headword).status,'kandidat');
  assert.equal(row.decision,'behold_kandidat');
  assert.ok(urls.every(url=>row.evidence_urls.includes(url)));
 }
}

// V88 – museumsgjenstand og ordboknærform er ikke helfrase- eller formgodkjenning
{
 const review=JSON.parse(read('knowledge/sprakbibliotek/restreview.nb.json'));
 for(const [id,urls] of [["sp-01084",["https://www.gbm.no/sjofartsmuseet/no/artikler/flaskefor/","https://naob.no/ordbok/f%C3%B4r_2"]],["sp-00964",["https://naob.no/ordbok/teutonisk","https://ordbokene.no/bm/60540","https://snl.no/teutonisk"]]]){
  const row=review.entries.find(e=>e.id===id);
  assert.equal(byWord(row.headword).status,'kandidat');
  assert.equal(row.decision,'behold_kandidat');
  assert.ok(urls.every(url=>row.evidence_urls.includes(url)));
 }
}

// V89 – leddbelegg alene godkjenner ikke helfraser
{
 const review=JSON.parse(read('knowledge/sprakbibliotek/restreview.nb.json'));
 for(const [id,urls] of [["sp-00181",["https://cld.bbaw.de/lemma/lat/emigro","https://www.alatius.com/ls/index.php?l=emeritus"]],["sp-00957",["https://naob.no/ordbok/tanngard","https://naob.no/ordbok/perlemor"]],["sp-00830",["https://naob.no/ordbok/svi","https://naob.no/ordbok/synde"]]]){
  const row=review.entries.find(e=>e.id===id);
  assert.equal(byWord(row.headword).status,'kandidat');
  assert.equal(row.decision,'behold_kandidat');
  assert.ok(urls.every(url=>row.evidence_urls.includes(url)));
 }
}

// V90 – kildeavhengighet, latinsk form og svensk nærfrase
{
 const review=JSON.parse(read('knowledge/sprakbibliotek/restreview.nb.json'));
 for(const [id,urls] of [["sp-00725",["https://latindictionary.io/entry/pinso-pinsere-pinsi-pistus","https://ojs.novus.no/index.php/NON/article/download/1625/1609/2083#page=16"]],["sp-00567",[]],["sp-00581",[]],["sp-00784",["https://www.svensktidskrift.se/arkiv100/1953/57%20F%C3%B6rsvar%20av%20kust%20-%20f%C3%B6rsvar%20vid%20kust.pdf#page=3","https://www.svensktidskrift.se/arkiv100/1953/57%20F%C3%B6rsvar%20av%20kust%20-%20f%C3%B6rsvar%20vid%20kust.pdf#page=9"]]]){
  const row=review.entries.find(e=>e.id===id);
  assert.equal(byWord(row.headword).status,'kandidat');
  assert.equal(row.decision,'behold_kandidat');
  assert.ok(urls.every(url=>row.evidence_urls.includes(url)));
 }
 assert.match(review.entries.find(e=>e.id==='sp-00567').reason,/mulig felles kilde/);
 assert.match(review.entries.find(e=>e.id==='sp-00725').reason,/ingen sikker kobling/);
}

// V91 – mulig sammenblanding og sammensatte ord med uavklart betydning
{
 const review=JSON.parse(read('knowledge/sprakbibliotek/restreview.nb.json'));
 for(const [id,urls] of [["sp-00147",["https://naob.no/ordbok/klinge_2","https://ordbokene.no/bm/klinge","https://sprakradet.no/spraksporsmal-og-svar/stille-sporsmalstegn-ved/"]],["sp-00913",["https://ordbokene.no/bm/stolpe","https://ordbokene.no/bm/tufs","https://snl.no/tufs"]]]){
  const row=review.entries.find(e=>e.id===id);
  assert.equal(byWord(row.headword).status,'kandidat');
  assert.equal(row.decision,'behold_kandidat');
  assert.ok(urls.every(url=>row.evidence_urls.includes(url)));
 }
}

// V92 – fravær av direkte treff gir ikke betydningsgodkjenning
{
 const review=JSON.parse(read('knowledge/sprakbibliotek/restreview.nb.json'));
 for(const word of ["dølamoral","flettstaur","sprekkåpent","taterbytte","et perlekjede av latter","sukkertøybryster","kladdkokt ris","overdimensjonale samtaler","rote i spinatsuppen","ruse sine krigsmaskiner","han har nok et hjerte et sted, men veldig ofte glemmer han hvor det er"]){
  const row=review.entries.find(e=>e.headword===word);
  assert.ok(row);
  assert.equal(byWord(word).status,'kandidat');
  assert.equal(row.decision,'behold_kandidat');
  // V92 documented a historical search result, not a permanent ban on later evidence.
  assert.ok(Array.isArray(row.evidence_urls));
  assert.ok(row.evidence_urls.every(url=>api.safeSource(url)));
  assert.match(row.reason,/V92: Nytt nettsøk etter uttrykket ga ikke tilstrekkelig direkte form- eller betydningsbelegg/);
  assert.match(row.reason,/fravær av treff er ikke fraværsbevis/);
 }
}

// V93 – historisk nærform og dialektordliste, uten godkjenning av notatformen
{
 const review=JSON.parse(read('knowledge/sprakbibliotek/restreview.nb.json'));
 const row=review.entries.find(e=>e.id==='sp-00472');
 assert.equal(byWord('kaldvølne').status,'kandidat');
 assert.equal(row.decision,'behold_kandidat');
 assert.ok(["https://runeberg.org/friluftliv/0079.html","https://hallingminne.no/2016/10/29/fridtjof-nansens-dagboker-fra-nes-september-1898/","https://sites.google.com/site/lydsmia/dialektordliste"].every(url=>row.evidence_urls.includes(url)));
 assert.match(row.reason,/ikke et uavhengig litterært belegg/);
 assert.match(row.reason,/sidebildet kunne ikke åpnes/);
}

// V94 – sikre ordboknærformer og usikre svenske tekstuttrekk
{
 const review=JSON.parse(read('knowledge/sprakbibliotek/restreview.nb.json'));
 const row=review.entries.find(e=>e.id==='sp-00266');
 assert.equal(byWord('forvisserlig').status,'kandidat');
 assert.equal(row.decision,'behold_kandidat');
 assert.ok(["https://naob.no/ordbok/visselig","https://naob.no/ordbok/visseligen","https://tidskriftenale.se/wp-content/uploads/2024/02/NR_1_2017.pdf#page=32","https://tidningar.kb.se/search?from=1896-11-29&q=lagen+i&searchGranularity=part&to=1896-11-29"].every(url=>row.evidence_urls.includes(url)));
 assert.match(row.reason,/PDF-sidebildet kunne ikke hentes/);
 assert.match(row.reason,/originalside ikke kontrollert/);
}

// V95 – navnebelegg er ikke identifikasjon av notatets referent
{
 const review=JSON.parse(read('knowledge/sprakbibliotek/restreview.nb.json'));
 const row=review.entries.find(e=>e.id==='sp-00646');
 assert.equal(byWord('mæland').status,'kandidat');
 assert.equal(row.decision,'behold_kandidat');
 assert.ok(["https://stadnamn.kartverket.no/fakta/489692","https://runeberg.org/ngardnavne/11/0541.html","https://www.norskstadnamnleksikon.no/grunnord.aspx","https://runeberg.org/ngardnavne/13/0282.html"].every(url=>row.evidence_urls.includes(url)));
 assert.match(row.reason,/ikke fastslått identitet/);
}

// V96 – flere mulige leddbetydninger er ikke belegg for sammensetningen
{
 const review=JSON.parse(read('knowledge/sprakbibliotek/restreview.nb.json'));
 const row=review.entries.find(e=>e.id==='sp-01125');
 assert.equal(byWord('flettstaur').status,'kandidat');
 assert.equal(row.decision,'behold_kandidat');
 assert.ok(["https://naob.no/ordbok/staur","https://sprakradet.no/spraksporsmal-og-svar/bort-i-staur-og-vegger/","https://www.skien.kommune.no/by-og-naeringsutvikling/prosjekter-i-skien/prosjekter-i-skien-sentrum/kongensgate-torggata-telemarksgata-brekketrappa-og-raadhusplassen/video-bilder-og-illustrasjoner/arkeologiske-funn-i-kongens-gate/","https://vallemal.no/ord/5351"].every(url=>row.evidence_urls.includes(url)));
 assert.match(row.reason,/ikke en definisjon/);
}

// V97 – litterære næruttrykk og leddbelegg gir ikke automatisk statusendring
{
 const review=JSON.parse(read('knowledge/sprakbibliotek/restreview.nb.json'));
 for(const [id,urls] of [["sp-00904",["https://naob.no/ordbok/sprekk","https://naob.no/ordbok/gl%C3%B8tt"]],["sp-00794",["https://naob.no/ordbok/rouse%2Bto","https://naob.no/ordbok/krigsmaskin"]]]){
  const row=review.entries.find(e=>e.id===id);
  assert.equal(byWord(row.headword).status,'kandidat');
  assert.equal(row.decision,'behold_kandidat');
  assert.ok(urls.every(url=>row.evidence_urls.includes(url)));
 }
}

// V98 – historisk revisjon: URL-er, status og uavklart form er forskjellige størrelser.
// Øyeblikksbildet er historisk; ikke lås fremtidig godkjenningsstatus til disse tallene.
{
 const audit=JSON.parse(read('knowledge/sprakbibliotek/audit-v98.nb.json'));
 const c=audit.counts;
 assert.equal(c.checked+c.candidates,c.total);
 assert.equal(c.checked_with_unresolved_form+c.checked_without_unresolved_form_flag,c.checked);
 assert.equal(audit.checked_with_unresolved_form.length,c.checked_with_unresolved_form);
 assert.equal(audit.candidates.length,c.candidates);
 assert.equal(audit.candidates.filter(x=>x.evidence_url_count===0).length,c.candidates_without_evidence_urls);
 assert.equal(audit.candidates.filter(x=>x.evidence_url_count>0).length,c.candidates_with_evidence_urls);
 assert.equal(audit.candidates.reduce((n,x)=>n+x.evidence_url_count,0),c.candidate_url_occurrences);
 const rows=[...audit.candidates,...audit.checked_with_unresolved_form];
 assert.equal(new Set(rows.map(x=>x.id)).size,rows.length);
 for(const row of rows) assert.ok(data.entries.some(e=>e.id===row.id));
 for(const row of audit.candidates) assert.ok(row.next_action.trim().length>0);
}

// V99 – eksakt adjektivform bekreftet i to ordbøker.
assert.equal(byWord('nitid').status,'kildekontrollert');
assert.ok(!byWord('nitid').review_flags.includes('uavklart_form'));
assert.ok(byWord('nitid').sources.some(s=>s.url==='https://ordbokene.no/bm/40869'));
// V99 rejected two OCR hits; V102 subsequently documents a genuine printed variant.
assert.ok(byWord('køpenickade').review_flags.includes('normalisering_må_kontrolleres'));

// V101 – historisk uttrykksbelegg uten godkjenning av eksakt notatform.
{
 const row=byWord('holdt non');
 assert.equal(row.status,'kildekontrollert');
 assert.ok(row.review_flags.includes('uavklart_form'));
 assert.ok(["https://no.wikisource.org/wiki/Ordbog_over_det_norske_Folkesprog/H","https://projetbabel.org/document/norsk_ordbog_aasen.pdf#page=398","https://tidsskriftet.no/2015/03/tidligere-i-tidsskriftet/til-hverdag-og-fest"].every(url=>row.sources.some(s=>s.url===url)));
 assert.match(row.meaning,/ikke en universell definisjon/);
}

// V102 – actual printed variant, not normative spelling.
{
 const row=byWord('køpenickade');
 assert.equal(row.status,'kildekontrollert');
 assert.ok(!row.review_flags.includes('uavklart_form'));
 assert.ok(row.review_flags.includes('normalisering_må_kontrolleres'));
 assert.ok(row.sources.some(s=>s.url==='https://www.ishavsmuseet.no/wp-content/uploads/2023/02/isflaket-3-2022-.pdf#page=41'));
 assert.match(row.meaning,/ikke en normert skrivemåte/);
}

// V103 – documented informal spellings, not normative or etymological conclusions.
for(const [word,urls] of [["klondrian",["https://www.hifisentralen.no/forumet/threads/goe-gamle-ord-og-uttrykk.31353/","https://forum.klikk.no/foreldre/topic/144344715-er-ordet-%C2%ABhvilken%C2%BB-p%C3%A5-vei-ut-av-spr%C3%A5ket-v%C3%A5rt/"]],["sigrumpa",["https://www.diskusjon.no/topic/787317-glemte-ord-og-uttrykk/page/11/"]]]){
 const row=byWord(word);
 assert.equal(row.status,'kildekontrollert');
 assert.ok(!row.review_flags.includes('uavklart_form'));
 assert.ok(row.review_flags.includes('normalisering_må_kontrolleres'));
 assert.ok(urls.every(url=>row.sources.some(s=>s.url===url)));
 assert.match(row.meaning,/fortsatt uavklart/);
}

// V104 – translation provenance and geographically distinct meal contexts.
{
 const row=byWord('stivsinnet blindhet');
 assert.equal(row.status,'kildekontrollert');
 assert.ok(!row.review_flags.includes('uavklart_form'));
 assert.match(row.meaning,/ikke et autorisert norsk sitat/);
 assert.match(row.meaning,/Originalnotatets opphav er ikke avklart/);
 const non=byWord('holdt non');
 assert.ok(non.review_flags.includes('uavklart_form'));
 assert.ok(non.sources.some(s=>s.url==='https://www.frogn-historielag.org/id/1238701790/?visning=utskrift'));
 assert.match(non.meaning,/klokken tre i lokal tradisjon/);
 assert.match(non.meaning,/ikke attestasjon av holdt non/);
}

// V105 – homonym evidence and title-only attestation must not promote uncertain forms.
{
 const row=byWord('misantropologi');
 assert.ok(row.review_flags.includes('uavklart_form'));
 assert.ok(row.sources.some(s=>s.url==='https://myrlik666.bandcamp.com/music'));
 assert.ok(row.sources.some(s=>s.url==='https://music.apple.com/us/artist/myrlik666/1750760312'));
 assert.match(row.meaning,/tittelbelegg, ikke sikker attestasjon/);
 const review=JSON.parse(read('knowledge/sprakbibliotek/restreview.nb.json'));
 const egge=review.entries.find(e=>e.id==='sp-00169');
 assert.ok(egge.evidence_urls.includes('https://naob.no/ordbok/egge_1'));
 assert.equal(egge.decision,'behold_kandidat');
 assert.equal(byWord('egge seg ut').status,'kandidat');
}

// V106 – preserve source boundaries for literary, dialectal and title evidence.
for(const [word,urls,limitation] of [
 ['giacometti-tynn',['https://blogg.uit.no/llu001/bibliografi/217-2/'],/ikke attestasjon av sammensetningen/],
 ['malisè',['https://ordbokene.no/nn/malise','https://ordoguttrykk.wordpress.com/2020/05/13/dagens-ord-ii/'],/ikke sikker betydning eller aksentbelegg/],
 ['misantropologi',['https://myrlik666.bandcamp.com/album/misantropologi-2'],/3\. november 2025/]
]){
 const row=byWord(word);
 assert.equal(row.status,'kildekontrollert');
 assert.ok(row.review_flags.includes('uavklart_form'));
 assert.ok(urls.every(url=>row.sources.some(s=>s.url===url)));
 assert.match(row.meaning,limitation);
}

// V107 – contextual evidence does not establish the complete note phrase.
for(const [word,urls,limitation] of [
 ['din sprett',['https://naob.no/ordbok/sprett_2'],/bredere enn fysisk litenhet/],
 ['holdt non',['https://naob.no/ordbok/nuns','https://www.ossogelag.no/2026/01/04/hus-og-heim/','https://norsktradisjonsmat.no/maltidene/','https://www.vtb.no/nyhende/mat-og-maltid-i-gamle-dagar/576298'],/ikke den eksakte fortidsformen/]
]){
 const row=byWord(word);
 assert.equal(row.status,'kildekontrollert');
 assert.ok(row.review_flags.includes('uavklart_form'));
 assert.ok(urls.every(url=>row.sources.some(s=>s.url===url)));
 assert.match(row.meaning,limitation);
}

// V108 – distinguish normal form, idiom variant and referent evidence.
for(const [word,url,limitation] of [
 ['kromoforbi','https://kotemag.squarespace.com/artikler/2015/4/15/ny-tilnrming-til-farger-i-arkitektur-og-design',/ikke som uavhengige belegg/],
 ['sitter som skudd i ost','https://ordbokene.no/bm/skudd',/Helformen er fortsatt ikke belagt/],
 ['blå som lapis','https://snl.no/edelstener',/ikke et selvstendig litterært formbelegg/]
]){
 const row=byWord(word);
 assert.equal(row.status,'kildekontrollert');
 assert.ok(row.review_flags.includes('uavklart_form'));
 assert.ok(row.sources.some(s=>s.url===url));
 assert.match(row.meaning,limitation);
}

// V109 – place-name evidence and unverified index hits remain distinct.
{
 const non=byWord('holdt non');
 assert.ok(non.sources.some(s=>s.url==='https://www.norskstadnamnleksikon.no/grunnord.aspx'));
 assert.match(non.meaning,/Nonshaugen/);
 assert.ok(non.review_flags.includes('uavklart_form'));
 const review=JSON.parse(read('knowledge/sprakbibliotek/restreview.nb.json'));
 const ved=review.entries.find(e=>e.id==='sp-01060');
 assert.match(ved.reason,/originalinnlegget er ikke direkte verifisert/);
 assert.ok(!ved.evidence_urls.some(url=>url.includes('fluefiskesiden.no')));
 assert.equal(byWord('vedklemme').status,'kandidat');
}

// V110 – contextual references in the rest register are not approved definitions.
{
 const review=JSON.parse(read('knowledge/sprakbibliotek/restreview.nb.json'));
 for(const [id,word,urls] of [
 ['sp-00191','et perlekjede av latter',['https://naob.no/ordbok/perle_2','https://naob.no/ordbok/perlekjede']],
 ['sp-00496','kladdkokt ris',['https://naob.no/ordbok/kladd','https://naob.no/ordbok/kladas']],
 ['sp-00159','dølamoral',['https://naob.no/ordbok/d%C3%B8l_1','https://naob.no/ordbok/moral']]
 ]){
  const row=review.entries.find(e=>e.id===id);
  assert.ok(urls.every(url=>row.evidence_urls.includes(url)));
  assert.equal(row.decision,'behold_kandidat');
  assert.equal(byWord(word).status,'kandidat');
  assert.equal(byWord(word).meaning,null);
 }
}

// V111 – exact spelling does not imply historical provenance or normativity.
{
 const row=byWord('autovogn');
 assert.equal(row.status,'kildekontrollert');
 assert.ok(!row.review_flags.includes('uavklart_form'));
 assert.match(row.meaning,/ikke historisk bruk, alder, normering/);
 assert.ok(row.sources.some(s=>s.url==='https://www.diskusjon.no/topic/1065439-gamle-ord-ord-uttrykk/' && s.checked_on==='2026-12-13'));
 const ved=JSON.parse(read('knowledge/sprakbibliotek/restreview.nb.json')).entries.find(e=>e.id==='sp-01060');
 assert.match(ved.reason,/13\. februar 2009/);
 assert.ok(!ved.evidence_urls.some(u=>u.includes('fluefiskesiden.no')));
}

// V112 – Nordic noun evidence and secondary historical context do not attest note forms.
{
 const pre=byWord('prenosjonelle');
 assert.ok(pre.review_flags.includes('uavklart_form'));
 assert.ok(['https://www.saob.se/artikel/?pz=5&unik=P_1633-0267.SiRC','https://kryssord.no/kryssordbok/forestilling','https://kryssord.no/kryssordbok/kunnskap'].every(url=>pre.sources.some(s=>s.url===url)));
 assert.match(pre.meaning,/samme kilde/);
 assert.match(pre.meaning,/bekrefter verken den norske adjektivformen/);
 const non=byWord('holdt non');
 assert.ok(non.review_flags.includes('uavklart_form'));
 assert.ok(non.sources.some(s=>s.url==='https://lokalhistoriewiki.no/index.php?mobileaction=toggle_view_desktop&title=Kjeldearkiv%3AFimbul_nr_22_-_2004'));
 assert.match(non.meaning,/sekundær gjengivelse av Ryghs navneforklaring/);
}

// V113 – directly checked dialect evidence is not full-phrase attestation.
for(const [word,urls,limitation] of [
 ['holdt non',['https://sykkylven.sogenemnd.no/download/121/andre-publikasjonar/20538/ord-og-uttrykk-i-sykkylven.pdf#page=160','https://ryfylkemuseet.no/meir-om-mat-og-maltid/'],/Trykt side 160 er visuelt kontrollert/],
 ['ha et geip rund kjeften',['https://ordbokene.no/nno/nn/geip'],/ikke den eksakte notatvendingen/]
]){
 const row=byWord(word);
 assert.equal(row.status,'kildekontrollert');
 assert.ok(row.review_flags.includes('uavklart_form'));
 assert.ok(urls.every(url=>row.sources.some(s=>s.url===url)));
 assert.match(row.meaning,limitation);
}

// V114–V116 – keep contextual evidence separate from approved meanings and exact forms.
{
 const review=JSON.parse(read('knowledge/sprakbibliotek/restreview.nb.json'));
 for(const [id,word,url] of [
 ['sp-00581','linseprins','https://www.diskusjon.no/topic/606420-radioresepsjonen-diskut%C3%A9r-tidenes-lettbeinte-underholdningsprogram-her/?comment=24609011&do=findComment'],
 ['sp-01084','være flaskefôr','https://databaser.tidvis.no/customs/GoodDescriptions.jsp'],
 ['sp-00472','kaldvølne','https://no.wikisource.org/wiki/Side:Nansen,Fridtjof-Friluftsliv-1940.djvu/68']
 ]){
  const row=review.entries.find(e=>e.id===id);
  assert.equal(row.decision,'behold_kandidat');
  assert.ok(row.evidence_urls.includes(url));
  assert.equal(byWord(word).status,'kandidat');
  assert.equal(byWord(word).meaning,null);
 }
 const non=byWord('holdt non');
 assert.ok(non.review_flags.includes('uavklart_form'));
 assert.ok(non.sources.some(s=>s.url==='https://www.visarkiv.no/wp-content/uploads/2022/10/dovre-gunnar-rudi.pdf#page=4'));
 assert.match(non.meaning,/sidebildet var utilgjengelig/);
 assert.match(non.meaning,/ikke direkte attestasjon av holdt non/);
}

// V117 – curated additions, not promotion of the old rest register.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_01"));
 assert.equal(added.length,20);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&e.sources.some(s=>s.url.startsWith("https://naob.no/ordbok/"))&&e.lexical.etymology&&e.lexical.etymology_sources.length));
 assert.ok(added.every(e=>entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.equal(entries.filter(e=>e.status==="kandidat").length,124);
 assert.ok(api.search(entries,{batch:"ordskatt_01",query:"hugnad"}).some(e=>e.headword==="hugnad"));
}

// V118 – source-specific literary and dialect vocabulary.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_02"));
 assert.equal(added.length,17);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&e.lexical.etymology&&e.lexical.etymology_sources.length&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(byWord("ynde").sources.some(s=>s.url==="https://naob.no/ordbok/ynde_1"));
 assert.ok(api.search(entries,{batch:"ordskatt_02",query:"fjåg"}).some(e=>e.headword==="fjåg"));
}

// V119 – source-checked vocabulary, with distinct concrete and figurative senses.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_03"));
 assert.equal(added.length,21);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&e.lexical.etymology&&e.lexical.etymology_sources.length&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(byWord("kveik").sources.some(s=>s.url==="https://naob.no/ordbok/kveik_1"));
 assert.match(byWord("kveike").meaning,/ild/);
 assert.match(byWord("avglans").meaning,/minne/);
 assert.ok(api.search(entries,{batch:"ordskatt_03",query:"vederfarelse"}).some(e=>e.headword==="vederfarelse"));
}

// V120 – distinguish senses and do not assert unattested etymologies.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_04"));
 assert.equal(added.length,15);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.deepEqual(Array.from(byWord("blåne").lexical.word_classes),["substantiv","verb"]);
 assert.equal(byWord("blåne").sources.length,2);
 assert.equal(byWord("solgang").lexical.etymology,null);
 assert.equal(byWord("livslede").lexical.etymology,null);
 assert.ok(api.search(entries,{batch:"ordskatt_04",wordClass:"verb",query:"blåne"}).some(e=>e.headword==="blåne"));
}

// V121 – new literary, emotional and descriptive vocabulary.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_05"));
 assert.equal(added.length,18);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.equal(added.filter(e=>e.lexical.etymology).length,16);
 assert.equal(byWord("sorgtrett").lexical.etymology,null);
 assert.equal(byWord("hjertevarme").lexical.etymology,null);
 assert.ok(api.search(entries,{batch:"ordskatt_05",query:"sjeleve"}).some(e=>e.headword==="sjeleve"));
 assert.ok(byWord("sjelevånde").sources.some(s=>s.url==="https://naob.no/ordbok/sjelev%C3%A5nde"));
}

 // V122 – coastal vocabulary, with unsupported origins left open.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_06"));
 assert.equal(added.length,15);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&e.sources.some(s=>s.url.startsWith("https://naob.no/ordbok/"))&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.equal(added.filter(e=>e.lexical.etymology).length,6);
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)));
 assert.equal(byWord("havdis").lexical.etymology,null);
 assert.match(byWord("havgule").lexical.etymology,/hafgula/);
 assert.match(byWord("dønning").lexical.etymology,/nedertysk/);
 assert.ok(api.search(entries,{batch:"ordskatt_06",query:"båredrag"}).some(e=>e.headword==="båredrag"));
}

// V123 – literary vocabulary, distinct meanings and attested derivations.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_07"));
 assert.equal(added.length,22);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&e.lexical.etymology&&e.lexical.etymology_sources.length&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.match(byWord("ordhag").lexical.etymology,/orðhagr/);
 assert.match(byWord("høvisk").lexical.etymology,/courteis/);
 assert.match(byWord("skjelmsk").meaning,/foreldet betydning/);
 assert.ok(byWord("langmod").lexical.register.includes("foreldet"));
 assert.ok(api.search(entries,{batch:"ordskatt_07",wordClass:"adjektiv",query:"ordhag"}).some(e=>e.headword==="ordhag"));
}

// V124 – landscape vocabulary, source distinctions and explicitly open origins.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_08"));
 assert.equal(added.length,23);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.equal(added.filter(e=>e.lexical.etymology).length,17);
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)));
 assert.equal(byWord("skogsnar").lexical.etymology,null);
 assert.match(byWord("lon").lexical.etymology,/lón/);
 assert.match(byWord("gjuv").meaning,/eim/);
 assert.match(byWord("juv").meaning,/kløft/);
 assert.ok(byWord("gjel").sources.some(s=>s.url==="https://naob.no/ordbok/gjel_2"));
 assert.ok(api.search(entries,{batch:"ordskatt_08",query:"rimrose"}).some(e=>e.headword==="rimrose"));
}

// V125 – sounds, silence and moods: preserve uncertain and undocumented origins.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_09"));
 assert.equal(added.length,21);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.equal(added.filter(e=>e.lexical.etymology).length,17);
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)));
 assert.match(byWord("tyst").lexical.etymology,/Uviss/);
 assert.match(byWord("ljom").lexical.etymology,/hljómr/);
 assert.equal(byWord("klangbunn").lexical.etymology,null);
 assert.equal(byWord("sjelefred").lexical.etymology,null);
 assert.ok(byWord("sildre").sources.some(s=>s.url==="https://naob.no/ordbok/sildre_1"));
 assert.ok(api.search(entries,{batch:"ordskatt_09",query:"fredsæl"}).some(e=>e.headword==="fredsæl"));
}

// V126 – longing and character; keep absent etymologies open.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_10"));
 assert.equal(added.length,20);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.equal(added.filter(e=>e.lexical.etymology).length,14);
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)));
 assert.equal(byWord("utferdstrang").lexical.etymology,null);
 assert.equal(byWord("livsmot").lexical.etymology,null);
 assert.match(byWord("vennesæl").lexical.etymology,/vinsæll/);
 assert.match(byWord("hugheil").meaning,/Trygg/);
 assert.ok(api.search(entries,{batch:"ordskatt_10",query:"elskhug"}).some(e=>e.headword==="elskhug"));
}

// V127 – preserve distinct senses and explicitly open origins.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_11"));
 assert.equal(added.length,21);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.equal(added.filter(e=>e.lexical.etymology).length,19);
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)));
 assert.equal(byWord("klarsyn").lexical.etymology,null);
 assert.equal(byWord("munnrapp").lexical.etymology,null);
 assert.match(byWord("vankelmod").lexical.etymology,/Wankelmut/);
 assert.match(byWord("underfundig").meaning,/humor/);
 assert.ok(api.search(entries,{batch:"ordskatt_11",query:"samdrektig"}).some(e=>e.headword==="samdrektig"));
}

// V128 – traditional craft terms, precise homonyms and absent origins.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_12"));
 assert.equal(added.length,19);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.equal(added.filter(e=>e.lexical.etymology).length,18);
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)));
 assert.equal(byWord("fillerye").lexical.etymology,null);
 assert.match(byWord("vadmel").lexical.etymology,/vaðmál/);
 assert.match(byWord("kypert").lexical.etymology,/Trolig/);
 assert.ok(byWord("sikling").sources.some(s=>s.url==="https://naob.no/ordbok/sikling_2"));
 assert.ok(api.search(entries,{batch:"ordskatt_12",query:"vevnad"}).some(e=>e.headword==="vevnad"));
}

// V129 – maritime vocabulary; preserve precise meanings and explicitly open origins.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_13"));
 assert.equal(added.length,19);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.equal(added.filter(e=>e.lexical.etymology).length,16);
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)));
 assert.match(byWord("andøve").lexical.etymology,/usikker/);
 assert.match(byWord("færing").meaning,/tre årepar/);
 assert.equal(byWord("råseil").lexical.etymology,null);
 assert.ok(byWord("keip").sources.some(s=>s.url==="https://naob.no/ordbok/keip_1"));
 assert.ok(api.search(entries,{batch:"ordskatt_13",query:"andøve"}).some(e=>e.headword==="andøve"));
}

// V130 – farm and dairy heritage, with variant and homonym distinctions.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_14"));
 assert.equal(added.length,23);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.equal(added.filter(e=>e.lexical.etymology).length,21);
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)));
 assert.equal(byWord("skjørost").lexical.etymology,null);
 assert.equal(byWord("hesjestaur").lexical.etymology,null);
 assert.match(byWord("gomme").lexical.etymology,/Uviss/);
 assert.match(byWord("orv").lexical.etymology,/orf/);
 assert.ok(byWord("kjørel").original_forms.includes("kjerald"));
 assert.ok(byWord("sel").sources.some(s=>s.url==="https://naob.no/ordbok/sel_2"));
 assert.ok(api.search(entries,{batch:"ordskatt_14",query:"kjerald"}).some(e=>e.headword==="kjørel"));
}

// V131 – source-checked descriptions of disposition, including less common senses.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_15"));
 assert.equal(added.length,24);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.equal(added.filter(e=>e.lexical.etymology).length,23);
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)));
 assert.equal(byWord("livsfrisk").lexical.etymology,null);
 assert.match(byWord("lettlynt").meaning,/lettsindig/);
 assert.match(byWord("tekkelig").lexical.etymology,/þekkiligr/);
 assert.ok(byWord("staut").sources.some(s=>s.url==="https://naob.no/ordbok/staut_2"));
 assert.ok(api.search(entries,{batch:"ordskatt_15",query:"blidvoren"}).some(e=>e.headword==="blidvoren"));
}

// V132 – literary vocabulary for light, time and transience.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_16"));
 assert.equal(added.length,33);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.equal(added.filter(e=>e.lexical.etymology).length,26);
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)));
 assert.equal(byWord("månesigd").lexical.etymology,null);
 assert.equal(byWord("henvisne").lexical.etymology,null);
 assert.match(byWord("morild").lexical.etymology,/mǫrueldr/);
 assert.match(byWord("æve").lexical.etymology,/æfi/);
 assert.ok(api.search(entries,{batch:"ordskatt_16",query:"æve"}).some(e=>e.headword==="æve"));
}

// V133 – thought and imagination, including historical tvisyn and the variant tvesyn.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_17"));
 assert.equal(added.length,24);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.equal(added.filter(e=>e.lexical.etymology).length,23);
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)));
 assert.equal(byWord("tankefoster").lexical.etymology,null);
 assert.match(byWord("tvisyn").lexical.etymology,/Ferdaminne/);
 assert.match(byWord("apori").lexical.etymology,/aporia/);
 assert.ok(byWord("tvisyn").original_forms.includes("tvesyn"));
 assert.ok(api.search(entries,{batch:"ordskatt_17",query:"tvesyn"}).some(e=>e.headword==="tvisyn"));
}

// V134 – movement and expression, with precise homonyms and uncertain origins.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_18"));
 assert.equal(added.length,24);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>e.lexical.etymology&&e.lexical.etymology_sources.length&&e.lexical.word_classes.includes("verb")));
 assert.match(byWord("lufse").meaning,/hår/);
 assert.match(byWord("vralte").lexical.etymology,/Uviss/);
 assert.match(byWord("plire").lexical.etymology,/muligens/);
 assert.ok(byWord("skotte").sources.some(s=>s.url==="https://naob.no/ordbok/skotte_1"));
 assert.ok(api.search(entries,{batch:"ordskatt_18",query:"plire"}).some(e=>e.headword==="plire"));
}

// V135 – landscape and terrain.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_19"));
 assert.equal(added.length,24);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>e.lexical.etymology&&e.lexical.etymology_sources.length&&e.lexical.word_classes.includes("substantiv")&&e.lexical.domains.includes("natur_og_geografi")));
 assert.match(byWord("knatt").lexical.etymology,/knattr/);
 assert.match(byWord("sva").lexical.etymology,/svað/);
 assert.ok(byWord("kolle").sources.some(s=>s.url==="https://naob.no/ordbok/kolle_3"));
 assert.ok(api.search(entries,{batch:"ordskatt_19",query:"knatt"}).some(e=>e.headword==="knatt"));
}

// V136 – weather and winter conditions.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_20"));
 assert.equal(added.length,24);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>e.lexical.etymology&&e.lexical.etymology_sources.length&&e.lexical.word_classes.includes("substantiv")&&e.lexical.domains.includes("natur_og_geografi")));
 assert.match(byWord("kornmo").meaning,/torden/);
 assert.match(byWord("kornmo").lexical.etymology,/trolig/);
 assert.match(byWord("byge").lexical.etymology,/uviss/);
 assert.ok(byWord("rim").sources.some(s=>s.url==="https://naob.no/ordbok/rim_2"));
 assert.ok(byWord("fokk").sources.some(s=>s.url==="https://naob.no/ordbok/fokk_1"));
 assert.ok(api.search(entries,{batch:"ordskatt_20",query:"kornmo"}).some(e=>e.headword==="kornmo"));
}

// V137 – woodland vocabulary and botanical meanings.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_21"));
 assert.equal(added.length,24);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>e.lexical.etymology&&e.lexical.etymology_sources.length&&e.lexical.word_classes.includes("substantiv")&&e.lexical.domains.includes("natur_og_geografi")));
 assert.match(byWord("gadd").meaning,/oppreist/);
 assert.ok(byWord("gadd").sources.some(s=>s.url==="https://naob.no/ordbok/gadd_1"));
 assert.ok(api.search(entries,{batch:"ordskatt_21",query:"gadd"}).some(e=>e.headword==="gadd"));
 assert.match(byWord("turt").lexical.etymology,/Uviss/);
 assert.ok(byWord("bark").original_forms.includes("bork"));
}

// V138 – source-checked wildlife terms and animal sounds.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_22"));
 assert.equal(added.length,25);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>e.lexical.etymology&&e.lexical.etymology_sources.length&&e.lexical.domains.includes("natur_og_geografi")));
 assert.match(byWord("rugde").lexical.etymology,/Trolig/);
 assert.ok(byWord("tjeld").sources.some(s=>s.url==="https://naob.no/ordbok/tjeld_2"));
 assert.match(byWord("krykkje").lexical.etymology,/Uviss/);
 assert.ok(byWord("breke").lexical.word_classes.includes("verb"));
 assert.ok(api.search(entries,{batch:"ordskatt_22",query:"rugde"}).some(e=>e.headword==="rugde"));
}

// V139 – documented fish names, marine life and fisheries vocabulary.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_23"));
 assert.equal(added.length,25);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>e.lexical.etymology&&e.lexical.etymology_sources.length&&e.lexical.domains.includes("natur_og_geografi")));
 assert.ok(byWord("skrei").sources.some(s=>s.url==="https://naob.no/ordbok/skrei_1"));
 assert.ok(byWord("sik").sources.some(s=>s.url==="https://naob.no/ordbok/sik_2"));
 assert.match(byWord("smolt").lexical.etymology,/uviss/);
 assert.ok(byWord("gyte").lexical.word_classes.includes("verb"));
 assert.ok(api.search(entries,{batch:"ordskatt_23",query:"skrei"}).some(e=>e.headword==="skrei"));
}

// V140 – food heritage and cooking terms.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_24"));
 assert.equal(added.length,33);
 assert.equal(added.filter(e=>e.lexical.etymology).length,31);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)&&e.lexical.domains.includes("mat")));
 assert.match(byWord("goro").lexical.etymology,/gode råd/);
 assert.match(byWord("kavring").lexical.etymology,/Uviss/);
 assert.equal(byWord("nonsmat").lexical.etymology,null);
 assert.ok(api.search(entries,{batch:"ordskatt_24",query:"goro"}).some(e=>e.headword==="goro"));
}

// V141 – clothing, textiles and needlework.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_25"));
 assert.equal(added.length,31);
 assert.equal(added.filter(e=>e.lexical.etymology).length,26);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)&&e.lexical.domains.includes("klaer")));
 assert.match(byWord("nupereller").lexical.etymology,/Uviss/);
 assert.equal(byWord("livkjole").lexical.etymology,null);
 assert.ok(byWord("kyse").sources.some(s=>s.url==="https://naob.no/ordbok/kyse_1"));
 assert.ok(api.search(entries,{batch:"ordskatt_25",query:"pjone"}).some(e=>e.headword==="pjone"));
}

// V142 – historically documented trade and monetary terms.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_26"));
 assert.equal(added.length,26);
 assert.equal(added.filter(e=>e.lexical.etymology).length,23);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)&&e.lexical.domains.includes("juss_og_økonomi")));
 assert.ok(byWord("renning").sources.some(s=>s.url==="https://ordbokene.no/nob/bm/48120"));
 assert.ok(byWord("spesidaler").original_forms.includes("speciedaler"));
 assert.match(byWord("daler").lexical.etymology,/Joachimstal/);
 assert.equal(byWord("handelsbrev").lexical.etymology,null);
 assert.ok(api.search(entries,{batch:"ordskatt_26",query:"krambu"}).some(e=>e.headword==="krambod"));
}

// V143 – legal history and assemblies.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_27"));
 assert.equal(added.length,31);
 assert.equal(added.filter(e=>e.lexical.etymology).length,28);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)&&e.lexical.domains.includes("juss_og_økonomi")));
 assert.ok(byWord("hevd").sources.some(s=>s.url==="https://naob.no/ordbok/hevd_1"));
 assert.ok(byWord("åsete").sources.some(s=>s.url==="https://naob.no/ordbok/%C3%A5sete_2"));
 assert.ok(byWord("lagrett").original_forms.includes("lagrette"));
 assert.ok(byWord("fogd").original_forms.includes("fut"));
 assert.match(byWord("sorenskriver").lexical.etymology,/edsvoren skriver/);
 assert.equal(byWord("tingfred").lexical.etymology,null);
 assert.ok(api.search(entries,{batch:"ordskatt_27",query:"lagrette"}).some(e=>e.headword==="lagrett"));
}

// V144 – folklore and mythology.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_28"));
 assert.equal(added.length,33);
 assert.equal(added.filter(e=>e.lexical.etymology).length,30);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)&&e.lexical.domains.includes("historie_og_samfunn")));
 assert.ok(byWord("nøkk").sources.some(s=>s.url==="https://naob.no/ordbok/n%C3%B8kk_2"));
 assert.ok(byWord("galder").sources.some(s=>s.url==="https://naob.no/ordbok/galder_1"));
 assert.ok(byWord("dis").sources.some(s=>s.url==="https://naob.no/ordbok/dis_3"));
 assert.ok(byWord("jotun").original_forms.includes("jutul"));
 assert.equal(byWord("hamskifte").lexical.etymology,null);
 assert.ok(api.search(entries,{batch:"ordskatt_28",query:"jutul"}).some(e=>e.headword==="jotun"));
}

// V145 – oral literature and poetic forms.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_29"));
 assert.equal(added.length,32);
 assert.equal(added.filter(e=>e.lexical.etymology).length,27);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)&&e.lexical.domains.includes("språk_og_litteratur")));
 assert.match(byWord("skald").lexical.etymology,/uviss/);
 assert.equal(byWord("gammelstev").lexical.etymology,null);
 assert.ok(byWord("fornaldarsaga").original_forms.includes("fornaldersaga"));
 assert.ok(api.search(entries,{batch:"ordskatt_29",query:"fornaldersaga"}).some(e=>e.headword==="fornaldarsaga"));
}

// V146 – Norwegian traditional music and dance.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_30"));
 assert.equal(added.length,31);
 assert.equal(added.filter(e=>e.lexical.etymology).length,20);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)&&e.lexical.domains.includes("musikk_og_dans")));
 assert.ok(byWord("halling").sources.some(s=>s.url==="https://naob.no/ordbok/halling_1"));
 assert.match(byWord("reinlender").lexical.etymology,/Rheinländer/);
 assert.equal(byWord("neverlur").lexical.etymology,null);
 assert.ok(api.search(entries,{batch:"ordskatt_30",domain:"musikk_og_dans",query:"langeleik"}).some(e=>e.headword==="langeleik"));
}

// V147 – medical history and historical folk practices.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_31"));
 assert.equal(added.length,36);
 assert.equal(added.filter(e=>e.lexical.etymology).length,28);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)&&e.lexical.domains.includes("medisin")));
 assert.ok(byWord("radesyke").original_forms.includes("ratesyke"));
 assert.match(byWord("skjørbuk").lexical.etymology,/uviss/);
 assert.equal(byWord("signekjerring").lexical.etymology,null);
 assert.ok(byWord("årelate").lexical.word_classes.includes("verb"));
 assert.ok(api.search(entries,{batch:"ordskatt_31",domain:"medisin",query:"ratesyke"}).some(e=>e.headword==="radesyke"));
}

// V148 – traditional Norwegian architecture.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_32"));
 assert.equal(added.length,35);
 assert.equal(added.filter(e=>e.lexical.etymology).length,24);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)&&e.lexical.domains.includes("arkitektur_og_håndverk")));
 assert.match(byWord("størhus").lexical.etymology,/steikarahús/);
 assert.equal(byWord("årestue").lexical.etymology,null);
 assert.ok(byWord("beitskie").original_forms.includes("beitski"));
 assert.ok(api.search(entries,{batch:"ordskatt_32",domain:"arkitektur_og_håndverk",query:"beitski"}).some(e=>e.headword==="beitskie"));
}

// V149 – historical transport vocabulary.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_33"));
 assert.equal(added.length,46);
 assert.equal(added.filter(e=>e.lexical.etymology).length,32);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)&&e.lexical.domains.includes("historie_og_samfunn")));
 assert.match(byWord("pulk").lexical.etymology,/nordsamisk/);
 assert.equal(byWord("skyssplikt").lexical.etymology,null);
 assert.ok(byWord("kløvsal").original_forms.includes("kløvsadel"));
 assert.ok(api.search(entries,{batch:"ordskatt_33",domain:"historie_og_samfunn",query:"kløvsadel"}).some(e=>e.headword==="kløvsal"));
}

// V150 – mining and metallurgy vocabulary.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_34"));
 assert.equal(added.length,40);
 assert.equal(added.filter(e=>e.lexical.etymology).length,30);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)&&e.lexical.domains.includes("historie_og_samfunn")));
 assert.ok(byWord("gruve").sources.some(s=>s.url==="https://naob.no/ordbok/gruve_1"));
 assert.ok(byWord("malm").sources.some(s=>s.url==="https://naob.no/ordbok/malm_2"));
 assert.ok(byWord("mute").sources.some(s=>s.url==="https://naob.no/ordbok/mute_2")&&byWord("mute").lexical.word_classes.includes("verb"));
 assert.match(byWord("jernvinne").lexical.etymology,/jarnvinna/);
 assert.equal(byWord("myrmalm").lexical.etymology,null);
 assert.ok(api.search(entries,{batch:"ordskatt_34",domain:"historie_og_samfunn",query:"sjeide"}).some(e=>e.headword==="sjeide"));
}

// V151 – church history and monastic vocabulary.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_35"));
 assert.equal(added.length,43);
 assert.equal(added.filter(e=>e.lexical.etymology).length,40);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)&&e.lexical.domains.includes("historie_og_samfunn")));
 assert.match(byWord("abbed").lexical.etymology,/arameisk/);
 assert.equal(byWord("prestegjeld").lexical.etymology,null);
 assert.ok(byWord("breviarium").original_forms.includes("breviar"));
 assert.ok(api.search(entries,{batch:"ordskatt_35",domain:"historie_og_samfunn",query:"breviar"}).some(e=>e.headword==="breviarium"));
}

// V152 – historical defence and fortification vocabulary.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_36"));
 assert.equal(added.length,36);
 assert.equal(added.filter(e=>e.lexical.etymology).length,33);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)&&e.lexical.domains.includes("militaer")));
 assert.match(byWord("leidang").lexical.etymology,/leiðangr/);
 assert.equal(byWord("soldatlegd").lexical.etymology,null);
 assert.ok(api.search(entries,{batch:"ordskatt_36",domain:"militaer",query:"leidang"}).some(e=>e.headword==="leidang"));
}

// V153 – maritime vocabulary and historical coastal culture.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_37"));
 assert.equal(added.length,55);
 assert.equal(added.filter(e=>e.lexical.etymology).length,49);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)&&e.lexical.domains.includes("historie_og_samfunn")));
 assert.ok(byWord("baug").sources.some(s=>s.url==="https://naob.no/ordbok/baug_2"));
 assert.ok(byWord("kogge").original_forms.includes("kogg"));
 assert.match(byWord("certeparti").lexical.etymology,/charta partita/);
 assert.equal(byWord("fyrskip").lexical.etymology,null);
 assert.ok(api.search(entries,{batch:"ordskatt_37",query:"kogg"}).some(e=>e.headword==="kogge"));
}

// V154 – traditional fisheries and coastal livelihoods.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_38"));
 assert.equal(added.length,40);
 assert.equal(added.filter(e=>e.lexical.etymology).length,29);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)&&e.lexical.domains.includes("historie_og_samfunn")));
 assert.ok(byWord("jukse").sources.some(s=>s.url==="https://naob.no/ordbok/jukse_3"));
 assert.ok(byWord("jukse").original_forms.includes("juksa"));
 assert.match(byWord("djupsagn").lexical.etymology,/djúpshǫfn/);
 assert.equal(byWord("fiskerbonde").lexical.etymology,null);
 assert.ok(api.search(entries,{batch:"ordskatt_38",query:"juksa"}).some(e=>e.headword==="jukse"));
}

// V155 – forestry and exact-match search regression.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_39"));
 assert.equal(added.length,42);
 assert.equal(added.filter(e=>e.lexical.etymology).length,28);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)));
 const hits=api.search(entries,{query:"orv"});
 assert.equal(hits[0].id,"sp-01428");
 assert.ok(hits.length>15);
 assert.ok(hits.some(e=>e.headword==="forvitre"));
 assert.equal(api.search(entries,{query:"tømmerfløting"})[0].headword,"tømmerfløtning");
 assert.ok(byWord("hengsle").sources.some(s=>s.url==="https://naob.no/ordbok/hengsle_2"));
 assert.equal(byWord("tømmersaks").lexical.etymology,null);
}

// V156 – traditional milling, grain processing and baking.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_40"));
 assert.equal(added.length,19);
 assert.equal(added.filter(e=>e.lexical.etymology).length,12);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)&&e.lexical.domains.includes("mat")));
 assert.equal(api.search(entries,{query:"kornband"})[0].headword,"kornbånd");
 assert.equal(api.search(entries,{query:"orv"})[0].id,"sp-01428");
 assert.equal(byWord("kvernøye").lexical.etymology,null);
}

// V157 – dairy and summer farm vocabulary.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_41"));
 assert.equal(added.length,17);
 assert.equal(added.filter(e=>e.lexical.etymology).length,14);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)));
 assert.equal(api.search(entries,{query:"tjukkmelk"})[0].id,"sp-02297");
 assert.equal(api.search(entries,{query:"orv"})[0].id,"sp-01428");
}

// V158 – traditional food preservation.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_42"));
 assert.equal(added.length,27);
 assert.equal(added.filter(e=>e.lexical.etymology).length,15);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)));
 assert.equal(api.search(entries,{query:"spekefjøl"})[0].id,"sp-02301");
 assert.equal(api.search(entries,{query:"orv"})[0].id,"sp-01428");
}

// V159 – historical brewing vocabulary.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_43"));
 assert.equal(added.length,24);
 assert.equal(added.filter(e=>e.lexical.etymology).length,14);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)));
 assert.equal(api.search(entries,{query:"mungått"})[0].id,"sp-02329");
 assert.equal(api.search(entries,{query:"orv"})[0].id,"sp-01428");
}

// V160 – historical hearth and cooking vocabulary.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_44"));
 assert.equal(added.length,25);
 assert.equal(added.filter(e=>e.lexical.etymology).length,13);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)));
 assert.equal(api.search(entries,{query:"ildsten"})[0].id,"sp-02363");
 assert.equal(api.search(entries,{query:"orv"})[0].id,"sp-01428");
}

// V161 – traditional cooperage.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_45"));
 assert.equal(added.length,23);
 assert.equal(added.filter(e=>e.lexical.etymology).length,13);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)));
 assert.equal(api.search(entries,{query:"fustasje"})[0].id,"sp-02389");
 assert.equal(api.search(entries,{query:"orv"})[0].id,"sp-01428");
}

// V162 – basketry, birch bark and traditional carving.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_46"));
 assert.equal(added.length,22);
 assert.equal(added.filter(e=>e.lexical.etymology).length,15);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)));
 assert.equal(api.search(entries,{query:"neverkont"})[0].id,"sp-02397");
 assert.equal(api.search(entries,{query:"beinskurd"})[0].headword,"benskurd");
 assert.equal(api.search(entries,{query:"orv"})[0].id,"sp-01428");
}

// V163 – leatherworking, tanning and shoemaking.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_47"));
 assert.equal(added.length,27);
 assert.equal(added.filter(e=>e.lexical.etymology).length,16);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)));
 assert.equal(api.search(entries,{query:"bindsåle"})[0].id,"sp-02439");
 assert.equal(api.search(entries,{query:"sadelmaker"})[0].id,"sp-02432");
 assert.equal(api.search(entries,{query:"orv"})[0].id,"sp-01428");
}

// V164 – ceramics and historical pottery.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_48"));
 assert.equal(added.length,24);
 assert.equal(added.filter(e=>e.lexical.etymology).length,21);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)));
 assert.equal(api.search(entries,{query:"begitting"})[0].id,"sp-02458");
 assert.equal(api.search(entries,{query:"stengods"})[0].id,"sp-02461");
 assert.equal(api.search(entries,{query:"orv"})[0].id,"sp-01428");
}

// V165 – glassmaking and historical glassware.
{
 const added=entries.filter(e=>e.batches.includes("ordskatt_49"));
 assert.equal(added.length,39);
 assert.equal(added.filter(e=>e.lexical.etymology).length,16);
 assert.ok(added.every(e=>e.status==="kildekontrollert"&&entries.filter(x=>x.headword.toLowerCase()===e.headword.toLowerCase()).length===1));
 assert.ok(added.every(e=>Boolean(e.lexical.etymology)===Boolean(e.lexical.etymology_sources.length)));
 assert.equal(api.search(entries,{query:"beinglass"})[0].id,"sp-02477");
 assert.equal(api.search(entries,{query:"glassliperi"})[0].id,"sp-02484");
 assert.equal(api.search(entries,{query:"rømer"})[0].id,"sp-02487");
 assert.equal(api.search(entries,{query:"orv"})[0].id,"sp-01428");
}

// Sensitive ord: historisk kontekst og søkbar samling.
const sensitive=data.collections.items.find(c=>c.id==="sensitive_ord");
assert.equal(api.search(entries,{collection:sensitive}).length,32);
assert.ok(api.search(entries,{query:"sigøyner",collection:sensitive})[0].meaning.includes("selvbetegnelse"));
assert.ok(api.search(entries,{query:"åndssvak",collection:sensitive})[0].review_flags.includes("historisk_eller_sensitiv_bruk"));

assert.ok(api.search(entries,{query:"finn",collection:sensitive}).find(e=>e.headword==="finn").meaning.includes("Finland"));
assert.ok(api.search(entries,{query:"innfødt",collection:sensitive})[0].meaning.includes("noen tilfeller"));
assert.ok(api.search(entries,{query:"evneveik",collection:sensitive}).some(e=>e.id==="sp-00198"));

assert.ok(api.search(entries,{query:"ching-chong",collection:sensitive}).some(e=>e.headword==="ching chong"));
assert.equal(api.search(entries,{query:"risknasker",collection:sensitive})[0].status,"kandidat");
assert.equal(api.search(entries,{query:"chip chop",collection:sensitive})[0].status,"kildekontrollert");

assert.ok(api.search(entries,{query:"ching chang chong",collection:sensitive}).some(e=>e.headword==="ching chong"));
assert.ok(api.search(entries,{query:"chip chop",collection:sensitive})[0].meaning.includes("ikke hvilken folkegruppe"));

assert.ok(api.search(entries,{query:"kuli",collection:sensitive}).some(e=>e.id==="sp-02538"&&e.meaning.includes("annet opphav")));

// V166 – de to redaksjonelle puljene bevares uten dupliserte oppslagsord.
{
 const psych=data.collections.items.find(c=>c.id==="psykisk_helse_sprak");
 const all=api.search(entries,{collection:psych});
 assert.equal(all.length,137);
 assert.equal(all.filter(e=>e.status==="kandidat").length,94);
 assert.equal(all.filter(e=>e.status==="kildekontrollert").length,43);
 assert.ok(all.filter(e=>e.status==="kandidat").every(e=>e.meaning===null&&e.sources.length===0));
 assert.ok(all.find(e=>e.headword==="åndssvak").batches.includes("sensitive_ord_1"));
 assert.ok(all.find(e=>e.headword==="sinnssyk").batches.includes("sensitive_ord_1"));
 assert.equal(new Set(entries.map(e=>e.id)).size,entries.length);
}

// V167 – 15 ord dokumentert uten å endre eksisterende ID-er.
{
 const updated=["sp-02539","sp-02540","sp-02542","sp-02544","sp-02545","sp-02548","sp-02553","sp-02554","sp-02557","sp-02594","sp-02609","sp-02610","sp-02563","sp-02543","sp-02546"].map(id=>entries.find(e=>e.id===id));
 assert.equal(updated.length,15);
 assert.ok(updated.every(e=>e.status==="kildekontrollert"&&e.sources.some(s=>s.verification==="verified"&&s.url.startsWith("https://naob.no/ordbok/"))));
 assert.equal(updated.filter(e=>e.lexical.etymology).length,14);
 assert.equal(byWord("sinnssvak").lexical.etymology,null);
 assert.equal(byWord("sprøing").status,"kandidat");
 assert.match(byWord("tosk").meaning,/Ikke en betegnelse på psykisk lidelse/);
 assert.match(byWord("dårekiste").meaning,/Foreldet/);
}

// V168 – uttrykksbelegg, ikke medisinsk karakteristikk.
{
 const updated=["sp-02569","sp-02568","sp-02571","sp-02572","sp-02573","sp-02581","sp-02582","sp-02583","sp-02584","sp-02585","sp-02586","sp-02587","sp-02589","sp-02593"].map(id=>entries.find(e=>e.id===id));
 assert.equal(updated.length,14);
 assert.ok(updated.every(e=>e.status==="kildekontrollert"&&e.lexical.word_classes.includes("uttrykk")&&e.lexical.etymology===null));
 assert.equal(byWord("ha en skrue løs").sources[0].url,"https://naob.no/ordbok/skrue");
 assert.equal(byWord("gå fra konseptene").sources[0].url,"https://naob.no/ordbok/konsept");
 assert.match(byWord("miste grepet").meaning,/ikke i seg selv/);
 assert.equal(byWord("ikke helt i vater").status,"kandidat");
}

// V169 – flertydige ord, medisinske betegnelser og uttrykksbelegg.
{
 const updated=["sp-02550","sp-02551","sp-02552","sp-02559","sp-02601","sp-02602","sp-02603","sp-02604","sp-02606","sp-02607","sp-02672","sp-02673"].map(id=>entries.find(e=>e.id===id));
 assert.ok(updated.every(e=>e.status==="kildekontrollert"&&e.sources.some(s=>s.verification==="verified")));
 assert.equal(updated.filter(e=>e.lexical.etymology).length,10);
 assert.match(byWord("bipolar").meaning,/to poler/);
 assert.match(byWord("psykotisk").meaning,/ikke i seg selv et skjellsord/);
 assert.match(byWord("gal").meaning,/ikke en diagnose/);
 assert.equal(byWord("splitter pine gal").lexical.etymology,null);
}
