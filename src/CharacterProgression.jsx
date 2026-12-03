import React,{useState} from 'react';

// Level advancement belongs with the character dossier, not a separate shop.
export default function CharacterProgression({character,canCommand,request,onRefresh,readOnly=false}){
 const [ability,setAbility]=useState('str');
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState('');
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
 return <section className="panel" style={{marginTop:20}}>
  <div className="panel-heading"><div><h2>Character advancement</h2><p>Earn experience from completed events. Ability improvements unlock as you gain levels.</p></div></div>
  <div className="dossier-stats" aria-label="Advancement results">
   <div><span>Level</span><strong>{level} / 20</strong></div>
   <div><span>Experience</span><strong>{experience.toLocaleString()}</strong></div>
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
  {notice&&<div className="alert" role="status">{notice}</div>}
 </section>;
}
