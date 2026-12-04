import React,{useState} from 'react';
import MaterialPicker from './MaterialPicker.jsx';
import SearchPicker from './SearchPicker.jsx';
const kinds={damage:'Damage combatant',heal:'Heal combatant',status:'Apply combat condition',clear_status:'Remove combat condition',consume:'Consume household material',reward:'Grant household material',trigger:'Offer follow-up encounter',flag:'Set encounter flag',clear_flag:'Clear encounter flag'};
export default function SceneOutcomeEditor({scene,update,data,editable}){
 const [active,setActive]=useState(0);
 const choices=scene.choices||[],index=Math.min(active,Math.max(0,choices.length-1)),choice=choices[index],actions=choice?.actions||[];
 const change=list=>update({choices:choices.map((c,i)=>i===index?{...c,actions:list}:c)});
 const patch=(i,p)=>change(actions.map((a,j)=>i===j?{...a,...p}:a));
 if(!choices.length)return <p>Add a destination in Connections before configuring its outcomes.</p>;
 return <section className="es-inspector"><h4>Outcome actions</h4><p>Actions run in order when this branch is resolved. Each action runs once per assignment and branch.</p>
 <nav className="es-toolbar">{choices.map((c,i)=><button type="button" key={i} aria-pressed={i===index} onClick={()=>setActive(i)}>{scene.type==='combat'?(i===0?'Victory':'Defeat'):c.label||'Branch '+(i+1)}</button>)}</nav>
 {actions.map((a,i)=><div className="es-panel" key={i}><div className="es-toolbar"><strong>{i+1}. {kinds[a.type]||a.type}</strong><button type="button" disabled={!editable||i===0} onClick={()=>{const next=[...actions];[next[i-1],next[i]]=[next[i],next[i-1]];change(next)}}>Move up</button><button type="button" disabled={!editable} onClick={()=>change(actions.filter((_,j)=>j!==i))}>Remove</button></div>
 {['damage','heal','consume','reward'].includes(a.type)&&<label>Amount<input type="number" min="1" max="999999" disabled={!editable} value={a.amount??1} onChange={e=>patch(i,{amount:Number(e.target.value)})}/></label>}
 {['consume','reward'].includes(a.type)&&<MaterialPicker value={a.material_id||''} onChange={material_id=>patch(i,{material_id})} options={data.materials||[]} disabled={!editable} ariaLabel="Outcome material"/>}
 {['status','clear_status'].includes(a.type)&&<label>Condition<input maxLength={49} disabled={!editable} value={a.condition||''} onChange={e=>patch(i,{condition:e.target.value})}/></label>}
 {a.type==='trigger'&&<SearchPicker value={String(a.reference_id||'')} onChange={reference_id=>patch(i,{reference_id})} options={data.encounters.filter(e=>e.state==='published').map(e=>({id:e.id,name:e.title}))} disabled={!editable} ariaLabel="Follow-up encounter"/>}
 {['flag','clear_flag'].includes(a.type)&&<label>Encounter flag<input maxLength={64} disabled={!editable} value={a.flag||''} onChange={e=>patch(i,{flag:e.target.value})}/></label>}
 </div>)}
 <select aria-label="Add outcome action" disabled={!editable||actions.length>=12} value="" onChange={e=>{if(e.target.value)change([...actions,{type:e.target.value,amount:1,condition:'Injured',flag:'quest_flag'}])}}><option value="">+ Add outcome action</option>{Object.entries(kinds).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select>
 </section>
}
