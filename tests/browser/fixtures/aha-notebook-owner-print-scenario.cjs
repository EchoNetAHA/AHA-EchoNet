const assert=require('node:assert/strict');
module.exports=async function exerciseOwnerPrint(page,base='',capture=null){
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/notes-workbench.html',async route=>{
  const res=await route.fetch(),html=await res.text();const replaced=html.replace(/<script type="module" src="js\/ahaNotebook(?:Synthetic)?Workbench\.mjs"><\/script>/,'<script type="module" src="tests/browser/fixtures/aha-notebook-owner-session-fixture.mjs"></script>');
  assert.notEqual(replaced,html);await route.fulfill({response:res,body:replaced});
 });
 await page.goto(base+'/notes-workbench.html');await page.getByText('Privat eierøkt',{exact:true}).waitFor();
 await page.locator('#newBook').click();await page.locator('#bookName').fill('PRIVATE_BOOK_MARKER');await page.locator('#bookForm button[type=submit]').click();
 await page.locator('#newDocument').click();await page.locator('#documentTitle').fill('OWNER_TITLE_ONLY_MARKER');await page.locator('#documentBody').fill('OWNER_BODY_ONLY_MARKER');await page.waitForFunction(()=>window.fixture.state?.workspace.documents.some(d=>d.title==='OWNER_TITLE_ONLY_MARKER'&&d.text.trimEnd()==='OWNER_BODY_ONLY_MARKER'));
 await page.getByText('Lagret i privat eierøkt',{exact:true}).waitFor();
 await page.locator('#ownerLegacyPreview').click();await page.getByLabel('Legacy A',{exact:true}).waitFor();
 assert.equal(await page.locator('#ownerControls').isVisible(),true);
 const before=await page.evaluate(()=>({state:window.fixture.state,writes:window.fixture.writes}));
 await page.emulateMedia({media:'print'});if(capture)await capture('owner-print');
 assert.equal(await page.locator('#ownerControls').isHidden(),true,'legacy/owner panel must not print');
 assert.equal(await page.locator('#documentTitle').isHidden(),true);assert.equal(await page.locator('#printTitle').textContent(),'OWNER_TITLE_ONLY_MARKER');assert.equal(await page.locator('#printTitle').isVisible(),true);
 assert.match(await page.locator('#documentBody').innerText(),/OWNER_BODY_ONLY_MARKER/);
 assert.deepEqual(await page.evaluate(()=>({state:window.fixture.state,writes:window.fixture.writes})),before);
 await page.emulateMedia({media:'screen'});assert.equal(await page.locator('#ownerControls').isVisible(),true);assert.equal(await page.locator('#printTitle').isHidden(),true);
 await page.evaluate(()=>window.fixture.switchToB());await page.getByText('Kontoen ble endret. Åpne notatboken på nytt.',{exact:true}).waitFor();
 assert.equal(await page.locator('#printTitle').textContent(),'');assert.equal(await page.locator('#documentBody').textContent(),'');
 await page.emulateMedia({media:'print'});assert.equal(await page.locator('#documentEditor').isHidden(),true);assert.equal(await page.locator('#printTitle').isHidden(),true);
 assert.deepEqual(errors,[]);
};
