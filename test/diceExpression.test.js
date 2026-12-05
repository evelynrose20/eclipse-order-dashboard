import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateExpression,parseExpression} from '../server/src/dice-expression.js';
const run=(formula,values)=>evaluateExpression(formula,()=>values.shift());
test('mixed dice and arithmetic',()=>assert.equal(run('(1d8+2d6+4)*2',[8,3,5]).total,40));
test('keep and drop',()=>{assert.equal(run('4d6kh3',[1,3,4,6]).total,13);assert.equal(run('4d6dl1',[1,3,4,6]).total,13)});
test('reroll, explode and success counting',()=>{assert.equal(run('2d6r1',[1,3,5]).total,8);assert.equal(run('1d6!',[6,6,2]).total,14);assert.equal(run('5d6>=4',[1,4,5,3,6]).total,3)});
test('rejects excessive or invalid formulas',()=>{for(const f of ['21d6','1d101','0d6','1d6kh2','1d6;alert(1)','1d6+999'])assert.throws(()=>parseExpression(f));assert.throws(()=>evaluateExpression('1d2!',()=>2))});
