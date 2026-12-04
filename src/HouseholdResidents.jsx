import React,{useEffect,useState,useRef} from 'react';
import ManorProvisions from './ManorProvisions.jsx';
import './character-dossier.css';
const duties={unassigned:'Unassigned',blood:'Blood Production',agriculture:'Agriculture (estate farms)',industry:'Former industry assignment'};
export default function HouseholdResidents({request,readOnly=false}){
 const [data,setData]=useState(null),[query,setQuery]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[draft,setDraft]=useState(null),[tab,setTab]=useState('residents');
 const dialog=useRef(null);
 const load=async()=>setData(await request('/household-residents'));
 useEffect(()=>{load().catch(e=>setError(e.message))},[]);
 useEffect(()=>{if(draft&&dialog.current&&!dialog.current.open)dialog.current.showModal()},[draft]);
 async function act(body){if(busy||readOnly||!data?.manage)return;setBusy(true);setError('');try{await request('/household-residents',{method:'POST',body});await load();setDraft(null)}catch(e){setError(e.message)}finally{setBusy(false)}}
 if(!data)return <p role="status">{error||'Opening household register…'}</p>;
 const manage=data.manage&&!readOnly,housed=data.residents.filter(r=>Number(r.housed)).length;
 return <div className="blood-workspace"><nav className="gg-tabs" aria-label="Household population sections">{[['residents','Residents'],['estate','Manor & grounds']].map(([id,label])=><button key={id} type="button" aria-pressed={tab===id} className={tab===id?'active':''} onClick={()=>setTab(id)}>{label}</button>)}</nav>
 {tab==='estate'?<ManorProvisions request={request} readOnly={readOnly} onRefresh={load} estate/>:<>
 {error&&!draft&&<p role="alert" className="blood-error">{error.replaceAll('_',' ')}</p>}
 <div className="blood-card-grid"><section className="blood-card"><div className="blood-card-label">HYDRA MANOR</div><div className="blood-value-line"><span>Housed residents</span><strong>{housed} / {data.manor.housing_capacity}</strong></div><div className="blood-value-line"><span>Fed today</span><strong>{data.residents.filter(r=>Number(r.fed)).length}</strong></div><div className="blood-value-line"><span>School pupils</span><strong>{data.residents.filter(r=>Number(r.pupil)).length} / {Number(data.manor.school_level)*10}</strong></div><p className="blood-note">Serve prepared meals through Workshop & Garden → Provisions to supply the residents.</p></section></div>
 <section className="blood-card"><div className="blood-value-line"><strong>Household population · {data.residents.length}</strong><button type="button" onClick={()=>load().catch(e=>setError(e.message))}>Refresh</button></div><label>Search residents<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Name or occupation"/></label>
 {data.residents.filter(r=>(r.name+' '+r.occupation).toLowerCase().includes(query.toLowerCase())).map(r=><div key={r.id} className="blood-request"><div><strong>{r.name}</strong><small>{r.occupation} · Origin: {r.origin||'Household estate'}</small><small>{Number(r.housed)?'Hydra Manor':'Unhoused'} · {Number(r.fed)?'Fed today':'Needs food'}</small><small>{Number(r.pupil)?'School pupil':duties[r.assignment]}</small></div>{manage&&<button type="button" disabled={busy} onClick={()=>{setError('');setDraft({...r,housed:!!Number(r.housed),pupil:!!Number(r.pupil),assignment:r.assignment==='industry'?'unassigned':r.assignment})}}>Manage assignment</button>}</div>)}{!data.residents.length&&<p>No residents yet. Visit Workshop & Garden → Expeditions to recruit.</p>}</section></>}
 {draft&&<dialog ref={dialog} className="blood-dialog" aria-label="Resident assignment" onCancel={e=>{if(busy)e.preventDefault();else setDraft(null)}}><div className="blood-value-line"><h3>{draft.name}</h3><button type="button" disabled={busy} onClick={()=>setDraft(null)}>Close</button></div>{error&&<p role="alert" className="blood-error">{error.replaceAll('_',' ')}</p>}
 <label><input type="checkbox" checked={draft.housed} onChange={e=>setDraft({...draft,housed:e.target.checked,assignment:'unassigned',pupil:false})}/> Housed at Hydra Manor</label>
 <label><input type="checkbox" checked={draft.pupil} disabled={!draft.housed} onChange={e=>setDraft({...draft,pupil:e.target.checked,assignment:'unassigned'})}/> School pupil</label>
 <label>Duty<select value={draft.assignment} disabled={!draft.housed||draft.pupil} onChange={e=>setDraft({...draft,assignment:e.target.value})}>{Object.entries(duties).filter(([id])=>id!=='industry').map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
 <button type="button" disabled={busy} onClick={()=>act({id:draft.id,assignment:draft.assignment,housed:draft.housed,pupil:draft.pupil})}>Save assignment</button></dialog>}
 </div>
}
