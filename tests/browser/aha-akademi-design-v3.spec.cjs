const {test,expect}=require("@playwright/test");
async function overflowEvidence(page){
 return page.evaluate(()=>{
  const root=document.documentElement,w=root.clientWidth,s=root.scrollWidth,body=document.body;
  const elements=Array.from(body.querySelectorAll("*")).filter(e=>e.getBoundingClientRect().width>0);
  const offenders=elements.filter(e=>e.scrollWidth>e.clientWidth+2&&e.clientWidth>0).slice(0,20).map(e=>({tag:e.tagName,id:e.id,cls:String(e.className),scroll:e.scrollWidth,client:e.clientWidth,overflow:getComputedStyle(e).overflowX}));
  const text=[];const walker=document.createTreeWalker(body,NodeFilter.SHOW_TEXT);
  for(let n=walker.nextNode();n;n=walker.nextNode()){if(!n.textContent.trim())continue;const range=document.createRange();range.selectNodeContents(n);const b=range.getBoundingClientRect();if(b.right>w+2&&b.width>0&&text.length<12)text.push({tag:n.parentElement.tagName,id:n.parentElement.id,right:Math.round(b.right),text:n.textContent.trim().slice(0,100)});}
  const probes=[];
  if(s>w+2){for(const el of document.querySelectorAll(".atlas-header,#controls,#results,.pager,#quiz,#atlas-filter-help,#query,#view,#subject")){const previous=el.style.getPropertyValue("display"),priority=el.style.getPropertyPriority("display");el.style.setProperty("display","none","important");probes.push({tag:el.tagName,id:el.id,cls:String(el.className),without:root.scrollWidth});if(previous)el.style.setProperty("display",previous,priority);else el.style.removeProperty("display");}}
  return {w,s,bodyWidth:body.clientWidth,bodyScroll:body.scrollWidth,visualViewport:window.visualViewport?.width,innerWidth:innerWidth,offenders,text,probes};
 });
}

test("Akademiet: kompakt mørk design, fag og direkte analyseinngang",async({page})=>{
 for(const viewport of [{width:834,height:1194},{width:390,height:844}]){
  await page.setViewportSize(viewport);
  for(const path of ["/skrivekunstakademiet.html","/dikotomiatlas.html","/akademi/skrivekunst/aha.html#start","/klisjeverksted.html","/klisjebibliotek.html","/sprakbibliotek.html"]){
   await page.goto(path);
   await expect(page.locator('link[href$="css/aha-academy.css"]')).toHaveCount(1);
   await expect(page.locator("h1").first()).toBeVisible();
   if(path==="/dikotomiatlas.html"){await expect(page.locator("#controls")).toBeVisible();await expect(page.locator("#quiz fieldset").first()).toBeVisible();}
   const metrics=await page.evaluate(()=>{
    const width=document.documentElement.clientWidth;
    return {width,scrollWidth:document.documentElement.scrollWidth,offenders:Array.from(document.querySelectorAll("body *")).map(el=>({el,rect:el.getBoundingClientRect()})).filter(({rect})=>rect.width>0&&rect.right>width+2).slice(0,12).map(({el,rect})=>({tag:el.tagName,id:el.id,className:String(el.className),right:Math.round(rect.right),width:Math.round(rect.width),scrollWidth:el.scrollWidth,clientWidth:el.clientWidth}))};
   });
   expect(metrics.scrollWidth,JSON.stringify({path,viewport,...metrics,evidence:metrics.scrollWidth>metrics.width+2?await overflowEvidence(page):null})).toBeLessThanOrEqual(metrics.width+2);
  }
  await page.goto("/akademi/skrivekunst/aha.html#start");
  await expect(page.locator("#app h1")).toHaveText("Skrivekunstakademiet");
  expect(await page.locator("body").evaluate(e=>getComputedStyle(e).colorScheme)).toBe("dark");
  await page.getByRole("link",{name:"AHA · Akademiet"}).click();
  await page.getByRole("link",{name:"Åpne Klisjéfangeriet"}).click();
  await expect(page.locator("#kl-catcher")).toBeVisible();
  await expect(page.locator("#kl-library")).toBeHidden();
  await page.getByRole("button",{name:"Bibliotek",exact:true}).click();
  await expect(page.locator("#kl-library")).toBeVisible();
 }
});

test("Atlas: ferdiglastede filtre, quiz og lang tekst innenfor mobilbredden",async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto("/dikotomiatlas.html");await expect(page.locator("#controls")).toBeVisible();await expect(page.locator("#quiz fieldset").first()).toBeVisible();
 for(const view of ["articles","patterns","research","candidates","multi"]){await page.locator("#view").selectOption(view);await expect(page.locator("#results .entry").first()).toBeVisible();const sizes=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,quiz:document.querySelector("#quiz").scrollWidth,quizClient:document.querySelector("#quiz").clientWidth}));expect(sizes.scroll,JSON.stringify({view,...sizes,evidence:sizes.scroll>sizes.width+2?await overflowEvidence(page):null})).toBeLessThanOrEqual(sizes.width+2);expect(sizes.quiz).toBeLessThanOrEqual(sizes.quizClient+2);}
 await page.locator("#quiz input[type=radio]").first().check();await expect(page.locator("#quiz input[type=radio]").first()).toBeChecked();
});

test("Atlas V18: active source, 1512 axes, 1379 questions and psychology and sociology filters",async({page})=>{
 await page.setViewportSize({width:834,height:1194});
 const loaded=page.waitForResponse(r=>r.url().endsWith("/knowledge/dikotomiatlas/updates/2026-12-13-v18/data/leksikon/sprak/dikotomiatlas/preview.json")&&r.ok());
 await page.goto("/dikotomiatlas.html");await loaded;await expect(page.locator("#controls")).toBeVisible();
 await expect(page.locator("#status")).toHaveText(/1\s?512 treff/);await expect(page.locator("#quiz fieldset")).toHaveCount(1379);
 await page.locator("#subject").selectOption("psykologi");await expect(page.locator("#results .entry").first()).toBeVisible();
 await page.locator("#query").fill("følelsesopplevelse");await expect(page.locator("#results .entry").first()).toBeVisible();await expect(page.locator("#results")).toContainText(/følelsesopplevelse/i);
 await page.locator("#query").fill("");await page.locator("#subject").selectOption("sosiologi");await expect(page.locator("#results .entry").first()).toBeVisible();
 await page.locator("#query").fill("Polanyi");await expect(page.locator("#results")).toContainText(/Formell økonomiforståelse/);await expect(page.locator("#results")).toContainText(/Substansiell økonomiforståelse/);
 await page.locator("#query").fill("internasjonal migrasjon");await expect(page.locator("#results")).toContainText(/Innenlands migrasjon/);
 await page.locator("#query").fill("partikulært ideologibegrep");await expect(page.locator("#results")).toContainText(/Totalt ideologibegrep/);
});


test("Atlas V18: grouped axes and preserved historical contexts",async({page})=>{
 await page.setViewportSize({width:834,height:1194});await page.goto("/dikotomiatlas.html");await expect(page.locator("#controls")).toBeVisible();
 await page.locator("#query").fill("førsteordenskonstruksjon");
 await expect(page.locator("#status")).toHaveText("1 treff");
 await expect(page.locator("#results .entry")).toHaveCount(1);
 await page.getByRole("button",{name:"Førsteordenskonstruksjon (Schütz) – Andreordenskonstruksjon (Schütz)",exact:true}).click();
 await expect(page.locator("#results")).toContainText("Historisk oppføring");
 await page.locator("#clearSelection").click();
 await page.locator("#query").fill("gjensidig typifisering");await expect(page.locator("#results")).toContainText("Vanedannelse (Berger og Luckmann)");
 await page.locator("#query").fill("indikator som styringsmål");await expect(page.locator("#results")).toContainText("Ytterligere undervisningseksempel");
});
