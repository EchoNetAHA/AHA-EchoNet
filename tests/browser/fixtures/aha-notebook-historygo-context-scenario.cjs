const assert=require('node:assert/strict');
module.exports=async function exerciseContext(page,base='',capture=null){
 const errors=[];page.on('pageerror',err=>errors.push(err.message));
 const link='#hgNote=1&kind=person&id=example_person&place=criciuma_casa_da_cultura';
 // The ordinary synthetic preview must never accept a context URL itself.
 await page.goto(base+'/notes-workbench.html'+link);
 await page.locator('#documentTitle').waitFor();
 assert.equal(await page.locator('#historyGoContextPreview').isHidden().catch(()=>true),true);
 assert.equal(await page.evaluate(()=>localStorage.getItem('aha_notebook_synthetic_preview_v1')),null);
 await page.route('**/notes-workbench.html',async route=>{
  const res=await route.fetch(),html=await res.text();
  const patched=html.replace(/<script type="module" src="js\/ahaNotebook(?:Synthetic)?Workbench\.mjs"><\/script>/,'<script type="module" src="tests/browser/fixtures/aha-notebook-owner-session-fixture.mjs"></script>');
  assert.notEqual(patched,html);await route.fulfill({response:res,body:patched});
 });
 // Reload because the current path is the same with only a changed hash.
 await page.reload();
 const panel=page.locator('#historyGoContextPreview');
 await panel.waitFor({timeout:6000});
 assert.equal(await page.evaluate(()=>location.hash),'');
 assert.match(await panel.innerText(),/Person.*example_person/s);
 assert.equal(await page.locator('#historyGoContextCreate').isDisabled(),true);
 assert.equal(await page.evaluate(()=>window.fixture.state),null);assert.equal(await page.evaluate(()=>window.fixture.writes),0);
 await page.locator('#historyGoContextCancel').click();assert.equal(await panel.isHidden(),true);
 assert.equal(await page.evaluate(()=>window.fixture.writes),0);
 // A new explicit link can be opened, but simply opening is not a save.
 await page.goto(base+'/notes-workbench.html'+link);await page.reload();await panel.waitFor();
 assert.equal(await page.evaluate(()=>window.fixture.state),null);
 await page.locator('#newBook').click();await page.locator('#bookName').fill('Min History Go-bok');await page.locator('#bookForm button[type=submit]').click();
 await page.waitForFunction(()=>window.fixture.state?.workspace.notebooks.length===1);
 await page.locator('#newFolder').click();await page.locator('#folderName').fill('Mine personer');await page.locator('#folderForm button[type=submit]').click();
 await page.waitForFunction(()=>window.fixture.state?.workspace.folders.length===1);
 assert.match(await page.locator('#historyGoContextDestination').textContent(),/Min History Go-bok \/ Mine personer/);
 assert.equal(await page.locator('#historyGoContextCreate').isEnabled(),true);
 await page.locator('#historyGoContextTitle').fill('Mitt personnotat');
 const prior=await page.evaluate(()=>({writes:window.fixture.writes,workspace:window.fixture.state.workspace,legacy:window.fixture.legacy}));
 assert.equal(prior.workspace.documents.length,0);
 if(capture)await capture('context-preview');
 await page.locator('#historyGoContextCreate').click();
 await page.waitForFunction(()=>window.fixture.state.workspace.documents.length===1);
 assert.equal(await panel.isHidden(),true);
 const created=await page.evaluate(()=>({writes:window.fixture.writes,workspace:window.fixture.state.workspace,legacy:window.fixture.legacy}));
 const doc=created.workspace.documents[0];
 assert.equal(created.writes,prior.writes+1);assert.equal(doc.title,'Mitt personnotat');assert.equal(doc.text,'');assert.equal(doc.visibility,'private');
 assert.equal(doc.folderId,created.workspace.folders[0].id);assert.equal(doc.ownerId,'synthetic-owner-A');
 assert.deepEqual(doc.provenance,{source:'historygo',origin:'public_context_v1',contextKind:'person',contextId:'example_person',personId:'example_person',placeId:'criciuma_casa_da_cultura'});
 assert.deepEqual(created.legacy,prior.legacy);
 assert.match(await page.locator('#documentContext').textContent(),/History Go.*Person: example_person/);
 const body=page.locator('#documentBody');await body.click();await page.keyboard.insertText('Min private syntetiske tanke');
 await page.waitForFunction(()=>window.fixture.state.workspace.documents[0].text.trimEnd()==='Min private syntetiske tanke');
 assert.deepEqual(await page.evaluate(()=>window.fixture.state.workspace.documents[0].provenance),doc.provenance);
 assert.equal(await page.evaluate(()=>location.hash),'');
 // A separate pending link must not be handed to a different owner.
 await page.goto(base+'/notes-workbench.html#hgNote=1&kind=knowledge&id=ku_123&place=criciuma_rio_criciuma');await page.reload();await panel.waitFor();
 await page.locator('#historyGoContextTitle').fill('A sitt ulagrede navn');
 await page.evaluate(()=>window.fixture.switchToB());
 assert.equal(await panel.isHidden(),true);assert.equal(await page.locator('#historyGoContextTitle').inputValue(),'');assert.equal(await page.locator('#historyGoContextSubject').textContent(),'');
 await page.getByText('Kontoen ble endret. Åpne notatboken på nytt.',{exact:true}).waitFor();
 await page.evaluate(()=>window.fixture.start());await page.getByText('Privat eierøkt',{exact:true}).waitFor();
 assert.equal(await panel.isHidden(),true);assert.equal(await page.evaluate(()=>window.fixture.state),null);
 assert.equal(await page.evaluate(()=>location.hash),'');assert.deepEqual(errors,[]);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
};
