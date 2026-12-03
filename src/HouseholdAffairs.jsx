import React,{useEffect,useRef,useState} from 'react';
import OrderEmblem from './OrderEmblem.jsx';
import {ORDER_BRANCHES} from './hydraBranches.js';
import './household-affairs.css';
const tabs=[['court','Inner Court'],['branch','Branches'],['petition','Petitions'],['appointment','Appointments'],['decree','Decrees'],['charter','House Charter']];
const icons={court:'crown',branch:'code-branch',petition:'scroll',appointment:'user-tag',decree:'stamp',charter:'book'};
const names={court:'Court representative',branch:'Branch',petition:'Petition',appointment:'Appointment',decree:'Decree',charter:'Charter revision'};
const titleCase=s=>String(s||'').replace(/_/g,' ').replace(/^./,x=>x.toUpperCase());
const stamp=s=>s?new Date(s).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}):'—';
const Icon=({name})=><i className={'fa-solid fa-'+name} aria-hidden="true"/>;
const State=({value})=><span className={'ha-state ha-state-'+value}>{titleCase(value==='submitted'?'Awaiting decision':value)}</span>;
const categories=['funding','business','research','expedition','branch','appointment','clearance','dispute','other'];
const empty={title:'',detail:'',category:'other',character_id:''};
export default function HouseholdAffairs({request}){
 const [tab,setTab]=useState('court'),[data,setData]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[selected,setSelected]=useState(null),[form,setForm]=useState(null),[note,setNote]=useState('');
 const [query,setQuery]=useState(''),[filter,setFilter]=useState('all');
 const dialogRef=useRef(null);
 useEffect(()=>{if(form&&dialogRef.current&&!dialogRef.current.open)dialogRef.current.showModal()},[form]);
 const load=async()=>setData(await request('/household-affairs'));
 useEffect(()=>{let active=true;request('/household-affairs').then(result=>{if(active)setData(result)}).catch(e=>{if(active)setError(e.message)});return()=>{active=false}},[request]);
 
 const records=data?.records||[],court=records.filter(r=>r.kind==='appointment'&&r.category==='court'&&r.state==='approved'),pending=records.filter(r=>r.kind==='petition'&&r.state==='submitted');
 const allRows=tab==='court'?court:records.filter(r=>r.kind===tab);
 const rows=allRows.filter(r=>(filter==='all'||r.state===filter)&&[r.title,r.detail,r.character_name,r.category].join(' ').toLowerCase().includes(query.toLowerCase()));
 const record=rows.find(r=>r.id===selected)||rows[0];
 useEffect(()=>{setNote('')},[record?.id,tab]);
 const manage=data?.manage,canCreate=tab==='petition'||manage&&tab!=='court';
 async function act(path,body){setBusy(true);setError('');try{await request(path,{method:'POST',body});await load();setForm(null);setNote('')}catch(e){setError(e.message)}finally{setBusy(false)}}
 const action=(name,body)=>act('/household-affairs/'+record.id+'/'+name,body);
 function create(kind){setError('');setForm({...empty,kind,category:kind==='appointment'?'office':'other'})}
 function changeTab(next){setTab(next);setSelected(null);setForm(null);setQuery('');setFilter('all')}
 return <section className="gov-root household-affairs">
 <header className="ha-heading"><OrderEmblem className="ha-crest"/><div className="ha-title"><span>HYDRA · THE INNER CHAMBER</span><h2>Household Affairs</h2><p>The court, its petitions and the household's enduring decisions.</p></div><button type="button" onClick={()=>load().catch(e=>setError(e.message))}><Icon name="rotate"/> Refresh</button></header>
 <div className="ha-shell"><nav className="ha-tabs" aria-label="Household affairs"><span className="ha-rail-title">Household register</span>{tabs.map(([id,label],i)=><button type="button" key={id} aria-current={tab===id?'page':undefined} onClick={()=>changeTab(id)}><Icon name={icons[id]}/><span>{label}</span><small>{String(i+1).padStart(2,'0')}</small></button>)}</nav>
 <div className="ha-main">
 {error&&<p role="alert" className="ha-error">{error}</p>}
 {!data?<p className="ha-panel">Opening the household records…</p>:<>
 <div className="ha-section-title"><div><span className="ha-kicker">HOUSEHOLD REGISTER</span><h3>{tabs.find(t=>t[0]===tab)?.[1]}</h3></div>{canCreate&&<button className="ha-primary" type="button" onClick={()=>create(tab)}><Icon name="plus"/> {tab==='charter'?'New revision':'New '+names[tab].toLowerCase()}</button>}</div>
 {tab==='court'&&<div className="ha-court-grid"><section className="ha-panel ha-chamber"><div className="ha-panel-title"><h3><Icon name="crown"/> The audience chamber</h3><span>{court.length} appointments</span></div>
 <div className="ha-dais"><div className="ha-sovereigns">{[1,2].map(n=><div key={n} className="ha-throne"><Icon name="crown"/><small>Clearance 010</small><h3>Sovereign {n}</h3><span>Seat not assigned</span></div>)}</div></div>
 <div className="ha-table-room"><div className="ha-court-table"><OrderEmblem className="ha-table-crest"/><span>The Inner Court</span><small>Advisory chamber</small></div><div className="ha-seats">{court.map(r=><button key={r.id} type="button" className="ha-seat" aria-pressed={record?.id===r.id} onClick={()=>{setQuery('');setFilter('all');setSelected(r.id)}}><Icon name="user"/><span><strong>{r.character_name||r.title}</strong><small>{r.title}</small></span></button>)}</div>{!court.length&&<p className="ha-muted">No representatives have been appointed.</p>}</div>
 <div className="ha-chamber-foot"><span>Advisory ballots do not bind the sovereigns.</span>{manage&&<button type="button" onClick={()=>{changeTab('appointment');setForm({...empty,kind:'appointment',category:'court'})}}><Icon name="plus"/> Appoint representative</button>}</div></section>
 <section className="ha-panel ha-docket"><div className="ha-panel-title"><h3><Icon name="scroll"/> Matters before the court</h3><span>{pending.length} pending</span></div>{pending.length?pending.map(r=><button className="ha-record" key={r.id} onClick={()=>{changeTab('petition');setSelected(r.id)}}><strong>{r.title}</strong><small>{titleCase(r.category)} · {stamp(r.created_at)}</small><State value={r.state}/></button>):<div className="ha-empty"><Icon name="scroll"/><p>No petitions awaiting decision.</p></div>}<button type="button" onClick={()=>changeTab('petition')}>Open petition register <Icon name="arrow-right"/></button></section></div>}
 {tab==='branch'&&<div className="ha-founders">{ORDER_BRANCHES.map(branch=><div key={branch.name}><i className={'fa-solid '+branch.symbol} aria-hidden="true"/><div><span className="ha-kicker">{branch.short}</span><h3>{branch.name}</h3><small>Founding branch · {branch.lead}</small></div></div>)}</div>}
 {(tab!=='court'||court.length>0)&&<div className={'ha-layout '+(!record?'ha-layout-empty':'')}><aside className="ha-panel"><div className="ha-panel-title"><h3>{tab==='court'?'Court appointments':'Record register'}</h3><span>{allRows.length} records</span></div>
 <div className="ha-filters"><input aria-label="Search records" placeholder="Search records…" value={query} onChange={e=>{setQuery(e.target.value);setSelected(null)}}/>{tab!=='court'&&<select aria-label="Filter by state" value={filter} onChange={e=>{setFilter(e.target.value);setSelected(null)}}>{['all','submitted','approved','rejected','withdrawn','archived'].map(s=><option key={s} value={s}>{s==='all'?'All states':titleCase(s)}</option>)}</select>}</div>
 {rows.length?rows.map(r=><button type="button" className={'ha-record '+(record?.id===r.id?'selected':'')} key={r.id} onClick={()=>setSelected(r.id)}><Icon name={icons[r.kind]}/><span><strong>{r.title}</strong><small>{r.character_name||titleCase(r.category||r.kind)} · {stamp(r.created_at)}</small></span><State value={r.state}/></button>):<div className="ha-empty"><Icon name={icons[tab]}/><p>{allRows.length?'No matching records.':'No records have been entered.'}</p></div>}</aside>
 {record&&<article className="ha-panel ha-detail"><div className="ha-panel-title"><h3>{record.title}</h3><State value={record.state}/></div><div className="ha-record-meta"><span>Record #{record.id}</span><span>Entered {stamp(record.created_at)}</span>{record.character_name&&<span>{record.character_name}</span>}</div><p className="ha-body">{record.detail}</p>
 {record.decision_note&&<><h4>Decision</h4><p className="ha-body">{record.decision_note}</p></>}
 {record.kind==='petition'&&<><h4><Icon name="comments"/> Deliberation</h4>{record.comments.map(c=><div className="ha-comment" key={c.id}><small>{c.own?'Your note':'Recorded note'} · {stamp(c.created_at)}</small><p>{c.detail}</p></div>)}<div className="ha-ballot"><span className="ha-kicker">ADVISORY BALLOT</span><div className="ha-vote-track">{record.votes.map(v=><i key={v.vote} className={'ha-vote-'+v.vote} style={{width:(v.count/Math.max(1,record.votes.reduce((n,x)=>n+x.count,0))*100)+'%'}}/>)}</div><div className="ha-votes">{record.votes.map(v=><span key={v.vote}>{titleCase(v.vote)} <strong>{v.count}</strong></span>)}</div></div>
 {record.state==='submitted'&&<><label>Discussion or decision note<textarea value={note} maxLength={4000} onChange={e=>setNote(e.target.value)}/></label><div className="ha-actions"><button disabled={busy||!note.trim()} onClick={()=>action('comment',{detail:note})}>Add note</button>{data.court&&!record.own&&!['dispute','clearance'].includes(record.category)&&['yes','no','abstain'].map(v=><button key={v} disabled={busy} aria-pressed={record.my_vote===v} onClick={()=>action('vote',{vote:v})}>{v}</button>)}{manage&&!record.own&&['approved','rejected'].map(state=><button key={state} disabled={busy||!note.trim()} onClick={()=>action('decision',{state,note})}>{state==='approved'?'Approve':'Reject'}</button>)}{record.own&&<button disabled={busy} onClick={()=>action('withdraw',{})}>Withdraw petition</button>}</div></>}</>}
 {manage&&record.state==='approved'&&['branch','appointment','decree'].includes(record.kind)&&<button disabled={busy} onClick={()=>{if(window.confirm('Archive this record?'))action('archive',{})}}>Archive record</button>}
 </article>}</div>}
 {form&&<dialog ref={dialogRef} className="ha-dialog" aria-label="Create household record" onCancel={()=>setForm(null)}><form onSubmit={e=>{e.preventDefault();act('/household-affairs',form)}}><div className="ha-panel-title"><h3>New {names[form.kind].toLowerCase()}</h3><button type="button" onClick={()=>setForm(null)}>Close</button></div><label>Title<input autoFocus required maxLength={160} value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label>
 {form.kind==='petition'&&<label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>}
 {form.kind==='appointment'&&<><label>Position type<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}><option value="office">Household office</option><option value="court">Inner Court</option></select></label><label>Character<select required value={form.character_id} onChange={e=>setForm({...form,character_id:e.target.value})}><option value="">Choose character</option>{data.characters.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label></>}
 <label>Details<textarea required maxLength={12000} rows={7} value={form.detail} onChange={e=>setForm({...form,detail:e.target.value})}/></label>{error&&<p role="alert" className="ha-error">{error}</p>}<button className="ha-primary" type="submit" disabled={busy}>Save record</button></form></dialog>}
 </>}
 </div></div>
 </section>
}
