import test from 'node:test';
import assert from 'node:assert/strict';
import {movementDistance,movementRemaining,movementBlocked} from '../server/src/movement-budget.js';
test('scaled movement distance and turn budget',()=>{
 assert.equal(movementDistance({x:0,y:0},{x:.3,y:.4},10,10,5),25);
 assert.equal(movementRemaining({moveLimit:30,moveSpent:12,moveRound:1,moveTurn:2},1,2),18);
 assert.equal(movementRemaining({moveLimit:30,moveSpent:12,moveRound:1,moveTurn:2},2,2),30);
 assert.equal(movementRemaining({moveLimit:0},1,0),0);
});
test('walls block crossing but not distant movement',()=>{
 const wall={kind:'wall',x:.5,y:.2,ex:.5,ey:.8};
 assert.equal(movementBlocked({x:.2,y:.5},{x:.8,y:.5},[wall]),true);
 assert.equal(movementBlocked({x:.2,y:.1},{x:.8,y:.1},[wall]),false);
});
