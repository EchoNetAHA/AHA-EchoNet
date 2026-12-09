import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {scanFysenCheckout} from './bildefabrikken-fysen-inventory.mjs';
const [,,root]=process.argv;
if(!root)throw Error('Trusted pinned Fysen checkout required');
const snapshot=JSON.parse(await readFile(new URL('../data/bildefabrikken/fysen.json',import.meta.url),'utf8'));
const native=scanFysenCheckout(root,{revision:snapshot.revision});
for(const field of ['project','revision','counts','rows','existing','reviewQueue','candidates','productionEnabled','minimumMasterPixels']){
 assert.deepEqual(snapshot[field],native[field],field+' differs from native Fysen report');
}
console.log(JSON.stringify({verified:true,revision:native.revision,counts:native.counts,reviewNew:native.reviewQueue.length}));
