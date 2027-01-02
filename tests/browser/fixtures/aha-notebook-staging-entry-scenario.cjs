const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const origin='https://aha-preview.aha-echonet-preview.pages.dev',root=path.resolve(__dirname,'../../..');
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json'};
module.exports=async function exerciseStaging(page,_base='',capture=null){
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));
 // Real browser, virtual exact staging origin. All requests intercepted; no
 // network access to the actual stage or to any Supabase project.
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url());
  if(u.origin!==origin){external.push(u.origin);return route.abort();}
  const f=path.resolve(root,'.'+u.pathname);if(!f.startsWith(root+path.sep))return route.abort();
  try{
   let body=await fs.readFile(f);if(u.pathname==='/notes-workbench.html'){
    const html=body.toString(),patched=html.replace(/<script type="module" src="js\/ahaNotebook(?:Synthetic)?Workbench\.mjs"><\/script>/,'<script type="module" src="tests/browser/fixtures/aha-notebook-staging-entry-fixture.mjs"></script>');
    assert.notEqual(html,patched);body=Buffer.from(patched);
   }
   return route.fulfill({status:200,contentType:types[path.extname(f)]||'application/octet-stream',body});
  }catch{return route.fulfill({status:404,body:'not found'});}
 });
 await page.goto(origin+'/notes-workbench.html#hgNote=1&kind=place&id=criciuma_casa_da_cultura');
 await page.getByText('Privat eierøkt',{exact:true}).waitFor({timeout:8000});
 assert.equal(await page.evaluate(()=>window.fixture.subscriptions),1);assert.equal(await page.evaluate(()=>location.hash),'');
 await page.locator('#historyGoContextPreview').waitFor();assert.equal(await page.evaluate(()=>window.fixture.writes),0);
 await page.locator('#newBook').click();await page.locator('#bookName').fill('Stagingbok A');await page.locator('#bookForm button[type=submit]').click();
 await page.waitForFunction(()=>window.fixture.state?.workspace.notebooks.length===1);
 await page.locator('#historyGoContextCreate').click();await page.waitForFunction(()=>window.fixture.state?.workspace.documents.length===1);
 await page.locator('#documentTitle').fill('Stagingnotat A');await page.locator('#documentBody').click();await page.keyboard.insertText('Syntetisk A tekst');
 await page.waitForFunction(()=>window.fixture.state.workspace.documents[0].text.trimEnd()==='Syntetisk A tekst');
 const snap=await page.evaluate(()=>({doc:window.fixture.state.workspace.documents[0],legacy:window.fixture.legacy,writes:window.fixture.writes}));
 assert.equal(snap.doc.ownerId,await page.evaluate(()=>window.fixture.A));assert.equal(snap.doc.provenance.placeId,'criciuma_casa_da_cultura');
 await page.getByText('Lagret i privat eierøkt',{exact:true}).waitFor();
 if(capture)await capture('staging-owner');
 const before=await page.evaluate(()=>window.fixture.calls);await page.evaluate(()=>window.fixture.refresh());
 assert.equal(await page.evaluate(()=>window.fixture.calls),before);assert.equal(await page.locator('#documentTitle').inputValue(),'Stagingnotat A');
 // Direct auth event, without AHA global event, must destroy old DOM immediately.
 await page.evaluate(()=>window.fixture.switchDirectToB());
 assert.equal(await page.evaluate(()=>window.fixture.subscriptions),0);assert.equal(await page.evaluate(()=>window.fixture.closed),true);
 assert.equal(await page.locator('#documentBody').textContent(),'');assert.equal(await page.locator('#documentTitle').inputValue(),'');
 assert.equal(await page.locator('#historyGoContextPreview').isHidden(),true);assert.equal(await page.evaluate(()=>window.fixture.state),null);
 assert.deepEqual(await page.evaluate(()=>window.fixture.stateA.workspace.documents[0]),snap.doc);
 await page.evaluate(()=>window.fixture.start());await page.getByText('Privat eierøkt',{exact:true}).waitFor();
 assert.equal(await page.locator('#historyGoContextPreview').isHidden(),true);assert.equal(await page.evaluate(()=>window.fixture.subscriptions),1);
 await page.locator('#newBook').click();await page.locator('#bookName').fill('Stagingbok B');await page.locator('#bookForm button[type=submit]').click();
 await page.waitForFunction(()=>window.fixture.state?.workspace.notebooks.length===1);
 const bWrites=await page.evaluate(()=>window.fixture.writes);
 await page.evaluate(()=>window.fixture.drift());
 await page.locator('#newDocument').click();await page.waitForFunction(()=>window.fixture.closed===true);
 assert.equal(await page.evaluate(()=>window.fixture.writes),bWrites);assert.equal(await page.evaluate(()=>window.fixture.state.workspace.documents.length),0);
 assert.equal(await page.evaluate(()=>window.fixture.subscriptions),0);assert.equal(await page.locator('#documentBody').textContent(),'');
 assert.deepEqual(await page.evaluate(()=>window.fixture.legacy),snap.legacy);
 assert.deepEqual(external,[]);assert.deepEqual(errors,[]);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
};
