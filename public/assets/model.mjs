export const validPages=new Set(['home','route','menu']);
export function localDateISO(date=new Date()){
 return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
export function screenName(page,mobile,theme){
 const safePage=validPages.has(page)?page:'home';
 const safeTheme=theme==='dark'?'dark':'light';
 return safePage==='menu'?`menu-${safeTheme}`:`${safePage}-${mobile?'mobile':'desktop'}-${safeTheme}`;
}
export function validateTrip(trip,{hasDate=true,today}={}){
 if(!trip.from?.trim())return {field:'from',message:'Укажите город отправления'};
 if(!trip.to?.trim())return {field:'to',message:'Укажите город прибытия'};
 if(trip.from.trim().toLocaleLowerCase('ru')===trip.to.trim().toLocaleLowerCase('ru'))return {field:'to',message:'Укажите разные пункты отправления и прибытия'};
 if(hasDate&&!trip.soon&&!trip.date)return {field:'date',message:'Выберите дату или ближайший выезд'};
 if(hasDate&&!trip.soon&&trip.date){
  today??=localDateISO();
  if(!/^\d{4}-\d{2}-\d{2}$/.test(trip.date)||Number.isNaN(Date.parse(trip.date))||new Date(trip.date).toISOString().slice(0,10)!==trip.date||trip.date<today)return {field:'date',message:'Выберите сегодняшнюю или будущую дату'};
 }
 return null;
}
export function validContact(method,value){
 if(method==='telegram')return /^(?:@|https?:\/\/t\.me\/|t\.me\/)?[a-z][a-z\d_]{4,31}$/i.test(value.trim());
 const digits=value.replace(/\D/g,'');
 return /^\+?[\d\s()\-]+$/.test(value.trim())&&digits.length>=10&&digits.length<=15;
}
export function tripSummary(trip){
 const date=trip.date?trip.date.split('-').reverse().join('.'):'';
 return `${trip.soon?'Ближайший выезд'+(date?', '+date:''):date||'Дата уточняется'} • ${trip.passengers==='5'?'5+':trip.passengers||'1'} пасс.`;
}
