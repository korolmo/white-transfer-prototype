import {test} from 'node:test';
import assert from 'node:assert/strict';
import {setupMotion} from '../public/assets/motion.mjs';
test('reduced motion and data saving skip observation and animation entirely',()=>{
 for(const [reduced,saveData]of [[true,false],[false,true]]){
  const win={matchMedia:()=>({matches:reduced}),navigator:{connection:{saveData}},get IntersectionObserver(){throw new Error('Should not observe')}};
  assert.equal(typeof setupMotion(win),'function');
 }
});
