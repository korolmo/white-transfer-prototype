import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
for(const page of ['home','route'])for(const size of ['desktop','mobile'])test(`${page} ${size} contains the full identical content in light and dark themes`,async()=>{
 const doms=await Promise.all(['light','dark'].map(async theme=>new JSDOM(await readFile(`public/screens/${page}-${size}-${theme}.html`,'utf8'))));
 try{
  const texts=[];
  for(const dom of doms){
   const d=dom.window.document;
   const required=page==='home'?['routes','cars','conditions','how','reviews','faq']:['route-conditions','route-order','route-reviews','route-faq'];
   required.forEach(id=>assert.ok(d.getElementById(id),id));
   assert.equal(d.querySelectorAll(page==='home'?'#reviews article':'#route-reviews article').length,3);
   assert.equal(d.querySelectorAll(page==='home'?'#faq details':'#route-faq details').length,page==='home'?6:3);
   for(const selector of ['input[type=date]','select','input[type=checkbox]','footer','[aria-label="Связаться с White Transfer"]'])assert.ok(d.querySelector(selector),selector);
   for(const node of d.querySelectorAll('script,style,.material-symbols-outlined'))node.remove();
   texts.push(d.body.textContent.replace(/\s+/g,' ').trim());
  }
  assert.equal(texts[0],texts[1]);
 }finally{doms.forEach(dom=>dom.window.close())}
});
