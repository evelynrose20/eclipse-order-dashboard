import test from 'node:test';
import assert from 'node:assert/strict';
import {validateTacticalState,tacticalView} from '../src/tactical-state.js';
const state={snap:true,unit:'yalms',scale:5,overlays:[{kind:'circle',x:.1,y:.2,ex:.4,ey:.5,hidden:false},{kind:'rectangle',x:0,y:0,ex:1,ey:1,hidden:true}]};
test('tactical state validates positions and filters private overlays',()=>{
 assert.deepEqual(validateTacticalState(state),state);
 assert.equal(tacticalView(state,false).overlays.length,1);
 assert.equal(tacticalView(state,true).overlays.length,2);
 assert.equal(validateTacticalState({...state,scale:0}),null);
 assert.equal(validateTacticalState({...state,overlays:[{...state.overlays[0],x:2}]}),null);
 assert.equal(validateTacticalState({...state,overlays:Array(101).fill(state.overlays[0])}),null);
});
