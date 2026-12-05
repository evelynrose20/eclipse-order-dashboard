import {movementDistance} from './movement-budget.js';
export const AREA_SHAPES=['circle','cone','line','rectangle','donut','draw'];
const valid=p=>p&&[p.x,p.y].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1);
export function abilityArea(entry,origin,ground,cols,rows,scale,custom=false){
 if(!valid(origin)||!valid(ground))return null;
 const kind=entry.areaShape||'circle',size=entry.radius;
 if(!AREA_SHAPES.includes(kind)||!(size>0)||!(scale>0))return null;
 const anchored=['cone','line'].includes(kind),start=anchored?origin:ground;
 if(movementDistance(origin,ground,cols,rows,scale)>entry.range+1e-8)return null;
 let dx=anchored?(ground.x-origin.x)*cols:custom?(ground.end?.x-ground.x)*cols:1,dy=anchored?(ground.y-origin.y)*rows:custom?(ground.end?.y-ground.y)*rows:0;
 if(!Number.isFinite(dx)||!Number.isFinite(dy)){dx=kind==='rectangle'?Math.SQRT1_2:1;dy=kind==='rectangle'?Math.SQRT1_2:0}
 if(kind==='rectangle'&&!custom){dx=Math.SQRT1_2;dy=Math.SQRT1_2}
 const length=Math.hypot(dx,dy);
 if(anchored&&!length)return null;
 if(custom&&valid(ground.end)&&!anchored){dx=(ground.end.x-start.x)*cols;dy=(ground.end.y-start.y)*rows}
 const distance=Math.hypot(dx,dy),extent=custom&&(anchored||valid(ground.end))?Math.min(size/scale,distance):size/scale;
 if(extent<=0)return null;
 const factor=extent/(distance||1);
 if(!distance){dx=1;dy=0}
 const ex=start.x+dx*factor/cols,ey=start.y+dy*factor/rows;
 // Coordinates may extend beyond the visible battlefield; clipping is visual only.
 return {kind,x:start.x,y:start.y,ex,ey,hidden:false,areaAbility:true};
}
