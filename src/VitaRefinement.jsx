import React,{useEffect,useMemo,useRef,useState} from 'react';
import './vita-refinement.css';

const DRY=new Set(['vita-oligosaccharide','vita-mineral-powder','vita-inert-residue']);
const SPECIAL=new Set(['vita-cellular-sample','vita-genetic-sample']);
const format=n=>Number(n||0).toFixed(1);
const materials={ 'iron-ingot':'Iron Ingot','moonstone':'Moonstone Fragment','veiled-essence':'Veiled Essence','wild-herbs':'Wild Herbs'};
const sampleName=(branch)=>branch==='upper'?'Lacteal':branch==='vaginal'?'Cervicovaginal':'Seminal';
const tone=id=>DRY.has(id)?'dust':SPECIAL.has(id)?'specimen':'liquid';
const typeAllowed=(branch,type)=>branch==='upper'||branch===type;
function availableSources(data,recipe){
 if(!recipe)return [];
 const upper=recipe.branch==='upper',type=upper?'milk':recipe.branch,material=upper?'chamber-breast-milk':'chamber-secondary-fluid';
 const result=[],tank=data?.reservoirs;
 const reservoirChannel=upper?'upper':'lower';
 if(Number(tank?.[reservoirChannel+'_volume'])>=recipe.input_quantity&&typeAllowed(recipe.branch,tank?.lower_material_type))
  result.push({key:'reservoir',kind:'reservoir',id:0,quantity:Number(tank[reservoirChannel+'_volume']),name:'Live '+reservoirChannel+' reservoir',expires:tank[reservoirChannel+'_expiry_utc'],type:upper?'milk':tank.lower_material_type});
 for(const b of data?.batches||[]){
  const id=b.material==='lacteal'?'chamber-breast-milk':'chamber-secondary-fluid';
  if(id===material&&typeAllowed(recipe.branch,b.material_type)&&Number(b.quantity)>=recipe.input_quantity)
   result.push({key:'batch:'+b.id,kind:'batch',id:Number(b.id),quantity:Number(b.quantity),name:'Fresh batch #'+b.id,expires:b.expiry_utc,type:b.material_type});
 }
 for(const p of data?.preserved||[])if(p.material_id===material&&typeAllowed(recipe.branch,p.material_type)&&Number(p.quantity)>=recipe.input_quantity)
  result.push({key:'preserved:'+p.id,kind:'preserved',id:Number(p.id),quantity:Number(p.quantity),name:'Preserved tank #'+p.tank_id+' · lot #'+p.id,type:p.material_type});
 for(const lot of data?.lots||[])if(lot.material_id===material&&typeAllowed(recipe.branch,lot.material_type)&&Number(lot.quantity)>=recipe.input_quantity)
  result.push({key:'workshop:'+lot.id,kind:'workshop',id:Number(lot.id),quantity:Number(lot.quantity),name:'Workshop lot #'+lot.id,expires:lot.expiry_utc,type:lot.material_type});
 return result;
}
function Vessel({name,quantity,max=10,kind='liquid',active=false,level=0,caption}){
 const height=Math.min(100,Math.max(0,100*Number(quantity||0)/Math.max(1,Number(max))));
 return <div className={'vita-ref-vessel '+kind+(active?' active':'')}>
  <div className="vita-ref-vessel-glass">
   <div className="vita-ref-vessel-fill" style={{height:height+'%'}}/>
   {active&&kind==='dust'&&<div className="vita-ref-powder-rain" aria-hidden="true"/>}
   {active&&kind!=='dust'&&<div className="vita-ref-bubbles" aria-hidden="true"/>}
   {kind==='specimen'&&<i className="fa-solid fa-vials" aria-hidden="true"/>}
  </div>
  <strong>{name}</strong><span>{format(quantity)} {kind==='dust'?'portions':kind==='specimen'?'specimens':'units'}</span>
  {caption&&<small>{caption}</small>}
 </div>;
}
export default function VitaRefinement({request,readOnly=false}){
 const [data,setData]=useState(null),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const [recipeId,setRecipeId]=useState(''),[sourceId,setSourceId]=useState(''),[transfer,setTransfer]=useState({}),[gradeChoice,setGradeChoice]=useState({});
 const [clock,setClock]=useState(Date.now()),settledJob=useRef(null);
 async function load(){setData(await request('/vita/refinement'))}
 useEffect(()=>{let live=true;request('/vita/refinement').then(v=>{if(live)setData(v)}).catch(e=>{if(live)setError(e.message)});return()=>{live=false}},[]);
 useEffect(()=>{const id=setInterval(()=>setClock(Date.now()),600);return()=>clearInterval(id)},[]);
 const recipes=data?.recipes||[],selected=recipes.find(r=>r.code===recipeId)||recipes[0];
 const sources=availableSources(data,selected);
 const chosen=sources.find(s=>s.key===sourceId)||sources[0];
 const activeJob=(data?.jobs||[]).find(j=>j.state==='running');
 const activeRecipe=recipes.find(r=>r.code===activeJob?.recipe_code);
 const animatedOutputs=(data?.outputs||[]).filter(o=>o.recipe_code===(activeRecipe?.code||selected?.code));
 const progress=activeJob?Math.max(0,Math.min(1,(clock-new Date(activeJob.started_utc).getTime())/Math.max(1000,new Date(activeJob.ends_utc).getTime()-new Date(activeJob.started_utc).getTime()))):0;
 useEffect(()=>{if(activeJob&&progress>=1&&settledJob.current!==activeJob.id){settledJob.current=activeJob.id;load().catch(e=>setError(e.message))}if(!activeJob)settledJob.current=null},[activeJob?.id,progress]);
 const haveReagent=Number((data?.materials||[]).find(m=>m.material_id===selected?.reagent_material_id)?.quantity||0)>=Number(selected?.reagent_quantity||0);
 async function send(action,fields={}){
  if(busy||readOnly)return;setBusy(true);setError('');setNotice('');
  try{await request('/vita/refinement',{method:'POST',body:{action,...fields}});await load();setNotice({build:'Refinery constructed.',upgrade:'Refinery speed upgraded.',start:'Refinement processing started.',transfer:'Refined stock transferred to Workshop.'}[action]||'Operation saved.')}
  catch(e){setError(e.message||'Refinery operation failed')}finally{setBusy(false)}
 }
 if(!data)return <div className="vita-refinement"><p role="status">{error||'Opening the certified refinement laboratory…'}</p></div>;
 const built=!!data.station?.built_at,outputs=[...new Map((data.outputs||[]).map(o=>[o.material_id,o])).values()];
 const stockBy=id=>Number(data.stock.find(s=>s.material_id===id)?.quantity||0);
 const maxVisual=activeRecipe?.input_quantity||selected?.input_quantity||5;
 const activeSourceLabel=activeJob?(activeJob.source_kind==='reservoir'?'Chamber reservoir':activeJob.source_kind==='batch'?'Collection batch':activeJob.source_kind==='preserved'?'VITA preservation vessel':'Workshop source lot'):chosen?.name||'No compatible source';
 return <section className="vita-refinement">
  <header className="vita-ref-header"><div><small>HYDRA · RNA · PROJECT VITA</small><h2>Biological Refinement Laboratory</h2><p>Certified alchemical fractionation. Process individual classified sources into biological reagents, dry materials and preserved research samples.</p></div><button type="button" onClick={()=>load().catch(e=>setError(e.message))} disabled={busy}><i className="fa-solid fa-rotate"/> Refresh</button></header>
  {error&&<p role="alert" className="vita-ref-error">{error.replaceAll('_',' ')}</p>}
  {notice&&<p role="status" className="vita-ref-notice">{notice}</p>}
  <section className="vita-ref-panel">
   <div className="vita-ref-panel-head"><h3>Refinement apparatus</h3><span>{built?'OPERATIONAL · LEVEL '+data.station.level:'CONSTRUCTION REQUIRED'}</span></div>
   <p>Fractionation is a fictional, timed Workshop process. Research is required before construction, and each processing job consumes its original sample and alchemical reagents. Upgrades reduce processing duration without increasing character collection limits.</p>
   <div className="vita-ref-costs">{(built?data.upgrade_cost:data.build_cost).map(([id,n])=><span key={id}><strong>{n} × {materials[id]||id}</strong><small>{Number(data.materials.find(m=>m.material_id===id)?.quantity||0)} in Workshop</small></span>)}</div>
   {data.admin&&!readOnly&&<button className="vita-ref-primary" type="button" disabled={busy||(built&&Number(data.station.level)>=data.max_level)||(built?data.upgrade_cost:data.build_cost).some(([id,n])=>Number(data.materials.find(m=>m.material_id===id)?.quantity||0)<n)} onClick={()=>send(built?'upgrade':'build')}>{built?'Upgrade apparatus speed':'Construct refinement apparatus'}</button>}
   {!built&&<p className="vita-ref-hint">RNA must construct the refinery before recipes can run. No refinement input is consumed until a recipe is started.</p>}
  </section>
  {built&&<>
   <section className="vita-ref-panel"><div className="vita-ref-panel-head"><h3>Recipe and classification</h3><span>{activeJob?'PROCESSING · '+String(activeJob.quality||'normal').toUpperCase():'READY FOR SEPARATION'}</span></div>
    <div className="vita-ref-form">
     <label>Refinement recipe<select value={selected?.code||''} onChange={e=>{setRecipeId(e.target.value);setSourceId('')}} disabled={!!activeJob}>{recipes.map(r=><option key={r.code} value={r.code}>{r.name} · {sampleName(r.branch)}</option>)}</select></label>
     <label>Compatible input source<select value={chosen?.key||''} disabled={!!activeJob} onChange={e=>setSourceId(e.target.value)}><option value="">No eligible source</option>{sources.map(src=><option key={src.key} value={src.key}>{src.name} · {format(src.quantity)} units · {src.type}</option>)}</select></label>
    </div>
    <p className="vita-ref-hint">{selected?.input_quantity} units of {sampleName(selected?.branch)} material + {selected?.reagent_quantity} × {materials[selected?.reagent_material_id]||selected?.reagent_material_id} · {Math.ceil((selected?.duration_seconds||0)*(1-0.15*Number(data.station.level)))}s processing time. {chosen?.expires?'Sample expires '+new Date(chosen.expires).toLocaleString():''}</p>
    <div className={'vita-ref-machine '+(activeJob?'running':'')}>
     <div className="vita-ref-stage"><h4>Source vessel</h4><Vessel name={activeSourceLabel} quantity={activeJob?Math.max(0,maxVisual*(1-progress)):chosen?.quantity||0} max={Math.max(maxVisual,chosen?.quantity||0)} active={!!activeJob} caption={activeJob?'Draining into separator':chosen?.type||'Awaiting sample'}/></div>
     <div className="vita-ref-flow"><div className="vita-ref-pipe"/><div className="vita-ref-core"><i className="fa-solid fa-atom"/><strong>FRACTIONATION</strong><span>{activeJob?Math.floor(progress*100)+'%':'STANDBY'}</span></div><div className="vita-ref-pipe right"/><div className="vita-ref-progress"><span style={{width:Math.round(progress*100)+'%'}}/></div></div>
     <div className="vita-ref-stage"><h4>Separated outputs</h4><div className="vita-ref-stage-outputs">{animatedOutputs.map(o=><Vessel key={o.material_id} name={o.name} quantity={activeJob?o.amount*progress:stockBy(o.material_id)} max={Math.max(o.amount,stockBy(o.material_id),1)} kind={tone(o.material_id)} active={!!activeJob} caption={activeJob?'Visual separation in progress':o.amount+' units per recipe'}/>)}</div></div>
    </div>
    <div className="vita-ref-actions"><button type="button" className="vita-ref-primary" disabled={busy||readOnly||!!activeJob||!chosen||!haveReagent} onClick={()=>send('start',{recipe_code:selected.code,source_kind:chosen.kind,source_id:chosen.id})}><i className="fa-solid fa-play"/> Begin fractionation</button>{activeJob&&<span>Job #{activeJob.id} · {Math.floor(progress*100)}% · finishes {new Date(activeJob.ends_utc).toLocaleTimeString()}</span>}{!chosen&&<span>No fresh, classified source of sufficient quantity is available.</span>}{!haveReagent&&<span>Not enough reagents in Workshop.</span>}</div>
   </section>
   <section className="vita-ref-panel"><div className="vita-ref-panel-head"><h3>Refined inventory and output tanks</h3><span>TRANSFER TO WORKSHOP</span></div><p>Each fraction is stored in its own product vessel. Liquid products fill glass tanks; dried products use powder vessels; research specimens use sealed racks. Completed results stay here until moved to shared Workshop stock for crafting.</p>
    <div className="vita-ref-output-grid">{outputs.map(o=>{
      const qty=stockBy(o.material_id);
      const grades=(data.quality_stock||[]).filter(g=>g.material_id===o.material_id&&Number(g.quantity)>0);
      const chosen=grades.find(g=>g.quality===gradeChoice[o.material_id])||grades[0];
      const grade=chosen?.quality||'normal',gradeQty=Number(chosen?.quantity||0);
      const wanted=Number(transfer[o.material_id]??1);
      return <div className="vita-ref-output-card" key={o.material_id}>
       <Vessel name={o.name} quantity={qty} max={Math.max(10,qty)} kind={tone(o.material_id)} caption={tone(o.material_id)==='dust'?'Dry collection':tone(o.material_id)==='specimen'?'Research specimen':'Liquid output'}/>
       <label>Refinement quality<select aria-label={'Quality of '+o.name} value={grade} disabled={!grades.length} onChange={e=>{setGradeChoice(v=>({...v,[o.material_id]:e.target.value}));setTransfer(v=>({...v,[o.material_id]:1}))}}>{grades.length?grades.map(g=><option key={g.quality} value={g.quality}>{g.quality} · {g.quantity} available</option>):<option value="normal">No stock</option>}</select></label>
       <label>Units to Workshop<input aria-label={'Transfer '+o.name} type="number" min="1" max={gradeQty} step="1" value={transfer[o.material_id]??1} onChange={e=>setTransfer(v=>({...v,[o.material_id]:e.target.value}))}/></label>
       <button type="button" disabled={busy||readOnly||gradeQty<1||!Number.isInteger(wanted)||wanted<1||wanted>gradeQty} onClick={()=>send('transfer',{material_id:o.material_id,quality:grade,quantity:wanted})}>Send to Workshop</button>
      </div>
    })}{!outputs.length&&<p>Complete a recipe to create the first output tanks.</p>}</div>
   </section>
   <section className="vita-ref-panel"><div className="vita-ref-panel-head"><h3>Recent processing</h3><span>{data.jobs.length} records</span></div><div className="vita-ref-job-list">{data.jobs.map(j=><div key={j.id}><strong>Job #{j.id}</strong><span>{recipes.find(r=>r.code===j.recipe_code)?.name||j.recipe_code}</span><small>{j.state==='running'?'Running':'Completed'} · {new Date(j.started_utc).toLocaleString()}</small></div>)}</div></section>
  </>}
  {!data.lower_unlocked&&<p className="vita-ref-hint">Additional secondary-fluid processing recipes remain unavailable until Project VITA V is certified.</p>}
 </section>;
}
