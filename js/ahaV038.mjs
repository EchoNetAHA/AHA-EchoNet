const panel = document.getElementById("v038");
const sources = [
  ["knowledge/sprakbibliotek/intake.nb.json", "entries", "sp-01193"],
  ["knowledge/dikotomiatlas/updates/2026-12-20-v19/data/leksikon/sprak/dikotomiatlas/preview.json", "articles", "general:naervaer_fravaer"],
  ["knowledge/klisjebibliotek/nb.json", "entries", "kl-00160"]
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

function connect(element, ids) {
  function showSources() {
    if (!element.open) return;
    element.removeEventListener("toggle", showSources);
    sources.forEach((source, index) => lookup(element, source, index, ids[index]));
  }
  element.addEventListener("toggle", showSources);
  showSources();
}

const exercises = [
  [
    "V029",
    "Omsorg og kontroll",
    "La en forelder rette på et plagg uten å spørre.",
    "Hvem får bestemme hvor kort ermet skal være? Skriv scenen fra begge sider av sybordet.",
    "sp-01351",
    "general:kontroll_omsorg",
    "kl-00634"
  ],
  [
    "V030",
    "Gavmildhet og knapphet",
    "Gi bort noe som etterlater et synlig hull i giverens hverdag.",
    "Vis hva gaven kostet giveren uten å oppgi en pris. Hva kunne mottakeren selv kreve?",
    "sp-01464",
    "general:omsorg_rettslig_respekt",
    "kl-00617"
  ],
  [
    "V039",
    "Tilhørighet og avstand",
    "La en person høre sitt eget navn uttalt slik det ble sagt i barndommen.",
    "Skriv én versjon der uttalen vekker hjemlengsel og én der den gjør personen fremmed i rommet.",
    "sp-01343",
    "general:tilhorighet_utenforskap",
    "kl-00025"
  ]
];
if (panel) {
  for (const [number, title, prompt, revision, ...ids] of exercises) {
    const exercise = panel.cloneNode(true);
    exercise.id = number.toLowerCase();
    exercise.open = false;
    exercise.querySelector("summary").textContent = number + " · " + title;
    exercise.querySelector("p").textContent = prompt;
    exercise.querySelector("p:last-of-type").textContent = revision;
    if (number === "V039") panel.after(exercise);
    else panel.before(exercise);
    connect(exercise, ids);
  }
  connect(panel, sources.map(source => source[2]));
}
