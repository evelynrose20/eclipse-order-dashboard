import PlayerCombatPanel from './PlayerCombatPanel.jsx';
import FloatingDiceWindow from './FloatingDiceWindow.jsx';
import {useBattleLive} from './useBattleLive.js';
import React,{useEffect,useMemo,useState} from 'react';
import {listEncounters,encounterCheck,pauseEncounter,encounterRolls,encounterTurn,listGMRequests,resolveGMRoll,reorderInitiative,rollAllInitiative,rollSingleInitiative,changeCombatStatus} from './apiBridge.js';
import TabletopRecords from './TabletopRecords.jsx';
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
 useEffect(()=>{let live=true;if(chosen&&!preview)encounterCheck(chosen.id).then(x=>{if(live)setCheck({...x,encounterId:chosen.id})}).catch(e=>{if(live)setError(e.message)});return()=>{live=false}},[chosen?.id,revision,preview]);
 async function action(fn){if(preview)return;setWorking(true);setError('');try{const result=await fn();setRevision(n=>n+1);return result}catch(e){setError(e.message)}finally{setWorking(false)}}
 const participant=Boolean(check?.encounterId===chosen?.id&&check?.eligible);
 const canRoll=chosen?.status==='active'&&participant&&!preview&&!!check?.adult_declaration&&!check?.paused&&!check?.missing_themes?.length;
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
  {chosen?<TabletopWorkspace key={chosen.id} encounter={chosen} canDirect={false} canRoll={canRoll} macroOwner={userId} onNext={canRoll&&chosen.combatants.find(c=>c.id===chosen.active_combatant_id)?.character_id?()=>action(()=>encounterTurn(chosen.id,'next',{expectedTurn:Number(chosen.turn_index),expectedRound:Number(chosen.round_number)})):undefined} working={working} action={action} readOnly={preview} playerView onRefresh={()=>setRevision(n=>n+1)} onError={setError} onPause={participant&&!preview?()=>action(()=>pauseEncounter(chosen.id,!check?.paused)):undefined} paused={check?.paused} renderDice={()=> !preview&&participant?<DicePanel encounter={chosen} characters={characters} userId={userId} check={check} working={working} action={action} canDirect={false} previewOnly={preview} classCatalog={classCatalog}/>:<p>Only participating characters can make rolls.</p>}/>:
   <div className="encounter-studio-empty"><span aria-hidden="true"><i className="fa-solid fa-dice-d20"/></span><h3>{loading?'Opening the battle map…':'No battle in progress'}</h3><p>{loading?'':'The map will appear here when an encounter begins.'}</p></div>}
 </div>;
}

export function TabletopWorkspace({encounter,canDirect=false,canRoll=canDirect,working,action,onRefresh,onError,readOnly=false,playerView=false,onNext,onManage,onPause,paused,renderDice,macroOwner}){
 const [requestedKind,setRequestedKind]=useState(null),[logOpen,setLogOpen]=useState(false),[history,setHistory]=useState([]),[diceOpen,setDiceOpen]=useState(false);
 const [recordsOpen,setRecordsOpen]=useState(false),[spellOpen,setSpellOpen]=useState(false);
 const [spellActor,setSpellActor]=useState('');
 const [statusOpen,setStatusOpen]=useState(false),[statusTarget,setStatusTarget]=useState(''),[statusName,setStatusName]=useState(''),[statusRounds,setStatusRounds]=useState(1),[statusDescription,setStatusDescription]=useState(''),[statusPersistent,setStatusPersistent]=useState(false),[statusConsent,setStatusConsent]=useState(false);
 const [initiativeResult,setInitiativeResult]=useState('');
 async function rollInitiative(c){const result=await action(()=>c?rollSingleInitiative(encounter.id,c.id):rollAllInitiative(encounter.id));if(result){setInitiativeResult(c?c.name+' · '+result.formula+' = '+result.total:'Initiative rolled for '+(result.results?.length??encounter.combatants.length)+' combatants');await onRefresh?.()}}
 async function moveInitiative(index,delta){const order=roster.map(c=>c.id),next=index+delta;if(next<0||next>=order.length)return;[order[index],order[next]]=[order[next],order[index]];await action(()=>reorderInitiative(encounter.id,order));}
 const [rollNotice,setRollNotice]=useState(null),[registerOpen,setRegisterOpen]=useState(false),[registerTab,setRegisterTab]=useState('pending');
 const seenRoll=React.useRef(null);
 const [requests,setRequests]=useState([]),[characterId,setCharacterId]=useState('');
 const own=(encounter.combatants||[]).filter(c=>c.character_id);
 const character=own.find(c=>c.id===characterId)||own.find(c=>c.id===encounter.active_combatant_id)||own[0];
 const refreshRollFeed=React.useCallback(async()=>{if(readOnly)return;try{const [rollResult,checkResult]=await Promise.allSettled([encounterRolls(encounter.id),listGMRequests(encounter.id)]);if(checkResult.status==='fulfilled')setRequests(checkResult.value);if(rollResult.status==='rejected')throw rollResult.reason;const rolls=rollResult.value;const sorted=rolls.filter(r=>canDirect||r.visibility==='public').sort((a,b)=>Number(b.id)-Number(a.id));setHistory(sorted);const newest=sorted[0];if(seenRoll.current!==null&&newest&&Number(newest.id)>seenRoll.current)setRollNotice(newest);seenRoll.current=Math.max(seenRoll.current||0,Number(newest?.id)||0)}catch(e){onError(e.message)}},[encounter.id,canDirect,readOnly]);
 useBattleLive(refreshRollFeed,!readOnly);
 useEffect(()=>{void refreshRollFeed();const timer=setInterval(refreshRollFeed,2000);return()=>clearInterval(timer)},[refreshRollFeed]);
 const roster=encounter.combatants||[],active=encounter.status==='active'?roster.find(c=>c.id===encounter.active_combatant_id):null;
 const controllable=roster.filter(c=>c.can_control===true);
 const controlled=canDirect?(controllable.find(c=>c.id===spellActor)||controllable.find(c=>c.id===active?.id)||null):character;
 useEffect(()=>{if(canDirect){setSpellActor(active?.id||'');setRequestedKind(null);setSpellOpen(false)}},[canDirect,active?.id,encounter.id]);
 function selectCombatant(id){if(!canDirect||!controllable.some(c=>c.id===id))return;setSpellActor(id);setRequestedKind(null)}
 const pick=kind=>setRequestedKind({kind,actorId:controlled?.id,range:kind==='attack'?3:null});
 return <section className="hydra-tabletop">
  {playerView&&<div className="tabletop-player-status" role="status"><strong>{active?.character_id?'Your turn':active?'Turn: '+active.name:encounter.status==='paused'?'Encounter paused':'Waiting for turn'}</strong><span>{!canRoll?'Rolling unavailable':!character?'No linked combatant':character.can_move?'Movement: '+(character.token_meta?.moveRemaining??30)+' '+(encounter.tactical_state?.unit||'yalms'):readOnly?'Read-only preview':encounter.tactical_state?.playerMove===false?'GM has disabled player movement':Number(character.hp)<=0?'Character is defeated':character.id!==active?.id?'Waiting for your turn':'Movement blocked by participation requirements'}</span></div>}
  {playerView&&requests.some(r=>r.state==='pending')&&<section className="tabletop-player-requests"><strong>Requested checks ({requests.filter(r=>r.state==='pending').length})</strong>{requests.filter(r=>r.state==='pending').map(r=><div key={r.id}><span>{r.label} · {r.formula} · DC {r.dc}</span><button type="button" disabled={!canRoll||working} onClick={async()=>{const result=await action(()=>resolveGMRoll(r.id));if(result){setRollNotice(result.roll);await refreshRollFeed()}}}>Roll</button></div>)}</section>}
  {rollNotice&&<section className="tabletop-roll-notice" role="status"><div><strong>{rollNotice.roller_name||requests.find(r=>String(r.result_roll_id)===String(rollNotice.id))?.name||'Roll'} · {String(rollNotice.kind||'Roll').replaceAll('_',' ')} · {rollNotice.formula}</strong><span>{rollNotice.rolls?.join(', ')} {rollNotice.outcome||''}</span></div><b>{rollNotice.total}</b><button type="button" onClick={()=>setRollNotice(null)} aria-label="Dismiss roll result">×</button></section>}
  {canDirect&&<button type="button" className="mini-btn" onClick={()=>setStatusOpen(true)}>Manage statuses</button>}
  {canDirect&&<button type="button" className="mini-btn" onClick={()=>setRegisterOpen(true)}>Roll register · {requests.filter(r=>r.state==='pending').length} pending</button>}
  {statusOpen&&canDirect&&<FloatingDiceWindow title="Manage status effects" onClose={()=>setStatusOpen(false)}><form className="combat-status-editor" onSubmit={async e=>{e.preventDefault();const result=await action(()=>changeCombatStatus(encounter.id,{combatant_id:statusTarget,operation:'apply',name:statusName,rounds:Number(statusRounds),description:statusDescription,persistent:statusPersistent,confirmPersistent:statusConsent}));if(result){setStatusName('');setStatusDescription('');setStatusPersistent(false);setStatusConsent(false);await onRefresh?.()}}}><label>Combatant<select required value={statusTarget} onChange={e=>setStatusTarget(e.target.value)}><option value="">Select combatant</option>{roster.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Status name<input required maxLength={50} value={statusName} onChange={e=>setStatusName(e.target.value)}/></label><label>Description<textarea maxLength={1000} value={statusDescription} onChange={e=>setStatusDescription(e.target.value)} placeholder="Symptoms, limitations or RP effects"/></label><label className="combat-status-check"><input type="checkbox" checked={statusPersistent} onChange={e=>{setStatusPersistent(e.target.checked);setStatusConsent(false)}} disabled={!roster.find(c=>c.id===statusTarget)?.character_id}/> Carry into medical RP</label>{statusPersistent&&<label className="combat-status-check"><input type="checkbox" checked={statusConsent} onChange={e=>setStatusConsent(e.target.checked)}/> Player has approved this persistent condition</label>}<label>Duration (rounds)<input required type="number" min="1" max="100" value={statusRounds} onChange={e=>setStatusRounds(e.target.value)}/></label><button type="submit" disabled={working||readOnly||!statusTarget||!statusName.trim()||statusPersistent&&!statusConsent}>Apply status</button></form><div className="combat-roll-register">{(roster.find(c=>c.id===statusTarget)?.token_meta?.effects||[]).filter(e=>e.until>Number(encounter.round_number)).map(e=><article key={e.name}><div><strong>{e.name}</strong><small>{e.description}</small><small>{e.until-Number(encounter.round_number)} rounds</small></div><button type="button" disabled={working||readOnly} onClick={async()=>{const result=await action(()=>changeCombatStatus(encounter.id,{combatant_id:statusTarget,operation:'remove',name:e.name}));if(result)await onRefresh?.()}}>Remove</button></article>)}</div></FloatingDiceWindow>}
  {registerOpen&&canDirect&&<FloatingDiceWindow title="Roll register" onClose={()=>setRegisterOpen(false)}><nav className="tabletop-dice-tabs">{['pending','completed','history'].map(t=><button key={t} type="button" aria-pressed={registerTab===t} onClick={()=>setRegisterTab(t)}>{t[0].toUpperCase()+t.slice(1)}{t==='pending'?' ('+requests.filter(r=>r.state==='pending').length+')':''}</button>)}</nav><div className="combat-roll-register">{registerTab==='history'?history.map(r=><article key={r.id}><div><strong>{r.roller_name||'Unknown roller'}</strong><small>{String(r.kind).replaceAll('_',' ')} · {r.formula}</small></div><b>{r.total}</b></article>):requests.filter(r=>registerTab==='pending'?r.state==='pending':r.state!=='pending').map(r=><article key={r.id}><div><strong>{r.name}</strong><small>{r.label} · DC {r.dc}</small></div><b className={r.state==='resolved'?(Number(r.result_total)>=Number(r.dc)?'success':'failure'):''}>{r.state==='resolved'?r.result_total:r.state}</b></article>)}</div></FloatingDiceWindow>}
  <div className="hydra-tabletop-grid">
   <div className="hydra-tabletop-board">
    <BattleMap encounter={encounter} canDirect={canDirect} onRefresh={onRefresh} onError={onError} readOnly={readOnly} playerView={playerView} tabletop activeId={active?.id} selectedCombatantId={canDirect?controlled?.id:undefined} onSelectCombatant={canDirect?selectCombatant:undefined} spellSelection={requestedKind} onCancelTarget={()=>setRequestedKind(null)} onGround={ground=>setRequestedKind(old=>({...old,ground}))} onTarget={id=>setRequestedKind(old=>old?{...old,target:id}:{kind:'attack',target:id,actorId:controlled?.id,range:3})} actionBar={<><button type="button" disabled={!canRoll||!controlled||controlled.id!==active?.id} onClick={()=>{const actor=controlled;const i=actor?.token_meta?.abilities?.findIndex(a=>a.classKey?.endsWith(':basic'));if(i>=0){const a=actor.token_meta.abilities[i];setRequestedKind({...a,actorId:actor.id,abilityIndex:i})}else pick('attack')}}>Attack</button><button type="button" disabled={!canRoll||!controlled} onClick={()=>setSpellOpen(true)}>Spells & abilities</button>{onNext&&<button type="button" className="tabletop-primary" disabled={working||encounter.status!=='active'} onClick={onNext}>{playerView?'End turn':'Next turn'}</button>}{onPause&&<button type="button" disabled={working} onClick={onPause}>{paused?'Resume OOC':'Pause OOC'}</button>}</>}/>
   </div>
   <aside className="hydra-tabletop-rail">
    <header><strong>Initiative</strong><small>{encounter.status==='draft'?'Preparation':'Round '+(encounter.round_number||1)}</small></header>
    {canDirect&&!readOnly&&encounter.status==='draft'&&<button type="button" disabled={working||!roster.length} onClick={()=>rollInitiative()}><i className="fa-solid fa-dice-d20"/> Roll all initiative</button>}
    {canDirect&&initiativeResult&&<small role="status">{initiativeResult}</small>}
    <div className="hydra-tabletop-turns">{roster.map((c,index)=><div key={c.id} className={'hydra-tabletop-turn '+(active?.id===c.id?'current':'')}><span>{c.initiative}</span><div>{canDirect&&c.can_control?<button type="button" className="combatant-select-name" aria-pressed={controlled?.id===c.id} onClick={()=>selectCombatant(c.id)}>{c.name}</button>:<strong>{c.name}</strong>}{canDirect&&!readOnly&&encounter.status==='draft'&&<button type="button" disabled={working} aria-label={'Roll initiative for '+c.name} onClick={()=>rollInitiative(c)}><i className="fa-solid fa-dice-d20"/> Roll initiative</button>}{Number.isFinite(Number(c.hp))&&c.hp!=null&&c.max_hp!=null&&<div className={'hydra-tabletop-hp '+(c.kind==='npc'?'hostile':'')} role="meter" aria-label={c.name+' health'} aria-valuemin={0} aria-valuemax={Number(c.max_hp)} aria-valuenow={Number(c.hp)}><i style={{width:Math.max(0,Math.min(100,100*c.hp/Math.max(1,c.max_hp)))+'%'}}/></div>}</div>{canDirect&&!readOnly&&<span className="tabletop-order-buttons"><button type="button" aria-label={'Move '+c.name+' up'} disabled={working||index===0} onClick={()=>moveInitiative(index,-1)}>↑</button><button type="button" aria-label={'Move '+c.name+' down'} disabled={working||index===roster.length-1} onClick={()=>moveInitiative(index,1)}>↓</button></span>}</div>)}{!roster.length&&<small>No combatants yet.</small>}</div>
    {canDirect&&controlled&&<PlayerCombatPanel key={controlled.id} director character={controlled} own={controllable} encounter={encounter} onSelect={selectCombatant} onNext={onNext} canRoll={canRoll&&!readOnly} working={working} onOpenSpells={()=>setSpellOpen(true)}/>}
    {playerView&&character&&<PlayerCombatPanel character={character} own={own} encounter={encounter} onSelect={setCharacterId} onNext={onNext} canRoll={canRoll&&!readOnly} working={working} onOpenSpells={()=>setSpellOpen(true)}/>} 
    {!readOnly&&<button type="button" onClick={()=>setRecordsOpen(true)}>Journal & handouts</button>}
    {onManage&&<button type="button" onClick={onManage}>Manage combatants</button>}
    <DiceTray encounter={encounter} canDirect={canDirect} canRoll={canRoll&&!readOnly} working={working} action={action} compact readOnly={readOnly} macroOwner={macroOwner} publicOnly={playerView||readOnly} requestedKind={requestedKind} onTargetChange={target=>setRequestedKind(old=>old?{...old,target}:old)} onClearSelection={()=>setRequestedKind(null)} sharedHistory={history} onOpenFull={()=>setDiceOpen(true)}/>
   </aside>
  </div>
  <div className="hydra-tabletop-log"><header><strong>Combat log</strong><button type="button" aria-expanded={logOpen} onClick={()=>setLogOpen(v=>!v)}>{logOpen?'Collapse':'Expand'} <i className={'fa-solid fa-chevron-'+(logOpen?'down':'up')}/></button></header>{(logOpen?history:history.slice(0,1)).map(r=><div key={r.id}>{r.roller_name||'Roll'} · {r.kind||'Roll'} · {r.formula} = <strong>{r.total}</strong>{r.outcome?' · '+r.outcome:''}{r.visibility==='gm_private'?' · GM only':''}</div>)}{!history.length&&<small>No rolls recorded.</small>}</div>
  {spellOpen&&<FloatingDiceWindow title="Spells & abilities" onClose={()=>setSpellOpen(false)}><section className="tabletop-spellbook">
   {canDirect&&<label>Combatant<select value={controlled?.id||''} onChange={e=>selectCombatant(e.target.value)}>{controllable.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
   {(()=>{const actor=controlled;const abilities=actor?.token_meta?.abilities||[];return <><strong>{actor?.name||'No character selected'}</strong>{!abilities.length&&<p>No spells or abilities assigned. The GM can assign them in token settings.</p>}{abilities.map((a,i)=><button type="button" key={i} disabled={!canRoll||readOnly||working||Number(actor.hp)<=0||(!a.reaction&&actor.id!==active?.id)||(actor.token_meta?.mp||0)<(a.mpCost||0)||Number(a.readyRound||0)>Number(encounter.round_number)||Number(a.castReady||0)>Number(encounter.round_number)||a.reaction&&a.reactionRound===Number(encounter.round_number)} onClick={()=>{setRequestedKind({kind:a.kind,formula:a.formula,actorId:actor.id,abilityIndex:i,mpCost:a.mpCost,targetMode:a.targetMode,range:a.range,radius:a.radius,castRounds:a.castRounds,castReady:a.castReady,reaction:a.reaction,persistent:a.effect?.persistent});setSpellOpen(false)}}><strong>{a.name}</strong><small>{a.castReady?'Ready round '+a.castReady+' · ':a.castRounds?'Cast '+a.castRounds+' rounds · ':''}{a.reaction?'Reaction · ':''}{a.formula} · {a.mpCost||0} MP · {a.targetMode==='self'?'Self':a.range!=null?a.range+' '+(encounter.tactical_state?.unit||'yalms'):a.targetMode==='target'||a.kind==='attack'?'Any range':'No target'}</small></button>)}</>})()}
  </section></FloatingDiceWindow>}
  {recordsOpen&&<TabletopRecords encounterId={encounter.id} characterId={playerView?character?.character_id:undefined} canDirect={canDirect} readOnly={readOnly} onClose={()=>setRecordsOpen(false)}/>}
  {diceOpen&&<FloatingDiceWindow onClose={()=>setDiceOpen(false)}>{renderDice?.()}</FloatingDiceWindow>}
 </section>
}
