import test from 'node:test';
import assert from 'node:assert/strict';
import {VITA_TANK_COST,vitaAvailableSpace} from '../src/vita-research.js';

test('VITA preservation vessel has finite capacity even with indefinite shelf life',()=>{
 assert.equal(vitaAvailableSpace(25,0),25);
 assert.equal(vitaAvailableSpace(25,24.4),0.6);
 assert.equal(vitaAvailableSpace(25,25),0);
 assert.equal(vitaAvailableSpace(25,30),0);
});
test('a VITA vessel requires workshop materials instead of free construction',()=>{
 assert.deepEqual(VITA_TANK_COST,[['iron-ingot',8],['moonstone',4],['veiled-essence',3]]);
});
