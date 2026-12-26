const {test}=require('@playwright/test');
const exercisePrint=require('./fixtures/aha-notebook-print-scenario.cjs');
const exerciseOwnerPrint=require('./fixtures/aha-notebook-owner-print-scenario.cjs');
test('print only the current document and never search or history preview',async({page})=>{await exercisePrint(page);});
test('print excludes owner controls and legacy preview and clears old account title',async({page})=>{await exerciseOwnerPrint(page);});
