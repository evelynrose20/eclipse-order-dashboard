import test from 'node:test';
import assert from 'node:assert/strict';
import {tacticalView} from '../server/src/tactical-state.js';
import {visibleCombatant} from '../server/src/battle-map-access.js';
const state={snap:false,unit:'yalms',scale:1,overlays:[]};
const c={id:'token',kind:'player',hp:8,max_hp:8};
const event={status:'active',round_number:1,turn_index:0,tactical_state:state};
test('old encounters default to player movement while explicit GM locks remain effective',()=>{
 assert.equal(tacticalView(state,true).playerMove,true);
 assert.equal(visibleCombatant(c,event,false,true,true).can_move,true);
 assert.equal(visibleCombatant(c,{...event,tactical_state:{...state,playerMove:false}},false,true,true).can_move,false);
 assert.equal(visibleCombatant(c,event,false,true,false).can_move,false);
 assert.equal(visibleCombatant(c,event,false,false,true).can_move,false);
 assert.equal(visibleCombatant({...c,hp:0},event,false,true,true).can_move,false);
});
