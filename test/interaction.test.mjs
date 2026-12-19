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
  const file=String(url).includes('components.json')?'public/assets/components.json':'public/screens/'+String(url);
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
  x.fillTrip();x.d.querySelector('[aria-label="Оформление"]').click();await wait(30);
  let dialog=x.d.querySelector('dialog');assert.equal(dialog.open,true);
  x.clickText(dialog,'Тёмная');assert.equal(x.messages.find(m=>m.type==='theme').theme,'dark');
  x.d.querySelector('[aria-label="Связаться с White Transfer"]').click();await wait(30);
  assert.match(dialog.textContent,/Позвонить диспетчеру/);assert.match(dialog.textContent,/Написать в Telegram/);
  dialog.querySelector('[aria-label="Закрыть"]').click();assert.equal(dialog.open,false);
  x.clickText(x.d.querySelector('#reviews article'),'Читать полностью');await wait(30);
  assert.match(dialog.textContent,/Анна К\./);assert.match(dialog.textContent,/два чемодана/);
  assert.match(dialog.textContent,/Пример отзыва/);dialog.close();
  x.d.querySelector('a[href="#privacy"]').click();await wait(30);
  assert.match(dialog.textContent,/Политика обработки персональных данных/);assert.match(dialog.textContent,/Демонстрационные шаблоны/);dialog.close();
  x.clickText(x.d.querySelector('#faq'),'Все вопросы');await wait(30);
  assert.match(dialog.textContent,/Частые вопросы по группам/);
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
