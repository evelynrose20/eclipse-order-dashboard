import {useBattleLive} from './useBattleLive.js';
import React,{useEffect,useMemo,useState} from 'react';
import {listEncounters,encounterCheck,pauseEncounter,encounterRolls,encounterTurn} from './apiBridge.js';
import BattleMap from './BattleMap.jsx';
import DiceTray from './DiceTray.jsx';
import {DicePanel} from './EncounterDice.jsx';
import './dice-tray.css';
import './encounter-studio.css';

const IN_PROGRESS=new Set(['active','paused']);
export default function PlayerBattleView({preview=false,userId,characters=[],classCatalog}){
 const [events,setEvents]=useState([]);
 const [selectedId,setSelectedId]=useState('');
 const [error,setError]=useState('');
 const [loading,setLoading]=useState(true);
 const [revision,setRevision]=useState(0);
 const [check,setCheck]=useState(null),[working,setWorking]=useState(false);
 const visible=useMemo(()=>events.filter(event=>event.published&&IN_PROGRESS.has(event.status)),[events]);
 const chosen=visible.find(event=>event.id===selectedId)||visible[0]||null;
 useBattleLive(()=>setRevision(n=>n+1));
 useEffect(()=>{let live=true;setCheck(null);if(chosen&&!preview)encounterCheck(chosen.id).then(x=>{if(live)setCheck(x)}).catch(e=>{if(live)setError(e.message)});return()=>{live=false}},[chosen?.id,revision,preview]);
 async function action(fn){if(preview)return;setWorking(true);setError('');try{const result=await fn();setRevision(n=>n+1);return result}catch(e){setError(e.message)}finally{setWorking(false)}}
 const participant=Boolean(check?.eligible);
 const canRoll=participant&&!preview&&!!check?.adult_declaration&&!check?.paused&&!check?.missing_themes?.length;
 useEffect(()=>{
  let mounted=true;
  async function load(){
   try{
    const rows=await listEncounters(preview);
    if(mounted){setEvents(rows);setError('');setSelectedId(old=>rows.some(event=>event.id===old&&event.published&&IN_PROGRESS.has(event.status))?old:'');}
   }catch(e){if(mounted)setError(e.message)}
   finally{if(mounted)setLoading(false)}
  }
  load();
  const interval=setInterval(load,30000);
  return()=>{mounted=false;clearInterval(interval)};
 },[revision,preview]);
 return <div className="encounter-studio player-battle-view">
  <header className="encounter-studio-hero">
   <span className="encounter-eyebrow">HYDRA · BATTLEFIELD</span>
   <div className="encounter-hero-row">
    <div><h2>Battle Map</h2><p>{chosen?chosen.name:'The battlefield awaits.'}</p></div>
    {visible.length>1&&<label className="field encounter-choose"><span>ACTIVE ENCOUNTER</span><select value={chosen?.id||''} onChange={e=>setSelectedId(e.target.value)}>{visible.map(event=><option key={event.id} value={event.id}>{event.name}</option>)}</select></label>}
    {chosen&&<div className="encounter-live-badge"><span className="encounter-live-dot"/>{chosen.status==='paused'?'Paused':'In progress'} · Round {chosen.round_number||1}</div>}
   </div>
  </header>
  {error&&<div className="alert" role="alert">{error}</div>}
  {chosen?<TabletopWorkspace key={chosen.id} encounter={chosen} canDirect={false} canRoll={canRoll} macroOwner={userId} onNext={canRoll&&chosen.combatants[chosen.turn_index%Math.max(1,chosen.combatants.length)]?.character_id?()=>action(()=>encounterTurn(chosen.id,'next',{expectedTurn:Number(chosen.turn_index),expectedRound:Number(chosen.round_number)})):undefined} working={working} action={action} readOnly={preview} playerView onRefresh={()=>setRevision(n=>n+1)} onError={setError} onPause={participant&&!preview?()=>action(()=>pauseEncounter(chosen.id,!check?.paused)):undefined} paused={check?.paused} renderDice={()=> !preview&&participant?<DicePanel encounter={chosen} characters={characters} userId={userId} check={check} working={working} action={action} canDirect={false} previewOnly={preview} classCatalog={classCatalog}/>:<p>Only participating characters can make rolls.</p>}/>:
   <div className="encounter-studio-empty"><span aria-hidden="true"><i className="fa-solid fa-dice-d20"/></span><h3>{loading?'Opening the battle map…':'No battle in progress'}</h3><p>{loading?'':'The map will appear here when an encounter begins.'}</p></div>}
 </div>;
}

export function TabletopWorkspace({encounter,canDirect=false,canRoll=canDirect,working,action,onRefresh,onError,readOnly=false,playerView=false,onNext,onManage,onPause,paused,renderDice,macroOwner}){
 const [requestedKind,setRequestedKind]=useState(null),[logOpen,setLogOpen]=useState(false),[history,setHistory]=useState([]),[diceOpen,setDiceOpen]=useState(false);
 const dialog=React.useRef(null);
 useEffect(()=>{if(diceOpen&&dialog.current&&!dialog.current.open)dialog.current.showModal()},[diceOpen]);
 useEffect(()=>{let live=true;async function load(){try{const rows=await encounterRolls(encounter.id);if(live)setHistory((readOnly?rows.filter(r=>r.visibility==='public'):rows).slice().reverse())}catch(e){if(live)onError(e.message)}}load();const timer=setInterval(load,10000);return()=>{live=false;clearInterval(timer)}},[encounter.id,readOnly]);
 const roster=encounter.combatants||[],active=encounter.status==='active'?roster[encounter.turn_index%Math.max(1,roster.length)]:null;
 const pick=kind=>setRequestedKind({kind});
 return <section className="hydra-tabletop">
  <div className="hydra-tabletop-grid">
   <div className="hydra-tabletop-board">
    <BattleMap encounter={encounter} canDirect={canDirect} onRefresh={onRefresh} onError={onError} readOnly={readOnly} playerView={playerView} tabletop activeId={active?.id} actionBar={<><button type="button" disabled={!canRoll} onClick={()=>pick('attack')}>Attack</button><button type="button" disabled={!canRoll} onClick={()=>{pick('ability');setDiceOpen(true)}}>Ability</button>{onNext&&<button type="button" className="tabletop-primary" disabled={working||encounter.status!=='active'} onClick={onNext}>{playerView?'End turn':'Next turn'}</button>}{onPause&&<button type="button" disabled={working} onClick={onPause}>{paused?'Resume OOC':'Pause OOC'}</button>}</>}/>
   </div>
   <aside className="hydra-tabletop-rail">
    <header><strong>Initiative</strong><small>Round {encounter.round_number||1}</small></header>
    <div className="hydra-tabletop-turns">{roster.map(c=><div key={c.id} className={'hydra-tabletop-turn '+(active?.id===c.id?'current':'')}><span>{c.initiative}</span><div><strong>{c.name}</strong>{Number.isFinite(Number(c.hp))&&c.hp!=null&&c.max_hp!=null&&<div className={'hydra-tabletop-hp '+(c.kind==='npc'?'hostile':'')} role="meter" aria-label={c.name+' health'} aria-valuemin={0} aria-valuemax={Number(c.max_hp)} aria-valuenow={Number(c.hp)}><i style={{width:Math.max(0,Math.min(100,100*c.hp/Math.max(1,c.max_hp)))+'%'}}/></div>}</div></div>)}{!roster.length&&<small>No combatants yet.</small>}</div>
    {onManage&&<button type="button" onClick={onManage}>Manage combatants</button>}
    <DiceTray encounter={encounter} canDirect={canDirect} canRoll={canRoll&&!readOnly} working={working} action={action} compact readOnly={readOnly} macroOwner={macroOwner} publicOnly={playerView||readOnly} requestedKind={requestedKind} onOpenFull={()=>setDiceOpen(true)}/>
   </aside>
  </div>
  <div className="hydra-tabletop-log"><header><strong>Combat log</strong><button type="button" aria-expanded={logOpen} onClick={()=>setLogOpen(v=>!v)}>{logOpen?'Collapse':'Expand'} <i className={'fa-solid fa-chevron-'+(logOpen?'down':'up')}/></button></header>{(logOpen?history:history.slice(0,1)).map(r=><div key={r.id}>{r.kind||'Roll'} · {r.formula} = <strong>{r.total}</strong>{r.outcome?' · '+r.outcome:''}{r.visibility==='gm_private'?' · GM only':''}</div>)}{!history.length&&<small>No rolls recorded.</small>}</div>
  {diceOpen&&<dialog className="hydra-tabletop-dialog" ref={dialog} onCancel={()=>setDiceOpen(false)}><button type="button" onClick={()=>setDiceOpen(false)}>Close</button>{renderDice?.()}</dialog>}
 </section>
}
