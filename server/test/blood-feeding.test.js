import test from 'node:test';
import assert from 'node:assert/strict';
import {reserveAt,canResolveFeeding} from '../src/blood-feeding.js';
test('donor reserves regenerate and remain capped',()=>{assert.equal(reserveAt(65,5),75);assert.equal(reserveAt(65,100),100);assert.equal(reserveAt(30,-2),30)});
test('only the linked donor can confirm a pending request',()=>{const r={state:'pending',donor_account_id:'donor'};assert.equal(canResolveFeeding({id:'donor'},r),true);assert.equal(canResolveFeeding({id:'staff',account_role:'domina'},r),false);assert.equal(canResolveFeeding({id:'donor'},{...r,state:'completed'}),false)});

test('vampire reserves never regenerate from elapsed time',()=>{assert.equal(reserveAt(65,5,true),65);assert.equal(reserveAt(0,1000,true),0);assert.equal(reserveAt(100,1000,true),100);});
