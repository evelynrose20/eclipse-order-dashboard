import React from 'react';
export default function CombatAbilityEditor({abilities=[],onChange}){
 const update=(i,patch)=>onChange(abilities.map((a,j)=>j===i?{...a,...patch}:a));
 return <section className="combat-ability-editor"><h3>Custom attacks & spells</h3>{abilities.map((a,i)=><details key={i}><summary>{a.name||'New ability'} · {a.kind}</summary><div className="combat-ability-fields">
 <label>Name<input required maxLength={60} value={a.name} onChange={e=>update(i,{name:e.target.value})}/></label>
 <label>Resolution<select value={a.kind} onChange={e=>update(i,{kind:e.target.value,damageFormula:'',targetMode:e.target.value==='attack'?'target':a.targetMode})}>{['attack','damage','healing','custom'].map(k=><option key={k}>{k}</option>)}</select></label>
 <label>Roll formula<input required maxLength={120} value={a.formula} onChange={e=>update(i,{formula:e.target.value})}/></label>
 {a.kind==='attack'&&<label>Damage on hit<input maxLength={120} value={a.damageFormula||''} placeholder="2d6+3" onChange={e=>update(i,{damageFormula:e.target.value})}/></label>}
 <label>Target<select value={a.targetMode??(a.kind==='attack'?'target':'none')} onChange={e=>update(i,{targetMode:e.target.value,...(e.target.value==='ground'?{radius:a.radius||5,range:a.range??25,effect:a.effect?{...a.effect,persistent:false}:null}:{})})}>{['none','self','target',...(a.kind==='attack'?[]:['ground'])].map(k=><option key={k}>{k}</option>)}</select></label>
 <label>Range<input type="number" min="0" max="10000" step=".1" value={a.range??''} placeholder="Unlimited" onChange={e=>update(i,{range:e.target.value===''?null:Number(e.target.value)})}/></label>
 {a.targetMode==='ground'&&<label>Area radius<input type="number" min="0.1" max="10000" step=".1" value={a.radius||5} onChange={e=>update(i,{radius:Number(e.target.value)})}/></label>}
 <label>Cast time (rounds)<input type="number" min="0" max="20" value={a.castRounds||0} disabled={!!a.reaction} onChange={e=>update(i,{castRounds:Number(e.target.value)})}/></label>
 <label><input type="checkbox" checked={!!a.reaction} onChange={e=>update(i,{reaction:e.target.checked,castRounds:e.target.checked?0:a.castRounds||0})}/> Reaction (once per round)</label>
 <label>MP cost<input type="number" min="0" max="999999" value={a.mpCost||0} onChange={e=>update(i,{mpCost:Number(e.target.value)})}/></label>
 <label>Cooldown (rounds)<input type="number" min="0" max="100" value={a.cooldown||0} onChange={e=>update(i,{cooldown:Number(e.target.value)})}/></label>
 <label><input type="checkbox" checked={!!a.effect} onChange={e=>update(i,{effect:e.target.checked?{name:'',description:'',rounds:1,persistent:false}:null})}/> Apply status</label>
 {a.effect&&<><label>Status name<input required maxLength={50} value={a.effect.name} onChange={e=>update(i,{effect:{...a.effect,name:e.target.value}})}/></label><label>Rounds<input type="number" min="1" max="100" value={a.effect.rounds} onChange={e=>update(i,{effect:{...a.effect,rounds:Number(e.target.value)}})}/></label><label>Description<textarea maxLength={1000} value={a.effect.description||''} onChange={e=>update(i,{effect:{...a.effect,description:e.target.value}})}/></label><label><input type="checkbox" disabled={a.targetMode==='ground'} checked={a.effect.persistent} onChange={e=>update(i,{effect:{...a.effect,persistent:e.target.checked}})}/> Persist after encounter (GM approval)</label></>}
 <button type="button" onClick={()=>onChange(abilities.filter((_,j)=>j!==i))}>Remove ability</button></div></details>)}<button type="button" disabled={abilities.length>=20} onClick={()=>onChange([...abilities,{name:'',kind:'attack',formula:'1d20+0',damageFormula:'1d6',targetMode:'target',range:3,mpCost:0,cooldown:0}])}>Add custom ability</button></section>
}
