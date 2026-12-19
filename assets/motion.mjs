/* One observer, one animation per card. Content remains visible without JS. */
export function setupMotion(win){
 const reduced=win.matchMedia('(prefers-reduced-motion: reduce)');
 if(reduced.matches||win.navigator.connection?.saveData||!win.IntersectionObserver||typeof win.Element.prototype.animate!=='function')return ()=>{};
 const elements=[...win.document.querySelectorAll('#routes a[href^="#route-"],#conditions article,#how li,#reviews article')];
 if(!elements.length)return ()=>{};
 const active=new Set();let remaining=elements.length;
 const observer=new win.IntersectionObserver(entries=>{
  for(const entry of entries){
   if(!entry.isIntersecting)continue;
   observer.unobserve(entry.target);remaining--;
   if(!reduced.matches){
    const animation=entry.target.animate([{opacity:.55,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:280,easing:'cubic-bezier(.2,0,0,1)',fill:'none'});
    active.add(animation);animation.finished.catch(()=>{}).finally(()=>active.delete(animation));
   }
  }
  if(remaining===0)observer.disconnect();
 },{threshold:.12});
 const stop=()=>{observer.disconnect();for(const animation of active)animation.cancel();active.clear();reduced.removeEventListener('change',onChange)};
 const onChange=()=>{if(reduced.matches)stop()};
 elements.forEach(element=>observer.observe(element));reduced.addEventListener('change',onChange);win.addEventListener('pagehide',stop,{once:true});
 return stop;
}
