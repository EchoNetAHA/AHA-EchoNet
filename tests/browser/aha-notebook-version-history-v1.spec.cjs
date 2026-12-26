const {test}=require('@playwright/test');
const exercise=require('./fixtures/aha-notebook-version-history-scenario.cjs');
test('version preview is read-only and explicit content restore creates a new revision and remains undoable',async({page})=>{await exercise(page);});
