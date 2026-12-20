import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('adaptive layout and local resources',async({page,browserName},info)=>{
 const failures=new Set();
 page.on('pageerror',e=>failures.add(e.message));
 page.on('response',r=>{if(r.status()>=400)failures.add(r.url())});
 await page.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.hostname!=='127.0.0.1'){failures.add(url.hostname);return route.abort()}
  return route.continue();
 });
 for(const width of (browserName==='chromium'?[320,360,390,430,767,768,1024,1280,1440]:[390,1440])){
  await page.setViewportSize({width,height:width<768?844:900});
  for(const name of ['home','route'])for(const theme of ['light','dark']){
   await page.goto('/?case='+width+name+theme+'#page='+name+'&theme='+theme);
   const screen=page.frameLocator('#screen');
   await expect(screen.locator('script[data-screen="'+name+(width<768?'-mobile-':'-desktop-')+theme+'"]')).toBeAttached();
   await expect(screen.locator('form [aria-label="Откуда"]')).toBeVisible();
   const metrics=await screen.locator('body').evaluate(async b=>{
    await b.ownerDocument.fonts.ready;
    const c=b.querySelector('form button[type=submit]').getBoundingClientRect();
    const float=b.querySelector('[aria-label="Связаться с White Transfer"]')?.getBoundingClientRect();
    return {extra:b.scrollWidth-innerWidth,cta:Math.round(c.bottom),overlap:float&&float.top<c.bottom&&float.left<c.right&&float.bottom>c.top};
   });
   if(metrics.extra>1||metrics.overlap||width>=390&&metrics.cta>(width<768?844:900))failures.add([width,name,theme,JSON.stringify(metrics)].join(' '));
   if(browserName==='chromium'&&[390,1440].includes(width))await page.screenshot({path:info.outputPath([name,width,theme].join('-')+'.png')});
  }
 }
 expect([...failures]).toEqual([]);
});
test('axe on both themes and viewports',async({page})=>{
 const issues=new Set();
 for(const width of [390,1440])for(const name of ['home','route','menu'])for(const theme of ['light','dark']){
  if(name==='menu'&&width>390)continue;
  await page.setViewportSize({width,height:844});
  await page.goto('/?case='+width+name+theme+'#page='+name+'&theme='+theme);
  const expected=name+(name==='menu'?'-':width<768?'-mobile-':'-desktop-')+theme;
  await expect(page.frameLocator('#screen').locator('script[data-screen="'+expected+'"]')).toBeAttached();
  await expect(page.frameLocator('#screen').locator('header').first()).toBeVisible();
  const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(result.passes.some(rule=>rule.nodes.some(n=>n.target.length>1)),'axe inspected iframe').toBe(true);
  for(const v of result.violations)issues.add([name,theme,width,v.id,v.nodes.length,JSON.stringify(v.nodes[0].target),v.nodes[0].failureSummary].join(' '));
 }
 expect([...issues]).toEqual([]);
});
