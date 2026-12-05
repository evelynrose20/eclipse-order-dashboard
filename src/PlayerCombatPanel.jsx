import React,{useState} from 'react';
import FloatingDiceWindow from './FloatingDiceWindow.jsx';
function Meter({label,value,max,tone}){const valid=Number.isFinite(Number(value))&&value!=null;const pct=valid&&Number(max)>0?Math.max(0,Math.min(100,100*Number(value)/Number(max))):0;return <div className="combat-resource"><div><span>{label}</span><strong>{valid?value:'—'} / {max??'—'}</strong></div><div className="combat-resource-track" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={Number(max)||1} aria-valuenow={Math.min(Number(max)||1,Math.max(0,Number(value)||0))}><span className={tone} style={{width:pct+'%'}}/></div></div>}
export default function PlayerCombatPanel({character,own,encounter,onSelect,onOpenSpells,onNext,canRoll,working,director=false}){
 const m=character.token_meta||{},round=Number(encounter.round_number),turn=character.id===encounter.active_combatant_id&&encounter.status==='active';
 const [statusOpen,setStatusOpen]=useState(false);
 const effects=(m.effects||[]).filter(e=>e.until>round),conditions=character.conditions||[],persistent=character.persistent_conditions||[];
 const count=effects.length+conditions.length+persistent.length;
 return <section className="tabletop-my-character combat-player-panel"><header><strong>{director?'Controlled combatant':'My character'}</strong><small>{turn?(director?'Acting':'Your turn'):'Waiting for turn'}</small></header>{own.length>1?<select aria-label="Character" value={character.id} onChange={e=>onSelect(e.target.value)}>{own.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>:<strong>{character.name}</strong>}
 {director&&<small>{character.kind==='npc'?'Enemy':character.kind==='ally'?'NPC ally':'Player character'} · AC {character.ac}</small>}
 <Meter label="HP" value={character.hp} max={character.max_hp} tone="hp"/><Meter label="MP" value={m.mp??0} max={m.maxMp??0} tone="mp"/><Meter label={'Movement ('+(encounter.tactical_state?.unit||'yalms')+')'} value={m.moveRemaining??m.moveLimit??30} max={m.moveLimit??30} tone="movement"/>{encounter.tactical_state?.actionEconomy?<Meter label="Actions" value={m.actionsRemaining??1} max={1} tone="movement"/>:<small>Actions: unrestricted</small>}
 <button type="button" aria-expanded={statusOpen} onClick={()=>setStatusOpen(true)}><i className="fa-solid fa-notes-medical"/> Status effects ({count})</button>
 {statusOpen&&<FloatingDiceWindow title={'Status effects — '+character.name} onClose={()=>setStatusOpen(false)}><div className="combat-status-detail">
 {!count&&<p>No active conditions.</p>}
 {!!effects.length&&<section><h3>Temporary effects</h3>{effects.map((e,i)=><article key={i}><header><strong>{e.name}</strong><small>{e.until-round} {e.until-round===1?'round':'rounds'} left</small></header>{e.description&&<p>{e.description}</p>}</article>)}</section>}
 {!!conditions.length&&<section><h3>Combat conditions</h3>{conditions.map((name,i)=><article key={i}><strong>{name}</strong></article>)}</section>}
 {!!persistent.length&&<section><h3>Persistent medical conditions</h3>{persistent.map(e=><article key={e.id}><strong>{e.name}</strong>{e.description&&<p>{e.description}</p>}<small>Remains until medical recovery is confirmed.</small></article>)}</section>}
 </div></FloatingDiceWindow>}
 <button type="button" onClick={onOpenSpells}><i className="fa-solid fa-book-open"/> Spells & abilities ({m.abilities?.length||0})</button>
 {onNext&&<button className="tabletop-primary" type="button" disabled={!turn||working} onClick={onNext}>{director?'Next turn':'End turn'}</button>}</section>
}
