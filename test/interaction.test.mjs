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
test('route card pre-fills the intended direction, swap exchanges cities, theme request carries the draft',async()=>{
 const x=await setup();
 try{
  x.d.querySelector('a[href="#route-donetsk"]').click();
  const navigation=x.messages.find(m=>m.type==='navigate');assert.equal(navigation.page,'route');assert.equal(navigation.trip.to,'Донецк');
  x.d.querySelector('[aria-label="Поменять пункты местами"]').click();
  assert.equal(x.d.querySelector('[aria-label="Откуда"]').value,'Донецк');
  x.d.querySelector('[aria-label="Переключить тему"]').click();
  const theme=x.messages.find(m=>m.type==='theme');assert.equal(theme.theme,'dark');assert.equal(theme.trip.from,'Донецк');
 }finally{x.dom.window.close()}
});
