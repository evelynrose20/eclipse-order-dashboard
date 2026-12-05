import React,{useEffect,useState} from 'react';
import {listEncounters} from './apiBridge.js';

// Level advancement belongs with the character dossier, not a separate shop.
export default function CharacterProgression({character,canCommand,request,onRefresh,readOnly=false}){
 const [ability,setAbility]=useState('str');
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState('');
 const [missions,setMissions]=useState([]);
 const [missionId,setMissionId]=useState('');
 const [amount,setAmount]=useState('100');
 const [preview,setPreview]=useState(null);
 const [rewardBusy,setRewardBusy]=useState(false);
 useEffect(()=>{if(!canCommand||readOnly)return;let live=true;listEncounters().then(all=>{if(live){const finished=all.filter(e=>e.status==='completed'&&!e.archived_at);setMissions(finished);setMissionId(previous=>finished.some(e=>e.id===previous)?previous:finished[0]?.id||'')}}).catch(e=>{if(live)setNotice(e.message)});return()=>{live=false}},[canCommand,readOnly]);
 async function reward(commit){
  if(!missionId||!Number.isSafeInteger(Number(amount))||Number(amount)<1||Number(amount)>5000){setNotice('Select a completed mission and enter 1–5,000 XP.');return}
  if(commit&&!preview)return;
  setRewardBusy(true);setNotice('');
  try{
   if(commit){await request('/events/'+missionId+'/xp/'+character.id,{method:'POST',body:{amount:Number(amount)}});setPreview(null);await onRefresh();setNotice('Mission XP awarded and character updated.');}
   else{const result=await request('/events/'+missionId+'/xp-preview/'+character.id,{method:'POST',body:{amount:Number(amount)}});setPreview(result);}
  }catch(error){setPreview(null);setNotice(error.message||'Unable to process mission XP.')}
  finally{setRewardBusy(false)}
 }

 const managed=character.progression_version===1;
 if(!managed)return null;
 async function perform(path,payload,success){
  setBusy(true);setNotice('');
  try{
   await request('/characters/'+character.id+'/'+path,{method:'POST',body:payload});
   await onRefresh();
   setNotice(success);
  }catch(error){setNotice(error.message)}
  finally{setBusy(false)}
 }
 const options=[['str','Strength'],['dex','Dexterity'],['con','Constitution'],['int','Intelligence'],['wis','Wisdom'],['cha','Charisma']];
 const spendable=Number(character.ability_points)||0;
 const level=Math.min(20,Math.max(1,Number(character.level)||1));
 const experience=Math.max(0,Number(character.experience)||0);
 const nextXp=level<20?100*level*(level+1):null;
 const features=Array.isArray(character.class_features)?character.class_features:[];
 const nextAbilityLevel=[4,8,12,16,19].find(value=>value>level);
 return <section className="journal-advancement" aria-label="Character advancement">
  <div className="journal-xp"><div><small>Level {level} / 20</small><strong>{experience.toLocaleString()} XP</strong></div><div className="journal-meter"><span style={{width:(nextXp===null?100:Math.max(0,Math.min(100,100*(experience-100*(level-1)*level)/(nextXp-100*(level-1)*level))))+'%'}}/></div><small>{nextXp===null?'Maximum level reached':Math.max(0,nextXp-experience).toLocaleString()+' XP to level '+(level+1)}</small></div>
  <div className="dossier-stats" aria-label="Advancement results">
   <div><span>Proficiency bonus</span><strong>+{Number(character.proficiency_bonus)||2}</strong></div>
   <div><span>Available ability points</span><strong>{spendable}</strong></div>
   <div><span>Maximum HP</span><strong>{character.max_hp??'—'}</strong></div>
   <div><span>Spell points</span><strong>{character.max_spell_points??0}</strong></div>
  </div>
  <div className="dossier-fields">
   <div className="dossier-field dossier-field-wide"><span>Unlocked class perks</span><div>{features.length?features.join(' · '):'No class perks recorded yet.'}</div></div>
   <div className="dossier-field dossier-field-wide"><span>Next advancement</span><div>{nextXp===null?'Maximum level reached.':`${Math.max(0,nextXp-experience).toLocaleString()} XP until level ${level+1}.`}{nextAbilityLevel?` Next ability points at level ${nextAbilityLevel}.`:''}</div></div>
  </div>
  {spendable>0?<div className="inline-sheet-grid">
   <label className="field"><span>IMPROVE AN ABILITY · {spendable} POINT{spendable===1?'':'S'} AVAILABLE</span>
    <select value={ability} onChange={e=>setAbility(e.target.value)}>{options.map(([id,label])=><option key={id} value={id} disabled={Number(character[id])>=20}>{label} ({character[id]})</option>)}</select>
   </label><button type="button" className="btn secondary" disabled={readOnly||busy||Number(character[ability])>=20} onClick={()=>perform('ability',{ability},'Ability improved.')}>Spend ability point</button>
  </div>:<p className="muted">No ability points available. Your next improvements arrive as you level up.</p>}
  {canCommand&&!readOnly&&<details className="journal-sheet-notes"><summary>Staff · Mission XP verification</summary><div className="dossier-integrated">
   
   <p className="muted">Preview rewards before granting XP to a confirmed participant of a completed mission.</p>
   <div className="inline-sheet-grid">
    <label className="field"><span>Completed mission</span><select value={missionId} onChange={e=>{setMissionId(e.target.value);setPreview(null)}}><option value="">Select a mission</option>{missions.map(m=><option key={m.id} value={m.id}>{m.title||m.name||'Mission'} </option>)}</select></label>
    <label className="field"><span>XP reward (1–5,000)</span><input type="number" min="1" max="5000" step="1" value={amount} onChange={e=>{setAmount(e.target.value);setPreview(null)}}/></label>
   </div>
   <div className="eo-actions"><button type="button" className="btn secondary" disabled={rewardBusy||!missionId} onClick={()=>reward(false)}>Preview XP</button>{preview&&<button type="button" className="btn primary" disabled={rewardBusy} onClick={()=>reward(true)}>Award XP to {character.name}</button>}</div>
   {preview&&<div className="dossier-fields" role="status" aria-label="Mission reward preview">
    {[['Level','level'],['Experience','experience'],['Current HP','hp'],['Maximum HP','max_hp'],['Defense / AC','armor_class'],['Proficiency bonus','proficiency_bonus'],['Ability points','ability_points'],['Maximum spell points','max_spell_points']].map(([label,key])=><div key={key} className="dossier-field"><span>{label}</span><div>{preview.before[key]??0} → <strong>{preview.after[key]??0}</strong></div></div>)}
    <div className="dossier-field dossier-field-wide"><span>Newly unlocked perks</span><div>{(preview.after.class_features||[]).filter(feature=>!(preview.before.class_features||[]).includes(feature)).join(' · ')||'No new perks at this level.'}</div></div>
   </div>}
   {!missions.length&&<p className="muted">No completed missions available. Finish a mission before awarding XP.</p>}
  </div></details>}
  {notice&&<div className="alert" role="status">{notice}</div>}
 </section>;
}
