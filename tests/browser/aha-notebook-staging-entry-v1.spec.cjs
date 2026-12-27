const {test}=require('@playwright/test');
const exercise=require('./fixtures/aha-notebook-staging-entry-scenario.cjs');
test('staging-only auth bootstrap clears cache on direct Supabase account change and rejects production config drift',async({page})=>{await exercise(page);});
