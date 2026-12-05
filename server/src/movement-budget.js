export function movementDistance(a,b,cols,rows,scale=1){
 return Math.ceil(Math.hypot((a.x-b.x)*cols,(a.y-b.y)*rows)*scale*100-1e-8)/100;
}
export function movementRemaining(meta,round,turn){
 const limit=meta?.moveLimit??30;
 return Math.max(0,Math.round((limit-(meta?.moveRound===round&&meta?.moveTurn===turn?(meta.moveSpent||0):0))*100)/100);
}
export function movementBlocked(a,b,overlays){
 const cross=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
 return overlays.some(w=>{
  if(w.kind!=='wall'&&!(w.kind==='door'&&!w.open))return false;
  const c={x:w.x,y:w.y},d={x:w.ex,y:w.ey};
  const overlap=(a,b,c,d)=>Math.max(Math.min(a,b),Math.min(c,d))<=Math.min(Math.max(a,b),Math.max(c,d))+1e-9;
  return overlap(a.x,b.x,c.x,d.x)&&overlap(a.y,b.y,c.y,d.y)&&cross(a,b,c)*cross(a,b,d)<=1e-12&&cross(c,d,a)*cross(c,d,b)<=1e-12;
 });
}
