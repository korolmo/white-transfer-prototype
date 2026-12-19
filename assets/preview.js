import {screenName,validPages} from './model.mjs?v=4';
const frame=document.getElementById('screen');
const viewport=matchMedia('(max-width: 767px)');
const systemScheme=matchMedia('(prefers-color-scheme: dark)');
let savedTheme;
try{savedTheme=localStorage.getItem('wt-theme')}catch{}
const initial=new URLSearchParams(location.hash.slice(1));
let preference=['dark','light'].includes(initial.get('theme'))?initial.get('theme'):['dark','light'].includes(savedTheme)?savedTheme:'system';
let theme=preference==='system'?(systemScheme.matches?'dark':'light'):preference;
let page='home',returnPage='home',anchor='',scroll=0;
const views={};
let transitionDuration=180;
let hasLoaded=false;
let trip={},contact={method:'phone',phone:'',telegram:'',name:'',comment:''};
function render(){
 const query=new URLSearchParams(location.hash.slice(1));
 if(query.has('section'))anchor=query.get('section');
 page=validPages.has(query.get('page'))?query.get('page'):'home';
 const requested=query.get('theme');if(['dark','light'].includes(requested))theme=requested;
 document.documentElement.dataset.theme=theme;
 const next=`screens/${screenName(page,viewport.matches,theme)}.html?v=4`;
 if(frame.getAttribute('src')!==next){transitionDuration=page==='menu'?240:180;frame.src=next}else sendContext();
}
frame.addEventListener('load',()=>{
 if(hasLoaded&&!matchMedia('(prefers-reduced-motion: reduce)').matches)frame.animate([{opacity:.6},{opacity:1}],{duration:transitionDuration,easing:'ease-out'});
 hasLoaded=true;
});
function sendContext(){frame.contentWindow?.postMessage({whiteTransfer:true,type:'context',page,theme,preference,trip,contact,view:views[page]||{},anchor,scroll,returnPage},location.origin==='null'?'*':location.origin);anchor='';scroll=0}
function navigate(next,{target='',position=0}={}){
 anchor=target;scroll=position;
 const hash=new URLSearchParams({page:next,theme}).toString();
 if(location.hash.slice(1)===hash)render();else location.hash=hash;
}
addEventListener('message',event=>{
 if(event.source!==frame.contentWindow||!event.data?.whiteTransfer)return;
 if(location.origin!=='null'&&event.origin!==location.origin)return;
 const message=event.data;
 if(message.type==='ready'){sendContext();return}
 if(message.trip)trip=message.trip;
 if(message.contact)contact=message.contact;
 if(message.view)views[page]=message.view;
 if(message.type==='theme'){
  preference=['light','dark'].includes(message.theme)?message.theme:'system';
  theme=preference==='system'?(systemScheme.matches?'dark':'light'):preference;
  try{localStorage.setItem('wt-theme',preference)}catch{}
  navigate(page,{position:message.scroll||0});
 }else if(message.type==='navigate'){
  if(message.page==='menu')returnPage=page==='route'?'route':'home';
  navigate(validPages.has(message.page)?message.page:'home',{target:message.anchor||''});
 }else if(message.type==='close-menu')navigate(returnPage,{target:message.anchor||'',position:message.anchor?0:views[returnPage]?.scroll||0});
});
viewport.addEventListener('change',()=>{scroll=views[page]?.scroll||0;if(page==='menu'&&!viewport.matches)navigate(returnPage);else render()});
systemScheme.addEventListener('change',()=>{if(preference==='system'){theme=systemScheme.matches?'dark':'light';navigate(page,{position:views[page]?.scroll||0})}});
addEventListener('hashchange',render);render();
