export function validCombatPortrait(value){
 if(value==='')return true;
 if(typeof value!=='string'||value.length>1200||!/^https:\/\/[^\s"'<>]+$/.test(value))return false;
 try{const url=new URL(value);return url.protocol==='https:'&&!!url.hostname&&!url.username&&!url.password}catch{return false}
}
export function applyCharacterPortrait(meta,raw){
 let sheet;try{sheet=typeof raw==='string'?JSON.parse(raw):raw}catch{return meta}
 if(!sheet||!Object.hasOwn(sheet,'combat_token_portrait')||!validCombatPortrait(sheet.combat_token_portrait))return meta;
 return {...meta,portrait:sheet.combat_token_portrait};
}
