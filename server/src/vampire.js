// Server-owned vampire need. Thirst rises by 1 point per hour, capped at 100.
export const RETIRED_GENERIC_CLASSES=new Set(['warrior','rogue','mage','healer','ranger','bard','blue-mage','beastmaster']);
export const vampireThirst=(value,updated,now=Date.now())=>Math.min(100,Math.max(0,Number(value)||0)+Math.max(0,(now-Date.parse(updated))/3600000||0));
export function vampireStatus(sheet,now=Date.now()){
 if(sheet.subclass_id!=='vampire')return null;
 const thirst=vampireThirst(sheet.blood_thirst,sheet.blood_thirst_at,now);
 return {thirst:Math.round(thirst*10)/10,condition:thirst>=80?'Ravenous':thirst>=50?'Thirsty':thirst>=25?'Restless':'Sated'};
}
export function vampireAction(sheet,action,now=Date.now()){
 const status=vampireStatus(sheet,now);if(!status)return {error:'vampire_subclass_required'};
 const thirst=vampireThirst(sheet.blood_thirst,sheet.blood_thirst_at,now);
 if(action==='feed'){
  if(thirst<25)return {error:'blood_thirst_too_low'};
  return {sheet:{...sheet,blood_thirst:Math.max(0,thirst-25),blood_thirst_at:new Date(now).toISOString()}};
 }
 if(action==='recover'){
  if(thirst>=50||thirst+20>100)return {error:'too_thirsty_to_recover'};
  const hp=Number(sheet.hp),max=Number(sheet.max_hp);
  if(!Number.isFinite(hp)||!Number.isFinite(max)||hp<=0||hp>=max)return {error:'recovery_unavailable'};
  return {sheet:{...sheet,hp:Math.min(max,hp+Math.max(1,Math.floor(max*.15))),blood_thirst:thirst+20,blood_thirst_at:new Date(now).toISOString()}};
 }
 return {error:'invalid_vampire_action'};
}
