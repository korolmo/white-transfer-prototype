const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync,existsSync}=require('node:fs');
const {createHash}=require('node:crypto');
const vm=require('node:vm');
const source=require('../design-source.json');
for(const variant of ['desktop','mobile'])test(variant+' is the unchanged Stitch export',()=>{
 const bytes=readFileSync('public/'+variant+'.html');
 assert.equal(createHash('sha256').update(bytes).digest('hex'),source[variant].sha256);
 const html=bytes.toString('utf8');
 assert.match(html,/<title>White Transfer/);
 assert.match(html,/font-headline text-title-lg/);
 assert.doesNotMatch(html,/preview-v2|city-data|DEMO-0001|core\.js|app\.js/);
});
test('screen selection uses viewport and updates on resize',()=>{
 const html=readFileSync('public/index.html','utf8');
 const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
 const query={matches:true,addEventListener(event,fn){assert.equal(event,'change');this.change=fn}};
 const frame={getAttribute(){return this.src},setAttribute(name,value){assert.equal(name,'src');this.src=value}};
 vm.runInNewContext(script,{window:{matchMedia(q){assert.equal(q,'(max-width: 767px)');return query}},document:{getElementById(){return frame}}});
 assert.equal(frame.src,'mobile.html');
 query.matches=false;query.change();assert.equal(frame.src,'desktop.html');
 query.matches=true;query.change();assert.equal(frame.src,'mobile.html');
 assert.match(html,/name="viewport" content="width=device-width, initial-scale=1"/);
});
test('old application assets are absent',()=>{
 assert.equal(existsSync('public/app.js'),false);
 assert.equal(existsSync('public/core.js'),false);
});
