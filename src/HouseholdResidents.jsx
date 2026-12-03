import React,{useEffect,useState} from 'react';
import './character-dossier.css';
const duties={unassigned:'Unassigned',blood:'Blood Production',industry:'Industry',agriculture:'Agriculture'};
export default function HouseholdResidents({request,readOnly=false}){
 const [data,setData]=useState(null),[query,setQuery]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const load=async()=>setData(await request('/household-residents'));
 useEffect(()=>{load().catch(e=>setError(e.message))},[]);
 async function assign(id,assignment){setBusy(true);setError('');try{await request('/household-residents',{method:'POST',body:{id,assignment}});await load()}catch(e){setError(e.message)}finally{setBusy(false)}}
 if(!data)return <p role="status">{error||'Opening household register…'}</p>;
 return <section className="blood-card"><div className="blood-value-line"><strong>Household population · {data.residents.length}</strong><button type="button" onClick={()=>load().catch(e=>setError(e.message))}>Refresh</button></div><label>Search residents<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Name or occupation"/></label>{error&&<p role="alert">{error}</p>}
 {data.residents.filter(r=>(r.name+' '+r.occupation).toLowerCase().includes(query.toLowerCase())).map(r=><div key={r.id} className="blood-request"><div><strong>{r.name}</strong><small>{r.occupation} · {r.origin||'Household estate'}</small></div>{data.manage&&!readOnly?<select aria-label={'Duty for '+r.name} value={r.assignment} disabled={busy} onChange={e=>assign(r.id,e.target.value)}>{Object.entries(duties).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select>:<span>{duties[r.assignment]}</span>}</div>)}{!data.residents.length&&<p>No residents yet. Visit Workshop & Garden → Expeditions to recruit.</p>}</section>
}
