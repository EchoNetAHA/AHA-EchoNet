// Privat, eksplisitt forbindelse fra History GO Psykologirommet til Mitt AHA.
// Ingen lesing av History GO sine private lagringsnøkler eller automatisk AHAIngest.
(function (global) {
  "use strict";

  const KEY = "aha_psychology_private_reflections_v1";
  const CHAMBER_KEY = "aha_insight_chamber_v1";
  const INCOMING_TYPE = "historygo.psychology.selection.v1";
  const READY_TYPE = "aha.psychology.ready.v1";
  const TRUSTED_HISTORY_GO_ORIGINS = Object.freeze(["https://paradispartiet.github.io"]);
  const MAX_TEXT = 1500;
  const MAX_ITEMS = 30;

  function validText(value) {
    if (typeof value !== "string") return null;
    const text = value.trim();
    return text.length > 0 && text.length <= MAX_TEXT ? text : null;
  }

  function readSaved() {
    try {
      const entries = JSON.parse(global.localStorage.getItem(KEY) || "[]");
      if (!Array.isArray(entries)) return [];
      return entries.filter((entry) =>
        entry && typeof entry.id === "string" && validText(entry.text)
        && typeof entry.created_at === "string"
      );
    } catch {
      return [];
    }
  }

  function save(entries) {
    try {
      if (entries.length > MAX_ITEMS) return false;
      global.localStorage.setItem(KEY, JSON.stringify(entries));
      return true;
    } catch {
      return false;
    }
  }

  function createId() {
    return global.crypto?.randomUUID?.() ||
      "aha_psych_" + Date.now() + "_" + Math.random().toString(36).slice(2);
  }

  // Manuell opt-in. Den vanlige innsiktsstrømmen er IKKE samme private arkiv.
  function readChamber() {
    const raw = global.localStorage.getItem(CHAMBER_KEY);
    if (!raw) return { insights: [] };
    const chamber = JSON.parse(raw);
    if (!chamber || typeof chamber !== "object" || Array.isArray(chamber) ||
        !Array.isArray(chamber.insights)) {
      throw new Error("invalid_insight_chamber");
    }
    return chamber;
  }

  function promotedFromEntry(insights, entry) {
    return insights.find((item) =>
      item?.source_app === "aha_psychology_room" &&
      item?.meta?.manual_promotion === true &&
      item?.meta?.psychology_reflection_id === entry.id) || null;
  }

  function readPromoted(entry) {
    try { return promotedFromEntry(readChamber().insights, entry); }
    catch { return null; }
  }

  const RELATIONS = Object.freeze({
    extends:"Videreutvikler",challenges:"Utfordrer",qualifies:"Avgrenser",
    complements:"Utfyller",unresolved:"Uavklart motsetning"
  });
  function eligibleParents(insights){
    const counts=new Map();
    for(const item of insights){if(typeof item?.id==="string")counts.set(item.id,(counts.get(item.id)||0)+1);}
    return insights.filter(item=>item&&typeof item.id==="string"&&item.id.length>0&&item.id.length<=200&&counts.get(item.id)===1&&
      item.source_app==="aha_psychology_room"&&item.claim_kind==="personal_reflection"&&item.meta?.manual_promotion===true&&
      item.local_only===true&&!item.merged_into&&["draft","suggested","accepted","edited"].includes(item.status)&&validText(item.summary));
  }
  function validateDialectic(value,insights){
    if(!value||value.schema!=="psyko_user_dialectic_v1"||!Object.prototype.hasOwnProperty.call(RELATIONS,value.relation)||
      !Array.isArray(value.parent_ids)||value.parent_ids.length!==2||new Set(value.parent_ids).size!==2)return null;
    const parents=eligibleParents(insights);
    if(!value.parent_ids.every(id=>parents.some(p=>p.id===id)))return null;
    return {schema:"psyko_user_dialectic_v1",relation:value.relation,parent_ids:value.parent_ids.slice()};
  }

  function promoteToInsights(entry) {
    const current = readSaved().find((item) => item.id === entry.id && item.text === entry.text);
    if (!current) return { ok: false, message: "Refleksjonen finnes ikke lenger i det private arkivet." };
    if (!global.confirm(
      "Kopiere akkurat denne teksten til AHAs ordinære Innsikter? " +
      "Da kan andre AHA-funksjoner, inkludert analyser, lese den. " +
      "Det private originalnotatet forblir separat. Ikke fortsett med sensitiv tekst du vil holde bare i Psykologirommet."
    )) return { ok: false, cancelled: true };
    try {
      const chamber = readChamber();
      const existing = promotedFromEntry(chamber.insights, current);
      if (existing) return { ok: true, id: existing.id, reused: true };
      const dialectic=current.dialectic===undefined?null:validateDialectic(current.dialectic,chamber.insights);
      if(current.dialectic!==undefined&&!dialectic)return {ok:false,message:"En tidligere innsikt er ikke lenger tilgjengelig. Lag en ny sammenligning før du deler syntesen."};
      const now = new Date().toISOString();
      const insight = {
        id: "aha_psych_insight_" + createId(),
        title: current.text.replace(/\s+/g, " ").slice(0, 100),
        summary: current.text,
        created_at: now,
        updated_at: now,
        source_app: "aha_psychology_room",
        source_type: "user_selected_reflection",
        claim_kind: "personal_reflection",
        status: "draft",
        uncertainty: "Brukerens egen refleksjon; ikke verifisert, analysert eller en faglig vurdering.",
        local_only: true,
        published_external: false,
        echonet_shared: false,
        sync_enabled: false,
        meta: {
          manual_promotion: true,
          psychology_reflection_id: current.id,
          ...(dialectic?{user_dialectic:dialectic}:{}),
          local_only: true,
          published_external: false,
          echonet_shared: false,
          sync_enabled: false
        }
      };
      global.localStorage.setItem(CHAMBER_KEY, JSON.stringify({
        ...chamber,
        insights: [...chamber.insights, insight]
      }));
      return { ok: true, id: insight.id };
    } catch {
      return { ok: false, message: "Kunne ikke lagre i AHAs innsiktsarkiv. Det private notatet er uendret." };
    }
  }

  function removePromoted(entry) {
    if (!global.confirm(
      "Fjerne den kopierte teksten fra AHAs ordinære innsiktsarkiv? " +
      "Det private notatet beholdes, men lenker fra lister og stier kan bli brutt. " +
      "Tidligere analyser eller eventuelle synkroniserte kopier kan ikke trekkes tilbake her."
    )) return { ok: false, cancelled: true };
    try {
      const chamber = readChamber();
      const existing = promotedFromEntry(chamber.insights, entry);
      if (!existing) return { ok: false, message: "Fant ingen tilhørende AHA-innsikt." };
      global.localStorage.setItem(CHAMBER_KEY, JSON.stringify({
        ...chamber,
        insights: chamber.insights.filter((item) => item !== existing)
      }));
      return { ok: true };
    } catch {
      return { ok: false, message: "Kunne ikke fjerne kopien. Det private notatet er uendret." };
    }
  }

  function announceReady() {
    if (!global.opener) return;
    for (const origin of TRUSTED_HISTORY_GO_ORIGINS) {
      try { global.opener.postMessage({ type: READY_TYPE }, origin); } catch {}
    }
  }

  function init() {
    const form = document.getElementById("aha-psych-import-form");
    const textarea = document.getElementById("aha-psych-selected-text");
    const consent = document.getElementById("aha-psych-import-consent");
    const status = document.getElementById("aha-psych-import-status");
    const list = document.getElementById("aha-psych-saved-list");
    const deleteAll = document.getElementById("aha-psych-delete-all");
    if (!form || !textarea || !consent || !list || !deleteAll) return;
    // github.io shares browser storage between History GO and other Pages apps.
    // Refuse sensitive private storage on that shared origin.
    if (global.location?.hostname === "paradispartiet.github.io") {
      textarea.disabled = true;
      const pilot=document.getElementById("aha-psych-dialectic");if(pilot)pilot.hidden=true;
      const history=document.getElementById("aha-psych-history");if(history)history.hidden=true;
      consent.disabled = true;
      deleteAll.disabled = true;
      const submit = form.querySelector?.('button[type="submit"]');
      if (submit) submit.disabled = true;
      list.textContent = "Dette private arkivet åpnes ikke på GitHub Pages sitt delte domene.";
      const link = document.createElement("a");
      // No verified separate AHA deployment currently serves this room:
      // do not send private users to an unowned or stale Vercel hostname.
      link.href = "https://paradispartiet.github.io/History-Go/?room=psychology";
      link.textContent = "Åpne Psykologirommet i History-Go";
      list.append(link);
      status.textContent = "Separat AHA-adresse er ikke bekreftet. Bruk Psykologirommets manuelle krypterte filbackup; ikke lagre private AHA-notater på det delte domenet.";
      return;
    }
    let previewSource = "aha",pendingDialectic=null;
    textarea.addEventListener("input", () => {
      previewSource = "aha";consent.checked=false;
      if(pendingDialectic){pendingDialectic=null;message("Teksten er endret. Fagkoblingen er fjernet fra forhåndsvisningen. Velg sammenligningen på nytt hvis du vil beholde den.");}
    });

    function message(value) { status.textContent = value; }

    const dialecticPanel=document.getElementById("aha-psych-dialectic");
    const first=document.getElementById("aha-psych-first"),second=document.getElementById("aha-psych-second"),
      relation=document.getElementById("aha-psych-relation"),synthesis=document.getElementById("aha-psych-synthesis"),
      previous=document.getElementById("aha-psych-previous"),next=document.getElementById("aha-psych-next"),
      prepare=document.getElementById("aha-psych-prepare"),dialecticStatus=document.getElementById("aha-psych-dialectic-status");
    const pilot=Boolean(dialecticPanel&&first&&second&&relation&&synthesis&&previous&&next&&prepare&&dialecticStatus);
    let parents=[];
    const historySelect=document.getElementById("aha-psych-history-root"),historyHost=document.getElementById("aha-psych-history-results"),
      historyStatus=document.getElementById("aha-psych-history-status");
    const chatLink=document.getElementById("aha-psych-history-chat"),chatCount=document.getElementById("aha-psych-history-chat-count");
    const chatIds=new Set();
    function updateChatLink(){
      if(!chatLink||!chatCount)return;
      chatCount.textContent=chatIds.size+" av 3 innsikter valgt";
      chatLink.hidden=chatIds.size===0;
      chatLink.href=chatIds.size?"psyko-samtale.html#psyko-insights="+encodeURIComponent(JSON.stringify([...chatIds])):"psyko-samtale.html";
      historyHost?.querySelectorAll?.("input[data-psyko-chat-id]").forEach(input=>{input.checked=chatIds.has(input.value);input.disabled=chatIds.size>=3&&!input.checked;});
    }
    let historyInitialized=false;
    function historyRequested(){
      try{const hash=global.location?.hash||"";return hash.startsWith("#insight-history=")?decodeURIComponent(hash.slice(17)):"";}catch{return "";}
    }
    function drawHistory(){
      if(!historySelect||!historyHost||!historyStatus)return;
      historyHost.replaceChildren();
      if(!global.AHAPsykoInsightHistory){historyStatus.textContent="Utviklingshistorien er ikke tilgjengelig.";return;}
      let graph;
      try{graph=global.AHAPsykoInsightHistory.build(readChamber().insights,historySelect.value);}catch{}
      if(!graph?.root_id){chatIds.clear();updateChatLink();historyStatus.textContent="Velg en tidligere delt innsikt. Ingen private notater leses her.";return;}
      const visible=new Set(graph.nodes.map(n=>n.id));
      for(const id of chatIds)if(!visible.has(id))chatIds.delete(id);
      const labels=global.AHAPsykoInsightHistory.labels;
      historyStatus.textContent=graph.nodes.length+" innsikter · "+graph.edges.length+" selvvalgte forbindelser"+
        (graph.missing_count?" · "+graph.missing_count+" utilgjengelige referanser":"")+
        (graph.invalid_count?" · "+graph.invalid_count+" ugyldige koblinger":"")+
        (graph.cycle_count?" · "+graph.cycle_count+" sirkulære forbindelser utelatt":"")+
        (graph.truncated?" · Avgrenset visning (24 innsikter / 6 ledd)":"");
      const roles={selected:"Valgt innsikt",earlier:"Tidligere ledd",later:"Videreføring",ambiguous:"Uavklart rekkefølge"};
      for(const n of graph.nodes){
        const article=document.createElement("article");article.className="aha-psych-history-node"+(n.id===graph.root_id?" is-selected":"");
        const role=document.createElement("small");role.textContent=roles[n.role]+" · "+(n.created_at?n.created_at.slice(0,10):"Ukjent dato");
        const heading=document.createElement("h3");heading.textContent=n.title;
        const content=document.createElement("p");content.textContent=n.summary;
        article.append(role,heading,content);
        if(chatLink&&chatCount){
          const label=document.createElement("label");label.className="aha-psych-check";
          const checkbox=document.createElement("input");checkbox.type="checkbox";checkbox.value=n.id;checkbox.dataset.psykoChatId=n.id;checkbox.checked=chatIds.has(n.id);checkbox.disabled=chatIds.size>=3&&!checkbox.checked;
          checkbox.addEventListener("change",()=>{
            if(checkbox.checked&&chatIds.size<3)chatIds.add(n.id);else if(!checkbox.checked)chatIds.delete(n.id);
            updateChatLink();
          });
          const text=document.createElement("span");text.textContent="Velg til samtale med AHA AI";
          label.append(checkbox,text);article.append(label);
        }
        const incoming=graph.edges.filter(e=>e.to===n.id),outgoing=graph.edges.filter(e=>e.from===n.id);
        if(n.relation){
          const relation=document.createElement("p");relation.textContent="Selvvalgt sammenheng: "+labels[n.relation];article.append(relation);
        }
        for(const [links,dir] of [[incoming,"Bygger på"],[outgoing,"Videreført i"]]){
          if(!links.length)continue;
          const label=document.createElement("h4");label.textContent=dir;article.append(label);
          for(const e of links){
            const id=dir==="Bygger på"?e.from:e.to,node=graph.nodes.find(p=>p.id===id);
            const button=document.createElement("button");button.type="button";button.className="aha-tile-btn aha-tile-btn-secondary";
            button.textContent=node.title+" · "+labels[e.relation];
            button.addEventListener("click",()=>{historySelect.value=id;drawHistory();historySelect.focus();});
            article.append(button);
          }
        }
        if(n.unavailable_parents||n.omitted_parents||n.invalid_link){
          const warning=document.createElement("p");warning.textContent=(n.unavailable_parents?n.unavailable_parents+" tidligere referanser er ikke tilgjengelige. ":"")+(n.omitted_parents?n.omitted_parents+" tidligere innsikter ligger utenfor denne forgreningen. ":"")+(n.invalid_link?"En kobling kunne ikke leses.":"");article.append(warning);
        }
        const open=document.createElement("a");open.href="insights.html#insight-"+encodeURIComponent(n.id);open.textContent="Åpne i Innsikter";open.className="aha-tile-btn";article.append(open);
        historyHost.append(article);
      }
      updateChatLink();
    }
    function refreshHistory(){
      if(!historySelect||!historyHost||!historyStatus)return;
      let choices=[];
      try{choices=global.AHAPsykoInsightHistory?.choices(readChamber().insights)||[];}catch{}
      const requested=historyInitialized?historySelect.value:historyRequested();
      const directEntry=!historyInitialized&&Boolean(requested);
      const initial=!historyInitialized&&!requested?(choices.find(c=>c.synthesis)||choices[0])?.id||"":requested;
      historyInitialized=true;
      const empty=document.createElement("option");empty.value="";empty.textContent="Velg en innsikt";
      historySelect.replaceChildren(empty);
      for(const c of choices){const option=document.createElement("option");option.value=c.id;option.textContent=c.label;historySelect.append(option);}
      historySelect.value=choices.some(c=>c.id===initial)?initial:"";
      drawHistory();
      if(directEntry)historySelect.focus();
    }
    historySelect?.addEventListener("change",drawHistory);
    document.getElementById("aha-psych-history-chat-clear")?.addEventListener("click",()=>{chatIds.clear();updateChatLink();});
    document.getElementById("aha-psych-history-refresh")?.addEventListener("click",refreshHistory);
    const discoveryHost=document.getElementById("aha-psych-discovery-results");
    const discoveryStatus=document.getElementById("aha-psych-discovery-status");
    const dismissed=new Set();
    function renderDiscovery(){
      if(!pilot||!discoveryHost||!discoveryStatus)return;
      discoveryHost.replaceChildren();
      if(!global.AHAPsykoInsightDiscovery){discoveryStatus.textContent="Forslagsmotoren er ikke tilgjengelig.";return;}
      let ideas=[];
      try{ideas=global.AHAPsykoInsightDiscovery.suggest(readChamber().insights,[...dismissed]);}catch{}
      discoveryStatus.textContent=ideas.length?ideas.length+" mulige forbindelser å undersøke.":"Ingen tilstrekkelig tydelige nye forbindelser i denne gjennomgangen.";
      for(const idea of ideas){
        const pair=idea.parent_ids.map(id=>parents.find(p=>p.id===id));
        if(pair.some(p=>!p))continue;
        const article=document.createElement("article");article.className="aha-psych-entry";
        const heading=document.createElement("h3");heading.textContent=idea.kind==="possible_tension"?"Mulig språklig spenning":"Mulig tematisk forbindelse";
        const a=document.createElement("p");a.textContent=pair[0].summary;
        const b=document.createElement("p");b.textContent=pair[1].summary;
        const explanation=document.createElement("p");
        const reasons={
          same_anchor_contrast:"De samme sentrale ordene kommer i samme rekkefølge, men negasjon eller retning er forskjellig. Det er et språklig signal, ikke bevis for motsetning. Hva er faktisk endret?",
          different_conditions:"Utsagnene deler tema, men vilkårene er forskjellige. Gjelder de samme situasjon, eller kan begge være relevante under ulike betingelser?",
          two_educational_concepts:"To registrerte fagbegreper har språklige treff i begge utsagn, selv om ordene ellers er ulike. Undersøk om dette er en relevant sammenheng, ikke en bekreftet fortolkning.",
          contrast_with_other_changes:"Flere deler av formuleringen er endret, ikke bare retningen. Hva kan skyldes forskjellig kontekst?",
          shared_topic_new_aspect:"Tekstene deler sentrale ord, men beskriver ulike sider. Kan de utfylle hverandre?"
        };
        explanation.textContent=reasons[idea.reason]||"Undersøk om dette er en relevant forbindelse.";
        const use=document.createElement("button");use.type="button";use.className="aha-tile-btn aha-tile-btn-primary";use.textContent="Undersøk sammenhengen";
        use.addEventListener("click",()=>{
          let current=[];
          try{current=eligibleParents(readChamber().insights);}catch{}
          if(!pair.every(p=>current.some(n=>n.id===p.id&&n.summary===p.summary))){refreshDialectic();message("En innsikt er endret eller fjernet. Velg på nytt.");return;}
          if(synthesis.value.trim()&&!global.confirm("Bytte sammenligning og tømme den usendte syntesen?"))return;
          first.value=pair[0].id;second.value=pair[1].id;relation.value="";synthesis.value="";drawDialectic();first.focus();
        });
        const skip=document.createElement("button");skip.type="button";skip.className="aha-tile-btn aha-tile-btn-secondary";skip.textContent="Ikke nå";
        skip.addEventListener("click",()=>{dismissed.add(idea.key);renderDiscovery();});
        article.append(heading,a,b,explanation,use,skip);discoveryHost.append(article);
      }
    }
    function refreshDialectic(){
      if(!pilot)return;
      try{parents=eligibleParents(readChamber().insights);}catch{parents=[];}
      for(const select of [first,second]){
        const selected=select.value;
        const empty=document.createElement("option");empty.value="";empty.textContent="Velg en tidligere delt innsikt";
        select.replaceChildren(empty);
        for(const item of parents){const option=document.createElement("option");option.value=item.id;option.textContent=String(item.title||item.summary).slice(0,120);select.append(option);}
        select.value=parents.some(p=>p.id===selected)?selected:"";
      }
      drawDialectic();renderDiscovery();refreshHistory();
    }
    function drawDialectic(){
      if(!pilot)return;
      const a=parents.find(p=>p.id===first.value),b=parents.find(p=>p.id===second.value);
      previous.textContent=a?.summary||"Velg første innsikt.";
      next.textContent=b?.summary||"Velg andre innsikt.";
      prepare.disabled=!(a&&b&&a.id!==b.id&&Object.prototype.hasOwnProperty.call(RELATIONS,relation.value)&&validText(synthesis.value));
      dialecticStatus.textContent=parents.length<2?"Du trenger to tidligere, aktivt delte Psyko-innsikter. Ingen private, ikke-delte notater hentes.":"Velg to forskjellige innsikter og formuler din egen forståelse. Ingen automatisk analyse.";
    }
    if(pilot){
      global.addEventListener("storage",event=>{if(event.key===CHAMBER_KEY||event.key===null)refreshDialectic();});
      document.getElementById("aha-psych-discovery-refresh")?.addEventListener("click",()=>{dismissed.clear();refreshDialectic();});
      for(const el of [first,second,relation])el.addEventListener("change",drawDialectic);
      synthesis.addEventListener("input",drawDialectic);
      prepare.addEventListener("click",()=>{
        let pair;
        try{pair=validateDialectic({schema:"psyko_user_dialectic_v1",relation:relation.value,parent_ids:[first.value,second.value]},readChamber().insights);}catch{}
        const value=validText(synthesis.value);
        if(!pair||!value){refreshDialectic();dialecticStatus.textContent="Sammenligningen er ikke gyldig lenger. Kontroller valgene.";return;}
        textarea.value=value;pendingDialectic=pair;previewSource="aha";consent.checked=false;
        message("Din syntese er klar til gjennomlesing. Bekreft separat før du lagrer. Koblingene er dine egne, ikke en faglig konklusjon.");textarea.focus();
      });
    }
    function render() {
      refreshDialectic();
      const entries = readSaved();
      list.replaceChildren();
      if (!entries.length) {
        const empty = document.createElement("p");
        empty.textContent = "Ingen refleksjoner lagret i dette rommet på denne enheten.";
        list.append(empty);
      }
      for (const entry of entries.slice().reverse()) {
        const article = document.createElement("article");
        article.className = "aha-psych-entry";
        const date = document.createElement("small");
        date.textContent = entry.created_at.slice(0, 10);
        const text = document.createElement("p");
        text.textContent = entry.text;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "aha-tile-btn aha-tile-btn-secondary";
        button.textContent = "Slett";
        button.addEventListener("click", () => {
          if (readPromoted(entry)) {
            message("Fjern først AHA-kopien i Innsikter. Ellers mister du muligheten til å trekke kopien tilbake herfra.");
            return;
          }
          if (!global.confirm("Slette denne refleksjonen fra Mitt AHA?")) return;
          if (!save(readSaved().filter((item) => item.id !== entry.id))) {
            message("Kunne ikke lagre slettingen i denne nettleseren.");
            return;
          }
          render();
          message("Refleksjonen er slettet fra Mitt AHA.");
        });
        const actions = document.createElement("div");
        actions.className = "aha-psych-actions";
        actions.append(button);
        const promoted = readPromoted(entry);
        if (!promoted) {
          const promote = document.createElement("button");
          promote.type = "button";
          promote.className = "aha-tile-btn aha-tile-btn-secondary";
          promote.textContent = "Bruk som AHA-innsikt";
          promote.addEventListener("click", () => {
            const result = promoteToInsights(entry);
            if (result.ok) {
              render();
              message("Valgt tekst er kopiert til Innsikter. Du kan nå legge den i lister, stier og tankekart.");
            } else if (!result.cancelled) message(result.message);
          });
          actions.append(promote);
        } else {
          const open = document.createElement("a");
          open.href = "insights.html#insight-" + encodeURIComponent(promoted.id);
          open.className = "aha-tile-btn aha-tile-btn-primary";
          open.textContent = "Åpne i Innsikter";
          actions.append(open);
          const retract = document.createElement("button");
          retract.type = "button";
          retract.className = "aha-tile-btn aha-tile-btn-secondary";
          retract.textContent = "Fjern AHA-kopien";
          retract.addEventListener("click", () => {
            const result = removePromoted(entry);
            if (result.ok) {
              render();
              message("Kopien er fjernet fra Innsikter. Det private notatet er beholdt.");
            } else if (!result.cancelled) message(result.message);
          });
          actions.append(retract);
        }
        article.append(date,text);
        if(entry.dialectic){
          const label=document.createElement("p");label.textContent="Selvvalgt sammenheng: "+(Object.prototype.hasOwnProperty.call(RELATIONS,entry.dialectic.relation)?RELATIONS[entry.dialectic.relation]:"Ukjent");
          article.append(label);
        }
        article.append(actions);
        list.append(article);
      }
      deleteAll.disabled = entries.length === 0;
    }

    global.addEventListener("message", (event) => {
      // Mottak krever både riktig vindu og eksakt opphav. Ingenting lagres her.
      if (!global.opener || event.source !== global.opener ||
          !TRUSTED_HISTORY_GO_ORIGINS.includes(event.origin)) return;
      const data = event.data;
      if (!data || data.type !== INCOMING_TYPE ||
          data.schema_version !== "aha_psychology_selection_v1" ||
          data.source_app !== "historygo") return;
      const text = validText(data.text);
      if (!text) {
        message("Overføringen ble avvist: ugyldig eller for lang tekst.");
        return;
      }
      textarea.value = text;
      pendingDialectic=null;
      previewSource = "historygo";
      consent.checked = false;
      message("Valgt tekst er mottatt fra Psykologirommet. Les og bekreft før du lagrer.");
      textarea.focus();
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const text = validText(textarea.value);
      if (!text) {
        message("Velg en tekst på mellom 1 og 1500 tegn.");
        return;
      }
      if (!consent.checked) {
        message("Bekreft først at du vil lagre denne teksten.");
        return;
      }
      const entries = readSaved();
      if (entries.some((entry) => entry.text === text)) {
        message("Den samme teksten finnes allerede i AHA.");
        consent.checked = false;
        return;
      }
      if (entries.length >= MAX_ITEMS) {
        message("Arkivet har 30 refleksjoner. Slett en eldre refleksjon før du lagrer flere.");
        return;
      }
      let dialectic=null;
      if(pendingDialectic){try{dialectic=validateDialectic(pendingDialectic,readChamber().insights);}catch{}if(!dialectic){message("En av de tidligere innsiktene er ikke lenger tilgjengelig. Velg sammenligningen på nytt.");consent.checked=false;return;}}
      entries.push({ id: createId(), text, created_at: new Date().toISOString(),
        ...(dialectic?{dialectic}:{}),
        source_app: previewSource, source_type: "psychology_user_selected_text",
        visibility: "local_private" });
      if (!save(entries)) {
        message("Kunne ikke lagre lokalt. Ingen tekst ble sendt til en server.");
        return;
      }
      textarea.value = "";
      pendingDialectic=null;
      previewSource = "aha";
      consent.checked = false;
      message("Valgt tekst er lagret privat i AHA på denne enheten.");
      render();
    });

    document.getElementById("aha-psych-clear-preview")?.addEventListener("click", () => {
      textarea.value = "";
      pendingDialectic=null;
      previewSource = "aha";
      consent.checked = false;
      message("Tekstfeltet er tømt.");
    });

    deleteAll.addEventListener("click", () => {
      if (readSaved().some((entry) => readPromoted(entry))) {
        message("Fjern først alle AHA-kopier i Innsikter. Da kan du slette det private arkivet uten å etterlate kopier.");
        return;
      }
      if (!global.confirm("Slette alle refleksjonene i dette AHA-rommet?")) return;
      if (!save([])) {
        message("Kunne ikke slette lokale refleksjoner.");
        return;
      }
      render();
      message("Alle refleksjoner i dette AHA-rommet er slettet.");
    });

    render();
    announceReady();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})(window);
