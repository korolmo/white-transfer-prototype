const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync,existsSync}=require('node:fs');
const {createHash}=require('node:crypto');
const source=require('../design-source.json');
test('published design is the unchanged Stitch export',()=>{
 const bytes=readFileSync('public/index.html');
 assert.equal(createHash('sha256').update(bytes).digest('hex'),source.sha256);
 const html=bytes.toString('utf8');
 assert.match(html,/<title>White Transfer — Такси из города в город<\/title>/);
 assert.match(html,/font-headline text-title-lg/);
 assert.match(html,/font-display text-display-lg/);
 assert.doesNotMatch(html,/preview-v2|city-data|DEMO-0001|core\.js|app\.js/);
});
test('old application assets are absent',()=>{
 assert.equal(existsSync('public/app.js'),false);
 assert.equal(existsSync('public/core.js'),false);
});
