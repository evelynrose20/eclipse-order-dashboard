import React,{useEffect,useState} from 'react';
import SearchPicker from './SearchPicker.jsx';
export default function BloodFeeding({character,request,onRefresh,canCommand=false,recordOwner=false}){
 const [data,setData]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[source,setSource]=useState('member'),[target,setTarget]=useState(''),[quantity,setQuantity]=useState(1);
 const path='/characters/'+character.id+'/blood-feeding';
 const load=async()=>setData(await request(path));
 useEffect(()=>{load().catch(e=>setError(e.message))},[character.id]);
 async function act(action,extra={},confirmation){if(busy||confirmation&&!window.confirm(confirmation))return;setBusy(true);setError('');try{await request(path,{method:'POST',body:{action,confirm:true,...extra}});await load();await onRefresh?.();setTarget('')}catch(e){setError(e.message)}finally{setBusy(false)}}
 if(!data)return <section className="dossier-blood"><p role="status">{error||'Opening blood records…'}</p></section>;
 const pending=data.requests.filter(r=>r.state==='pending');
 const options=data.targets.filter(r=>Boolean(r.collar_bound)===(source==='thrall')).map(r=>({id:r.id,name:r.name}));
 if(!data.vampire&&!canCommand&&!pending.length&&data.reserve===100)return null;
 return <section className="dossier-blood"><div className="dossier-blood-head"><div><span>HOUSEHOLD · BLOOD RECORD</span><h3>Feeding & reserves</h3></div><button type="button" onClick={()=>load().catch(e=>setError(e.message))}>Refresh</button></div>
 {error&&<p role="alert">{error.replaceAll('_',' ')}</p>}
 {recordOwner&&data.reserve!==null&&<div><div className="dossier-blood-info"><strong>Blood Reserve · {data.reserve}/100</strong><span>Restores 2 points per hour</span></div><progress max={100} value={data.reserve} aria-label="Blood Reserve"/></div>}
 {data.vampire&&<><div className="dossier-blood-info"><strong>Blood Bags · {data.bags}</strong><button type="button" disabled={busy||data.bags<1||(character.vampire_status?.thirst||0)<25} onClick={()=>act('bag',{},'Consume one Blood Bag?')}>Consume bag · −25 thirst</button></div><div className="dossier-blood-actions"><label>Feeding source <select value={source} onChange={e=>{setSource(e.target.value);setTarget('')}}><option value="member">Member</option><option value="thrall">Thrall</option></select></label><SearchPicker value={target} options={options} groupByCategory={false} ariaLabel="Feeding donor" placeholder="Choose character" onChange={setTarget}/><button type="button" disabled={busy||!target||pending.some(r=>r.vampire_id===character.id)||(character.vampire_status?.thirst||0)<35} onClick={()=>act('request',{donor_id:target},'Send a feeding request to this player?')}>Request feeding · −35 thirst</button></div></>}
 {canCommand&&<div className="dossier-blood-actions"><span>Household stock: {data.stock} · Reserved: {data.bags}</span><label>Quantity <input type="number" min="1" max="100" value={quantity} onChange={e=>setQuantity(Number(e.target.value))}/></label><button type="button" disabled={busy||!Number.isInteger(quantity)||quantity<1||quantity>Math.min(100,data.stock)} onClick={()=>act('issue',{quantity})}>Issue Blood Bags</button></div>}
 {pending.map(r=><div key={r.id} className="dossier-blood-info"><span>{r.vampire_name} → {r.donor_name} · Awaiting approval</span>{r.donor_id===character.id?<div className="dossier-blood-actions"><button disabled={busy||data.reserve<35} onClick={()=>act('accept',{request_id:r.id},'Confirm the agreed RP feeding has completed?')}>Confirm completed feeding</button><button disabled={busy} onClick={()=>act('decline',{request_id:r.id})}>Decline</button></div>:<button disabled={busy} onClick={()=>act('withdraw',{request_id:r.id})}>Withdraw</button>}</div>)}
 </section>
}
