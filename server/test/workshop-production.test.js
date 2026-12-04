import test from 'node:test';
import assert from 'node:assert/strict';
import {qualityBonus,qualityBreakdown,withdrawalQualities,tagQuality} from '../src/workshop-production.js';
test('quality stock is a subset of the existing inventory',()=>{
 const rows=[{quality:'fine',quantity:3},{quality:'masterwork',quantity:2}];
 assert.deepEqual(qualityBreakdown(10,rows),{normal:5,fine:3,superior:0,exceptional:0,masterwork:2});
 assert.deepEqual(withdrawalQualities(10,rows,7),{normal:5,fine:2});
 assert.deepEqual(withdrawalQualities(10,rows,10),{normal:5,fine:3,masterwork:2});
});
test('quality bonuses are bounded',()=>{assert.equal(qualityBonus('normal'),0);assert.equal(qualityBonus('masterwork'),3);assert.equal(qualityBonus('exceptional'),2);});
test('quality tags never duplicate normal stock',async()=>{const calls=[];const conn={execute:async(sql,args)=>calls.push(args)};await tagQuality(conn,'iron',5,'normal');await tagQuality(conn,'iron',2,'fine');assert.deepEqual(calls,[['iron','fine',2]]);});
