import test from 'node:test';
import assert from 'node:assert/strict';
import {VITA_TANK_COST,VITA_TANK_UPGRADE_COST,VITA_OUTPUT_UPGRADE_COST,VITA_MAX_TANK_LEVEL,vitaAvailableSpace,vitaTankCapacityAtLevel} from '../src/vita-research.js';

test('VITA preservation vessel has finite capacity even with indefinite shelf life',()=>{
 assert.equal(vitaAvailableSpace(25,0),25);
 assert.equal(vitaAvailableSpace(25,24.4),0.6);
 assert.equal(vitaAvailableSpace(25,25),0);
 assert.equal(vitaAvailableSpace(25,30),0);
});
test('a VITA vessel requires workshop materials instead of free construction',()=>{
 assert.deepEqual(VITA_TANK_COST,[['iron-ingot',8],['moonstone',4],['veiled-essence',3]]);
});

test('researched tank expansions grow in 25-unit increments, capped at level 4',()=>{
 assert.equal(VITA_MAX_TANK_LEVEL,4);
 assert.deepEqual([0,1,2,3,4,5].map(vitaTankCapacityAtLevel),[25,50,75,100,125,125]);
 assert.equal(vitaAvailableSpace(vitaTankCapacityAtLevel(2),40),35);
});
test('VITA II and VITA III upgrades require Workshop resources',()=>{
 assert.deepEqual(VITA_TANK_UPGRADE_COST,[['iron-ingot',5],['moonstone',3],['veiled-essence',2]]);
 assert.deepEqual(VITA_OUTPUT_UPGRADE_COST,[['iron-ingot',2],['moonstone',2],['veiled-essence',2]]);
});
