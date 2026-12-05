import test from 'node:test';
import assert from 'node:assert/strict';
import {tacticalView,validateTacticalState,containsOverlay} from '../src/tactical-state.js';
import {movementDistance} from '../src/movement-budget.js';
test('legacy yalm maps use five yalms per square',()=>{
 const state=tacticalView({snap:false,unit:'yalms',scale:1,overlays:[]},true);
 assert.equal(state.scale,5);
 assert.equal(movementDistance({x:0,y:0},{x:5/16,y:0},16,10,state.scale),25);
 assert.equal(movementDistance({x:0,y:0},{x:6/16,y:0},16,10,state.scale),30);
});
test('caster-bound cone retains its source and independent damage and delay',()=>{
 const casterId='12345678-1234-1234-1234-123456789012';
 const state=validateTacticalState({snap:false,unit:'yalms',scale:5,overlays:[{kind:'cone',x:.2,y:.5,ex:.5,ey:.5,hidden:false,casterId,damage:4,resolveRound:2}]});
 assert.equal(state.overlays[0].casterId,casterId);
 assert.equal(state.overlays[0].damage,4);
 assert.equal(state.overlays[0].resolveRound,2);
 assert.ok(containsOverlay(state.overlays[0],{x:.4,y:.5},16,10));
 assert.ok(!containsOverlay(state.overlays[0],{x:.1,y:.5},16,10));
});
