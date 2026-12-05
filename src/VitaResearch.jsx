import React,{useEffect,useState} from 'react';
import './vita-research.css';

const title=id=>({'chamber-breast-milk':'Upper chamber fluid','chamber-secondary-fluid':'Secondary chamber fluid','iron-ingot':'Iron ingot','moonstone':'Moonstone fragment','veiled-essence':'Veiled essence'})[id]||id;
const units=n=>Number(n||0).toFixed(1);
const dt=s=>s?new Date(s).toLocaleString():'—';
export default function VitaResearch({request,readOnly=false,onOpenProject=()=>{}}){
 const [data,setData]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [tankName,setTankName]=useState('VITA Preservation Vessel');
 const [selection,setSelection]=useState({tank_id:'',source:'reservoir',channel:'upper',batch_id:'',material_id:'chamber-breast-milk',quantity:1});
 const [withdrawals,setWithdrawals]=useState({});
 const [researchAmounts,setResearchAmounts]=useState({});
 async function load(){setData(await request('/vita'))}
 useEffect(()=>{load().catch(e=>setError(e.message))},[]);
 async function action(action,values={}){
  if(busy||readOnly)return;
  setBusy(true);setError('');setNotice('');
  try{await request('/vita',{method:'POST',body:{action,...values}});await load();setNotice(action==='initiate'?'Project VITA was opened in the RNA research registry.':action==='build'?'Preservation vessel constructed.':action==='preserve'?'Samples sealed for indefinite preservation.':action==='contribute'?'Research materials recorded.':'Protected samples withdrawn to Workshop with a 72-hour shelf life.')}
  catch(e){setError(e.message||'Project VITA operation failed')}finally{setBusy(false)}
 }
 if(!data)return <div className="vita-research"><p role="status">{error||'Opening Project VITA…'}</p></div>;
 const project=data.project,unlocked=Boolean(data.unlocked),tanks=data.tanks||[];
 const researchInputs=(data.research_inputs||[]).filter(x=>Number(x.phase_index)===Number(project?.phase_index));
 const allStock=id=>Number((data.stock||[]).find(s=>s.material_id===id)?.quantity||0);
 const projectedId=selection.tank_id||String(tanks[0]?.id||''),activeTank=tanks.find(t=>String(t.id)===String(projectedId));
 const available=activeTank?Math.max(0,Number(activeTank.capacity)-Number(activeTank.used)):0;
 const chosenBatch=(data.batches||[]).find(b=>String(b.id)===selection.batch_id);
 const materialLots=(data.lots||[]).filter(l=>l.material_id===selection.material_id);
 const availableInput=selection.source==='reservoir'?Number(data.reservoirs?.[selection.channel+'_volume']||0):selection.source==='batch'?Number(chosenBatch?.quantity||0):materialLots.reduce((sum,l)=>sum+Number(l.quantity),0);
 const quantity=Number(selection.quantity);
 const allowed=unlocked&&data.rna&&!readOnly&&activeTank&&quantity>0&&Number.isFinite(quantity)&&Math.round(quantity*10)===quantity&&quantity<=availableInput&&quantity<=available&&(selection.source!=='workshop'||Number.isInteger(quantity));
 return <section className="vita-research">
  <header className="vita-head"><div><small>HYDRA / RNA · RESEARCH & ALCHEMY</small><h2>Project VITA</h2><p>I — Eternal Preservation · A research program developing alchemically sealed tanks that preserve both chamber fluids indefinitely.</p></div><button type="button" className="vita-refresh" disabled={busy} onClick={()=>load().catch(e=>setError(e.message))}><i className="fa-solid fa-rotate"/> Refresh</button></header>
  {error&&<p className="vita-alert" role="alert">{error.replaceAll('_',' ')}</p>}
  {notice&&<p className="vita-notice" role="status">{notice}</p>}
  <section className="vita-card">
   <div className="vita-section-head"><h3>Research and certification</h3><span className={'vita-state '+(unlocked?'ready':'')}>{unlocked?'CERTIFIED':project?.state?.toUpperCase()||'NOT STARTED'}</span></div>
   {!project?<><p>The household must complete research before permanent preservation can be used. Starting this project creates a formal RNA record with three phases, findings and a required approval.</p>{!readOnly&&<button type="button" disabled={busy} onClick={()=>action('initiate')}><i className="fa-solid fa-book-medical"/> Begin Project VITA I</button>}</>:
   <><p>Complete the phases in RNA's existing research system. The design unlocks only after the project is completed and its findings are approved.</p>
    <ol className="vita-phases">{(project.plan||[]).map((phase,i)=><li key={i} className={i<Number(project.phase_index)||unlocked?'complete':i===Number(project.phase_index)?'active':''}><strong>{phase.title}</strong><small>{phase.days} day minimum · {phase.objectives.length} objectives{phase.rolls?' · RP rolls':''}</small></li>)}</ol>
    <div className="vita-research-reagents"><h4>Required research materials · current phase</h4>{researchInputs.map(input=>{
      const missing=Math.max(0,Number(input.required_quantity)-Number(input.contributed_quantity));
      const amount=Number(researchAmounts[input.material_id]??missing);
      return <div className="vita-held-row" key={input.material_id}><div><strong>{title(input.material_id)}</strong><small>{input.contributed_quantity} / {input.required_quantity} supplied · {allStock(input.material_id)} in Workshop</small></div>{missing>0&&project.state==='active'&&!readOnly&&<div><input aria-label={'Research contribution amount for '+title(input.material_id)} type="number" min="1" max={Math.min(missing,allStock(input.material_id))} step="1" value={researchAmounts[input.material_id]??missing} onChange={e=>setResearchAmounts(v=>({...v,[input.material_id]:e.target.value}))}/><button type="button" disabled={busy||!Number.isInteger(amount)||amount<1||amount>missing||amount>allStock(input.material_id)} onClick={()=>action('contribute',{material_id:input.material_id,quantity:amount})}>Contribute</button></div>}{!missing&&<span className="vita-reagent-complete">Supplied</span>}</div>;
    })}{!project||project.state==='draft'?<p>Start the RNA project before delivering samples.</p>:null}</div>
    <p className="vita-research-state">Status: {project.state} · Review: {project.review_state||'not submitted'}</p>
    <button type="button" onClick={()=>onOpenProject(project.id)}>Open RNA research dossier</button>
   </>}
  </section>
  <section className="vita-card"><div className="vita-section-head"><h3>Permanent preservation tanks</h3><span>25.0 units per vessel</span></div>
   <p>Sealed material does not spoil. Each tank holds a mixture of upper and secondary fluid stock, tracked as separate lots. Material must be sealed before its ordinary 72-hour deadline.</p>
   <div className="vita-tank-grid">{tanks.map(t=><article className="vita-tank" key={t.id}><div className="vita-tank-art"><i className="fa-solid fa-flask"/><span style={{height:Math.min(100,100*Number(t.used)/Number(t.capacity))+'%'}}/></div><div><strong>{t.name}</strong><small>Tank #{t.id} · Permanently sealed</small><span>{units(t.used)} / {units(t.capacity)} units</span>{(data.contents||[]).filter(c=>Number(c.tank_id)===Number(t.id)).map(c=><small key={c.id}>{title(c.material_id)} · {units(c.quantity)} · {c.source_name}</small>)}</div></article>)}{!tanks.length&&<p>No preservation vessels have been constructed.</p>}</div>
   <div className="vita-costs"><strong>Construction requirements · per tank</strong>{data.cost.map(([id,n])=><span key={id}>{n} × {title(id)} <small>({allStock(id)} in Workshop)</small></span>)}</div>
   {unlocked&&data.admin&&!readOnly&&<div className="vita-controls"><label>Tank name<input maxLength="80" value={tankName} onChange={e=>setTankName(e.target.value)}/></label><button type="button" disabled={busy||!tankName.trim()||data.cost.some(([id,n])=>allStock(id)<n)} onClick={()=>action('build',{name:tankName})}>Construct preservation tank</button></div>}
   {!unlocked&&<p className="vita-hint">Complete Project VITA I and obtain RNA approval to unlock construction.</p>}
  </section>
  {unlocked&&<section className="vita-card"><div className="vita-section-head"><h3>Sealed inventory transfers</h3><span>Permanent while stored</span></div>
   <p>Seal fresh samples directly from the chamber reservoirs, batch tanks or Workshop stores. Withdrawal releases whole units back into Workshop inventory and begins a new 72-hour expiry timer.</p>
   <div className="vita-controls">
    <label>Destination tank<select value={projectedId} onChange={e=>setSelection(v=>({...v,tank_id:e.target.value}))}>{tanks.map(t=><option key={t.id} value={t.id}>{t.name} · {units(Number(t.capacity)-Number(t.used))} free</option>)}</select></label>
    <label>Source<select value={selection.source} onChange={e=>setSelection(v=>({...v,source:e.target.value,batch_id:'',quantity:1}))}><option value="reservoir">Extraction Chamber reservoir</option><option value="batch">Chamber batch tank</option><option value="workshop">Household Workshop</option></select></label>
    {selection.source==='reservoir'?<label>Live reservoir<select value={selection.channel} onChange={e=>setSelection(v=>({...v,channel:e.target.value,quantity:1}))}><option value="upper">Upper fluid · {units(data.reservoirs?.upper_volume)} available · {dt(data.reservoirs?.upper_expiry_utc)}</option><option value="lower">Secondary fluid · {units(data.reservoirs?.lower_volume)} available · {dt(data.reservoirs?.lower_expiry_utc)}</option></select></label>:selection.source==='batch'?<label>Fresh batch<select value={selection.batch_id} onChange={e=>setSelection(v=>({...v,batch_id:e.target.value}))}><option value="">Select fresh batch</option>{(data.batches||[]).map(b=><option key={b.id} value={b.id}>#{b.id} · {b.material==='lacteal'?'Upper':'Secondary'} · {units(b.quantity)} · {dt(b.expiry_utc)}</option>)}</select></label>:
    <label>Workshop material<select value={selection.material_id} onChange={e=>setSelection(v=>({...v,material_id:e.target.value}))}><option value="chamber-breast-milk">Upper fluid</option><option value="chamber-secondary-fluid">Secondary fluid</option></select></label>}
    <label>Quantity<input type="number" min="0.1" step={selection.source==='workshop'?'1':'0.1'} max={Math.min(available,availableInput)} value={selection.quantity} onChange={e=>setSelection(v=>({...v,quantity:e.target.value}))}/></label>
    {data.rna&&!readOnly&&<button type="button" disabled={busy||!allowed} onClick={()=>action('preserve',{tank_id:Number(projectedId),source:selection.source,channel:selection.channel,batch_id:Number(selection.batch_id),material_id:selection.material_id,quantity})}>Seal samples</button>}
   </div>
   <div className="vita-held"><h4>Protected stock</h4>{(data.contents||[]).filter(c=>Number(c.quantity)>0).map(c=><div className="vita-held-row" key={c.id}><div><strong>{title(c.material_id)}</strong><small>{units(c.quantity)} units · {c.source_name} · Tank #{c.tank_id} · No expiry</small></div>{data.rna&&!readOnly&&<div><input type="number" min="1" step="1" max={Math.floor(Number(c.quantity))} aria-label={'Withdraw amount from '+c.id} value={withdrawals[c.id]??1} onChange={e=>setWithdrawals(v=>({...v,[c.id]:e.target.value}))}/><button disabled={busy||!Number.isInteger(Number(withdrawals[c.id]??1))||Number(withdrawals[c.id]??1)<1||Number(withdrawals[c.id]??1)>Math.floor(Number(c.quantity))} onClick={()=>action('withdraw',{tank_id:Number(c.tank_id),content_id:Number(c.id),quantity:Number(withdrawals[c.id]??1)})}>Release to Workshop</button></div>}</div>)}{!(data.contents||[]).some(c=>Number(c.quantity)>0)&&<p>No preserved samples yet.</p>}</div>
  </section>}
  <section className="vita-card"><h3>VITA activity ledger</h3><div className="vita-ledger">{(data.history||[]).map((h,i)=><div key={i}><strong>{h.action}</strong><span>{h.detail}</span><small>{dt(h.created_at)}</small></div>)}{!data.history?.length&&<p>No project activity yet.</p>}</div></section>
 </section>;
}
