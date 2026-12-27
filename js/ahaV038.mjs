const panel = document.getElementById("v038");
const sources = [
  ["knowledge/sprakbibliotek/intake.nb.json", "entries"],
  ["knowledge/dikotomiatlas/updates/2026-12-20-v19/data/leksikon/sprak/dikotomiatlas/preview.json", "articles"],
  ["knowledge/klisjebibliotek/nb.json", "entries"]
];

const cache = new Map();
function register(path, collection) {
  if (!cache.has(path)) {
    cache.set(path, fetch(path).then(response => {
      if (!response.ok) throw Error();
      return response.json();
    }).then(data => ({
      status: data.status,
      items: new Map(data[collection].map(item => [item.id, item]))
    })).catch(error => {
      cache.delete(path);
      throw error;
    }));
  }
  return cache.get(path);
}

async function lookup(panel, [path, collection], index, id) {
  const target = panel.querySelectorAll("[data-reading]")[index];
  try {
    const data = await register(path, collection);
    const item = data.items.get(id);
    const label = item.headword || item.expression || item.poles.join(" / ");
    target.textContent = [label, item.meaning, item.critical_analysis, id,
      item.status || data.status].filter(Boolean).join(" · ");
  } catch {
    target.textContent = "Kunne ikke hente " + id + ". Bruk lenken til registeret.";
  }
}

const exercises = [
  ["V001","Familievane","Skriv seks verb fra vaskeriet. Velg ett som også kan beskrive en familievane. Skriv to setninger med verbet i hver sin betydning.","Hvilket verb gjør en sedvane synlig uten å påstå at den alltid har eksistert?","sp-01777","general:spraksystem_sprakbruk","kl-00010"],
  ["V002","Uenighet","Velg en prosess som tar tid. Beskriv en uenighet med tre ledd fra prosessen. Stryk det mest forutsigbare leddet.","La sinnet svalne mens uenigheten består. Vis hvor lang tid det tar.","sp-01337","general:saklig_uenighet_affektiv_motvilje","kl-00086"],
  ["V003","Søsken","Skriv femti ord om et søskenpar. La ett lånt verb røpe hvordan de håndterer uenighet. Les uten verbet.","Bytt et stridbart verb med et som krever samarbeid. Hvem får overtaket?","sp-01371","general:konflikt_samarbeidsmetafor","kl-00188"],
  ["V004","Ordverksted","Lag tre sammensatte ord av et tidsrom og en gjenstand i rommet. Velg det en beboer kunne ha brukt.","Lag et tidsord en beboer kan bruke uten å regne i kroner.","sp-01850","conflict:form_vs_funksjon","kl-00015"],
  ["V005","To klokker","Gi det samme tidsrommet navn fra barnets og vaktmesterens ståsted. Skriv to replikker.","La den enes hastverk bli den andres ventetid. Hvem mener at det gikk for fort?","sp-00407","general:likhet_forskjell","kl-00151"],
  ["V006","Venting","Erstatt «tiden sto stille» med en hendelse som måler ventingen. Prøv med og uten det nye ordet.","Vis når tålsomheten tar slutt. Hva får den som venter?","sp-01292","general:alltid_aldri","kl-00028"],
  ["V007","Stengingen","Lag en notis på inntil 35 ord om stengingen. Pek ut kilden og marker hva du må få bekreftet før publisering.","Vær ordknapp. Skill det styret opplyser om fra det du selv så.","sp-01257","general:egenobservasjon_vitnesbyrd","kl-00366"],
  ["V008","Observasjon","Skriv en featureåpning på inntil 55 ord fra N1–N5. Før nummeret på notatet bak hver påstand i arbeidskopien.","Kan «stålblå» forsvares av notatene? Undersøk hva tallene faktisk viser.","sp-01166","general:hendelse_fortolkningsramme","kl-00392"],
  ["V009","Gjenkjennelse","Skriv tre intervjuspørsmål til en som mener å kjenne igjen plagget. Finn en opplysning som kan avkrefte antakelsen din.","La tvilen styre spørsmålene. Hvilket kjennetegn kan skille to like plagg?","sp-01368","general:sannhet_begrunnelse","kl-00169"],
  ["V010","Lappen","Skriv ned hva spørsmålet på lappen ber om bokstavelig, og hva du selv ville ha gjort hvis du fant plagget.","Et ordknapt svar kan være bokstavelig korrekt. Hva ba den andre egentlig om?","sp-01257","general:ordlyd_samtalekontekst","kl-00173"],
  ["V011","Forsvar","Skriv hundre ord til forsvar for den som svarte «Ja». Gi personen din beste innvending mot førsteutkastet.","Prøv et mer vidsynt forsvar. Kan to personer være uenige uten at én tar feil?","sp-01382","general:uenighet_feil","kl-00021"],
  ["V012","Blyanten","Vend tilbake til blyanten i N5. La den endre én tanke i avslutningen.","La en underfundig vending oppstå når observatøren selv forsøker å hjelpe.","sp-01365","general:observasjon_intervensjon","kl-00008"],
  ["V013","Lakenet","La to personer legge sammen samme laken. Beskriv hendene deres i fire setninger.","Vis samdrektighet gjennom to bevegelser. Hvem slipper først?","sp-01369","general:konflikt_samarbeidsmetafor","kl-00163"],
  ["V014","Avreisen","Gi den ene et ønske om å bli og den andre dårlig tid. Skriv seks replikker uten å nevne tid eller avreise.","La fysisk avstand røpe hvem som har hastverk mens praten går.","sp-00407","general:naerhet_avstand","kl-00182"],
  ["V015","Siste replikk","Bytt om på hvem som sier siste replikk. Juster én bevegelse slik at byttet er troverdig.","Gjør én person mer lydhør. Hvordan endrer det svaret?","sp-01336","general:ordlyd_samtalekontekst","kl-00174"],
  ["V016","Fra trappa","Beskriv rommet fra trappa med bare det du kan høre. Begrens deg til førti ord.","La en lyd gjalle. Skill det du hører fra det du tror lager lyden.","sp-01331","general:observasjon_teori","kl-00169"],
  ["V017","Korreksjonen","Gå inn i rommet. La én synlig detalj korrigere noe du trodde du hørte.","Når gir synet større klarhet, og hva er fremdeles usikkert?","sp-01381","general:sikkerhet_usikkerhet","kl-00169"],
  ["V018","Etterklang","Skriv rommet på nytt idet maskinene stanser. Behold én lyd fra første utkast.","La én etterklang gjøre fraværet av de andre lydene hørbart.","sp-01489","general:naervaer_fravaer","kl-00171"],
  ["V019","Oppslaget","Skriv et oppslag fra et oppdiktet styre. Gi beboerne en regel de må bryte for å følge den.","Skriv en underfundig regel som setter to plikter opp mot hverandre.","sp-01365","general:pliktsammenfall_pliktkonflikt","kl-00230"],
  ["V020","Kortsvar","Svar på oppslaget med høyst fem ord. Prøv én høflig og én utålmodig variant.","La en munnrapp replikk skifte tone med situasjonen.","sp-01383","general:ordlyd_samtalekontekst","kl-00172"],
  ["V021","Styrets prøve","La den som laget regelen, prøve å følge den. Stryk forklaringen på hvorfor det er morsomt.","La den snartenkte regelmakeren møte konsekvensen av sin egen regel.","sp-01363","general:plikt_konsekvens","kl-00056"],
  ["V022","Egen stemme","Velg fire setninger fra en egen originaltekst om hverdagsliv. Merk én vending du ville savnet hvis en redaktør fjernet den.","Undersøk om en ordhag vending er din egen eller arvet fra familien.","sp-01277","general:spraksystem_sprakbruk","kl-00032"],
  ["V023","Prosarytme","Skriv om vaskeriet med samme veksling mellom korte og lange setninger. Bruk ditt eget ordvalg.","Prøv samklang mellom tempo og handling. Hva tar faktisk tid?","sp-01334","conflict:tempo_vs_kvalitet","kl-00086"],
  ["V024","To lesere","Legg begge tekstene fram for en leser. Be om to konkrete likheter og ett sted hvor forsøket virker anstrengt.","Finn en misklang mellom hensikt og lesning. Be om et tekstbelegg.","sp-01335","general:forfatterintensjon_leserfortolkning","kl-00021"],
  ["V025","Den ukjente eieren","Skriv en novelle på 150 ord om den som henger opp lappen. Bestem hvem genseren tilhører, og hold opplysningen tilbake i første avsnitt.","La personen virke rådvill uten at manglende spor blir bevis.","sp-01377","general:fravaer_belegg_belegg_fravaer","kl-00150"],
  ["V026","Kutt","Kutt tretti ord. Sett tilbake én detalj som forandret betydning da resten ble borte.","Fjern ordgyteri. Hvilken detalj hadde en funksjon likevel?","sp-01278","conflict:form_vs_funksjon","kl-00283"],
  ["V027","To slutter","Lag to avslutninger. La én ende med et funn og én med en handling. Be en leser fortelle hva personen savner i hver versjon.","Skriv en vemodsfull slutt og undersøk om leseren oppfatter funnet som lykkelig.","sp-01360","general:forfatterintensjon_leserfortolkning","kl-00184"],
  ["V028","Brudd","La to mennesker fullføre en felles oppgave etter at de har gått fra hverandre. Prøv verbene dele, brette, merke, hente, bytte, glemme.","La forholdet svalne mens en felles oppgave fortsatt krever nærhet.","sp-01337","general:naerhet_avstand","kl-00041"],
  ["V029","Omsorg og kontroll","La en forelder rette på et plagg uten å spørre. Prøv verbene stoppe, tråkle, sprette, lappe, falde, sy.","Hvem får bestemme hvor kort ermet skal være? Skriv scenen fra begge sider av sybordet.","sp-01351","general:kontroll_omsorg","kl-00634"],
  ["V030","Gavmildhet og knapphet","Gi bort noe som etterlater et synlig hull i giverens hverdag. Prøv verbene veie, stryke, runde, telle, veksle, spandere.","Vis hva gaven kostet giveren uten å oppgi en pris. Hva kunne mottakeren selv kreve?","sp-01464","general:omsorg_rettslig_respekt","kl-00617"],
  ["V031","Vikeplikt","Skriv et møte i en smal gate hvor begge insisterer på å slippe den andre fram. Prøv verbene rygge, vike, svinge, parkere, blinke, bremse.","Vis hvordan fordragelighet kan bli en konkurranse om den ene veien videre.","sp-01376","general:plikt_interesse","kl-00062"],
  ["V032","Åpningstid","La en åpningstid og en arbeidstid opptre i samme replikk. Prøv verbene stemple, signere, utsette, innvilge, avslå, arkivere.","La en ordknapp beskjed vise hvor fleksibel den åpne døra er.","sp-01257","conflict:regelverk_vs_fleksibilitet","kl-00331"],
  ["V033","Snøgrensen","Beskriv to naboers forhold gjennom grensen mellom det måkte og det umåkte. Prøv verbene strø, måke, skrape, salte, feie, tine.","Hvor slutter storsinnet? La snøen markere grensen for fellesskapet.","sp-01355","general:individualisme_fellesskapsorientering","kl-00056"],
  ["V034","Nøkkelen","La en som har nøkkel, ringe på. Prøv verbene lukke, lufte, liste, låse, lytte, banke.","Vis varhet ved terskelen. Hvem avgjør hvor nær man får komme?","sp-01362","general:naerhet_avstand","kl-00331"],
  ["V035","Loppemarked","La den billigste tingen på et loppemarked bli tatt av bordet før salget starter. Prøv verbene arve, pakke, løfte, gjemme, kaste, stable.","La en påholden selger avvise et godt bud. Hva kan ikke måles i penger?","sp-01379","general:maalbarhet_inkommensurabilitet","kl-00250"],
  ["V036","Perrongen","La noen med god tid følge en reisende til feil perrong. Prøv verbene vente, rekke, løpe, somle, stanse, følge.","Undersøk hvorfor noen skynder seg selv når de er tidlig ute.","sp-00407","conflict:tempo_vs_kvalitet","kl-00089"],
  ["V037","Oppskriften","La én endret ingrediens røpe at familien har fått et nytt medlem. Prøv verbene lukte, smake, spe, skrelle, vispe, koke.","La en ny ingrediens utfordre en sedvane. Hvem forsvarer oppskriften?","sp-01777","general:tradisjon_kritikk","kl-00420"],
  ["V038","Biblioteket","Vis hvem som mangler ved hjelp av en bok to personer pleide å låne. Prøv verbene låne, levere, fornye, reservere, slå opp, bla.","Skriv først med følelsesordet. Stryk det og la en detalj vise fraværet. Prøv så en versjon hvor avstanden har gjort savnet mindre.","sp-01193","general:naervaer_fravaer","kl-00160"],
  ["V039","Tilhørighet og avstand","La en person høre sitt eget navn uttalt slik det ble sagt i barndommen. Prøv verbene viske, gjenta, nøle, avbryte, uttale, stave.","Skriv én versjon der uttalen vekker hjemlengsel og én der den gjør personen fremmed i rommet.","sp-01343","general:tilhorighet_utenforskap","kl-00025"]
];
const notes = ["- N1. Under et besøk tirsdag fra klokka 17 til 18 sto fire vaskemaskiner i fellesvaskeriet i B-gården. Tre var i gang klokka 17.","- N2. På oppslagstavla sto det «Har noen sett en blå genser?» og under, med en annen håndskrift, «Ja». Lappen var udatert.","- N3. På en benk lå en blå genser. Ingen hentet den i løpet av besøket.","- N4. Ifølge en datert melding fra styret skal vaskeriet holde stengt onsdag mellom klokka 9 og 12 for utskifting av en ventil.","- N5. Ved døra hang en blyant i en hyssing. Fra oppslagstavla rakk man ikke bort til blyanten."];
if (panel) {
  const select = document.createElement("select");
  select.setAttribute("aria-label", "Velg skriveøvelse");
  for (const [id,title] of exercises) select.add(new Option(id+" · "+title,id));
  const info = document.createElement("details");
  info.innerHTML = "<summary>Oppdiktede feltnotater fra vaskeriet (N1–N5)</summary>";
  for (const line of notes) {
    const p = document.createElement("p");
    p.textContent = line.slice(2);
    info.append(p);
  }
  const task = panel.querySelector("p");
  const revision = panel.querySelector("p:last-of-type");
  task.before(select,info);
  const box = document.createElement("details");
  const summary = document.createElement("summary");
  const list = document.createElement("ul");
  box.append(summary, list);
  task.after(box);
  let current;
  async function showMethods(id) {
    current = id;
    list.replaceChildren();
    summary.textContent = "Skrivegrep for " + id;
    if (!box.open) return;
    try {
      const { methods } = await import("./ahaWorkshopMethods.mjs");
      if (current !== id || !box.open) return;
      list.replaceChildren(...methods[id].map(([key, name, example]) => {
        const li = document.createElement("li");
        const title = document.createElement("strong");
        title.textContent = name;
        li.append(title, " · " + key);
        if (example) li.append(document.createElement("br"), example);
        return li;
      }));
    } catch {
      summary.textContent = "Kunne ikke hente skrivegrep. Lukk og åpne for å prøve igjen.";
    }
  }
  box.addEventListener("toggle", () => showMethods(select.value));
  panel.querySelector("summary").textContent = "39 skriveøvelser med tre språkregistre";
  select.value = "V038";
  function render() {
    if (!panel.open) return;
    const [id,,prompt,why,...ids] = exercises[select.selectedIndex];
    showMethods(id);
    task.textContent = prompt;
    revision.textContent = why;
    info.open = ["V007","V008","V009","V010","V011","V012"].includes(id);
    panel.querySelectorAll("[data-reading]").forEach(target => {
      const next = target.cloneNode(false);
      next.textContent = "Henter …";
      target.replaceWith(next);
    });
    sources.forEach((source,index) => lookup(panel,source,index,ids[index]));
  }
  select.addEventListener("change",render);
  panel.addEventListener("toggle",render);
  render();
}
