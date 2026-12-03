import React,{useEffect,useRef,useState} from 'react';
export default function BloodBagInventory({character,request,onRefresh,canCommand=false,recordOwner=false}){
 const [data,setData]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[open,setOpen]=useState(false),[quantity,setQuantity]=useState(1),[receipt,setReceipt]=useState('');
 const dialog=useRef(null),path='/characters/'+character.id+'/blood-feeding';
 const load=async()=>setData(await request(path));
 useEffect(()=>{if(recordOwner||canCommand)load().catch(e=>setError(e.message))},[character.id,recordOwner,canCommand]);
 useEffect(()=>{if(open&&dialog.current&&!dialog.current.open)dialog.current.showModal()},[open]);
 async function act(action,extra={},confirmation){if(busy||confirmation&&!window.confirm(confirmation))return;setBusy(true);setError('');try{await request(path,{method:'POST',body:{action,confirm:true,...extra}});await load();await onRefresh?.();setOpen(false)}catch(e){setError(e.message)}finally{setBusy(false)}}
 if(!recordOwner&&!canCommand)return null;
 if(!data)return error?<p role="alert">{error}</p>:null;
 if(!data.bags&&!data.vampire&&!canCommand)return null;
 return <section className="eo-equipment-sheet"><div className="eo-equipment-heading"><div><span>PERSONAL INVENTORY</span><h4>Consumables</h4></div></div>
 {error&&!open&&<p role="alert">{error.replaceAll('_',' ')}</p>}
 <div className="eo-equipment-items"><article><div><strong><i className="fa-solid fa-droplet" aria-hidden="true"/> Blood Bag</strong><small>Consumable · reduces Blood Thirst by 25</small></div><span>× {data.bags}</span>{data.vampire&&<button type="button" className="btn secondary" disabled={busy||!data.bags||(character.vampire_status?.thirst??0)<25} onClick={()=>act('bag',{},'Consume one Blood Bag?')}>Consume</button>}{canCommand&&<button type="button" className="btn secondary" onClick={()=>{setError('');setOpen(true)}}>Manage supplies</button>}</article></div>
 {open&&<dialog ref={dialog} className="blood-dialog" aria-label="Blood Bag supplies" onCancel={e=>{if(busy)e.preventDefault();else setOpen(false)}}><div className="blood-value-line"><h3>Blood Bag supplies</h3><button type="button" disabled={busy} onClick={()=>setOpen(false)}>Close</button></div>{error&&<p role="alert">{error.replaceAll('_',' ')}</p>}<div className="blood-value-line"><span>Household stock</span><strong>{data.stock}</strong></div><div className="blood-value-line"><span>Character inventory</span><strong>{data.bags}</strong></div><label>Quantity<input type="number" min="1" max="100" value={quantity} onChange={e=>setQuantity(Number(e.target.value))}/></label><button type="button" disabled={busy||!Number.isInteger(quantity)||quantity<1||quantity>Math.min(100,data.stock)} onClick={()=>act('issue',{quantity})}>Issue Blood Bags</button><div className="blood-divider"/><label>Supply receipt reference<input value={receipt} maxLength={200} onChange={e=>setReceipt(e.target.value)}/></label><button type="button" disabled={busy||!receipt.trim()||!Number.isInteger(quantity)||quantity<1||quantity>100} onClick={()=>act('stock',{quantity,note:receipt},'Record this completed supply delivery?')}>Record stock receipt</button></dialog>}
 </section>
}
