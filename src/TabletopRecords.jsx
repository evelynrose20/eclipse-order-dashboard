import React,{useEffect,useState,useRef} from 'react';
import {getCharacterJournal,saveCharacterJournal,listHandouts,handoutAction} from './apiBridge.js';
export default function TabletopRecords({encounterId,characterId,canDirect,readOnly,onClose}){
 const [tab,setTab]=useState('handouts'),[notes,setNotes]=useState(''),[entries,setEntries]=useState([]),[title,setTitle]=useState(''),[body,setBody]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[loaded,setLoaded]=useState(false);
 const dialog=useRef(null);
 useEffect(()=>{dialog.current?.showModal()},[]);
 useEffect(()=>{let live=true;setLoaded(false);if(!characterId||readOnly)return;getCharacterJournal(encounterId,characterId).then(r=>{if(live){setNotes(r.notes);setLoaded(true)}}).catch(e=>{if(live)setError(e.message)});return()=>{live=false}},[encounterId,characterId,readOnly]);
 async function refresh(){setEntries(await listHandouts(encounterId))}
 useEffect(()=>{if(readOnly)return;let live=true;const load=()=>listHandouts(encounterId).then(r=>{if(live)setEntries(r)}).catch(e=>{if(live)setError(e.message)});load();const t=setInterval(load,5000);return()=>{live=false;clearInterval(t)}},[encounterId,readOnly]);
 async function run(fn){setBusy(true);setError('');try{await fn()}catch(e){setError(e.message)}finally{setBusy(false)}}
 return <dialog ref={dialog} className="hydra-tabletop-dialog tabletop-records" onCancel={onClose}>
 <header className="tabletop-object-head"><h3>Encounter records</h3><button type="button" onClick={onClose}>Close</button></header>
 <nav className="tabletop-dice-tabs"><button type="button" aria-pressed={tab==='handouts'} onClick={()=>setTab('handouts')}>Handouts</button>{characterId&&!readOnly&&<button type="button" aria-pressed={tab==='journal'} onClick={()=>setTab('journal')}>My journal</button>}</nav>
 {readOnly?<p>Records are unavailable in member preview.</p>:tab==='journal'?<section><label>Private character notes<textarea rows={10} maxLength={10000} value={notes} disabled={!loaded} onChange={e=>setNotes(e.target.value)}/></label><button type="button" disabled={busy||!loaded} onClick={()=>run(()=>saveCharacterJournal(encounterId,characterId,notes))}>Save journal</button></section>:<section>{entries.map(h=><article key={h.id}><h4>{h.title}</h4><p className="tabletop-handout-body">{h.body}</p>{canDirect&&<div><button disabled={busy} onClick={()=>run(async()=>{await handoutAction(encounterId,{task:'reveal',id:h.id,revealed:!h.revealed});await refresh()})}>{h.revealed?'Hide':'Reveal'}</button><button disabled={busy} onClick={()=>{if(window.confirm('Delete this handout?'))run(async()=>{await handoutAction(encounterId,{task:'delete',id:h.id});await refresh()})}}>Delete</button></div>}</article>)}{!entries.length&&<p>No handouts available.</p>}{canDirect&&<form onSubmit={e=>{e.preventDefault();run(async()=>{await handoutAction(encounterId,{task:'create',title,body});setTitle('');setBody('');await refresh()})}}><label>Title<input required maxLength={120} value={title} onChange={e=>setTitle(e.target.value)}/></label><label>Handout<textarea required rows={5} maxLength={10000} value={body} onChange={e=>setBody(e.target.value)}/></label><button disabled={busy}>Create hidden handout</button></form>}</section>}
 {error&&<p role="alert">{error}</p>}
 </dialog>
}
