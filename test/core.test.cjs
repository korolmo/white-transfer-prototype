const {test}=require('node:test');
const assert=require('node:assert/strict');
const core=require('../public/core.js');
test('place comparison ignores case, repeated spaces and ё',()=>{
 assert.equal(core.samePlace('  Орёл ','орел'),true);
 assert.equal(core.samePlace('Донецк, ДНР','Донецк, Ростовская область'),false);
});
test('phone accepts common formatting and international numbers',()=>{
 for(const v of ['+7 (999) 123-45-67','8 999 123 45 67','+380501234567'])assert.equal(core.phone(v),true,v);
 for(const v of ['123','+7abc9991234567','https://spam.example',''])assert.equal(core.phone(v),false,v);
});
test('Telegram accepts handles and profile URLs only',()=>{
 for(const v of ['@white_transfer_demo','white_transfer_demo','https://t.me/white_transfer_demo'])assert.equal(core.telegram(v),true,v);
 for(const v of ['https://t.me.evil.test/white_transfer_demo','javascript:alert(1)','123',''])assert.equal(core.telegram(v),false,v);
});
test('search preserves same-named source records',()=>{
 const entries=[{id:'a',name:'Белогорск'},{id:'b',name:'Белогорск'},{id:'c',name:'Орёл'}];
 assert.deepEqual(core.search(entries,'БЕЛОГОРСК').map(v=>v.id),['a','b']);
 assert.deepEqual(core.search(entries,'орел').map(v=>v.id),['c']);
 assert.equal(core.search(entries,'неизвестно').length,0);
});
