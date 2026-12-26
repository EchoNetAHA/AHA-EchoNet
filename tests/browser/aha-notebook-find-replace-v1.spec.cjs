const {test}=require('@playwright/test');
const exercise=require('./fixtures/aha-notebook-find-replace-scenario.cjs');
test('document find/replace is explicit, revision-safe, format-preserving and undoable',async({page})=>{await exercise(page)});
