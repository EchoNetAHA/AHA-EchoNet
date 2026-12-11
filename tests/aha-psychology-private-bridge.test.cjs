const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const source = fs.readFileSync("js/ahaPsychologyRoomBridge.js", "utf8");

function node() {
  return {
    value: "", checked: false, disabled: false, textContent: "", children: [], handlers: {},
    addEventListener(type, handler) { this.handlers[type] = handler; },
    replaceChildren(...items) { this.children = items; },
    append(...items) { this.children.push(...items); },
    focus() {}
  };
}
const ids = [
  "aha-psych-import-form", "aha-psych-selected-text",
  "aha-psych-import-consent", "aha-psych-import-status",
  "aha-psych-saved-list", "aha-psych-delete-all", "aha-psych-clear-preview",
  "aha-psych-dialectic","aha-psych-first","aha-psych-second","aha-psych-relation","aha-psych-synthesis","aha-psych-previous","aha-psych-next","aha-psych-prepare","aha-psych-dialectic-status","aha-psych-discovery-results","aha-psych-discovery-status","aha-psych-discovery-refresh","aha-psych-history","aha-psych-history-root","aha-psych-history-results","aha-psych-history-status","aha-psych-history-refresh"
];
const nodes = Object.fromEntries(ids.map((id) => [id, node()]));
const contents = new Map();
const accesses = [];
const messages = {};
const opener = { postMessage() {} };
let unique=0;
const win = {
  opener, crypto: { randomUUID: () => "selected-"+(++unique) },
  localStorage: {
    getItem(key) { accesses.push("read:" + key); return contents.get(key) ?? null; },
    setItem(key, value) { accesses.push("write:" + key); contents.set(key, value); }
  },
  addEventListener(type, handler) { messages[type] = handler; },
  confirm: () => true
};
const doc = {
  readyState: "complete",
  getElementById(id) { return nodes[id] || null; },
  createElement() { return node(); }
};
for(const path of ["js/ahaInsightRelationClassifierV2.js","js/ahaPsykoInsightDiscovery.js","js/ahaPsykoInsightHistory.js"])vm.runInNewContext(fs.readFileSync(path,"utf8"),{window:win,console});
vm.runInNewContext(source, { window: win, document: doc, Date, Math, JSON }, {
  filename: "ahaPsychologyRoomBridge.js"
});
const key = "aha_psychology_private_reflections_v1";
assert.ok(messages.message, "bridge must listen for explicitly addressed message");
assert.ok(!accesses.some((entry) => entry.includes("hg_psychology_")));
assert.ok(!accesses.some((entry) => entry.startsWith("write:")));
const selected = nodes["aha-psych-selected-text"];
const consent = nodes["aha-psych-import-consent"];
const submit = nodes["aha-psych-import-form"].handlers.submit;
const expected = {
  type: "historygo.psychology.selection.v1",
  schema_version: "aha_psychology_selection_v1",
  source_app: "historygo",
  text: "Jeg vil prøve fem minutter først."
};
messages.message({ source: opener, origin: "https://evil.example", data: expected });
assert.equal(selected.value, "", "untrusted origins are rejected");
messages.message({ source: {}, origin: "https://paradispartiet.github.io", data: expected });
assert.equal(selected.value, "", "untrusted windows are rejected");
messages.message({ source: opener, origin: "https://paradispartiet.github.io", data: expected });
assert.equal(selected.value, expected.text);
assert.equal(consent.checked, false);
assert.equal(contents.has(key), false, "preview must never persist private text");
submit({ preventDefault() {} });
assert.equal(contents.has(key), false, "submit without separate consent cannot persist");
consent.checked = true;
submit({ preventDefault() {} });
assert.equal(JSON.parse(contents.get(key)).length, 1);
assert.equal(JSON.parse(contents.get(key))[0].text, expected.text);
assert.equal(JSON.parse(contents.get(key))[0].source_app, "historygo");
assert.equal(selected.value, "");
assert.equal(consent.checked, false);
assert.ok(!accesses.some((entry) => entry.includes("aha_import_payload_v1")));
assert.ok(!accesses.some((entry) => entry.includes("hg_psychology_")));
const chamberKey = "aha_insight_chamber_v1";
const savedCard = nodes["aha-psych-saved-list"].children[0];
const buttons = savedCard.children.find((child) => child.className === "aha-psych-actions").children;
const promote = buttons.find((child) => child.textContent === "Bruk som AHA-innsikt");
assert.ok(promote, "only saved private reflections may be opted into the regular insight archive");
assert.equal(contents.has(chamberKey), false, "private save must not create an AHA insight");
const allowConfirmation = win.confirm;
win.confirm = () => false;
promote.handlers.click();
assert.equal(contents.has(chamberKey), false, "cancelled promotion must not write to the common chamber");
win.confirm = allowConfirmation;
contents.set(chamberKey, JSON.stringify({ insights: [{ id: "existing", title: "Uendret" }], other: { keep: true } }));
promote.handlers.click();
let chamber = JSON.parse(contents.get(chamberKey));
assert.equal(chamber.insights.length, 2);
assert.equal(chamber.insights[0].id, "existing");
assert.equal(chamber.other.keep, true);
const copy = chamber.insights[1];
assert.equal(copy.summary, expected.text);
assert.equal(copy.claim_kind, "personal_reflection");
assert.equal(copy.status, "draft");
assert.equal(copy.meta.manual_promotion, true);
assert.equal(copy.published_external, false);
assert.equal(copy.echonet_shared, false);
assert.ok(copy.id.startsWith("aha_psych_insight_"));
assert.equal(JSON.parse(contents.get(key)).length, 1, "original private note must remain intact");
const promotedCard = nodes["aha-psych-saved-list"].children[0];
const promotedActions = promotedCard.children.find((child) => child.className === "aha-psych-actions").children;
const openLink = promotedActions.find((child) => child.textContent === "Åpne i Innsikter");
assert.equal(openLink.href, "insights.html#insight-" + encodeURIComponent(copy.id));
const retract = promotedActions.find((child) => child.textContent === "Fjern AHA-kopien");
assert.ok(retract);
const deletePrivate = promotedActions.find((child) => child.textContent === "Slett");
deletePrivate.handlers.click();
assert.equal(JSON.parse(contents.get(key)).length, 1, "private original cannot be removed while regular insight copy exists");
assert.match(nodes["aha-psych-import-status"].textContent, /Fjern først AHA-kopien/);
nodes["aha-psych-delete-all"].handlers.click();
assert.equal(JSON.parse(contents.get(key)).length, 1, "bulk deletion is blocked until promoted copies are recalled");
win.confirm = () => false;
retract.handlers.click();
assert.equal(JSON.parse(contents.get(chamberKey)).insights.length, 2);
win.confirm = allowConfirmation;
retract.handlers.click();
chamber = JSON.parse(contents.get(chamberKey));
assert.equal(chamber.insights.length, 1);
assert.equal(chamber.insights[0].id, "existing");
assert.equal(JSON.parse(contents.get(key)).length, 1);

nodes["aha-psych-delete-all"].handlers.click();
assert.equal(JSON.parse(contents.get(key)).length, 0);

selected.value = "Egen tekst skrevet i AHA";
selected.handlers.input();
consent.checked = true;
submit({ preventDefault() {} });
assert.equal(JSON.parse(contents.get(key))[0].source_app, "aha", "manually typed notes must not claim History GO provenance");

const full = Array.from({ length: 30 }, (_, i) => ({
  ...JSON.parse(contents.get(key))[0],
  id: "stored-" + i,
  text: "Historisk notat " + i
}));
contents.set(key, JSON.stringify(full));
selected.value = "Denne skal ikke overskrive noe";
selected.handlers.input();
consent.checked = true;
submit({ preventDefault() {} });
assert.equal(JSON.parse(contents.get(key)).length, 30, "overfull archive cannot silently discard the oldest note");
assert.match(nodes["aha-psych-import-status"].textContent, /30 refleksjoner/);
console.log("aha-psychology-private-bridge.test.cjs passed");

// Dialectical pilot: only already promoted active local insights are candidates.
const parent=(id,summary,status="draft")=>({id,title:summary,summary,status,claim_kind:"personal_reflection",source_app:"aha_psychology_room",local_only:true,meta:{manual_promotion:true}});
const a=parent("parent-a","Fiktiv tidligere forståelse"),b=parent("parent-b","Fiktiv annen forståelse");
contents.set(key,JSON.stringify([{id:"private-secret",text:"IKKE DELT",created_at:"2026-12-10"}]));
contents.set(chamberKey,JSON.stringify({insights:[a,b,parent("gone","Arkivert","archived"),{id:"not-promoted",summary:"Ikke delt"}]}));
selected.value="Nytt lokalt notat";selected.handlers.input();consent.checked=true;submit({preventDefault(){}});
const first=nodes["aha-psych-first"],second=nodes["aha-psych-second"],rel=nodes["aha-psych-relation"],syn=nodes["aha-psych-synthesis"],prepare=nodes["aha-psych-prepare"];
assert.deepEqual(first.children.map(x=>x.value),["","parent-a","parent-b"]);
assert.ok(!JSON.stringify(first.children).includes("IKKE DELT"));
const before=JSON.stringify([...contents]);
first.value="parent-a";second.value="parent-a";rel.value="challenges";syn.value="Min nye forståelse";syn.handlers.input();
assert.equal(prepare.disabled,true);
second.value="parent-b";second.handlers.change();assert.equal(prepare.disabled,false);
prepare.handlers.click();
assert.equal(selected.value,syn.value);assert.equal(consent.checked,false);
assert.equal(JSON.stringify([...contents]),before,"preview must not write");
submit({preventDefault(){}});assert.equal(JSON.stringify([...contents]),before);
consent.checked=true;submit({preventDefault(){}});
let saved=JSON.parse(contents.get(key));const draft=saved.find(x=>x.text===syn.value);
assert.deepEqual(draft.dialectic,{schema:"psyko_user_dialectic_v1",relation:"challenges",parent_ids:["parent-a","parent-b"]});
assert.equal(JSON.parse(contents.get(chamberKey)).insights.length,4);
let card=nodes["aha-psych-saved-list"].children[0];let action=card.children.find(x=>x.className==="aha-psych-actions").children.find(x=>x.textContent==="Bruk som AHA-innsikt");
win.confirm=()=>false;action.handlers.click();assert.equal(JSON.parse(contents.get(chamberKey)).insights.length,4);
win.confirm=()=>true;action.handlers.click();
let promoted=JSON.parse(contents.get(chamberKey)).insights.at(-1);
assert.deepEqual(promoted.meta.user_dialectic,draft.dialectic);assert.equal(promoted.summary,syn.value);assert.equal(promoted.status,"draft");
assert.equal(promoted.local_only,true);assert.equal(promoted.sync_enabled,false);
assert.ok(!JSON.stringify(promoted).includes("IKKE DELT"));assert.ok(!JSON.stringify(promoted).includes(a.summary));
assert.equal(JSON.parse(contents.get(key)).length,saved.length);
first.value="parent-a";second.value="parent-b";rel.value="extends";syn.value="Ny prøve";
prepare.handlers.click();selected.value="Endret tekst";selected.handlers.input();assert.equal(consent.checked,false);
consent.checked=true;submit({preventDefault(){}});assert.equal(JSON.parse(contents.get(key)).find(x=>x.text==="Endret tekst").dialectic,undefined);
first.value="parent-a";second.value="parent-b";rel.value="qualifies";syn.value="En foreldet kobling";prepare.handlers.click();
contents.set(chamberKey,JSON.stringify({insights:[a,{...b,status:"archived"}]}));
consent.checked=true;submit({preventDefault(){}});assert.ok(!JSON.parse(contents.get(key)).some(x=>x.text==="En foreldet kobling"));
assert.match(nodes["aha-psych-import-status"].textContent,/ikke lenger tilgjengelig/);
console.log("Explicit dialectical synthesis pilot passed");

// Refresh after a chamber change, with suggestions that do not set a relation or write.
const older=parent("older","Jeg tenkte at usikkerhet alltid reduserer muligheten for handling i nye situasjoner.");
const newer=parent("newer","Jeg tenkte at usikkerhet ikke alltid reduserer muligheten for handling i nye situasjoner.");
contents.set(chamberKey,JSON.stringify({insights:[older,newer]}));
const savedBefore=JSON.stringify([...contents]);messages.storage({key:chamberKey});
const suggestions=nodes["aha-psych-discovery-results"];
assert.equal(suggestions.children.length,1);
assert.equal(JSON.stringify([...contents]),savedBefore);
assert.match(suggestions.children[0].children[0].textContent,/Mulig språklig spenning/);
syn.value="";suggestions.children[0].children.find(x=>x.textContent==="Undersøk sammenhengen").handlers.click();
assert.deepEqual([first.value,second.value].sort(),["newer","older"]);
assert.equal(rel.value,"");assert.equal(prepare.disabled,true);
assert.equal(JSON.stringify([...contents]),savedBefore);
suggestions.children[0].children.find(x=>x.textContent==="Ikke nå").handlers.click();assert.equal(suggestions.children.length,0);
nodes["aha-psych-discovery-refresh"].handlers.click();assert.equal(suggestions.children.length,1);
contents.set(chamberKey,JSON.stringify({insights:[older,{...newer,status:"archived"}]}));
messages.storage({key:chamberKey});assert.equal(suggestions.children.length,0);
assert.ok(!accesses.some(x=>x.includes("hg_psychology_")));
console.log("Local insight discovery UI passed");

// History follows explicit graph references without modifying notes or chamber.
const makeNode=(id,summary,parents,created_at)=>({...parent(id,summary),created_at,meta:{manual_promotion:true,...(parents?{user_dialectic:{schema:"psyko_user_dialectic_v1",relation:"extends",parent_ids:parents}}:{})}});
const h1=makeNode("h1","Fiktiv første innsikt",null,"2026-12-01T00:00:00Z"),h2=makeNode("h2","Fiktiv annen innsikt",null,"2026-12-02T00:00:00Z"),h3=makeNode("h3","Fiktiv syntese",["h1","h2"],"2026-12-03T00:00:00Z"),h4=makeNode("h4","Fiktiv videreføring",["h3","h2"],"2026-12-04T00:00:00Z");
contents.set(chamberKey,JSON.stringify({insights:[h1,h2,h3,h4]}));
const historySnapshot=JSON.stringify([...contents]);messages.storage({key:chamberKey});
const historyRoot=nodes["aha-psych-history-root"],historyResults=nodes["aha-psych-history-results"];
historyRoot.value="h3";historyRoot.handlers.change();
assert.equal(historyResults.children.length,4);
assert.match(nodes["aha-psych-history-status"].textContent,/4 innsikter · 4 selvvalgte forbindelser/);
const chosenHistory=historyResults.children.find(x=>x.className.includes("is-selected"));
assert.ok(chosenHistory);assert.ok(chosenHistory.children.some(x=>x.href==="insights.html#insight-h3"));
const parentButton=chosenHistory.children.find(x=>x.textContent==="Fiktiv første innsikt · Videreutvikler");
assert.ok(parentButton);parentButton.handlers.click();assert.equal(historyRoot.value,"h1");
assert.equal(JSON.stringify([...contents]),historySnapshot);
contents.set(chamberKey,JSON.stringify({insights:[{...h1,status:"archived"},h2,h3,h4]}));messages.storage({key:chamberKey});
assert.equal(historyRoot.value,"");historyRoot.value="h3";historyRoot.handlers.change();
assert.match(nodes["aha-psych-history-status"].textContent,/1 utilgjengelige referanser/);
assert.ok(!JSON.stringify(historyResults.children).includes("Fiktiv første innsikt"));
assert.ok(!JSON.stringify(historyResults.children).includes("IKKE DELT"));
console.log("History UI, navigation, withdrawal and no writes passed");
