import test from 'node:test';
import assert from 'node:assert/strict';
import {movementEligibility} from '../src/encounters.js';
import {reusableTactical} from '../src/battle-map-library.js';
import {visibleCombatant} from '../src/battle-map-access.js';
const tactical_state={snap:false,unit:'yalms',scale:1,overlays:[],playerMove:true};
const event={status:'active',themes:['theme'],tactical_state};
test('movement eligibility requires consent and active unpaused event',()=>{
 const prefs={adult_declaration:1,content_preferences:{theme:true}};
 assert.equal(movementEligibility(event,prefs,false),true);
 assert.equal(movementEligibility(event,prefs,true),false);
 assert.equal(movementEligibility(event,{...prefs,content_preferences:{}},false),false);
 assert.equal(movementEligibility({...event,status:'paused'},prefs,false),false);
 assert.equal(visibleCombatant({id:'x',kind:'player'},event,false,true,false).can_move,false);
 assert.equal(visibleCombatant({id:'x',kind:'player'},event,false,true,true).can_move,true);
});
test('reusable templates omit private and encounter-specific token state',()=>{
 const result=reusableTactical({...tactical_state,tokens:{x:{}},overlays:[{hidden:true},{hidden:false}]});
 assert.equal(result.tokens,undefined);assert.equal(result.playerMove,false);assert.equal(result.overlays.length,1);
});
