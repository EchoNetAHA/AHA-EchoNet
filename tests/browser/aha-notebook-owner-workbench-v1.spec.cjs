const {test}=require('@playwright/test');
const exercise=require('./fixtures/aha-notebook-owner-session-scenario.cjs');
test('actual owner-bound editor safely edits, imports, reconciles conflicts and clears across accounts',async({page})=>{
 await exercise(page);
});
