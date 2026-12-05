import React,{useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import './dice-tray.css';
export default function FloatingDiceWindow({children,onClose,title='Dice & checks',wide=false,icon='fa-dice-d20'}){
 const ref=useRef(null),drag=useRef(null),previousFocus=useRef(null);
 const [position,setPosition]=useState(null),[minimized,setMinimized]=useState(false);
 function clamp(x,y){const el=ref.current;return {x:Math.max(8,Math.min(x,window.innerWidth-(el?.offsetWidth||420)-8)),y:Math.max(8,Math.min(y,window.innerHeight-(el?.offsetHeight||300)-8))}}
 useEffect(()=>{previousFocus.current=document.activeElement;ref.current?.querySelector('header')?.focus();const resize=()=>{const r=ref.current?.getBoundingClientRect();if(r)setPosition(clamp(r.left,r.top))};window.addEventListener('resize',resize);return()=>{window.removeEventListener('resize',resize);previousFocus.current?.focus?.()}},[]);
 useEffect(()=>{const r=ref.current?.getBoundingClientRect();if(r)setPosition(clamp(r.left,r.top))},[minimized,wide]);
 function start(e){if(e.button!==0||e.target.closest('button'))return;const r=ref.current.getBoundingClientRect();drag.current={id:e.pointerId,x:e.clientX-r.left,y:e.clientY-r.top};e.currentTarget.setPointerCapture(e.pointerId)}
 function move(e){if(drag.current?.id===e.pointerId)setPosition(clamp(e.clientX-drag.current.x,e.clientY-drag.current.y))}
 function end(e){if(drag.current?.id===e.pointerId)drag.current=null}
 const host=document.fullscreenElement||document.body;
 return createPortal(<section ref={ref} className={"hydra-floating-dice"+(wide?" hydra-floating-wide":"")} role="dialog" aria-modal="false" aria-label={title} style={position?{left:position.x,top:position.y,right:'auto'}:undefined} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();onClose()}}}>
 <header tabIndex={0} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onKeyDown={e=>{if(e.target!==e.currentTarget||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const r=ref.current.getBoundingClientRect();setPosition(clamp(r.left+(e.key==='ArrowLeft'?-20:e.key==='ArrowRight'?20:0),r.top+(e.key==='ArrowUp'?-20:e.key==='ArrowDown'?20:0)))}}>
 <strong><i className={'fa-solid '+icon}/> {title}</strong><div><button type="button" aria-label={(minimized?'Restore ':'Minimize ')+title} onClick={()=>setMinimized(v=>!v)}><i className={'fa-solid '+(minimized?'fa-window-maximize':'fa-minus')}/></button><button type="button" aria-label={'Close '+title} onClick={onClose}><i className="fa-solid fa-xmark"/></button></div></header>
 <div className="hydra-floating-dice-body" hidden={minimized}>{children}</div>
 </section>,host);
}
