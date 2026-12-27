const panel = document.getElementById("v038");
const sources = [
  ["knowledge/sprakbibliotek/intake.nb.json", "entries", "sp-01193"],
  ["knowledge/dikotomiatlas/updates/2026-12-20-v19/data/leksikon/sprak/dikotomiatlas/preview.json", "articles", "general:naervaer_fravaer"],
  ["knowledge/klisjebibliotek/nb.json", "entries", "kl-00160"]
];

async function lookup([path, collection, id], index) {
  const target = panel.querySelectorAll("[data-reading]")[index];
  try {
    const response = await fetch(path);
    if (!response.ok) throw Error();
    const data = await response.json();
    const item = data[collection].find(entry => entry.id === id);
    const label = item.headword || item.expression || item.poles.join(" / ");
    target.textContent = [label, item.meaning, item.critical_analysis, id,
      item.status || data.status].filter(Boolean).join(" · ");
  } catch {
    target.textContent = "Kunne ikke hente " + id + ". Bruk lenken til registeret.";
  }
}

function showSources() {
  if (!panel.open) return;
  panel.removeEventListener("toggle", showSources);
  sources.forEach(lookup);
}
panel.addEventListener("toggle", showSources);
showSources();
