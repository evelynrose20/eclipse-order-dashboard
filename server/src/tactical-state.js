import {AREA_SHAPES} from './ability-area.js';
import {parseExpression} from './dice-expression.js';
const shapes=new Set(['circle','cone','line','rectangle','donut','draw','fog','wall','light']);
const pos=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1;
export function validateTacticalState(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||typeof value.snap!=='boolean'||!['yalms','feet','squares'].includes(value.unit)||typeof value.scale!=='number'||!Number.isFinite(value.scale)||value.scale<.1||value.scale>100||!Array.isArray(value.overlays)||value.overlays.length>100)return null;
 const overlays=[];
 for(const r of value.overlays){
  if(!r||!shapes.has(r.kind)||!['x','y'].every(k=>pos(r[k]))||!['ex','ey'].every(k=>r.areaAbility===true?Number.isFinite(r[k])&&Math.abs(r[k])<=20000:pos(r[k]))||typeof r.hidden!=='boolean')return null;
  if(r.resolveRound!=null&&(!Number.isInteger(r.resolveRound)||r.resolveRound<1||r.resolveRound>100000))return null;
  if(r.casterId!=null&&(typeof r.casterId!=='string'||! /^[a-f0-9-]{36}$/.test(r.casterId)||r.resolveRound==null))return null;
  if(r.damage!=null&&(!Number.isInteger(r.damage)||r.damage<0||r.damage>999999))return null;
  if(r.areaEffect!=null&&(!r.areaAbility||!r.resolveRound||typeof r.areaEffect.name!=='string'||!r.areaEffect.name.trim()||r.areaEffect.name.length>50||typeof r.areaEffect.description!=='string'||r.areaEffect.description.length>1000||!Number.isInteger(r.areaEffect.rounds)||r.areaEffect.rounds<1||r.areaEffect.rounds>100))return null;
  overlays.push({kind:r.kind,x:r.x,y:r.y,ex:r.ex,ey:r.ey,hidden:r.hidden,...(r.areaAbility===true?{areaAbility:true}:{}),...(r.areaEffect?{areaEffect:r.areaEffect}:{}),...(r.resolveRound!=null?{resolveRound:r.resolveRound,damage:r.damage||0,...(r.casterId?{casterId:r.casterId}:{})}:{})});
 }
 const tokens={};
 if(value.tokens!==undefined){
  if(!value.tokens||typeof value.tokens!=='object'||Array.isArray(value.tokens)||Object.keys(value.tokens).length>200)return null;
  for(const [id,m] of Object.entries(value.tokens)){
   if(!/^[a-f0-9-]{36}$/.test(id)||!m||typeof m.portrait!=='string'||m.portrait.length>1200||m.portrait&&!/^https:\/\/[^\s"'<>]+$/.test(m.portrait)||![.75,1,1.5,2].includes(m.size)||!Number.isFinite(m.facing)||m.facing<0||m.facing>=360)return null;
   const initiativeBonus=m.initiativeBonus??null,mp=m.mp??0,maxMp=m.maxMp??0,vision=m.vision??6;
   if(![mp,maxMp,vision].every(Number.isInteger)||(initiativeBonus!==null&&(!Number.isInteger(initiativeBonus)||Math.abs(initiativeBonus)>100))||mp<0||mp>maxMp||maxMp>999999||vision<0||vision>100)return null;
   const moveLimit=m.moveLimit??30,moveSpent=m.moveSpent??0,moveRound=m.moveRound??0,moveTurn=m.moveTurn??0;
   if(!Number.isFinite(moveLimit)||moveLimit<0||moveLimit>10000||!Number.isFinite(moveSpent)||moveSpent<0||moveSpent>10000||!Number.isInteger(moveRound)||moveRound<0||!Number.isInteger(moveTurn)||moveTurn<0)return null;
   const actionRound=m.actionRound??0,actionTurn=m.actionTurn??0,actionsUsed=m.actionsUsed??0;
   if(![actionRound,actionTurn,actionsUsed].every(n=>Number.isInteger(n)&&n>=0&&n<=100000))return null;
   const effects=m.effects??[],abilities=m.abilities??[];
   if(!Array.isArray(effects)||effects.length>20||effects.some(e=>!e||typeof e.name!=='string'||!e.name.trim()||e.name.length>50||typeof (e.description??'')!=='string'||(e.description??'').length>1000||!Number.isInteger(e.until)||e.until<1||e.until>100000))return null;
   if(!Array.isArray(abilities)||abilities.length>20||abilities.some(a=>!a||typeof a.name!=='string'||!a.name.trim()||a.name.length>60||typeof a.formula!=='string'||a.formula.length>120||!['attack','damage','healing','custom'].includes(a.kind)||!Number.isInteger(a.mpCost??0)||(a.mpCost??0)<0||(a.mpCost??0)>999999||!['none','self','target','ground'].includes(a.targetMode??(a.kind==='attack'?'target':'none'))||(a.range!=null&&(!Number.isFinite(a.range)||a.range<0||a.range>10000))))return null;
   const names=new Set();
   try{for(const a of abilities){
    parseExpression(a.formula);
    if(a.areaShape!=null&&!AREA_SHAPES.includes(a.areaShape))return null;
    if(names.has(a.name.trim().toLowerCase()))return null;names.add(a.name.trim().toLowerCase());
    if(!Number.isInteger(a.cooldown??0)||(a.cooldown??0)<0||(a.cooldown??0)>100||!Number.isInteger(a.readyRound??0)||(a.readyRound??0)<0||(a.readyRound??0)>100100)return null;
    if(!Number.isFinite(a.radius??0)||(a.radius??0)<0||(a.radius??0)>10000||a.targetMode==='ground'&&(!(a.radius>0)||a.range==null||a.kind==='attack'||a.effect?.persistent))return null;
    if(!Number.isInteger(a.castRounds??0)||(a.castRounds??0)<0||(a.castRounds??0)>20||typeof (a.reaction??false)!=='boolean'||a.reaction&&a.castRounds)return null;
    if(!Number.isInteger(a.castReady??0)||(a.castReady??0)<0||(a.castReady??0)>100100||!Number.isInteger(a.reactionRound??0)||(a.reactionRound??0)<0||(a.reactionRound??0)>100100)return null;
    if(a.damageFormula){if(a.kind!=='attack'||typeof a.damageFormula!=='string')return null;parseExpression(a.damageFormula)}
    if(a.effect!=null){const e=a.effect;if(!e||typeof e.name!=='string'||!e.name.trim()||e.name.length>50||typeof (e.description??'')!=='string'||(e.description??'').length>1000||!Number.isInteger(e.rounds??1)||(e.rounds??1)<1||(e.rounds??1)>100||typeof (e.persistent??false)!=='boolean')return null}
   }}catch{return null}
   tokens[id]={classInitialized:m.classInitialized===true,portrait:m.portrait,size:m.size,facing:m.facing,initiativeBonus,mp,maxMp,vision,moveLimit,moveSpent,moveRound,moveTurn,actionRound,actionTurn,actionsUsed,hidden:m.hidden===true,effects:effects.map(({name,until,description=''})=>({name,until,description})),abilities:abilities.map(({classKey,description,name,formula,kind,mpCost=0,targetMode=kind==='attack'?'target':'none',range=null,cooldown=0,readyRound=0,damageFormula='',effect=null,radius=0,areaShape='circle',castRounds=0,castReady=0,reaction=false,reactionRound=0})=>({...(typeof classKey==='string'&&classKey.length<=100?{classKey}:{}),...(typeof description==='string'?{description:description.slice(0,1200)}:{}),name,formula,kind,mpCost,targetMode,range,cooldown,readyRound,damageFormula,radius,areaShape,castRounds,castReady,reaction,reactionRound,effect:effect?{name:effect.name.trim(),description:effect.description??'',rounds:effect.rounds??1,persistent:effect.persistent===true}:null}))};
  }
 }
 return {...(value.actionEconomy!==undefined?{actionEconomy:value.actionEconomy===true}:{}),...(value.lighting!==undefined?{lighting:value.lighting===true}:{}),snap:value.snap,unit:value.unit,scale:value.unit==='yalms'&&value.scale===1?5:value.scale,overlays,...(value.playerMove!==undefined?{playerMove:value.playerMove===true}:{}),...(value.tokens!==undefined?{tokens}:{})};
}
export function tacticalView(raw,director){
 let value;try{const saved=typeof raw==='string'?JSON.parse(raw):raw;value=validateTacticalState(saved&&{...saved,overlays:saved.overlays})}catch{}
 value=value||{snap:false,unit:'yalms',scale:5,overlays:[]};
 const {tokens,...publicState}=value;return {...publicState,playerMove:value.playerMove!==false,...(director&&tokens?{tokens}:{}),overlays:value.overlays.filter(r=>director||!r.hidden)};
}

export function positionOf(c,cols,rows){
 if(c.pos_x!=null&&c.pos_y!=null)return {x:Number(c.pos_x),y:Number(c.pos_y)};
 if(c.tile_x!=null&&c.tile_y!=null)return {x:(Number(c.tile_x)+.5)/cols,y:(Number(c.tile_y)+.5)/rows};
 return null;
}
export function containsOverlay(r,p,cols,rows){
 if(!p)return false;
 const x=(p.x-r.x)*cols,y=(p.y-r.y)*rows,dx=(r.ex-r.x)*cols,dy=(r.ey-r.y)*rows,d=Math.hypot(x,y),radius=Math.hypot(dx,dy);
 if(['fog','rectangle'].includes(r.kind))return p.x>=Math.min(r.x,r.ex)&&p.x<=Math.max(r.x,r.ex)&&p.y>=Math.min(r.y,r.ey)&&p.y<=Math.max(r.y,r.ey);
 if(r.kind==='circle'||r.kind==='light')return d<=radius;
 if(r.kind==='donut')return d<=radius&&d>=radius/2;
 if(r.kind==='cone')return d<=radius&&(d===0||(x*dx+y*dy)/(d*radius)>=Math.SQRT1_2);
 if(['line','draw'].includes(r.kind)&&radius){const t=(x*dx+y*dy)/(radius*radius);return t>=0&&t<=1&&Math.abs(x*dy-y*dx)/radius<=(r.kind==='draw'?.025:.175)}
 return false;
}
function blocked(a,b,w){
 const cross=(x,y,z)=>(y.x-x.x)*(z.y-x.y)-(y.y-x.y)*(z.x-x.x);
 const c={x:w.x,y:w.y},d={x:w.ex,y:w.ey};
 return cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0;
}
export function visiblePosition(p,observers,state,cols,rows){
 if(!p)return false;
 if(state.overlays.some(r=>r.kind==='fog'&&containsOverlay(r,p,cols,rows)))return false;
 if(!state.lighting)return true;
 const walls=state.overlays.filter(r=>r.kind==='wall');
 const lit=state.overlays.some(r=>r.kind==='light'&&containsOverlay(r,p,cols,rows)&&!walls.some(w=>blocked(r,p,w)));
 return observers.some(o=>!walls.some(w=>blocked(o,p,w))&&(lit||Math.hypot((o.x-p.x)*cols,(o.y-p.y)*rows)<=o.vision));
}
