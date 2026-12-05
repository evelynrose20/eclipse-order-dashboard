import {movementDistance} from '../server/src/movement-budget.js';
import React,{useEffect,useState} from 'react';
import {rollEncounterAction,encounterRolls,getDiceMacros,saveDiceMacros} from './apiBridge.js';
import {parseDiceFormula} from './rpRules.js';
import './dice-tray.css';

const ROLLS=[
 {id:'ability',name:'Check',formula:'1d20+0',dc:true},
 {id:'saving_throw',name:'Save',formula:'1d20+0',dc:true},
 {id:'attack',name:'Attack',formula:'1d20+5',target:true},
 {id:'damage',name:'Damage',formula:'2d6+3'},
 {id:'healing',name:'Healing',formula:'1d8+3'},
 {id:'advantage',name:'Advantage',formula:'2d20kh1+0',dc:true},
 {id:'disadvantage',name:'Disadvantage',formula:'2d20kl1+0',dc:true},
 {id:'custom',name:'Custom',formula:'1d20+0'}
];
export default function DiceTray({encounter,canDirect,working,action,onOpenFull,canRoll=canDirect,requestedKind,compact=false,publicOnly=false,readOnly=false,macroOwner='',sharedHistory,onTargetChange,onClearSelection}){
 const macroKey='hydra-dice-macros:'+macroOwner;
 const [macros,setMacros]=useState(()=>{try{return JSON.parse(localStorage.getItem(macroKey)||'[]').filter(m=>m&&typeof m.name==='string'&&parseDiceFormula(m.formula).ok).slice(0,30)}catch{return []}});
 const [macroName,setMacroName]=useState('');
 const [macroReady,setMacroReady]=useState(false),[macroBusy,setMacroBusy]=useState(false);
 const [animate,setAnimate]=useState(true);
 const [ability,setAbility]=useState(null);
 useEffect(()=>{if(readOnly||!macroOwner)return;let live=true;getDiceMacros().then(async result=>{if(!live)return;let next=result.macros;if(!result.exists){try{const old=JSON.parse(localStorage.getItem(macroKey)||'[]');if(Array.isArray(old)&&old.length){const saved=await saveDiceMacros(old.filter(m=>m&&typeof m.name==='string'&&parseDiceFormula(m.formula).ok).slice(0,30));next=saved.macros}}catch(e){if(live)setError(e.message)}}if(live){setMacros(next);setMacroReady(true)}}).catch(e=>{if(live)setError(e.message)});return()=>{live=false}},[macroOwner,readOnly]);
 async function saveMacros(next){if(!macroReady||macroBusy)return;setMacroBusy(true);try{const result=await saveDiceMacros(next);setMacros(result.macros)}catch(e){setError(e.message)}finally{setMacroBusy(false)}}
 const [kind,setKind]=useState('custom');
 const [formula,setFormula]=useState('1d20+0');
 const [visibility,setVisibility]=useState('public');
 const [dc,setDc]=useState(12);
 const [target,setTarget]=useState('');
 const [latest,setLatest]=useState(null);
 const [history,setHistory]=useState([]);
 const [error,setError]=useState('');
 const [rolling,setRolling]=useState(false);
 const displayed=sharedHistory?.[0]&&(!latest||Number(sharedHistory[0].id)>Number(latest.id))?sharedHistory[0]:latest||history.at(0);
 const selected=ROLLS.find(r=>r.id===kind)||ROLLS[0];
 useEffect(()=>{if(!requestedKind){setAbility(null);setTarget('');return}if(requestedKind){setAbility(requestedKind.abilityIndex!=null?{actorId:requestedKind.actorId,abilityIndex:requestedKind.abilityIndex,mpCost:requestedKind.mpCost||0,targetMode:requestedKind.targetMode??(requestedKind.kind==='attack'?'target':'none'),range:requestedKind.range,ground:requestedKind.ground,castReady:requestedKind.castReady,castRounds:requestedKind.castRounds,persistent:requestedKind.persistent}:null);const preset=ROLLS.find(r=>r.id===requestedKind.kind);if(preset){setKind(preset.id);setFormula(requestedKind.formula||preset.formula);setTarget(requestedKind.target||'')}}},[requestedKind]);
 const parsed=parseDiceFormula(formula);
 const requiresTarget=ability?ability.targetMode==='target':selected.target;
 const cols=encounter.map_columns||16,rows=encounter.map_rows||10,scale=encounter.tactical_state?.unit==='yalms'&&Number(encounter.tactical_state?.scale)===1?5:Number(encounter.tactical_state?.scale)||5;
 const position=c=>c?.pos_x!=null&&c?.pos_y!=null?{x:Number(c.pos_x),y:Number(c.pos_y)}:c?.tile_x!=null&&c?.tile_y!=null?{x:(Number(c.tile_x)+.5)/cols,y:(Number(c.tile_y)+.5)/rows}:null;
 const from=position(encounter.combatants.find(c=>c.id===ability?.actorId)),to=position(encounter.combatants.find(c=>c.id===target));
 const distance=from&&to?movementDistance(from,to,cols,rows,scale):null;
 const groundInvalid=ability?.targetMode==='ground'&&(!ability.ground||!from||movementDistance(from,ability.ground,cols,rows,scale)>ability.range);
 const rangeInvalid=requiresTarget&&ability?.range!=null&&(distance==null||distance>ability.range);
 const enabled=encounter.status==='active'&&!encounter.archived_at&&canRoll&&!working&&!rolling&&parsed.ok&&(!requiresTarget||target)&&!rangeInvalid&&!groundInvalid;
 useEffect(()=>{
  let mounted=true;
  const refresh=async()=>{
   try{const rows=await encounterRolls(encounter.id);if(mounted)setHistory((publicOnly?rows.filter(r=>r.visibility==='public'):rows).slice(-5).reverse());}
   catch(e){if(mounted)setError(e.message)}
  };
  refresh();const timer=setInterval(refresh,15000);
  return()=>{mounted=false;clearInterval(timer)};
 },[encounter.id,publicOnly]);
 async function roll(){
  if(!enabled)return;
  setRolling(true);setError('');
  try{
   const rollKind=['advantage','disadvantage'].includes(kind)?'custom':kind;
   const result=await action(()=>rollEncounterAction(encounter.id,parsed.normalized,visibility,rollKind,requiresTarget?target:null,selected.dc?Number(dc):null,ability?{actorId:ability.actorId,abilityIndex:ability.abilityIndex,ground:ability.ground,confirmPersistent:canDirect&&ability.persistent?window.confirm('Confirm persistent condition with player approval?'):false}:{}));
   if(result?.casting){setError('Casting begun. Release on round '+result.readyRound+'.');return}if(result){setLatest(result);const rows=await encounterRolls(encounter.id);setHistory((publicOnly?rows.filter(r=>r.visibility==='public'):rows).slice(-5).reverse())}
  }catch(e){setError(e.message)}
  finally{setRolling(false)}
 }
 return <section className={'compact-dice-tray'+(compact?' tabletop-dice':'')} aria-label="Quick dice tray">
  <div className="dice-tray-heading"><div><span>DICE TRAY</span>{!compact&&<h3>Make a roll</h3>}</div><button type="button" className="dice-tray-expand" onClick={onOpenFull}>All dice tools <span aria-hidden="true">↗</span></button></div>
  {compact&&<div className="tabletop-die-buttons" role="group" aria-label="Dice sizes">{[4,6,8,10,12,20,100].map(s=><button type="button" key={s} aria-pressed={kind==='custom'&&parsed.sides===s} onClick={()=>{onClearSelection?.();setAbility(null);setKind('custom');setFormula('1d'+s)}}>D{s}</button>)}</div>}
  <div className="dice-tray-preset-grid" role="group" aria-label="Roll type">
   {(compact?ROLLS.filter(r=>['ability','attack','damage','healing'].includes(r.id)):ROLLS).map(roll=><button key={roll.id} type="button" aria-pressed={kind===roll.id} className={'dice-tray-preset '+(kind===roll.id?'active':'')} onClick={()=>{setAbility(null);setKind(roll.id);setFormula(roll.formula)}}>{roll.name}</button>)}
  </div>
  <div className="dice-tray-roll-fields">
   <label><span>Dice formula</span><input value={formula} readOnly={!!ability} maxLength={120} onChange={e=>setFormula(e.target.value)} aria-invalid={!parsed.ok}/></label>
   {selected.dc&&<label><span>DC</span><input type="number" min="0" max="99" value={dc} onChange={e=>setDc(e.target.value)}/></label>}
   {requiresTarget&&<label className="dice-tray-wide"><span>Target</span><select value={target} onChange={e=>{setTarget(e.target.value);onTargetChange?.(e.target.value)}}><option value="">Choose target</option>{encounter.combatants.map(c=><option key={c.id} value={c.id}>{c.name}{c.ac!=null?' · AC '+c.ac:''}</option>)}</select></label>}
   {canDirect&&<label className="dice-tray-wide"><span>Visibility</span><select value={visibility} onChange={e=>setVisibility(e.target.value)}><option value="public">Public roll</option><option value="gm_private">GM only</option></select></label>}
  </div>
  {!readOnly&&macroOwner&&<details><summary>Saved dice macros</summary><div className="dice-tray-roll-fields"><label><span>Name</span><input maxLength={40} value={macroName} onChange={e=>setMacroName(e.target.value)}/></label><button type="button" disabled={!macroReady||macroBusy||!parsed.ok||!macroName.trim()||macros.length>=30} onClick={()=>{saveMacros([...macros,{name:macroName.trim(),formula:parsed.normalized}]);setMacroName('')}}>Save formula</button></div>{macros.map((m,i)=><div className="dice-tray-history-row" key={i}><button type="button" onClick={()=>{setAbility(null);setKind('custom');setFormula(m.formula)}}>{m.name} · {m.formula}</button><button type="button" disabled={!macroReady||macroBusy} aria-label={'Delete '+m.name} onClick={()=>saveMacros(macros.filter((_,j)=>j!==i))}>×</button></div>)}</details>}
  {ability?.targetMode==='ground'&&<small>{ability.ground?'Ground selected':'Click the battlefield to select the area center.'}</small>}{ability&&<small>Assigned ability · {ability.mpCost} MP{ability.range!=null?' · Range '+ability.range+' '+(encounter.tactical_state?.unit||'yalms'):''}{distance!=null&&requiresTarget?' · Target '+distance+' away':''}</small>}{rangeInvalid&&<p role="alert">{distance==null?'Both tokens must be on the map.':'Target is out of range.'}</p>}
  <label className="tabletop-animation-toggle"><input type="checkbox" checked={animate} onChange={e=>setAnimate(e.target.checked)}/> Dice animation</label>
  {!parsed.ok&&<p className="dice-tray-validation" role="alert">{parsed.error}</p>}
  <button type="button" className="dice-tray-roll-button" disabled={!enabled} onClick={roll}><i className="fa-solid fa-dice-d20"/> {rolling?'Rolling…':'Roll '+selected.name}</button>
  {displayed&&<div key={displayed.id||'history'} className={'dice-tray-result'+(animate&&latest?' dice-result-animated':'')} role="status"><span>LAST ROLL</span><strong>{displayed.total}</strong><small>{displayed.formula}</small><small>{displayed.rolls?.join(', ')} {displayed.outcome||''}</small></div>}
  {!compact&&<div className="dice-tray-recent"><div><strong>Recent rolls</strong><span>{history.length?history.length+' shown':''}</span></div>
   {history.length?history.map((entry,i)=><div className="dice-tray-history-row" key={entry.id||i}><span>{entry.formula}</span><strong>{entry.total}</strong></div>):<p>No rolls yet.</p>}
  </div>}
  {error&&<p className="dice-tray-validation" role="alert">{error}</p>}
 </section>;
}
