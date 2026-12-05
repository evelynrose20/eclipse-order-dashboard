import React,{useEffect,useState} from 'react';
import './vita-research.css';

const NAMES={'chamber-breast-milk':'Upper chamber fluid','chamber-secondary-fluid':'Secondary chamber fluid','iron-ingot':'Iron ingot','moonstone':'Moonstone fragment','veiled-essence':'Veiled essence','wild-herbs':'Wild herbs'};
const name=id=>NAMES[id]||id;
const units=n=>Number(n||0).toFixed(1);
const stamp=s=>s?new Date(s).toLocaleString():'—';
const PROJECTS=[
 {code:'preservation',number:'I',label:'Eternal Preservation',description:'Research sealed tanks that permanently protect biological samples.',icon:'fa-flask'},
 {code:'reservoir-expansion',number:'II',label:'Expanded Preservation',description:'Increase the capacity of certified storage vessels.',icon:'fa-arrows-up-down'},
 {code:'production-research',number:'III',label:'Chamber Optimization',description:'Develop opt-in, individually funded production improvements.',icon:'fa-gauge-high'},
 {code:'fractionation',number:'IV',label:'Biological Fractionation',description:'Unlock the refinement apparatus and upper-fluid separation.',icon:'fa-microscope'},
 {code:'lower-fractionation',number:'V',label:'Reproductive Biochemistry',description:'Research separately classified secondary-fluid refinement.',icon:'fa-dna'},
 {code:'applied-alchemy',number:'VI',label:'Applied Alchemy',description:'Research fictional medicines, cultivation compounds and marketable supplies.',icon:'fa-prescription-bottle'},
 {code:'controlled-production',number:'VII',label:'Controlled Production',description:'Unlock a full pharmaceutical production chain, batch inspection, sealed packaging and premium trade.',icon:'fa-industry'}
];
const statusOf=(project,unlocked)=>unlocked?'Certified':project?.state==='active'?'In progress':project?.state==='paused'?'Paused':project?.state==='pending'?'Awaiting review':project?.state==='completed'?'Completed':project?.state==='failed'?'Failed':project?.state==='draft'?'Draft':'Not started';
const isUnlocked=(data,code)=>code==='preservation'?Boolean(data.unlocked):Boolean(data.tracks?.find(t=>t.code===code)?.unlocked_at);
function MaterialInputs({inputs,stock,editable,busy,onContribute}){
 const [amounts,setAmounts]=useState({});
 if(!inputs.length)return <p className="vita-muted">No material requirements for this phase.</p>;
 return <div className="vita-input-list">{inputs.map(input=>{
  const remaining=Math.max(0,Number(input.required_quantity)-Number(input.contributed_quantity));
  const available=stock(input.material_id),key=input.track_code?input.track_code+':'+input.phase_index+':'+input.material_id:input.phase_index+':'+input.material_id;
  const amount=Number(amounts[key]??Math.min(remaining,available));
  return <div className="vita-input-row" key={key}>
   <div><strong>{name(input.material_id)}</strong><small>{input.contributed_quantity} / {input.required_quantity} delivered · {available} in Workshop</small>
    <div className="vita-input-meter"><span style={{width:100*Math.min(1,Number(input.contributed_quantity)/Math.max(1,Number(input.required_quantity)))+'%'}}/></div>
   </div>
   {remaining===0?<span className="vita-done"><i className="fa-solid fa-check"/> Complete</span>:editable?<div className="vita-input-action"><input aria-label={'Amount of '+name(input.material_id)} type="number" min="1" max={Math.min(remaining,available)} value={amounts[key]??Math.min(remaining,available)} onChange={e=>setAmounts(a=>({...a,[key]:e.target.value}))}/><button disabled={busy||!Number.isInteger(amount)||amount<1||amount>remaining||amount>available} type="button" onClick={()=>onContribute(input,amount)}>Contribute</button></div>:<span className="vita-muted">Needed: {remaining}</span>}
  </div>;
 })}</div>;
}
export default function VitaResearch({request,readOnly=false,onOpenProject=()=>{},mode='all',initialEquipmentTab='tanks'}){
 const [data,setData]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [section,setSection]=useState(mode==='equipment'?'equipment':'projects'),[chosen,setChosen]=useState(null),[equipmentTab,setEquipmentTab]=useState(initialEquipmentTab);
 const [tankName,setTankName]=useState('VITA Preservation Vessel'),[targetCharacter,setTargetCharacter]=useState(''),[targetChannel,setTargetChannel]=useState('upper');
 const [selection,setSelection]=useState({tank_id:'',source:'reservoir',channel:'upper',batch_id:'',material_id:'chamber-breast-milk',quantity:1});
 const [withdrawals,setWithdrawals]=useState({});
 async function load(){setData(await request('/vita'))}
 useEffect(()=>{load().catch(e=>setError(e.message))},[]);
 async function action(type,fields={}){
  if(busy||readOnly)return;
  setBusy(true);setError('');setNotice('');
  try{await request('/vita',{method:'POST',body:{action:type,...fields}});await load();
   setNotice(({initiate:'Project VITA I has been added to RNA research.',contribute:'Research materials delivered.',contribute_track:'Research materials delivered.',build:'Preservation vessel constructed.',upgrade_tank:'Tank capacity expanded by 25 units.',upgrade_output:'Equipment upgrade installed.',preserve:'Samples sealed in permanent storage.',withdraw:'Samples released to Workshop for 72 hours.'})[type]||'Saved.');
  }catch(e){setError(e.message||'Unable to complete this action')}finally{setBusy(false)}
 }
 if(!data)return <div className="vita-research"><p role="status">{error||'Loading Project VITA…'}</p></div>;
 const getProject=code=>code==='preservation'?data.project:data.tracks?.find(t=>t.code===code);
 const stock=id=>Number(data.stock?.find(s=>s.material_id===id)?.quantity||0);
 const unlockedCount=PROJECTS.filter(p=>isUnlocked(data,p.code)).length;
 const hasEquipment=Boolean(data.unlocked)||Boolean(data.tracks?.some(t=>t.code==='reservoir-expansion'&&t.unlocked_at||t.code==='production-research'&&t.unlocked_at));
 const selectedDef=PROJECTS.find(p=>p.code===chosen),project=selectedDef?getProject(chosen):null,certified=selectedDef?isUnlocked(data,chosen):false;
 const phase=Number(project?.phase_index||0),inputs=chosen==='preservation'?(data.research_inputs||[]).filter(i=>Number(i.phase_index)===phase):(data.track_inputs||[]).filter(i=>i.track_code===chosen&&Number(i.phase_index)===phase);
 const tanks=data.tanks||[],tankId=selection.tank_id||String(tanks[0]?.id||''),tank=tanks.find(t=>String(t.id)===String(tankId));
 const free=tank?Math.max(0,Number(tank.capacity)-Number(tank.used)):0;
 const batch=(data.batches||[]).find(b=>String(b.id)===selection.batch_id);
 const freshLots=(data.lots||[]).filter(l=>l.material_id===selection.material_id&&Number(l.quantity)>0);
 const sourceAmount=selection.source==='reservoir'?Number(data.reservoirs?.[selection.channel+'_volume']||0):selection.source==='batch'?Number(batch?.quantity||0):freshLots.reduce((n,l)=>n+Number(l.quantity),0);
 const quantity=Number(selection.quantity);
 const canSeal=Boolean(tank&&quantity>0&&Math.round(quantity*10)===quantity&&quantity<=free&&quantity<=sourceAmount&&(selection.source!=='workshop'||Number.isInteger(quantity)));
 const trackUnlocked=code=>Boolean(data.tracks?.find(t=>t.code===code)?.unlocked_at);
 return <section className="vita-research">
  <header className="vita-hub-header">
   <div><small>HYDRA · RNA / RESEARCH & ALCHEMY</small><h2>Project VITA</h2><p>Biological research, preservation and the equipment developed by your household.</p></div>
   <div className="vita-hub-actions"><div><strong>{unlockedCount} / {PROJECTS.length}</strong><small>certified projects</small></div><button type="button" disabled={busy} onClick={()=>load().catch(e=>setError(e.message))}><i className="fa-solid fa-rotate"/> Refresh</button></div>
  </header>
  {error&&<p className="vita-alert" role="alert">{error.replaceAll('_',' ')}</p>}
  {notice&&<p className="vita-notice" role="status">{notice}</p>}
  {mode==='all'&&<nav className="vita-hub-nav" aria-label="VITA workspace">
   <button type="button" className={section==='projects'?'active':''} onClick={()=>{setSection('projects');setChosen(null)}}><i className="fa-solid fa-book-open"/> Research projects</button>
   {hasEquipment&&<button type="button" className={section==='equipment'?'active':''} onClick={()=>{setSection('equipment');setEquipmentTab(data.unlocked?'tanks':'optimization')}}><i className="fa-solid fa-flask"/> Unlocked equipment</button>}
  </nav>}
  {section==='projects'&&!selectedDef&&<>
   <div className="vita-hub-heading"><h3>Research program</h3><p>Select a project to view its current requirements, objectives and RNA dossier. Only one project is shown at a time.</p></div>
   <div className="vita-bloodline-layout">
    <aside className="vita-bloodline-directory" aria-label="VITA research chronicle">
     <div className="vita-bloodline-directory-heading">Research chronicle</div>
     {PROJECTS.map(def=>{const p=getProject(def.code),done=isUnlocked(data,def.code);return <button type="button" key={def.code} className="vita-bloodline-entry" onClick={()=>setChosen(def.code)}>
      <span className="vita-bloodline-number">{def.number}</span><div><strong>{def.label}</strong><small>{statusOf(p,done)}</small></div><i className={'fa-solid '+(done?'fa-check-circle':'fa-book-open')}/>
     </button>})}
    </aside>
    <div className="vita-bloodline-welcome"><small>HYDRA · VITA RESEARCH CHRONICLE</small><h3>Seven research chapters</h3><p>Select a chapter from the chronicle to view its objectives, resource requirements and certification. Research progress is maintained in Hydra's existing RNA records.</p><div className="vita-bloodline-overview"><div><strong>{unlockedCount}</strong><small>Certified</small></div><div><strong>{PROJECTS.length-unlockedCount}</strong><small>Not certified</small></div></div></div>
   </div>
  </>}
  {section==='projects'&&selectedDef&&<div className="vita-bloodline-layout vita-project-detail"><aside className="vita-bloodline-directory" aria-label="VITA research chronicle"><div className="vita-bloodline-directory-heading">Research chronicle</div>{PROJECTS.map(def=>{const p=getProject(def.code),done=isUnlocked(data,def.code);return <button type="button" key={def.code} aria-current={chosen===def.code?'page':undefined} className={'vita-bloodline-entry '+(chosen===def.code?'current':'')} onClick={()=>setChosen(def.code)}><span className="vita-bloodline-number">{def.number}</span><div><strong>{def.label}</strong><small>{statusOf(p,done)}</small></div><i className={'fa-solid '+(done?'fa-check-circle':'fa-book-open')}/></button>})}</aside><div className="vita-bloodline-detail">
   <div className="vita-detail-heading"><div><small>PROJECT VITA {selectedDef.number}</small><h3>{selectedDef.label}</h3><p>{project?.description||selectedDef.description}</p></div><span className={certified?'vita-pill certified':'vita-pill'}>{statusOf(project,certified)}</span></div>
   {!project?<div className="vita-hub-panel"><h4>Research not yet registered</h4><p>Begin VITA I to register its three research phases in RNA. The other branches are seeded automatically as draft research records.</p>{chosen==='preservation'&&!readOnly&&<button type="button" disabled={busy} onClick={()=>action('initiate')}><i className="fa-solid fa-plus"/> Register Project VITA I</button>}</div>:
   <>
    <div className="vita-hub-panel"><div className="vita-panel-heading"><h4>Research phases</h4><span>{certified?'Certified':project.state==='draft'?'Start in RNA to begin': 'Phase '+(Math.min(phase+1,project.plan?.length||3))+' of '+(project.plan?.length||3)}</span></div>
     <div className="vita-phase-steps">{(project.plan||[]).map((step,i)=><div key={i} className={'vita-phase-step '+(certified||i<phase?'complete':i===phase?'current':'')}><span>{i+1}</span><div><strong>{step.title}</strong><small>{step.objectives.length} objectives{step.rolls?' · RP rolls':''} · {step.days} day minimum</small></div></div>)}</div>
     {project.state==='draft'&&<p className="vita-muted">This project is a draft. Open its RNA dossier and select <strong>Start</strong> to activate the first phase.</p>}
     <button type="button" onClick={()=>onOpenProject(project.id||project.project_id)}><i className="fa-solid fa-folder-open"/> Open RNA dossier</button>
    </div>
    {!certified&&project.state!=='failed'&&<div className="vita-hub-panel"><div className="vita-panel-heading"><h4>Materials · current phase</h4><span>Workshop inventory</span></div>
     <MaterialInputs key={chosen+':'+phase} inputs={inputs} stock={stock} busy={busy} editable={!readOnly&&project.state==='active'} onContribute={(input,amount)=>chosen==='preservation'?action('contribute',{material_id:input.material_id,quantity:amount}):action('contribute_track',{track_code:chosen,material_id:input.material_id,quantity:amount})}/>
     <p className="vita-muted">After contributing materials, complete the RP objectives, journals and phase progression in the linked RNA dossier.</p>
    </div>}
    {certified&&<div className="vita-hub-panel vita-certified-panel"><i className="fa-solid fa-check-circle"/><div><h4>Research certified</h4><p>This project's unlock is permanent. {chosen==='fractionation'?'The Refinement Lab is now available in Extraction Chamber.':chosen==='lower-fractionation'?'The Refinement Lab now includes secondary-fluid recipes.':'Its equipment is available in the Extraction Chamber equipment tabs when applicable.'}</p>{mode==='all'&&hasEquipment&&['preservation','reservoir-expansion','production-research'].includes(chosen)&&<button type="button" onClick={()=>{setSection('equipment');setEquipmentTab(chosen==='production-research'?'optimization':'tanks')}}>Open equipment</button>}</div></div>}
   </>}
  </div></div>}
  {section==='equipment'&&hasEquipment&&<>
   <div className="vita-hub-heading"><h3>Certified equipment</h3><p>Only research-backed facilities and upgrades appear here. Locked systems stay in their research dossiers.</p></div>
   {mode==='all'&&<nav className="vita-equipment-nav" aria-label="VITA equipment">{data.unlocked&&<button type="button" className={equipmentTab==='tanks'?'active':''} onClick={()=>setEquipmentTab('tanks')}>Preservation tanks</button>}{trackUnlocked('production-research')&&<button type="button" className={equipmentTab==='optimization'?'active':''} onClick={()=>setEquipmentTab('optimization')}>Chamber optimization</button>}</nav>}
   {equipmentTab==='tanks'&&data.unlocked&&<>
    <div className="vita-hub-panel"><div className="vita-panel-heading"><h4>Preservation vessels</h4><span>{tanks.length} constructed · indefinite storage</span></div>
     <div className="vita-tank-grid">{tanks.map(t=><article className="vita-tank" key={t.id}><div className="vita-tank-art"><i className="fa-solid fa-flask"/><span style={{height:Math.min(100,100*Number(t.used)/Number(t.capacity))+'%'}}/></div><div><strong>{t.name}</strong><small>Level {t.upgrade_level||0} · Tank #{t.id}</small><span>{units(t.used)} / {units(t.capacity)} units</span>{(data.contents||[]).filter(c=>Number(c.tank_id)===Number(t.id)&&Number(c.quantity)>0).map(c=><small key={c.id}>{name(c.material_id)} · {units(c.quantity)} · {c.material_type}</small>)}
       {trackUnlocked('reservoir-expansion')&&data.admin&&!readOnly&&<button type="button" disabled={busy||Number(t.upgrade_level)>=Number(data.max_tank_level)||(data.tank_upgrade_cost||[]).some(([id,n])=>stock(id)<n)} onClick={()=>action('upgrade_tank',{tank_id:Number(t.id)})}>Expand +25 units</button>}
      </div></article>)}{!tanks.length&&<p className="vita-muted">No preservation tanks have been built yet.</p>}</div>
     <div className="vita-costs"><strong>New tank</strong>{(data.cost||[]).map(([id,n])=><span key={id}>{n} × {name(id)} <small>({stock(id)} available)</small></span>)}</div>
     {data.admin&&!readOnly&&<div className="vita-controls"><label>New vessel name<input maxLength="80" value={tankName} onChange={e=>setTankName(e.target.value)}/></label><button type="button" disabled={busy||!tankName.trim()||(data.cost||[]).some(([id,n])=>stock(id)<n)} onClick={()=>action('build',{name:tankName})}>Construct tank</button></div>}
     {trackUnlocked('reservoir-expansion')&&<p className="vita-muted">Each capacity expansion adds 25 units, up to {units(25+25*Number(data.max_tank_level))} units per vessel. Cost: {(data.tank_upgrade_cost||[]).map(([id,n])=>n+' × '+name(id)).join(', ')}.</p>}
    </div>
    <div className="vita-hub-panel"><div className="vita-panel-heading"><h4>Store and release samples</h4><span>Fresh when sealed · 72 hours after release</span></div>
     <div className="vita-controls">
      <label>Destination<select value={tankId} onChange={e=>setSelection(v=>({...v,tank_id:e.target.value}))}>{tanks.map(t=><option key={t.id} value={t.id}>{t.name} · {units(Number(t.capacity)-Number(t.used))} free</option>)}</select></label>
      <label>Source<select value={selection.source} onChange={e=>setSelection(v=>({...v,source:e.target.value,batch_id:'',quantity:1}))}><option value="reservoir">Extraction reservoir</option><option value="batch">Collection batch</option><option value="workshop">Workshop stock</option></select></label>
      {selection.source==='reservoir'?<label>Reservoir<select value={selection.channel} onChange={e=>setSelection(v=>({...v,channel:e.target.value,quantity:1}))}><option value="upper">Upper · {units(data.reservoirs?.upper_volume)} available</option><option value="lower">Secondary · {units(data.reservoirs?.lower_volume)} available</option></select></label>:selection.source==='batch'?<label>Fresh batch<select value={selection.batch_id} onChange={e=>setSelection(v=>({...v,batch_id:e.target.value}))}><option value="">Choose batch</option>{(data.batches||[]).map(b=><option key={b.id} value={b.id}>#{b.id} · {b.material_type} · {units(b.quantity)}</option>)}</select></label>:<label>Workshop material<select value={selection.material_id} onChange={e=>setSelection(v=>({...v,material_id:e.target.value}))}><option value="chamber-breast-milk">Upper fluid</option><option value="chamber-secondary-fluid">Secondary fluid</option></select></label>}
      <label>Quantity<input type="number" min=".1" step={selection.source==='workshop'?'1':'.1'} max={Math.min(free,sourceAmount)} value={selection.quantity} onChange={e=>setSelection(v=>({...v,quantity:e.target.value}))}/></label>
      {!readOnly&&<button type="button" disabled={busy||!canSeal} onClick={()=>action('preserve',{tank_id:Number(tankId),source:selection.source,channel:selection.channel,batch_id:Number(selection.batch_id),material_id:selection.material_id,quantity})}>Seal into tank</button>}
     </div>
     <div className="vita-held"><h4>Preserved stock</h4>{(data.contents||[]).filter(c=>Number(c.quantity)>0).map(c=><div className="vita-held-row" key={c.id}><div><strong>{name(c.material_id)}</strong><small>{units(c.quantity)} units · {c.material_type} · Tank #{c.tank_id} · No expiry</small></div>{!readOnly&&<div><input type="number" min="1" max={Math.floor(Number(c.quantity))} step="1" aria-label={'Withdraw '+c.id} value={withdrawals[c.id]??1} onChange={e=>setWithdrawals(v=>({...v,[c.id]:e.target.value}))}/><button type="button" disabled={busy||!Number.isInteger(Number(withdrawals[c.id]??1))||Number(withdrawals[c.id]??1)<1||Number(withdrawals[c.id]??1)>Math.floor(Number(c.quantity))} onClick={()=>action('withdraw',{tank_id:Number(c.tank_id),content_id:Number(c.id),quantity:Number(withdrawals[c.id]??1)})}>Release to Workshop</button></div>}</div>)}{!(data.contents||[]).some(c=>Number(c.quantity)>0)&&<p className="vita-muted">No samples in permanent storage.</p>}</div>
    </div>
   </>}
   {equipmentTab==='optimization'&&trackUnlocked('production-research')&&<div className="vita-hub-panel"><div className="vita-panel-heading"><h4>Chamber output upgrades</h4><span>Research certified · equipment installation</span></div><p>Upgrades are purchased for an opted-in character and one chamber assembly at a time. Their participation permissions remain under player control.</p>
    <div className="vita-costs"><strong>Per upgrade</strong>{(data.output_upgrade_cost||[]).map(([id,n])=><span key={id}>{n} × {name(id)} <small>({stock(id)} available)</small></span>)}</div>
    <div className="vita-controls"><label>Participating character<select value={targetCharacter} onChange={e=>setTargetCharacter(e.target.value)}><option value="">Choose character</option>{(data.eligible_characters||[]).map(c=><option key={c.id} value={c.id}>{c.name} · Upper T{c.upper_enhancement} / Secondary T{c.lower_enhancement}</option>)}</select></label><label>Assembly<select value={targetChannel} onChange={e=>setTargetChannel(e.target.value)}><option value="upper">Upper</option><option value="lower">Secondary</option></select></label>{data.admin&&!readOnly&&<button type="button" disabled={busy||!targetCharacter||Number((data.eligible_characters||[]).find(c=>c.id===targetCharacter)?.[targetChannel+'_enhancement']||0)>=4||(data.output_upgrade_cost||[]).some(([id,n])=>stock(id)<n)} onClick={()=>action('upgrade_output',{character_id:targetCharacter,channel:targetChannel})}>Install upgrade</button>}</div>
   </div>}
   {data.history?.length>0&&<details className="vita-hub-panel vita-history"><summary>Equipment activity history</summary><div className="vita-ledger">{data.history.map((h,i)=><div key={i}><strong>{h.action}</strong><span>{h.detail}</span><small>{stamp(h.created_at)}</small></div>)}</div></details>}
  </>}
 </section>;
}
