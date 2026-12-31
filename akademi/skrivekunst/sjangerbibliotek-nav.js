"use strict";
// AHA addition; the source-pinned akademi.js and fagbibliotek.md remain immutable.
(() => {
  const panel=document.getElementById("aha-genre-resources");
  const title=document.getElementById("aha-genre-title");
  const link=document.getElementById("aha-genre-link");
  function update(){
    const route=location.hash||"#start";
    const history=route==="#fag/historieskriving"||route==="#doc/fag/historieskriving/fagbibliotek.md";
    const general=["#bibliotek","#fag/journalistikk","#fag/skrivekunst","#doc/fag/journalistikk/fagbibliotek.md","#doc/fag/skrivekunst/fagbibliotek.md"].includes(route);
    panel.hidden=!(history||general);
    title.textContent=history?"Historiebiblioteket · Sjangerhistorie":"Sjangerbiblioteket";
    link.href=history?"sjangerbibliotek.html#sjangerhistorie":"sjangerbibliotek.html";
    link.textContent=history?"Åpne sjangerhistorisk lesesti":"Åpne Sjangerbiblioteket";
  }
  window.addEventListener("hashchange",update);
  update();
})();
