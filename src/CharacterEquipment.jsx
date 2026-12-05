import React,{useEffect,useState} from 'react';
import './commerce.css';
import './treasury.css';

const SLOT_LABELS={weapon:'Weapon',armor:'Armor',tool:'Tool',accessory:'Accessory'};
export default function CharacterEquipment({character,request,canEquip=false}){
 const [data,setData]=useState(null);
 const [wallet,setWallet]=useState(null);
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 const [query,setQuery]=useState(''),[slotFilter,setSlotFilter]=useState('all'),[supplies,setSupplies]=useState([]);
 useEffect(()=>{let live=true;setSupplies([]);if(canEquip)request('/workshop/reserved').then(rows=>{if(live)setSupplies(rows.filter(r=>r.character_id===character.id))}).catch(()=>{});return()=>{live=false}},[character.id,canEquip]);
 async function reload(){setData(await request('/commerce/characters/'+character.id+'/equipment'))}
 useEffect(()=>{setData(null);setWallet(null);setError('');reload().catch(e=>setError(e.message));request('/treasury/characters/'+character.id).then(setWallet).catch(()=>{})},[character.id]);
 async function toggle(item){
  setBusy(true);setError('');
  try{await request('/commerce/characters/'+character.id+'/equipment/'+item.id+'/equip',{method:'POST',body:{equipped:!item.equipped}});await reload()}
  catch(e){setError(e.message||String(e))}
  finally{setBusy(false)}
 }
 const items=data?.items||[];
 const bonuses=data?.bonuses||{attack:0,defense:0,tool:0};
 return <section className="eo-equipment-sheet journal-armory">
  <div className="eo-equipment-heading"><div><h4>Equipment & Armory</h4></div><small>Individual items · one per slot</small></div>
  <div className="eo-character-wallet"><div><strong><i className="fa-solid fa-coins"/> Personal gil</strong><strong className="eo-character-wallet-balance">{wallet?Number(wallet.balance||0).toLocaleString():'—'} gil</strong></div>{wallet?.history?.[0]&&<small>Last payment: +{wallet.history[0].amount} gil · {wallet.history[0].kind.replaceAll('_',' ')}</small>}</div>
  {error&&<p className="alert" role="alert">{error.replaceAll('_',' ')}</p>}
  {!data&&!error&&<p>Opening equipment inventory…</p>}
  {data&&<>
   <div className="eo-equipped-bonuses"><span>Gear attack <strong>+{bonuses.attack}</strong></span><span>Gear defense <strong>+{bonuses.defense}</strong></span><span>Tool skill <strong>+{bonuses.tool}</strong></span></div>
   <div className="journal-armory-columns"><div><h5>Equipped gear</h5><div className="eo-equipped-slots">{Object.entries(SLOT_LABELS).map(([slot,label])=>{
    const equipped=items.find(i=>i.slot===slot&&i.equipped);
    return <div key={slot} className={'eo-equipped-slot '+(equipped?'filled':'')}><span><i className={'fa-solid '+({weapon:'fa-khanda',armor:'fa-shield-halved',tool:'fa-hammer',accessory:'fa-gem'})[slot]}/> {label}</span><strong>{equipped?.name||'Not equipped'}</strong>{equipped&&<small>{[equipped.attack_bonus&&'Attack +'+equipped.attack_bonus,equipped.defense_bonus&&'Defense +'+equipped.defense_bonus,equipped.tool_bonus&&'Tool +'+equipped.tool_bonus].filter(Boolean).join(' · ')||'Character equipment'}</small>}</div>
   })}</div>
   </div><div className="journal-bag"><h5>Equipment bag</h5><div className="journal-roster-filters"><label>Search gear<input type="search" value={query} onChange={e=>setQuery(e.target.value)}/></label><label>Slot<select value={slotFilter} onChange={e=>setSlotFilter(e.target.value)}><option value="all">All slots</option>{Object.entries(SLOT_LABELS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label></div>
   <div className="eo-equipment-items">{items.length?items.filter(i=>(slotFilter==='all'||i.slot===slotFilter)&&i.name.toLowerCase().includes(query.toLowerCase())).map(i=><article key={i.id}><div><strong>{i.name}</strong><small>{i.slot} · Level {i.minimum_level}+</small></div><span>{i.equipped?'Equipped':'In bag'}</span>{canEquip&&<button type="button" className="btn secondary" disabled={busy||(!i.equipped&&Number(character.level||1)<Number(i.minimum_level))} onClick={()=>toggle(i)}>{i.equipped?'Unequip':'Equip'}</button>}</article>):<p>No crafted gear yet. Use the Order Workshop's Forge & tool bench to make equipment using FC materials.</p>}</div>
   </div></div>{canEquip&&<section className="journal-supplies"><h5>Reserved workshop goods</h5>{supplies.length?supplies.map(i=><div className="journal-check" key={i.material_id}><i className="fa-solid fa-box"/><span>{i.name}</span><strong>×{i.quantity}</strong></div>):<p>No reserved goods.</p>}<small>Combat consumables such as Ether can be used from Combat items during an encounter.</small></section>}
   <small>Gear bonuses are separate from base class statistics.</small>
  </>}
 </section>;
}
