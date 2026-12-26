const {test}=require('@playwright/test');
const exercise=require('./fixtures/aha-notebook-historygo-context-scenario.cjs');
test('one-time public History Go context requires explicit owner and destination; never transfers private content',async({page})=>{await exercise(page);});
