const {test}=require('@playwright/test');
const exercise=require('./fixtures/aha-notebook-owner-versions-scenario.cjs');
test('private owner version restore uses one CAS revision and clears previews on account change',async({page})=>{await exercise(page);});
