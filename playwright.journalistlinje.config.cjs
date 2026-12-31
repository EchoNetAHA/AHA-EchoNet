const {defineConfig,devices}=require('@playwright/test');
module.exports=defineConfig({
 testDir:'tests/browser',testMatch:'aha-journalistlinje.spec.cjs',timeout:90000,expect:{timeout:15000},workers:1,retries:0,reporter:'line',
 use:{baseURL:'http://127.0.0.1:4177',trace:'retain-on-failure',screenshot:'only-on-failure'},
 projects:[{name:'chromium',use:{...devices['Desktop Chrome']}},{name:'webkit',use:{...devices['Desktop Safari']}}],
 webServer:{command:'node scripts/serve-static-for-tests.mjs',url:'http://127.0.0.1:4177/journalistlinje.html',reuseExistingServer:true,timeout:30000}
});
