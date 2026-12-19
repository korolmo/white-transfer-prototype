const screens=await(await fetch('assets/screens.json?v=3')).json();
const choice=document.getElementById('choice'),frame=document.getElementById('preview');
let interactive=false;
for(const [key,value]of Object.entries(screens)){const option=document.createElement('option');option.value=key;option.textContent=value.title;choice.append(option)}
function show(){
 const key=choice.value;
 const mobile=/mobile|menu|request|geography/.test(key);
 frame.width=mobile?'390':'1440';frame.height=mobile?'884':'1024';
 const direct=`screens/${key}.html?reference=1&v=3`;
 document.getElementById('direct').href=direct;
 const canInteract=/^(home|route|menu)-/.test(key);
 frame.src=interactive&&canInteract?`index.html?v=3#page=${key.split('-')[0]}&theme=${key.endsWith('-dark')?'dark':'light'}`:direct;
 document.getElementById('description').textContent=screens[key].title+(interactive&&!canInteract?' — лист состояний, доступен в режиме макета.':'');
 document.getElementById('reference').setAttribute('aria-pressed',String(!interactive));document.getElementById('interactive').setAttribute('aria-pressed',String(interactive));
}
choice.addEventListener('change',show);
for(const id of ['reference','interactive'])document.getElementById(id).addEventListener('click',()=>{interactive=id==='interactive';show()});
for(const button of document.querySelectorAll('[data-width]'))button.addEventListener('click',()=>{frame.width=button.dataset.width});
show();
