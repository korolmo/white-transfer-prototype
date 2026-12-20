import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {initializeScreen} from '../public/assets/screen.mjs';
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function setup({online=true,key='home-mobile-light'}={}){
 const html=await readFile(`public/screens/${key}.html`,'utf8');
 const dom=new JSDOM(html,{url:`https://white-transfer.test/screens/${key}.html`,pretendToBeVisual:true});
 const w=dom.window,messages=[],requests=[];
 const parent={postMessage(message){messages.push(message)}};
 Object.defineProperty(w,'parent',{value:parent});
 Object.defineProperty(w.navigator,'onLine',{value:online});
 w.matchMedia=()=>({matches:false});w.scrollTo=()=>{};
 w.HTMLElement.prototype.scrollIntoView=()=>{};
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
 w.HTMLDialogElement.prototype.close=function(){this.open=false};
 w.fetch=async(url,options)=>{
  requests.push({url:String(url),options});
  const pathname=new URL(String(url),'https://white-transfer.test/screens/').pathname;
  const file='public'+pathname;
  const text=await readFile(file,'utf8');return {ok:true,json:async()=>JSON.parse(text),text:async()=>text};
 };
 await initializeScreen(w);
 const d=w.document;
 const input=(el,value)=>{el.value=value;el.dispatchEvent(new w.Event('input',{bubbles:true}))};
 const clickText=(root,text)=>{const button=[...root.querySelectorAll('button')].find(e=>e.textContent.includes(text));assert.ok(button,text+' exists');button.click()};
 function fillTrip(){input(d.querySelector('[aria-label="Откуда"]'),'Ростов-на-Дону');input(d.querySelector('[aria-label="Куда"]'),'Донецк');const soon=d.querySelector('input[type=checkbox]');soon.checked=true;soon.dispatchEvent(new w.Event('change',{bubbles:true}))}
 async function next(){d.querySelector('form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await wait(30)}
 return {w,d,dom,messages,requests,input,clickText,fillTrip,next};
}
test('passenger enters a route, goes back with values intact, chooses Telegram and sees a local result',async()=>{
 const x=await setup();
 try{
  x.fillTrip();await x.next();
  let dialog=x.d.querySelector('dialog');assert.equal(dialog.open,true);
  assert.equal(dialog.querySelector('[data-contact]').value,'');
  assert.match(dialog.textContent,/Ростов-на-Дону → Донецк/);
  x.clickText(dialog,'Изменить маршрут');assert.equal(dialog.open,false);
  assert.equal(x.d.querySelector('[aria-label="Куда"]').value,'Донецк');
  await x.next();dialog=x.d.querySelector('dialog');
  x.input(dialog.querySelector('[data-contact]'),'8900');x.clickText(dialog,'Узнать стоимость');
  assert.equal(dialog.querySelector('[data-contact]').getAttribute('aria-invalid'),'true');
  x.clickText(dialog,'Написать в Telegram');await wait(30);
  x.input(dialog.querySelector('[data-contact]'),'@clientdemo');x.clickText(dialog,'Узнать стоимость');
  await wait(0);
  assert.equal(dialog.querySelector('button[disabled]')?.disabled,true);
  await wait(720);
  assert.match(dialog.textContent,/Запрос принят/);assert.match(dialog.textContent,/@clientdemo/);
  assert.match(dialog.textContent,/не отправляются диспетчеру/);
  assert.equal(x.w.localStorage.length,0);
  assert.ok(x.requests.every(r=>!r.options?.method||r.options.method==='GET'));
  assert.equal(x.requests.length,1);
 }finally{x.dom.window.close()}
});
test('offline submission keeps the phone and presents retry instead of acceptance',async()=>{
 const x=await setup({online:false,key:'home-desktop-dark'});
 try{
  x.fillTrip();await x.next();const dialog=x.d.querySelector('dialog');
  x.input(dialog.querySelector('[data-contact]'),'+7 (900) 000-00-00');x.clickText(dialog,'Узнать стоимость');await wait(720);
  assert.match(dialog.textContent,/Сбой соединения/);assert.match(dialog.textContent,/Повторить отправку/);
  assert.equal(dialog.querySelector('[data-contact]').value,'+7 (900) 000-00-00');
  assert.doesNotMatch(dialog.textContent,/Запрос принят/);
 }finally{x.dom.window.close()}
});
test('route card pre-fills the intended direction, swap exchanges cities, menu carries the draft',async()=>{
 const x=await setup();
 try{
  x.d.querySelector('a[href="#route-donetsk"]').click();
  const navigation=x.messages.find(m=>m.type==='navigate');assert.equal(navigation.page,'route');assert.equal(navigation.trip.to,'Донецк');
  x.d.querySelector('[aria-label="Поменять пункты местами"]').click();
  assert.equal(x.d.querySelector('[aria-label="Откуда"]').value,'Донецк');
  x.d.querySelector('[aria-label="Открыть меню"]').click();
  const menu=x.messages.find(m=>m.type==='navigate'&&m.page==='menu');assert.equal(menu.trip.from,'Донецк');
 }finally{x.dom.window.close()}
});
test('desktop appearance, floating contact and review/document actions are functional',async()=>{
 const x=await setup({key:'home-desktop-light'});
 try{
  x.fillTrip();x.clickText(x.d.querySelector("header"),"Тёмная");assert.equal(x.messages.find(m=>m.type==='theme').theme,'dark');
  x.d.querySelector('[aria-label="Связаться с White Transfer"]').click();await wait(30);
  const dialog=x.d.querySelector("dialog");assert.equal(dialog.open,true);
  assert.match(dialog.textContent,/Позвонить диспетчеру/);assert.match(dialog.textContent,/Написать в Telegram/);
  dialog.querySelector('[aria-label="Закрыть"]').click();assert.equal(dialog.open,false);
  x.clickText(x.d.querySelector('#reviews article'),'Читать полностью');await wait(30);
  assert.match(dialog.textContent,/Анна К\./);assert.match(dialog.textContent,/два чемодана/);
  assert.match(dialog.textContent,/Пример отзыва/);dialog.close();
  x.d.querySelector('a[href="#privacy"]').click();await wait(30);
  assert.match(dialog.textContent,/Политика обработки персональных данных/);assert.match(dialog.textContent,/Демонстрационный документ/);dialog.close();
  x.clickText(x.d.querySelector('#faq'),'Все вопросы');await wait(30);
  assert.match(dialog.textContent,/Частые вопросы по группам/);
 }finally{x.dom.window.close()}
});
test('nearest departure fills the local date and a manual date stays editable',async()=>{
 const x=await setup();
 try{
  const {localDateISO}=await import('../public/assets/model.mjs');
  const date=x.d.querySelector('input[type=date]'),soon=x.d.querySelector('input[type=checkbox]');
  soon.checked=true;soon.dispatchEvent(new x.w.Event('change',{bubbles:true}));
  assert.equal(date.value,localDateISO(new x.w.Date()));assert.equal(date.disabled,false);
  x.input(date,'2099-12-25');assert.equal(soon.checked,false);assert.equal(date.value,'2099-12-25');
  x.input(date,'');assert.equal(x.messages.at(-1).trip.date,'');
 }finally{x.dom.window.close()}
});
test('custom route changes both cities without confirming availability or losing the trip date',async()=>{
 const x=await setup();
 try{
  x.fillTrip();const date=x.d.querySelector('input[type=date]').value;
  x.d.querySelector('[data-route-banner] a').click();await wait(30);
  const dialog=x.d.querySelector('dialog'),form=dialog.querySelector('form');
  assert.match(dialog.textContent,/Откуда и куда поедем/);
  x.input(form.elements.from,'Малое Село, Ростовская область');x.input(form.elements.to,'Таганрог');
  form.dispatchEvent(new x.w.Event('submit',{bubbles:true,cancelable:true}));
  assert.equal(dialog.open,false);
  assert.equal(x.d.querySelector('[aria-label="Откуда"]').value,'Малое Село, Ростовская область');
  assert.equal(x.d.querySelector('[aria-label="Куда"]').value,'Таганрог');assert.equal(x.d.querySelector('input[type=date]').value,date);
 }finally{x.dom.window.close()}
});
test('footer documents have distinct full texts and navigation between them',async()=>{
 const x=await setup();
 try{
  x.d.querySelector('a[href="#privacy"]').click();await wait(30);let dialog=x.d.querySelector('dialog');
  assert.ok(dialog.querySelectorAll('section').length>=5);assert.match(dialog.textContent,/localStorage/);
  x.clickText(dialog.querySelector('nav'),'Условия оплаты');await wait(30);
  assert.match(dialog.querySelector('h2').textContent,/Условия оплаты/);assert.match(dialog.textContent,/Демоверсия не принимает предоплату/);
  assert.doesNotMatch(dialog.textContent,/ИНН\s*\d{10}/);
 }finally{x.dom.window.close()}
});
test('context restores form step, contact, passenger count and expanded questions after a theme/viewport change',async()=>{
 const x=await setup({key:'home-mobile-dark'});
 try{
  const parent=x.w.parent;
  x.w.dispatchEvent(new x.w.MessageEvent('message',{source:parent,origin:x.w.location.origin,data:{whiteTransfer:true,type:'context',page:'home',theme:'dark',preference:'dark',trip:{from:'Ростов',to:'Луганск',soon:true,passengers:'3'},contact:{method:'telegram',phone:'',telegram:'@clientdemo'},view:{details:[2],overlay:{kind:'form',args:{method:'telegram'}}}}}));
  await wait(30);
  assert.equal(x.d.querySelector('[aria-label="Число пассажиров"]').selectedIndex,2);
  assert.equal(x.d.querySelectorAll('details')[2].open,true);
  const dialog=x.d.querySelector('dialog');assert.equal(dialog.open,true);assert.equal(dialog.querySelector('[data-contact]').value,'@clientdemo');assert.match(dialog.textContent,/Ростов → Луганск/);
 }finally{x.dom.window.close()}
});
test('new contact dialog survives a cancelled submission',async()=>{
 const x=await setup();
 try{
  x.fillTrip();await x.next();
  const panel=x.d.querySelector('dialog');
  x.input(panel.querySelector('[data-contact]'),'+7 (000) 000-00-00');x.clickText(panel,'Узнать стоимость');
  await wait(5);panel.close();x.d.querySelector('[aria-label="Связаться с White Transfer"]').click();
  await wait(710);
  assert.match(panel.textContent,/Позвонить диспетчеру/);
  assert.doesNotMatch(panel.textContent,/Запрос принят/);
 }finally{x.w.close()}
});
test('editing a corrected field clears its stale error and association',async()=>{
 const x=await setup();
 try{
  await x.next();const field=x.d.querySelector('[aria-invalid=true]');assert.ok(field);
  x.input(field,'Тула');
  assert.equal(field.hasAttribute('aria-invalid'),false);assert.equal(field.hasAttribute('aria-describedby'),false);
  assert.equal(x.d.querySelector('[data-field-error]'),null);
 }finally{x.w.close()}
});
test('no physical contact actions or editorial markers in published screens and dialogs',async()=>{
 const {readdir}=await import('node:fs/promises');
 const files=(await readdir('public/screens')).map(k=>'public/screens/'+k).concat('public/assets/components.json');
 const markers=/tel:\+|Устройство|Как на устройстве|Оформление|для замены|\[[а-яё]+[^\]]*\]/i;
 for(const file of files)assert.equal(markers.exec(await readFile(file,'utf8'))?.[0],undefined,file);
});
test('valid calendar dates only, including leap years',async()=>{
 const {validateTrip}=await import('../public/assets/model.mjs');
 const check=date=>validateTrip({from:'Тула',to:'Орёл',date},{today:'2026-01-01'});
 assert.equal(check('2027-02-29')?.field,'date');assert.equal(check('2028-02-29'),null);
});
test('contact options survive switching both ways and retained values stay private',async()=>{
 const x=await setup({key:'home-mobile-dark'});
 try{
  x.fillTrip();await x.next();
  const panel=x.d.querySelector('dialog');
  x.input(panel.querySelector('[data-contact]'),'+7 (000) 000-00-00');
  x.input(panel.querySelector('[data-optional=comment]'),'Большой чемодан');
  x.clickText(panel,'Написать в Telegram');await wait(30);
  x.input(panel.querySelector('[data-contact]'),'@clientdemo');
  x.clickText(panel,'Позвонить мне');await wait(30);
  assert.equal(panel.querySelector('[data-contact]').value,'+7 (000) 000-00-00');
  assert.equal(panel.querySelector('[data-optional=comment]').value,'Большой чемодан');
  assert.equal(x.requests.length,1);assert.equal(x.w.localStorage.length,0);
 }finally{x.w.close()}
});
test('buttons for every secondary route populate the cities shown on the card',async()=>{
 const x=await setup();
 try{
  for(const [key,from,to] of [['lugansk','Ростов-на-Дону','Луганск'],['mariupol','Ростов-на-Дону','Мариуполь'],['taganrog','Таганрог','Донецк']]){
   const card=x.d.querySelector('a[href="#route-'+key+'"]');
   assert.ok(card.textContent.includes(from)&&card.textContent.includes(to));
   card.click();
   assert.equal(x.d.querySelector('[aria-label="Откуда"]').value,from);
   assert.equal(x.d.querySelector('[aria-label="Куда"]').value,to);
  }
 }finally{x.w.close()}
});
