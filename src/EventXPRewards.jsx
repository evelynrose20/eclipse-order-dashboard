import React,{useEffect,useState} from 'react';
import {listEventXpAwards,awardEventXp,previewEventXp,listEventSignups} from './apiBridge.js';

const errorLabel=error=>({
 event_xp_already_awarded:'This character has already received XP for this mission.',
 event_not_completed:'Finish the mission before awarding experience.',
 finish_event_before_awarding_xp:'Finish the mission before awarding experience.',
 character_not_in_event:'Only confirmed participants can receive XP.',
 legacy_character_requires_progression_setup:'This character requires progression setup before receiving XP.',
 director_required:'Only the mission director or Imperial Command can award XP.'
})[error.message]||error.message;

export default function EventXPRewards({event,characters,canDirect,onRefresh}){
 const [awards,setAwards]=useState([]);
 const [signups,setSignups]=useState([]);
 const [recipient,setRecipient]=useState('');
 const [amount,setAmount]=useState('200');
 const [preview,setPreview]=useState(null);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 const [loading,setLoading]=useState(false);
 async function reload(){
  const [result,registrations]=await Promise.all([listEventXpAwards(event.id),listEventSignups(event.id)]);
  setAwards(result.awards||[]);setSignups(registrations||[]);
 }
 useEffect(()=>{
  if(!canDirect)return;
  let active=true;setAwards([]);setSignups([]);setRecipient('');setPreview(null);setMessage('');setLoading(true);
  Promise.all([listEventXpAwards(event.id),listEventSignups(event.id)])
   .then(([result,registrations])=>{if(active){setAwards(result.awards||[]);setSignups(registrations||[]);}})
   .catch(error=>{if(active)setMessage(errorLabel(error))})
   .finally(()=>{if(active)setLoading(false)});
  return()=>{active=false};
 },[event.id,canDirect]);
 if(!canDirect)return null;
 const awarded=new Set(awards.map(a=>a.character_id));
 const participants=[...(event.combatants||[]).filter(c=>c.character_id&&c.kind==='player').map(c=>({id:c.character_id,name:c.name})),
  ...signups.filter(s=>s.status==='approved').map(s=>({id:s.character_id,name:s.character_name}))];
 const eligible=Array.from(new Map(participants.map(c=>[c.id,c])).values());
 const available=eligible.filter(c=>!awarded.has(c.id));
 const chosen=available.some(c=>c.id===recipient)?recipient:available[0]?.id||'';
 const validAmount=amount.trim()!==''&&Number.isSafeInteger(Number(amount))&&Number(amount)>=1&&Number(amount)<=5000;
 async function checkReward(){
  if(!chosen||!validAmount||busy)return;
  setBusy(true);setMessage('');setPreview(null);
  try{setPreview(await previewEventXp(event.id,chosen,Number(amount)))}
  catch(error){setMessage(errorLabel(error))}
  finally{setBusy(false)}
 }
 async function grant(){
  if(!preview||!chosen||busy)return;
  setBusy(true);setMessage('');
  try{
   const result=await awardEventXp(event.id,chosen,Number(amount));
   setPreview(null);setRecipient('');
   await reload();
   setMessage('Awarded '+result.amount+' XP. Character is now level '+result.level+'.');
   await onRefresh?.();
  }catch(error){setPreview(null);setMessage(errorLabel(error))}
  finally{setBusy(false)}
 }
 const rows=[['Level','level'],['Experience','experience'],['Current HP','hp'],['Maximum HP','max_hp'],['Defense / AC','armor_class'],['Proficiency bonus','proficiency_bonus'],['Ability points','ability_points'],['Maximum spell points','max_spell_points']];
 return <section className="panel mission-rewards" style={{marginTop:18}}>
  <div className="panel-heading"><div><h2>Mission debrief & experience</h2><p>Review the party, preview advancement, then award each participating character once.</p></div></div>
  {event.status!=='completed'?<p className="muted">Finish this mission to unlock experience rewards.</p>:loading?<p className="muted">Loading mission participants and rewards…</p>:<>
   {available.length?<div className="mission-reward-controls">
    <div className="inline-sheet-grid">
     <label className="field"><span>CONFIRMED PARTICIPANT</span><select value={chosen} onChange={e=>{setRecipient(e.target.value);setPreview(null);setMessage('')}}>{available.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
     <label className="field"><span>MISSION XP · 1–5,000</span><input type="number" min="1" max="5000" step="1" value={amount} onChange={e=>{setAmount(e.target.value);setPreview(null)}}/></label>
    </div>
    <div className="eo-actions"><button className="btn secondary" type="button" disabled={busy||!chosen||!validAmount} onClick={checkReward}>Preview advancement</button>{preview&&<button className="btn primary" type="button" disabled={busy} onClick={grant}>Confirm XP award</button>}</div>
    {preview&&<div className="mission-reward-preview" role="status" aria-label="Mission advancement preview">
     <h3>Advancement preview · +{preview.amount} XP</h3>
     <div className="mission-reward-grid">{rows.map(([label,key])=><div className="mission-reward-stat" key={key}><span>{label}</span><strong>{preview.before[key]??0} → {preview.after[key]??0}</strong></div>)}</div>
     <p><strong>New class perks:</strong> {(preview.after.class_features||[]).filter(feature=>!(preview.before.class_features||[]).includes(feature)).join(' · ')||'No new perks at this level.'}</p>
     <p className="muted">Preview only. Confirming awards XP to this character and saves the resulting progression.</p>
    </div>}
   </div>:<p className="muted">{awards.length?'Every confirmed participant has been rewarded, or no other eligible characters remain.':'No confirmed participants yet. Approve sign-ups or add characters to the encounter first.'}</p>}
  </>}
  {awards.length>0&&<div className="mission-reward-history"><h3>Rewards granted · {awards.length}</h3><div className="mission-reward-awards">{awards.map(a=><div className="mission-reward-award" key={a.character_id}><strong>{characters.find(c=>c.id===a.character_id)?.name||eligible.find(c=>c.id===a.character_id)?.name||'Participating character'}</strong><span>+{a.amount} XP</span></div>)}</div></div>}
  {message&&<div className="alert" role="status">{message}</div>}
 </section>;
}
