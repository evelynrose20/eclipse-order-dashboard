import {abilityArea} from '../server/src/ability-area.js';
import FloatingDiceWindow from './FloatingDiceWindow.jsx';
import CombatAbilityEditor from './CombatAbilityEditor.jsx';
import {movementDistance} from '../server/src/movement-budget.js';
import React,{useEffect,useRef,useState} from 'react';
import {setEncounterMap,moveEncounterToken,setEncounterMapImage,saveEncounterWaymarks,saveTacticalState,adjustCombatantHP,listBattleMaps,battleMapAction,rollEncounterAction} from './apiBridge.js';
import './battlemap.css';
import {useHouseholdConfirm} from './HouseholdConfirm.jsx';
import TacticalOverlay from './TacticalOverlay.jsx';

const SHAPES=['circle','cone','line','rectangle','donut','draw','fog','wall','light'];
const MARK_IDS=['A','B','C','D','1','2','3','4'];
const clamp=v=>Math.max(0,Math.min(1,v));
const point=(event,board)=>{
 const bounds=board.getBoundingClientRect();
 return {x:Math.round(clamp((event.clientX-bounds.left)/bounds.width)*100000)/100000,
  y:Math.round(clamp((event.clientY-bounds.top)/bounds.height)*100000)/100000};
};
const tokenPoint=(c,cols,rows)=>{
 if(c.pos_x!==null&&c.pos_x!==undefined&&c.pos_y!==null&&c.pos_y!==undefined)return {x:Number(c.pos_x),y:Number(c.pos_y)};
 if(c.tile_x!==null&&c.tile_x!==undefined&&c.tile_y!==null&&c.tile_y!==undefined)return {x:(Number(c.tile_x)+.5)/cols,y:(Number(c.tile_y)+.5)/rows};
 return null;
};
const locationStyle=p=>({left:(p.x*100)+'%',top:(p.y*100)+'%'});

function Token({combatant,canDirect,selected,position,playerView=false,onInspect,onSelect,dragPreview=false,active=false}){
 const hp=combatant.health_percent??(combatant.hp!=null&&combatant.max_hp!=null?Math.max(0,Math.min(100,combatant.hp/Math.max(1,combatant.max_hp)*100)):null);
 return <button type="button" data-token={combatant.id} disabled={!canDirect&&!onInspect} onContextMenu={e=>{if(onInspect){e.preventDefault();onInspect()}}} onDoubleClick={onInspect} onClick={onSelect}
  className={'map-token map-floating '+(dragPreview?'token-drag-preview ':'')+(combatant.kind==='npc'?'enemy':combatant.kind==='ally'?'npc-ally':'player-token ally')+(selected?' selected':'')+(active?' tabletop-active-token':'')+((combatant.defeated===true||combatant.hp!=null&&Number(combatant.hp)===0)?' defeated':'')}
  style={{...locationStyle(position),'--token-scale':combatant.token_meta?.size||1}}
  title={playerView?combatant.name:combatant.name+' · '+combatant.hp+'/'+combatant.max_hp+' HP · AC '+combatant.ac}
  aria-label={playerView?combatant.name:combatant.name+' '+combatant.hp+' of '+combatant.max_hp+' HP'}>
  <span className="token-symbol">{String(combatant.name||'?').slice(0,2).toUpperCase()}</span>{combatant.token_meta?.portrait?<img key={combatant.token_meta.portrait} className="token-portrait" src={combatant.token_meta.portrait} alt="" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.hidden=true}}/>:null}{combatant.token_meta?.facing!=null&&<span className="token-facing" style={{transform:'rotate('+combatant.token_meta.facing+'deg)'}}>▲</span>}
  {combatant.token_meta?.effects?.length>0&&<span className="token-effects" title={combatant.token_meta.effects.map(e=>e.name).join(', ')}>{combatant.token_meta.effects.length}</span>}{combatant.token_meta?.maxMp>0&&<span className="token-mp" title={'MP '+combatant.token_meta.mp+'/'+combatant.token_meta.maxMp}><i style={{width:(100*combatant.token_meta.mp/combatant.token_meta.maxMp)+'%'}}/></span>}{hp!=null&&<><span className="token-health" role="meter" aria-label={combatant.name+' health'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={hp}><span style={{width:hp+'%'}}/></span>{(combatant.defeated===true||combatant.hp!=null&&Number(combatant.hp)===0)?<span className="token-hp">Defeated</span>:combatant.hp!=null&&<span className="token-hp">{combatant.hp} HP</span>}</>}
 </button>;
}
export default function BattleMap({encounter,canDirect,onRefresh,onError,playerView=false,readOnly=false,tabletop=false,activeId,actionBar,onTarget,spellSelection,onGround,onCancelTarget,selectedCombatantId,onSelectCombatant}){
 const [selected,setSelected]=useState(null);
 const [moveProposal,setMoveProposal]=useState(null);
 const [inspect,setInspect]=useState(null),[hpDelta,setHpDelta]=useState(1);
 const inspectionDialog=useRef(null);
 const [tokenDraft,setTokenDraft]=useState(null);
 const [maps,setMaps]=useState({pages:[],templates:[]}),[mapName,setMapName]=useState('');
 const [abilityTarget,setAbilityTarget]=useState('');
 const [damage,setDamage]=useState(0),[delay,setDelay]=useState(1),[casterId,setCasterId]=useState('');
 async function mapAction(body){setSaving(true);try{await battleMapAction(encounter.id,body);setMaps(await listBattleMaps(encounter.id));await onRefresh();setUndo([]);setRedo([])}catch(e){onError(e.message)}finally{setSaving(false)}}

 const [confirmAction,confirmation]=useHouseholdConfirm();
 const [expanded,setExpanded]=useState(false);
 const [privateLayer,setPrivateLayer]=useState(false);
 const [sketch,setSketch]=useState(null);
 const [undo,setUndo]=useState([]);
 const [redo,setRedo]=useState([]);
 const [dimensions,setDimensions]=useState(null);
 const panel=useRef(null),overlayDrag=useRef(null);
 const savedTactical=encounter.tactical_state||{snap:false,unit:'yalms',scale:5,overlays:[]};
 const tactical={...savedTactical,scale:savedTactical.unit==='yalms'&&Number(savedTactical.scale)===1?5:Number(savedTactical.scale)||5};
 const [placingMark,setPlacingMark]=useState(null);
 const [saving,setSaving]=useState(false);
 const [preview,setPreview]=useState(null);
 const [imageUrl,setImageUrl]=useState(encounter.map_image_url||'');
 const [zoom,setZoom]=useState(1);
 const [tool,setTool]=useState('select');
 const [overlayOpen,setOverlayOpen]=useState(false),[overlayIndex,setOverlayIndex]=useState(-1);
 const overlayDialog=useRef(null),windowDrag=useRef(null);
 const [windowPosition,setWindowPosition]=useState(null),[windowTab,setWindowTab]=useState('tools');
 function clampWindow(x,y){const el=overlayDialog.current;return {x:Math.max(8,Math.min(x,window.innerWidth-(el?.offsetWidth||320)-8)),y:Math.max(8,Math.min(y,window.innerHeight-(el?.offsetHeight||300)-8))}}
 function beginWindowDrag(e){if(e.button!==0||e.target.closest('button'))return;const bounds=overlayDialog.current.getBoundingClientRect();windowDrag.current={id:e.pointerId,x:e.clientX-bounds.left,y:e.clientY-bounds.top};e.currentTarget.setPointerCapture(e.pointerId)}
 function moveWindow(e){const d=windowDrag.current;if(d?.id===e.pointerId)setWindowPosition(clampWindow(e.clientX-d.x,e.clientY-d.y))}
 function endWindowDrag(e){if(windowDrag.current?.id===e.pointerId)windowDrag.current=null}
 useEffect(()=>{if(!overlayOpen)return;const resize=()=>{const r=overlayDialog.current?.getBoundingClientRect();if(r)setWindowPosition(clampWindow(r.left,r.top))};window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize)},[overlayOpen]);
 const overlayTool=SHAPES.includes(tool);
 const [gridVisible,setGridVisible]=useState(true);
 const [settingsOpen,setSettingsOpen]=useState(false),[settingsTab,setSettingsTab]=useState('grid');
 useEffect(()=>{if(canDirect&&settingsOpen)listBattleMaps(encounter.id).then(setMaps).catch(e=>onError(e.message))},[encounter.id,canDirect,settingsOpen]);

 const [measurement,setMeasurement]=useState(null);
 const measureDrag=useRef(null);
 const drag=useRef(null),board=useRef(null);
 const cols=encounter.map_columns||16,rows=encounter.map_rows||10,style=encounter.map_style||'dungeon';
 const spellOrigin=spellSelection?.actorId?tokenPoint((encounter.combatants||[]).find(c=>c.id===spellSelection.actorId)||{},cols,rows):null;
 const groundMode=spellSelection?.targetMode==='ground';
 const targetMode=spellSelection?.targetMode==='target'||spellSelection?.kind==='attack';
 const [groundHover,setGroundHover]=useState(null);
 const groundPoint=groundHover||spellSelection?.ground;
 const areaDrag=useRef(null);
 const areaPreview=groundMode&&groundPoint?abilityArea(spellSelection,spellOrigin,groundPoint,cols,rows,tactical.scale,canDirect):null;
 const combatants=encounter.combatants||[];
 const mapEditable=!readOnly&&['draft','active','paused'].includes(encounter.status)&&!encounter.archived_at;
 const deployable=id=>mapEditable&&canDirect&&combatants.some(c=>c.id===id&&!tokenPoint(c,cols,rows));
 const movable=id=>mapEditable&&combatants.some(c=>c.id===id&&(canDirect?(encounter.status==='draft'||(encounter.status==='active'&&c.can_control===true&&c.id===activeId&&Number(c.hp)>0)):c.can_move));
 const canMove=!readOnly&&['draft','active','paused'].includes(encounter.status)&&!encounter.archived_at&&(canDirect||combatants.some(c=>c.can_move));
 const marks=encounter.waymarks||{};
 const pathProposal=moveProposal||(preview?.token&&encounter.status!=='draft'?{id:preview.token,p:snapPoint(preview)}:null);
 const proposedToken=combatants.find(c=>c.id===pathProposal?.id),proposalFrom=proposedToken&&tokenPoint(proposedToken,cols,rows),proposalDistance=proposalFrom&&pathProposal?movementDistance(proposalFrom,pathProposal.p,cols,rows,tactical.scale):0;
 useEffect(()=>{setMoveProposal(null);setPreview(null);setSelected(null);drag.current=null},[encounter.id,encounter.round_number,encounter.turn_index]);
 useEffect(()=>{setSelected(null);setPlacingMark(null);setPreview(null);setImageUrl(encounter.map_image_url||'');setZoom(1);setTool('select');setMeasurement(null)},[encounter.id]);
 useEffect(()=>{const el=inspectionDialog.current;if(inspect&&el&&!el.open)el.showModal();return()=>{if(el?.open)el.close()}},[inspect]);
 function openInspect(c){if(!canDirect)return;setAbilityTarget('');setInspect(c.id);setTokenDraft({portrait:'',size:1,facing:0,...c.token_meta});setHpDelta(1)}
 async function tokenHP(delta){if(!canDirect||saving||!inspect)return;setSaving(true);try{await adjustCombatantHP(inspect,delta);await onRefresh()}catch(e){onError(e.message)}finally{setSaving(false)}}
 useEffect(()=>{setImageUrl(encounter.map_image_url?.startsWith('data:')?'':encounter.map_image_url||'')},[encounter.map_image_url]);

 useEffect(()=>{function changed(){setExpanded(document.fullscreenElement===panel.current)}document.addEventListener('fullscreenchange',changed);return()=>document.removeEventListener('fullscreenchange',changed)},[]);
 async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await panel.current.requestFullscreen()}catch(e){onError(e.message)}}
 function snapPoint(p){return tactical.snap&&p?{x:(Math.min(cols-1,Math.floor(p.x*cols))+.5)/cols,y:(Math.min(rows-1,Math.floor(p.y*rows))+.5)/rows}:p}
 async function persistTactical(next){if(!canDirect||saving)return;setSaving(true);try{await saveTacticalState(encounter.id,next);await onRefresh()}catch(e){onError(e.message)}finally{setSaving(false);setSketch(null)}}
 function overlayStart(e){if(!canDirect||saving||e.button!==0)return;setOverlayIndex(-1);const cursor=point(e,board.current),caster=combatants.find(c=>c.id===casterId&&Number(c.hp)>0),origin=caster&&tokenPoint(caster,cols,rows);if(damage>0&&tool==='cone'&&!origin){onError('Choose a living caster on the battlefield first.');return}const p=damage>0&&['cone','line'].includes(tool)&&origin?origin:cursor;overlayDrag.current=e.pointerId;board.current.setPointerCapture(e.pointerId);setSketch({kind:tool,x:p.x,y:p.y,ex:p.x,ey:p.y,hidden:privateLayer,...(damage>0&&!['fog','wall','light','draw'].includes(tool)?{damage,resolveRound:Number(encounter.round_number||1)+Number(delay),...(origin?{casterId:caster.id}:{})}:{})})}
 function overlayMove(e){if(overlayDrag.current!==e.pointerId)return;const p=point(e,board.current);setSketch(old=>old?{...old,ex:p.x,ey:p.y}:null)}
 function overlayEnd(e){if(overlayDrag.current!==e.pointerId)return;overlayDrag.current=null;if(!sketch)return;const p=point(e,board.current);void persistTactical({...tactical,overlays:[...tactical.overlays,{...sketch,ex:p.x,ey:p.y}]})}
 async function replay(from,to,setFrom,setTo){if(!from.length||saving)return;const item=from.at(-1);setSaving(true);try{await moveEncounterToken(item.id,item.point?.x??null,item.point?.y??null);setFrom(from.slice(0,-1));setTo([...to,{id:item.id,point:tokenPoint(combatants.find(c=>c.id===item.id)||{},cols,rows)}]);await onRefresh()}catch(e){onError(e.message)}finally{setSaving(false)}}
 const setMapZoom=next=>setZoom(Math.max(.75,Math.min(2.5,Math.round(next*100)/100)));
 function startMeasurement(e){if(tool!=='measure'||e.button!==0||!board.current)return;e.preventDefault();const p=point(e,board.current);measureDrag.current=e.pointerId;setMeasurement({start:p,end:p});e.currentTarget.setPointerCapture(e.pointerId)}
 function moveMeasurement(e){if(tool==='measure'&&measureDrag.current===e.pointerId&&board.current)setMeasurement(old=>old?{...old,end:point(e,board.current)}:null)}
 function endMeasurement(e){if(measureDrag.current===e.pointerId)measureDrag.current=null}
 const measureDistance=measurement?Math.round(Math.hypot((measurement.end.x-measurement.start.x)*cols,(measurement.end.y-measurement.start.y)*rows)*10)/10:null;
 function wheelZoom(e){if(e.ctrlKey||e.altKey){e.preventDefault();setMapZoom(zoom+(e.deltaY<0?.1:-.1))}}
 const onBoard=combatants.filter(c=>tokenPoint(c,cols,rows));
 const offBoard=combatants.filter(c=>!tokenPoint(c,cols,rows));
 async function placeToken(id,p){
  if((!movable(id)&&!(p&&deployable(id)))||saving||(!canDirect&&!p))return false;
  setSaving(true);
  try{const before=tokenPoint(combatants.find(c=>c.id===id)||{},cols,rows);p=snapPoint(p);await moveEncounterToken(id,p?.x??null,p?.y??null);setUndo(old=>[...old,{id,point:before}].slice(-50));setRedo([]);setSelected(null);await onRefresh();return true}
  catch(e){onError(e.message);return false}finally{setSaving(false);setPreview(null)}
 }
 async function saveMarks(next){
  if(!canDirect||saving)return;
  setSaving(true);
  try{await saveEncounterWaymarks(encounter.id,next);setPlacingMark(null);await onRefresh()}
  catch(e){onError(e.message)}finally{setSaving(false);setPreview(null)}
 }
 async function updateMap(nextStyle,nextCols=cols,nextRows=rows){
  setSaving(true);
  try{await setEncounterMap(encounter.id,nextCols,nextRows,nextStyle);await onRefresh()}
  catch(e){onError(e.message)}finally{setSaving(false)}
 }
 async function updateImage(e){
  e.preventDefault();setSaving(true);
  try{await setEncounterMapImage(encounter.id,imageUrl);await onRefresh()}
  catch(e){onError(e.message)}finally{setSaving(false)}
 }
 function pointerDown(e){
  if(readOnly||saving||e.button!==0||!board.current)return;
  if(tool!=='move'&&!e.target.closest('[data-waymark]'))return;
  const token=e.target.closest('[data-token]')?.dataset.token;
  const mark=e.target.closest('[data-waymark]')?.dataset.waymark;
  if(token&&encounter.status!=='draft'){if(movable(token)){setSelected(token);setPlacingMark(null);setMoveProposal(null);setPreview(null)}return}
  if(token&&!canDirect&&!movable(token)){onTarget?.(token);return}
  if(!canMove)return;
  if((!token&&!mark)||(token&&!movable(token))||(mark&&!canDirect))return;
  e.preventDefault();
  board.current.setPointerCapture(e.pointerId);
  drag.current={pointerId:e.pointerId,token,mark,startX:e.clientX,startY:e.clientY,pos:point(e,board.current)};
  if(token){setMoveProposal(null);setSelected(token);setPlacingMark(null)}
  if(mark){setPlacingMark(mark);setSelected(null)}
 }
 function pointerMove(e){
  if(!board.current)return;
  if(!drag.current){if(selected&&movable(selected)&&!moveProposal&&tool==='move')setPreview({...point(e,board.current),token:selected});return}
  if(drag.current.pointerId!==e.pointerId)return;
  setPreview({...point(e,board.current),token:drag.current.token,mark:drag.current.mark});
 }
 function pointerUp(e){
  if((tool!=='move'&&!drag.current?.mark)||!canMove||saving||!board.current)return;
  const d=drag.current;
  if(d&&d.pointerId===e.pointerId){
   drag.current=null;
   const moved=Math.hypot(e.clientX-d.startX,e.clientY-d.startY)>4;
   if(moved){
    const p=point(e,board.current);
    if(d.token){if(canDirect)void placeToken(d.token,p);else{setMoveProposal({id:d.token,p:snapPoint(p)});setPreview(null)}}
    else if(d.mark)void saveMarks({...marks,[d.mark]:p});
   }else setPreview(null);
   return;
  }
  if(e.target.closest('[data-token],[data-waymark]'))return;
  const p=point(e,board.current);
  if(placingMark)void saveMarks({...marks,[placingMark]:p});
  else if(selected){if(canDirect&&(encounter.status==='draft'||deployable(selected)))void placeToken(selected,p);else setMoveProposal({id:selected,p:snapPoint(p)})}
 }
 function keyDown(e){
  if(tool!=='move'||!canMove||saving||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  const chosen=combatants.find(c=>c.id===selected);
  const current=placingMark?marks[placingMark]:chosen&&tokenPoint(chosen,cols,rows);
  if(!current)return;
  e.preventDefault();
  const step=e.shiftKey?.05:.01;
  const p={x:clamp(Number(current.x)+(e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:0)),
   y:clamp(Number(current.y)+(e.key==='ArrowDown'?step:e.key==='ArrowUp'?-step:0))};
  if(placingMark)void saveMarks({...marks,[placingMark]:p});
  else if(chosen){if(canDirect&&encounter.status==='draft')void placeToken(chosen.id,p);else setMoveProposal({id:chosen.id,p:snapPoint(p)})}
 }
 return <section ref={panel} className={"panel battlemap-panel"+(playerView?" battlemap-player":" battlemap-director")+(tabletop?" tabletop-map":"")}>
  <div className="map-command-bar">
   <div className="map-tools-primary">
    {canMove&&<button type="button" className={'map-tool '+(tool==='move'?'active':'')} aria-pressed={tool==='move'} onClick={()=>{setTool('move');setPlacingMark(null)}} title="Move tokens"><i className="fa-solid fa-arrows-up-down-left-right"/> <span>Move</span></button>}
    <button type="button" className={'map-tool '+(tool==='measure'?'active':'')} aria-pressed={tool==='measure'} onClick={()=>{setTool('measure');setSelected(null);setPlacingMark(null)}} title="Measure distance"><i className="fa-solid fa-ruler"/> <span>Ruler</span></button>
    <button type="button" className={'map-tool '+(gridVisible?'active':'')} aria-pressed={gridVisible} onClick={()=>setGridVisible(v=>!v)} title="Show or hide grid"><i className="fa-solid fa-border-all"/> <span>Grid</span></button>
    {canDirect&&<button type="button" className={'map-tool '+(settingsOpen?'active':'')} aria-expanded={settingsOpen} onClick={()=>setSettingsOpen(v=>!v)} title="Map size, scale and waymarks"><i className="fa-solid fa-gear"/> <span>Settings</span></button>}
    {canDirect&&<button type="button" className="map-tool" title="Map objects and effects" aria-label="Map objects and effects" onClick={()=>{setOverlayOpen(true);setSelected(null)}}><i className="fa-solid fa-layer-group"/></button>}
   </div>
   <div className="map-zoom-tools" aria-label="Map zoom">
    <button type="button" aria-label="Zoom out" disabled={zoom<=.75} onClick={()=>setMapZoom(zoom-.25)}>−</button>
    <output aria-label="Zoom level">{Math.round(zoom*100)}%</output>
    <button type="button" aria-label="Zoom in" disabled={zoom>=2.5} onClick={()=>setMapZoom(zoom+.25)}>+</button>
    <button type="button" aria-label="Reset map view" onClick={()=>{setZoom(1)}}><i className="fa-solid fa-rotate-left"/></button><button type="button" onClick={fullscreen} aria-label="Toggle fullscreen"><i className="fa-solid fa-expand"/></button>
   </div>
  </div>
  {canDirect&&overlayOpen&&<section ref={overlayDialog} className="tabletop-floating-tools" role="dialog" aria-label="Map objects" aria-modal="false" style={windowPosition?{left:windowPosition.x,top:windowPosition.y,right:'auto'}:undefined} onKeyDown={e=>{if(e.key==='Escape')setOverlayOpen(false)}}>
   <header className="tabletop-floating-title" onPointerDown={beginWindowDrag} onPointerMove={moveWindow} onPointerUp={endWindowDrag} onPointerCancel={endWindowDrag} tabIndex={0} onKeyDown={e=>{if(e.target!==e.currentTarget||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const r=overlayDialog.current.getBoundingClientRect();setWindowPosition(clampWindow(r.left+(e.key==='ArrowLeft'?-20:e.key==='ArrowRight'?20:0),r.top+(e.key==='ArrowUp'?-20:e.key==='ArrowDown'?20:0)))}}>
    <strong><i className="fa-solid fa-layer-group"/> Map objects</strong><button type="button" aria-label="Close map objects" onClick={()=>setOverlayOpen(false)}><i className="fa-solid fa-xmark"/></button>
   </header>
   <nav className="tabletop-floating-tabs" aria-label="Map object tools">{[['tools','Draw'],['objects','Placed ('+tactical.overlays.length+')']].map(([id,label])=><button key={id} type="button" aria-pressed={windowTab===id} onClick={()=>setWindowTab(id)}>{label}</button>)}</nav>
   <div className="tabletop-floating-body">
    {windowTab==='tools'?<>
     <div className="tabletop-shape-grid">{SHAPES.map(kind=><button type="button" key={kind} aria-pressed={tool===kind} title={kind} onClick={()=>{setTool(kind);setSelected(null);setPlacingMark(null);setOverlayIndex(-1)}}><i className={'fa-solid '+({circle:'fa-circle',cone:'fa-play',line:'fa-minus',rectangle:'fa-square',donut:'fa-circle-dot',draw:'fa-pencil',fog:'fa-cloud',wall:'fa-grip-lines',light:'fa-sun'}[kind])}/><span>{kind}</span></button>)}</div>
     <label>Source combatant<select value={casterId} onChange={e=>setCasterId(e.target.value)}><option value="">Unassigned area / trap</option>{combatants.filter(c=>Number(c.hp)>0&&tokenPoint(c,cols,rows)).map(c=><option key={c.id} value={c.id}>{c.name}{c.kind==='npc'?' (Enemy)':''}</option>)}</select></label><div className="tabletop-effect-fields"><label>Damage<input type="number" min="0" max="999999" value={damage} onChange={e=>setDamage(Math.max(0,Math.min(999999,Math.trunc(Number(e.target.value)||0))))}/></label><label>Delay (full rounds)<input type="number" min="1" max="20" value={delay} onChange={e=>setDelay(Math.max(1,Math.min(20,Math.trunc(Number(e.target.value)||1))))}/></label></div>
     <label className="tabletop-private-toggle"><input type="checkbox" checked={privateLayer} onChange={e=>setPrivateLayer(e.target.checked)}/> GM only</label>
     <small>{overlayTool?'Drag on the battlefield to place '+tool+'.':'Choose a drawing tool.'}</small>
    </>:<div className="tabletop-object-list">{tactical.overlays.map((o,i)=><div key={i} className={overlayIndex===i?'active':''}><button type="button" onClick={()=>{setOverlayIndex(i);setTool('move')}}>{i+1}. {o.kind}{o.casterId?' · '+(combatants.find(c=>c.id===o.casterId)?.name||'Caster'):''}{o.hidden?' · GM only':''}{o.resolveRound?' · '+Math.max(0,o.resolveRound-Number(encounter.round_number||1))+' rounds · '+o.damage+' damage':''}</button><button type="button" disabled={saving} aria-label={'Delete '+o.kind+' '+(i+1)} onClick={async()=>{await persistTactical({...tactical,overlays:tactical.overlays.filter((_,j)=>j!==i)});setOverlayIndex(-1)}}><i className="fa-solid fa-trash"/></button></div>)}{!tactical.overlays.length&&<small>No placed objects.</small>}</div>}
   </div>
   <footer className="tabletop-floating-footer"><button type="button" onClick={()=>{setTool('select');setOverlayIndex(-1)}}><i className="fa-solid fa-arrow-pointer"/> Select</button><button type="button" title="Undo token move" aria-label="Undo token move" disabled={saving||encounter.status!=='draft'||!undo.length} onClick={()=>replay(undo,redo,setUndo,setRedo)}><i className="fa-solid fa-rotate-left"/></button><button type="button" title="Redo token move" aria-label="Redo token move" disabled={saving||encounter.status!=='draft'||!redo.length} onClick={()=>replay(redo,undo,setRedo,setUndo)}><i className="fa-solid fa-rotate-right"/></button></footer>
  </section>}
  {canDirect&&settingsOpen&&<FloatingDiceWindow title="Battlefield settings" icon="fa-map" wide onClose={()=>setSettingsOpen(false)}><div className="map-window">
    <nav className="map-window-tabs" aria-label="Battlefield settings sections">{[['grid','Grid & terrain'],['rules','Combat rules'],['library','Map library'],['marks','Waymarks']].map(([id,label])=><button key={id} type="button" aria-pressed={settingsTab===id} onClick={()=>setSettingsTab(id)}>{label}</button>)}</nav>
    <div className="map-window-summary"><strong>{cols*tactical.scale} × {rows*tactical.scale} {tactical.unit}</strong><small>{cols} × {rows} squares · {tactical.scale} {tactical.unit}/square</small></div>
    {settingsTab==='grid'&&<div className="map-window-content"><h3>Battlefield dimensions</h3><form className="map-calibration" onSubmit={e=>{e.preventDefault();updateMap(style,Number(dimensions?.cols??cols),Number(dimensions?.rows??rows))}}><label>Width (grid squares)<input type="number" min="8" max="30" value={dimensions?.cols??cols} onChange={e=>setDimensions({...dimensions,cols:e.target.value})}/></label><label>Height (grid squares)<input type="number" min="6" max="20" value={dimensions?.rows??rows} onChange={e=>setDimensions({...dimensions,rows:e.target.value})}/></label><button type="submit" disabled={saving} >Apply grid</button></form>
    <div className="map-window-fields"><label>Units<select value={tactical.unit} disabled={saving} onChange={e=>persistTactical({...tactical,unit:e.target.value})}><option>yalms</option><option>feet</option><option>squares</option></select></label><label>Distance per square<input type="number" min=".1" max="100" step=".1" key={tactical.scale} defaultValue={tactical.scale} disabled={saving} onBlur={e=>{const scale=Number(e.target.value);if(scale>=.1&&scale<=100&&scale!==tactical.scale)persistTactical({...tactical,scale});else e.target.value=tactical.scale}}/></label></div><h3>Appearance</h3><div className="map-settings-header"><label className="field map-style-picker"><span>Terrain</span><select disabled={saving} value={style} onChange={e=>updateMap(e.target.value)}><option value="dungeon">Dungeon stone</option><option value="forest">Woodland</option><option value="parchment">Parchment</option></select></label></div>
    <form className="map-image-form" onSubmit={updateImage}><label className="field"><span>Battle map image URL</span><input type="url" value={imageUrl} onChange={e=>setImageUrl(e.target.value)} placeholder="https://example.com/map.webp"/></label><button className="mini-btn" type="submit" disabled={saving}>Apply image</button></form>
    </div>}
    {settingsTab==='rules'&&<div className="map-window-content"><h3>Combat rules</h3><label className="map-window-switch"><input type="checkbox" checked={!!tactical.snap} disabled={saving} onChange={e=>persistTactical({...tactical,snap:e.target.checked})}/><span><strong>Snap to grid</strong><small>Align token destinations to grid squares.</small></span></label><label className="map-window-switch"><input type="checkbox" checked={!!tactical.lighting} disabled={saving} onChange={e=>persistTactical({...tactical,lighting:e.target.checked})}/><span><strong>Dynamic vision</strong><small>Reveal the battlefield according to token vision.</small></span></label><label className="map-window-switch"><input type="checkbox" checked={!!tactical.actionEconomy} disabled={saving} onChange={e=>persistTactical({...tactical,actionEconomy:e.target.checked})}/><span><strong>Limit combat actions</strong><small>One combat action per turn when enabled.</small></span></label><label className="map-window-switch"><input type="checkbox" checked={tactical.playerMove!==false} disabled={saving} onChange={e=>persistTactical({...tactical,playerMove:e.target.checked})}/><span><strong>Player movement</strong><small>Allow eligible players to move their own tokens.</small></span></label></div>}
    {settingsTab==='library'&&<div className="map-window-content"><section className="map-library"><h3>Save current battlefield</h3><label>Map name<input value={mapName} maxLength={100} onChange={e=>setMapName(e.target.value)}/></label><button type="button" disabled={saving||!mapName.trim()} onClick={()=>mapAction({task:'save',name:mapName})}>Save terrain only</button><button type="button" disabled={saving||!mapName.trim()} onClick={()=>mapAction({task:'save_wave',name:mapName})}>Save combat layout</button><button type="button" disabled={saving||!mapName.trim()} onClick={()=>mapAction({task:'template',name:mapName})}>Save reusable template</button><h3>Saved layouts</h3>{!maps.pages.length&&<small>No saved layouts yet.</small>}{maps.pages.map(m=><div key={m.id}><button type="button" disabled={saving} onClick={async()=>{if(await confirmAction('Load layout and clear current token positions? Player resources and injuries are retained.'))mapAction({task:'load',mapId:m.id})}}>{m.name}</button><button type="button" disabled={saving} onClick={async()=>{if(await confirmAction('Delete saved map?'))mapAction({task:'delete',mapId:m.id})}}>Delete</button></div>)}<h3>Reusable templates</h3>{!maps.templates.length&&<small>No reusable templates yet.</small>}{maps.templates.map(m=><button key={m.id} type="button" disabled={saving} onClick={()=>mapAction({task:'load_template',mapId:m.id})}>Template: {m.name}</button>)}</section></div>}
    {settingsTab==='marks'&&<div className="map-window-content"><div className="waymark-tools"><div><strong>Waymarks</strong><p className="muted">Choose a marker, then click the battlefield. You can leave this window open.</p></div><div className="waymark-picker">{MARK_IDS.map(id=><button type="button" key={id} disabled={saving} className={'waymark-choice mark-'+id+(placingMark===id?' active':'')} aria-pressed={placingMark===id} onClick={()=>{setTool('move');setSelected(null);setPlacingMark(placingMark===id?null:id);onCancelTarget?.();setMoveProposal(null);setPreview(null)}}>{id}</button>)}</div>
     <div className="waymark-actions"><button className="mini-btn" disabled={!placingMark||!marks[placingMark]||saving} onClick={()=>{const next={...marks};delete next[placingMark];saveMarks(next)}}>Remove waymark</button><button className="mini-btn" disabled={!Object.keys(marks).length||saving} onClick={()=>{confirmAction('Clear all waymarks?').then(ok=>{if(ok)saveMarks({})})}}>Clear all</button></div>
    </div>
  </div>}
  </div></FloatingDiceWindow>}
  <div className="map-viewport" onWheel={wheelZoom} role="group" aria-label="Battlefield viewport">
  <div ref={board} className={'tactical-board terrain-'+style} role="group" aria-label="Battle map"
   tabIndex={canMove?0:undefined} onPointerDown={e=>{if(targetMode){const id=e.target.closest('[data-token]')?.dataset.token;if(id&&id!==spellSelection?.actorId&&!readOnly){e.preventDefault();onTarget?.(id)}return}if(groundMode){if(canDirect&&!readOnly&&e.button===0){areaDrag.current=point(e,board.current);board.current.setPointerCapture(e.pointerId)}return}if(overlayTool)overlayStart(e);else if(tool==='measure')startMeasurement(e);else pointerDown(e)}} onPointerMove={e=>{if(targetMode)return;if(groundMode){const p=point(e,board.current);setGroundHover(areaDrag.current&&!['cone','line'].includes(spellSelection?.areaShape)?{...areaDrag.current,end:p}:p);return}if(overlayTool)overlayMove(e);else if(tool==='measure')moveMeasurement(e);else pointerMove(e)}} onPointerUp={e=>{if(targetMode)return;if(groundMode){if(!readOnly&&e.button===0){const p=point(e,board.current),start=areaDrag.current;areaDrag.current=null;setGroundHover(null);onGround?.(start&&Math.hypot(p.x-start.x,p.y-start.y)>.002&&!['cone','line'].includes(spellSelection?.areaShape)?{...start,end:p}:p)}return}if(overlayTool)overlayEnd(e);else if(tool==='measure')endMeasurement(e);else pointerUp(e)}} onPointerCancel={e=>{areaDrag.current=null;drag.current=null;measureDrag.current=null;overlayDrag.current=null;setSketch(null);setPreview(null)}} onKeyDown={keyDown}
   style={{aspectRatio:cols+'/'+rows,transform:'scale('+zoom+')','--map-cols':cols,'--map-rows':rows,...(encounter.map_image_url?.startsWith('https://')?{backgroundImage:'url('+JSON.stringify(encounter.map_image_url)+')',backgroundSize:'100% 100%',backgroundPosition:'center'}:{})}}>
   {gridVisible&&<div className="map-grid-overlay" aria-hidden="true" style={{backgroundSize:(100/cols)+'% '+(100/rows)+'%'}}/>}
   {spellOrigin&&spellSelection?.range!=null&&<svg className="map-measurement" viewBox={'0 0 '+cols*100+' '+rows*100} preserveAspectRatio="none" aria-hidden="true"><ellipse cx={spellOrigin.x*cols*100} cy={spellOrigin.y*rows*100} rx={spellSelection.range*100/tactical.scale} ry={spellSelection.range*100/tactical.scale} fill="#c6a16a" fillOpacity=".035" stroke="#c6a16a" strokeWidth="3" strokeDasharray="9 9"/></svg>}
   {pathProposal&&proposalFrom&&<svg className="map-measurement" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1={proposalFrom.x*100} y1={proposalFrom.y*100} x2={pathProposal.p.x*100} y2={pathProposal.p.y*100} stroke={!canDirect&&proposalDistance>(proposedToken.token_meta?.moveRemaining??30)?'#d35b63':'#c6a16a'} strokeWidth=".5" strokeDasharray="1.5 1"/><circle cx={pathProposal.p.x*100} cy={pathProposal.p.y*100} r="1.2" fill="#c6a16a"/></svg>}
   {measurement&&<svg className="map-measurement" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1={measurement.start.x*100} y1={measurement.start.y*100} x2={measurement.end.x*100} y2={measurement.end.y*100} stroke="#f4dc99" strokeWidth=".5" strokeDasharray="1.5 1"/><circle cx={measurement.start.x*100} cy={measurement.start.y*100} r=".85" fill="#f4dc99"/><circle cx={measurement.end.x*100} cy={measurement.end.y*100} r=".85" fill="#f4dc99"/></svg>}
   {!canDirect&&encounter.obscured_cells?.length>0&&<svg className="tabletop-fog-mask" viewBox={'0 0 '+cols+' '+rows} preserveAspectRatio="none" aria-hidden="true">{encounter.obscured_cells.map(i=><rect key={i} x={i%cols} y={Math.floor(i/cols)} width="1" height="1" fill="#080808"/>)}</svg>}
   <TacticalOverlay overlays={[...tactical.overlays,...(areaPreview?[areaPreview]:[]),...(sketch?[sketch]:[])]} cols={cols} rows={rows} director={canDirect} selectedIndex={overlayIndex}/>
   {MARK_IDS.filter(id=>marks[id]).map(id=><button key={id} type="button" data-waymark={id} className={'waymark-onboard mark-'+id+(placingMark===id?' active':'')}
      disabled={!canDirect} style={locationStyle(preview?.mark===id?preview:marks[id])} title={'Waymark '+id}>{id}</button>)}
   {onBoard.map(c=><Token key={c.id} combatant={c} playerView={playerView} active={activeId===c.id} canDirect={movable(c.id)} onInspect={targetMode?()=>onTarget?.(c.id):canDirect?()=>openInspect(c):()=>onTarget?.(c.id)} onSelect={canDirect&&!targetMode&&!groundMode&&tool==='select'?()=>onSelectCombatant?.(c.id):undefined} selected={selected===c.id||selectedCombatantId===c.id||spellSelection?.target===c.id}
     dragPreview={canDirect&&encounter.status==='draft'&&preview?.token===c.id} position={canDirect&&encounter.status==='draft'&&preview?.token===c.id?preview:tokenPoint(c,cols,rows)}/>)}
  </div>
  </div>
  {moveProposal&&proposalFrom&&<div className="tabletop-movement-confirm"><strong>{proposalDistance} {tactical.unit} · {proposedToken.token_meta?.moveRemaining??30} remaining</strong><button type="button" disabled={saving||!movable(moveProposal.id)||proposalDistance>(proposedToken.token_meta?.moveRemaining??30)} onClick={async()=>{if(await placeToken(moveProposal.id,moveProposal.p))setMoveProposal(null)}}>Confirm move</button><button type="button" onClick={()=>{setMoveProposal(null);setPreview(null)}}>Cancel</button></div>}
  {tabletop&&<div className="tabletop-action-bar"><button type="button" onClick={()=>{onCancelTarget?.();setTool('select');setSelected(null);setPlacingMark(null);setMoveProposal(null);setPreview(null)}}>Select</button><button type="button" disabled={!canMove} onClick={()=>{onCancelTarget?.();setTool('move');setSelected(canDirect?(movable(selectedCombatantId)?selectedCombatantId:null):combatants.find(c=>c.can_move)?.id||null)}}>Move</button>{actionBar}</div>}
  {!playerView&&<div className="map-legend"><span className="map-legend-ally"/> Players <span className="map-legend-npc-ally"/> NPC allies <span className="map-legend-enemy"/> Enemies <span className="map-legend-hint">{placingMark?'Tap a location to place waymark '+placingMark+'.':selected?'Tap a location to move the selected combatant.':'Select or drag a token.'}</span></div>}
  {canDirect&&!playerView&&offBoard.length>0&&<div className="map-reserve"><div><h3>Off-map combatants <small>({offBoard.length})</small></h3><p className="muted">Choose one below, then tap anywhere on the map to place it.</p></div>
   <div className="map-reserve-items">{offBoard.map(c=><button key={c.id} className={'map-reserve-token '+(selected===c.id?'selected':'')} disabled={!deployable(c.id)||saving}
    onClick={()=>{onCancelTarget?.();setTool('move');setSelected(c.id);setPlacingMark(null);setMoveProposal(null);setPreview(null)}}>{c.kind==='npc'?'◆':c.kind==='ally'?'✦':'●'} {c.name} · {c.hp}/{c.max_hp} HP</button>)}
    {!offBoard.length&&<span className="muted">All combatants are on the map.</span>}
   </div>
   {selected&&canDirect&&<button className="mini-btn" disabled={saving||encounter.status!=='draft'} onClick={()=>placeToken(selected,null)}>Remove selected token from map</button>}
  </div>}
  <div className="map-measure-label">Map: {cols*tactical.scale} × {rows*tactical.scale} {tactical.unit} · {tactical.scale} {tactical.unit}/square{canDirect&&<button type="button" className="mini-btn" onClick={()=>{setSettingsTab('grid');setSettingsOpen(true)}}>Resize map</button>}{(targetMode||groundMode)&&<> · {groundMode?'Choose area center':'Choose a target'} <button type="button" className="mini-btn" onClick={onCancelTarget}>Cancel targeting</button></>}</div>
  {measurement&&<div className="map-measure-label" role="status">Distance: {Math.round(measureDistance*tactical.scale*10)/10} {tactical.unit} <button type="button" className="mini-btn" onClick={()=>setMeasurement(null)}>Clear</button></div>}
  {playerView&&<div className="map-player-key"><span><i className="map-legend-ally"/> Players</span><span><i className="map-legend-npc-ally"/> NPC allies</span><span><i className="map-legend-enemy"/> Enemies</span></div>}

  {canDirect&&inspect&&tokenDraft&&<dialog ref={inspectionDialog} className="map-settings-panel map-settings-dialog" aria-label="Combatant actions" onCancel={e=>{e.preventDefault();setInspect(null)}}><h3>{combatants.find(c=>c.id===inspect)?.name||'Combatant'}</h3><p>{combatants.find(c=>c.id===inspect)?.hp} HP · {(combatants.find(c=>c.id===inspect)?.conditions||[]).join(', ')||'No conditions'}</p><div className="map-calibration"><label>HP amount<input type="number" min="1" max="999999" value={hpDelta} onChange={e=>setHpDelta(Number(e.target.value))}/></label><button disabled={saving||!Number.isInteger(hpDelta)||hpDelta<1} onClick={()=>tokenHP(-hpDelta)}>Damage</button><button disabled={saving||!Number.isInteger(hpDelta)||hpDelta<1} onClick={()=>tokenHP(hpDelta)}>Heal</button></div>{(combatants.find(c=>c.id===inspect)?.token_meta?.abilities||[]).length>0&&<section><h4>Saved abilities</h4><label>Target<select value={abilityTarget} onChange={e=>setAbilityTarget(e.target.value)}><option value="">No target</option>{combatants.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>{(combatants.find(c=>c.id===inspect)?.token_meta?.abilities||[]).map((a,i)=><button type="button" key={i} disabled={saving||encounter.status!=='active'||a.kind==='attack'&&!abilityTarget} onClick={async()=>{setSaving(true);try{const result=await rollEncounterAction(encounter.id,a.formula,'public',a.kind,abilityTarget||null,null,{actorId:inspect,abilityIndex:i,confirmPersistent:!a.effect?.persistent||window.confirm('Confirm persistent RP condition after player approval?')});onError('');await onRefresh();setInspect(null)}catch(e){onError(e.message)}finally{setSaving(false)}}}>{a.name} · {a.formula}</button>)}</section>}<form onSubmit={async e=>{e.preventDefault();await persistTactical({...tactical,tokens:{...tactical.tokens,[inspect]:tokenDraft}});setInspect(null)}}><div className="combat-token-preview">{tokenDraft.portrait?<img key={tokenDraft.portrait} src={tokenDraft.portrait} alt="Token preview" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.hidden=true}}/>:String(combatants.find(c=>c.id===inspect)?.name||"?").slice(0,2).toUpperCase()}</div><label>Portrait HTTPS URL<input type="url" value={tokenDraft.portrait} onChange={e=>setTokenDraft({...tokenDraft,portrait:e.target.value})}/></label><label>Size<select value={tokenDraft.size} onChange={e=>setTokenDraft({...tokenDraft,size:Number(e.target.value)})}>{[.75,1,1.5,2].map(n=><option key={n} value={n}>{n}×</option>)}</select></label><label>Facing<input type="number" min="0" max="359" value={tokenDraft.facing} onChange={e=>setTokenDraft({...tokenDraft,facing:Number(e.target.value)})}/></label><label>Hidden from players<input type="checkbox" checked={!!tokenDraft.hidden} onChange={e=>setTokenDraft({...tokenDraft,hidden:e.target.checked})}/></label>{[['initiativeBonus','Initiative bonus',-100,100],['mp','MP',0,999999],['maxMp','Maximum MP',0,999999],['vision','Vision (squares)',0,100],['moveLimit','Movement per turn',0,10000]].map(([key,label,min,max])=><label key={key}>{label}<input type="number" min={min} max={max} value={tokenDraft[key]??(key==='vision'?6:key==='moveLimit'?30:0)} onChange={e=>setTokenDraft({...tokenDraft,[key]:Number(e.target.value)})}/></label>)}<label>Timed conditions (name | rounds remaining, one per line)<textarea defaultValue={(tokenDraft.effects||[]).map(e=>e.name+' | '+Math.max(1,e.until-Number(encounter.round_number||1))).join('\n')} onBlur={e=>setTokenDraft(old=>({...old,effects:e.target.value.split('\n').filter(s=>s.trim()).map(s=>{const [name,n]=s.split('|');return {name:name.trim(),until:Number(encounter.round_number||1)+Number(n)}})}))}/></label><CombatAbilityEditor abilities={tokenDraft.abilities||[]} onChange={abilities=>setTokenDraft(old=>({...old,abilities}))}/><div className="map-calibration"><button type="submit" disabled={saving}>Save token</button><button type="button" onClick={()=>{placeToken(inspect,null);setInspect(null)}} disabled={saving}>Return to reserves</button><button type="button" onClick={()=>setInspect(null)}>Close</button></div></form></dialog>}
  {confirmation}
  {saving&&<p className="muted" role="status">Saving map changes…</p>}
 </section>;
}
