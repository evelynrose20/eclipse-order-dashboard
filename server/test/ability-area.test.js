import test from 'node:test';
import assert from 'node:assert/strict';
import {abilityArea,AREA_SHAPES} from '../src/ability-area.js';
import {containsOverlay} from '../src/tactical-state.js';
const origin={x:.2,y:.5},ground={x:.4,y:.5};
test('all six spell shapes generate usable areas',()=>{
 for(const areaShape of AREA_SHAPES){
  const area=abilityArea({areaShape,radius:10,range:30},origin,ground,20,10,5);
  assert.equal(area.kind,areaShape);
  if(['cone','line'].includes(areaShape))assert.equal(area.x,origin.x);
  else assert.equal(area.x,ground.x);
 }
});
test('cone hits in front but not behind',()=>{
 const a=abilityArea({areaShape:'cone',radius:10,range:30},origin,ground,20,10,5);
 assert.equal(containsOverlay(a,{x:.25,y:.5},20,10),true);
 assert.equal(containsOverlay(a,{x:.15,y:.5},20,10),false);
});
test('GM drawing cannot exceed configured size',()=>{
 const a=abilityArea({areaShape:'circle',radius:10,range:30},origin,{...ground,end:{x:.9,y:.5}},20,10,5,true);
 assert.ok(Math.abs(a.ex-.5)<1e-8);
});
