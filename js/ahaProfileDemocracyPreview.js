(() => {
  "use strict";
  // Synthetic, ephemeral state only. Never attach identity or real proposal data.
  const views = ["profile", "votes", "issues", "privacy"];
  const byId = (id) => document.getElementById(id);
  const controls = Array.from(document.querySelectorAll("button[data-view]"));
  let supported = false;
  let followed = false;
  const announce = (text) => { byId("demo-status").textContent = text; };
  function render() {
    byId("profile-votes").textContent = supported ? "1 teststemme" : "0 teststemmer";
    byId("profile-issues").textContent = followed ? "1 testsak fulgt" : "0 testsaker fulgt";
    byId("vote-state").textContent = supported ? "Teststøtte gitt." : "Ingen teststøtte gitt.";
    byId("issue-state").textContent = followed ? "Følges." : "Følges ikke.";
    byId("vote-toggle").textContent = supported ? "Trekk tilbake teststøtte" : "Gi teststøtte";
    byId("issue-toggle").textContent = followed ? "Slutt å følge testsak" : "Følg testsak";
    byId("vote-toggle").setAttribute("aria-pressed", String(supported));
    byId("issue-toggle").setAttribute("aria-pressed", String(followed));
  }
  function show(view) {
    if (!views.includes(view)) return;
    for (const name of views) byId("view-" + name).hidden = name !== view;
    for (const button of controls) {
      if (button.closest("nav")) {
        if (button.dataset.view === view) button.setAttribute("aria-current", "page");
        else button.removeAttribute("aria-current");
      }
    }
    announce("");
  }
  function reset() { supported = false; followed = false; render(); }
  for (const button of controls) button.addEventListener("click", () => show(button.dataset.view));
  byId("vote-toggle").addEventListener("click", () => {
    supported = !supported; render();
    announce(supported ? "Teststøtte gitt. Ingen reell stemme." : "Teststøtte trukket tilbake.");
  });
  byId("issue-toggle").addEventListener("click", () => {
    followed = !followed; render();
    announce(followed ? "Testsaken følges. Ingen reell sak lagret." : "Testsaken følges ikke lenger.");
  });
  byId("reset-demo").addEventListener("click", () => {
    reset(); announce("Testvalg nullstilt.");
  });
  // Clear even when the browser preserves the page in its back-forward cache.
  window.addEventListener("pagehide", () => { reset(); show("profile"); });
  for (const id of ["vote-toggle", "issue-toggle", "reset-demo"]) byId(id).disabled = false;
  render();
  show("profile");
})();
