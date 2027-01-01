const {test,expect}=require('@playwright/test');
test('fagkart, sakstre og egen arbeidsplan fungerer på mobil og nettbrett',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const width of [390,834,1194]){
  await page.setViewportSize({width,height:900});await page.goto('/journalistlinje.html');
  await expect(page.locator('#plan-fields')).toBeEnabled();
  await expect(page.locator('#fields .card')).toHaveCount(36);await expect(page.locator('#types .card')).toHaveCount(30);
  await page.getByLabel('Finn et saksfelt eller tema').fill('skole');await expect(page.locator('#fields')).toContainText('Utdanning og læring');
  await page.getByLabel('Finn et saksfelt eller tema').fill('');
  await page.getByLabel('Arbeidstittel',{exact:true}).fill('Åpningstidene i bydelen');
  await page.locator('#plan-field').selectOption(['lokalsamfunn','kunst']);await page.locator('#plan-type').selectOption('vedtak');
  await page.getByRole('button',{name:'Lag nytt tre fra malen'}).click();
  await expect(page.locator('#plan-output svg a')).toHaveCount(5);
  await expect(page.locator('#plan-output svg path')).toHaveCount(5);
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+2);expect(overflow).toBe(false);
  await page.locator('#plan-output svg a').last().click();await expect(page).toHaveURL(/#node-a5$/);
 }
 const editor=page.locator('#node-a1');await editor.locator('summary').click();
 await editor.getByLabel('Artikkelens arbeidstittel',{exact:true}).fill('Første dokumenterte forslag');
 await editor.getByLabel('Hva skal artikkelen tilføre?',{exact:true}).fill('Avklarer hva som er foreslått og hva som ennå ikke er vedtatt.');
 await editor.getByRole('button',{name:'Oppdater artikkelen'}).click();await expect(page.locator('#node-a1 h4')).toHaveText('Første dokumenterte forslag');
 await page.getByRole('button',{name:'Lagre i denne nettleseren'}).click();await expect(page.locator('#plan-message')).toContainText('lagret');
 const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'Eksporter saksplan'}).click();const download=await downloadPromise;
 expect(download.suggestedFilename()).toBe('journalistlinje-saksplan.json');
 await page.reload();await expect(page.locator('#plan-fields')).toBeEnabled();await expect(page.locator('#plan-output')).toBeEmpty();
 await page.getByRole('button',{name:'Hent sist lagrede plan'}).click();await expect(page.locator('#node-a1 h4')).toHaveText('Første dokumenterte forslag');
 await page.getByLabel('Kontrolldato (valgfritt)').fill('2026-12-31');await page.getByLabel('Hva skal undersøkes neste gang?').fill('Kontroller om forslaget blir behandlet.');
 await page.getByRole('button',{name:'Oppdater oppfølgingsplanen'}).click();await page.getByRole('button',{name:'Lagre i denne nettleseren'}).click();
 const raw=await page.evaluate(()=>localStorage.getItem('aha.journalistlinje.case-plan.v1'));
 await page.locator('#import-plan').setInputFiles({name:'plan.json',mimeType:'application/json',buffer:Buffer.from(raw)});
 await expect(page.locator('#plan-message')).toHaveText('Saksplanen er åpnet.');
 await expect(page.getByLabel('Kontrolldato (valgfritt)')).toHaveValue('2026-12-31');
 expect(errors).toEqual([]);
});
test('sirkler og ugyldige importer avvises uten å ødelegge arbeidsplanen',async({page})=>{
 await page.goto('/journalistlinje.html');await expect(page.locator('#plan-fields')).toBeEnabled();await page.getByRole('button',{name:'Lag nytt tre fra malen'}).click();
 const first=page.locator('#node-a1');await first.locator('summary').click();await first.locator('select').selectOption(['a5']);await first.getByRole('button',{name:'Oppdater artikkelen'}).click();
 await expect(page.locator('#plan-message')).toContainText('sirkel');await expect(page.locator('#plan-output svg a')).toHaveCount(5);
 await page.locator('#import-plan').setInputFiles({name:'feil.json',mimeType:'application/json',buffer:Buffer.from('{"schema":"annet"}')});
 await expect(page.locator('#plan-message')).toContainText('Ugyldig saksplan');await expect(page.locator('#plan-output svg a')).toHaveCount(5);
});
test('importert tekst kan ikke kjøre HTML eller skript',async({page})=>{
 await page.goto('/journalistlinje.html');await expect(page.locator('#plan-fields')).toBeEnabled();await page.getByRole('button',{name:'Lag nytt tre fra malen'}).click();await page.getByRole('button',{name:'Lagre i denne nettleseren'}).click();
 const raw=await page.evaluate(()=>JSON.parse(localStorage.getItem('aha.journalistlinje.case-plan.v1')));raw.title='<img src=x onerror="window.injected=true">';
 await page.locator('#import-plan').setInputFiles({name:'tekst.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(raw))});
 await expect(page.locator('#plan-output>h3').first()).toHaveText(raw.title);await expect(page.locator('#plan-output img')).toHaveCount(0);expect(await page.evaluate(()=>window.injected)).toBeUndefined();
});

test('underfelt kan finnes, velges og beholdes i lagret saksplan',async({page})=>{
 await page.goto('/journalistlinje.html');await expect(page.locator('#plan-fields')).toBeEnabled();
 await page.getByLabel('Finn et saksfelt eller tema').fill('leiemarked');
 const card=page.locator('#fields .card').filter({hasText:'Bolig og eiendom'});
 await expect(card).toHaveCount(1);await card.locator('summary').click();
 await card.getByRole('button',{name:'Planlegg sak: Leiemarked og husleie',exact:true}).click();
 await expect(page.locator('#plan-type')).toHaveValue('trend');
 await expect(page.locator('#plan-title')).toHaveValue('Leiemarked og husleie');
 await page.getByRole('button',{name:'Lag nytt tre fra malen'}).click();
 await expect(page.locator('#plan-output')).toContainText('Underfelt: Leiemarked og husleie');
 await page.getByRole('button',{name:'Lagre i denne nettleseren'}).click();
 await page.reload();await expect(page.locator('#plan-fields')).toBeEnabled();
 await page.getByRole('button',{name:'Hent sist lagrede plan'}).click();
 await expect(page.locator('#plan-output')).toContainText('Underfelt: Leiemarked og husleie');
 await page.locator('#plan-type').selectOption('valg');
 await page.getByRole('button',{name:'Lag nytt tre fra malen'}).click();
 await expect(page.locator('#plan-output')).not.toContainText('Underfelt:');
});
