import test from 'node:test';
import assert from 'node:assert/strict';
import {propertyYield,propertyIncome} from '../src/hydra-regional.js';
test('property output and income depend on level and condition',()=>{
 const p={output_quantity:10,income:100,level:2,condition_pct:75};
 assert.equal(propertyYield(p),15);
 assert.equal(propertyIncome(p),150);
 assert.equal(propertyYield({...p,condition_pct:0}),0);
});
