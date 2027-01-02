const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const base="akademi/skrivekunst/";
const html=read(base+"sjangerbibliotek.html");
const ids=["nyhetsartikkel","reportasje","essay","petit","feuilleton","causerie","portrett","samtale","filosofisk-betraktning","samtidsdiagnose","kulturkritikk","satire","historisk-parallell","vitenskapelig-forklaring","undersokende-artikkel","kommentar","polemikk","kunstessay","ideartikkel","naturfortelling","systemkritikk","forklarende-nyhetsartikkel","historisk-guide"];
const cards=[...html.matchAll(/<article class="panel genre" id="([^"]+)">([\s\S]*?)<\/article>/g)];
assert.deepEqual(cards.map(c=>c[1]),ids);
assert.equal(new Set(ids).size,23);
for(const [_,id,content] of cards){
  assert.ok(html.includes('data-genre="'+id+'"'));
  for(const label of ["Undersjangre og varianter","Sjangerhistorie","Kjennetegn","Virkemidler","Komposisjonsmuligheter","Forbilder og lesekandidater","Fallgruver","Praktisk eksempel (hypotetisk)","Spørsmål til nyhetsjakten"]){
    assert.ok(content.includes("<dt><strong>"+label+"</strong></dt><dd>"),id+": "+label);
  }
  assert.match(content,/href="https:\/\//);
}
for(const a of html.matchAll(/href="#([^"]+)"/g))assert.ok(html.includes('id="'+a[1]+'"'),a[1]);
assert.match(read("skrivekunstakademiet.html"),/href="akademi\/skrivekunst\/sjangerbibliotek\.html"/);
assert.match(read(base+"aha.html"),/href="sjangerbibliotek\.html"/);
assert.match(read(base+"aha.html"),/src="sjangerbibliotek-nav.js"/);
assert.match(read(base+"aha.html"),/id="aha-genre-resources"/);
// The import test separately verifies all source-pinned original bytes.
// Exercise filter and direct-anchor behavior without a device or network.
function node(o={}){return Object.assign({hidden:false,textContent:"",events:{},addEventListener(k,fn){this.events[k]=fn;},focus(){},scrollIntoView(){this.scrolled=true;}},o);}
const entries=cards.map(c=>node({id:c[1],textContent:c[2]}));
const links=ids.map(id=>node({dataset:{genre:id}}));
const elements={sokefelt:node({hidden:true}),sjangersok:node({value:""}),nullstill:node(),treff:node()};
const win=node(), location={hash:""};
vm.runInNewContext(read(base+"sjangerbibliotek.js"),{window:win,location,document:{getElementById:k=>elements[k],querySelectorAll:k=>k===".genre"?entries:links}});
assert.equal(elements.treff.textContent,"23 av 23 oppføringer");
assert.equal(elements.sokefelt.hidden,false);
elements.sjangersok.value="Montaigne";elements.sjangersok.events.input();
assert.equal(entries.find(e=>e.id==="essay").hidden,false);
assert.equal(entries.find(e=>e.id==="satire").hidden,true);
assert.equal(links.find(e=>e.dataset.genre==="satire").hidden,true);
location.hash="#satire";win.events.hashchange();
assert.equal(elements.treff.textContent,"23 av 23 oppføringer");
assert.equal(entries.find(e=>e.id==="satire").scrolled,true);
elements.sjangersok.value="xyz123ingenresultat";elements.sjangersok.events.input();
assert.equal(elements.treff.textContent,"0 av 23 oppføringer");
elements.nullstill.events.click();assert.equal(elements.treff.textContent,"23 av 23 oppføringer");
console.log("Sjangerbibliotek: 23 oppføringer, felt, kilder, navigasjon, søk og direkte lenker bestått");

const navEls={"aha-genre-resources":node(),"aha-genre-title":node(),"aha-genre-link":node()};
const navWindow=node(),navLocation={hash:"#fag/historieskriving"};
vm.runInNewContext(read(base+"sjangerbibliotek-nav.js"),{window:navWindow,location:navLocation,document:{getElementById:k=>navEls[k]}});
assert.equal(navEls["aha-genre-resources"].hidden,false);
assert.equal(navEls["aha-genre-link"].href,"sjangerbibliotek.html#sjangerhistorie");
navLocation.hash="#doc/fag/historieskriving/fagbibliotek.md";navWindow.events.hashchange();
assert.equal(navEls["aha-genre-resources"].hidden,false);
navLocation.hash="#bibliotek";navWindow.events.hashchange();
assert.equal(navEls["aha-genre-link"].href,"sjangerbibliotek.html");
navLocation.hash="#fag/retorikk";navWindow.events.hashchange();
assert.equal(navEls["aha-genre-resources"].hidden,true);

// V2: the historically oriented reading path and all seven additions are reachable.
const history=html.match(/<section class="panel" id="sjangerhistorie">([\s\S]*?)<\/section>/)[1];
for(const id of ids.slice(15,22)){
  const card=cards.find(c=>c[1]===id)[2];
  assert.ok(history.includes('href="#'+id+'"'),id+" missing historical link");
  assert.ok(card.includes("Akademiredskap i praksis"),id);
  assert.ok((card.match(/href="https:\/\/(?:snl\.no|www\.pulitzer\.org)\//g)||[]).length>=2,id+" source coverage");
}
elements.sjangersok.value="Frankfurterskolen";elements.sjangersok.events.input();
assert.equal(entries.find(e=>e.id==="systemkritikk").hidden,false);
assert.equal(entries.find(e=>e.id==="kunstessay").hidden,true);
location.hash="#kunstessay";win.events.hashchange();
assert.equal(elements.treff.textContent,"23 av 23 oppføringer");
assert.equal(entries.find(e=>e.id==="kunstessay").scrolled,true);

// V3: every entry has exactly one primary family; all hybrids have valid, different forms.
const familySection=html.match(/<section class="panel" id="sjangerfamilier">([\s\S]*?)<section class="panel" id="blandingsformer">/)[1];
const families=[...familySection.matchAll(/<section class="genre-family" id="familie-([^"]+)".*?>([\s\S]*?)<\/section>/g)];
assert.equal(families.length,6);
const membership=families.flatMap(f=>[...f[2].matchAll(/href="#([^"]+)"/g)].map(m=>m[1]));
assert.deepEqual(membership.slice().sort(),ids.slice().sort());
const hybrids=[...html.matchAll(/class="genre-hybrid" data-primary="([^"]+)" data-secondary="([^"]+)"/g)];
assert.equal(hybrids.length,7);
for(const [,primary,secondary] of hybrids){assert.ok(ids.includes(primary));assert.ok(ids.includes(secondary));assert.notEqual(primary,secondary);}
assert.match(history,/href="#sjangerfamilier"/);
console.log("V3: six families, 23 unique memberships, seven valid hybrids and history cross-link");

// V4: all 23 genres are cross-linked from 18 distinct devices; all local anchors resolve.
const devicesPage=read(base+"virkemiddelbibliotek.html");
const devices=[...devicesPage.matchAll(/<article class="device" id="grep-([^"]+)">([\s\S]*?)<\/article>/g)];
assert.equal(devices.length,18);assert.equal(new Set(devices.map(d=>d[1])).size,18);
const deviceGenres=new Set();
for(const [_,id,body] of devices){for(const label of ["Funksjon","Bruk i nyhetsjakten","Praktisk eksempel (hypotetisk)","Fallgruve og kontroll"])assert.ok(body.includes("<dt><strong>"+label+"</strong></dt><dd>"),id+":"+label);const refs=[...body.matchAll(/href="sjangerbibliotek\.html#([^"]+)"/g)].map(x=>x[1]);const expectedRefs=['kronologi','spor'].includes(id)?4:3;assert.equal(refs.length,expectedRefs);assert.equal(new Set(refs).size,expectedRefs);refs.forEach(ref=>{assert.ok(ids.includes(ref));deviceGenres.add(ref);});}
assert.deepEqual([...deviceGenres].sort(),ids.slice().sort());
for(const a of devicesPage.matchAll(/href="#([^"]+)"/g))assert.ok(devicesPage.includes('id="'+a[1]+'"'),a[1]);
assert.match(html,/href="virkemiddelbibliotek\.html"/);assert.match(history,/href="virkemiddelbibliotek\.html#historisk-metode"/);assert.match(devicesPage,/id="historisk-metode"/);
console.log("V4: 18 devices, 56 links, 23 genres, local anchors and historical method verified");

// V5: validate composition models and every linked target.
const compositionPage=read(base+"komposisjonsbibliotek.html");
const models=[...compositionPage.matchAll(/<article class="composition" id="modell-([^"]+)">([\s\S]*?)<\/article>/g)];
assert.equal(models.length,13);assert.equal(new Set(models.map(m=>m[1])).size,13);
const compositionGenres=new Set();let genreLinks=0,deviceLinks=0;
for(const [_,id,body] of models){for(const label of ["Når modellen passer","Byggestruktur","Åpning og avslutning","Kildekrav og fallgruver","Praktisk eksempel (hypotetisk)"])assert.ok(body.includes("<dt><strong>"+label+"</strong></dt><dd>"),id+":"+label);assert.ok((body.match(/<li>/g)||[]).length>=3);const refs=[...body.matchAll(/href="sjangerbibliotek\.html#([^"]+)"/g)].map(x=>x[1]);assert.ok(refs.length>=2);refs.forEach(ref=>{assert.ok(ids.includes(ref));compositionGenres.add(ref);genreLinks++;});const drefs=[...body.matchAll(/href="virkemiddelbibliotek\.html#grep-([^"]+)"/g)].map(x=>x[1]);assert.equal(drefs.length,2);for(const ref of drefs){assert.ok(devices.some(d=>d[1]===ref));deviceLinks++;}}
assert.deepEqual([...compositionGenres].sort(),ids.slice().sort());assert.equal(genreLinks,36);assert.equal(deviceLinks,26);for(const link of compositionPage.matchAll(/href="#([^"]+)"/g))assert.ok(compositionPage.includes('id="'+link[1]+'"'),link[1]);
assert.match(html,/href="komposisjonsbibliotek\.html"/);assert.match(history,/href="komposisjonsbibliotek\.html#historisk-komposisjon"/);assert.match(devicesPage,/href="komposisjonsbibliotek\.html"/);assert.match(compositionPage,/id="historisk-komposisjon"/);assert.match(compositionPage,/id="desk-komposisjon"/);
console.log("V5: 13 composition models, 36 genre links, 26 device links, all 23 genres, historical and desk routes verified");

// V6: crosswalk matches journalistlinje's existing groups without changing its register.
const crosswalk=read(base+"redaksjonelt-formvalg.html");
const crosswalkRows=[...crosswalk.matchAll(/<article class="composition form-map" data-journalist-genre="([^"]+)">([\s\S]*?)<\/article>/g)];
const journalistGroups=JSON.parse(read("knowledge/journalistlinje.json")).genres;
assert.deepEqual(crosswalkRows.map(m=>m[1]),journalistGroups);
const mappedGenres=new Set();
for(const [_,group,body] of crosswalkRows){assert.match(body,/Spørsmål før innsamling/);const grefs=[...body.matchAll(/href="sjangerbibliotek\.html#([^"]+)"/g)].map(m=>m[1]);assert.ok(grefs.length);grefs.forEach(g=>{assert.ok(ids.includes(g),group+":"+g);mappedGenres.add(g);});const mrefs=[...body.matchAll(/href="komposisjonsbibliotek\.html#modell-([^"]+)"/g)].map(m=>m[1]);assert.ok(mrefs.length);mrefs.forEach(m=>assert.ok(models.some(x=>x[1]===m),group+":"+m));}
assert.deepEqual([...mappedGenres].sort(),ids.slice().sort());assert.match(read("journalistlinje.html"),/href="akademi\/skrivekunst\/redaksjonelt-formvalg\.html#koblingskart"/);assert.match(html,/href="redaksjonelt-formvalg\.html"/);assert.match(crosswalk,/href="..\/..\/journalistlinje\.html#sakstre"/);assert.match(crosswalk,/id="arbeidsprove"/);
console.log("V6: 12 journalistlinje groups, all 23 genres, model links and two-way routes validated");

// V7: source-aware historical guide and new routes.
const guide=cards.find(c=>c[1]==="historisk-guide")[2];
assert.match(history,/href="#historisk-guide"/);
for(const source of ["https://www.loc.gov/item/08017899/","https://www.loc.gov/item/04028357/","https://www.nb.no/forskning/lokalhistorie/bygdebok-i-hundre/"])assert.ok(guide.includes('href="'+source+'"'));
assert.match(guide,/fulltekstanalysen.*gjenstår/);assert.match(guide,/arkiv, observert, rekonstruert, uavklart/);assert.match(guide,/oslos-utsikter\.html/);
assert.match(guide,/komposisjonsbibliotek\.html#modell-historisk-guide/);
assert.match(models.find(m=>m[1]==="historisk-guide")[2],/sjangerbibliotek\.html#historisk-guide/);
assert.match(crosswalkRows.find(m=>m[1]==="Feature")[2],/modell-historisk-guide/);
console.log("V7: historical guide, source limits, archive exercise and cross-links verified");

// V8: independent historical readings with primary-text source, scope and transfer.
const readings=[...html.matchAll(/<article class="composition historical-reading" id="([^"]+)">([\s\S]*?)<\/article>/g)];
assert.deepEqual(readings.map(r=>r[1]),["analyse-montaigne-fortjeneste","analyse-holberg-343","analyse-addison-spectator-1","analyse-steele-spectator-2","analyse-vinje-ferdaminni-1","analyse-wergeland-sprogreformation","analyse-collett-stummes-leir","analyse-brandes-hovedstromninger","analyse-garborg-sprogudvikling-v"]);
assert.match(history,/href="#historiske-tekstanalyser"/);
for(const [,id,body] of readings){for(const label of ["Primærtekst og lesestatus","Tekstnær observasjon","Virkemidler","Komposisjonsanalyse","Alternativ lesning og kildegrense","Overføring til nyhetsjakten"])assert.ok(body.includes("<dt><strong>"+label+"</strong></dt><dd>"),id+":"+label);assert.match(body,/href="https:\/\//);for(const link of body.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(link[1]),link[1]);for(const link of body.matchAll(/href="komposisjonsbibliotek\.html#modell-([^"]+)"/g))assert.ok(models.some(m=>m[1]===link[1]),link[1]);}
assert.match(readings[0][2],/oldid=1875617/);assert.match(readings[1][2],/bd4chap343/);assert.match(readings[1][2],/etterskrift/);
console.log("V8–V10: nine primary-text analyses, scope, counterreading and newsroom transfer verified");

assert.match(readings[2][2],/spectator1\.html/);assert.match(readings[2][2],/litterære personaen/);
assert.match(readings[3][2],/40521/);assert.match(readings[3][2],/litterære karakterer, ikke intervjuobjekter/);
assert.match(readings[4][2],/oldid=279583/);assert.match(readings[4][2],/faktisk rute/);
for(const [_,id] of readings)assert.ok(html.includes('href="#'+id+'"'),id);
console.log("V9: publication/persona safeguards, Vinje source and reading index verified");

assert.match(readings[5][2],/oldid=313533/);assert.match(readings[5][2],/opprinnelige sammenheng/);
assert.match(readings[6][2],/fradestummesleir\.pdf#page=2/);assert.match(readings[6][2],/ikke hele samlingen/);
assert.match(readings[7][2],/adl-texts-brandes04-root\.pdf#page=4/);assert.match(readings[7][2],/moteksempler/);
assert.match(readings[8][2],/oldid=52830/);assert.match(readings[8][2],/Storms standpunkt/);
console.log("V10: Wergeland, Collett, Brandes and Garborg source scopes and countertests verified");
