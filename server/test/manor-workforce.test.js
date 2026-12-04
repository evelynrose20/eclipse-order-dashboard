import test from 'node:test';
import assert from 'node:assert/strict';
import {farmYield} from '../src/manor.js';
test('farm production retains base yield and caps fed workforce bonus',()=>{
 assert.equal(farmYield(1,0),10);
 assert.equal(farmYield(1,20),12);
 assert.equal(farmYield(3,2),34);
 assert.equal(farmYield(5,100),60);
});
