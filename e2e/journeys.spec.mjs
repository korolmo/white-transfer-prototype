import {test,expect} from '@playwright/test';

const app=page=>page.frameLocator('#screen');
const mobile={width:390,height:844};
const desktop={width:1440,height:900};
const submit='#form button[type=submit]';
const failureLog=new WeakMap();
test.beforeEach(({page})=>{
 const failures=[];failureLog.set(page,failures);
 page.on('pageerror',e=>failures.push(e.message));
 page.on('request',req=>{
  if(req.method()!=='GET'||/clientdemo|000-00-00/.test(req.url()))failures.push(req.url());
 });
});
test.afterEach(({page})=>expect(failureLog.get(page)).toEqual([]));

test('keyboard theme choice, form, mobile menu and passenger count survive viewport changes',async({page})=>{
 await page.setViewportSize(desktop);
 await page.emulateMedia({colorScheme:'dark'});
 await page.goto('/');
 const s=app(page);
 await expect(s.locator('[aria-pressed=true]')).toHaveText('Светлая');
 const date=s.locator('input[type=date]');
 expect(Math.abs((await date.boundingBox()).y-(await s.locator('select').boundingBox()).y)).toBeLessThan(2);
 await s.getByLabel('Откуда').fill('Калуга');
 await s.getByLabel('Куда',{exact:true}).fill('Тула');
 await s.locator('select').selectOption({index:4});
 await s.locator('input[type=checkbox]').check();
 await expect(date).toHaveValue(await date.getAttribute('min'));
 await s.getByRole('button',{name:'Тёмная'}).press('Enter');
 await expect(s.locator('[aria-pressed=true]')).toHaveText('Тёмная');
 await page.setViewportSize(mobile);
 await s.getByLabel('Открыть меню').click();
 await expect(s.locator('[data-theme-choice]')).toHaveCount(2);
 await expect(s.locator('[aria-pressed=true]')).toHaveText('Тёмная');
 await s.getByRole('button',{name:'Светлая'}).click();
 await expect(s.locator('[aria-pressed=true]')).toHaveText('Светлая');
 await s.getByLabel('Закрыть меню').click();
 await expect(s.getByLabel('Откуда')).toHaveValue('Калуга');
 await expect(s.locator('select')).toHaveValue('5 и более');
 await s.locator(submit).click();
 await expect(s.locator('dialog')).toContainText('5+');
 await s.locator('[data-contact]').fill('+7 (000) 000-00-00');
 await page.setViewportSize(desktop);
 await expect(s.locator('header .wt-switch')).toBeVisible();
 await expect(s.locator('[data-contact]')).toHaveValue('+7 (000) 000-00-00');
 await page.keyboard.press('Escape');
 await expect(s.locator('dialog')).not.toBeVisible();
 expect(await page.evaluate(()=>Object.keys(localStorage))).toEqual(['wt-theme']);
});

for(const theme of ['light','dark'])test('custom route, errors and Telegram demo in '+theme,async({page},info)=>{
 await page.setViewportSize({width:320,height:680});
 await page.goto('/#page=home&theme='+theme);
 const s=app(page),d=s.locator('dialog');
 await s.locator(submit).click();
 await expect(s.locator('[aria-invalid=true]')).toBeFocused();
 await s.locator('[data-route-banner] a').click();
 await d.locator('[name=from]').fill('Тула');
 await d.locator('[name=to]').fill(' ТУЛА ');
 await d.locator('button[type=submit]').click();
 await expect(d.getByRole('alert')).toBeVisible();
 await d.locator('[name=to]').fill('Калуга');
 await d.locator('button[type=submit]').click();
 await s.locator('input[type=checkbox]').check();
 await s.locator(submit).click();
 await expect(d.locator('[data-optional]')).toHaveCount(2);
 await expect(d.getByRole('button',{name:'Узнать стоимость'})).toBeInViewport({ratio:0.98});
 await d.getByText('Имя и комментарий',{exact:true}).click();
 await d.locator('[data-optional=name]').fill('Тест');
 await d.getByRole('button',{name:/Написать в Telegram/}).click();
 await expect(d.locator('[data-optional=name]')).toHaveValue('Тест');
 await expect(d.getByRole('button',{name:'Узнать стоимость'})).toBeInViewport({ratio:0.98});
 await d.locator('[data-contact]').fill('@bad');
 await d.locator('[data-contact]').press('Enter');
 await expect(d.getByRole('alert')).toBeVisible();
 await d.locator('[data-contact]').fill('@clientdemo');
 expect(await d.evaluate(x=>x.scrollWidth-x.clientWidth)).toBeLessThan(2);
 await page.screenshot({path:info.outputPath('telegram.png')});
 await d.locator('[data-contact]').press('Enter');
 await expect(d).toContainText('Запрос принят');
 await expect(d).toContainText('Тула → Калуга');
 await expect(d).toContainText('@clientdemo');
 await expect(d).toContainText('не отправляются');
 await d.getByText('На главную').click();
 await expect(d).not.toBeVisible();
});

test('route, swap, phone, offline retry and success',async({page,context})=>{
 await page.setViewportSize(mobile);
 await page.goto('/#page=home&theme=dark');
 const s=app(page),d=s.locator('dialog');
 await s.locator('[href="#route-donetsk"]').click();
 await expect(s.locator('#route-car')).toBeAttached();
 await s.getByRole('button',{name:/Поменять/}).click();
 await expect(s.getByLabel('Куда',{exact:true})).toHaveValue('Ростов-на-Дону');
 await s.locator('input[type=checkbox]').check();await s.locator(submit).click();
 await d.locator('[data-contact]').fill('+7 (000) 000-00-00');
 await context.setOffline(true);
 await d.getByRole('button',{name:'Узнать стоимость'}).click();
 await expect(d.getByText('Сбой соединения',{exact:false})).toBeVisible();
 await context.setOffline(false);
 await d.getByText('Повторить отправку').click();
 await expect(d).toContainText('Запрос принят');
 await expect(d).toContainText('+7 (000) 000-00-00');
 await expect(d).toContainText('Ближайший выезд');
});

test('old direct link, contact actions, documents, reviews and FAQ',async({page},info)=>{
 await page.setViewportSize(mobile);
 await page.goto('/screens/home-desktop-light.html?v=4#telegram');
 const s=app(page),d=s.locator('dialog');
 await expect(d).toContainText('@white_transfer_demo');
 await expect(d).toContainText('09:00');
 await page.screenshot({path:info.outputPath('contact.png')});
 for(const href of ['#demo-phone','#telegram']){
  await d.locator('a[href="'+href+'"]').click();
  await expect(d.getByRole('status')).toContainText('отключ');
 }
 await d.getByLabel('Закрыть').click();
 for(const id of ['legal-details','privacy','consent','payment-cancel','service-role']){
  await s.locator('footer a[href="#'+id+'"]').click();
  await expect(d.locator('h2')).toBeVisible();
  await expect(d.locator('nav button')).toHaveCount(4);
  await d.getByLabel('Закрыть документ').click();
 }
 await s.locator('#faq details:not([open]) summary').first().click();
 await expect(s.locator('#faq details[open]')).toHaveCount(2);
 for(const selector of ['#conditions article button','#reviews article button','#faq button']){
  await s.locator(selector).first().click();
  await expect(d).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(d).not.toBeVisible();
 }
 await s.getByLabel('Связаться с White Transfer').click();
 await expect(d).toContainText('+7 (000)');
});
