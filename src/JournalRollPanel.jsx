import React,{useEffect,useState} from 'react';
import {FullDndSheet} from './OrderSheets.jsx';
import {rollEncounterAction} from './apiBridge.js';
export default function JournalRollPanel({character,request,enabled}){
 const [events,setEvents]=useState([]),[eventId,setEventId]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[result,setResult]=useState(null);
 useEffect(()=>{if(!enabled)return;let live=true;request('/encounters').then(rows=>{if(!live)return;const matches=rows.filter(e=>e.status==='active'&&!e.archived_at&&e.combatants?.some(c=>c.character_id===character.id));setEvents(matches);setEventId(matches.length===1?matches[0].id:'')}).catch(e=>{if(live)setError(e.message)});return()=>{live=false}},[enabled,character.id]);
 const event=events.find(e=>e.id===eventId),actor=event?.combatants.find(c=>c.character_id===character.id);
 async function roll(kind,key,label){if(!actor||busy)return;setBusy(true);setError('');try{const r=await rollEncounterAction(event.id,'1d20','public',kind,null,null,{actorId:actor.id,sheetCheck:{kind,key}});setResult({...r,label})}catch(e){setError(e.message)}finally{setBusy(false)}}
 return <>{enabled&&<div className="journal-roll-toolbar"><label>Roll in encounter<select value={eventId} onChange={e=>{setEventId(e.target.value);setResult(null)}}><option value="">Choose active encounter</option>{events.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></label>{!events.length&&<small>Join an active encounter to roll from your sheet.</small>}{result&&<strong role="status">{result.label}: {result.formula} = {result.total}</strong>}{error&&<p role="alert">{error}</p>}</div>}<FullDndSheet character={character} onRoll={enabled&&actor?roll:undefined} rolling={busy}/></>
}
