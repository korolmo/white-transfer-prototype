import {test} from 'node:test';
import assert from 'node:assert/strict';
import {setupMotion} from '../public/assets/motion.mjs';
test('reduced motion and data saving skip observation and animation entirely',()=>{
 for(const [reduced,saveData]of [[true,false],[false,true]]){
  const win={matchMedia:()=>({matches:reduced}),navigator:{connection:{saveData}},get IntersectionObserver(){throw new Error('Should not observe')}};
  assert.equal(typeof setupMotion(win),'function');
 }
});
test('only visible cards animate, stopping motion cancels active animations',()=>{
 const changes=new EventTarget();
 const observed=new Set(),calls=[],cancelled=[];
 let report;
 const cards=['route','review'].map(name=>({
  animate(){calls.push(name);return {finished:Promise.resolve(),cancel(){cancelled.push(name)}}}
 }));
 const host=new EventTarget();
 Object.assign(host,{
  navigator:{},matchMedia:()=>changes,document:{querySelectorAll:()=>cards},Element:class{animate(){}},
  IntersectionObserver:class{
   constructor(callback){report=callback}
   observe(node){observed.add(node)}
   unobserve(node){observed.delete(node)}
   disconnect(){observed.clear()}
  }
 });
 setupMotion(host);
 report([{target:cards[0],isIntersecting:true},{target:cards[1],isIntersecting:false}]);
 assert.deepEqual(calls,['route']);
 assert.deepEqual([...observed],[cards[1]]);
 changes.matches=true;changes.dispatchEvent(new Event('change'));
 assert.deepEqual(cancelled,['route']);assert.equal(observed.size,0);
});
