import React,{useEffect,useState} from 'react';
import './vita-manufacturing.css';

const LINES=[
 {code:'tonic',title:'Restorative Tonics',subtitle:'Advanced clinical preparation',icon:'fa-flask-vial',steps:[['vita-build-serum-base','vita-build-nutrient-matrix','vita-build-vials'],['vita-form-tonic'],['vita-fill-tonic'],['vita-pack-tonic']]},
 {code:'dressing',title:'Protective Dressings',subtitle:'Specialist clinical supplies',icon:'fa-bandage',steps:[['vita-build-barrier','vita-build-serum-base','vita-build-wrap'],['vita-form-dressing'],['vita-fill-dressing'],['vita-pack-dressing']]},
 {code:'garden',title:'Botanical Consignments',subtitle:'Sealed cultivation treatment',icon:'fa-seedling',steps:[['vita-build-root','vita-build-nutrient-matrix','vita-build-canister'],['vita-form-garden'],['vita-fill-garden'],['vita-pack-garden']]},
 {code:'serum',title:'Research Serums',subtitle:'Experimental specialist formulas',icon:'fa-vials',steps:[['vita-build-serum-base','vita-build-vials'],['vita-form-serum'],['vita-fill-serum'],['vita-pack-serum']]}
];
const PHASES=['Components','Formulation','Filling','Packaging','Quality release'];
const GRADES=['normal','fine','superior','exceptional','masterwork'];
const number=n=>Number(n||0).toLocaleString();
function Material({id,qty,stock,materials}){
 const found=materials.find(m=>m.id===id),available=stock(id);
 return <div className={'vita-manufacturing-material '+(available>=qty?'sufficient':'missing')}><span>{found?.name||id}</span><small>{number(available)} / {qty}</small></div>;
}
export default function VitaManufacturing({request,readOnly=false}){
 const [data,setData]=useState(null),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const [line,setLine]=useState('tonic'),[character,setCharacter]=useState(''),[grade,setGrade]=useState('normal'),[quantity,setQuantity]=useState(1);
 async function refresh(){setData(await request('/vita/manufacturing'))}
 useEffect(()=>{let active=true;request('/vita/manufacturing').then(r=>{if(active)setData(r)}).catch(e=>{if(active)setError(e.message)});return()=>{active=false}},[]);
 async function act(url,body,message){
  if(busy||readOnly)return;setBusy(true);setError('');setNotice('');
  try{const result=await request(url,{method:'POST',body});await refresh();setNotice(typeof message==='function'?message(result):message)}
  catch(e){setError(e.message||'Unable to complete the manufacturing operation')}finally{setBusy(false)}
 }
 if(!data)return <section className="vita-manufacturing"><p role="status">{error||'Opening VITA manufacturing…'}</p></section>;
 const availableLines=LINES.filter(x=>data.products.some(p=>p.code===x.code));
 const active=availableLines.find(x=>x.code===line)||availableLines[0],product=data.products.find(x=>x.code===active?.code);
 const recipes=data.recipes||[],materials=data.materials||[],stock=id=>Number(materials.find(m=>m.id===id)?.quantity||0);
 const selectedCharacter=character||data.characters?.[0]?.id||'';
 const gradeRows=(data.grades||[]).filter(g=>g.material_id===product?.packed_material_id);
 const packaged=stock(product?.packed_material_id);
 const tierQuantity=selected=>selected==='normal'?Math.max(0,packaged-gradeRows.reduce((a,g)=>a+Number(g.quantity),0)):Number(gradeRows.find(g=>g.quality===selected)?.quantity||0);
 const available=tierQuantity(grade);
 const assayAvailable=stock(product?.assay_material_id);
 const canInspect=product&&selectedCharacter&&Number.isInteger(Number(quantity))&&Number(quantity)>=1&&Number(quantity)<=20&&Number(quantity)<=available&&Number(quantity)*Number(product.assay_quantity)<=assayAvailable;
 const countCompleted=(data.history||[]).filter(h=>h.result==='approved').reduce((n,h)=>n+Number(h.released_quantity),0);
 return <section className="vita-manufacturing">
  <header className="vita-manufacturing-heading"><div><small>HYDRA · PROJECT VITA VII</small><h2>Controlled Production</h2><p>From raw fractions to graded medicines, sealed consignments, and certified commercial stock. Every manufacturing stage uses actual Workshop inventory.</p></div><div className="vita-manufacturing-header-right"><strong>{number(countCompleted)}</strong><small>Units QC-released</small><button type="button" onClick={()=>refresh().catch(e=>setError(e.message))}>Refresh</button></div></header>
  {error&&<p role="alert" className="vita-manufacturing-error">{error.replaceAll('_',' ')}</p>}
  {notice&&<p role="status" className="vita-manufacturing-notice">{notice}</p>}
  <nav className="vita-manufacturing-lines" aria-label="Production lines">{availableLines.map(l=><button type="button" key={l.code} className={line===l.code?'selected':''} onClick={()=>{setLine(l.code);setGrade('normal');setQuantity(1)}}><i className={'fa-solid '+l.icon}/><span>{l.title}</span></button>)}</nav>
  <div className="vita-manufacturing-line-header"><div><small>ACTIVE PRODUCTION LINE</small><h3>{active.title}</h3><p>{active.subtitle} · follows the existing Workshop crafting rules, station requirements and character skill checks.</p></div><label>Crafting character<select value={selectedCharacter} onChange={e=>setCharacter(e.target.value)}><option value="">Select a character</option>{(data.characters||[]).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label></div>
  <div className="vita-manufacturing-stages">
   {active.steps.map((ids,stage)=><div className="vita-manufacturing-stage" key={stage}>
    <div className="vita-manufacturing-stage-header"><span>{String(stage+1).padStart(2,'0')}</span><strong>{PHASES[stage]}</strong></div>
    {ids.map(id=>{const r=recipes.find(rec=>rec.id===id);if(!r)return null;const prepared=r.inputs.every(x=>stock(x.material_id)>=Number(x.quantity));return <article key={id} className={'vita-manufacturing-recipe '+(prepared?'ready':'')}>
     <div className="vita-manufacturing-recipe-name"><strong>{r.name}</strong><small>Produces {r.output_quantity} × {materials.find(m=>m.id===r.output_material)?.name||r.output_material}</small></div>
     <div className="vita-manufacturing-ingredients">{r.inputs.map(input=><Material key={input.material_id} id={input.material_id} qty={Number(input.quantity)} stock={stock} materials={materials}/>)}</div>
     <button type="button" disabled={busy||readOnly||!selectedCharacter||!prepared} onClick={()=>act('/workshop/craft',{recipe_id:r.id,quantity:1,character_id:selectedCharacter,destination:'shared'},()=>r.name+' finished. '+r.output_quantity+' units added to Workshop stores.')}>Craft stage</button>
    </article>})}
   </div>)}
   <div className="vita-manufacturing-stage vita-manufacturing-qc-stage"><div className="vita-manufacturing-stage-header"><span>05</span><strong>Batch QC</strong></div>
    <p>Inspect packaged batches using one assay reagent per unit. QC outcomes are recorded. Approved goods become certified stock for Commerce; rejected stock cannot be sold and may be reclaimed.</p>
    <div className="vita-manufacturing-qc-balance"><strong>{number(packaged)}</strong><small>Unreleased packed units</small></div>
    <label>Input quality<select value={grade} onChange={e=>{setGrade(e.target.value);setQuantity(1)}}>{GRADES.map(g=><option key={g} value={g}>{g} ({number(tierQuantity(g))} available)</option>)}</select></label>
    <label>Inspect units<input type="number" min="1" max={Math.min(20,available)} step="1" value={quantity} onChange={e=>setQuantity(e.target.value)}/></label>
    <small>{number(assayAvailable)} assay reagents available · {data.thresholds?.[grade]||0}% fictional QC acceptance chance at this grade</small>
    <button type="button" disabled={busy||readOnly||!canInspect} onClick={()=>act('/vita/manufacturing/inspect',{product_code:active.code,character_id:selectedCharacter,grade,quantity:Number(quantity)},result=>result.result==='approved'?'QC approved batch #'+result.batch_id+'. '+result.quantity+' units released to Commerce.':'QC rejected batch #'+result.batch_id+'. Rejected stock can be recycled.')}>Inspect and release</button>
    <div className="vita-manufacturing-certified"><strong>{number(stock(product?.certified_material_id))}</strong><small>Certified goods available for faction sale</small></div>
   </div>
  </div>
  <section className="vita-manufacturing-section">
   <div className="vita-manufacturing-section-header"><h3>Supporting production</h3><small>Preparation, inspection supplies and recycling</small></div>
   <div className="vita-manufacturing-support">{['vita-build-assay','vita-reclaim-rejects'].map(id=>{const r=recipes.find(x=>x.id===id);if(!r)return null;const ready=r.inputs.every(i=>stock(i.material_id)>=Number(i.quantity));return <article key={id}><strong>{r.name}</strong><small>{r.output_quantity} × {materials.find(x=>x.id===r.output_material)?.name||r.output_material}</small><div>{r.inputs.map(i=><Material key={i.material_id} id={i.material_id} qty={Number(i.quantity)} stock={stock} materials={materials}/>)}</div><button disabled={busy||readOnly||!selectedCharacter||!ready} onClick={()=>act('/workshop/craft',{recipe_id:r.id,quantity:1,character_id:selectedCharacter,destination:'shared'},r.name+' completed.')}>Craft supplies</button></article>})}</div>
  </section>
  <section className="vita-manufacturing-section"><div className="vita-manufacturing-section-header"><h3>Inspection records</h3><small>Last 80 batches</small></div><div className="vita-manufacturing-history">{(data.history||[]).map(h=><div key={h.id}><strong>#{h.id} · {h.product_code}</strong><span className={h.result==='approved'?'passed':'rejected'}>{h.result}</span><small>{h.grade} · {h.input_quantity} inspected · {h.inspector} · {new Date(h.inspected_at).toLocaleString()}</small></div>)}{!data.history?.length&&<p>No quality-control inspections have been recorded yet.</p>}</div></section>
 </section>;
}
