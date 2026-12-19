(function(root){
  'use strict';
  const normalize=value=>value.trim().toLocaleLowerCase('ru').replaceAll('ё','е').replace(/\s+/g,' ');
  const phone=value=>/^[+\d\s()\-]+$/.test(value.trim())&&/^\d{8,15}$/.test(value.replace(/\D/g,''));
  const telegram=value=>/^@?[a-z][a-z0-9_]{4,31}$/i.test(value.trim())||/^https:\/\/t\.me\/[a-z][a-z0-9_]{4,31}\/?$/i.test(value.trim());
  const samePlace=(from,to)=>normalize(from)===normalize(to);
  const search=(entries,query)=>entries.filter(entry=>normalize(entry.name).includes(normalize(query)));
  const api=Object.freeze({normalize,phone,telegram,samePlace,search});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.WhiteTransfer=api;
})(typeof globalThis!=='undefined'?globalThis:this);
