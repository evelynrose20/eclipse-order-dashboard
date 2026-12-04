import React,{useEffect,useRef,useState} from 'react';
import './household-confirm.css';
export function useHouseholdConfirm(){
 const [pending,setPending]=useState(null),current=useRef(null);
 useEffect(()=>()=>{current.current?.resolve(false);current.current=null},[]);
 const confirm=message=>new Promise(resolve=>{if(current.current){resolve(false);return}const next={message,resolve};current.current=next;setPending(next)});
 const finish=value=>{const next=current.current;current.current=null;setPending(null);next?.resolve(value)};
 return [confirm,pending?<ConfirmDialog message={pending.message} finish={finish}/>:null];
}
function ConfirmDialog({message,finish}){
 const ref=useRef(null);
 useEffect(()=>{const el=ref.current;el.showModal();return()=>{if(el.open)el.close()}},[]);
 return <dialog ref={ref} className="household-confirm" aria-label="Confirm household action" onCancel={e=>{e.preventDefault();finish(false)}}><h3>Confirm action</h3><p>{message}</p><footer><button type="button" autoFocus onClick={()=>finish(false)}>Cancel</button><button type="button" className="btn primary" onClick={()=>finish(true)}>Confirm</button></footer></dialog>
}
