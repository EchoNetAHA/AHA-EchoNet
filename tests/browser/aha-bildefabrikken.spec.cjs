const {test,expect}=require('@playwright/test');
const {mkdtemp,rm}=require('node:fs/promises');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {randomBytes}=require('node:crypto');

test('Bildefabrikken: actual private server controls, reconnect and stop',async({page})=>{
 const {createBildefabrikkenSimulation}=await import('../../server/ahaBildefabrikkenSimulation.mjs');
 const directory=await mkdtemp(join(tmpdir(),'aha-bf-browser-'));
 const token=randomBytes(32).toString('hex');
 let service;
 try{
  service=await createBildefabrikkenSimulation({directory,operatorToken:token,stepMs:1000,servePanel:true});
  await new Promise((ok,fail)=>{service.server.once('error',fail);service.server.listen(0,'127.0.0.1',ok);});
  const url='http://127.0.0.1:'+service.server.address().port+'/bildefabrikken.html';
  await page.goto(url);
  const panel=page.locator('#bf-sim-panel');
  await expect(panel).toBeVisible();
  await expect(page.locator('#bf-review')).toHaveText('197');
  await expect(page.locator('#bf-held')).toHaveText('104');
  await expect(page.locator('#bf-package')).toHaveText('100');
  await page.locator('#bf-package-select').selectOption('2');
  await expect(page.locator('#bf-package')).toHaveText('97');
  await expect(page.locator('#bf-queue .bf-row')).toHaveCount(97);
  await expect(page.locator('#bf-package-status')).toContainText('Pakke 2 av 2');
  await page.locator('#bf-count').fill('10');
  await expect(page.locator('#bf-package')).toHaveText('10');
  await page.locator('#bf-project').selectOption('historygo');
  await expect(page.locator('#bf-import-status')).toContainText('ikke tilgjengelig');
  await expect(page.locator('#bf-review')).toHaveText('—');
  await page.locator('#bf-project').selectOption('fysen');
  await expect(page.locator('#bf-review')).toHaveText('197');
  await expect(page.locator('#bf-prepare')).toBeEnabled();
  await page.locator('#bf-prepare').click();
  await expect(page.locator('#bf-handoff')).toBeVisible();
  await expect(page.locator('#bf-prompt')).toHaveValue(/ChatGPT-kvote/);
  await expect(page.locator('#bf-prompt')).toHaveValue(/opptil 3 separate bilder/);
  await expect(page.locator('#bf-budget')).toHaveCount(0);
  await page.locator('#bf-batch').selectOption('2');
  await expect(page.locator('#bf-handoff')).toBeHidden();
  await page.locator('#bf-prepare').click();
  await expect(page.locator('#bf-prompt')).toHaveValue(/opptil 2 separate bilder/);
  await expect(page.locator('#bf-sim-start')).toBeDisabled();
  async function connect(){
   await page.locator('#bf-sim-token').fill(token);
   await page.locator('#bf-sim-connect').click();
   await expect(page.locator('#bf-sim-status')).toHaveText('Køstatus hentet fra serveren.');
   await expect(page.locator('#bf-sim-token')).toHaveValue('');
  }
  await connect();
  await page.locator('#bf-sim-count').fill('3');
  await page.locator('#bf-sim-start').click();
  await expect(page.locator('#bf-sim-job')).toContainText('Prøveøkt ');
  await page.reload();
  await connect();
  await expect(page.locator('#bf-sim-ready')).toHaveText('3',{timeout:15000});
  await expect(page.locator('#bf-sim-start')).toBeEnabled();
  await page.locator('#bf-sim-count').fill('20');
  await page.locator('#bf-sim-start').click();
  await expect(page.locator('#bf-sim-stop')).toBeEnabled();
  await page.locator('#bf-sim-stop').click();
  await expect(page.locator('#bf-sim-job')).toContainText('Stoppet');
  await expect(page.locator('#bf-sim-queued')).toHaveText('0');
  await expect(page.locator('#bf-sim-cancelled')).not.toHaveText('0');
  await expect(page.locator('#bf-prepare')).toBeEnabled();
  await expect(page.locator('#bf-provider')).toHaveCount(0);
 }finally{await service?.close();await rm(directory,{recursive:true,force:true});}
});
