const {test,expect}=require("@playwright/test");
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
   expect(metrics.scrollWidth,JSON.stringify({path,viewport,...metrics})).toBeLessThanOrEqual(metrics.width+2);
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
 for(const view of ["articles","patterns","research","candidates","multi"]){await page.locator("#view").selectOption(view);await expect(page.locator("#results .entry").first()).toBeVisible();const sizes=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,quiz:document.querySelector("#quiz").scrollWidth,quizClient:document.querySelector("#quiz").clientWidth}));expect(sizes.scroll,JSON.stringify({view,...sizes})).toBeLessThanOrEqual(sizes.width+2);expect(sizes.quiz).toBeLessThanOrEqual(sizes.quizClient+2);}
 await page.locator("#quiz input[type=radio]").first().check();await expect(page.locator("#quiz input[type=radio]").first()).toBeChecked();
});
