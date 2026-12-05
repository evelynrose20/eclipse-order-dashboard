import test from 'node:test';
import assert from 'node:assert/strict';
import {refineDuration,refinementBranchAllowed,VITA_REFINERY_COST,VITA_REFINERY_UPGRADE_COST} from '../src/vita-refinement.js';
import {VITA_MATERIALS} from '../src/chamber-spoilage.js';

test('refinement keeps upper and lower materials separate',()=>{
 assert.equal(refinementBranchAllowed('upper',VITA_MATERIALS.upper,'milk'),true);
 assert.equal(refinementBranchAllowed('vaginal',VITA_MATERIALS.lower,'vaginal'),true);
 assert.equal(refinementBranchAllowed('seminal',VITA_MATERIALS.lower,'seminal'),true);
 for(const type of ['mixed','other','unclassified',null]){
  assert.equal(refinementBranchAllowed('vaginal',VITA_MATERIALS.lower,type),false);
  assert.equal(refinementBranchAllowed('seminal',VITA_MATERIALS.lower,type),false);
 }
 assert.equal(refinementBranchAllowed('seminal',VITA_MATERIALS.lower,'vaginal'),false);
 assert.equal(refinementBranchAllowed('vaginal',VITA_MATERIALS.lower,'seminal'),false);
 assert.equal(refinementBranchAllowed('vaginal',VITA_MATERIALS.upper,'vaginal'),false);
});
test('refinement speed upgrades cannot remove the timed process',()=>{
 assert.deepEqual([0,1,2,3,4].map(n=>refineDuration(120,n)),[120,102,84,66,66]);
 assert.equal(refineDuration(20,3),30);
});
test('refinery construction and upgrades require seeded Workshop materials',()=>{
 assert.deepEqual(VITA_REFINERY_COST,[['iron-ingot',10],['moonstone',6],['veiled-essence',5]]);
 assert.deepEqual(VITA_REFINERY_UPGRADE_COST,[['iron-ingot',5],['moonstone',3],['veiled-essence',3]]);
});
