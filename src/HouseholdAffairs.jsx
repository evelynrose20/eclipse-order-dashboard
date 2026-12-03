import React,{useEffect,useState} from 'react';
import './household-affairs.css';
const tabs=[['court','Inner Court'],['branch','Branches'],['petition','Petitions'],['appointment','Appointments'],['decree','Decrees'],['charter','House Charter']];
const categories=['funding','business','research','expedition','branch','appointment','clearance','dispute','other'];
const empty={title:'',detail:'',category:'other',character_id:''};
export default function HouseholdAffairs({request}){
 const [tab,setTab]=useState('court'),[data,setData]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[selected,setSelected]=useState(null),[form,setForm]=useState(null),[note,setNote]=useState('');
 const load=async()=>setData(await request('/household-affairs'));
 useEffect(()=>{load().catch(e=>setError(e.message))},[request]);
 useEffect(()=>{setNote('')},[selected,tab]);
 const records=data?.records||[],rows=records.filter(r=>tab==='court'?r.kind==='appointment'&&r.category==='court'&&r.state==='approved':r.kind===tab);
 const record=rows.find(r=>r.id===selected)||rows[0];
 const manage=data?.manage,canCreate=tab==='petition'||manage&&tab!=='court';
 async function act(path,body){setBusy(true);setError('');try{await request(path,{method:'POST',body});await load();setForm(null);setNote('')}catch(e){setError(e.message)}finally{setBusy(false)}}
 const action=(name,body)=>act('/household-affairs/'+record.id+'/'+name,body);
 function create(kind){setError('');setForm({...empty,kind,category:kind==='appointment'?'office':'other'})}
 function changeTab(next){setTab(next);setSelected(null);setForm(null)}
 return <section className="gov-root household-affairs">
 <header className="ha-heading"><div><span>HYDRA · THE INNER CHAMBER</span><h2>Household Affairs</h2><p>The household's petitions, appointments and enduring decisions.</p></div><button type="button" onClick={()=>load().catch(e=>setError(e.message))}>Refresh</button></header>
 <nav className="ha-tabs" aria-label="Household affairs">{tabs.map(([id,label])=><button type="button" key={id} aria-current={tab===id?'page':undefined} onClick={()=>changeTab(id)}>{label}</button>)}</nav>
 {error&&<p role="alert" className="ha-error">{error}</p>}
 {!data?<p>Opening the household records…</p>:<>
 {tab==='court'&&<><div className="ha-sovereigns">{[1,2].map(n=><div key={n}><i className="fa-solid fa-crown" aria-hidden="true"/><h3>Sovereign {n}</h3><small>Clearance 010</small></div>)}</div><p className="ha-muted">The Inner Court advises the sovereigns. Its ballots are advisory.</p>{manage&&<button onClick={()=>{changeTab('appointment');setForm({...empty,kind:'appointment',category:'court'})}}>Appoint court representative</button>}</>}
 {tab==='branch'&&<div className="ha-sovereigns">{['The Veil','The Thorn'].map(n=><div key={n}><h3>{n}</h3><small>Founding branch</small></div>)}</div>}
 <div className="ha-layout"><aside className="ha-panel"><div className="ha-panel-title"><h3>{tabs.find(t=>t[0]===tab)?.[1]}</h3>{canCreate&&<button type="button" onClick={()=>create(tab)}>+ New</button>}</div>
 {rows.length?rows.map(r=><button type="button" className={'ha-record '+(record?.id===r.id?'selected':'')} key={r.id} onClick={()=>setSelected(r.id)}><strong>{r.title}</strong><small>{r.character_name||r.category||r.kind} · {r.state}</small></button>):<p className="ha-muted">No records have been entered.</p>}</aside>
 {record&&<article className="ha-panel ha-detail"><div className="ha-panel-title"><h3>{record.title}</h3><span>{record.state}</span></div>{record.character_name&&<p>{record.character_name}</p>}<p className="ha-body">{record.detail}</p>
 {record.decision_note&&<><h4>Decision</h4><p className="ha-body">{record.decision_note}</p></>}
 {record.kind==='petition'&&<><h4>Deliberation</h4>{record.comments.map(c=><p className="ha-comment" key={c.id}>{c.detail}</p>)}<div className="ha-votes">{record.votes.map(v=><span key={v.vote}>{v.vote}: {v.count}</span>)}</div>
 {record.state==='submitted'&&<><label>Discussion or decision note<textarea value={note} maxLength={4000} onChange={e=>setNote(e.target.value)}/></label><div className="ha-actions"><button disabled={busy||!note.trim()} onClick={()=>action('comment',{detail:note})}>Add note</button>{data.court&&!record.own&&!['dispute','clearance'].includes(record.category)&&['yes','no','abstain'].map(v=><button key={v} disabled={busy} aria-pressed={record.my_vote===v} onClick={()=>action('vote',{vote:v})}>{v}</button>)}{manage&&!record.own&&['approved','rejected'].map(state=><button key={state} disabled={busy||!note.trim()} onClick={()=>action('decision',{state,note})}>{state==='approved'?'Approve':'Reject'}</button>)}{record.own&&<button disabled={busy} onClick={()=>action('withdraw',{})}>Withdraw petition</button>}</div></>}</>}
 {manage&&record.state==='approved'&&['branch','appointment','decree'].includes(record.kind)&&<button disabled={busy} onClick={()=>{if(window.confirm('Archive this record?'))action('archive',{})}}>Archive record</button>}
 </article>}</div>
 {form&&<dialog open className="ha-dialog" onKeyDown={e=>{if(e.key==='Escape')setForm(null)}}><form onSubmit={e=>{e.preventDefault();act('/household-affairs',form)}}><div className="ha-panel-title"><h3>New {form.kind}</h3><button type="button" onClick={()=>setForm(null)}>Close</button></div><label>Title<input autoFocus required maxLength={160} value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label>
 {form.kind==='petition'&&<label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>}
 {form.kind==='appointment'&&<><label>Position type<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}><option value="office">Household office</option><option value="court">Inner Court</option></select></label><label>Character<select required value={form.character_id} onChange={e=>setForm({...form,character_id:e.target.value})}><option value="">Choose character</option>{data.characters.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label></>}
 <label>Details<textarea required maxLength={12000} rows={7} value={form.detail} onChange={e=>setForm({...form,detail:e.target.value})}/></label><button type="submit" disabled={busy}>Save record</button></form></dialog>}
 </>}
 </section>
}
