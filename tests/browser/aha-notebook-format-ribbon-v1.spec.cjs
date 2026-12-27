const {test}=require('@playwright/test');
const exercise=require('./fixtures/aha-notebook-format-ribbon-scenario.cjs');
test('document typography controls persist exact selected styles and alignment with undo',async({page})=>{await exercise(page);});
