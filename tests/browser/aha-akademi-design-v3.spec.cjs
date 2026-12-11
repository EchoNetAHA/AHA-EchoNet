const {test,expect}=require("@playwright/test");
test("Akademiet: kompakt mørk design, fag og direkte analyseinngang",async({page})=>{
 for(const viewport of [{width:834,height:1194},{width:390,height:844}]){
  await page.setViewportSize(viewport);
  for(const path of ["/skrivekunstakademiet.html","/dikotomiatlas.html","/akademi/skrivekunst/aha.html#start","/klisjeverksted.html","/klisjebibliotek.html","/sprakbibliotek.html"]){
   await page.goto(path);
   await expect(page.locator('link[href$="css/aha-academy.css"]')).toHaveCount(1);
   await expect(page.locator("h1").first()).toBeVisible();
   const metrics=await page.evaluate(()=>{
    const width=document.documentElement.clientWidth;
    return {width,scrollWidth:document.documentElement.scrollWidth,offenders:Array.from(document.querySelectorAll("body *")).map(el=>({el,rect:el.getBoundingClientRect()})).filter(({rect})=>rect.width>0&&rect.right>width+2).slice(0,12).map(({el,rect})=>({tag:el.tagName,id:el.id,className:String(el.className),right:Math.round(rect.right),width:Math.round(rect.width)}))};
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
