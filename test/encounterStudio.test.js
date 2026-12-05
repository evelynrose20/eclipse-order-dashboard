import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../src/'+path,import.meta.url),'utf8');
const workspace=read('LocalWorkspace.jsx');
const player=read('PlayerBattleView.jsx');
const dm=read('Encounters.jsx');
const map=read('BattleMap.jsx');
const css=read('encounter-studio.css');

test('member battlefield shares tabletop with explicit read-only preview and participant gating',()=>{
 assert.match(workspace,/playerPreview\|\|!staff\?<PlayerBattleView/);
 assert.match(player,/event\.published&&IN_PROGRESS\.has\(event\.status\)/);
 assert.match(player,/<TabletopWorkspace key=\{chosen\.id\} encounter=\{chosen\} canDirect=\{false\}/);
 assert.match(player,/readOnly=\{preview\} playerView/);
 assert.match(player,/canRoll=\{canRoll&&!readOnly\}/);
 assert.match(player,/publicOnly=\{playerView\|\|readOnly\}/);
 assert.match(player,/!preview&&participant\?<DicePanel/);
 assert.doesNotMatch(player,/EventEditor|EventXPRewards|MonsterTemplate|EventSignups|QuickHP/);
});
test('read-only map conceals GM configuration, reserves and exact enemy HP',()=>{
 assert.match(map,/canDirect&&settingsOpen&&<FloatingDiceWindow title="Battlefield settings"/);
 for(const tab of ["grid","rules","library","marks"])assert.ok(map.includes("settingsTab==='"+tab+"'"),tab);
 assert.doesNotMatch(map,/settingsOpen&&<dialog/);
 assert.match(map,/canDirect&&<button type="button" className=\{'map-tool '/);
 assert.match(map,/\{canDirect&&!playerView&&offBoard.length>0&&<div className="map-reserve"/);
 assert.match(map,/className="map-image-form"/);
 assert.match(map,/\{hp!=null&&<><span className="token-health"/);
 assert.match(map,/playerView\?combatant\.name/);
});
test('DM encounters open on the shared map and preserve live combat and dice tools',()=>{
 assert.match(dm,/useState\('map'\)/);
 assert.match(dm,/<TabletopWorkspace\b[^>]*\bkey=\{selected\.id\}/);
 assert.match(player,/hydra-tabletop-grid/);
 assert.match(player,/hydra-tabletop-turns/);
 assert.match(player,/<BattleMap encounter=\{encounter\}/);
 for(const value of ['DicePanel','EventEditor','EventSignups','rollAllInitiative','encounterTurn','CombatantWorkspace','EventXPRewards'])
  assert.ok(dm.includes(value),value);
});
test('studio retains responsive layouts and focus-visible map interactions',()=>{
 assert.match(css,/@media\(max-width:760px\)/);
 assert.match(css,/@media\(max-width:1100px\)/);
 assert.match(read('battlemap.css'),/focus-visible/);
});

test('Foundry-inspired map has usable controls, not inert toolbar decoration',()=>{
 for(const name of ['setMapZoom','startMeasurement','moveMeasurement','setGridVisible','setSettingsOpen'])
  assert.ok(map.includes(name),name+' should be implemented');
 assert.doesNotMatch(map,/setTool\('pan'\)/);
 assert.match(map,/onPointerDown=\{e=>\{if\(targetMode\).*?if\(groundMode\)\{.*?return\}if\(overlayTool\)overlayStart\(e\);else if\(tool==='measure'\)/);
 assert.match(map,/Distance: \{Math\.round\(measureDistance\*tactical\.scale\*10\)\/10\} \{tactical\.unit\}/);
 assert.match(map,/aria-label="Reset map view"/);
 assert.match(map,/map-viewport/);
});
test('DM focus, scenes and persistent tabletop controls are interactive',()=>{
 for(const marker of ['setFocusMode','setScenesOpen','aria-pressed={focusMode}'])
  assert.ok(dm.includes(marker),marker+' is missing');
 assert.match(player,/onOpenFull=\{\(\)=>setDiceOpen\(true\)\}/);
 assert.match(player,/onClick=\{\(\)=>setLogOpen\(v=>!v\)\}/);
 assert.match(player,/onClick=\{onNext\}/);
 assert.match(css,/scene-focus/);
});

test('shared map rail uses a compact tray and opens full dice tools in a dialog',()=>{
 const tray=read('DiceTray.jsx');
 assert.match(player,/import DiceTray from '\.\/DiceTray\.jsx'/);
 assert.match(player,/<DiceTray encounter=\{encounter\}/);
 assert.match(player,/onOpenFull=\{\(\)=>setDiceOpen\(true\)\}/);
 assert.match(player,/<FloatingDiceWindow onClose=/);
 for(const marker of ['rollEncounterAction','parseDiceFormula','encounterRolls','dice-tray-roll-button','dice-tray-preset-grid','selected.dc?Number(dc)','tabletop-die-buttons'])
  assert.ok(tray.includes(marker),marker);
 assert.doesNotMatch(tray,/gm-check-form|requestGMRoll|monster-library/);
});
test('encounter page prioritizes the battlefield without redundant global page intro',()=>{
 const workspace=read('LocalWorkspace.jsx');
 assert.match(workspace,/tab!=='encounters'&&tab!=='factions'&&<div className="page-intro"/);
 assert.match(workspace,/encounter-content/);
 assert.match(css,/\.hydra-tabletop-grid\{display:grid/);
 assert.match(read('encounter-dice.css'),/dice-preset-row/);
});

test('Combatants workspace is a dedicated DM roster instead of a packed form',()=>{
 const roster=read('CombatantWorkspace.jsx');
 assert.match(dm,/<CombatantWorkspace key=\{selected\.id\}/);
 assert.match(roster,/combat-roster-summary/);
 assert.match(roster,/combat-roster-main/);
 assert.match(roster,/combat-side-picker/);
 assert.match(roster,/<FloatingDiceWindow title="NPC stat-block library"/);
 assert.match(roster,/npc-template-editor/);
 assert.match(roster,/npc-browser-list/);
 assert.match(roster,/aria-pressed=\{selectedTemplate===t.id\}/);
 assert.match(roster,/onClick=\{useTemplate\}/);
 assert.match(roster,/<CombatAbilityEditor/);
 assert.match(roster,/combat-roster-details/);
 assert.match(roster,/combat-condition-chip/);
 assert.doesNotMatch(dm,/<select multiple/);
 assert.match(read('combatant-workspace.css'),/@media\(max-width:760px\)/);
});

test('both battlefield views subscribe to authenticated live updates',()=>{assert.match(player,/useBattleLive\(/);assert.match(dm,/useBattleLive\(/);assert.match(read('useBattleLive.js'),/Authorization:'Bearer '\+token/);});
