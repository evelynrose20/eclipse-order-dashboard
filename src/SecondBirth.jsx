import React,{useState} from 'react';
import SearchPicker from './SearchPicker.jsx';
const stages=['The Choosing','The Severance','The Dying','The Long Night','The Awakening','The Recognition'];
const descriptions=['Both sovereigns must approve the candidate.','Prepare to relinquish former mortal standing.','The authorized supernatural exchange begins.','Rest until the transformation is ready. There is no fixed duration.','Recover under household supervision.','Both sovereigns must recognize the new bloodline member.'];
export default function SecondBirth({data,character,request,reload,onRefresh}){
 const [source,setSource]=useState(''),[target,setTarget]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const records=data.records.filter(r=>data.sovereign||r.candidate_id===character.id||r.sponsor_id===character.id);
 const selectedSource=source||data.sources[0]?.id||'';
 const candidate=data.targets.some(t=>t.id===character.id)?character.id:target;
 async function act(action,record=null){if(busy||!window.confirm(action==='request'?'Request consent for The Second Birth?':action==='consent'?'Consent to begin consideration for The Second Birth?':action==='failed'?'Record a failed transformation?':action.replaceAll('_',' ')+'?'))return;setBusy(true);setError('');try{await request('/second-birth'+(record?'/'+record.id:''),{method:'POST',body:{action,confirm:true,...(!record?{sponsor_id:selectedSource,candidate_id:candidate}:{})}});await reload();await onRefresh?.()}catch(e){setError(e.message)}finally{setBusy(false)}}
 return <div className="blood-workspace">{error&&<p role="alert" className="blood-error">{error.replaceAll('_',' ')}</p>}
 {data.sources.length>0&&<article className="blood-card"><div className="blood-card-label">BLOODLINE · INVITATION</div><div className="blood-value-line"><strong>Bite request</strong></div><label>Vampire<select value={selectedSource} onChange={e=>setSource(e.target.value)}>{data.sources.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>{candidate===character.id?<p>Candidate: {character.name}</p>:<SearchPicker value={target} options={data.targets} groupByCategory={false} ariaLabel="Candidate" placeholder="Choose candidate" onChange={setTarget}/>}<button type="button" className="btn secondary" disabled={busy||!candidate||!selectedSource} onClick={()=>act('request')}>Bite · Request consent</button></article>}
 {records.map(r=><article className="blood-card" key={r.id}><div className="blood-card-label">THE SECOND BIRTH · {r.state.toUpperCase()}</div><div className="blood-value-line"><strong>{r.candidate_name}</strong><span>{r.sponsor_name}</span></div><div className="birth-stages">{stages.map((s,i)=><div key={s} className={i+1===r.stage?'current':i+1<r.stage?'complete':''}><span>{['I','II','III','IV','V','VI'][i]}</span><strong>{s}</strong></div>)}</div><h3>{stages[r.stage-1]}</h3><p>{descriptions[r.stage-1]}</p>{[1,6].includes(r.stage)&&r.state==='active'&&<p>Sovereign approvals: {r.approved} / 2</p>}<div className="dossier-blood-actions">
 {r.own&&r.state==='pending'&&<><button disabled={busy} onClick={()=>act('consent',r)}>Consent</button><button disabled={busy} onClick={()=>act('decline',r)}>Decline</button></>}
 {r.own&&r.state==='active'&&<button disabled={busy} onClick={()=>act('pause',r)}>Pause</button>}
 {r.own&&r.state==='paused'&&<button disabled={busy} onClick={()=>act('resume',r)}>Resume</button>}
 {((r.own&&['pending','active','paused'].includes(r.state))||(r.sponsor&&r.state==='pending'))&&<button disabled={busy} onClick={()=>act('withdraw',r)}>Withdraw</button>}
 {data.sovereign&&r.state==='active'&&[1,6].includes(r.stage)&&!r.own&&<><button disabled={busy||r.myApproval} onClick={()=>act('approve',r)}>Approve</button><button disabled={busy} onClick={()=>act('refuse',r)}>Refuse</button></>}
 {data.sovereign&&r.state==='active'&&r.stage>=2&&r.stage<6&&<button disabled={busy} onClick={()=>act('advance',r)}>Advance stage</button>}
 {r.own&&r.state==='active'&&[3,4,5].includes(r.stage)&&<button disabled={busy} onClick={()=>act('failed',r)}>Record failed rite</button>}
 </div>{r.stage===6&&r.state==='active'&&<small>Any existing binding must be ended through the approved unbinding process before recognition.</small>}</article>)}
 {!records.length&&<p>No rites recorded.</p>}</div>
}
