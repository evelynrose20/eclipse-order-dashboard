import {parseExpression} from './dice-expression.js';
const shapes=new Set(['circle','cone','line','rectangle','donut','draw','fog','wall','light']);
const pos=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1;
export function validateTacticalState(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||typeof value.snap!=='boolean'||!['yalms','feet','squares'].includes(value.unit)||typeof value.scale!=='number'||!Number.isFinite(value.scale)||value.scale<.1||value.scale>100||!Array.isArray(value.overlays)||value.overlays.length>100)return null;
 const overlays=[];
 for(const r of value.overlays){
  if(!r||!shapes.has(r.kind)||!['x','y','ex','ey'].every(k=>pos(r[k]))||typeof r.hidden!=='boolean')return null;
  if(r.resolveRound!=null&&(!Number.isInteger(r.resolveRound)||r.resolveRound<1||r.resolveRound>100000))return null;
  if(r.damage!=null&&(!Number.isInteger(r.damage)||r.damage<0||r.damage>999999))return null;
  overlays.push({kind:r.kind,x:r.x,y:r.y,ex:r.ex,ey:r.ey,hidden:r.hidden,...(r.resolveRound!=null?{resolveRound:r.resolveRound,damage:r.damage||0}:{})});
 }
 const tokens={};
 if(value.tokens!==undefined){
  if(!value.tokens||typeof value.tokens!=='object'||Array.isArray(value.tokens)||Object.keys(value.tokens).length>200)return null;
  for(const [id,m] of Object.entries(value.tokens)){
   if(!/^[a-f0-9-]{36}$/.test(id)||!m||typeof m.portrait!=='string'||m.portrait.length>1200||m.portrait&&!/^https:\/\/[^\s"'<>]+$/.test(m.portrait)||![.75,1,1.5,2].includes(m.size)||!Number.isFinite(m.facing)||m.facing<0||m.facing>=360)return null;
   const initiativeBonus=m.initiativeBonus??0,mp=m.mp??0,maxMp=m.maxMp??0,vision=m.vision??6;
   if(![initiativeBonus,mp,maxMp,vision].every(Number.isInteger)||Math.abs(initiativeBonus)>100||mp<0||mp>maxMp||maxMp>999999||vision<0||vision>100)return null;
   const effects=m.effects??[],abilities=m.abilities??[];
   if(!Array.isArray(effects)||effects.length>20||effects.some(e=>!e||typeof e.name!=='string'||!e.name.trim()||e.name.length>50||!Number.isInteger(e.until)||e.until<1||e.until>100000))return null;
   if(!Array.isArray(abilities)||abilities.length>20||abilities.some(a=>!a||typeof a.name!=='string'||!a.name.trim()||a.name.length>60||typeof a.formula!=='string'||a.formula.length>120||!['attack','damage','healing','custom'].includes(a.kind)))return null;
   try{for(const a of abilities)parseExpression(a.formula)}catch{return null}
   tokens[id]={portrait:m.portrait,size:m.size,facing:m.facing,initiativeBonus,mp,maxMp,vision,hidden:m.hidden===true,effects:effects.map(({name,until})=>({name,until})),abilities:abilities.map(({name,formula,kind})=>({name,formula,kind}))};
  }
 }
 return {lighting:value.lighting===true,snap:value.snap,unit:value.unit,scale:value.scale,overlays,...(value.playerMove!==undefined?{playerMove:value.playerMove===true}:{}),...(value.tokens!==undefined?{tokens}:{})};
}
export function tacticalView(raw,director){
 let value;try{const saved=typeof raw==='string'?JSON.parse(raw):raw;value=validateTacticalState(saved&&{...saved,overlays:saved.overlays})}catch{}
 value=value||{snap:false,unit:'yalms',scale:1,overlays:[]};
 const {tokens,...publicState}=value;return {...publicState,...(director&&tokens?{tokens}:{}),overlays:value.overlays.filter(r=>director||!r.hidden)};
}
