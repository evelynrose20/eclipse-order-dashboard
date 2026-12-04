import React,{useEffect,useState,useRef} from 'react';
import './genesis-workspace.css';
import './rna-workspace.css';
const newPhase=()=>({title:'',days:0,objectivesText:'',rolls:false});
const cap=s=>String(s||'').replace(/^./,c=>c.toUpperCase());
export default function RNAWorkspace({request,readOnly=false}){
 const [data,setData]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[tab,setTab]=useState('overview'),[selected,setSelected]=useState(null),[search,setSearch]=useState(''),[modal,setModal]=useState(''),[form,setForm]=useState({}),[result,setResult]=useState('');
 const dialog=useRef(null);
 const [expandedPhase,setExpandedPhase]=useState(0);
 async function load(){setData(await request('/rna'))}
 useEffect(()=>{load().catch(e=>setError(e.message))},[]);
 useEffect(()=>{if(modal&&dialog.current&&!dialog.current.open)dialog.current.showModal()},[modal]);
 async function act(action,extra={}){if(busy||readOnly)return;setBusy(true);setError('');try{const r=await request('/rna',{method:'POST',body:{action,...extra}});if(action==='objective')setResult(r.roll==null?'Objective completed.':'D20: '+r.roll+' · '+(r.success?'Progress':'Setback — retry tomorrow'));await load();if(r.id){setSelected(r.id);setTab('projects')}setModal('')}catch(e){setError(e.message)}finally{setBusy(false)}}
 const p=data?.projects.find(x=>String(x.id)===String(selected)),phase=p?.plan[p.phase_index],findings=data?.findings.filter(f=>String(f.project_id)===String(p?.id)&&Number(f.phase_index)===Number(p?.phase_index))||[],done=i=>findings.some(f=>Number(f.objective_index)===i&&Number(f.success)===1);
 const editable=!!p?.own&&data?.rna&&!readOnly;
 function open(kind){setExpandedPhase(0);setError('');setForm(kind==='create'?{title:'',description:'',visibility:'private',phases:[newPhase()]}:kind==='petition'?{gil:0,detail:''}:{title:'',detail:''});setModal(kind)}
 function field(k,v){setForm(f=>({...f,[k]:v}))}
 function phaseField(i,k,v){setForm(f=>({...f,phases:f.phases.map((x,j)=>i===j?{...x,[k]:v}:x)}))}
 function submit(e){e.preventDefault();if(modal==='create'){const invalid=form.phases.findIndex(x=>!x.title.trim()||!Number.isFinite(Number(x.days))||Number(x.days)<0||Number(x.days)>365);if(invalid!==-1){setExpandedPhase(invalid);setError('Give each phase a title and a valid minimum duration (0–365 days).');return;}act('create',{title:form.title,description:form.description,visibility:form.visibility,plan:form.phases.map(x=>({title:x.title,days:Number(x.days),rolls:x.rolls,objectives:x.objectivesText.split('\n').map(s=>s.trim()).filter(Boolean)}))});}else if(modal==='petition')act('petition',{project_id:p.id,gil:Number(form.gil),detail:form.detail});else act('note',{project_id:modal==='project-note'?p.id:null,title:form.title,detail:form.detail})}
 if(!data)return <p role="status">{error||'Opening research records…'}</p>;
 const archives=['completed','failed','archived'],list=data.projects.filter(x=>(tab==='archives'?archives.includes(x.state):!archives.includes(x.state))&&x.title.toLowerCase().includes(search.toLowerCase()));
 const notes=data.notes.filter(n=>n.project_id==null);
 return <section className="lineage-command genesis-workspace rna-workspace">
 <nav className="lineage-tabs" aria-label="Research sections">{[['overview','Research Overview'],['projects','My Projects'],['journals','Research Journals'],['petitions','Petitions & Resources'],['archives','Research Archives']].map(([id,label])=><button type="button" key={id} className={tab===id?'selected':''} onClick={()=>{setTab(id);setSelected(null);setResult('')}}>{label}</button>)}</nav>
 {error&&!modal&&<p role="alert" className="lineage-error">{error.replaceAll('_',' ')}</p>}
 <div className="genesis-toolbar"><div><span className="genesis-kicker">RNA · RESEARCH & ALCHEMY</span><strong>{data.projects.filter(x=>x.state==='active').length} active projects · {data.petitions.filter(x=>x.state==='submitted').length} pending petitions</strong></div><div className="genesis-actions">{data.rna&&!readOnly&&<button onClick={()=>open('create')}><i className="fa-solid fa-plus"/> New project</button>}<button onClick={()=>load().catch(e=>setError(e.message))}>Refresh</button></div></div>
 {tab==='overview'&&<div className="panel"><h2>Research chronicle</h2>{data.projects.filter(x=>!archives.includes(x.state)).map(x=><div className="rna-row" key={x.id}><div><strong>{x.title}</strong><small>{cap(x.state)} · {x.owner_name}</small></div><button onClick={()=>{setSelected(x.id);setTab('projects')}}>Open</button></div>)}{!data.projects.some(x=>!archives.includes(x.state))&&<p>No active research records.</p>}</div>}
 {(tab==='projects'||tab==='archives')&&<div className="lineage-layout genesis-layout"><aside className="lineage-directory"><div className="lineage-directory-title">{tab==='archives'?'Archived research':'Research projects'}</div><input aria-label="Search projects" placeholder="Search projects" value={search} onChange={e=>setSearch(e.target.value)}/>{list.map(x=><button type="button" key={x.id} className={'genesis-chapter '+(String(selected)===String(x.id)?'current':'')} onClick={()=>{setSelected(x.id);setResult('')}}><span className="genesis-chapter-number">{String(x.id).padStart(2,'0')}</span><div><strong>{x.title}</strong><small>{cap(x.state)} · {x.own?'Your project':x.owner_name}</small></div></button>)}{!list.length&&<p>No matching projects.</p>}</aside>
 <div className="lineage-detail genesis-detail">{!p?<p>Select a research project.</p>:<><span className="genesis-kicker">{cap(p.visibility)} · {cap(p.state)}</span><h2>{p.title}</h2><p className="rna-note">{p.description}</p><div className="genesis-actions">{editable&&<>{p.state==='draft'&&<button disabled={busy} onClick={()=>act('start',{project_id:p.id})}>Start</button>}{p.state==='active'&&<button disabled={busy} onClick={()=>act('pause',{project_id:p.id})}>Pause</button>}{p.state==='paused'&&<button disabled={busy} onClick={()=>act('resume',{project_id:p.id})}>Resume</button>}{['active','paused'].includes(p.state)&&<button disabled={busy} onClick={()=>{if(window.confirm('Mark this research as failed?'))act('fail',{project_id:p.id})}}>Mark failed</button>}{['draft','paused','completed','failed'].includes(p.state)&&<button disabled={busy} onClick={()=>{if(window.confirm('Archive this project?'))act('archive',{project_id:p.id})}}>Archive</button>}<button onClick={()=>open('project-note')}>Add note</button>{!archives.includes(p.state)&&<button onClick={()=>open('petition')}>Request resources</button>}</>}</div>
 <div className="rna-phases">{p.plan.map((x,i)=><div key={i} className={'genesis-chapter '+(i===Number(p.phase_index)?'current':'')}><span className="genesis-chapter-number">{i+1}</span><div><strong>{x.title}</strong><small>{x.days} days · {x.objectives.length} objectives · {i<Number(p.phase_index)||p.state==='completed'?'Completed':i===Number(p.phase_index)?'Current':'Locked'}</small></div></div>)}</div>
 {phase&&p.state!=='completed'&&<section className="lineage-record"><h3>{phase.title}</h3><p>{Math.min(phase.days,Math.floor(p.elapsed/86400))} / {phase.days} days · {phase.objectives.filter((_,i)=>done(i)).length} / {phase.objectives.length} objectives</p>{phase.days>0&&<div className="lineage-progress"><span style={{width:Math.min(100,p.elapsed/(phase.days*86400)*100)+'%'}}/></div>}{phase.objectives.map((o,i)=><div className="rna-row" key={i}><span>{o}</span>{done(i)?<strong>Completed</strong>:editable&&p.state==='active'?<button disabled={busy} onClick={()=>act('objective',{project_id:p.id,index:i})}>{phase.rolls?'Roll D20':'Complete'}</button>:<small>Pending</small>}</div>)}{result&&<p role="status">{result}</p>}{editable&&p.state==='active'&&<button disabled={busy||p.elapsed<phase.days*86400||!phase.objectives.every((_,i)=>done(i))} onClick={()=>act('advance',{project_id:p.id})}>{Number(p.phase_index)+1===p.plan.length?'Complete project':'Advance phase'}</button>}</section>}
 <section className="lineage-record"><h3>Project journal</h3>{data.notes.filter(n=>String(n.project_id)===String(p.id)).map(n=><article key={n.id} className="rna-journal"><strong>{n.title}</strong><small>{n.author_name} · {new Date(n.created_at).toLocaleDateString()}</small><p className="rna-note">{n.detail}</p></article>)}</section></>}</div></div>}
 {tab==='journals'&&<section className="panel"><div className="rna-row"><h2>Personal journal</h2>{data.rna&&!readOnly&&<button onClick={()=>open('note')}>New note</button>}</div>{notes.map(n=><article className="rna-journal" key={n.id}><strong>{n.title}</strong><small>{new Date(n.created_at).toLocaleDateString()}</small><p className="rna-note">{n.detail}</p></article>)}{!notes.length&&<p>No personal notes yet.</p>}</section>}
 {tab==='petitions'&&<section className="panel"><h2>Resource petitions</h2>{data.petitions.map(x=><article key={x.record_id} className="rna-journal"><strong>{x.title} · {cap(x.state)}</strong><p className="rna-note">{x.detail}</p>{x.decision_note&&<p>{x.decision_note}</p>}</article>)}{!data.petitions.length&&<p>Open one of your projects to request resources from the Court.</p>}</section>}
 {modal&&<dialog ref={dialog} className="rna-dialog" onCancel={e=>{e.preventDefault();if(!busy)setModal('')}}><form onSubmit={submit}><div className="rna-row"><h2>{modal==='create'?'Create research project':modal==='petition'?'Resource petition':'Journal entry'}</h2><button type="button" disabled={busy} onClick={()=>setModal('')}>Close</button></div>{error&&<p role="alert" className="lineage-error">{error.replaceAll('_',' ')}</p>}
 {modal==='create'?<div className="rna-create">
 <div className="rna-create-fields">
  <label>Project designation<input required maxLength={160} placeholder="Project name" value={form.title} onChange={e=>field('title',e.target.value)}/></label>
  <label>Research description<textarea required maxLength={12000} placeholder="Describe the aim of this research" value={form.description} onChange={e=>field('description',e.target.value)}/></label>
  <label>Classification<select value={form.visibility} onChange={e=>field('visibility',e.target.value)}><option value="private">Private</option><option value="rna">RNA Internal</option><option value="household">Household</option></select></label>
 </div>
 <section className="rna-phase-editor" aria-label="Research phases">
  <h3>Research phases</h3>
  <div className="rna-phase-list">{form.phases.map((x,i)=><div key={i} className={'rna-phase-item '+(expandedPhase===i?'is-expanded':'')}>
   <div className="rna-phase-summary">
    <span className="rna-phase-number">{i+1}</span>
    <button type="button" className="rna-phase-toggle" aria-expanded={expandedPhase===i} onClick={()=>setExpandedPhase(expandedPhase===i?-1:i)}><strong>{x.title.trim()||'Untitled phase'}</strong><small>{Number(x.days)||0} days · {x.objectivesText.split('\n').filter(v=>v.trim()).length} objectives{x.rolls?' · D20 investigations':''}</small></button>
    <div className="rna-phase-controls">
     <button type="button" aria-label={'Move phase '+(i+1)+' up'} title="Move up" disabled={i===0} onClick={()=>{const next=[...form.phases];[next[i-1],next[i]]=[next[i],next[i-1]];field('phases',next);setExpandedPhase(i-1)}}><i className="fa-solid fa-arrow-up"/></button>
     <button type="button" aria-label={'Move phase '+(i+1)+' down'} title="Move down" disabled={i===form.phases.length-1} onClick={()=>{const next=[...form.phases];[next[i+1],next[i]]=[next[i],next[i+1]];field('phases',next);setExpandedPhase(i+1)}}><i className="fa-solid fa-arrow-down"/></button>
     {form.phases.length>1&&<button type="button" aria-label={'Remove phase '+(i+1)} title="Remove phase" onClick={()=>{field('phases',form.phases.filter((_,j)=>j!==i));setExpandedPhase(Math.min(i,form.phases.length-2))}}><i className="fa-solid fa-trash-can"/></button>}
    </div>
   </div>
   {expandedPhase===i&&<div className="rna-phase-details">
    <label>Phase title<input required maxLength={160} value={x.title} onChange={e=>phaseField(i,'title',e.target.value)}/></label>
    <label>Minimum days<input type="number" min="0" max="365" required value={x.days} onChange={e=>phaseField(i,'days',e.target.value)}/></label>
    <label>Objectives (one per line)<textarea value={x.objectivesText} onChange={e=>phaseField(i,'objectivesText',e.target.value)}/></label>
    <label className="rna-check"><input type="checkbox" checked={x.rolls} onChange={e=>phaseField(i,'rolls',e.target.checked)}/> D20 investigations</label>
   </div>}
  </div>)}</div>
  <button className="rna-add-phase" type="button" disabled={form.phases.length>=30} onClick={()=>{field('phases',[...form.phases,newPhase()]);setExpandedPhase(form.phases.length)}}><i className="fa-solid fa-plus"/> Add phase</button>
 </section>
 <div className="rna-create-totals">
  <div><span>Minimum research duration</span><strong>{form.phases.reduce((n,x)=>n+(Number(x.days)||0),0)} days</strong></div>
  <div><span>Total objectives</span><strong>{form.phases.reduce((n,x)=>n+x.objectivesText.split('\n').filter(v=>v.trim()).length,0)}</strong></div>
 </div>
 </div>:modal==='petition'?<><label>Requested gil<input type="number" min="0" max="100000000" required value={form.gil} onChange={e=>field('gil',e.target.value)}/></label><label>Purpose, materials and equipment requested<textarea required maxLength={4000} value={form.detail} onChange={e=>field('detail',e.target.value)}/></label></>:<><label>Title<input required maxLength={160} value={form.title} onChange={e=>field('title',e.target.value)}/></label><label>Notes<textarea required maxLength={12000} value={form.detail} onChange={e=>field('detail',e.target.value)}/></label></>}
 <button type="submit" disabled={busy}>{busy?'Saving…':'Save'}</button></form></dialog>}
 </section>
}
