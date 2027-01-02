const assert=require('node:assert/strict');
module.exports=async function exerciseFormatting(page,base='',capture=null){
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/notes-workbench.html');
 await page.locator('#documentTitle').waitFor();const root=page.locator('#documentBody');
 assert.equal(await page.locator('#ribbonFontSize').count(),1,'font size control is missing');
 await page.evaluate(()=>{const body=document.getElementById('documentBody');const p=document.createElement('p');p.innerHTML='En <a href="https://example.org/"><strong><span data-note-font-size="14" style="font-size:14pt">merket</span></strong></a> tekst';body.replaceChildren(p);body.dispatchEvent(new InputEvent('input',{bubbles:true}));});
 await page.getByText('Lagret i utviklingsprøven',{exact:true}).waitFor();
 const snap=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('aha_notebook_synthetic_preview_v1')).documents[0]);
 const before=await snap();assert.equal(before.text,'En merket tekst');
 async function select(start,end){
  await page.evaluate(({start,end})=>{const body=document.getElementById('documentBody');body.focus();const walker=document.createTreeWalker(body,NodeFilter.SHOW_TEXT);let n,offset=0,first,last,fs,ls;while(n=walker.nextNode()){const len=n.nodeValue.length;if(first==null&&start<offset+len){first=n;fs=start-offset}if(end<=offset+len){last=n;ls=end-offset;break}offset+=len}if(!first||!last)throw Error('selection fixture');const r=document.createRange();r.setStart(first,fs);r.setEnd(last,ls);const s=getSelection();s.removeAllRanges();s.addRange(r);},{start,end});
 }
 await select(0,9);
 await page.locator('#ribbonFontSize').selectOption('24');await page.locator('#applyFontSize').click();
 await page.getByText('Lagret i utviklingsprøven',{exact:true}).waitFor();
 let d=await snap();assert.equal(d.text,before.text);
 const marked=d.blocks[0].runs.find(r=>r.text==='merket');assert.deepEqual(marked,{text:'merket',marks:['bold'],href:'https://example.org/',fontSize:24});
 assert.equal(d.blocks[0].runs.find(r=>r.text==='En ').fontSize,24);assert.equal(d.blocks[0].runs.find(r=>r.text===' tekst').fontSize,undefined);
 await select(3,9);await page.locator('#ribbonTextColor').fill('#e9c66b');await page.locator('#applyTextColor').click();
 await page.getByText('Lagret i utviklingsprøven',{exact:true}).waitFor();
 d=await snap();assert.deepEqual(d.blocks[0].runs.find(r=>r.text==='merket'),{...marked,color:'#E9C66B'});assert.equal(d.blocks[0].runs.find(r=>r.text==='En ').color,undefined);
 await select(3,9);await page.locator('[data-align="center"]').click();await page.getByText('Lagret i utviklingsprøven',{exact:true}).waitFor();
 d=await snap();assert.equal(d.blocks[0].align,'center');
 await page.locator('[data-block="h2"]').click();await page.getByText('Lagret i utviklingsprøven',{exact:true}).waitFor();
 d=await snap();assert.equal(d.blocks[0].type,'heading');assert.equal(d.blocks[0].align,'center');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);if(capture)await capture('typography');
 const html=await root.innerHTML();assert.ok(html.includes('note-color="#E9C66B"'));assert.ok(html.includes('note-font-size="24"'));
 const docx=await page.evaluate(async()=>{const {exportNotebookDocx}=await import('/js/ahaNotebookDocx.mjs');const {importNotebookDocx}=await import('/js/ahaNotebookDocxImport.mjs');const workspace=JSON.parse(localStorage.getItem('aha_notebook_synthetic_preview_v1'));const bytes=exportNotebookDocx(workspace,{ownerId:workspace.ownerId,id:workspace.documents[0].id});return importNotebookDocx(bytes);});assert.deepEqual(docx.blocks,d.blocks);
 // Exact outside/invalid/cross-block selection refusal, no DOM or canonical data mutation.
 const refusal=await page.evaluate(async()=>{const {formatTextStyle,setParagraphAlignment}=await import('/js/ahaNotebookDom.mjs');const target=document.createElement('div');document.body.append(target);target.innerHTML='<p>First</p><p>Second</p>';const s=getSelection(),r=document.createRange();r.setStart(target.firstChild.firstChild,0);r.setEnd(target.lastChild.firstChild,2);s.removeAllRanges();s.addRange(r);const start=target.innerHTML;const cross=formatTextStyle(target,'fontSize',24,s);const crossAlign=setParagraphAlignment(target,'right',s);r.setEnd(target.firstChild.firstChild,2);s.removeAllRanges();s.addRange(r);let invalid=false;try{formatTextStyle(target,'fontSize',100,s)}catch(e){invalid=e.message==='invalid_font_size'};const remains=start===target.innerHTML;target.remove();return {cross,crossAlign,invalid,remains};});
 assert.deepEqual(refusal,{cross:false,crossAlign:false,invalid:true,remains:true});
 await page.locator('#undo').click();d=await snap();assert.equal(d.blocks[0].type,'paragraph');assert.equal(d.blocks[0].align,'center');
 await page.locator('#trashDocument').click();assert.equal(await page.locator('#documentEditor').isHidden(),true);await page.locator('#trashView').click();await page.locator('#documentsList button').first().click();assert.equal(await page.locator('#ribbonFontSize').isDisabled(),true);assert.equal(await page.locator('#ribbonTextColor').isDisabled(),true);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);assert.deepEqual(errors,[]);
};
