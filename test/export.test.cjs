const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync,existsSync}=require('node:fs');
const {createHash}=require('node:crypto');
const path=require('node:path');
const source=require('../design-source.json');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
for(const [key,entry] of Object.entries(source.screens))test(key+' preserves the traceable Stitch export and resolves all assets',()=>{
 assert.equal(hash(readFileSync(entry.source)),entry.sha256);
 const file='public/screens/'+key+'.html',bytes=readFileSync(file),html=bytes.toString('utf8');
 assert.equal(hash(bytes),entry.publishedSha256);
 assert.doesNotMatch(html,/cdn.tailwindcss.com|M10 20 C10 14\.477/);
 for(const match of html.matchAll(/(?:src|href)="([^"#]+)"/g)){
  const ref=match[1];if(/^(https?:|tel:)/.test(ref))continue;
  assert.ok(existsSync(path.resolve(path.dirname(file),ref.split('?')[0])),key+' missing '+ref);
 }
 if(/^(home|route|menu)-/.test(key))assert.match(html,/data-brand-logo="concept-01"/);
 if(key.endsWith('-dark'))assert.match(html,/logo-on-dark.svg/);
});
test('all 17 current screens use concept 01 and reusable overlay components',()=>{
 assert.equal(Object.keys(source.screens).length,17);
 const components=JSON.parse(readFileSync('public/assets/components.json','utf8'));
 for(const key of ['phoneLight','phoneDark','telegramLight','telegramDark','successLight','successDark','networkErrorLight','networkErrorDark'])assert.ok(components[key]);
 assert.equal(existsSync('public/app.js'),false);
 assert.equal(existsSync('public/core.js'),false);
 for(const name of ['logo-on-light.svg','logo-on-dark.svg','favicon.svg']){
  const svg=readFileSync('public/assets/brand/'+name,'utf8');
  assert.match(svg,/M9 19 L16 45 L23\.5 26/);assert.doesNotMatch(svg,/M10 20 C10 14\.477/);
 }
 for(const key of ['themeLight','themeDark','contactLight','contactDark','documentsLight','documentsDark','reviewLight','reviewDark','faqLight','faqDark'])assert.ok(components[key]);
});
test('viewport and theme select every real page, rejecting unknown paths',async()=>{
 const {screenName}=await import('../public/assets/model.mjs');
 for(const page of ['home','route'])for(const theme of ['light','dark'])for(const mobile of [true,false])assert.ok(source.screens[screenName(page,mobile,theme)]);
 assert.equal(screenName('../private',true,'evil'),'home-mobile-light');
 assert.equal(screenName('menu',false,'dark'),'menu-dark');
});
test('trip validation catches empty and identical cities, and accepts a route without hidden date requirements',async()=>{
 const {validateTrip}=await import('../public/assets/model.mjs');
 assert.equal(validateTrip({}).field,'from');
 assert.equal(validateTrip({from:'Ростов',to:' РОСТОВ '}).field,'to');
 assert.equal(validateTrip({from:'Ростов',to:'Донецк'}).field,'date');
 assert.equal(validateTrip({from:'Ростов',to:'Донецк',soon:true}),null);
 assert.equal(validateTrip({from:'Ростов',to:'Донецк'},{hasDate:false}),null);
 assert.equal(validateTrip({from:'Ростов',to:'Донецк',date:'2026-12-19'},{today:'2026-12-20'}).field,'date');
 assert.equal(validateTrip({from:'Ростов',to:'Донецк',date:'2026-12-21'},{today:'2026-12-20'}),null);
});
test('a single valid contact is sufficient, invalid phone and Telegram payloads are rejected',async()=>{
 const {validContact}=await import('../public/assets/model.mjs');
 for(const value of ['+7 (900) 000-00-00','8 900 000 00 00','+380 99 123 4567'])assert.equal(validContact('phone',value),true);
 for(const value of ['8900','abc9000000000','+7<script>',''])assert.equal(validContact('phone',value),false);
 for(const value of ['@username','https://t.me/username','t.me/username'])assert.equal(validContact('telegram',value),true);
 for(const value of ['@abc','https://evil.example/username','<script>',''])assert.equal(validContact('telegram',value),false);
});
