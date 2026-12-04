const shapes=new Set(['circle','cone','line','rectangle','donut','draw']);
const pos=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1;
export function validateTacticalState(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||typeof value.snap!=='boolean'||!['yalms','feet','squares'].includes(value.unit)||typeof value.scale!=='number'||!Number.isFinite(value.scale)||value.scale<.1||value.scale>100||!Array.isArray(value.overlays)||value.overlays.length>100)return null;
 const overlays=[];
 for(const r of value.overlays){
  if(!r||!shapes.has(r.kind)||!['x','y','ex','ey'].every(k=>pos(r[k]))||typeof r.hidden!=='boolean')return null;
  overlays.push({kind:r.kind,x:r.x,y:r.y,ex:r.ex,ey:r.ey,hidden:r.hidden});
 }
 const tokens={};
 if(value.tokens!==undefined){
  if(!value.tokens||typeof value.tokens!=='object'||Array.isArray(value.tokens)||Object.keys(value.tokens).length>200)return null;
  for(const [id,m] of Object.entries(value.tokens)){
   if(!/^[a-f0-9-]{36}$/.test(id)||!m||typeof m.portrait!=='string'||m.portrait.length>1200||m.portrait&&!/^https:\/\/[^\s"'<>]+$/.test(m.portrait)||![.75,1,1.5,2].includes(m.size)||!Number.isFinite(m.facing)||m.facing<0||m.facing>=360)return null;
   tokens[id]={portrait:m.portrait,size:m.size,facing:m.facing};
  }
 }
 return {snap:value.snap,unit:value.unit,scale:value.scale,overlays,...(value.playerMove!==undefined?{playerMove:value.playerMove===true}:{}),...(value.tokens!==undefined?{tokens}:{})};
}
export function tacticalView(raw,director){
 let value;try{const saved=typeof raw==='string'?JSON.parse(raw):raw;value=validateTacticalState(saved&&{...saved,overlays:Array.isArray(saved.overlays)?saved.overlays.filter(r=>r?.kind!=='fog'):saved.overlays})}catch{}
 value=value||{snap:false,unit:'yalms',scale:1,overlays:[]};
 const {tokens,...publicState}=value;return {...publicState,...(director&&tokens?{tokens}:{}),overlays:value.overlays.filter(r=>director||!r.hidden)};
}
