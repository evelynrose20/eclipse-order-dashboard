import test from 'node:test';
import assert from 'node:assert/strict';
import {attackOutcome} from '../src/combat-hit.js';
import {evaluateExpression} from '../src/dice-expression.js';
test('natural one misses even with sufficient attack bonus',()=>{
 assert.equal(attackOutcome(evaluateExpression('1d20+20',()=>1),10),'failure');
});
test('normal attacks compare total to AC',()=>{
 assert.equal(attackOutcome(evaluateExpression('1d20+2',()=>7),10),'failure');
 assert.equal(attackOutcome(evaluateExpression('1d20+2',()=>8),10),'success');
});
test('advantage uses kept die rather than discarded natural one',()=>{
 const values=[1,15];assert.equal(attackOutcome(evaluateExpression('2d20kh1+2',()=>values.shift()),10),'success');
});
