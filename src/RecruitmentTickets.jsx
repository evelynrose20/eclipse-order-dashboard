import React,{useEffect,useState} from 'react';
const decode=v=>typeof v==='string'?JSON.parse(v):v;
const date=v=>v?new Date(Number(v)).toLocaleString():'—';
export default function RecruitmentTickets({request}){
 const [data,setData]=useState(null),[tab,setTab]=useState('tickets'),[detail,setDetail]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[settings,setSettings]=useState(null);
 const reload=async()=>{const d=await request('/admin/tickets');setData(d);setSettings(d.config);};
 useEffect(()=>{reload().catch(e=>setError(e.message))},[]);
 const open=async id=>{try{setDetail(await request('/admin/tickets/'+id));}catch(e){setError(e.message)}};
 const run=async(path,body)=>{setBusy(true);setError('');try{await request(path,{method:'POST',body});await reload();if(detail)await open(detail.ticket.id);}catch(e){setError(e.message)}finally{setBusy(false)}};
 const action=(name,body={})=>run('/admin/tickets/'+detail.ticket.id,{action:name,...body});
 const download=()=>{const blob=new Blob([JSON.stringify(decode(detail.ticket.transcript),null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='ticket-'+detail.ticket.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 return <section className="panel">
 <div className="eo-toolbar">{['tickets','trials','transcripts','settings'].map(x=><button key={x} className={'btn '+(tab===x?'primary':'secondary')} onClick={()=>{setTab(x);setDetail(null)}}>{x[0].toUpperCase()+x.slice(1)}</button>)}<button className="btn secondary" onClick={()=>reload().catch(e=>setError(e.message))}>Refresh</button></div>
 {error&&<p role="alert">{error}</p>}
 {!data?<p>Loading records…</p>:tab==='settings'?<form onSubmit={e=>{e.preventDefault();run('/admin/tickets/settings',settings)}}>
 {Object.entries({tickets:'Tickets category ID',trial:'Trial category ID',welcome:'Welcome channel ID',staff:'Recruitment staff role ID',trialRole:'Trial role ID',memberRole:'Member role ID',panel:'Application panel channel ID',days:'Default trial days',welcomeText:'Welcome message ({member}, {start}, {end})'}).map(([k,label])=><label className="field" key={k}><span>{label}</span><input value={settings[k]??''} onChange={e=>setSettings(s=>({...s,[k]:e.target.value}))}/></label>)}
 {['thrall','member'].map(k=><label className="field" key={k}><span>{k==='thrall'?'New Thrall':'New Member'} questions (one per line)</span><textarea rows={8} value={settings.questions[k].join('\n')} onChange={e=>setSettings(s=>({...s,questions:{...s.questions,[k]:e.target.value.split('\n')}}))}/></label>)}
 <div className="eo-toolbar"><button className="btn primary" disabled={busy}>Save settings</button><button type="button" className="btn secondary" disabled={busy} onClick={()=>run('/admin/tickets/publish',{})}>Publish saved panel</button></div></form>:<>
 {data.tickets.filter(t=>tab==='trials'?['trial','final_review'].includes(t.status):tab==='transcripts'?t.status==='closed':true).map(t=><article className="eo-member" key={t.id}><div><strong>#{t.id} — {t.kind==='thrall'?'New Thrall':'New Member'}</strong><small>{t.status} · {date(t.trial_end)}</small></div><button className="btn secondary" onClick={()=>open(t.id)}>View</button></article>)}
 {!data.tickets.length&&<p>No tickets recorded.</p>}
 {detail&&<dialog open style={{position:'relative',width:'100%',maxWidth:'800px',margin:'12px auto',color:'inherit',background:'#171214',border:'1px solid #563137'}}><div className="eo-toolbar"><h3>Ticket #{detail.ticket.id}</h3><button onClick={()=>setDetail(null)}>Close details</button></div>
 <p>Status: {detail.ticket.status} · Trial ends: {date(detail.ticket.trial_end)}</p>
 {detail.ticket.channel_id&&<a href={'https://discord.com/channels/@me/'+detail.ticket.channel_id} target="_blank" rel="noreferrer">Open channel</a>}
 {decode(detail.ticket.answers).map((a,i)=><div key={i}><strong>{a.question}</strong><p style={{whiteSpace:'pre-wrap'}}>{a.answer}</p></div>)}
 {detail.ticket.status!=='closed'&&<div className="eo-toolbar">
 {detail.ticket.status==='review'&&<button disabled={busy} onClick={()=>{const days=window.prompt('Trial duration in days',String(data.config.days));if(days!==null)action('start',{days:Number(days)})}}>Start trial</button>}
 {['trial','final_review'].includes(detail.ticket.status)&&<><button disabled={busy} onClick={()=>{const days=window.prompt('Additional days','7');if(days!==null)action('extend',{days:Number(days)})}}>Extend trial</button><button disabled={busy} onClick={()=>{if(window.confirm('Accept this applicant?'))action('accept')}}>Accept applicant</button></>}
 <button disabled={busy} onClick={()=>action('move',{destination:'tickets'})}>Move to Tickets</button><button disabled={busy} onClick={()=>action('move',{destination:'trial'})}>Move to Trial</button>
 <button disabled={busy} onClick={()=>{const reason=window.prompt('Close reason (channel will be deleted after transcript is saved)');if(reason!==null&&window.confirm('Close this ticket?'))action('close',{reason})}}>Close ticket</button></div>}
 {detail.ticket.transcript&&<><button onClick={download}>Download transcript</button><details><summary>Read transcript</summary>{decode(detail.ticket.transcript).map(m=><article key={m.id}><strong>{m.author} · {m.time}</strong><p style={{whiteSpace:'pre-wrap'}}>{m.content}</p></article>)}</details></>}
 <h4>Activity log</h4>{detail.logs.map(l=><p key={l.id}>{l.created_at} — {l.actor}: {l.action} {l.detail}</p>)}</dialog>}
 </>}</section>
}
