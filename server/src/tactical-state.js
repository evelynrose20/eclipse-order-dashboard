const shapes=new Set(['circle','cone','line','rectangle','donut','draw','fog']);
const pos=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1;
export function validateTacticalState(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||typeof value.snap!=='boolean'||!['yalms','feet','squares'].includes(value.unit)||typeof value.scale!=='number'||!Number.isFinite(value.scale)||value.scale<.1||value.scale>100||!Array.isArray(value.overlays)||value.overlays.length>100)return null;
 const overlays=[];
 for(const r of value.overlays){
  if(!r||!shapes.has(r.kind)||!['x','y','ex','ey'].every(k=>pos(r[k]))||typeof r.hidden!=='boolean')return null;
  overlays.push({kind:r.kind,x:r.x,y:r.y,ex:r.ex,ey:r.ey,hidden:r.hidden});
 }
 return {snap:value.snap,unit:value.unit,scale:value.scale,overlays};
}
export function tacticalView(raw,director){
 let value;try{value=validateTacticalState(typeof raw==='string'?JSON.parse(raw):raw)}catch{}
 value=value||{snap:false,unit:'yalms',scale:1,overlays:[]};
 return {...value,overlays:value.overlays.filter(r=>director||!r.hidden)};
}
