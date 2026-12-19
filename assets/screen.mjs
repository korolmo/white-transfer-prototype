/* Interaction layer for original Stitch screens. Contact data stays in memory. */
import {validateTrip,validContact,tripSummary,localDateISO} from './model.mjs?v=4';
import {setupMotion} from './motion.mjs?v=4';
export async function initializeScreen(window){
 const {document,location,parent,navigator,DOMParser}=window;
 const matchMedia=window.matchMedia.bind(window),fetch=window.fetch.bind(window),addEventListener=window.addEventListener.bind(window),scrollTo=window.scrollTo.bind(window);
 const setTimeout=window.setTimeout.bind(window),clearTimeout=window.clearTimeout.bind(window);
 const screen=document.currentScript?.dataset.screen||document.querySelector('script[data-screen]')?.dataset.screen||'';
 const embedded=window.parent!==window;
 const reference=new URLSearchParams(location.search).has('reference');
 if(!embedded&&!reference){
  const url=new URL('../index.html?v=4',location.href);
  const page=screen.startsWith('route')?'route':screen.startsWith('menu')?'menu':'home';
  const state=new URLSearchParams({page,theme:screen.endsWith('-dark')?'dark':'light'});
  if(location.hash.length>1)state.set('section',location.hash.slice(1));
  url.hash=state.toString();location.replace(url);return;
 }
 let context={page:screen.startsWith('route')?'route':screen.startsWith('menu')?'menu':'home',theme:screen.endsWith('-dark')?'dark':'light',trip:{},contact:{method:'phone',phone:'',telegram:'',name:'',comment:''}};
 let components,documents,dialog,activeMethod='phone',submitting=false,toastTimer,overlay=null;
 const form=document.querySelector('form');
 const fields=form?{
  from:form.querySelectorAll('input[type=text]')[0],to:form.querySelectorAll('input[type=text]')[1],
  date:form.querySelector('input[type=date]'),soon:form.querySelector('input[type=checkbox]'),passengers:form.querySelector('select')
 }:{};
 // The mobile exports omit anchor IDs. Adding IDs does not affect layout.
 for(const heading of document.querySelectorAll('h2')){
  const text=heading.textContent.trim();
  const id=/направлен|географ/i.test(text)?'routes':/Автомобил/.test(text)?'cars':/складывается стоимость/.test(text)?'pricing':/Частые вопросы|Вопросы по направлению/.test(text)?'faq':'';
  const section=heading.closest('section');if(id&&section&&!section.id)section.id=id;
 }
 if(form)form.id='form';
 const footer=document.querySelector('footer');if(footer)footer.id='documents';
 function readTrip(){
  if(!form)return context.trip;
  return {...context.trip,from:fields.from?.value||'',to:fields.to?.value||'',date:fields.date?fields.date.value:context.trip.date||'',soon:fields.soon?.checked??context.trip.soon??false,passengers:fields.passengers?String(Math.max(0,fields.passengers.selectedIndex)+1):context.trip.passengers||'1'};
 }
 function send(type,extra={}){
  context.trip=readTrip();
  const view={details:[...document.querySelectorAll('details')].map((e,i)=>e.open?i:-1).filter(i=>i>=0),overlay,scroll:window.scrollY};
  if(embedded)parent.postMessage({whiteTransfer:true,type,trip:context.trip,contact:context.contact,view,...extra},location.origin==='null'?'*':location.origin);
 }
 function navigate(page,anchor=''){send('navigate',{page,anchor})}
 function hydrate(){
  if(context.trip.soon)context.trip.date=localDateISO(new window.Date());
  for(const [key,input] of Object.entries(fields)){
   if(!input||context.trip[key]===undefined)continue;
   if(key==='soon')input.checked=Boolean(context.trip[key]);
   else if(key==='passengers')input.selectedIndex=Math.min(input.options.length-1,Math.max(0,Number(context.trip[key])-1));
   else input.value=context.trip[key];
  }
  if(fields.date){fields.date.min=localDateISO(new window.Date());fields.date.disabled=false}
 }
 function toast(message){
  document.querySelector('.wt-toast')?.remove();
  const el=document.createElement('div');el.className='wt-toast';el.setAttribute('role','status');el.textContent=message;
  document.body.append(el);clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.remove(),6500);
 }
 function focusForm(){form?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});fields.from?.focus({preventScroll:true})}
 async function openSection(id){
  if(id==='documents'){toast('Условия сервиса и документы ожидают согласования с заказчицей.');return}
  const response=await fetch('home-desktop-light.html');if(!response.ok)return;
  const source=new DOMParser().parseFromString(await response.text(),'text/html');
  const section=source.getElementById(id==='how'?'faq':id);if(!section)return;
  const container=document.createElement('div');container.className='bg-surface dark:bg-dark-surface text-on-surface dark:text-dark-on-surface';
  const close=document.createElement('button');close.type='button';close.className='min-h-[44px] px-gutter-lg font-label text-label-md';close.textContent='Закрыть';
  container.append(close,section);showDialog(container.outerHTML,{label:section.querySelector('h2')?.textContent||'Условия поездки',note:false});
  dialog.querySelector('button').addEventListener('click',()=>dialog.close());
  dialog.querySelectorAll('a[href="#"]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();dialog.close();focusForm()}));
 }
 function fieldError(input,message){
  document.querySelectorAll('[data-field-error]').forEach(e=>e.remove());
  document.querySelectorAll('[aria-invalid=true]').forEach(e=>e.removeAttribute('aria-invalid'));
  input.setAttribute('aria-invalid','true');
  const error=document.createElement('span');error.dataset.fieldError='';error.id='wt-field-error';error.setAttribute('role','alert');
  error.className='font-body text-body-sm '+(context.theme==='dark'?'text-dark-error':'text-error');error.textContent=message;
  input.insertAdjacentElement('afterend',error);input.setAttribute('aria-describedby',error.id);input.focus();
 }
 async function getComponents(){
  if(!components){const response=await fetch(new URL('./components.json?v=4',document.querySelector('script[data-screen]').src));if(!response.ok)throw new Error('Components unavailable');components=await response.json()}
  return components;
 }
 function showDialog(markup,{label='Узнать стоимость',note=true,kind='form',args={}}={}){
  if(!dialog){
   dialog=document.createElement('dialog');document.body.append(dialog);
   dialog.addEventListener('close',()=>{overlay=null;send('draft')});
   dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close()});
  }
  dialog.className='wt-dialog'+(['contact','theme','documents'].includes(kind)?' wt-'+kind:'');
  overlay={kind,args};
  dialog.setAttribute('aria-label',label);
  dialog.innerHTML=markup;
  if(note){const noteEl=document.createElement('p');noteEl.className='wt-demo-note';noteEl.textContent='Демонстрация — данные не отправляются диспетчеру.';dialog.append(noteEl)}
  if(!dialog.open)dialog.showModal();
  send('draft');
  return dialog;
 }
 function parse(markup){const t=document.createElement('template');t.innerHTML=markup;return t.content.firstElementChild}
 async function openDocument(id='documents'){
  if(!documents){
   const response=await fetch(new URL('./documents.json?v=4',document.querySelector('script[data-screen]').src));
   if(!response.ok){toast('Документ не загрузился. Попробуйте открыть его ещё раз.');return}
   documents=await response.json();
  }
  const entry=documents.documents[id],card=document.createElement('article');card.className='wt-panel wt-document';
  const text=(tag,value,className='')=>{const el=document.createElement(tag);el.textContent=value;el.className=className;return el};
  const header=document.createElement('header');header.className='wt-panel-header';
  const title=text('h2',entry?.title||'Информация о сервисе');title.tabIndex=-1;
  const close=text('button','×','wt-close');close.type='button';close.setAttribute('aria-label','Закрыть документ');close.addEventListener('click',()=>dialog.close());
  header.append(title,close);card.append(header,text('p',documents.notice,'wt-document-notice'));
  if(entry){
   card.append(text('p',entry.intro,'wt-muted'));
   for(const section of entry.sections){const block=document.createElement('section');block.append(text('h3',section.heading),text('p',section.text));card.append(block)}
  }
  const nav=document.createElement('nav');nav.className='wt-document-nav';nav.setAttribute('aria-label','Документы сервиса');
  for(const [key,value]of Object.entries(documents.documents)){
   if(key===id)continue;
   const button=text('button',value.title);button.type='button';button.addEventListener('click',()=>openDocument(key));nav.append(button);
  }
  card.append(nav);
  if(!entry){
   const sources=document.createElement('section');sources.append(text('h3','Материалы для подготовки'));
   for(const source of documents.sources){const link=text('a',source.title);link.href=source.url;link.target='_blank';link.rel='noopener noreferrer';sources.append(link)}
   card.append(sources);
  }
  showDialog(card.outerHTML,{label:entry?.title||'Документы сервиса',note:false,kind:'documents',args:{id}});
  dialog.firstElementChild.replaceWith(card);dialog.scrollTop=0;title.focus({preventScroll:true});
 }
 async function openOverlay(kind,args={}){
  if(kind==='documents')return openDocument(args.id||'documents');
  const c=await getComponents(),theme=context.theme==='dark'?'Dark':'Light';
  const key=(kind==='source'?'review':kind)+theme;
  if(!c[key])return;
  const card=parse(c[key]);
  if(kind==='theme'){
   const buttons=[...card.querySelectorAll('button')];
   buttons.forEach((button,index)=>{
    const preference=['system','light','dark'][index],selected=(context.preference||context.theme)===preference;
    button.setAttribute('aria-checked',String(selected));
    button.querySelectorAll('span').forEach(e=>{if(e.textContent.trim()==='check')e.remove()});
    button.classList.remove('bg-accent-container/60','bg-dark-surface-container-high');
    if(selected){button.classList.add(theme==='Dark'?'bg-dark-surface-container-high':'bg-accent-container/60');const check=document.createElement('span');check.className='material-symbols-outlined text-[18px]';check.textContent='check';check.setAttribute('aria-hidden','true');button.append(check)}
    button.addEventListener('click',()=>{dialog.close();send('theme',{theme:preference,scroll:window.scrollY})});
   });
   card.addEventListener('keydown',event=>{const index=buttons.indexOf(document.activeElement);if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();buttons[(index+(event.key==='ArrowDown'?1:2))%3].focus()}});
  }else if(kind==='review'||kind==='source'){
   card.querySelector('h2').textContent=kind==='source'?'Источник демонстрационного отзыва':args.title||'Демонстрационный отзыв';
   card.querySelector('p').textContent=kind==='source'?'Это пример наполнения макета. Ссылка на источник появится после замены демонстрационного отзыва реальным.':args.text||'';
   const hint=card.lastElementChild;hint.textContent='Пример отзыва — заменим реальным перед запуском.';
  }else if(kind==='conditions'&&args.title)card.querySelector('h2').textContent=args.title;
  if(kind==='faq'){
   const groups=card.children[1]?.children;
   if(groups?.[1])groups[1].lastElementChild.textContent='Как проходит встреча и передаются контакты водителя? — Порядок связи, место встречи и данные автомобиля уточните с диспетчером при согласовании поездки.';
  }
  if(kind!=='theme'){
   let close=card.querySelector('button[aria-label="Закрыть"]');
   if(!close){close=document.createElement('button');close.type='button';close.className='min-h-[44px] px-gutter-md font-label text-label-md';close.textContent='Закрыть';card.append(close)}
   close.addEventListener('click',()=>dialog.close());
  }
  card.querySelectorAll('a[href^="tel:"],a[href="#telegram"]').forEach(link=>link.addEventListener('click',event=>{event.preventDefault();toast('Контакт диспетчера пока не предоставлен. В демонстрации звонки и сообщения отключены.')}));
  showDialog(card.outerHTML,{label:kind==='theme'?'Оформление':card.querySelector('h2')?.textContent||'Связаться',note:!['theme','contact'].includes(kind),kind,args});
  dialog.firstElementChild.replaceWith(card);
 }
 function saveContact(){
  if(!dialog?.open)return;
  const contact=dialog.querySelector('[data-contact]');
  if(contact)context.contact[activeMethod]=contact.value;
  const optional=dialog.querySelectorAll('[data-optional]');
  optional.forEach(e=>context.contact[e.dataset.optional]=e.value);
  context.contact.method=activeMethod;send('draft');
 }
 async function secondStep(method=context.contact.method||'phone'){
  try{
   saveContact();activeMethod=method;context.contact.method=method;
   const c=await getComponents(),dark=context.theme==='dark';
   const card=parse(c[(method==='phone'?'phone':'telegram')+(dark?'Dark':'Light')]);
   const summary=card.children[1];
   summary.children[0].textContent=`${context.trip.from} → ${context.trip.to}`;
   summary.children[1].textContent=tripSummary(context.trip);
   const buttons=[...card.querySelectorAll('button')];
   buttons[0].addEventListener('click',()=>{saveContact();dialog.close();focusForm()});
   buttons[1].classList.add('wt-method');buttons[2].classList.add('wt-method');
   buttons[1].setAttribute('aria-pressed',String(method==='phone'));buttons[2].setAttribute('aria-pressed',String(method==='telegram'));
   buttons[1].addEventListener('click',()=>secondStep('phone'));buttons[2].addEventListener('click',()=>secondStep('telegram'));
   const inputs=card.querySelectorAll('input');
   const contact=inputs[0];contact.dataset.contact='';contact.value=context.contact[method]||'';contact.required=true;
   contact.autocomplete=method==='phone'?'tel':'off';contact.setAttribute('aria-label',method==='phone'?'Номер телефона':'Имя пользователя или ссылка Telegram');
   inputs[1]?.setAttribute('data-optional','name');inputs[2]?.setAttribute('data-optional','comment');
   for(const input of inputs){if(input.dataset.optional)input.value=context.contact[input.dataset.optional]||'';input.addEventListener('input',saveContact)}
   buttons.at(-1).addEventListener('click',submitRequest);
   showDialog(card.outerHTML,{label:'Шаг 2 — способ ответа',kind:'form',args:{method}});
   // outerHTML copies markup, so listeners are attached to the live card itself.
   dialog.firstElementChild.replaceWith(card);
   contact.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();submitRequest()}});
   card.querySelector('a')?.addEventListener('click',e=>{e.preventDefault();toast('Рабочий Telegram диспетчера будет подключён после получения контактов.')});
   contact.focus({preventScroll:true});
  }catch{toast('Не удалось загрузить следующий шаг. Попробуйте ещё раз.')}
 }
 async function submitRequest(){
  if(submitting)return;
  saveContact();
  const input=dialog.querySelector('[data-contact]');
  if(!validContact(activeMethod,input.value)){
   fieldError(input,activeMethod==='phone'?'Проверьте формат номера, чтобы диспетчер смог дозвониться':'Укажите @username или ссылку t.me/username');return;
  }
  submitting=true;
  const c=await getComponents(),dark=context.theme==='dark';
  const button=[...dialog.querySelectorAll('button')].at(-1);
  const original=button.cloneNode(true),loading=parse(c[dark?'loadingDark':'loadingLight']);
  button.replaceWith(loading);dialog.setAttribute('aria-busy','true');
  await new Promise(resolve=>setTimeout(resolve,650));
  submitting=false;dialog.removeAttribute('aria-busy');
  if(!dialog.open)return;
  // Only a local demonstration. No fetch/POST, messaging service or lead endpoint.
  if(!navigator.onLine){
   const alert=parse(c[dark?'networkErrorDark':'networkErrorLight']);loading.before(alert);
   original.textContent='Повторить отправку';original.addEventListener('click',()=>{alert.remove();submitRequest()});loading.replaceWith(original);return;
  }
  const success=parse(c[dark?'successDark':'successLight']);
  const rows=success.querySelectorAll('div.flex.justify-between');
  if(rows[0])rows[0].lastElementChild.textContent=`${context.trip.from} → ${context.trip.to}`;
  if(rows.length===3)rows[1].lastElementChild.textContent=tripSummary(context.trip);
  if(rows.length)rows[rows.length-1].lastElementChild.textContent=activeMethod==='phone'?`Позвонить мне (${input.value})`:`Telegram (${input.value})`;
  showDialog(success.outerHTML,{label:'Демонстрация — запрос принят',kind:'success'});
  dialog.querySelector('a')?.addEventListener('click',e=>{e.preventDefault();dialog.close();navigate('home')});
  dialog.querySelector('a[href="#telegram"]')?.addEventListener('click',e=>{e.preventDefault();toast('Контакт диспетчера пока не предоставлен.')});
 }
 async function openGeography(args={}){
  const c=await getComponents(),card=parse(c.routeComposer);
  const routeForm=card.querySelector('form'),from=routeForm.elements.from,to=routeForm.elements.to;
  from.value=args.from??readTrip().from??'';to.value=args.to??readTrip().to??'';
  const state=()=>({from:from.value,to:to.value});
  card.querySelector('[aria-label="Закрыть выбор маршрута"]').addEventListener('click',()=>dialog.close());
  routeForm.addEventListener('input',()=>{overlay={kind:'geography',args:state()};send('draft')});
  routeForm.addEventListener('submit',event=>{
   event.preventDefault();
   const trip={...readTrip(),from:from.value.trim(),to:to.value.trim()};
   const error=validateTrip(trip,{hasDate:false});
   if(error){fieldError(error.field==='from'?from:to,error.message);return}
   context.trip={...trip,fromRegion:'',toRegion:''};hydrate();dialog.close();send('draft');
   form?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
   (fields.date||fields.from)?.focus({preventScroll:true});
  });
  showDialog(card.outerHTML,{label:'Указать свой маршрут',note:false,kind:'geography',args:state()});
  dialog.firstElementChild.replaceWith(card);(from.value?to:from).focus({preventScroll:true});
 }
 if(form&&!reference){
  form.noValidate=true;
  fields.from?.setAttribute('aria-label','Откуда');fields.to?.setAttribute('aria-label','Куда');
  fields.date?.setAttribute('aria-label','Дата поездки');fields.passengers?.setAttribute('aria-label','Число пассажиров');
  const updateTrip=event=>{
   if(event.target===fields.soon&&fields.soon.checked&&fields.date)fields.date.value=localDateISO(new window.Date());
   if(event.target===fields.date&&fields.soon)fields.soon.checked=false;
   context.trip=readTrip();hydrate();send('draft');
  };
  form.addEventListener('input',updateTrip);
  form.addEventListener('change',updateTrip);
  form.addEventListener('submit',event=>{
   event.preventDefault();context.trip=readTrip();
   const error=validateTrip(context.trip,{hasDate:Boolean(fields.date)});
   if(error){fieldError(fields[error.field],error.message);return}
   document.querySelectorAll('[data-field-error]').forEach(e=>e.remove());secondStep();
  });
  const swap=form.querySelector('button[type=button]');
  swap?.addEventListener('click',()=>{[fields.from.value,fields.to.value]=[fields.to.value,fields.from.value];[context.trip.fromRegion,context.trip.toRegion]=[context.trip.toRegion,context.trip.fromRegion];context.trip=readTrip();send('draft')});
 }
 if(!reference){
  setupMotion(window);
  for(const detail of document.querySelectorAll('details'))detail.addEventListener('toggle',()=>send('draft'));
  const editing=()=>{document.body.dataset.editing=String(matchMedia('(max-width: 767px)').matches&&/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName||''))};
  document.addEventListener('focusin',editing);document.addEventListener('focusout',()=>setTimeout(editing,0));
  let scrollTimer;addEventListener('scroll',()=>{clearTimeout(scrollTimer);scrollTimer=setTimeout(()=>send('draft'),100)},{passive:true});
  document.addEventListener('click',event=>{
   const button=event.target.closest('button'),link=event.target.closest('a');
   if(button&&!button.closest('dialog')){
    const label=button.getAttribute('aria-label')||'',text=button.textContent;
    if(/Открыть меню/.test(label))navigate('menu');
    else if(/Закрыть меню/.test(label))send('close-menu');
    else if(label==='Оформление')openOverlay('theme');
    else if(label==='Связаться с White Transfer')openOverlay('contact');
    else if(/Переключить/.test(label))send('theme',{theme:context.theme==='dark'?'light':'dark',scroll:window.scrollY});
    else if(/Светлая|Тёмная|Устройство|Как на устройстве/.test(text))send('theme',{theme:/Тёмная/.test(text)?'dark':/Светлая/.test(text)?'light':'system',scroll:window.scrollY});
    else if(/Подробнее/.test(text)&&button.closest('article'))openOverlay('conditions',{title:button.closest('article').querySelector('h3')?.textContent});
    else if(/Читать полностью|Открыть источник/.test(text)){
     const card=button.closest('article');openOverlay(/источник/.test(text)?'source':'review',{title:card?.querySelector('[class*=font-title]')?.textContent||'Демонстрационный отзыв',text:card?.querySelector('p')?.textContent||''});
    }else if(/Все вопросы/.test(text))openOverlay('faq');
   }
   if(!link||link.closest('dialog'))return;
   const href=link.getAttribute('href')||'',text=link.textContent.trim();
   if(href.startsWith('tel:')||href==='#telegram'||href==='#tg-direct'){
    event.preventDefault();toast('Контакты диспетчера пока не предоставлены. В демонстрации звонки и сообщения отключены.');return;
   }
   if(href==='#route-donetsk') {event.preventDefault();context.trip={...readTrip(),from:'Ростов-на-Дону',to:'Донецк'};hydrate();send('navigate',{page:'route'});return}
   if(['#route-lugansk','#route-mariupol','#route-taganrog'].includes(href)){event.preventDefault();if(fields.from){const pair=href==='#route-taganrog'?['Таганрог','Донецк']:['Ростов-на-Дону',href==='#route-lugansk'?'Луганск':'Мариуполь'];[fields.from.value,fields.to.value]=pair;send('draft');focusForm()}else navigate('home','form');return}
   if(['#geo-search','#geo','#other-towns'].includes(href)){event.preventDefault();openGeography().catch(()=>toast('Город можно ввести вручную в форме.'));return}
   if(['#service-role','#legal-details','#privacy','#consent','#payment-cancel','#documents'].includes(href)){event.preventDefault();openOverlay('documents',{id:href.slice(1)});return}
   if(href==='#'){
    event.preventDefault();
    if(/Узнать стоимость/.test(text)){if(context.page==='menu')send('close-menu',{anchor:'form'});else focusForm()}
    else if(link.querySelector('[data-brand-logo]'))navigate('home');
    else toast('Документы и условия будут опубликованы после согласования с заказчицей.');
    return;
   }
   if(/^#/.test(href)){
    event.preventDefault();const id=href.slice(1);
    if(context.page==='menu'){send('navigate',{page:'home',anchor:id});return}
    const section=document.getElementById(id);
    if(section)section.scrollIntoView({block:'start'});
    else if(context.page==='home')openSection(id).catch(()=>toast('Раздел временно недоступен.'));
    else navigate('home',id);
   }
  });
  addEventListener('message',event=>{
   if(event.source!==parent||!event.data?.whiteTransfer||event.data.type!=='context')return;
   if(location.origin!=='null'&&event.origin!==location.origin)return;
   context={...context,...event.data};hydrate();
   if(Array.isArray(context.view?.details))document.querySelectorAll('details').forEach((detail,index)=>{detail.open=context.view.details.includes(index)});
   if(context.page==='menu'){
    for(const button of document.querySelectorAll('button')){
     const text=button.textContent,preference=/Устройство|Как на устройстве/.test(text)?'system':/Светлая/.test(text)?'light':/Тёмная/.test(text)?'dark':null;
     if(preference){
      const selected=(context.preference||context.theme)===preference,dark=context.theme==='dark';
      button.setAttribute('aria-pressed',String(selected));
      button.classList.remove('bg-surface-container','bg-dark-surface-container-high','shadow-xs','text-on-surface','text-on-surface-variant','text-dark-on-surface','text-dark-on-surface-variant');
      if(selected)button.classList.add(dark?'bg-dark-surface-container-high':'bg-surface-container','shadow-xs');
      button.classList.add(dark?(selected?'text-dark-on-surface':'text-dark-on-surface-variant'):(selected?'text-on-surface':'text-on-surface-variant'));
     }
    }
   }
   const restore=context.view?.overlay;
   if(restore&&!dialog?.open){if(restore.kind==='form')secondStep(restore.args?.method);else if(restore.kind==='geography')openGeography(restore.args);else if(!['theme','success'].includes(restore.kind))openOverlay(restore.kind,restore.args)}
   const anchor=context.anchor;
   if(anchor==='form')focusForm();
   else if(anchor){
    if(['other-towns','geo','geo-search'].includes(anchor))openGeography();
    else if(['service-role','legal-details','privacy','consent','payment-cancel','documents'].includes(anchor))openDocument(anchor);
    else {const target=document.getElementById(anchor);if(target)target.scrollIntoView({block:'start'});else openSection(anchor).catch(()=>{})}
   }
   else if(context.scroll)scrollTo({top:context.scroll,behavior:'instant'});
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&context.page==='menu')send('close-menu')});
  send('ready');
 }else {
  document.querySelectorAll('form').forEach(f=>f.addEventListener('submit',e=>e.preventDefault()));
  document.addEventListener('click',event=>{const link=event.target.closest('a');if(link&&/^(tel:|#telegram|#tg-direct)/.test(link.getAttribute('href')||'')){event.preventDefault();toast('Контакты диспетчера пока не предоставлены.')}});
 }
}
if(typeof window!=='undefined')initializeScreen(window);
