import React,{useEffect,useRef,useState} from 'react';
import SearchPicker from './SearchPicker.jsx';
const Icon=({name})=><i className={'fa-solid fa-'+name} aria-hidden="true"/>;
function Meter({value,label}){return <div className="blood-meter" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}><span style={{width:Math.max(0,Math.min(100,value))+'%'}}/></div>}
function ActionRow({icon,title,description,disabled,onClick}){return <button type="button" className="blood-source" disabled={disabled} onClick={onClick}><span className="blood-source-icon"><Icon name={icon}/></span><span><strong>{title}</strong><small>{description}</small></span><Icon name="chevron-right"/></button>}
export default function BloodFeeding({character,request,onRefresh,canCommand=false,recordOwner=false,onRecover,recoveryBusy=false}){
 const [data,setData]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[modal,setModal]=useState(null),[target,setTarget]=useState(''),[quantity,setQuantity]=useState(1),[receipt,setReceipt]=useState('');
 const dialog=useRef(null),path='/characters/'+character.id+'/blood-feeding';
 const load=async()=>setData(await request(path));
 useEffect(()=>{load().catch(e=>setError(e.message))},[character.id]);
 useEffect(()=>{if(modal&&dialog.current&&!dialog.current.open)dialog.current.showModal()},[modal]);
 function open(type){setError('');setTarget('');setModal(type)}
 async function act(action,extra={},confirmation){if(busy||confirmation&&!window.confirm(confirmation))return;setBusy(true);setError('');try{await request(path,{method:'POST',body:{action,confirm:true,...extra}});await load();await onRefresh?.();setTarget('');setModal(null)}catch(e){setError(e.message)}finally{setBusy(false)}}
 if(!data)return error?<p role="alert">{error}</p>:null;
 const pending=data.requests.filter(r=>r.state==='pending'),status=character.vampire_status,thirst=status?.thirst??0;
 const options=data.targets.filter(r=>Boolean(Number(r.collar_bound))===(modal==='thrall')).map(r=>({id:r.id,name:r.name}));
 const blocked=busy||pending.some(r=>r.vampire_id===character.id)||thirst<35;
 const showReserve=recordOwner&&data.reserve!==null;
 const minutes=Math.ceil((100-(data.reserve??100))*30);
 const hasFeeding=Boolean(status)||showReserve||pending.length;
 if(!hasFeeding&&!canCommand)return null;
 return <section className="blood-workspace">
 {error&&!modal&&<p role="alert" className="blood-error">{error.replaceAll('_',' ')}</p>}
 <div className="blood-card-grid">
 {status&&<article className="blood-card"><div className="blood-card-label">VAMPIRE · BLOOD RESERVES</div><div className="blood-value-line"><strong className="blood-big-value">{thirst} / 100</strong><span>{status.condition}</span></div><Meter label="Blood Thirst" value={thirst}/><div className="blood-divider"/>
 {data.vampire&&<div className="blood-source-list">
 <ActionRow icon="users" title="Feed from a member" description="Select a character · −35 thirst" disabled={blocked} onClick={()=>open('member')}/>
 <ActionRow icon="user" title="Feed from a thrall" description="Select a thrall · −35 thirst" disabled={blocked} onClick={()=>open('thrall')}/>
 <ActionRow icon="droplet" title="Consume Blood Bag" description={data.bags+' available · −25 thirst'} disabled={busy||data.bags<1||thirst<25} onClick={()=>act('bag',{},'Consume one Blood Bag?')}/>
 <ActionRow icon="heart-pulse" title="Blood recovery" description="Restore 15% maximum HP · +20 thirst" disabled={recoveryBusy||thirst>=50||character.hp<=0||character.hp>=character.max_hp} onClick={onRecover}/>
 </div>}<p className="blood-note">Thirst increases by 1 point per hour.{!data.vampire?' Only the character owner may feed.':''}</p></article>}
 {showReserve&&<article className="blood-card"><div className="blood-card-label">HOUSEHOLD · BLOOD RECORD</div><div className="blood-value-line"><strong>Blood Reserve</strong><strong>{data.reserve} / 100</strong></div><Meter label="Blood Reserve" value={data.reserve}/>
 <div className="blood-value-line blood-meta"><span>Recovery rate</span><strong>{data.reserve_regenerates?'2 points/hour':'No passive recovery'}</strong></div>
 <div className="blood-value-line blood-meta"><span>{data.reserve_regenerates?'Time until fully recovered':'Reserve recovery'}</span><strong>{data.reserve_regenerates?(minutes?Math.floor(minutes/60)+'h '+minutes%60+'m':'Fully recovered'):'Not automatic'}</strong></div><div className="blood-divider"/><div className="blood-value-line"><span><Icon name="droplet"/> Available Blood Bags</span><strong>{data.bags}</strong></div></article>}
 </div>
 {(canCommand||pending.length>0||hasFeeding)&&<div className="blood-toolbar">{canCommand&&<button type="button" className="btn secondary" onClick={()=>open('stock')}><Icon name="box"/> Manage Blood Bags</button>}<button type="button" className="btn secondary" onClick={()=>{load().catch(e=>setError(e.message));onRefresh?.()}}>Refresh blood records</button></div>}
 {pending.length>0&&<article className="blood-card"><div className="blood-card-label">FEEDING REQUESTS</div>{pending.map(r=><div key={r.id} className="blood-request"><div><strong>{r.vampire_name} → {r.donor_name}</strong><small>Awaiting approval</small></div>{r.donor_id===character.id?<div className="dossier-blood-actions"><button type="button" disabled={busy||data.reserve<35} onClick={()=>act('accept',{request_id:r.id},'Confirm the agreed RP feeding has completed?')}>Confirm completed feeding</button><button type="button" disabled={busy} onClick={()=>act('decline',{request_id:r.id})}>Decline</button></div>:<button type="button" disabled={busy} onClick={()=>act('withdraw',{request_id:r.id})}>Withdraw</button>}</div>)}</article>}
 {modal&&<dialog ref={dialog} className="blood-dialog" onCancel={e=>{if(busy)e.preventDefault();else setModal(null)}} aria-label={modal==='stock'?'Manage Blood Bags':'Select feeding donor'}><div className="blood-value-line"><h3>{modal==='stock'?'Blood Bag supplies':modal==='thrall'?'Feed from a thrall':'Feed from a member'}</h3><button type="button" disabled={busy} onClick={()=>setModal(null)}>Close</button></div>{error&&<p className="blood-error" role="alert">{error.replaceAll('_',' ')}</p>}
 {modal==='stock'?<><div className="blood-value-line"><span>Household stock</span><strong>{data.stock}</strong></div><div className="blood-value-line"><span>Character inventory</span><strong>{data.bags}</strong></div><label>Quantity<input type="number" min="1" max="100" value={quantity} onChange={e=>setQuantity(Number(e.target.value))}/></label><button type="button" disabled={busy||!Number.isInteger(quantity)||quantity<1||quantity>Math.min(100,data.stock)} onClick={()=>act('issue',{quantity})}>Issue Blood Bags</button><div className="blood-divider"/><label>Supply receipt reference<input value={receipt} maxLength={200} onChange={e=>setReceipt(e.target.value)} placeholder="Approved supply delivery"/></label><button type="button" disabled={busy||!receipt.trim()||!Number.isInteger(quantity)||quantity<1||quantity>100} onClick={()=>act('stock',{quantity,note:receipt},'Record this completed supply delivery?')}>Record stock receipt</button></>:<><SearchPicker value={target} options={options} groupByCategory={false} ariaLabel="Feeding donor" placeholder="Choose character" onChange={setTarget}/><p>Reduces thirst by 35 after the donor confirms the completed RP scene.</p><button type="button" disabled={blocked||!target} onClick={()=>act('request',{donor_id:target})}>Send feeding request</button></>}
 </dialog>}
 </section>
}
