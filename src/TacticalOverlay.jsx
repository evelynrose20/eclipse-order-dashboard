import React from 'react';
export default function TacticalOverlay({overlays,cols,rows,director,selectedIndex=-1}){
 const w=cols*100,h=rows*100;
 function render(r,i){
  const x=r.x*w,y=r.y*h,ex=r.ex*w,ey=r.ey*h,dx=ex-x,dy=ey-y,rad=Math.hypot(dx,dy),angle=Math.atan2(dy,dx),fill=r.hidden?'#c6a16a':'#f3a34d';
  const common={fill,fillOpacity:.27,stroke:fill,strokeWidth:3,strokeDasharray:r.hidden?'9 6':undefined};
  if(r.kind==='fog')return <rect key={i} x={Math.min(x,ex)} y={Math.min(y,ey)} width={Math.abs(dx)} height={Math.abs(dy)} fill="#080808" opacity={director?.45:1}/>;
  if(r.kind==='wall')return <line key={i} x1={x} y1={y} x2={ex} y2={ey} stroke="#c6a16a" strokeWidth={5}/>;
  if(r.kind==='light')return <circle key={i} cx={x} cy={y} r={rad} fill="#e7ca82" fillOpacity={.14} stroke={director?'#c6a16a':'none'}/>;
  if(r.kind==='circle')return <circle key={i} cx={x} cy={y} r={rad} {...common}/>;
  if(r.kind==='donut')return <circle key={i} cx={x} cy={y} r={rad*.75} fill="none" stroke={fill} strokeWidth={rad*.5} strokeOpacity=".4"/>;
  if(r.kind==='cone'){const a=angle-Math.PI/4,b=angle+Math.PI/4;return <path key={i} d={'M'+x+' '+y+' L'+(x+rad*Math.cos(a))+' '+(y+rad*Math.sin(a))+' A'+rad+' '+rad+' 0 0 1 '+(x+rad*Math.cos(b))+' '+(y+rad*Math.sin(b))+' Z'} {...common}/>}
  if(r.kind==='line'||r.kind==='draw')return <line key={i} x1={x} y1={y} x2={ex} y2={ey} stroke={fill} strokeOpacity=".6" strokeWidth={r.kind==='line'?35:5} strokeLinecap="round"/>;
  return <rect key={i} x={Math.min(x,ex)} y={Math.min(y,ey)} width={Math.abs(dx)} height={Math.abs(dy)} {...common}/>;
 }
 const visible=overlays.filter(r=>director||!r.hidden);
 return <svg className="map-overlay-layer" viewBox={'0 0 '+w+' '+h} preserveAspectRatio="none" aria-hidden="true">{visible.map((r,i)=><g key={i}>{render(r,i)}{director&&i===selectedIndex&&<><circle cx={r.x*w} cy={r.y*h} r="12" fill="#c6a16a" stroke="#fff" strokeWidth="3"/><circle cx={r.ex*w} cy={r.ey*h} r="12" fill="#c6a16a" stroke="#fff" strokeWidth="3"/></>}</g>)}</svg>;
}
