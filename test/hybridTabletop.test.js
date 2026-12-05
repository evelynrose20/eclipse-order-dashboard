import test from 'node:test';
import assert from 'node:assert/strict';
import {validateTacticalState,tacticalView} from '../server/src/tactical-state.js';
const id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const state={snap:false,unit:'yalms',scale:1,overlays:[],actionEconomy:true,tokens:{[id]:{portrait:'',size:1,facing:0,mp:5,maxMp:10,abilities:[{name:'Spell',kind:'attack',formula:'1d20+4',mpCost:3}]}}};
test('optional action economy and MP costs persist',()=>{
 const result=validateTacticalState(state);
 assert.equal(result.actionEconomy,true);
 assert.equal(result.tokens[id].abilities[0].mpCost,3);
 assert.equal(tacticalView(result,false).tokens,undefined);
 assert.equal(validateTacticalState({...state,tokens:{[id]:{...state.tokens[id],abilities:[{...state.tokens[id].abilities[0],mpCost:-1}]}}}),null);
});
