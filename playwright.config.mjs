import {defineConfig} from '@playwright/test';
export default defineConfig({
 testDir:'e2e',timeout:90000,expect:{timeout:6000},workers:3,retries:0,
 reporter:'list',use:{actionTimeout:7000,locale:'ru-RU',baseURL:'http://127.0.0.1:4278',reducedMotion:'reduce',screenshot:'only-on-failure'},
 webServer:{command:'node scripts/serve.mjs --port 4278',url:'http://127.0.0.1:4278',reuseExistingServer:false},
 projects:['chromium','firefox','webkit'].map(browserName=>({name:browserName,use:{browserName}}))
});
