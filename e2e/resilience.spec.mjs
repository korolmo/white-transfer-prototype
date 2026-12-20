import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test('short screens keep submit and contact controls separate',async({page})=>{
 const conflicts=[];
 for(const [width,height,name] of [[375,667,'home'],[390,740,'route'],[360,640,'home'],[390,844,'route']]){
  await page.setViewportSize({width,height});
  await page.goto('/?case='+width+'x'+height+'#page='+name);
  const s=page.frameLocator('#screen');
  await expect(s.locator('#form')).toBeVisible();
  await s.locator('body').evaluate(async b=>{await b.ownerDocument.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))) });
  const c=await s.locator('#form [type=submit]').boundingBox();
  const chat=s.getByLabel('Связаться с White Transfer');
  if(await chat.isVisible()){
   const b=await chat.boundingBox();
   if(c.y+c.height>b.y&&b.y+b.height>c.y&&c.x+c.width>b.x)conflicts.push([width,height,name]);
  }
  await s.locator('footer').evaluate(f=>f.scrollIntoView());
  await expect(chat).toBeVisible();
 }
 expect(conflicts).toEqual([]);
});

test('component download failure gives feedback and recovers without losing the form',async({page})=>{
 await page.goto('/');
 const s=page.frameLocator('#screen');
 await page.route('**/components.json*',route=>route.fulfill({status:503,body:'Unavailable'}),{times:1});
 await s.getByLabel('Откуда').fill('Тула');await s.getByLabel('Куда',{exact:true}).fill('Орёл');
 await s.locator('input[type=checkbox]').check();
 const submit=s.locator('#form [type=submit]');
 await submit.click();
 await expect(s.getByRole('status')).toContainText('Не удалось загрузить');
 await submit.click();
 await expect(s.locator('dialog')).toContainText('Тула → Орёл');
});
test('all 17 gallery sheets load with local images and no missing resources',async({page})=>{
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 await page.goto('/gallery.html');
 const choice=page.locator('#choice');
 await expect(choice.locator('option')).toHaveCount(17);
 for(const key of await choice.locator('option').evaluateAll(nodes=>nodes.map(n=>n.value))){
  await choice.selectOption(key);
  const frame=page.frameLocator('#preview');
  await expect(frame.locator('script[data-screen="'+key+'"]')).toBeAttached();
  await frame.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>{img.loading='eager';return img.decode()})));
 }
 expect(errors).toEqual([]);
});
test('contact, request and document dialogs pass automated accessibility checks',async({page})=>{
 const failures=[];
 await page.setViewportSize({width:390,height:844});
 for(const theme of ['light','dark']){
  await page.goto('/?case='+theme+'#page=home&theme='+theme);
  const s=page.frameLocator('#screen');
  await expect(s.locator('script[data-screen=home-mobile-'+theme+']')).toBeAttached();
  await expect(s.locator('input[type=date]')).toHaveAttribute('min',/^[0-9]{4}-/);
  await s.getByLabel('Откуда').fill('Тула');
  await s.getByLabel('Куда',{exact:true}).fill('Орёл');
  await s.locator('input[type=checkbox]').check();
  for(const action of ['#form [type=submit]','[aria-label="Связаться с White Transfer"]','footer a[href="#privacy"]']){
   await s.locator(action).click();
   await expect(s.locator('dialog')).toBeVisible();
   const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
   failures.push(...result.violations.map(v=>[theme,action,v.id,v.nodes[0].target,v.nodes[0].failureSummary]));
   await page.keyboard.press('Escape');
   await expect(s.locator('dialog')).not.toBeVisible();
  }
 }
 expect(failures).toEqual([]);
});

test('motion, content and contacts remain usable with normal animations',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.setViewportSize({width:390,height:844});
 await page.goto('/');
 const s=page.frameLocator('#screen');
 await s.locator('#routes').scrollIntoViewIfNeeded();
 await expect(s.locator('[data-route-banner]')).toBeVisible();
 await s.locator('[data-route-banner] a').click();
 await expect(s.locator('dialog')).toBeVisible();
 await page.emulateMedia({reducedMotion:'reduce'});
 await s.getByLabel('Закрыть выбор маршрута').click();
 await expect(s.locator('dialog')).toBeHidden();
 await s.getByLabel('Связаться с White Transfer').click();
 await expect(s.locator('dialog')).toContainText('Демо');
});
