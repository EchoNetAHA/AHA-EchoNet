const assert=require('node:assert/strict');
module.exports=async function exerciseOwnerOrganization(page,base=''){
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/notes-workbench.html',async route=>{
  const res=await route.fetch(),html=await res.text();const replaced=html.replace(/<script type="module" src="js\/ahaNotebook(?:Synthetic)?Workbench\.mjs"><\/script>/,'<script type="module" src="tests/browser/fixtures/aha-notebook-owner-session-fixture.mjs"></script>');
  assert.notEqual(replaced,html);await route.fulfill({response:res,body:replaced});
 });
 await page.goto(base+'/notes-workbench.html');await page.getByText('Privat eierøkt',{exact:true}).waitFor();
 assert.equal(await page.locator('#organizeSelection').isDisabled(),true);
 async function add(selector,input,name,form){await page.locator(selector).click();await page.locator(input).fill(name);await page.locator(form+' button[type=submit]').click();await page.getByText('Lagret i privat eierøkt',{exact:true}).waitFor();}
 await add('#newBook','#bookName','Privat bok A','#bookForm');
 await add('#newFolder','#folderName','Mappe A','#folderForm');
 await page.locator('#newDocument').click();await page.locator('#documentTitle').fill('Mitt A-notat');await page.locator('#documentBody').click();await page.keyboard.insertText('Privat tekst A');await page.waitForFunction(()=>window.fixture.state?.workspace.documents.some(d=>d.title==='Mitt A-notat'&&d.text.trimEnd()==='Privat tekst A'));await page.getByText('Lagret i privat eierøkt',{exact:true}).waitFor();
 const before=await page.evaluate(()=>window.fixture.state),writes=await page.evaluate(()=>window.fixture.writes);
 await page.locator('#organizeSelection').click();await page.locator('#organizationName').fill('A ny mappe');await page.locator('#organizationRename').click();
 await page.waitForFunction(()=>window.fixture.state.workspace.folders[0].title==='A ny mappe');await page.getByText('Lagret i privat eierøkt',{exact:true}).waitFor();
 const after=await page.evaluate(()=>window.fixture.state);assert.equal(after.revision,before.revision+1);assert.equal(await page.evaluate(()=>window.fixture.writes),writes+1);assert.deepEqual(after.workspace.documents,before.workspace.documents);assert.deepEqual(after.workspace.history,before.workspace.history);
 await page.locator('#organizeSelection').click();await page.locator('#organizationName').fill('Ikke delt A');await page.evaluate(()=>window.fixture.switchToB());
 await page.getByText('Kontoen ble endret. Åpne notatboken på nytt.',{exact:true}).waitFor();assert.equal(await page.locator('#organizationPanel').isHidden(),true);assert.equal(await page.locator('#organizationName').inputValue(),'');assert.equal(await page.locator('#organizationParent option').count(),0);assert.equal(await page.locator('#organizationCurrent').textContent(),'');
 await page.evaluate(()=>window.fixture.start());await page.getByText('Privat eierøkt',{exact:true}).waitFor();assert.equal(await page.locator('#organizeSelection').isDisabled(),true);assert.equal(await page.evaluate(()=>window.fixture.state),null);assert.equal(await page.evaluate(()=>window.fixture.writes),writes+1);assert.deepEqual(errors,[]);
};
