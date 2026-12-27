const {test}=require('@playwright/test');
const exerciseOrganization=require('./fixtures/aha-notebook-organization-scenario.cjs');
const exerciseOwnerOrganization=require('./fixtures/aha-notebook-owner-organization-scenario.cjs');
test('rename and move notebook folders without changing documents or history',async({page})=>{await exerciseOrganization(page);});
test('folder organization saves one verified owner revision and clears on account switch',async({page})=>{await exerciseOwnerOrganization(page);});
