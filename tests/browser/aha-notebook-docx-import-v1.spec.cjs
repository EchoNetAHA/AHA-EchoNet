const {test}=require('@playwright/test');
const exercise=require('./fixtures/aha-docx-import-scenario.cjs');
test('native compressed Word file import previews explicitly, preserves original, rejects invalid file and exports the new document',async({page})=>{await exercise(page);});
