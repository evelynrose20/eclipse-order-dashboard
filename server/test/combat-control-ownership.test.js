import test from 'node:test';
import assert from 'node:assert/strict';
import {visibleCombatant} from '../src/battle-map-access.js';
const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const e={status:'active',round_number:1,turn_index:0,tactical_state:{snap:false,unit:'yalms',scale:5,overlays:[],tokens:{[id]:{portrait:'',size:1,facing:0,moveLimit:30,moveSpent:10,moveRound:1,moveTurn:0}}}};
test('director controls only NPCs and own player characters',()=>{
 for(const kind of ['npc','ally'])assert.equal(visibleCombatant({id,kind},e,true,false).can_control,true);
 assert.equal(visibleCombatant({id,kind:'player'},e,true,false).can_control,false);
 assert.equal(visibleCombatant({id,kind:'player'},e,true,true).can_control,true);
});
test('director sees remaining NPC movement rather than full allowance',()=>{
 assert.equal(visibleCombatant({id,kind:'npc'},e,true).token_meta.moveRemaining,20);
});
